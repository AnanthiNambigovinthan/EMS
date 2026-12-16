import unittest
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.connection import Base
from app.models.admin import Admin
from app.models.attendance import Attendance
from app.models.department import Department
from app.models.employee import Employee
from app.models.leave import Leave
from app.models.leave_type import LeaveType
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task
from app.models.task_history import TaskHistory
from app.models.task_member import TaskMember
from app.routers.admin.reports import router as reports_router
from app.schemas.admin_report_schema import AdminReportResponse
from app.services import admin_attendance_service, admin_performance_service
from app.services.admin_report_service import (
    get_admin_report,
    resolve_date_range,
)
from app.services.auth_dependency import get_current_admin


class AdminReportsTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        self.tables = [
            Admin.__table__,
            Department.__table__,
            Employee.__table__,
            Attendance.__table__,
            LeaveType.__table__,
            Leave.__table__,
            Project.__table__,
            ProjectMember.__table__,
            Task.__table__,
            TaskMember.__table__,
            TaskHistory.__table__,
        ]
        Base.metadata.create_all(self.engine, tables=self.tables)
        self.db = sessionmaker(bind=self.engine)()
        self.department = Department(department_name="Test Engineering")
        self.other_department = Department(department_name="Test Operations")
        self.db.add_all([self.department, self.other_department])
        self.db.flush()
        self.policy = {
            "start_time": time(9, 0),
            "end_time": time(18, 0),
            "break_duration": 60,
            "grace_period": 15,
            "working_days": [
                "Monday", "Tuesday", "Wednesday", "Thursday", "Friday",
                "Saturday", "Sunday",
            ],
        }

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine, tables=self.tables)
        self.engine.dispose()

    def create_employee(
        self,
        code,
        department=None,
        active=True,
        employment_type="Full-time",
        joining_date=date(2020, 1, 1),
    ):
        employee = Employee(
            employee_id=code,
            full_name=f"Employee {code}",
            email=f"{code.lower()}@example.test",
            username=code.lower(),
            hashed_password="must-not-appear-in-reports",
            designation="Engineer",
            department_id=department.id if department else None,
            joining_date=joining_date,
            employment_type=employment_type,
            is_active=active,
        )
        self.db.add(employee)
        self.db.flush()
        return employee

    def report(self, report_type, **filters):
        return get_admin_report(
            self.db,
            report_type=report_type,
            from_date=filters.pop("from_date", date.today() - timedelta(days=30)),
            to_date=filters.pop("to_date", date.today()),
            **filters,
        )

    def test_employee_totals_distribution_joining_and_safe_details(self):
        self.create_employee("EMP-A", self.department)
        self.create_employee("EMP-B", self.other_department, active=False)
        self.create_employee(
            "EMP-C",
            self.department,
            employment_type="Contract",
            joining_date=date.today() - timedelta(days=2),
        )

        result = self.report("employee_summary")
        serialized = AdminReportResponse.model_validate(result).model_dump(
            by_alias=True
        )
        self.assertIn("reportType", serialized)
        self.assertIn("dataType", serialized["columns"][0])
        self.assertEqual(result["summary"]["totalEmployees"], 3)
        self.assertEqual(result["summary"]["activeEmployees"], 2)
        self.assertEqual(result["summary"]["inactiveEmployees"], 1)
        self.assertEqual(result["total_count"], 2)
        self.assertEqual(
            {row["department"] for row in result["rows"]},
            {"Test Engineering", "Test Operations"},
        )

        joined = self.report(
            "employee_joining",
            from_date=date.today() - timedelta(days=7),
            to_date=date.today(),
        )
        self.assertEqual(joined["summary"]["joinersInRange"], 1)

        details = self.report("employee_details")
        serialized = str(details)
        self.assertNotIn("must-not-appear-in-reports", serialized)
        self.assertNotIn("hashed_password", serialized)
        self.assertNotIn("dateOfBirth", serialized)

    def test_employee_and_department_filters_and_pagination(self):
        first = self.create_employee("EMP-FILTER", self.department)
        self.create_employee("EMP-OTHER", self.other_department)
        filtered = self.report(
            "employee_details",
            department_id=self.department.id,
            employee_id=first.id,
            limit=1,
        )
        self.assertEqual(filtered["total_count"], 1)
        self.assertEqual(filtered["rows"][0]["employeeId"], "EMP-FILTER")
        page = self.report("employee_details", limit=1, offset=1)
        self.assertEqual(len(page["rows"]), 1)
        self.assertEqual(page["offset"], 1)

    def test_attendance_statuses_hours_and_provisional_percentage(self):
        present = self.create_employee("EMP-PRESENT", self.department)
        self.create_employee("EMP-ABSENT", self.department)
        on_leave = self.create_employee("EMP-LEAVE", self.other_department)
        leave_type = LeaveType(
            name="Annual",
            annual_limit=10,
            paid=True,
            enabled=True,
        )
        self.db.add(leave_type)
        self.db.flush()
        selected_date = date.today() - timedelta(days=1)
        while selected_date < present.joining_date:
            selected_date += timedelta(days=1)
        self.db.add(Attendance(
            employee_id=present.id,
            attendance_date=selected_date,
            login_time=datetime.combine(selected_date, time(9, 0)),
            logout_time=datetime.combine(selected_date, time(18, 0)),
            worked_hours=Decimal("8.00"),
            status="Present",
        ))
        self.db.add(Leave(
            employee_id=on_leave.id,
            leave_type_id=leave_type.id,
            from_date=selected_date,
            to_date=selected_date,
            total_days=Decimal("1.00"),
            reason="Isolated report fixture",
            status="Approved",
        ))
        self.db.commit()

        with patch.object(
            admin_attendance_service,
            "load_attendance_settings",
            return_value=self.policy,
        ):
            result = self.report(
                "attendance_daily",
                from_date=selected_date,
                to_date=selected_date,
            )
        AdminReportResponse.model_validate(result)
        self.assertEqual(result["summary"]["present"], 1)
        self.assertEqual(result["summary"]["absent"], 1)
        self.assertEqual(result["summary"]["onLeave"], 1)
        self.assertEqual(result["summary"]["totalWorkingHours"], 8)
        self.assertTrue(any("provisional" in note.lower() for note in result["notes"]))

        with patch.object(
            admin_attendance_service,
            "load_attendance_settings",
            return_value=self.policy,
        ):
            by_employee = self.report(
                "attendance_employee",
                from_date=selected_date,
                to_date=selected_date,
                employee_id=present.id,
            )
        self.assertEqual(by_employee["rows"][0]["attendancePercentage"], 100)

    def test_monthly_attendance_and_empty_data(self):
        employee = self.create_employee("EMP-MONTH", self.department)
        start = date.today().replace(day=1)
        selected_date = max(start, employee.joining_date)
        if selected_date > date.today():
            selected_date = date.today()
        self.db.add(Attendance(
            employee_id=employee.id,
            attendance_date=selected_date,
            login_time=datetime.combine(selected_date, time(9, 0)),
            logout_time=datetime.combine(selected_date, time(18, 0)),
            worked_hours=Decimal("8.00"),
            status="Present",
        ))
        self.db.commit()

        with patch.object(
            admin_attendance_service,
            "load_attendance_settings",
            return_value=self.policy,
        ):
            monthly = self.report(
                "attendance_monthly",
                from_date=start,
                to_date=date.today(),
            )
            empty = self.report(
                "attendance_employee",
                from_date=date.today() - timedelta(days=10),
                to_date=date.today() - timedelta(days=9),
                department_id=self.other_department.id,
            )
        self.assertEqual(monthly["rows"][0]["present"], 1)
        self.assertEqual(empty["summary"]["recordCount"], 0)
        self.assertEqual(empty["rows"], [])
        self.assertIsNone(empty["summary"]["averageAttendancePercentage"])

    def test_leave_distribution_and_balance_utilization(self):
        employee = self.create_employee("EMP-LEAVE", self.department)
        annual = LeaveType(
            name="Annual",
            annual_limit=10,
            paid=True,
            enabled=True,
        )
        unpaid = LeaveType(
            name="Unpaid",
            annual_limit=None,
            paid=False,
            enabled=True,
        )
        self.db.add_all([annual, unpaid])
        self.db.flush()
        leave_start = date(2026, 12, 14)
        self.db.add_all([
            Leave(
                employee_id=employee.id,
                leave_type_id=annual.id,
                from_date=leave_start,
                to_date=leave_start + timedelta(days=1),
                total_days=Decimal("2.00"),
                reason="Test",
                status="Pending",
            ),
            Leave(
                employee_id=employee.id,
                leave_type_id=unpaid.id,
                from_date=leave_start,
                to_date=leave_start,
                total_days=Decimal("1.00"),
                reason="Test",
                status="Approved",
            ),
        ])
        self.db.commit()

        leaves = self.report(
            "leave_summary",
            from_date=leave_start,
            to_date=leave_start + timedelta(days=2),
            employee_id=employee.id,
        )
        self.assertEqual(leaves["summary"]["totalRequests"], 2)
        self.assertEqual(leaves["summary"]["pending"], 1)
        self.assertEqual(leaves["summary"]["approved"], 1)

        balances = self.report(
            "leave_balance",
            from_date=date(2026, 1, 1),
            to_date=date(2026, 12, 31),
            employee_id=employee.id,
        )
        annual_row = next(row for row in balances["rows"] if row["leaveType"] == "Annual")
        self.assertEqual(annual_row["usedDays"], 2)
        self.assertEqual(annual_row["remainingDays"], 8)
        self.assertEqual(annual_row["utilizationPercentage"], 20)
        self.assertIsNone(
            next(row for row in balances["rows"] if row["leaveType"] == "Unpaid")[
                "utilizationPercentage"
            ]
        )

    def test_shared_tasks_are_unique_in_org_totals_and_counted_per_employee(self):
        first = self.create_employee("EMP-TASK-A", self.department)
        second = self.create_employee("EMP-TASK-B", self.department)
        project = Project(
            name="Test Project",
            description="Report fixture",
            start_date=date.today() - timedelta(days=30),
            end_date=date.today() + timedelta(days=30),
            status="In Progress",
        )
        self.db.add(project)
        self.db.flush()
        task = Task(
            project_id=project.id,
            employee_id=first.id,
            title="Shared report task",
            description="Task assignment fixture",
            deadline=date.today() - timedelta(days=1),
            priority="High",
            status="Completed",
            created_at=datetime.combine(date.today() - timedelta(days=10), time(9)),
            updated_at=datetime.now(),
            is_deleted=False,
        )
        deleted = Task(
            project_id=project.id,
            employee_id=first.id,
            title="Soft deleted",
            description="Must not be counted",
            deadline=date.today() - timedelta(days=1),
            priority="Low",
            status="Completed",
            created_at=datetime.combine(date.today() - timedelta(days=10), time(9)),
            updated_at=datetime.now(),
            is_deleted=True,
        )
        self.db.add_all([task, deleted])
        self.db.flush()
        for employee in (first, second):
            self.db.add_all([
                TaskMember(
                    task_id=task.id,
                    employee_id=employee.id,
                    assigned_at=datetime.combine(date.today() - timedelta(days=10), time(9)),
                ),
                TaskHistory(
                    task_id=task.id,
                    employee_id=employee.id,
                    action="Created",
                    new_status="Pending",
                    changed_at=datetime.combine(date.today() - timedelta(days=10), time(9)),
                ),
                TaskHistory(
                    task_id=task.id,
                    employee_id=employee.id,
                    action="Status Updated",
                    old_status="Pending",
                    new_status="Completed",
                    changed_at=datetime.combine(date.today() - timedelta(days=2), time(9)),
                ),
                ProjectMember(
                    project_id=project.id,
                    employee_id=employee.id,
                    assigned_at=datetime.combine(date.today() - timedelta(days=20), time(9)),
                ),
            ])
        self.db.commit()

        task_report = self.report(
            "task_summary",
            from_date=date.today() - timedelta(days=30),
            to_date=date.today(),
        )
        self.assertEqual(task_report["summary"]["totalTasks"], 1)
        self.assertEqual(task_report["summary"]["completedTasks"], 1)
        self.assertEqual(task_report["rows"][0]["assignedEmployeeCount"], 2)

        monthly_report = self.report(
            "task_monthly",
            from_date=date.today() - timedelta(days=30),
            to_date=date.today(),
        )
        self.assertEqual(monthly_report["summary"]["totalTasks"], 1)
        self.assertEqual(monthly_report["rows"][0]["totalTasks"], 1)

        employee_report = self.report(
            "task_employee",
            from_date=date.today() - timedelta(days=30),
            to_date=date.today(),
        )
        self.assertEqual(employee_report["summary"]["totalTasks"], 1)
        self.assertEqual(len(employee_report["rows"]), 2)
        self.assertEqual(
            {row["totalTasks"] for row in employee_report["rows"]},
            {1},
        )

        project_report = self.report(
            "project_summary",
            from_date=date.today() - timedelta(days=30),
            to_date=date.today(),
        )
        self.assertEqual(project_report["summary"]["totalProjects"], 1)
        self.assertEqual(project_report["rows"][0]["currentMemberCount"], 2)
        self.assertEqual(project_report["rows"][0]["taskParticipantCount"], 2)

    def test_performance_report_matches_phase_five_calculation(self):
        employee = self.create_employee("EMP-PERF", self.department)
        task = Task(
            employee_id=employee.id,
            title="Performance task",
            description="Performance test",
            deadline=date.today() - timedelta(days=1),
            priority="Medium",
            status="Completed",
            created_at=datetime.combine(date.today() - timedelta(days=2), time(9)),
            updated_at=datetime.now(),
            is_deleted=False,
        )
        self.db.add(task)
        self.db.flush()
        self.db.add(TaskMember(
            task_id=task.id,
            employee_id=employee.id,
            assigned_at=datetime.combine(date.today() - timedelta(days=2), time(9)),
        ))
        self.db.commit()
        start = date.today() - timedelta(days=10)
        end = date.today()

        with patch.object(
            admin_attendance_service,
            "load_attendance_settings",
            return_value=self.policy,
        ):
            existing = admin_performance_service.get_performance_report(
                self.db,
                start,
                end,
            )
            report = self.report(
                "performance_summary",
                from_date=start,
                to_date=end,
            )
            department_report = self.report(
                "performance_department",
                from_date=start,
                to_date=end,
            )
        self.assertEqual(
            report["summary"]["totalAssignedTasks"],
            existing["statistics"]["total_assigned_tasks"],
        )
        self.assertEqual(
            report["rows"][0]["taskCompletionPercentage"],
            existing["employees"][0]["task_completion_rate"],
        )
        self.assertNotIn("rating", report["rows"][0])
        self.assertNotIn("email", report["rows"][0])
        self.assertEqual(department_report["summary"]["totalDepartments"], 1)
        self.assertEqual(department_report["rows"][0]["department"], "Test Engineering")
        self.assertIsNone(
            department_report["rows"][0]["averageAttendancePercentage"]
        )
        self.assertEqual(department_report["charts"][1]["items"], [])

    def test_range_validation_and_admin_auth(self):
        self.assertEqual(
            resolve_date_range(month=2, year=2024),
            (date(2024, 2, 1), date(2024, 2, 29)),
        )
        self.assertEqual(
            resolve_date_range(year=2025),
            (date(2025, 1, 1), date(2025, 12, 31)),
        )
        with self.assertRaises(HTTPException):
            self.report(
                "employee_details",
                from_date=date.today(),
                to_date=date.today() - timedelta(days=1),
            )
        with self.assertRaises(HTTPException):
            self.report(
                "employee_details",
                from_date=date(2025, 1, 1),
                to_date=date(2026, 2, 1),
            )
        self.assertTrue(any(
            dependency.dependency is get_current_admin
            for dependency in reports_router.dependencies
        ))


if __name__ == "__main__":
    unittest.main()

import unittest
from datetime import date, datetime, time
from decimal import Decimal
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.connection import Base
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
from app.routers.admin.performance import router as performance_router
from app.schemas.admin_performance_schema import (
    PerformanceEmployeeDetails,
    PerformanceReport,
)
from app.services import admin_attendance_service, admin_performance_service
from app.services.auth_dependency import get_current_admin


class AdminPerformanceTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        self.tables = [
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
        self.db.add(self.department)
        self.db.flush()
        self.policy = {
            "start_time": time(9, 0),
            "end_time": time(18, 0),
            "break_duration": 60,
            "grace_period": 15,
            "working_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        }

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine, tables=self.tables)
        self.engine.dispose()

    def create_employee(self, code, joining_date=date(2020, 1, 1)):
        employee = Employee(
            employee_id=code,
            full_name=f"Employee {code}",
            email=f"{code.lower()}@example.test",
            username=code.lower(),
            hashed_password="isolated-test-hash",
            designation="Engineer",
            department_id=self.department.id,
            joining_date=joining_date,
            is_active=True,
        )
        self.db.add(employee)
        self.db.flush()
        return employee

    def create_task(self, employee, title, deadline, status="Pending", deleted=False):
        task = Task(
            employee_id=employee.id,
            title=title,
            description="Isolated performance test task",
            deadline=deadline,
            priority="Medium",
            status=status,
            created_at=datetime(2025, 2, 1, 9),
            updated_at=datetime(2025, 2, 1, 9),
            is_deleted=deleted,
        )
        self.db.add(task)
        self.db.flush()
        return task

    def add_task_member(self, task, employee, action="Created", status="Pending", at=None):
        self.db.add(TaskMember(
            task_id=task.id,
            employee_id=employee.id,
            assigned_at=at or datetime(2025, 2, 1, 9),
        ))
        self.db.add(TaskHistory(
            task_id=task.id,
            employee_id=employee.id,
            action=action,
            new_status=status,
            changed_at=at or datetime(2025, 2, 1, 9),
        ))

    def attendance_report(self, start, end):
        with patch.object(
            admin_attendance_service,
            "load_attendance_settings",
            return_value=self.policy,
        ):
            return admin_performance_service.get_performance_report(
                self.db,
                start,
                end,
                now=datetime(2025, 2, 10, 19),
            )

    def test_multiple_assignees_history_and_deleted_task_exclusion(self):
        first = self.create_employee("EMP-ONE")
        second = self.create_employee("EMP-TWO")
        project = Project(
            name="Migration",
            description="Isolated test project",
            start_date=date(2025, 1, 1),
            end_date=date(2025, 2, 28),
            status="In Progress",
        )
        self.db.add(project)
        self.db.flush()

        pending = self.create_task(first, "Pending at month end", date(2025, 2, 5))
        completed = self.create_task(
            first,
            "Completed in period",
            date(2025, 2, 6),
            status="Completed",
        )
        deleted = self.create_task(
            first,
            "Deleted",
            date(2025, 2, 6),
            deleted=True,
        )
        for employee in (first, second):
            self.add_task_member(pending, employee)
            self.add_task_member(completed, employee)
            self.add_task_member(deleted, employee)
            self.db.add(ProjectMember(
                project_id=project.id,
                employee_id=employee.id,
                assigned_at=datetime(2025, 2, 1, 9),
            ))
        for employee in (first, second):
            self.db.add(TaskHistory(
                task_id=pending.id,
                employee_id=employee.id,
                action="Status Updated",
                old_status="Pending",
                new_status="Completed",
                changed_at=datetime(2025, 2, 7, 9),
            ))
            self.db.add(TaskHistory(
                task_id=completed.id,
                employee_id=employee.id,
                action="Status Updated",
                old_status="Pending",
                new_status="Completed",
                changed_at=datetime(2025, 2, 4, 9),
            ))
        self.db.commit()

        result = self.attendance_report(date(2025, 2, 1), date(2025, 2, 6))
        PerformanceReport.model_validate(result)
        summaries = {item["employee_code"]: item for item in result["employees"]}

        for code in ("EMP-ONE", "EMP-TWO"):
            self.assertEqual(summaries[code]["total_assigned_tasks"], 2)
            self.assertEqual(summaries[code]["completed_tasks"], 1)
            self.assertEqual(summaries[code]["pending_tasks"], 1)
            self.assertEqual(summaries[code]["overdue_tasks"], 1)
            self.assertEqual(summaries[code]["task_completion_rate"], 50)
            self.assertEqual(summaries[code]["project_count"], 1)
        self.assertEqual(result["statistics"]["total_assigned_tasks"], 4)
        self.assertEqual(result["statistics"]["completed_tasks"], 2)

        with patch.object(
            admin_attendance_service,
            "load_attendance_settings",
            return_value=self.policy,
        ):
            details = admin_performance_service.get_employee_performance_details(
                self.db,
                first.id,
                date(2025, 2, 1),
                date(2025, 2, 6),
                now=datetime(2025, 2, 10, 19),
            )
        PerformanceEmployeeDetails.model_validate(details)
        self.assertEqual(
            {task["status"] for task in details["tasks"]},
            {"Pending", "Completed"},
        )
        self.assertEqual(len(details["tasks"]), 2)

    def test_attendance_rate_uses_existing_policy_and_approved_leave(self):
        employee = self.create_employee("EMP-ATTEND")
        leave_type = LeaveType(
            name="Annual",
            annual_limit=10,
            paid=True,
            enabled=True,
        )
        self.db.add(leave_type)
        self.db.flush()
        self.db.add_all([
            Attendance(
                employee_id=employee.id,
                attendance_date=date(2025, 2, 3),
                login_time=datetime(2025, 2, 3, 9, 20),
                logout_time=datetime(2025, 2, 3, 18, 20),
                worked_hours=Decimal("8.00"),
                status="Present",
            ),
            Attendance(
                employee_id=employee.id,
                attendance_date=date(2025, 2, 4),
                login_time=datetime(2025, 2, 4, 9),
                logout_time=datetime(2025, 2, 4, 13),
                worked_hours=Decimal("4.00"),
                status="Incomplete",
            ),
            Leave(
                employee_id=employee.id,
                leave_type_id=leave_type.id,
                from_date=date(2025, 2, 5),
                to_date=date(2025, 2, 5),
                total_days=Decimal("1.00"),
                reason="Test leave",
                status="Approved",
                applied_date=datetime(2025, 1, 20, 9),
            ),
        ])
        self.db.commit()

        result = self.attendance_report(date(2025, 2, 3), date(2025, 2, 6))
        summary = result["employees"][0]
        self.assertEqual(summary["late_days"], 1)
        self.assertEqual(summary["half_day_days"], 1)
        self.assertEqual(summary["on_leave_days"], 1)
        self.assertEqual(summary["absent_days"], 1)
        self.assertEqual(summary["attendance_rate"], 50)
        self.assertEqual(summary["attendance_classification"], "Needs Improvement")

    def test_missing_records_and_tasks_are_not_reported_as_zero_rates(self):
        first = self.create_employee("EMP-EMPTY")
        self.create_employee("EMP-OTHER")
        result = self.attendance_report(date(2025, 2, 3), date(2025, 2, 4))
        summaries = {item["employee_code"]: item for item in result["employees"]}

        for code in ("EMP-EMPTY", "EMP-OTHER"):
            self.assertIsNone(summaries[code]["task_completion_rate"])
            self.assertIsNone(summaries[code]["attendance_rate"])
            self.assertFalse(summaries[code]["attendance_data_available"])
            self.assertEqual(summaries[code]["attendance_classification"], "Not Available")

        with patch.object(
            admin_attendance_service,
            "load_attendance_settings",
            return_value=self.policy,
        ):
            details = admin_performance_service.get_employee_performance_details(
                self.db,
                first.id,
                date(2025, 2, 3),
                date(2025, 2, 4),
                now=datetime(2025, 2, 10, 19),
            )
        PerformanceEmployeeDetails.model_validate(details)
        self.assertEqual(details["tasks"], [])
        self.assertEqual(details["projects"], [])
        self.assertTrue(any("holiday calendar" in note for note in details["notes"]))

    def test_range_validation_and_admin_router_protection(self):
        employee = self.create_employee("EMP-VALIDATE")
        with self.assertRaises(HTTPException) as invalid_range:
            admin_performance_service.get_performance_report(
                self.db,
                date(2025, 2, 2),
                date(2025, 2, 1),
            )
        self.assertEqual(invalid_range.exception.status_code, 422)

        with self.assertRaises(HTTPException) as excessive_range:
            admin_performance_service.get_employee_performance_details(
                self.db,
                employee.id,
                date(2024, 1, 1),
                date(2025, 2, 1),
            )
        self.assertEqual(excessive_range.exception.status_code, 422)
        self.assertTrue(any(
            item.dependency is get_current_admin
            for item in performance_router.dependencies
        ))
        with self.assertRaises(HTTPException) as unauthorized:
            get_current_admin({"role": "employee"}, self.db)
        self.assertEqual(unauthorized.exception.status_code, 403)


if __name__ == "__main__":
    unittest.main()

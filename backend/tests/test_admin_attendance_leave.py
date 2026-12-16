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
from app.models.leave_balance import LeaveBalance
from app.models.leave_setting import LeaveSetting
from app.models.leave_type import LeaveType
from app.models.notification import Notification
from app.models.notification_setting import NotificationSetting
from app.routers.admin.attendance import router as attendance_admin_router
from app.routers.admin.leaves import router as leaves_admin_router
from app.schemas.admin_attendance_schema import AdminAttendanceListResponse
from app.schemas.admin_leave_schema import (
    AdminEmployeeLeaveBalance,
    AdminLeaveRecord,
    AdminLeaveReview,
    AdminLeaveSettings,
)
from app.schemas.employee_leaves import LeaveCreateRequest
from app.services import (
    admin_attendance_service,
    admin_leave_service,
    employee_attendance_service,
)
from app.services.auth_dependency import get_current_admin
from app.services.employee_leave_service import apply_leave


class AdminAttendanceLeaveTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        self.tables = [
            Department.__table__,
            Employee.__table__,
            Admin.__table__,
            Attendance.__table__,
            LeaveType.__table__,
            LeaveBalance.__table__,
            LeaveSetting.__table__,
            Leave.__table__,
            Notification.__table__,
            NotificationSetting.__table__,
        ]
        Base.metadata.create_all(self.engine, tables=self.tables)
        self.db = sessionmaker(bind=self.engine)()
        self.policy = {
            "start_time": time(9, 0),
            "end_time": time(18, 0),
            "break_duration": 60,
            "grace_period": 15,
            "working_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        }
        self.department = Department(department_name="Test Engineering")
        self.db.add(self.department)
        self.db.flush()
        self.admin = Admin(
            email="admin@example.test",
            hashed_password="isolated-test-hash",
            full_name="Test Admin",
            is_active=True,
        )
        self.db.add(self.admin)
        self.db.flush()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine, tables=self.tables)
        self.engine.dispose()

    def create_employee(self, employee_id, department_id=None):
        employee = Employee(
            employee_id=employee_id,
            full_name=f"Employee {employee_id}",
            email=f"{employee_id.lower()}@example.test",
            username=employee_id.lower(),
            hashed_password="isolated-test-hash",
            department_id=department_id,
            is_active=True,
        )
        self.db.add(employee)
        self.db.flush()
        return employee

    def create_leave_type(self, name="Annual", annual_limit=10):
        leave_type = LeaveType(
            name=name,
            annual_limit=annual_limit,
            paid=True,
            enabled=True,
        )
        self.db.add(leave_type)
        self.db.flush()
        return leave_type

    def create_leave(self, employee, leave_type, start, end, status="Pending"):
        leave = Leave(
            employee_id=employee.id,
            leave_type_id=leave_type.id,
            from_date=start,
            to_date=end,
            total_days=3,
            reason="Personal leave",
            status=status,
            applied_date=datetime.now(),
        )
        self.db.add(leave)
        self.db.commit()
        return leave

    def test_attendance_statuses_filters_and_statistics(self):
        work_date = date(2000, 1, 4)
        late_employee = self.create_employee("EMP-LATE", self.department.id)
        self.create_employee("EMP-ABSENT", self.department.id)
        leave_employee = self.create_employee("EMP-LEAVE", self.department.id)
        self.create_employee("EMP-WEEKEND", self.department.id)

        self.db.add(Attendance(
            employee_id=late_employee.id,
            attendance_date=work_date,
            login_time=datetime(2000, 1, 4, 9, 20),
            logout_time=datetime(2000, 1, 4, 16, 50),
            worked_hours=Decimal("7.50"),
            status="Incomplete",
        ))
        leave_type = self.create_leave_type()
        self.create_leave(
            leave_employee,
            leave_type,
            work_date,
            work_date,
            status="Approved",
        )
        self.db.commit()

        with patch.object(
            admin_attendance_service,
            "load_attendance_settings",
            return_value=self.policy,
        ):
            result = admin_attendance_service.list_daily_attendance(
                self.db,
                attendance_date=work_date,
                department_id=self.department.id,
            )
            AdminAttendanceListResponse.model_validate(result)
            late_only = admin_attendance_service.list_daily_attendance(
                self.db,
                attendance_date=work_date,
                status="Late",
            )
            sunday = admin_attendance_service.list_daily_attendance(
                self.db,
                attendance_date=date(2000, 1, 2),
            )

        records = {record["employeeCode"]: record for record in result["records"]}
        self.assertEqual(records["EMP-LATE"]["status"], "Half Day")
        self.assertEqual(records["EMP-LATE"]["additionalStatuses"], ["Late"])
        self.assertEqual(records["EMP-ABSENT"]["status"], "Absent")
        self.assertEqual(records["EMP-LEAVE"]["status"], "On Leave")
        self.assertEqual(result["statistics"]["late"], 1)
        self.assertEqual(result["statistics"]["halfDay"], 1)
        self.assertEqual(len(late_only["records"]), 1)
        self.assertTrue(all(record["status"] == "Not Scheduled" for record in sunday["records"]))

        selected_day = date(2025, 2, 4)
        before_shift_end = datetime.combine(selected_day, time(17, 59))
        after_shift_end = datetime.combine(selected_day, time(18, 0))
        self.assertEqual(
            admin_attendance_service._classify_record(
                selected_day, None, False, self.policy, before_shift_end
            )[0],
            "Not Marked",
        )
        self.assertEqual(
            admin_attendance_service._classify_record(
                selected_day, None, False, self.policy, after_shift_end
            )[0],
            "Absent",
        )

    def test_leave_review_balance_and_duplicate_approval(self):
        employee = self.create_employee("EMP-REVIEW")
        leave_type = self.create_leave_type(annual_limit=10)
        leave = self.create_leave(
            employee,
            leave_type,
            date(2024, 1, 8),
            date(2024, 1, 10),
        )

        balance = admin_leave_service.list_employee_leave_balances(
            self.db,
            year=2024,
        )[0]
        AdminEmployeeLeaveBalance.model_validate(balance)
        self.assertEqual(balance["leaveBalance"]["Annual"]["usedDays"], 3)
        self.assertEqual(balance["leaveBalance"]["Annual"]["remainingDays"], 7)

        response = admin_leave_service.review_leave_request(
            self.db,
            leave.id,
            AdminLeaveReview(status="Approved", remarks="Reviewed"),
            self.admin,
        )
        AdminLeaveRecord.model_validate(response)
        self.assertEqual(response["status"], "Approved")
        self.assertEqual(admin_leave_service.get_leave_statistics(self.db)["approved"], 1)
        self.assertEqual(
            self.db.query(LeaveBalance)
            .filter(LeaveBalance.employee_id == employee.id)
            .count(),
            0,
        )
        with patch.object(
            admin_attendance_service,
            "load_attendance_settings",
            return_value=self.policy,
        ):
            day_summary = admin_attendance_service.list_daily_attendance(
                self.db,
                attendance_date=date(2024, 1, 8),
            )
        self.assertEqual(day_summary["records"][0]["status"], "On Leave")
        with self.assertRaises(HTTPException) as duplicate:
            admin_leave_service.review_leave_request(
                self.db,
                leave.id,
                AdminLeaveReview(status="Approved"),
                self.admin,
            )
        self.assertEqual(duplicate.exception.status_code, 409)

    def test_leave_rejection_and_insufficient_balance_validation(self):
        employee = self.create_employee("EMP-LIMIT")
        limited_type = self.create_leave_type("Limited", annual_limit=2)
        too_many_days = self.create_leave(
            employee,
            limited_type,
            date(2024, 1, 8),
            date(2024, 1, 10),
        )

        with self.assertRaises(HTTPException) as insufficient:
            admin_leave_service.review_leave_request(
                self.db,
                too_many_days.id,
                AdminLeaveReview(status="Approved"),
                self.admin,
            )
        self.assertEqual(insufficient.exception.status_code, 409)

        with self.assertRaises(HTTPException) as remarks_required:
            admin_leave_service.review_leave_request(
                self.db,
                too_many_days.id,
                AdminLeaveReview(status="Rejected"),
                self.admin,
            )
        self.assertEqual(remarks_required.exception.status_code, 422)

        rejected = admin_leave_service.review_leave_request(
            self.db,
            too_many_days.id,
            AdminLeaveReview(status="Rejected", remarks="Insufficient balance"),
            self.admin,
        )
        self.assertEqual(rejected["status"], "Rejected")
        self.assertEqual(rejected["adminRemarks"], "Insufficient balance")

    def test_leave_settings_update_and_employee_api_policy(self):
        leave_type = self.create_leave_type("Flexible", annual_limit=None)
        self.db.add(LeaveSetting(
            id=1,
            max_consecutive_days=3,
            advance_notice_days=2,
            allow_half_day=True,
            require_reason=False,
        ))
        self.db.commit()

        settings_payload = AdminLeaveSettings(
            maxConsecutiveDays=3,
            advanceNoticeDays=2,
            allowHalfDay=True,
            requireReason=False,
            leaveTypes=[{
                "id": leave_type.id,
                "name": "Flexible",
                "annualLimit": None,
                "paid": True,
                "enabled": True,
            }],
        )
        saved = admin_leave_service.update_leave_settings(self.db, settings_payload)
        self.assertFalse(saved["requireReason"])

        employee = self.create_employee("EMP-POLICY")
        with self.assertRaises(ValueError):
            apply_leave(
                self.db,
                employee,
                "Flexible",
                date.today() + timedelta(days=5),
                date.today() + timedelta(days=8),
                "",
            )

        start = date.today() + timedelta(days=14)
        while start.weekday() != 0:
            start += timedelta(days=1)
        created = apply_leave(
            self.db,
            employee,
            "Flexible",
            start,
            start + timedelta(days=2),
            "",
        )
        self.assertEqual(created["reason"], "")
        self.assertEqual(created["status"], "Pending")
        self.assertIn("employeeEmail", created)

        half_day_date = start + timedelta(days=7)
        half_day_request = LeaveCreateRequest(
            leaveType="Flexible",
            fromDate=half_day_date,
            toDate=half_day_date,
            halfDay=True,
        )
        half_day = apply_leave(
            self.db,
            employee,
            half_day_request.leaveType,
            half_day_request.fromDate,
            half_day_request.toDate,
            half_day_request.reason,
            half_day=half_day_request.halfDay,
        )
        self.assertEqual(half_day["totalDays"], 0.5)
        updated_balance = admin_leave_service.list_employee_leave_balances(
            self.db,
            year=half_day_date.year,
        )[0]
        self.assertEqual(
            updated_balance["leaveBalance"]["Flexible"]["usedDays"],
            3.5,
        )

        self.db.query(LeaveSetting).filter(LeaveSetting.id == 1).update(
            {"allow_half_day": False}
        )
        self.db.commit()
        with self.assertRaises(ValueError):
            apply_leave(
                self.db,
                employee,
                "Flexible",
                half_day_date + timedelta(days=7),
                half_day_date + timedelta(days=7),
                "",
                half_day=True,
            )
    def test_employee_attendance_response_and_saved_policy_compatibility(self):
        employee = self.create_employee("EMP-CHECKOUT")
        login_time = datetime.now() - timedelta(hours=9)
        self.db.add(Attendance(
            employee_id=employee.id,
            attendance_date=date.today(),
            login_time=login_time,
            logout_time=None,
            worked_hours=None,
            status="Incomplete",
        ))
        self.db.commit()
        policy = {
            "start_time": time(9, 0),
            "end_time": time(17, 0),
            "break_duration": 60,
            "grace_period": 15,
            "working_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        }

        with patch.object(
            employee_attendance_service,
            "get_attendance_settings",
            return_value=policy,
        ):
            response = employee_attendance_service.check_out(
                self.db,
                employee.email,
            )

        self.assertEqual(
            set(response),
            {"employeeEmail", "date", "loginTime", "logoutTime", "workedHours", "status"},
        )
        self.assertEqual(response["status"], "Present")

    def test_admin_routes_require_admin_dependency(self):
        for router in (attendance_admin_router, leaves_admin_router):
            self.assertTrue(
                any(item.dependency is get_current_admin for item in router.dependencies)
            )

        with self.assertRaises(HTTPException) as denied:
            get_current_admin({"role": "employee"}, self.db)
        self.assertEqual(denied.exception.status_code, 403)


if __name__ == "__main__":
    unittest.main()

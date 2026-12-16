import unittest
from datetime import date, datetime, time, timedelta

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.connection import Base
from app.models.attendance import Attendance
from app.models.department import Department
from app.models.employee import Employee
from app.services.employee_attendance_service import check_in


class EmployeeAttendanceTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        self.tables = [
            Department.__table__,
            Employee.__table__,
            Attendance.__table__,
        ]
        Base.metadata.create_all(self.engine, tables=self.tables)
        self.db = sessionmaker(bind=self.engine)()
        self.employee = Employee(
            employee_id="EMP-ATTENDANCE",
            full_name="Isolated Test Employee",
            email="attendance@example.test",
            username="attendance.test",
            hashed_password="isolated-test-hash",
            is_active=True,
        )
        self.db.add(self.employee)
        self.db.flush()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine, tables=self.tables)
        self.engine.dispose()

    def test_check_in_marks_yesterdays_open_session_incomplete(self):
        yesterday = date.today() - timedelta(days=1)
        previous_session = Attendance(
            employee_id=self.employee.id,
            attendance_date=yesterday,
            login_time=datetime.combine(yesterday, time(9, 0)),
            logout_time=None,
            worked_hours=None,
            status="Present",
        )
        self.db.add(previous_session)
        self.db.flush()

        result = check_in(self.db, self.employee.email)

        self.assertEqual(previous_session.status, "Incomplete")
        self.assertEqual(result["status"], "In Progress")
        today_records = (
            self.db.query(Attendance)
            .filter(Attendance.attendance_date == date.today())
            .all()
        )
        self.assertEqual(len(today_records), 1)

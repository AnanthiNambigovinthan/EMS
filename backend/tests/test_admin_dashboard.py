import unittest
from datetime import date, datetime, time, timedelta
from decimal import Decimal

from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    Integer,
    MetaData,
    Table,
    Time,
    create_engine,
)
from sqlalchemy.orm import sessionmaker

from app.database.connection import Base
from app.models.admin import Admin
from app.models.announcement import Announcement
from app.models.attendance import Attendance
from app.models.department import Department
from app.models.employee import Employee
from app.models.leave import Leave
from app.models.leave_type import LeaveType
from app.models.notification import Notification
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task
from app.models.task_history import TaskHistory
from app.models.task_member import TaskMember
from app.routers.admin.dashboard import router as dashboard_router
from app.schemas.admin_dashboard_schema import AdminDashboardResponse
from app.services.admin_dashboard_service import get_admin_dashboard
from app.services.auth_dependency import get_current_admin


class AdminDashboardTests(unittest.TestCase):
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
            Announcement.__table__,
            Notification.__table__,
        ]
        Base.metadata.create_all(self.engine, tables=self.tables)
        self.attendance_settings_table = Table(
            "attendance_settings",
            MetaData(),
            Column("id", Integer, primary_key=True),
            Column("start_time", Time, nullable=False),
            Column("end_time", Time, nullable=False),
            Column("break_duration", Integer, nullable=False),
            Column("grace_period", Integer, nullable=False),
            Column("working_days", JSON, nullable=False),
            Column("created_at", DateTime, nullable=False),
            Column("updated_at", DateTime, nullable=False),
        )
        self.attendance_settings_table.create(self.engine)
        self.db = sessionmaker(bind=self.engine)()
        self.now = datetime(2026, 12, 16, 19, 30)
        self.today = self.now.date()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine, tables=self.tables)
        self.attendance_settings_table.drop(self.engine)
        self.engine.dispose()

    def create_employee(
        self,
        code,
        department_id=None,
        active=True,
        employment_type="Full-time",
    ):
        employee = Employee(
            employee_id=code,
            full_name=f"Employee {code}",
            email=f"{code.lower()}@example.com",
            username=code.lower(),
            hashed_password="isolated-test-hash",
            designation="Engineer",
            department_id=department_id,
            joining_date=date(2026, 1, 1),
            employment_type=employment_type,
            is_active=active,
        )
        self.db.add(employee)
        self.db.flush()
        return employee

    def create_task(
        self,
        employee,
        project,
        title,
        deadline,
        status="Pending",
        priority="High",
        deleted=False,
    ):
        task = Task(
            project_id=project.id if project else None,
            employee_id=employee.id,
            title=title,
            description="Isolated dashboard test task",
            deadline=deadline,
            status=status,
            priority=priority,
            is_deleted=deleted,
            created_at=datetime(2026, 12, 1, 9),
            updated_at=datetime(2026, 12, 1, 9),
        )
        self.db.add(task)
        self.db.flush()
        return task

    def test_empty_database_returns_valid_zero_and_unavailable_metrics(self):
        result = get_admin_dashboard(self.db, admin_id=99, now=self.now)
        response = AdminDashboardResponse.model_validate(result)

        self.assertEqual(response.summary.totalEmployees, 0)
        self.assertEqual(response.summary.tasksDueToday, 0)
        self.assertEqual(response.projectOverview.totalProjects, 0)
        self.assertIsNone(response.taskOverview.completionPercentage)
        self.assertIsNone(
            response.attendanceOverview.today.attendancePercentage
        )
        self.assertEqual(response.unreadNotificationCount, 0)

    def test_absence_and_not_marked_follow_configured_shift_end(self):
        self.create_employee("EMP-NOMARK")
        before_close = datetime(2026, 12, 16, 11, 0)
        before = get_admin_dashboard(
            self.db,
            admin_id=99,
            now=before_close,
        )
        after = get_admin_dashboard(
            self.db,
            admin_id=99,
            now=datetime(2026, 12, 16, 19, 0),
        )

        self.assertEqual(before["attendanceOverview"]["today"]["notMarked"], 1)
        self.assertEqual(before["summary"]["absentToday"], 0)
        self.assertEqual(after["summary"]["absentToday"], 1)
        self.assertEqual(after["attendanceOverview"]["today"]["notMarked"], 0)
        self.assertEqual(
            len(after["employeeOverview"]["recentlyJoined"]),
            1,
        )

    def test_dashboard_aggregates_records_once_and_matches_module_rules(self):
        admin = Admin(
            email="admin@example.com",
            hashed_password="isolated-test-hash",
            full_name="Test Admin",
            is_active=True,
        )
        other_admin = Admin(
            email="other-admin@example.com",
            hashed_password="isolated-test-hash",
            full_name="Other Admin",
            is_active=True,
        )
        department = Department(department_name="Engineering")
        self.db.add_all([admin, other_admin, department])
        self.db.flush()

        late = self.create_employee("EMP-LATE", department.id)
        half_day = self.create_employee(
            "EMP-HALF",
            department.id,
            employment_type="Part-time",
        )
        self.create_employee("EMP-ABSENT", department.id)
        on_leave = self.create_employee("EMP-LEAVE", department.id)
        self.create_employee("EMP-INACTIVE", department.id, active=False)

        leave_type = LeaveType(
            name="Annual",
            annual_limit=Decimal("10"),
            paid=True,
            enabled=True,
        )
        self.db.add(leave_type)
        self.db.flush()
        self.db.add(Leave(
            employee_id=on_leave.id,
            leave_type_id=leave_type.id,
            from_date=self.today,
            to_date=self.today,
            total_days=Decimal("1"),
            reason="Personal",
            status="Approved",
            applied_date=datetime(2026, 12, 16, 8, 30),
        ))
        self.db.add_all([
            Attendance(
                employee_id=late.id,
                attendance_date=self.today,
                login_time=datetime.combine(self.today, time(9, 30)),
                logout_time=datetime.combine(self.today, time(17, 30)),
                worked_hours=Decimal("8.00"),
                status="Present",
            ),
            Attendance(
                employee_id=half_day.id,
                attendance_date=self.today,
                login_time=datetime.combine(self.today, time(9, 0)),
                logout_time=datetime.combine(self.today, time(13, 30)),
                worked_hours=Decimal("4.50"),
                status="Incomplete",
            ),
        ])

        active_project = Project(
            name="Migration",
            description="Current project",
            start_date=date(2026, 1, 1),
            end_date=date(2026, 12, 30),
            status="In Progress",
        )
        completed_project = Project(
            name="Archive",
            description="Completed project",
            start_date=date(2026, 1, 1),
            end_date=date(2026, 10, 1),
            status="Completed",
        )
        self.db.add_all([active_project, completed_project])
        self.db.flush()

        shared_task = self.create_task(
            late,
            active_project,
            "Shared due today",
            self.today,
        )
        self.create_task(
            half_day,
            active_project,
            "Overdue",
            self.today.replace(day=10),
            status="In Progress",
            priority="Low",
        )
        self.create_task(
            late,
            completed_project,
            "Completed today",
            self.today,
            status="Completed",
            priority="Medium",
        )
        self.create_task(
            late,
            active_project,
            "Soft deleted",
            self.today,
            deleted=True,
        )
        self.db.add_all([
            TaskMember(task_id=shared_task.id, employee_id=late.id),
            TaskMember(task_id=shared_task.id, employee_id=half_day.id),
            TaskHistory(
                task_id=shared_task.id,
                employee_id=late.id,
                action="Created",
                new_status="Pending",
                changed_at=datetime(2026, 12, 16, 9),
            ),
            TaskHistory(
                task_id=shared_task.id,
                employee_id=half_day.id,
                action="Assigned",
                new_status="Pending",
                changed_at=datetime(2026, 12, 16, 10),
            ),
            ProjectMember(
                project_id=active_project.id,
                employee_id=late.id,
                assigned_at=datetime(2026, 12, 15, 10),
            ),
            Announcement(
                title="Holiday schedule",
                category="Important Notice",
                description="Current announcement",
                announcement_date=self.today,
                event_date=self.today + timedelta(days=2),
                priority="High",
                created_by=admin.id,
                created_at=datetime(2026, 12, 16, 8),
                updated_at=datetime(2026, 12, 16, 8),
            ),
            Notification(
                title="Admin update",
                message="Unread admin notice",
                notification_type="system",
                recipient_id=admin.id,
                recipient_role="admin",
                is_read=False,
                created_at=datetime(2026, 12, 16, 8),
            ),
            Notification(
                title="Other admin notice",
                message="Must not be counted for this admin.",
                notification_type="system",
                recipient_id=other_admin.id,
                recipient_role="admin",
                is_read=False,
                created_at=datetime(2026, 12, 16, 8),
            ),
        ])
        self.db.commit()

        result = get_admin_dashboard(self.db, admin.id, now=self.now)
        response = AdminDashboardResponse.model_validate(result)

        self.assertEqual(response.summary.totalEmployees, 5)
        self.assertEqual(response.currentDate, self.today)
        self.assertEqual(response.employeeOverview.activeEmployees, 4)
        self.assertEqual(response.employeeOverview.inactiveEmployees, 1)
        self.assertEqual(
            response.employeeOverview.departmentDistribution[0].value,
            5,
        )
        self.assertEqual(response.summary.presentToday, 2)
        self.assertEqual(response.summary.absentToday, 1)
        self.assertEqual(response.summary.onLeaveToday, 1)
        self.assertEqual(response.attendanceOverview.today.late, 1)
        self.assertEqual(response.attendanceOverview.today.halfDay, 1)
        self.assertEqual(
            response.attendanceOverview.today.attendancePercentage,
            50.0,
        )
        self.assertEqual(response.taskOverview.totalTasks, 3)
        self.assertEqual(response.taskOverview.tasksDueToday, 1)
        self.assertEqual(response.taskOverview.overdueTasks, 1)
        self.assertEqual(response.taskOverview.completionPercentage, 33.33)
        self.assertEqual(
            sum(item.value for item in response.taskOverview.priorityDistribution),
            3,
        )
        self.assertEqual(response.projectOverview.totalProjects, 2)
        self.assertEqual(response.projectOverview.activeProjects, 1)
        self.assertEqual(response.projectOverview.taskCompletionPercentage, 33.33)
        self.assertEqual(response.leaveOverview.onLeaveToday, 1)
        self.assertEqual(response.unreadNotificationCount, 1)
        self.assertEqual(len(response.attendanceOverview.weeklyTrend), 7)
        self.assertEqual(len(response.attendanceOverview.monthlyTrend), 6)
        self.assertEqual(len(response.recentActivity.taskAssignments), 2)
        self.assertEqual(len(response.recentActivity.announcements), 1)
        self.assertEqual(len(response.recentActivity.projectMemberships), 1)
        self.assertEqual(len(response.leaveOverview.recentRequests), 1)
        self.assertEqual(
            response.attendanceOverview.today.presentToday,
            2,
        )

    def test_dashboard_endpoint_requires_admin_authorization(self):
        self.assertTrue(any(
            dependency.dependency is get_current_admin
            for dependency in dashboard_router.dependencies
        ))


if __name__ == "__main__":
    unittest.main()

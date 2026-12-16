import unittest
from datetime import date, timedelta

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.connection import Base
from app.models.admin import Admin
from app.models.announcement import Announcement
from app.models.announcement_read import AnnouncementRead
from app.models.department import Department
from app.models.employee import Employee
from app.models.notification import Notification
from app.models.notification_setting import NotificationSetting
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task
from app.models.task_history import TaskHistory
from app.models.task_member import TaskMember
from app.routers.admin.announcements import router as announcements_router
from app.routers.admin.notifications import router as admin_notifications_router
from app.routers.employee_notifications import notifications_router
from app.schemas.communication_schema import (
    AnnouncementWrite,
    NotificationListResponse,
    NotificationSettings,
)
from app.schemas.task import TaskCreate, TaskStatusUpdate, TaskUpdate
from app.schemas.project_member import ProjectMemberCreate
from app.services import announcement_service, notification_service
from app.services import task_service
from app.services import project_member_service
from app.services import admin_employee_service
from app.services.auth_dependency import get_current_admin, get_current_user
from unittest.mock import patch


class CommunicationManagementTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        self.tables = [
            Department.__table__,
            Admin.__table__,
            Employee.__table__,
            Announcement.__table__,
            AnnouncementRead.__table__,
            Notification.__table__,
            NotificationSetting.__table__,
            Project.__table__,
            ProjectMember.__table__,
            Task.__table__,
            TaskMember.__table__,
            TaskHistory.__table__,
        ]
        Base.metadata.create_all(self.engine, tables=self.tables)
        self.db = sessionmaker(bind=self.engine)()
        self.department = Department(department_name="Test Engineering")
        self.admin = Admin(
            email="admin@example.test",
            hashed_password="isolated-test-hash",
            full_name="Test Admin",
            is_active=True,
        )
        self.db.add_all([self.department, self.admin])
        self.db.flush()
        self.employee = self.create_employee("EMP-1")
        self.other_employee = self.create_employee("EMP-2")

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine, tables=self.tables)
        self.engine.dispose()

    def create_employee(self, employee_id, is_active=True):
        employee = Employee(
            employee_id=employee_id,
            full_name=f"Employee {employee_id}",
            email=f"{employee_id.lower()}@example.test",
            username=employee_id.lower(),
            hashed_password="isolated-test-hash",
            department_id=self.department.id,
            is_active=is_active,
        )
        self.db.add(employee)
        self.db.flush()
        return employee

    def announcement_payload(self, **overrides):
        data = {
            "title": "Company update",
            "category": "Important Notice",
            "description": "A test announcement for isolated coverage.",
            "announcementDate": date.today(),
            "eventDate": date.today(),
            "priority": "High",
        }
        data.update(overrides)
        return AnnouncementWrite(**data)

    def create_notification(self, recipient_id, role="employee", is_read=False):
        notification = Notification(
            title="Task update",
            message="A task was updated.",
            notification_type="task_status",
            recipient_id=recipient_id,
            recipient_role=role,
            is_read=is_read,
        )
        self.db.add(notification)
        self.db.flush()
        return notification

    def test_announcement_crud_read_counts_and_expiry(self):
        payload = self.announcement_payload()
        created = announcement_service.create_announcement(
            self.db,
            payload,
            self.admin,
        )
        self.assertEqual(created["title"], payload.title)
        self.assertEqual(created["total_recipients"], 2)
        self.assertEqual(
            self.db.query(Notification)
            .filter(Notification.notification_type == "announcement_published")
            .count(),
            2,
        )

        announcement = (
            self.db.query(Announcement)
            .filter(Announcement.id == created["id"])
            .one()
        )
        announcement_service.mark_announcement_read(
            self.db,
            announcement.id,
            self.employee,
        )
        announcement_service.mark_announcement_read(
            self.db,
            announcement.id,
            self.employee,
        )
        listed = announcement_service.get_announcement_list(
            self.db,
            today=date.today(),
        )
        self.assertEqual(listed["announcements"][0]["read_count"], 1)
        self.assertEqual(listed["announcements"][0]["unread_count"], 1)

        expired_date = date.today() + timedelta(days=1)
        self.assertTrue(
            announcement_service.get_announcement(
                self.db,
                announcement.id,
                today=expired_date,
            )["expired"]
        )
        announcement_service.delete_announcement(self.db, announcement.id)
        self.assertEqual(self.db.query(AnnouncementRead).count(), 0)

    def test_announcement_date_validation_and_admin_auth(self):
        future_date = date.today() + timedelta(days=1)
        with self.assertRaises(HTTPException) as error:
            announcement_service.create_announcement(
                self.db,
                self.announcement_payload(
                    announcementDate=future_date,
                    eventDate=future_date,
                ),
                self.admin,
            )
        self.assertEqual(error.exception.status_code, 422)

        for router in (announcements_router, admin_notifications_router):
            self.assertTrue(any(
                dependency.dependency is get_current_admin
                for dependency in router.dependencies
            ))

    def test_notification_settings_preference_and_duplicate_guard(self):
        disabled = NotificationSettings(
            newTask=False,
            taskStatus=True,
            taskDeadline=True,
            newLeaveRequest=True,
            leaveStatus=True,
            lateAttendance=True,
            absentEmployee=True,
            announcements=True,
            newEmployee=True,
            projectStatus=True,
        )
        notification_service.update_notification_settings(self.db, disabled)
        self.assertEqual(
            notification_service.create_event_notifications(
                self.db,
                recipient_ids=[self.employee.id],
                recipient_role="employee",
                notification_type="task_assigned",
                title="New task",
                message="Assigned.",
                setting_key="new_task",
            ),
            0,
        )

        enabled = disabled.model_copy(update={"new_task": True})
        notification_service.update_notification_settings(self.db, enabled)
        recipients = [self.employee.id, self.employee.id, self.other_employee.id]
        self.assertEqual(
            notification_service.create_event_notifications(
                self.db,
                recipient_ids=recipients,
                recipient_role="employee",
                notification_type="task_assigned",
                title="New task",
                message="Assigned.",
                setting_key="new_task",
            ),
            2,
        )
        self.assertEqual(
            notification_service.create_event_notifications(
                self.db,
                recipient_ids=recipients,
                recipient_role="employee",
                notification_type="task_assigned",
                title="New task",
                message="Assigned.",
                setting_key="new_task",
            ),
            0,
        )
        self.assertEqual(self.db.query(Notification).count(), 2)

    def test_multi_employee_task_creation_notifies_each_assignee_once(self):
        task_data = TaskCreate(
            title="Isolated task",
            description="Task assignment notification test.",
            deadline=date.today(),
            employeeIds=[self.employee.id, self.other_employee.id],
        )
        with patch.object(task_service, "validate_employees"):
            task = task_service.create_task(self.db, task_data)

        notifications = (
            self.db.query(Notification)
            .filter(Notification.notification_type == "task_assigned")
            .all()
        )
        self.assertEqual(len(notifications), 2)
        self.assertEqual(
            {item.recipient_id for item in notifications},
            {self.employee.id, self.other_employee.id},
        )
        self.assertEqual(
            self.db.query(TaskMember)
            .filter(TaskMember.task_id == task.id)
            .count(),
            2,
        )
        self.assertEqual(
            {
                member.employee_id
                for member in self.db.query(TaskMember)
                .filter(TaskMember.task_id == task.id)
                .all()
            },
            {self.employee.id, self.other_employee.id},
        )
        self.assertEqual(task.employee_id, self.employee.id)

    def test_shared_task_status_is_recorded_for_every_assignee(self):
        task_data = TaskCreate(
            title="Shared status task",
            description="A single status is shared by all assignees.",
            deadline=date.today(),
            employeeIds=[self.employee.id, self.other_employee.id],
        )
        with patch.object(task_service, "validate_employees"):
            task = task_service.create_task(self.db, task_data)

        assignee_ids = {self.employee.id, self.other_employee.id}
        with (
            patch.object(
                task_service,
                "lock_task_context",
                return_value=(task, assignee_ids),
            ),
            patch.object(task_service, "validate_employees"),
        ):
            updated = task_service.update_task_status(
                self.db,
                task.id,
                TaskStatusUpdate(status="In Progress"),
            )

        self.assertEqual(updated.status, "In Progress")
        status_history = (
            self.db.query(TaskHistory)
            .filter(
                TaskHistory.task_id == task.id,
                TaskHistory.action == "Status Updated",
            )
            .all()
        )
        self.assertEqual(
            {
                (item.employee_id, item.new_status)
                for item in status_history
            },
            {
                (self.employee.id, "In Progress"),
                (self.other_employee.id, "In Progress"),
            },
        )

    def test_employee_deactivation_is_blocked_by_active_task_or_project(self):
        project = Project(
            name="Active dependency project",
            description="Prevents employee deactivation.",
            start_date=date.today(),
            end_date=date.today() + timedelta(days=5),
            status="In Progress",
        )
        self.db.add(project)
        self.db.flush()
        self.db.commit()

        with (
            patch.object(admin_employee_service, "lock_employees"),
            patch.object(
                admin_employee_service,
                "get_active_task_ids",
                return_value=[101],
            ),
            patch.object(
                admin_employee_service,
                "get_active_project_ids",
                return_value=[],
            ),
        ):
            with self.assertRaises(HTTPException) as task_error:
                admin_employee_service.delete_employee(
                    self.db,
                    self.employee.id,
                )
        self.assertEqual(task_error.exception.status_code, 409)
        self.assertTrue(self.employee.is_active)

        with (
            patch.object(admin_employee_service, "lock_employees"),
            patch.object(
                admin_employee_service,
                "get_active_task_ids",
                return_value=[],
            ),
            patch.object(
                admin_employee_service,
                "get_active_project_ids",
                return_value=[project.id],
            ),
        ):
            with self.assertRaises(HTTPException) as project_error:
                admin_employee_service.delete_employee(
                    self.db,
                    self.employee.id,
                )
        self.assertEqual(project_error.exception.status_code, 409)
        self.assertTrue(self.employee.is_active)

    def test_project_member_removal_is_blocked_by_active_task(self):
        project = Project(
            name="Protected project",
            description="Member removal dependency test.",
            start_date=date.today(),
            end_date=date.today() + timedelta(days=5),
            status="In Progress",
        )
        self.db.add(project)
        self.db.flush()
        self.db.add(ProjectMember(
            project_id=project.id,
            employee_id=self.employee.id,
        ))
        self.db.flush()
        self.db.commit()

        with (
            patch.object(project_member_service, "lock_employees"),
            patch.object(project_member_service, "lock_projects"),
            patch.object(
                project_member_service,
                "get_active_task_ids",
                return_value=[102],
            ),
        ):
            with self.assertRaises(HTTPException) as error:
                project_member_service.remove_employee(
                    self.db,
                    project.id,
                    self.employee.id,
                )

        self.assertEqual(error.exception.status_code, 409)
        self.assertIsNotNone(
            self.db.query(ProjectMember)
            .filter(
                ProjectMember.project_id == project.id,
                ProjectMember.employee_id == self.employee.id,
            )
            .first()
        )

    def test_employee_role_is_rejected_by_admin_authorization_dependency(self):
        with self.assertRaises(HTTPException) as error:
            get_current_admin(
                {
                    "role": "employee",
                    "sub": self.employee.email,
                },
                self.db,
            )

        self.assertEqual(error.exception.status_code, 403)

    def test_task_reassignment_status_and_deadline_events(self):
        task_data = TaskCreate(
            title="Isolated task",
            description="Task update notification test.",
            deadline=date.today(),
            employeeIds=[self.employee.id, self.other_employee.id],
        )
        with patch.object(task_service, "validate_employees"):
            task = task_service.create_task(self.db, task_data)

        updated_data = TaskUpdate(
            title=task.title,
            description=task.description,
            deadline=date.today() + timedelta(days=1),
            priority="High",
            status="In Progress",
            employeeIds=[self.other_employee.id],
        )
        with (
            patch.object(
                task_service,
                "lock_task_context",
                return_value=(task, {self.employee.id, self.other_employee.id}),
            ),
            patch.object(task_service, "validate_employees"),
        ):
            task_service.update_task(self.db, task.id, updated_data)

        notifications = self.db.query(Notification).all()
        self.assertEqual(
            len([item for item in notifications if item.notification_type == "task_reassigned"]),
            1,
        )
        status_updates = [
            item for item in notifications
            if item.notification_type == "task_status"
        ]
        deadline_updates = [
            item for item in notifications
            if item.notification_type == "task_deadline"
        ]
        self.assertEqual({item.recipient_id for item in status_updates}, {self.other_employee.id})
        self.assertEqual({item.recipient_id for item in deadline_updates}, {self.other_employee.id})

    def test_project_assignment_notifies_new_members(self):
        project = Project(
            name="Isolated project",
            description="Project assignment notification test.",
            start_date=date.today(),
            end_date=date.today() + timedelta(days=5),
        )
        self.db.add(project)
        self.db.flush()

        with (
            patch.object(project_member_service, "validate_active_employees"),
            patch.object(project_member_service, "lock_projects"),
        ):
            result = project_member_service.assign_employees(
                self.db,
                project.id,
                ProjectMemberCreate(
                    employee_ids=[self.employee.id, self.other_employee.id]
                ),
            )

        self.assertEqual(result["assigned_count"], 2)
        self.assertEqual(
            self.db.query(Notification)
            .filter(Notification.notification_type == "project_assigned")
            .count(),
            2,
        )

    def test_notification_read_is_idempotent_and_employee_scoped(self):
        own = self.create_notification(self.employee.id)
        other = self.create_notification(self.other_employee.id)

        result = notification_service.list_notifications(
            self.db,
            recipient_role="employee",
            recipient_id=self.employee.id,
            limit=20,
        )
        response = NotificationListResponse.model_validate(result)
        self.assertEqual([item.id for item in result["notifications"]], [own.id])
        self.assertEqual(response.notifications[0].notification_type, "task_status")
        self.assertEqual(result["unread_count"], 1)
        notification_service.mark_notification_read(
            self.db,
            own.id,
            recipient_role="employee",
            recipient_id=self.employee.id,
        )
        notification_service.mark_notification_read(
            self.db,
            own.id,
            recipient_role="employee",
            recipient_id=self.employee.id,
        )
        with self.assertRaises(HTTPException) as error:
            notification_service.mark_notification_read(
                self.db,
                other.id,
                recipient_role="employee",
                recipient_id=self.employee.id,
            )
        self.assertEqual(error.exception.status_code, 404)

    def test_employee_notification_router_requires_authenticated_user(self):
        route = next(
            route
            for route in notifications_router.routes
            if getattr(route.endpoint, "__name__", "")
            == "list_employee_notifications"
        )
        self.assertTrue(any(
            dependency.call is get_current_user
            for dependency in route.dependant.dependencies
        ))


if __name__ == "__main__":
    unittest.main()

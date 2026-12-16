import asyncio
import json
import unittest
from datetime import date, datetime, timedelta, timezone
from unittest.mock import patch

from jose import jwt
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.connection import Base, get_db
from app.main import app
from app.models.admin import Admin
from app.models.department import Department
from app.models.employee import Employee
from app.models.notification import Notification
from app.models.notification_setting import NotificationSetting
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task
from app.models.task_history import TaskHistory
from app.models.task_member import TaskMember
from app.services.security import (
    ALGORITHM,
    SECRET_KEY,
    create_access_token,
    verify_password,
)


class ASGIResponse:
    def __init__(self, status_code, body):
        self.status_code = status_code
        self.body = body

    def json(self):
        return json.loads(self.body) if self.body else None


class ASGIRequestClient:
    def __init__(self, asgi_app):
        self.app = asgi_app

    def request(self, method, path, *, token=None, body=None):
        request_body = (
            json.dumps(body).encode("utf-8")
            if body is not None
            else b""
        )
        headers = [(b"host", b"testserver")]
        if body is not None:
            headers.append((b"content-type", b"application/json"))
        if token is not None:
            headers.append(
                (b"authorization", f"Bearer {token}".encode("ascii"))
            )

        messages = []
        request_sent = False

        async def receive():
            nonlocal request_sent
            if request_sent:
                return {"type": "http.disconnect"}
            request_sent = True
            return {
                "type": "http.request",
                "body": request_body,
                "more_body": False,
            }

        async def send(message):
            messages.append(message)

        raw_path = path.encode("ascii")
        scope = {
            "type": "http",
            "asgi": {"version": "3.0", "spec_version": "2.3"},
            "http_version": "1.1",
            "method": method.upper(),
            "scheme": "http",
            "path": path,
            "raw_path": raw_path,
            "query_string": b"",
            "root_path": "",
            "headers": headers,
            "client": ("testclient", 50000),
            "server": ("testserver", 80),
            "state": {},
        }
        asyncio.run(self.app(scope, receive, send))

        response_start = next(
            item for item in messages
            if item["type"] == "http.response.start"
        )
        response_body = b"".join(
            item.get("body", b"")
            for item in messages
            if item["type"] == "http.response.body"
        )
        return ASGIResponse(
            response_start["status"],
            response_body.decode("utf-8"),
        )


class APIAuthorizationTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.tables = [
            Admin.__table__,
            Department.__table__,
            Employee.__table__,
            Project.__table__,
            ProjectMember.__table__,
            Task.__table__,
            TaskMember.__table__,
            TaskHistory.__table__,
            Notification.__table__,
            NotificationSetting.__table__,
        ]
        Base.metadata.create_all(self.engine, tables=self.tables)
        self.session_factory = sessionmaker(bind=self.engine)
        self.db = self.session_factory()
        self.department = Department(department_name="Test Engineering")
        self.admin = Admin(
            email="admin@example.test",
            hashed_password="isolated-test-hash",
            full_name="Test Admin",
            is_active=True,
        )
        self.employee = self._new_employee("EMP-AUTH-1")
        self.other_employee = self._new_employee("EMP-AUTH-2")
        self.inactive_employee = self._new_employee(
            "EMP-AUTH-INACTIVE",
            active=False,
        )
        self.db.add_all([
            self.department,
            self.admin,
            self.employee,
            self.other_employee,
            self.inactive_employee,
        ])
        self.db.flush()
        for employee in (
            self.employee,
            self.other_employee,
            self.inactive_employee,
        ):
            employee.department_id = self.department.id
        self.db.commit()

        self.admin_token = self._token("admin@example.test", "admin")
        self.employee_token = self._token(
            self.employee.email,
            "employee",
        )
        self.other_employee_token = self._token(
            self.other_employee.email,
            "employee",
        )
        self.inactive_employee_token = self._token(
            self.inactive_employee.email,
            "employee",
        )
        self.client = ASGIRequestClient(app)
        app.dependency_overrides[get_db] = self._override_get_db

        from app.services import task_service

        self.task_lock_patch = patch.object(
            task_service,
            "lock_employees",
            side_effect=self._lock_employees,
        )
        self.task_lock_patch.start()

    def tearDown(self):
        self.task_lock_patch.stop()
        app.dependency_overrides.clear()
        self.db.close()
        Base.metadata.drop_all(self.engine, tables=self.tables)
        self.engine.dispose()

    def _new_employee(self, employee_id, active=True):
        return Employee(
            employee_id=employee_id,
            full_name=f"Employee {employee_id}",
            email=f"{employee_id.lower()}@example.test",
            username=employee_id.lower(),
            hashed_password="isolated-test-hash",
            is_active=active,
        )

    def _token(self, subject, role):
        return create_access_token({"sub": subject, "role": role})

    def _override_get_db(self):
        db = self.session_factory()
        try:
            yield db
        finally:
            db.close()

    def _lock_employees(self, db, employee_ids):
        rows = (
            db.query(Employee)
            .filter(Employee.id.in_(employee_ids))
            .all()
        )
        return [
            {"id": row.id, "is_active": row.is_active}
            for row in rows
        ]

    def _project_payload(self, **overrides):
        payload = {
            "name": "Authorization project",
            "description": "Isolated request-level authorization test.",
            "startDate": date.today().isoformat(),
            "endDate": (date.today() + timedelta(days=7)).isoformat(),
            "status": "Pending",
        }
        payload.update(overrides)
        return payload

    def _task_payload(self, employee_ids=None, **overrides):
        payload = {
            "title": "Authorization task",
            "description": "Isolated request-level authorization test.",
            "deadline": (date.today() + timedelta(days=7)).isoformat(),
            "employeeIds": employee_ids or [self.employee.id],
        }
        payload.update(overrides)
        return payload

    def test_registration_requires_admin_and_returns_no_password(self):
        payload = {
            "employee_id": "EMP-REGISTERED",
            "full_name": "Registered Employee",
            "email": "registered@example.test",
            "username": "registered",
            "password": "Secure-test-password-1",
            "phone": "0771234567",
            "department": self.department.department_name,
            "designation": "Engineer",
            "joining_date": date.today().isoformat(),
            "employment_type": "Full-time",
            "status": "Active",
        }

        anonymous = self.client.request(
            "POST",
            "/employees/register",
            body=payload,
        )
        employee = self.client.request(
            "POST",
            "/employees/register",
            token=self.employee_token,
            body=payload,
        )
        self.assertEqual(anonymous.status_code, 401)
        self.assertEqual(employee.status_code, 403)

        admin = self.client.request(
            "POST",
            "/employees/register",
            token=self.admin_token,
            body=payload,
        )
        self.assertEqual(admin.status_code, 200)
        self.assertEqual(
            admin.json(),
            {
                "message": "Employee registered successfully",
                "employee_id": "EMP-REGISTERED",
            },
        )
        stored = (
            self.db.query(Employee)
            .filter(Employee.employee_id == "EMP-REGISTERED")
            .one()
        )
        self.assertNotEqual(
            stored.hashed_password,
            payload["password"],
        )
        self.assertTrue(
            verify_password(
                payload["password"],
                stored.hashed_password,
            )
        )
        self.assertNotIn("password", admin.json())
        self.assertNotIn("hashed_password", admin.json())

    def test_project_admin_routes_require_admin_and_support_crud(self):
        project = Project(
            name="Seed project",
            description="Used for authorization checks.",
            start_date=date.today(),
            end_date=date.today() + timedelta(days=7),
        )
        self.db.add(project)
        self.db.commit()
        project_id = project.id

        admin_only_requests = [
            ("GET", "/projects/", None),
            ("GET", "/projects/available-employees", None),
            ("GET", f"/projects/{project_id}", None),
            ("POST", "/projects/", self._project_payload()),
            (
                "PUT",
                f"/projects/{project_id}",
                self._project_payload(name="Updated project"),
            ),
            ("DELETE", f"/projects/{project_id}", None),
            ("GET", f"/projects/{project_id}/members", None),
            (
                "POST",
                f"/projects/{project_id}/members",
                {"employee_ids": [self.employee.id]},
            ),
            (
                "DELETE",
                f"/projects/{project_id}/members/{self.employee.id}",
                None,
            ),
        ]
        for method, path, body in admin_only_requests:
            with self.subTest(method=method, path=path, role="anonymous"):
                response = self.client.request(method, path, body=body)
                self.assertEqual(response.status_code, 401)
            with self.subTest(method=method, path=path, role="employee"):
                response = self.client.request(
                    method,
                    path,
                    token=self.employee_token,
                    body=body,
                )
                self.assertEqual(response.status_code, 403)

        from app.services import project_service

        def lock_project_for_test(db, requested_id):
            return project_service.get_project(db, requested_id), []

        with patch.object(
            project_service,
            "lock_project_with_employees",
            side_effect=lock_project_for_test,
        ), patch.object(
            project_service,
            "validate_project_employees",
        ):
            created = self.client.request(
                "POST",
                "/projects/",
                token=self.admin_token,
                body=self._project_payload(name="Admin-created project"),
            )
            self.assertEqual(created.status_code, 201)
            created_id = created.json()["id"]
            self.assertEqual(
                self.client.request(
                    "GET",
                    "/projects/",
                    token=self.admin_token,
                ).status_code,
                200,
            )
            self.assertEqual(
                self.client.request(
                    "GET",
                    f"/projects/{created_id}",
                    token=self.admin_token,
                ).status_code,
                200,
            )
            updated = self.client.request(
                "PUT",
                f"/projects/{created_id}",
                token=self.admin_token,
                body=self._project_payload(name="Admin-updated project"),
            )
            self.assertEqual(updated.status_code, 200, updated.body)
            self.assertEqual(updated.json()["name"], "Admin-updated project")
            deleted = self.client.request(
                "DELETE",
                f"/projects/{created_id}",
                token=self.admin_token,
            )
            self.assertEqual(deleted.status_code, 200)

    def test_employee_project_access_is_self_scoped_and_inactive_is_rejected(self):
        project = Project(
            name="Assigned project",
            description="Employee self-scope test.",
            start_date=date.today(),
            end_date=date.today() + timedelta(days=7),
        )
        self.db.add(project)
        self.db.commit()

        from app.services import project_member_service

        with patch.object(
            project_member_service,
            "validate_active_employees",
        ), patch.object(
            project_member_service,
            "lock_projects",
        ):
            assigned = self.client.request(
                "POST",
                f"/projects/{project.id}/members",
                token=self.admin_token,
                body={"employee_ids": [self.employee.id]},
            )
        self.assertEqual(assigned.status_code, 200)
        self.assertEqual(assigned.json()["assigned_count"], 1)

        own = self.client.request(
            "GET",
            f"/projects/employee/{self.employee.id}",
            token=self.employee_token,
        )
        self.assertEqual(own.status_code, 200)
        self.assertEqual(
            [item["id"] for item in own.json()],
            [project.id],
        )
        cross_employee = self.client.request(
            "GET",
            f"/projects/employee/{self.other_employee.id}",
            token=self.employee_token,
        )
        self.assertEqual(cross_employee.status_code, 403)

        admin = self.client.request(
            "GET",
            f"/projects/employee/{self.other_employee.id}",
            token=self.admin_token,
        )
        self.assertEqual(admin.status_code, 200)
        inactive = self.client.request(
            "GET",
            f"/projects/employee/{self.inactive_employee.id}",
            token=self.inactive_employee_token,
        )
        self.assertEqual(inactive.status_code, 403)

    def test_task_admin_routes_require_admin_and_support_crud(self):
        seed_task = Task(
            employee_id=self.employee.id,
            title="Seed task",
            description="Used for authorization checks.",
            deadline=date.today() + timedelta(days=7),
        )
        self.db.add(seed_task)
        self.db.commit()
        task_id = seed_task.id

        admin_only_requests = [
            ("GET", "/tasks/", None),
            ("GET", f"/tasks/{task_id}", None),
            ("GET", f"/tasks/{task_id}/history", None),
            ("POST", "/tasks/", self._task_payload()),
            (
                "PUT",
                f"/tasks/{task_id}",
                self._task_payload(status="In Progress"),
            ),
            (
                "PATCH",
                f"/tasks/{task_id}/status",
                {"status": "In Progress"},
            ),
            ("DELETE", f"/tasks/{task_id}", None),
        ]
        for method, path, body in admin_only_requests:
            with self.subTest(method=method, path=path, role="anonymous"):
                response = self.client.request(method, path, body=body)
                self.assertEqual(response.status_code, 401)
            with self.subTest(method=method, path=path, role="employee"):
                response = self.client.request(
                    method,
                    path,
                    token=self.employee_token,
                    body=body,
                )
                self.assertEqual(response.status_code, 403)

        created = self.client.request(
            "POST",
            "/tasks/",
            token=self.admin_token,
            body=self._task_payload(),
        )
        self.assertEqual(created.status_code, 201)
        created_id = created.json()["id"]
        self.assertEqual(
            self.client.request(
                "GET",
                "/tasks/",
                token=self.admin_token,
            ).status_code,
            200,
        )
        self.assertEqual(
            self.client.request(
                "GET",
                f"/tasks/{created_id}",
                token=self.admin_token,
            ).status_code,
            200,
        )
        updated = self.client.request(
            "PUT",
            f"/tasks/{created_id}",
            token=self.admin_token,
            body=self._task_payload(
                title="Admin-updated task",
                status="In Progress",
            ),
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["title"], "Admin-updated task")
        status_response = self.client.request(
            "PATCH",
            f"/tasks/{created_id}/status",
            token=self.admin_token,
            body={"status": "Completed"},
        )
        self.assertEqual(status_response.status_code, 200)
        self.assertEqual(status_response.json()["status"], "Completed")
        self.assertEqual(
            self.client.request(
                "GET",
                f"/tasks/{created_id}/history",
                token=self.admin_token,
            ).status_code,
            200,
        )
        deleted = self.client.request(
            "DELETE",
            f"/tasks/{created_id}",
            token=self.admin_token,
        )
        self.assertEqual(deleted.status_code, 200)

    def test_employee_task_membership_history_and_soft_delete_scope(self):
        shared = self.client.request(
            "POST",
            "/tasks/",
            token=self.admin_token,
            body=self._task_payload(
                employee_ids=[
                    self.employee.id,
                    self.other_employee.id,
                ],
                title="Shared employee task",
            ),
        )
        self.assertEqual(shared.status_code, 201)
        shared_id = shared.json()["id"]
        self.assertEqual(
            set(shared.json()["employeeIds"]),
            {self.employee.id, self.other_employee.id},
        )

        employee_tasks = self.client.request(
            "GET",
            "/employee/tasks/",
            token=self.other_employee_token,
        )
        self.assertEqual(employee_tasks.status_code, 200)
        self.assertEqual(
            [item["id"] for item in employee_tasks.json()],
            [shared_id],
        )
        own_task = self.client.request(
            "GET",
            f"/employee/tasks/{shared_id}",
            token=self.other_employee_token,
        )
        self.assertEqual(own_task.status_code, 200)
        self.assertEqual(
            self.client.request(
                "GET",
                f"/tasks/employee/{self.other_employee.id}",
                token=self.other_employee_token,
            ).status_code,
            200,
        )
        self.assertEqual(
            self.client.request(
                "GET",
                f"/tasks/{shared_id}",
                token=self.other_employee_token,
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.request(
                "GET",
                f"/tasks/{shared_id}/history",
                token=self.other_employee_token,
            ).status_code,
            403,
        )

        secondary_status = self.client.request(
            "PATCH",
            f"/employee/tasks/{shared_id}/status",
            token=self.other_employee_token,
            body={"status": "In Progress"},
        )
        self.assertEqual(secondary_status.status_code, 200)
        self.assertEqual(
            secondary_status.json()["status"],
            "In Progress",
        )

        own_history = self.client.request(
            "GET",
            f"/tasks/employee/{self.other_employee.id}/history",
            token=self.other_employee_token,
        )
        self.assertEqual(own_history.status_code, 200)
        self.assertTrue(
            all(
                item["employee_id"] == self.other_employee.id
                for item in own_history.json()
            )
        )
        self.assertEqual(
            self.client.request(
                "GET",
                f"/tasks/employee/{self.other_employee.id}/history",
                token=self.employee_token,
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.request(
                "GET",
                f"/tasks/employee/{self.other_employee.id}",
                token=self.employee_token,
            ).status_code,
            403,
        )

        other_only = self.client.request(
            "POST",
            "/tasks/",
            token=self.admin_token,
            body=self._task_payload(
                employee_ids=[self.employee.id],
                title="Single employee task",
            ),
        )
        self.assertEqual(other_only.status_code, 201)
        other_task_id = other_only.json()["id"]
        self.assertEqual(
            self.client.request(
                "GET",
                f"/employee/tasks/{other_task_id}",
                token=self.other_employee_token,
            ).status_code,
            404,
        )

        deleted = self.client.request(
            "DELETE",
            f"/tasks/{shared_id}",
            token=self.admin_token,
        )
        self.assertEqual(deleted.status_code, 200)
        remaining = self.client.request(
            "GET",
            "/employee/tasks/",
            token=self.other_employee_token,
        )
        self.assertEqual(remaining.status_code, 200)
        self.assertEqual(remaining.json(), [])
        self.assertEqual(
            self.client.request(
                "GET",
                f"/employee/tasks/{shared_id}",
                token=self.other_employee_token,
            ).status_code,
            404,
        )
        deleted_history = self.client.request(
            "GET",
            f"/tasks/employee/{self.other_employee.id}/history",
            token=self.other_employee_token,
        )
        self.assertEqual(deleted_history.status_code, 200)
        self.assertTrue(
            all(item["task_id"] != shared_id for item in deleted_history.json())
        )

    def test_missing_invalid_and_expired_tokens_are_rejected(self):
        no_token = self.client.request("GET", "/projects/")
        invalid_token = self.client.request(
            "GET",
            "/projects/",
            token="not-a-valid-token",
        )
        expired_token = jwt.encode(
            {
                "sub": "admin@example.test",
                "role": "admin",
                "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
            },
            SECRET_KEY,
            algorithm=ALGORITHM,
        )
        expired = self.client.request(
            "GET",
            "/projects/",
            token=expired_token,
        )
        self.assertEqual(no_token.status_code, 401)
        self.assertEqual(invalid_token.status_code, 401)
        self.assertEqual(expired.status_code, 401)

        inactive_project = self.client.request(
            "GET",
            f"/projects/employee/{self.inactive_employee.id}",
            token=self.inactive_employee_token,
        )
        inactive_tasks = self.client.request(
            "GET",
            "/employee/tasks/",
            token=self.inactive_employee_token,
        )
        self.assertEqual(inactive_project.status_code, 403)
        self.assertEqual(inactive_tasks.status_code, 403)

    def test_openapi_declares_authentication_for_affected_routes(self):
        paths = app.openapi()["paths"]
        self.assertTrue(paths["/employees/register"]["post"]["security"])

        for path, operations in paths.items():
            if path.startswith("/projects/"):
                for method, operation in operations.items():
                    if method not in {"get", "post", "put", "patch", "delete"}:
                        continue
                    self.assertTrue(
                        operation.get("security"),
                        f"Missing bearer security on {method.upper()} {path}",
                    )

            if path.startswith("/employee/tasks"):
                for method, operation in operations.items():
                    if method not in {"get", "patch"}:
                        continue
                    self.assertTrue(
                        operation.get("security"),
                        f"Missing bearer security on {method.upper()} {path}",
                    )

            if path.startswith("/tasks/"):
                for method, operation in operations.items():
                    if method not in {"get", "post", "put", "patch", "delete"}:
                        continue
                    self.assertTrue(
                        operation.get("security"),
                        f"Missing bearer security on {method.upper()} {path}",
                    )

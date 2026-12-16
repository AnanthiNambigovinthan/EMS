import unittest
from unittest.mock import patch

from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.connection import Base
from app.models.admin import Admin
from app.models.department import Department
from app.models.employee import Employee
from app.routers.admin.departments import router
from app.schemas.admin_employee_schema import AdminEmployeeUpdate
from app.schemas.department_schema import (
    DepartmentCreate,
    DepartmentUpdate,
)
from app.services.auth_dependency import (
    get_current_admin,
    get_current_user,
)
from app.services.department_service import (
    create_department,
    delete_department,
    get_department,
    update_department,
)
from app.services.admin_employee_service import update_employee


class DepartmentManagementTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(
            self.engine,
            tables=[
                Department.__table__,
                Employee.__table__,
                Admin.__table__,
            ],
        )
        self.session_factory = sessionmaker(bind=self.engine)
        self.db = self.session_factory()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(
            self.engine,
            tables=[
                Department.__table__,
                Employee.__table__,
                Admin.__table__,
            ],
        )
        self.engine.dispose()

    def create_department(self, name):
        return create_department(
            self.db,
            DepartmentCreate(department_name=name),
        )

    def create_employee(
        self,
        department_id,
        *,
        employee_id="EMP001",
        active=True,
    ):
        employee = Employee(
            employee_id=employee_id,
            full_name=f"Employee {employee_id}",
            email=f"{employee_id.lower()}@example.com",
            username=employee_id.lower(),
            hashed_password="isolated-test-hash",
            department_id=department_id,
            is_active=active,
        )
        self.db.add(employee)
        self.db.commit()
        return employee

    def test_create_update_head_and_department_details(self):
        department = self.create_department("Engineering")
        employee = self.create_employee(department["id"])

        updated = update_department(
            self.db,
            department["id"],
            DepartmentUpdate(
                department_name="Engineering",
                description="Builds products",
                location="North office",
                established_date="2020-05-01",
                head_employee_id=employee.id,
            ),
        )
        details = get_department(self.db, department["id"])

        self.assertEqual(updated["head_employee_name"], employee.full_name)
        self.assertEqual(updated["employee_count"], 1)
        self.assertEqual(details["employees"][0]["id"], employee.id)
        self.assertEqual(details["employees"][0]["employee_id"], "EMP001")
        self.assertEqual(details["established_date"].isoformat(), "2020-05-01")

    def test_duplicate_department_names_are_case_insensitive(self):
        self.create_department("Engineering")

        with self.assertRaises(HTTPException) as error:
            self.create_department("engineering")

        self.assertEqual(error.exception.status_code, 409)

    def test_head_must_be_active_and_assigned_to_department(self):
        department = self.create_department("Engineering")
        another_department = self.create_department("Finance")
        wrong_department_employee = self.create_employee(
            another_department["id"],
            employee_id="EMP002",
        )

        invalid_head_data = DepartmentUpdate(
            department_name="Engineering",
            head_employee_id=wrong_department_employee.id,
        )
        with self.assertRaises(HTTPException) as wrong_department_error:
            update_department(
                self.db,
                department["id"],
                invalid_head_data,
            )
        self.assertEqual(wrong_department_error.exception.status_code, 400)

        inactive_employee = self.create_employee(
            department["id"],
            employee_id="EMP003",
            active=False,
        )
        with self.assertRaises(HTTPException) as inactive_error:
            update_department(
                self.db,
                department["id"],
                DepartmentUpdate(
                    department_name="Engineering",
                    head_employee_id=inactive_employee.id,
                ),
            )
        self.assertEqual(inactive_error.exception.status_code, 400)

    def test_department_cannot_be_deleted_while_employees_are_assigned(self):
        department = self.create_department("Operations")
        employee = self.create_employee(department["id"])

        with self.assertRaises(HTTPException) as error:
            delete_department(self.db, department["id"])
        self.assertEqual(error.exception.status_code, 409)

        employee.department_id = None
        self.db.commit()
        result = delete_department(self.db, department["id"])
        self.assertEqual(result["id"], department["id"])

    def test_employee_transfer_clears_previous_department_head(self):
        department = self.create_department("Engineering")
        destination = self.create_department("Finance")
        employee = self.create_employee(department["id"])
        update_department(
            self.db,
            department["id"],
            DepartmentUpdate(
                department_name="Engineering",
                head_employee_id=employee.id,
            ),
        )

        with patch("app.services.admin_employee_service.lock_employees"):
            updated_employee = update_employee(
                self.db,
                employee.id,
                AdminEmployeeUpdate(
                    employee_id=employee.employee_id,
                    full_name=employee.full_name,
                    email=employee.email,
                    username=employee.username,
                    phone="1234567890",
                    department_id=destination["id"],
                    designation="Analyst",
                    joining_date="2022-01-01",
                    employment_type="Full-time",
                    is_active=True,
                ),
            )

        self.assertEqual(
            updated_employee.department_id,
            destination["id"],
        )
        self.assertIsNone(
            self.db.get(Department, department["id"]).head_employee_id
        )

    def test_admin_authorization_is_required(self):
        self.assertTrue(
            any(
                dependency.dependency is get_current_admin
                for dependency in router.dependencies
            )
        )

        with self.assertRaises(HTTPException) as role_error:
            get_current_admin(
                current_user={"sub": "employee@test.local", "role": "employee"},
                db=self.db,
            )
        self.assertEqual(role_error.exception.status_code, 403)

        credentials = HTTPAuthorizationCredentials(
            scheme="Bearer",
            credentials="invalid-isolated-test-token",
        )
        with self.assertRaises(HTTPException) as token_error:
            get_current_user(credentials=credentials)
        self.assertEqual(token_error.exception.status_code, 401)

        admin = Admin(
            email="admin@test.local",
            hashed_password="isolated-test-hash",
            is_active=True,
        )
        self.db.add(admin)
        self.db.commit()
        self.assertEqual(
            get_current_admin(
                current_user={"sub": admin.email, "role": "admin"},
                db=self.db,
            ).email,
            admin.email,
        )
        admin.is_active = False
        self.db.commit()
        with self.assertRaises(HTTPException) as inactive_admin_error:
            get_current_admin(
                current_user={"sub": admin.email, "role": "admin"},
                db=self.db,
            )
        self.assertEqual(inactive_admin_error.exception.status_code, 403)

    def test_employee_deactivation_clears_department_head(self):
        department = self.create_department("Operations")
        employee = self.create_employee(department["id"])
        update_department(
            self.db,
            department["id"],
            DepartmentUpdate(
                department_name="Operations",
                head_employee_id=employee.id,
            ),
        )

        with (
            patch("app.services.admin_employee_service.lock_employees"),
            patch(
                "app.services.admin_employee_service.validate_employee_deactivation"
            ),
        ):
            updated_employee = update_employee(
                self.db,
                employee.id,
                AdminEmployeeUpdate(
                    employee_id=employee.employee_id,
                    full_name=employee.full_name,
                    email=employee.email,
                    username=employee.username,
                    phone="1234567890",
                    department_id=department["id"],
                    designation="Analyst",
                    joining_date="2022-01-01",
                    employment_type="Full-time",
                    is_active=False,
                ),
            )

        self.assertFalse(updated_employee.is_active)
        self.assertIsNone(
            self.db.get(Department, department["id"]).head_employee_id
        )


if __name__ == "__main__":
    unittest.main()

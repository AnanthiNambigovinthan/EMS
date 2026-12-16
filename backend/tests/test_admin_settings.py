import unittest
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import MetaData, Text, create_engine, event
from sqlalchemy.orm import sessionmaker

from app.models.admin import Admin
from app.models.company_setting import CompanySetting
from app.routers.admin_router import router as admin_router
from app.routers.admin.settings import router as company_settings_router
from app.schemas.admin_schema import AdminPasswordUpdate, AdminProfileUpdate
from app.schemas.company_settings_schema import CompanySettingsUpdate
from app.services import admin_settings_service
from app.services.auth_dependency import get_current_admin


class AdminSettingsTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        @event.listens_for(self.engine, "connect")
        def add_char_length(dbapi_connection, _):
            dbapi_connection.create_function(
                "CHAR_LENGTH",
                1,
                lambda value: len(value) if value is not None else None,
            )

        self.company_table = CompanySetting.__table__.to_metadata(MetaData())
        self.company_table.c.logo.type = Text()
        Admin.__table__.create(self.engine)
        self.company_table.create(self.engine)
        self.db = sessionmaker(bind=self.engine)()
        self.admin = Admin(
            email="admin@example.com",
            hashed_password="isolated-test-hash",
            full_name="Test Admin",
            is_active=True,
        )
        self.other_admin = Admin(
            email="other@example.com",
            hashed_password="isolated-test-hash",
            full_name="Other Admin",
            is_active=True,
        )
        self.db.add_all([self.admin, self.other_admin])
        self.db.commit()

    def tearDown(self):
        self.db.close()
        self.company_table.drop(self.engine)
        Admin.__table__.drop(self.engine)
        self.engine.dispose()

    def test_company_settings_validate_and_upsert_singleton(self):
        payload = CompanySettingsUpdate(
            name="Example Company",
            email="",
            phone="",
            website="https://example.test",
            companySize="11-50",
        )

        created = admin_settings_service.update_company_settings(
            self.db,
            payload,
        )
        updated = admin_settings_service.update_company_settings(
            self.db,
            CompanySettingsUpdate(name="Updated Company"),
        )

        self.assertEqual(self.db.query(CompanySetting).one().id, 1)
        self.assertIsNone(created["email"])
        self.assertEqual(created["website"], "https://example.test")
        self.assertEqual(updated["name"], "Updated Company")
        self.assertEqual(self.db.query(CompanySetting).count(), 1)

    def test_company_settings_reject_invalid_fields(self):
        invalid_payloads = [
            {"name": "Valid", "email": "not-an-email"},
            {"name": "Valid", "phone": "123"},
            {"name": "Valid", "website": "javascript:alert(1)"},
            {"name": "Valid", "companySize": "unlimited"},
            {"name": "   "},
        ]
        for data in invalid_payloads:
            with self.subTest(data=data), self.assertRaises(ValidationError):
                CompanySettingsUpdate(**data)

    def test_profile_update_is_limited_to_current_admin_and_hides_hash(self):
        payload = AdminProfileUpdate(
            email="admin-updated@example.com",
            fullName="Updated Admin",
            phone="",
        )
        with patch.object(
            admin_settings_service,
            "create_access_token",
            return_value="isolated-token",
        ):
            result = admin_settings_service.update_admin_profile(
                self.db,
                self.admin,
                payload,
            )

        self.assertEqual(result["email"], "admin-updated@example.com")
        self.assertEqual(result["full_name"], "Updated Admin")
        self.assertEqual(result["access_token"], "isolated-token")
        self.assertNotIn("hashed_password", result)
        self.assertEqual(self.other_admin.email, "other@example.com")

    def test_profile_rejects_duplicate_or_missing_email(self):
        with self.assertRaises(ValidationError):
            AdminProfileUpdate(email=None)

        duplicate = AdminProfileUpdate(email=self.other_admin.email)
        with self.assertRaises(HTTPException) as error:
            admin_settings_service.update_admin_profile(
                self.db,
                self.admin,
                duplicate,
            )
        self.assertEqual(getattr(error.exception, "status_code", None), 409)

    def test_password_limits_and_company_endpoint_admin_protection(self):
        AdminPasswordUpdate(
            current_password="Current1!",
            new_password="SecureNew1!",
        )
        with self.assertRaises(ValidationError):
            AdminPasswordUpdate(
                current_password="Current1!",
                new_password="A" * 24 + "é" * 25 + "a1!",
            )

        self.assertTrue(any(
            dependency.dependency is get_current_admin
            for dependency in company_settings_router.dependencies
        ))
        for route in admin_router.routes:
            if route.path in {"/admin/profile", "/admin/change-password"}:
                self.assertTrue(any(
                    dependency.call is get_current_admin
                    for dependency in route.dependant.dependencies
                ))


if __name__ == "__main__":
    unittest.main()

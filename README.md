# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Admin department management

The admin department API is mounted at `/admin/departments` and requires an
active admin bearer token. Before using these endpoints against MySQL, apply
the one-time migration in
`backend/migrations/2026_12_16_department_management.sql`. It adds department
location, established date, and an optional employee head reference to the
existing `departments` table; it does not create another table. Department
records are managed in MySQL and are excluded from browser-local data backups.

## Admin announcements and notifications

Phase 6 reuses the existing `announcements`, `announcement_reads`,
`notifications`, and `notification_settings` tables; no migration is required.
Admin communication endpoints require an active admin bearer token:

- `/admin/announcements` supports listing, filtering, create, update and delete.
- `/admin/notifications` supports filtering, read status and unread counts.
- `/admin/notifications/settings` reads and updates the existing global event preferences.

Employee-scoped notification and active-announcement read APIs are available at
`/employee/notifications` and `/employee/announcements`; the Employee Panel UI
was intentionally left unchanged. Announcements are currently sent to all
active employees. The existing `event_date` is treated as the active-through
date, and future-scheduled publication is not supported. Notification
deduplication is application-level because the existing schema has no event
uniqueness key.

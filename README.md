# School Management System — Django REST + React (سامانه مدیریت تعلیمی مکتب)

A full-featured, RTL Dari/Farsi school management platform tailored for the **Afghanistan Ministry of Education (وزارت معارف افغانستان)**, separated into a **Django 5.2 REST API (`backend/`)** with JWT authentication and a **React 19 + Vite SPA (`frontend/`)**.

> **Branch Overview**
> - **`react` (this branch):** Decoupled architecture — **Django REST Framework + SimpleJWT** backend (`backend/`) and **React 19 + Vite + React Router 7** frontend (`frontend/`).
> - **`main`:** Monolithic full-stack Django template application.

---

## Architecture Highlights

- **Decoupled Backend (`backend/`):** RESTful JSON API under `/api/` built with Django REST Framework (`3.17`) and `djangorestframework-simplejwt` (`5.5`), preserving all existing domain services (MoE exam grading, finance, timetable conflict checks, MoE curriculum rules, and teacher portal business logic).
- **Modern React SPA (`frontend/`):** Responsive RTL Dari/Farsi interface built with React 19, Vite 6, React Router 7, custom confirmation modals, print-ready A4 sheets (`اطلاع‌نامه`, fee receipts, timetables), and zero-config Vite `/api` proxying in development.
- **Role-Based JWT Auth & Isolation:**
  - `/api/auth/login/` issues JWT tokens (`8h` access / `7d` refresh) and auto-detects user roles (`admin` vs `teacher`).
  - Administrators are directed to the Admin Dashboard; teachers are directed automatically to `/teachers` and enforced on the API side via `IsAdminUserOnly` / `IsTeacherOrAdmin` (`403 Forbidden` on admin routes).
- **CORS Support:** Built-in `core.middleware.SimpleCorsMiddleware` configured via `CORS_ALLOWED_ORIGINS`.

---

## Core Modules

- **Admin Overview & Lookups:** KPIs, Afghanistan's **34 provinces and 380+ districts**, academic years, and **Jalali (`jdatetime`)** dates.
- **Students, Teachers/Staff & Classes:** Searchable/paginated directories, full create/detail/edit flows, and soft disable with custom confirmation modals.
- **Monthly Attendance & Assessments:** Sheet-style bulk monthly entry and review per class and subject.
- **Subjects & MoE Curriculum (`نصاب تعلیمی`):** Primary (**ابتدائیه**), Middle (**متوسطه**), and High (**لیسه**) curriculum standards, per-class assignment matrix, and deletion protection when exam marks exist.
- **Exams & MoE Grading (`امتحانات و نتایج`):**
  - Mid-term (`چهارونیم ماهه`: max `40`, pass `>= 16`) + Annual (`سالانه`: max `60`, pass `>= 24`) = `100` (pass `>= 40`).
  - Conditional exam support (`امتحان مشروطی`), automated statuses (`کامیاب`, `مشروط`, `ناکام`, `محروم`, `معذرتی`), MoE grades (`الف` through `و`), honor ranks (`اول نمره / دوم نمره / سوم نمره`), Shaqqa bulk entry, Jadwal Nataij, and A4 Etlanama report cards.
- **Finance (`بخش مالی`):** Tuition/fee collection, automatic Afghan currency wording (`افغانی` in words) on printable receipts, expenses, and financial summary reports.
- **6-Day Timetable (`تقسیم اوقات درسی`):** Saturday–Thursday, 6 periods/day (`۰۸:۰۰ – ۱۲:۵۰`) + recess after Period 3, automatic teacher/class double-booking detection, and Class/Teacher/Master views.
- **Teacher Portal (`/teachers`):** Teacher KPIs, today's teaching schedule, class attendance, subject assessments, Shaqqa marks, personal & class timetables, and student roster.

---

## Project Structure (`react` branch)

```text
school/
├── backend/
│   ├── api/                 # DRF permissions, serializers, auth/admin/academic/teacher views & URLs
│   ├── accounts/            # Django user authentication app
│   ├── core/                # settings.py (DRF, SimpleJWT, CORS), middleware.py, urls.py, utils.py
│   ├── dashboard/           # Core models, forms & services/ (exam, finance, timetable, subject)
│   ├── teachers/            # Teacher portal services & legacy template views
│   ├── scratch/             # Seeders, API verification (test_api.py) & module tests
│   ├── manage.py
│   └── requirements.txt
└── frontend/
    ├── public/assets/       # FontAwesome icons, Vazirmatn fonts, logo
    ├── src/
    │   ├── api/             # Fetch wrapper with JWT token refresh & error handling (client.js)
    │   ├── components/      # RTL Layout, sidebar/topbar & ConfirmModal
    │   ├── context/         # AuthContext (JWT session & role routing)
    │   ├── pages/admin/     # Admin Dashboard, Students, Workers, Classes, Attendance, Assessments, Subjects, Exams, Finance, Timetable
    │   ├── pages/teacher/   # Teacher Portal pages (TeacherPages.jsx)
    │   ├── styles/          # Consolidated RTL stylesheet (app.css)
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    ├── package.json
    └── vite.config.js       # Dev server (port 5173) + /api proxy -> http://127.0.0.1:8000
```

---

## Quick Start

### 1. Run the Backend (Django REST API — Port `8000`)

From the repository root using `.venv`:

```powershell
# Install dependencies (if setting up fresh)
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Verify configuration and apply migrations
.venv\Scripts\python.exe backend\manage.py check
.venv\Scripts\python.exe backend\manage.py migrate

# Start the API server
.venv\Scripts\python.exe backend\manage.py runserver 8000
```

**Optional Backend Environment Variables (`backend/core/settings.py`):**
- `DJANGO_SECRET_KEY`
- `DJANGO_DEBUG` (`True` / `False`)
- `DJANGO_ALLOWED_HOSTS` (default: `*`)
- `CORS_ALLOWED_ORIGINS` (default: `http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000`)

---

### 2. Run the Frontend (React + Vite — Port `5173`)

> **Windows PowerShell note:** If `npm.ps1` is blocked by execution policy, use `npm.cmd`.

```powershell
cd frontend

# Install dependencies (first time)
npm.cmd install

# Start Vite dev server (proxies /api/* to http://127.0.0.1:8000)
npm.cmd run dev

# Build production bundle (outputs to frontend/dist/)
npm.cmd run build
```

For production deployments where the API runs on a separate domain/origin, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_BASE_URL`.

---

## REST API Overview (`/api/`)

| Area | Base Endpoints |
| :--- | :--- |
| **Auth & Lookups** | `/api/auth/login/`, `/api/auth/refresh/`, `/api/auth/me/`, `/api/lookups/` |
| **Admin Dashboard** | `/api/dashboard/overview/` |
| **Students / Workers / Classes** | `/api/students/`, `/api/workers/`, `/api/classes/` (+ `/<id>/`, `/<id>/disable/`) |
| **Attendance & Assessments** | `/api/attendance/`, `/api/attendance/sheet/`, `/api/assessments/`, `/api/assessments/sheet/` |
| **Subjects & Curriculum** | `/api/subjects/`, `/api/subjects/class-matrix/`, `/api/subjects/<id>/toggle-status/` |
| **Exams (MoE)** | `/api/exams/dashboard/`, `/api/exams/shaqqa/`, `/api/exams/jadwal-nataij/`, `/api/exams/attendance/` |
| **Finance** | `/api/finance/fees/`, `/api/finance/expenses/`, `/api/finance/report/` |
| **Timetable** | `/api/timetable/?mode=class\|teacher\|master`, `/api/timetable/slot/` |
| **Teacher Portal** | `/api/teacher-portal/dashboard/`, `attendance/`, `assessment/`, `shaqqa/`, `timetable/`, `students/` |

---

## Verification & Automated Tests

```powershell
# Django system check
.venv\Scripts\python.exe backend\manage.py check

# REST API, JWT, CORS & role-isolation suite
.venv\Scripts\python.exe backend\scratch\test_api.py

# Domain & module verification suites
.venv\Scripts\python.exe backend\scratch\test_full_system.py
.venv\Scripts\python.exe backend\scratch\test_subject_module.py
.venv\Scripts\python.exe backend\scratch\test_finance_module.py
.venv\Scripts\python.exe backend\scratch\test_timetable_module.py

# Frontend production build check
cd frontend; npm.cmd run build
```

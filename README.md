# School Management System (سامانه مدیریت تعلیمی مکتب)

A comprehensive, RTL Dari/Farsi web application tailored for the **Afghanistan Ministry of Education (وزارت معارف افغانستان)** school workflow — covering student & staff administration, monthly attendance and assessments, MoE curriculum management, automated exam grading & printable report cards, finance with Dari receipts, a 6-day conflict-checked timetable, and a dedicated teacher portal.

> **Branch Overview**
> - **`main` (this branch):** Full-stack monolithic **Django 5.2** application using server-rendered Django templates (`templates/`, `static/`).
> - **`react`:** Decoupled **Django REST Framework + SimpleJWT** backend (`backend/`) and **React 19 + Vite** SPA frontend (`frontend/`).

---

## Key Features

### 1. Role-Based Access & Dedicated Teacher Portal
- Automatic role detection upon login (`accounts/`): administrators are routed to `/dashboard/`, while teachers are routed directly to their dedicated workspace at `/teachers/`.
- **Teacher Portal (`/teachers/`):** Daily class schedule card, KPIs, monthly attendance entry, monthly subject assessments, Shaqqa exam mark entry, personal & class timetables, student lists, and profile view.

### 2. Students, Staff & Class Management
- Complete registration, detail, edit, and soft-disable workflows with custom confirmation dialogs (preserving database history).
- Full Afghanistan **34 provinces and 380+ districts** lookup data, academic years, and **Jalali (`jdatetime`)** calendar support.

### 3. Subject & MoE Curriculum Management (`نصاب تعلیمی`)
- Flexible subject registry mapped to Afghan educational stages: **ابتدائیه** (Primary), **متوسطه** (Middle), and **لیسه** (High School).
- One-click **Apply MoE Standard Curriculum**, per-class subject assignment matrix, deletion safety checks (protecting subjects with recorded marks), and A4 printable class curriculum sheets.

### 4. Exams & Grading Module (`امتحانات و نتایج` — MoE Compliant)
Implements official Ministry of Education rules:
- **Two Exam Periods:** Mid-term (`چهارونیم ماهه`: max `40`, pass `>= 16`) + Annual (`سالانه`: max `60`, pass `>= 24`) = Total `100` (pass `>= 40`).
- **Conditional Exams (`امتحان مشروطی`):** Supports conditional score entry for students failing 1–3 subjects.
- **Automated Annual Result Status:** `کامیاب` (Passed), `مشروط` (Conditional, 1–3 failed subjects), `ناکام` (Failed, 4+ failed subjects), `محروم` (Deprived), and `معذرتی` (Excused).
- **MoE Grading & Class Ranking:** Grades **الف** (`90–100%`), **ب** (`80–89%`), **ج** (`70–79%`), **د** (`55–69%`), **هـ** (`40–54%`), **و** (`< 40%`), plus automatic **اول نمره / دوم نمره / سوم نمره** honor ranks.
- **Bulk Shaqqa (`شقه نمرات`), Master Sheet (`جدول نتایج`), & A4 Printable Report Card (`اطلاع‌نامه`).**

### 5. Finance Management (`بخش مالی`)
- Student fee collection with automatic remaining-balance calculation and printable Dari receipts converting amounts into **Afghan currency wording (`افغانی` in words)**.
- School expense tracking and financial summary reports (revenue, expenses, net balance, monthly breakdown).

### 6. 6-Day Timetable (`تقسیم اوقات درسی`)
- Saturday–Thursday school week, 6 teaching periods/day (`۰۸:۰۰ – ۱۲:۵۰`) with a 20-minute recess (`۱۰:۱۵ – ۱۰:۳۵`) after Period 3.
- Automatic **conflict detection** preventing teacher or class double-booking.
- Class, Teacher, and Master school-wide matrix views plus A4 printable schedules.

---

## Tech Stack

- **Backend & Templates:** Python, Django 5.2, Django Templates (RTL Dari/Farsi, Vazirmatn & FontAwesome), `jdatetime` 6.1
- **Database:** SQLite (`db.sqlite3` local) / PostgreSQL-ready (`psycopg` 3.3)
- **Static & Production:** WhiteNoise 6.12, Gunicorn 26.2

---

## Project Structure (`main` branch)

```text
school/
├── accounts/           # Authentication, login/logout & role-based redirect
├── core/               # Project settings, root URLs, shared utilities
├── dashboard/          # Admin portal: models, forms, views, services/ (exam, finance, timetable, subject)
├── teachers/           # Dedicated teacher portal app, services & views
├── templates/          # Shared base & app-specific HTML templates (RTL)
├── static/             # CSS, JS, fonts, icons & images
├── scratch/            # Seed scripts & automated verification test suites
├── manage.py
└── requirements.txt
```

---

## Quick Start

From the project root (using the `.venv` virtual environment):

```powershell
# 1. Activate virtual environment (Windows PowerShell)
.\.venv\Scripts\Activate.ps1

# 2. Install dependencies (if setting up fresh)
pip install -r requirements.txt

# 3. Validate configuration and apply migrations
python manage.py check
python manage.py migrate

# 4. Run the development server
python manage.py runserver 8000
```

### Main URLs
- **Login & Auto Role Redirect:** `http://127.0.0.1:8000/`
- **Admin Dashboard:** `http://127.0.0.1:8000/dashboard/`
- **Teacher Portal:** `http://127.0.0.1:8000/teachers/`
- **Django Admin:** `http://127.0.0.1:8000/admin/`

---

## Running Verification Tests

```powershell
.venv\Scripts\python.exe manage.py check
.venv\Scripts\python.exe scratch\test_full_system.py
.venv\Scripts\python.exe scratch\test_subject_module.py
.venv\Scripts\python.exe scratch\test_finance_module.py
.venv\Scripts\python.exe scratch\test_timetable_module.py
.venv\Scripts\python.exe scratch\test_teachers_app.py
```

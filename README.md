# سامانه مدیریت تعلیمی مکتب (Django REST Backend + React Frontend)

پروژه به دو بخش مجزا تفکیک شده است:
- **`backend/`**: سرور Django 5.2 + Django REST Framework + SimpleJWT شامل منطق نمره‌دهی وزارت معارف افغانستان، امور مالی، تقسیم اوقات درسی ۶ روزه، نصاب تعلیمی و پورتال اساتید.
- **`frontend/`**: رابط کاربری مدرن React 19 + Vite + React Router (RTL دری/فارسی).

---

## ۱. راه‌اندازی و اجرای Backend (Django API)

از ریشه پروژه (با محیط مجازی `.venv`):

```powershell
# بررسی پیکربندی جنگو
.venv\Scripts\python.exe backend\manage.py check

# اعمال مایگریشن‌ها (در صورت نیاز)
.venv\Scripts\python.exe backend\manage.py migrate

# اجرای سرور API روی پورت 8000
.venv\Scripts\python.exe backend\manage.py runserver 8000
```

آدرس‌های کلیدی Backend:
- API Base: `http://127.0.0.1:8000/api/`
- JWT Login: `POST http://127.0.0.1:8000/api/auth/login/`
- JWT Refresh: `POST http://127.0.0.1:8000/api/auth/refresh/`
- پنل ادمین جنگو: `http://127.0.0.1:8000/admin/`

متغیرهای محیطی اختیاری Backend (`backend/core/settings.py`):
- `DJANGO_SECRET_KEY`
- `DJANGO_DEBUG` (`True` / `False`)
- `DJANGO_ALLOWED_HOSTS` (پیش‌فرض `*`)
- `CORS_ALLOWED_ORIGINS` (پیش‌فرض `http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000`)

---

## ۲. راه‌اندازی و اجرای Frontend (React + Vite)

```powershell
cd frontend

# نصب وابستگی‌ها (بار اول)
npm.cmd install

# اجرای سرور توسعه React روی پورت 5173 (با پروکسی خودکار /api -> 8000)
npm.cmd run dev

# ساخت نسخه نهایی تولیدی (Production Build)
npm.cmd run build
```

در حالت توسعه، درخواست‌های `/api/*` از طریق `frontend/vite.config.js` به سرور جنگو (`http://127.0.0.1:8000`) پروکسی می‌شوند. برای تنظیم آدرس دلخواه API در محیط تولید، فایل `frontend/.env.example` را به `frontend/.env` کپی کنید (`VITE_API_BASE_URL`).

---

## ۳. تست و بررسی سلامت سیستم

```powershell
# بررسی سلامت جنگو
.venv\Scripts\python.exe backend\manage.py check

# اجرای تست‌های جامع سیستم (در مسیر backend)
.venv\Scripts\python.exe backend\scratch\test_full_system.py
.venv\Scripts\python.exe backend\scratch\test_subject_module.py
.venv\Scripts\python.exe backend\scratch\test_finance_module.py
.venv\Scripts\python.exe backend\scratch\test_timetable_module.py
```

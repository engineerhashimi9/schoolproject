<div align="center">

# 🏫 سامانه جامع مدیریت تعلیمی مکتب
### نسخه تفکیک‌شده: Django REST API + React 19 SPA

**مطابق با طرزالعمل رسمی امتحانات، نصاب تعلیمی و تقسیم اوقات وزارت معارف افغانستان 🇦🇫**

<br/>

![Django](https://img.shields.io/badge/Django-5.2-092E20?style=for-the-badge&logo=django&logoColor=white)
![DRF](https://img.shields.io/badge/Django_REST-3.17-A30000?style=for-the-badge&logo=django&logoColor=white)
![SimpleJWT](https://img.shields.io/badge/JWT_Auth-SimpleJWT_5.5-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7.5-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)

<br/>

[✨ امکانات کلیدی](#-امکانات-کلیدی-سیستم) •
[🏗️ معماری سیستم](#️-معماری-و-نحوه-عملکرد-سیستم) •
[📘 قوانین معارف](#-طرزالعمل-رسمی-وزارت-معارف-در-سیستم) •
[📂 ساختار پروژه](#-ساختار-پروژه-شاخه-react) •
[🚀 نصب و اجرا](#-راهنمای-نصب-و-اجرا) •
[🔌 مستندات API](#-مسیرهای-کلیدی-rest-api) •
[🧪 تست‌ها](#-تست-و-بررسی-سلامت-سیستم)

</div>

---

> **📌 مقایسه شاخه‌های پروژه (Branches)**
>
> | شاخه | معماری | تکنالوژی |
> | :--- | :--- | :--- |
> | **`react`** *(شاخه فعلی)* | **Backend + Frontend مجزا** | `Django REST Framework + SimpleJWT` در `backend/` و `React 19 + Vite` در `frontend/` |
> | **`main`** | **سیستم یکپارچه (Monolith)** | `Django 5.2` همراه با قالب‌های سمت سرور (`templates/` و `static/`) |

---

## ✨ امکانات کلیدی سیستم

<table>
<tr>
<td width="50%" valign="top">

### 🔐 احراز هویت هوشمند و تفکیک نقش‌ها
- صدور توکن **JWT** (`۸` ساعت دسترسی و `۷` روز تمدید) در مسیر `/api/auth/login/`.
- **تشخیص خودکار نقش کاربر:** مدیر/ادمین به داشبورد مدیریت و استاد به‌گونه خودکار به **کارتابل اختصاصی استاد (`/teachers`)** هدایت می‌شود.
- محافظت کامل سمت سرور با کلاس‌های دسترسی `IsAdminUserOnly` و `IsTeacherOrAdmin` (مسدودسازی دسترسی استاد به مسیرهای ادمین با کد `403`).

</td>
<td width="50%" valign="top">

### 👨‍🏫 کارتابل اختصاصی اساتید (`/teachers`)
- نمایش کارت برنامه تدریس **امروز** همراه با زنگ تفریح، ساعت‌های آزاد و روزهای رخصتی (جمعه).
- ثبت مستقیم **حاضری روزانه/ماهوار صنف** و **ارزیابی ماهوار مضامین**.
- ثبت **شقه نمرات امتحانات** برای مضامین و صنف‌های تحت تدریس استاد.
- مشاهده **تقسیم اوقات شخصی و صنفی**، لیست شاگردان و پروفایل استاد (با قابلیت تعویض استاد برای ادمین).

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🎓 مدیریت شاگردان، اساتید و صنوف
- ثبت‌نام، ویرایش، مشاهده جزئیات و **غیرفعال‌سازی امن** با مودال تایید اختصاصی (بدون حذف داده‌های تاریخی).
- پشتیبانی از **۳۴ ولایت و ۳۸۰+ ولسوالی افغانستان** و تقویم هجری شمسی (`jdatetime`).
- مدیریت صنوف درسی، نگران صنف و انتساب شاگردان به سال تعلیمی فعال.

</td>
<td width="50%" valign="top">

### 📚 نصاب تعلیمی و مضامین معارف
- دسته‌بندی مضامین بر اساس دوره‌های **ابتدائیه**، **متوسطه** و **لیسه**.
- دکمه **اعمال نصاب معیاری وزارت معارف** برای هر صنف با یک کلیک.
- ماتریکس انتساب مضامین به صنف‌ها، جلوگیری از حذف مضامینی که نمره ثبت‌شده دارند، و چاپ A4 نصاب صنف.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 📝 امتحانات و نتایج (شقه، جدول و اطلاع‌نامه)
- ثبت گروهی **شقه نمرات**، **ضوابط حاضری امتحانات** (حاضر، غیرحاضر، مریض، رخصت) و **جدول جامع نتایج صنف**.
- محاسبه خودکار فیصدی، درجه، وضعیت سالانه و مقام‌های افتخاری (**اول نمره، دوم نمره، سوم نمره**).
- صفحه چاپی معیاری A4 **اطلاع‌نامه رسمی شاگرد** آماده پرنت.

</td>
<td width="50%" valign="top">

### 💰 امور مالی و 🗓️ تقسیم اوقات ۶ روزه
- ثبت فیس شاگردان با محاسبه خودکار باقی‌مانده و صدور **رسید چاپی با تبدیل مبلغ به حروف افغانی**.
- مدیریت مصارف مکتب و گزارش بیلانس مالی (عواید، مصارف و خالص).
- تنظیم **تقسیم اوقات شنبه تا پنج‌شنبه (۶ ساعت درسی)** با **جلوگیری خودکار از تداخل استاد یا صنف** و نمایش صنفی، استادی و عمومی.

</td>
</tr>
</table>

---

## 🏗️ معماری و نحوه عملکرد سیستم

```mermaid
flowchart LR
    U["مرورگر کاربر (RTL دری)"] --> FE["React 19 + Vite SPA\nپورت 5173"]
    FE -->|"درخواست‌های /api/*\n(Vite Proxy / VITE_API_BASE_URL)"| CORS["CORS Middleware & JWT Auth\nپورت 8000"]
    CORS --> PERM{"بررسی نقش کاربر\n(Admin یا Teacher)"}
    PERM -->|"Admin"| API_ADMIN["API مدیریت، امتحانات، مالی و تقسیم اوقات\n(/api/dashboard, /api/exams, ...)"]
    PERM -->|"Teacher"| API_TEACHER["API کارتابل اساتید\n(/api/teacher-portal/*)"]
    API_ADMIN --> SVC["سرویس‌های قوانین معارف\n(exam, finance, timetable, subject)"]
    API_TEACHER --> SVC
    SVC --> DB[("SQLite / PostgreSQL\ndb.sqlite3")]
```

---

## 📘 طرزالعمل رسمی وزارت معارف در سیستم

<details open>
<summary><b>۱. سیستم نمرات، مشروطی و درجه‌بندی امتحانات</b></summary>

| بخش امتحان / معیار | سقف نمره | حد کامیابی | توضیحات |
| :--- | :---: | :---: | :--- |
| **امتحان چهارونیم ماهه** | `۴۰` | `۱۶` | ثبت در شقه همراه با کنترول ورودی |
| **امتحان سالانه** | `۶۰` | `۲۴` | شرط کامیابی مضمون: سالانه `>= ۲۴` و مجموع `>= ۴۰` |
| **مجموع نمره مضمون** | `۱۰۰` | `۴۰` | جمع خودکار چهارونیم ماهه + سالانه |
| **امتحان مشروطی** | `۱۰۰` | `۴۰` | ویژه شاگردانی که در `۱` تا `۳` مضمون ناکام شده‌اند |

- **نتیجه نهایی شاگرد:** `کامیاب` (قبولی تمام مضامین) • `مشروط` (`۱` تا `۳` مضمون) • `ناکام / تکرار صنف` (`۴` مضمون یا بیشتر) • `محروم` (`is_mahroom`) • `معذرتی` (`is_mazrati`)
- **درجه‌بندی معیاری:** **الف** (`۹۰–۱۰۰٪`) • **ب** (`۸۰–۸۹٪`) • **ج** (`۷۰–۷۹٪`) • **د** (`۵۵–۶۹٪`) • **هـ** (`۴۰–۵۴٪`) • **و** (`کمتر از ۴۰٪`)

</details>

<details>
<summary><b>۲. ساختار تقسیم اوقات رسمی ۶ روزه</b></summary>

- **روزهای تعلیمی:** شنبه، یک‌شنبه، دوشنبه، سه‌شنبه، چهارشنبه، پنج‌شنبه *(جمعه رخصتی عمومی)*
- **ساعات درسی:** ۶ ساعت روزانه (`ساعت اول ۰۸:۰۰–۰۸:۴۵` تا `ساعت ششم ۱۲:۰۵–۱۲:۵۰`)
- **زنگ تفریح:** ۲۰ دقیقه استراحت (`۱۰:۱۵ – ۱۰:۳۵`) بعد از ساعت سوم
- **تشخیص تداخل:** سیستم به‌گونه خودکار از ثبت هم‌زمان یک استاد یا یک صنف در یک روز و ساعت جلوگیری می‌کند.

</details>

---

## 📂 ساختار پروژه (شاخه `react`)

```text
school/
├── backend/                     # سرور Django 5.2 + DRF + SimpleJWT
│   ├── api/                     # لایه REST API (مجوزها، سریالایزرها، ویوهای ادمین و استاد)
│   ├── accounts/                # مدیریت حساب کاربری
│   ├── core/                    # تنظیمات DRF/JWT/CORS، میان‌افزار SimpleCorsMiddleware، ابزارها
│   ├── dashboard/               # مدل‌ها، فرم‌ها و سرویس‌های تخصصی (امتحانات، مالی، تقسیم اوقات، نصاب)
│   ├── teachers/                # سرویس‌های محاسباتی کارتابل اساتید
│   ├── scratch/                 # اسکریپت‌های داده آزمایشی و تست‌های خودکار (test_api.py و ...)
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/                    # رابط کاربری React 19 + Vite 6 (RTL دری)
│   ├── public/assets/           # فونت Vazirmatn، آیکون‌های FontAwesome و لوگو
│   ├── src/
│   │   ├── api/client.js        # کلاینت ارتباط با API و مدیریت توکن JWT
│   │   ├── components/          # قالب کلی Layout و مودال تایید ConfirmModal
│   │   ├── context/             # AuthContext برای نشست کاربر و مسیریابی بر اساس نقش
│   │   ├── pages/admin/         # صفحات داشبورد، شاگردان، اساتید، صنوف، حاضری، ارزیابی، مضامین، امتحانات، مالی، تقسیم اوقات
│   │   ├── pages/teacher/       # صفحات کارتابل اختصاصی استاد (TeacherPages.jsx)
│   │   ├── styles/app.css       # استایل یکپارچه و واکنش‌گرا (Responsive RTL)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example             # نمونه تنظیم آدرس API در محیط تولید
│   ├── package.json
│   └── vite.config.js           # تنظیم پورت 5173 و پروکسی /api -> 8000
│
└── README.md
```

---

## 🚀 راهنمای نصب و اجرا

### ۱. راه‌اندازی Backend (پورت `8000`)

از ریشه پروژه با استفاده از محیط مجازی `.venv`:

```powershell
# ۱. نصب وابستگی‌ها (در صورت نصب جدید)
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# ۲. بررسی سلامت پیکربندی و اعمال مایگریشن‌ها
.venv\Scripts\python.exe backend\manage.py check
.venv\Scripts\python.exe backend\manage.py migrate

# ۳. اجرای سرور API
.venv\Scripts\python.exe backend\manage.py runserver 8000
```

### ۲. راه‌اندازی Frontend (پورت `5173`)

> **نکته ویندوز (PowerShell):** در صورتی که اجرای `npm` به‌دلیل پالیسی امنیتی مسدود باشد، از `npm.cmd` استفاده کنید.

```powershell
cd frontend

# ۱. نصب پکیج‌ها (بار اول)
npm.cmd install

# ۲. اجرای سرور توسعه React (همراه با پروکسی خودکار /api به پورت 8000)
npm.cmd run dev

# ۳. ساخت نسخه نهایی تولیدی (خروجی در frontend/dist)
npm.cmd run build
```

> 🌐 پس از اجرای هر دو سرور، برنامه را از آدرس **http://localhost:5173/** باز کنید.

<details>
<summary><b>⚙️ متغیرهای محیطی اختیاری (Backend و Frontend)</b></summary>

| بخش | متغیر | کاربرد / مقدار پیش‌فرض |
| :--- | :--- | :--- |
| **Backend** | `DJANGO_SECRET_KEY` | کلید امنیتی جنگو |
| **Backend** | `DJANGO_DEBUG` | `True` یا `False` |
| **Backend** | `DJANGO_ALLOWED_HOSTS` | پیش‌فرض: `*` |
| **Backend** | `CORS_ALLOWED_ORIGINS` | پیش‌فرض: `http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000` |
| **Frontend** | `VITE_API_BASE_URL` | کپی `frontend/.env.example` به `frontend/.env` برای اتصال به دامنه تولید |

</details>

---

## 🔌 مسیرهای کلیدی REST API

| ماژول | مسیرهای `/api/` |
| :--- | :--- |
| **احراز هویت و داده‌های پایه** | `POST /api/auth/login/` • `POST /api/auth/refresh/` • `GET /api/auth/me/` • `GET /api/lookups/` |
| **داشبورد ادمین** | `GET /api/dashboard/overview/` |
| **شاگردان، اساتید و صنوف** | `/api/students/` • `/api/workers/` • `/api/classes/` *(به‌همراه `<id>/` و `<id>/disable/`)* |
| **حاضری و ارزیابی** | `/api/attendance/` • `/api/attendance/sheet/` • `/api/assessments/` • `/api/assessments/sheet/` |
| **مضامین و نصاب** | `/api/subjects/` • `/api/subjects/class-matrix/` • `/api/subjects/<id>/toggle-status/` |
| **امتحانات و نتایج** | `/api/exams/dashboard/` • `/api/exams/shaqqa/` • `/api/exams/jadwal-nataij/` • `/api/exams/attendance/` |
| **امور مالی** | `/api/finance/fees/` • `/api/finance/expenses/` • `/api/finance/report/` |
| **تقسیم اوقات** | `/api/timetable/?mode=class\|teacher\|master` • `/api/timetable/slot/` |
| **کارتابل اساتید** | `/api/teacher-portal/dashboard/`, `attendance/`, `assessment/`, `shaqqa/`, `timetable/`, `students/` |

---

## 🧪 تست و بررسی سلامت سیستم

```powershell
# بررسی پیکربندی جنگو
.venv\Scripts\python.exe backend\manage.py check

# تست جامع REST API، توکن JWT، هدر CORS و جداسازی دسترسی ادمین/استاد
.venv\Scripts\python.exe backend\scratch\test_api.py

# تست‌های منطق سیستم، نصاب، مالی، تقسیم اوقات و ویوها
.venv\Scripts\python.exe backend\scratch\test_full_system.py
.venv\Scripts\python.exe backend\scratch\test_subject_module.py
.venv\Scripts\python.exe backend\scratch\test_finance_module.py
.venv\Scripts\python.exe backend\scratch\test_timetable_module.py

# بررسی ساخت نهایی فرانت‌اند React
cd frontend; npm.cmd run build
```

---

<div align="center">

ساخته‌شده برای مدیریت معیاری و دیجیتال مکاتب افغانستان 🇦🇫

</div>

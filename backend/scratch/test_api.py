import os
import sys

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_DIR not in sys.path:
    sys.path.insert(0, PROJECT_DIR)

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
import django
django.setup()

from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()
client = APIClient()

print("=" * 60)
print("TESTING SEPARATED DJANGO REST API (/api/) + JWT + CORS")
print("=" * 60)

# 1. Unauthenticated blocked
resp = client.get("/api/dashboard/overview/")
assert resp.status_code == 401, f"Expected 401, got {resp.status_code}"
print("✓ Unauthenticated /api/dashboard/overview/ returns 401")

# 2. CORS preflight check
cors_resp = client.options(
    "/api/auth/login/",
    HTTP_ORIGIN="http://localhost:5173",
    HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
)
assert cors_resp.status_code == 200
assert cors_resp.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"
print("✓ CORS preflight header verified for http://localhost:5173")

# 3. Admin JWT access
admin_user = User.objects.filter(is_staff=True).first()
assert admin_user is not None
admin_token = str(RefreshToken.for_user(admin_user).access_token)
client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_token}")

admin_endpoints = [
    "/api/auth/me/",
    "/api/lookups/",
    "/api/dashboard/overview/",
    "/api/students/",
    "/api/workers/",
    "/api/classes/",
    "/api/attendance/",
    "/api/attendance/sheet/",
    "/api/assessments/",
    "/api/assessments/sheet/",
    "/api/subjects/",
    "/api/subjects/class-matrix/",
    "/api/exams/dashboard/",
    "/api/exams/shaqqa/",
    "/api/exams/jadwal-nataij/",
    "/api/exams/attendance/",
    "/api/finance/fees/",
    "/api/finance/expenses/",
    "/api/finance/report/",
    "/api/timetable/?mode=class",
    "/api/timetable/?mode=teacher",
    "/api/timetable/?mode=master",
]

for ep in admin_endpoints:
    r = client.get(ep)
    assert r.status_code == 200, f"{ep} returned {r.status_code}: {r.content[:200]}"
    assert isinstance(r.json(), dict), f"{ep} did not return JSON dict"
    print(f"  ✓ [200] {ep}")

# 4. Teacher JWT access + Admin route isolation
teacher_user = User.objects.filter(teacher_profile__isnull=False, is_staff=False).first()
assert teacher_user is not None
teacher_token = str(RefreshToken.for_user(teacher_user).access_token)
client.credentials(HTTP_AUTHORIZATION=f"Bearer {teacher_token}")

r_me = client.get("/api/auth/me/")
assert r_me.status_code == 200 and r_me.json()["user"]["role"] == "teacher"
print("✓ /api/auth/me/ auto-detected role='teacher'")

r_forbidden = client.get("/api/dashboard/overview/")
assert r_forbidden.status_code == 403, f"Expected 403 for teacher on admin API, got {r_forbidden.status_code}"
print("✓ Teacher blocked from admin API (/api/dashboard/overview/ -> 403)")

teacher_endpoints = [
    "/api/teacher-portal/dashboard/",
    "/api/teacher-portal/attendance/",
    "/api/teacher-portal/assessment/",
    "/api/teacher-portal/shaqqa/",
    "/api/teacher-portal/timetable/?scope=my",
    "/api/teacher-portal/timetable/?scope=class",
    "/api/teacher-portal/students/",
]
for ep in teacher_endpoints:
    r = client.get(ep)
    assert r.status_code == 200, f"{ep} returned {r.status_code}: {r.content[:200]}"
    print(f"  ✓ [200] {ep}")

print("\n" + "=" * 60)
print("ALL API & ROLE ISOLATION TESTS PASSED (100% SUCCESS)!")
print("=" * 60)

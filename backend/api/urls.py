from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views_auth_admin, views_academic, views_teacher

app_name = "api"

urlpatterns = [
    # Authentication & Global Lookups
    path("auth/login/", views_auth_admin.api_login_view, name="auth-login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("auth/me/", views_auth_admin.api_me_view, name="auth-me"),
    path("lookups/", views_auth_admin.api_lookups_view, name="lookups"),

    # Admin Dashboard Overview
    path("dashboard/overview/", views_auth_admin.api_dashboard_overview, name="dashboard-overview"),

    # Students
    path("students/", views_auth_admin.api_students_list_create, name="students-list"),
    path("students/<int:pk>/", views_auth_admin.api_student_detail_update, name="student-detail"),
    path("students/<int:pk>/disable/", views_auth_admin.api_student_disable, name="student-disable"),

    # Workers & Teachers
    path("workers/", views_auth_admin.api_workers_list_create, name="workers-list"),
    path("workers/<int:pk>/", views_auth_admin.api_worker_detail_update, name="worker-detail"),
    path("workers/<int:pk>/disable/", views_auth_admin.api_worker_disable, name="worker-disable"),

    # Classes
    path("classes/", views_auth_admin.api_classes_list_create, name="classes-list"),
    path("classes/<int:pk>/", views_auth_admin.api_class_detail_update, name="class-detail"),
    path("classes/<int:pk>/disable/", views_auth_admin.api_class_disable, name="class-disable"),

    # Attendance
    path("attendance/", views_academic.api_attendance_list, name="attendance-list"),
    path("attendance/sheet/", views_academic.api_attendance_sheet, name="attendance-sheet"),

    # Assessments
    path("assessments/", views_academic.api_assessments_list, name="assessments-list"),
    path("assessments/sheet/", views_academic.api_assessments_sheet, name="assessments-sheet"),
    path("assessments/<int:pk>/", views_academic.api_assessment_detail_delete, name="assessment-detail"),

    # Subjects & Curriculum
    path("subjects/", views_academic.api_subjects_list_create, name="subjects-list"),
    path("subjects/class-matrix/", views_academic.api_subject_class_matrix, name="subjects-class-matrix"),
    path("subjects/<int:pk>/", views_academic.api_subject_detail_update_delete, name="subject-detail"),
    path("subjects/<int:pk>/toggle-status/", views_academic.api_subject_toggle_status, name="subject-toggle-status"),

    # Exams & MoE Grading
    path("exams/dashboard/", views_academic.api_exams_dashboard, name="exams-dashboard"),
    path("exams/shaqqa/", views_academic.api_exams_shaqqa, name="exams-shaqqa"),
    path("exams/jadwal-nataij/", views_academic.api_exams_jadwal_nataij, name="exams-jadwal-nataij"),
    path("exams/attendance/", views_academic.api_exams_attendance, name="exams-attendance"),

    # Finance
    path("finance/fees/", views_academic.api_finance_fees, name="finance-fees"),
    path("finance/fees/<int:pk>/", views_academic.api_finance_fee_detail, name="finance-fee-detail"),
    path("finance/expenses/", views_academic.api_finance_expenses, name="finance-expenses"),
    path("finance/expenses/<int:pk>/", views_academic.api_finance_expense_delete, name="finance-expense-delete"),
    path("finance/report/", views_academic.api_finance_report, name="finance-report"),

    # Timetable
    path("timetable/", views_academic.api_timetable_view, name="timetable-view"),
    path("timetable/slot/", views_academic.api_timetable_slot_save, name="timetable-slot-save"),
    path("timetable/slot/<int:pk>/", views_academic.api_timetable_slot_delete, name="timetable-slot-delete"),

    # Dedicated Teacher Portal API
    path("teacher-portal/dashboard/", views_teacher.api_teacher_dashboard, name="teacher-dashboard"),
    path("teacher-portal/attendance/", views_teacher.api_teacher_attendance, name="teacher-attendance"),
    path("teacher-portal/assessment/", views_teacher.api_teacher_assessment, name="teacher-assessment"),
    path("teacher-portal/shaqqa/", views_teacher.api_teacher_shaqqa, name="teacher-shaqqa"),
    path("teacher-portal/timetable/", views_teacher.api_teacher_timetable, name="teacher-timetable"),
    path("teacher-portal/students/", views_teacher.api_teacher_students, name="teacher-students"),
]

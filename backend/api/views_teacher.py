from decimal import Decimal
from django.db.models import Q
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from core.utils import get_active_academic_year, get_current_jalali_date_str
from dashboard.models import (
    Assessment, Attendance, Classes, ExamMark, Month, StudentClass,
    Subject, Teacher,
)
from dashboard.services.timetable_service import (
    DAYS, PERIODS, RECESS_INFO, get_class_timetable_matrix,
    get_teacher_timetable_matrix,
)
from teachers.services import (
    get_current_teacher_profile, get_teacher_assigned_classes,
    get_teacher_assigned_subjects, get_teacher_kpis,
    get_teacher_shaqqa_matrix, get_teacher_today_schedule,
)
from .permissions import IsTeacherOrAdmin
from .serializers import ClassesSerializer, TeacherSerializer
from .views_academic import _serialize_matrix, _serialize_student_brief


def _resolve_teacher_or_404(request):
    teacher = get_current_teacher_profile(request)
    if not teacher:
        return None
    return teacher


def _teacher_meta_payload(request, teacher, academic_year):
    all_teachers = []
    if request.user.is_staff:
        all_teachers = [
            {"id": t.id, "full_name": f"{t.name} {t.last_name}".strip(), "phone": t.phone}
            for t in Teacher.objects.filter(status_id=1).order_by("name", "last_name")
        ]
    assigned_classes = get_teacher_assigned_classes(teacher)
    return {
        "teacher": TeacherSerializer(teacher).data,
        "all_teachers": all_teachers,
        "assigned_classes": ClassesSerializer(assigned_classes, many=True).data,
        "academic_year": {"id": academic_year.id, "year": academic_year.year} if academic_year else None,
        "today_str": get_current_jalali_date_str(),
    }


@api_view(["GET"])
@permission_classes([IsTeacherOrAdmin])
def api_teacher_dashboard(request):
    teacher = _resolve_teacher_or_404(request)
    if not teacher:
        return Response({"detail": "حساب استادی فعالی یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    academic_year = get_active_academic_year()
    kpis = get_teacher_kpis(teacher, academic_year)
    today_schedule = get_teacher_today_schedule(teacher, academic_year.id if academic_year else None)
    assigned_subjects = get_teacher_assigned_subjects(teacher)
    meta = _teacher_meta_payload(request, teacher, academic_year)

    serialized_periods = []
    if not today_schedule.get("is_holiday"):
        for item in today_schedule.get("periods", []):
            p = item["period"]
            slot = item["slot"]
            serialized_periods.append({
                "is_recess": False,
                "period_num": p["num"],
                "period_name": p["name"],
                "time_slot": p["time"],
                "has_class": bool(slot),
                "subject_name": slot.subject.name if slot and slot.subject else "",
                "class_name": f"{slot.classs.alpha_grade} - {slot.classs.section}" if slot and slot.classs else "",
            })
            if p["num"] == RECESS_INFO["after_period"]:
                serialized_periods.append({
                    "is_recess": True,
                    "period_num": None,
                    "period_name": RECESS_INFO["title"],
                    "time_slot": RECESS_INFO["time"],
                    "has_class": False,
                })

    return Response({
        **meta,
        "kpis": {
            "weekly_hours": kpis["weekly_hours_count"],
            "teaching_classes_count": kpis["total_classes"],
            "teaching_subjects_count": kpis["total_subjects"],
            "total_students": kpis["total_students"],
            "guidance_students_count": kpis["guidance_students_count"],
            "assessments_count": kpis["assessments_count"],
            "marks_count": kpis["marks_count"],
            "guidance_class": (
                {
                    "id": kpis["guidance_class"].id,
                    "alpha_grade": kpis["guidance_class"].alpha_grade,
                    "section": kpis["guidance_class"].section,
                    "grade": kpis["guidance_class"].grade,
                }
                if kpis.get("guidance_class") else None
            ),
        },
        "today_schedule": {
            "is_holiday": today_schedule.get("is_holiday", False),
            "day_name": today_schedule.get("day_info", {}).get("day_name", ""),
            "active_periods_count": today_schedule.get("teaching_periods_count", 0),
            "holiday_note": today_schedule.get("message", ""),
            "periods": serialized_periods,
        },
        "assigned_subjects": [{"id": s.id, "name": s.name, "code": s.code} for s in assigned_subjects],
    })


@api_view(["GET", "POST"])
@permission_classes([IsTeacherOrAdmin])
def api_teacher_attendance(request):
    teacher = _resolve_teacher_or_404(request)
    if not teacher:
        return Response({"detail": "حساب استادی فعالی یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    academic_year = get_active_academic_year()
    assigned_classes = get_teacher_assigned_classes(teacher)
    guidance_class = Classes.objects.filter(guidence=teacher).first()

    class_id = request.GET.get("class_id") or request.data.get("class_id")
    selected_class = (
        Classes.objects.filter(id=int(class_id)).first()
        if class_id and str(class_id).isdigit()
        else (guidance_class or (assigned_classes[0] if assigned_classes else None))
    )
    month_id = request.GET.get("month_id") or request.data.get("month_id")
    selected_month = (
        Month.objects.filter(id=int(month_id)).first()
        if month_id and str(month_id).isdigit()
        else Month.objects.order_by("id").first()
    )

    if request.method == "POST":
        if not (selected_class and selected_month and academic_year):
            return Response({"detail": "صنف و ماه تعلیمی انتخاب نشده است."}, status=status.HTTP_400_BAD_REQUEST)
        all_days = max(1, int(request.data.get("all_days") or 24))
        rows = request.data.get("rows", [])
        saved_count = 0
        for row in rows:
            std_id = row.get("student_id")
            if not std_id:
                continue
            Attendance.objects.update_or_create(
                student_id=int(std_id),
                classs=selected_class,
                month=selected_month,
                academice_year=academic_year,
                defaults={
                    "alldays": all_days,
                    "present": max(0, int(row.get("present") or 0)),
                    "absent": max(0, int(row.get("absent") or 0)),
                    "sick": max(0, int(row.get("sick") or 0)),
                    "excused": max(0, int(row.get("excused") or 0)),
                },
            )
            saved_count += 1
        return Response({
            "detail": f"کارنامه حاضری صنف {selected_class.alpha_grade} برای ماه {selected_month.name} ({saved_count} شاگرد) ذخیره شد.",
            "saved_count": saved_count,
        })

    student_rows = []
    default_all_days = 24
    if selected_class and selected_month and academic_year:
        enrollments = StudentClass.objects.filter(classs=selected_class, academice_year=academic_year).select_related("student").order_by("student__name")
        existing = {
            att.student_id: att
            for att in Attendance.objects.filter(classs=selected_class, month=selected_month, academice_year=academic_year)
        }
        if existing:
            default_all_days = next(iter(existing.values())).alldays
        for sc in enrollments:
            std = sc.student
            att = existing.get(std.id)
            student_rows.append({
                "student": _serialize_student_brief(std),
                "present": att.present if att else default_all_days,
                "absent": att.absent if att else 0,
                "sick": att.sick if att else 0,
                "excused": att.excused if att else 0,
                "percent": att.get_present_percentage() if att else 100,
            })

    meta = _teacher_meta_payload(request, teacher, academic_year)
    return Response({
        **meta,
        "selected_class_id": selected_class.id if selected_class else None,
        "guidance_class_id": guidance_class.id if guidance_class else None,
        "selected_month_id": selected_month.id if selected_month else None,
        "months": [{"id": m.id, "name": m.name} for m in Month.objects.all().order_by("id")],
        "default_all_days": default_all_days,
        "student_rows": student_rows,
    })


@api_view(["GET", "POST"])
@permission_classes([IsTeacherOrAdmin])
def api_teacher_assessment(request):
    teacher = _resolve_teacher_or_404(request)
    if not teacher:
        return Response({"detail": "حساب استادی فعالی یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    academic_year = get_active_academic_year()
    assigned_classes = get_teacher_assigned_classes(teacher)
    class_id = request.GET.get("class_id") or request.data.get("class_id")
    selected_class = (
        Classes.objects.filter(id=int(class_id)).first()
        if class_id and str(class_id).isdigit()
        else (assigned_classes[0] if assigned_classes else None)
    )
    assigned_subjects = get_teacher_assigned_subjects(teacher, selected_class)
    subject_id = request.GET.get("subject_id") or request.data.get("subject_id")
    selected_subject = (
        Subject.objects.filter(id=int(subject_id)).first()
        if subject_id and str(subject_id).isdigit()
        else (assigned_subjects[0] if assigned_subjects else None)
    )
    month_id = request.GET.get("month_id") or request.data.get("month_id")
    selected_month = (
        Month.objects.filter(id=int(month_id)).first()
        if month_id and str(month_id).isdigit()
        else Month.objects.order_by("id").first()
    )

    if request.method == "POST":
        if not (selected_class and selected_subject and selected_month and academic_year):
            return Response({"detail": "صنف، مضمون و ماه ارزیابی انتخاب نشده است."}, status=status.HTTP_400_BAD_REQUEST)
        rows = request.data.get("rows", [])
        saved_count = 0
        for row in rows:
            std_id = row.get("student_id")
            raw_score = row.get("score")
            if std_id and raw_score not in (None, ""):
                Assessment.objects.update_or_create(
                    student_id=int(std_id),
                    classs=selected_class,
                    subject=selected_subject,
                    month=selected_month,
                    academice_year=academic_year,
                    defaults={
                        "teacher": teacher,
                        "score": int(float(raw_score)),
                        "max_score": max(1, int(float(row.get("max_score") or 100))),
                    },
                )
                saved_count += 1
        return Response({
            "detail": f"نمرات ارزیابی ماه {selected_month.name} مضمون «{selected_subject.name}» ({saved_count} شاگرد) ذخیره شد.",
            "saved_count": saved_count,
        })

    student_rows = []
    if selected_class and selected_subject and selected_month and academic_year:
        enrollments = StudentClass.objects.filter(classs=selected_class, academice_year=academic_year).select_related("student").order_by("student__name")
        existing = {
            ass.student_id: ass
            for ass in Assessment.objects.filter(
                classs=selected_class, subject=selected_subject, month=selected_month, academice_year=academic_year
            )
        }
        for sc in enrollments:
            std = sc.student
            ass = existing.get(std.id)
            student_rows.append({
                "student": _serialize_student_brief(std),
                "score": ass.score if ass else "",
                "max_score": ass.max_score if ass else 100,
                "has_record": ass is not None,
                "percent": ass.getPercentage() if ass else 0,
            })

    meta = _teacher_meta_payload(request, teacher, academic_year)
    return Response({
        **meta,
        "selected_class_id": selected_class.id if selected_class else None,
        "assigned_subjects": [{"id": s.id, "name": s.name} for s in assigned_subjects],
        "selected_subject_id": selected_subject.id if selected_subject else None,
        "selected_month_id": selected_month.id if selected_month else None,
        "months": [{"id": m.id, "name": m.name} for m in Month.objects.all().order_by("id")],
        "student_rows": student_rows,
    })


@api_view(["GET", "POST"])
@permission_classes([IsTeacherOrAdmin])
def api_teacher_shaqqa(request):
    teacher = _resolve_teacher_or_404(request)
    if not teacher:
        return Response({"detail": "حساب استادی فعالی یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    academic_year = get_active_academic_year()
    assigned_classes = get_teacher_assigned_classes(teacher)
    class_id = request.GET.get("class_id") or request.data.get("class_id")
    selected_class = (
        Classes.objects.filter(id=int(class_id)).first()
        if class_id and str(class_id).isdigit()
        else (assigned_classes[0] if assigned_classes else None)
    )
    assigned_subjects = get_teacher_assigned_subjects(teacher, selected_class)
    subject_id = request.GET.get("subject_id") or request.data.get("subject_id")
    selected_subject = (
        Subject.objects.filter(id=int(subject_id)).first()
        if subject_id and str(subject_id).isdigit()
        else (assigned_subjects[0] if assigned_subjects else None)
    )

    if request.method == "POST":
        if not (selected_class and selected_subject and academic_year):
            return Response({"detail": "صنف و مضمون انتخاب نشده است."}, status=status.HTTP_400_BAD_REQUEST)
        rows = request.data.get("rows", [])
        saved_count = 0
        for row in rows:
            std_id = row.get("student_id")
            if not std_id:
                continue
            mid = row.get("midterm")
            fin = row.get("final")
            cond = row.get("conditional")
            mid_val = min(40.0, max(0.0, float(mid))) if mid not in (None, "") else 0.0
            fin_val = min(60.0, max(0.0, float(fin))) if fin not in (None, "") else 0.0
            cond_val = min(100.0, max(0.0, float(cond))) if cond not in (None, "") else None
            ExamMark.objects.update_or_create(
                student_id=int(std_id),
                classs=selected_class,
                subject=selected_subject,
                academice_year=academic_year,
                defaults={
                    "midterm_marks": Decimal(str(mid_val)),
                    "final_marks": Decimal(str(fin_val)),
                    "conditional_marks": Decimal(str(cond_val)) if cond_val is not None else None,
                    "is_mahroom": bool(row.get("is_mahroom")),
                    "is_mazrati": bool(row.get("is_mazrati")),
                    "notes": (row.get("notes") or "").strip(),
                },
            )
            saved_count += 1
        return Response({
            "detail": f"شقه نمرات مضمون «{selected_subject.name}» ({saved_count} شاگرد) با موفقیت ثبت گردید.",
            "saved_count": saved_count,
        })

    matrix_out = None
    if selected_class and selected_subject and academic_year:
        raw_matrix = get_teacher_shaqqa_matrix(teacher, selected_class, selected_subject, academic_year)
        matrix_out = {
            "stats": {
                "total_students": raw_matrix["total_count"],
                "passed_count": raw_matrix["passed_count"],
                "failed_count": raw_matrix["failed_count"],
                "avg_score": raw_matrix["avg_score"],
            },
            "rows": [
                {
                    "student": _serialize_student_brief(r["student"]),
                    "midterm": r["midterm"] if r["has_record"] else "",
                    "final": r["final"] if r["has_record"] else "",
                    "conditional": r["conditional"] if r["conditional"] is not None else "",
                    "total": r["total"] if r["has_record"] else None,
                    "is_passed": r["is_passed"],
                    "is_mahroom": r["is_mahroom"],
                    "is_mazrati": r["is_mazrati"],
                    "status_label": r["status_label"],
                    "notes": r["notes"],
                }
                for r in raw_matrix["student_rows"]
            ],
        }

    meta = _teacher_meta_payload(request, teacher, academic_year)
    return Response({
        **meta,
        "selected_class_id": selected_class.id if selected_class else None,
        "assigned_subjects": [{"id": s.id, "name": s.name} for s in assigned_subjects],
        "selected_subject_id": selected_subject.id if selected_subject else None,
        "matrix": matrix_out,
    })


@api_view(["GET"])
@permission_classes([IsTeacherOrAdmin])
def api_teacher_timetable(request):
    teacher = _resolve_teacher_or_404(request)
    if not teacher:
        return Response({"detail": "حساب استادی فعالی یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    scope = request.GET.get("scope", "my")
    academic_year = get_active_academic_year()
    assigned_classes = get_teacher_assigned_classes(teacher)
    guidance_class = Classes.objects.filter(guidence=teacher).first()

    meta = _teacher_meta_payload(request, teacher, academic_year)
    if scope == "class":
        class_id = request.GET.get("class_id")
        selected_class = (
            Classes.objects.filter(id=int(class_id)).first()
            if class_id and str(class_id).isdigit()
            else (guidance_class or (assigned_classes[0] if assigned_classes else None))
        )
        raw = get_class_timetable_matrix(selected_class.id, academic_year.id) if selected_class and academic_year else {"weekly_grid": []}
        return Response({
            **meta,
            "scope": "class",
            "selected_class_id": selected_class.id if selected_class else None,
            "guidance_class_id": guidance_class.id if guidance_class else None,
            "days": DAYS,
            "periods": PERIODS,
            "recess_info": RECESS_INFO,
            "matrix": _serialize_matrix(raw),
        })

    raw = get_teacher_timetable_matrix(teacher.id, academic_year.id) if academic_year else {"weekly_grid": []}
    return Response({
        **meta,
        "scope": "my",
        "days": DAYS,
        "periods": PERIODS,
        "recess_info": RECESS_INFO,
        "matrix": _serialize_matrix(raw),
    })


@api_view(["GET"])
@permission_classes([IsTeacherOrAdmin])
def api_teacher_students(request):
    teacher = _resolve_teacher_or_404(request)
    if not teacher:
        return Response({"detail": "حساب استادی فعالی یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    academic_year = get_active_academic_year()
    assigned_classes = get_teacher_assigned_classes(teacher)
    class_id = request.GET.get("class_id")
    search = (request.GET.get("search") or "").strip()

    qs = StudentClass.objects.filter(academice_year=academic_year).select_related("student", "classs")
    if class_id and str(class_id).isdigit():
        qs = qs.filter(classs_id=int(class_id))
    else:
        qs = qs.filter(classs__in=assigned_classes)

    if search:
        qs = qs.filter(
            Q(student__name__icontains=search)
            | Q(student__fname__icontains=search)
            | Q(student__school_id__icontains=search)
        )

    students = []
    for sc in qs.order_by("classs__grade", "classs__section", "student__name"):
        s = _serialize_student_brief(sc.student)
        s["class_label"] = f"{sc.classs.alpha_grade} - {sc.classs.section}"
        s["class_id"] = sc.classs_id
        students.append(s)

    meta = _teacher_meta_payload(request, teacher, academic_year)
    return Response({
        **meta,
        "selected_class_id": int(class_id) if class_id and str(class_id).isdigit() else None,
        "students": students,
    })

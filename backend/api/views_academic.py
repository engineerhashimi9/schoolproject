import datetime
from decimal import Decimal
from django.db.models import Avg, Count, F, Q, Sum
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from core.utils import get_active_academic_year, get_current_jalali_date_str
from dashboard.models import (
    AcademiceYear, Assessment, Attendance, Classes, ExamAttendance,
    ExamMark, Expense, Fee, Month, Student, StudentClass, Subject,
    Teacher, TimeTable,
)
from dashboard.services.exam_service import (
    calculate_class_results, get_class_subjects,
)
from dashboard.services.finance_service import (
    calculate_finance_kpis, calculate_financial_report, number_to_dari_words,
)
from dashboard.services.subject_service import (
    apply_afghan_curriculum_to_class, get_afghan_curriculum_standards,
    get_class_educational_stage, get_subject_detail_metrics,
    get_subject_statistics, validate_subject_deletion,
)
from dashboard.services.timetable_service import (
    DAYS, PERIODS, RECESS_INFO, get_class_timetable_matrix,
    get_master_timetable_matrix, get_teacher_timetable_matrix,
    validate_timetable_slot,
)
from .permissions import IsAdminUserOnly
from .serializers import (
    AssessmentSerializer, AttendanceSerializer, ExpenseSerializer,
    FeeSerializer, SubjectSerializer,
)


def _resolve_year(year_id):
    if year_id and str(year_id).isdigit():
        yr = AcademiceYear.objects.filter(id=int(year_id)).first()
        if yr:
            return yr
    return get_active_academic_year()


def _resolve_class(class_id):
    if class_id and str(class_id).isdigit():
        c = Classes.objects.filter(id=int(class_id)).first()
        if c:
            return c
    return Classes.objects.filter(grade=10, section="الف").first() or Classes.objects.order_by("grade", "section").first()


def _serialize_timetable_slot(slot):
    if not slot:
        return None
    return {
        "id": slot.id,
        "class_id": slot.classs_id,
        "class_label": f"{slot.classs.alpha_grade} - {slot.classs.section}" if slot.classs else "",
        "teacher_id": slot.teacher_id,
        "teacher_name": f"{slot.teacher.name} {slot.teacher.last_name}".strip() if slot.teacher else "",
        "subject_id": slot.subject_id,
        "subject_name": slot.subject.name if slot.subject else "",
        "day_of_week": slot.day_of_week,
        "day_name": slot.day_name,
        "period": slot.period,
        "period_name": slot.period_name,
        "period_time": slot.period_time,
        "room_number": slot.room_number,
        "notes": slot.notes,
    }


def _serialize_student_brief(std):
    return {
        "id": std.id,
        "school_id": std.school_id,
        "name": std.name,
        "fname": std.fname,
        "gfname": std.gfname,
        "phone": std.phone,
    }


def _serialize_exam_results_payload(results_data):
    if not results_data:
        return None

    cls_obj = results_data["class"]
    serialized_students = []
    for r in results_data["students_results"]:
        std = r["student"]
        att = r.get("attendance")
        serialized_students.append({
            "student": _serialize_student_brief(std),
            "subject_marks": [
                {
                    "subject_id": sm["subject"].id,
                    "subject_name": sm["subject"].name,
                    "midterm": sm["midterm"],
                    "final": sm["final"],
                    "total": sm["total"],
                    "conditional": sm["conditional"],
                    "effective": sm["effective"],
                    "is_passed": sm["is_passed"],
                    "is_mahroom": sm["is_mahroom"],
                    "is_mazrati": sm["is_mazrati"],
                    "notes": sm["notes"],
                    "status_label": sm["status_label"],
                }
                for sm in r["subject_rows"]
            ],
            "grand_total": r["grand_total"],
            "max_possible": r["max_possible"],
            "percentage": r["percentage"],
            "grade": {"letter": r["grade"], "title": r["grade_title"], "full": r["grade_full"]},
            "failed_count": r["failed_count"],
            "failed_subjects": [{"id": s.id, "name": s.name} for s in r["failed_subjects"]],
            "result_status": r["result_status"],
            "result_badge": r["badge_class"],
            "rank": r["rank"],
            "rank_title": r["rank_title"],
            "exam_attendance": {
                "midterm_present": att.midterm_present,
                "midterm_absent": att.midterm_absent,
                "midterm_sick": att.midterm_sick,
                "midterm_leave": att.midterm_leave,
                "final_present": att.final_present,
                "final_absent": att.final_absent,
                "final_sick": att.final_sick,
                "final_leave": att.final_leave,
                "total_present": att.total_present,
                "total_absent": att.total_absent,
                "total_sick": att.total_sick,
                "total_leave": att.total_leave,
                "total_days": att.total_days,
            } if att else None,
        })

    raw_stats = results_data["stats"]
    return {
        "class_id": cls_obj.id,
        "class_label": f"{cls_obj.alpha_grade} - {cls_obj.section}",
        "guidance_teacher": (
            f"{cls_obj.guidence.name} {cls_obj.guidence.last_name}".strip()
            if cls_obj.guidence else None
        ),
        "academic_year": results_data["academic_year"].year,
        "subjects": [{"id": s.id, "name": s.name} for s in results_data["subjects"]],
        "students_results": serialized_students,
        "stats": {
            "total_students": raw_stats["total_students"],
            "passed": raw_stats["passed_count"],
            "conditional": raw_stats["conditional_count"],
            "failed": raw_stats["failed_count"],
            "mahroom": raw_stats["mahroom_count"],
            "mazrati": raw_stats["mazrati_count"],
            "class_average_percentage": raw_stats["class_average_percentage"],
            "pass_percentage": raw_stats["pass_percentage"],
            "top_three": [
                {
                    "student": _serialize_student_brief(t["student"]),
                    "percentage": t["percentage"],
                    "rank_title": t["rank_title"],
                }
                for t in raw_stats.get("top_three", [])
            ],
        },
    }


# ==============================================================================
# Attendance Endpoints
# ==============================================================================

@api_view(["GET"])
@permission_classes([IsAdminUserOnly])
def api_attendance_list(request):
    qs = Attendance.objects.select_related("student", "classs", "month", "academice_year").order_by(
        "classs__grade", "classs__section", "student__name"
    )
    class_id = request.GET.get("class_id")
    month_id = request.GET.get("month_id")
    year_id = request.GET.get("academic_year_id")
    search = (request.GET.get("search") or "").strip()

    if class_id and str(class_id).isdigit():
        qs = qs.filter(classs_id=int(class_id))
    if month_id and str(month_id).isdigit():
        qs = qs.filter(month_id=int(month_id))
    if year_id and str(year_id).isdigit():
        qs = qs.filter(academice_year_id=int(year_id))
    if search:
        qs = qs.filter(
            Q(student__name__icontains=search)
            | Q(student__fname__icontains=search)
            | Q(student__card_id__icontains=search)
            | Q(student__school_id__icontains=search)
        )

    stats = qs.aggregate(
        tot_p=Sum("present"),
        tot_a=Sum("absent"),
        tot_s=Sum("sick"),
        tot_e=Sum("excused"),
        tot_days=Sum("alldays"),
        tot_records=Count("id"),
    )
    total_alldays = stats["tot_days"] or 0
    total_present = stats["tot_p"] or 0
    avg_rate = round((total_present / total_alldays) * 100, 1) if total_alldays > 0 else 0.0

    return Response({
        "stats": {
            "total_records": stats["tot_records"] or 0,
            "avg_rate": avg_rate,
            "total_absent": stats["tot_a"] or 0,
            "total_sick_excused": (stats["tot_s"] or 0) + (stats["tot_e"] or 0),
        },
        "results": AttendanceSerializer(qs[:200], many=True).data,
    })


@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_attendance_sheet(request):
    year_obj = _resolve_year(request.GET.get("academic_year_id") or request.data.get("academic_year_id"))
    class_obj = _resolve_class(request.GET.get("class_id") or request.data.get("class_id"))
    month_id = request.GET.get("month_id") or request.data.get("month_id")
    month_obj = Month.objects.filter(id=int(month_id)).first() if month_id and str(month_id).isdigit() else Month.objects.order_by("id").first()

    if not (class_obj and month_obj and year_obj):
        return Response({"detail": "صنف، ماه و سال تعلیمی معتبر انتخاب نشده است."}, status=status.HTTP_400_BAD_REQUEST)

    if request.method == "POST":
        all_days = max(1, int(request.data.get("all_days") or 24))
        rows = request.data.get("rows", [])
        saved_count = 0
        for row in rows:
            std_id = row.get("student_id")
            if not std_id:
                continue
            Attendance.objects.update_or_create(
                student_id=int(std_id),
                classs=class_obj,
                month=month_obj,
                academice_year=year_obj,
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
            "detail": f"کارنامه حاضری صنف {class_obj.alpha_grade}-{class_obj.section} برای ماه {month_obj.name} ({saved_count} شاگرد) ذخیره شد.",
            "saved_count": saved_count,
        })

    enrollments = StudentClass.objects.filter(classs=class_obj, academice_year=year_obj).select_related("student").order_by("student__name")
    if not enrollments.exists():
        enrollments = StudentClass.objects.filter(classs=class_obj).select_related("student").order_by("student__name")

    existing = {
        att.student_id: att
        for att in Attendance.objects.filter(classs=class_obj, month=month_obj, academice_year=year_obj)
    }
    default_all_days = next(iter(existing.values())).alldays if existing else 24

    rows = []
    for sc in enrollments:
        std = sc.student
        rec = existing.get(std.id)
        rows.append({
            "student": _serialize_student_brief(std),
            "present": rec.present if rec else default_all_days,
            "absent": rec.absent if rec else 0,
            "sick": rec.sick if rec else 0,
            "excused": rec.excused if rec else 0,
            "alldays": rec.alldays if rec else default_all_days,
            "percentage": rec.get_present_percentage() if rec else 100,
            "is_new": rec is None,
        })

    return Response({
        "class_id": class_obj.id,
        "month_id": month_obj.id,
        "academic_year_id": year_obj.id,
        "all_days": default_all_days,
        "has_existing_records": bool(existing),
        "rows": rows,
    })


# ==============================================================================
# Assessment Endpoints
# ==============================================================================

@api_view(["GET"])
@permission_classes([IsAdminUserOnly])
def api_assessments_list(request):
    qs = Assessment.objects.select_related(
        "student", "teacher", "subject", "classs", "month", "academice_year"
    ).order_by("-id")

    for param, field in [
        ("class_id", "classs_id"),
        ("subject_id", "subject_id"),
        ("teacher_id", "teacher_id"),
        ("month_id", "month_id"),
        ("academic_year_id", "academice_year_id"),
    ]:
        val = request.GET.get(param)
        if val and str(val).isdigit():
            qs = qs.filter(**{field: int(val)})

    search = (request.GET.get("search") or "").strip()
    if search:
        qs = qs.filter(
            Q(student__name__icontains=search)
            | Q(student__fname__icontains=search)
            | Q(student__card_id__icontains=search)
            | Q(student__school_id__icontains=search)
        )

    total_records = qs.count()
    if total_records > 0:
        avg_score = round(float(qs.aggregate(avg=Avg(F("score") * 100.0 / F("max_score")))["avg"] or 0.0), 1)
        needs_help = qs.filter(score__lt=F("max_score") * 0.6).count()
    else:
        avg_score = 0.0
        needs_help = 0

    return Response({
        "stats": {
            "total_records": total_records,
            "avg_score": avg_score,
            "needs_help_count": needs_help,
        },
        "results": AssessmentSerializer(qs[:200], many=True).data,
    })


@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_assessments_sheet(request):
    year_obj = _resolve_year(request.GET.get("academic_year_id") or request.data.get("academic_year_id"))
    class_obj = _resolve_class(request.GET.get("class_id") or request.data.get("class_id"))
    subject_id = request.GET.get("subject_id") or request.data.get("subject_id")
    subject_obj = Subject.objects.filter(id=int(subject_id)).first() if subject_id and str(subject_id).isdigit() else Subject.objects.order_by("name").first()
    month_id = request.GET.get("month_id") or request.data.get("month_id")
    month_obj = Month.objects.filter(id=int(month_id)).first() if month_id and str(month_id).isdigit() else Month.objects.order_by("id").first()
    teacher_id = request.GET.get("teacher_id") or request.data.get("teacher_id")
    teacher_obj = (
        Teacher.objects.filter(id=int(teacher_id)).first()
        if teacher_id and str(teacher_id).isdigit()
        else (class_obj.guidence if class_obj and class_obj.guidence else Teacher.objects.filter(status_id=1).first())
    )

    if request.method == "POST":
        if not (class_obj and subject_obj and month_obj and year_obj and teacher_obj):
            return Response({"detail": "پارامترهای صنف، مضمون، استاد، ماه و سال الزامی است."}, status=status.HTTP_400_BAD_REQUEST)
        rows = request.data.get("rows", [])
        saved_count = 0
        for row in rows:
            std_id = row.get("student_id")
            raw_score = row.get("score")
            if std_id and raw_score not in (None, ""):
                Assessment.objects.update_or_create(
                    student_id=int(std_id),
                    subject=subject_obj,
                    month=month_obj,
                    academice_year=year_obj,
                    defaults={
                        "classs": class_obj,
                        "teacher": teacher_obj,
                        "score": int(float(raw_score)),
                        "max_score": max(1, int(float(row.get("max_score") or 100))),
                    },
                )
                saved_count += 1
        return Response({
            "detail": f"نمرات ارزیابی مضمون «{subject_obj.name}» ({saved_count} شاگرد) با موفقیت ذخیره شد.",
            "saved_count": saved_count,
        })

    enrollments = (
        StudentClass.objects.filter(classs=class_obj, academice_year=year_obj).select_related("student").order_by("student__name")
        if class_obj and year_obj else []
    )
    existing = {}
    if class_obj and subject_obj and month_obj and year_obj:
        for a in Assessment.objects.filter(classs=class_obj, subject=subject_obj, month=month_obj, academice_year=year_obj):
            existing[a.student_id] = a

    rows = []
    for sc in enrollments:
        std = sc.student
        rec = existing.get(std.id)
        rows.append({
            "student": _serialize_student_brief(std),
            "score": rec.score if rec else "",
            "max_score": rec.max_score if rec else 100,
            "percentage": rec.getPercentage() if rec else 0,
            "rank_label": rec.get_student_rank() if rec else "ثبت‌نشده",
            "has_record": rec is not None,
        })

    return Response({
        "class_id": class_obj.id if class_obj else None,
        "subject_id": subject_obj.id if subject_obj else None,
        "month_id": month_obj.id if month_obj else None,
        "teacher_id": teacher_obj.id if teacher_obj else None,
        "academic_year_id": year_obj.id if year_obj else None,
        "rows": rows,
    })


@api_view(["PUT", "PATCH", "DELETE"])
@permission_classes([IsAdminUserOnly])
def api_assessment_detail_delete(request, pk):
    rec = get_object_or_404(Assessment, id=pk)
    if request.method == "DELETE":
        rec.delete()
        return Response({"detail": "نمره ارزیابی با موفقیت حذف گردید."})

    data = request.data
    for fk in ["student", "classs", "subject", "teacher", "month", "academice_year"]:
        if fk in data and str(data[fk]).isdigit():
            setattr(rec, f"{fk}_id", int(data[fk]))
    if "score" in data:
        rec.score = int(data["score"])
    if "max_score" in data:
        rec.max_score = max(1, int(data["max_score"]))
    rec.save()
    return Response(AssessmentSerializer(rec).data)


# ==============================================================================
# Subjects & Afghan Curriculum Endpoints
# ==============================================================================

@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_subjects_list_create(request):
    if request.method == "GET":
        qs = Subject.objects.prefetch_related("classes").all()
        search = (request.GET.get("search") or "").strip()
        category = (request.GET.get("category") or "").strip()
        level = (request.GET.get("level") or "").strip()
        status_f = (request.GET.get("status") or "").strip()

        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(code__icontains=search) | Q(description__icontains=search))
        if category:
            qs = qs.filter(category=category)
        if level:
            qs = qs.filter(educational_level=level)
        if status_f == "active":
            qs = qs.filter(is_active=True)
        elif status_f == "inactive":
            qs = qs.filter(is_active=False)

        qs = qs.order_by("category", "name")
        return Response({
            "stats": get_subject_statistics(),
            "categories": [c[0] for c in Subject.CATEGORY_CHOICES],
            "levels": [{"value": l[0], "label": l[1]} for l in Subject.LEVEL_CHOICES],
            "standards": get_afghan_curriculum_standards(),
            "results": SubjectSerializer(qs, many=True).data,
        })

    serializer = SubjectSerializer(data=request.data)
    if serializer.is_valid():
        subject = serializer.save()
        return Response(SubjectSerializer(subject).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAdminUserOnly])
def api_subject_detail_update_delete(request, pk):
    subject = get_object_or_404(Subject, id=pk)
    if request.method == "GET":
        metrics = get_subject_detail_metrics(subject)
        return Response({
            "subject": SubjectSerializer(subject).data,
            "metrics": {
                "weekly_hours": metrics.get("weekly_hours"),
                "assigned_classes": [
                    {"id": c.id, "alpha_grade": c.alpha_grade, "section": c.section, "grade": c.grade}
                    for c in subject.classes.all().order_by("grade", "section")
                ],
                "marks_count": metrics.get("marks_count", 0),
                "assessments_count": metrics.get("assessments_count", 0),
            },
            "validation": validate_subject_deletion(subject),
        })

    if request.method == "DELETE":
        validation = validate_subject_deletion(subject)
        if not validation["can_delete"]:
            return Response({"detail": validation["reason"]}, status=status.HTTP_400_BAD_REQUEST)
        name = subject.name
        subject.delete()
        return Response({"detail": f"مضمون «{name}» با موفقیت حذف گردید."})

    serializer = SubjectSerializer(subject, data=request.data, partial=True)
    if serializer.is_valid():
        subject = serializer.save()
        return Response(SubjectSerializer(subject).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["POST"])
@permission_classes([IsAdminUserOnly])
def api_subject_toggle_status(request, pk):
    subject = get_object_or_404(Subject, id=pk)
    subject.is_active = not subject.is_active
    subject.save()
    return Response({
        "detail": f"وضعیت مضمون «{subject.name}» تغییر یافت.",
        "subject": SubjectSerializer(subject).data,
    })


@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_subject_class_matrix(request):
    class_id = request.GET.get("class_id") or request.data.get("class_id")
    cls_obj = _resolve_class(class_id)
    if not cls_obj:
        return Response({"detail": "صنفی در سیستم یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "POST":
        action_type = request.data.get("action_type", "save_custom")
        if action_type == "apply_standard":
            stage = request.data.get("curriculum_stage") or get_class_educational_stage(cls_obj)
            res = apply_afghan_curriculum_to_class(cls_obj, stage)
            return Response({
                "detail": f"نصاب تعلیمی رسمی وزارت معارف (دوره {stage}) با موفقیت اعمال گردید ({res['assigned_count']} مضمون).",
                "assigned_ids": list(cls_obj.subjects.values_list("id", flat=True)),
            })
        subject_ids = request.data.get("subject_ids", [])
        cls_obj.subjects.set(subject_ids)
        return Response({
            "detail": f"مضامین صنف {cls_obj.alpha_grade} شعبه {cls_obj.section} با موفقیت ذخیره شد.",
            "assigned_ids": list(cls_obj.subjects.values_list("id", flat=True)),
        })

    assigned_ids = list(cls_obj.subjects.values_list("id", flat=True))
    return Response({
        "class_id": cls_obj.id,
        "class_label": f"{cls_obj.alpha_grade} - {cls_obj.section}",
        "educational_stage": get_class_educational_stage(cls_obj),
        "assigned_ids": assigned_ids,
        "weekly_hours": sum(s.weekly_hours for s in cls_obj.subjects.all()),
        "subjects": SubjectSerializer(Subject.objects.all().order_by("category", "name"), many=True).data,
        "standards": get_afghan_curriculum_standards(),
    })


# ==============================================================================
# Exams & Afghan MoE Grading Endpoints
# ==============================================================================

@api_view(["GET"])
@permission_classes([IsAdminUserOnly])
def api_exams_dashboard(request):
    year_obj = _resolve_year(request.GET.get("year_id"))
    class_obj = _resolve_class(request.GET.get("class_id"))
    results_data = calculate_class_results(class_obj, year_obj) if class_obj and year_obj else None
    return Response({
        "selected_year_id": year_obj.id if year_obj else None,
        "selected_class_id": class_obj.id if class_obj else None,
        "total_classes": Classes.objects.count(),
        "total_subjects": Subject.objects.count(),
        "total_exam_marks": ExamMark.objects.count(),
        "results": _serialize_exam_results_payload(results_data),
    })


@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_exams_shaqqa(request):
    year_obj = _resolve_year(request.GET.get("year_id") or request.data.get("year_id"))
    class_obj = _resolve_class(request.GET.get("class_id") or request.data.get("class_id"))
    available_subjects = get_class_subjects(class_obj) if class_obj else list(Subject.objects.all())

    subject_id = request.GET.get("subject_id") or request.data.get("subject_id")
    subject_obj = (
        Subject.objects.filter(id=int(subject_id)).first()
        if subject_id and str(subject_id).isdigit()
        else (available_subjects[0] if available_subjects else None)
    )

    if not (class_obj and subject_obj and year_obj):
        return Response({"detail": "صنف، مضمون و سال تعلیمی انتخاب نشده است."}, status=status.HTTP_400_BAD_REQUEST)

    if request.method == "POST":
        rows = request.data.get("rows", [])
        saved_count = 0
        for row in rows:
            std_id = row.get("student_id")
            if not std_id:
                continue
            mid = row.get("midterm")
            fin = row.get("final")
            cond = row.get("conditional")
            midterm_val = min(40.0, max(0.0, float(mid))) if mid not in (None, "") else 0.0
            final_val = min(60.0, max(0.0, float(fin))) if fin not in (None, "") else 0.0
            cond_val = min(100.0, max(0.0, float(cond))) if cond not in (None, "") else None

            ExamMark.objects.update_or_create(
                student_id=int(std_id),
                classs=class_obj,
                subject=subject_obj,
                academice_year=year_obj,
                defaults={
                    "midterm_marks": Decimal(str(midterm_val)),
                    "final_marks": Decimal(str(final_val)),
                    "conditional_marks": Decimal(str(cond_val)) if cond_val is not None else None,
                    "is_mahroom": bool(row.get("is_mahroom")),
                    "is_mazrati": bool(row.get("is_mazrati")),
                    "notes": (row.get("notes") or "").strip(),
                },
            )
            saved_count += 1
        return Response({
            "detail": f"شقه نمرات مضمون «{subject_obj.name}» ({saved_count} شاگرد) با موفقیت ثبت گردید.",
            "saved_count": saved_count,
        })

    enrollments = StudentClass.objects.filter(classs=class_obj, academice_year=year_obj).select_related("student").order_by("student__school_id", "student__name")
    marks_map = {
        m.student_id: m
        for m in ExamMark.objects.filter(classs=class_obj, subject=subject_obj, academice_year=year_obj)
    }
    rows = []
    for sc in enrollments:
        std = sc.student
        rec = marks_map.get(std.id)
        rows.append({
            "student": _serialize_student_brief(std),
            "midterm": float(rec.midterm_marks) if rec and rec.midterm_marks is not None else "",
            "final": float(rec.final_marks) if rec and rec.final_marks is not None else "",
            "conditional": float(rec.conditional_marks) if rec and rec.conditional_marks is not None else "",
            "total": rec.total_marks if rec else 0.0,
            "is_mahroom": rec.is_mahroom if rec else False,
            "is_mazrati": rec.is_mazrati if rec else False,
            "is_passed": rec.is_passed if rec else False,
            "status_label": rec.status_label if rec else "ثبت‌نشده",
            "notes": rec.notes or "" if rec else "",
        })

    return Response({
        "class_id": class_obj.id,
        "subject_id": subject_obj.id,
        "year_id": year_obj.id,
        "available_subjects": [{"id": s.id, "name": s.name} for s in available_subjects],
        "rows": rows,
    })


@api_view(["GET"])
@permission_classes([IsAdminUserOnly])
def api_exams_jadwal_nataij(request):
    year_obj = _resolve_year(request.GET.get("year_id"))
    class_obj = _resolve_class(request.GET.get("class_id"))
    results_data = calculate_class_results(class_obj, year_obj) if class_obj and year_obj else None
    return Response({
        "selected_year_id": year_obj.id if year_obj else None,
        "selected_class_id": class_obj.id if class_obj else None,
        "today_jalali": get_current_jalali_date_str(),
        "results": _serialize_exam_results_payload(results_data),
    })


@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_exams_attendance(request):
    year_obj = _resolve_year(request.GET.get("year_id") or request.data.get("year_id"))
    class_obj = _resolve_class(request.GET.get("class_id") or request.data.get("class_id"))
    if not (class_obj and year_obj):
        return Response({"detail": "صنف و سال انتخاب نشده است."}, status=status.HTTP_400_BAD_REQUEST)

    if request.method == "POST":
        rows = request.data.get("rows", [])
        saved_count = 0
        for row in rows:
            std_id = row.get("student_id")
            if not std_id:
                continue
            ExamAttendance.objects.update_or_create(
                student_id=int(std_id),
                classs=class_obj,
                academice_year=year_obj,
                defaults={
                    "midterm_present": int(row.get("midterm_present") or 0),
                    "midterm_absent": int(row.get("midterm_absent") or 0),
                    "midterm_sick": int(row.get("midterm_sick") or 0),
                    "midterm_leave": int(row.get("midterm_leave") or 0),
                    "final_present": int(row.get("final_present") or 0),
                    "final_absent": int(row.get("final_absent") or 0),
                    "final_sick": int(row.get("final_sick") or 0),
                    "final_leave": int(row.get("final_leave") or 0),
                },
            )
            saved_count += 1
        return Response({"detail": f"ضوابط حاضری امتحانات ({saved_count} شاگرد) با موفقیت ذخیره شد."})

    enrollments = StudentClass.objects.filter(classs=class_obj, academice_year=year_obj).select_related("student").order_by("student__school_id", "student__name")
    att_map = {a.student_id: a for a in ExamAttendance.objects.filter(classs=class_obj, academice_year=year_obj)}
    rows = []
    for sc in enrollments:
        std = sc.student
        att = att_map.get(std.id)
        rows.append({
            "student": _serialize_student_brief(std),
            "midterm_present": att.midterm_present if att else 0,
            "midterm_absent": att.midterm_absent if att else 0,
            "midterm_sick": att.midterm_sick if att else 0,
            "midterm_leave": att.midterm_leave if att else 0,
            "final_present": att.final_present if att else 0,
            "final_absent": att.final_absent if att else 0,
            "final_sick": att.final_sick if att else 0,
            "final_leave": att.final_leave if att else 0,
            "total_present": att.total_present if att else 0,
            "total_absent": att.total_absent if att else 0,
            "total_days": att.total_days if att else 0,
        })
    return Response({"class_id": class_obj.id, "year_id": year_obj.id, "rows": rows})


# ==============================================================================
# Finance Endpoints
# ==============================================================================

@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_finance_fees(request):
    if request.method == "GET":
        qs = Fee.objects.select_related("student", "class_section", "month", "academice_year").order_by("-payment_date", "-id")
        class_id = request.GET.get("class_id")
        month_id = request.GET.get("month_id")
        year_id = request.GET.get("year_id")
        fee_type = request.GET.get("fee_type")
        search = (request.GET.get("search") or "").strip()

        if class_id and str(class_id).isdigit():
            qs = qs.filter(class_section_id=int(class_id))
        if month_id and str(month_id).isdigit():
            qs = qs.filter(month_id=int(month_id))
        if year_id and year_id != "all" and str(year_id).isdigit():
            qs = qs.filter(academice_year_id=int(year_id))
        elif year_id is None:
            y1403 = AcademiceYear.objects.filter(year=1403).first()
            if y1403:
                qs = qs.filter(academice_year=y1403)
        if fee_type and str(fee_type).isdigit():
            ft = int(fee_type)
            if ft == 1:
                qs = qs.filter(paied__gte=F("amount"))
            elif ft == 2:
                qs = qs.filter(paied__gt=0, paied__lt=F("amount"))
            elif ft == 3:
                qs = qs.filter(paied__lt=F("amount"))
        if search:
            qs = qs.filter(
                Q(student__name__icontains=search)
                | Q(student__fname__icontains=search)
                | Q(student__school_id__icontains=search)
                | Q(receipt_number__icontains=search)
            )

        fees_list = list(qs)
        return Response({
            "kpis": calculate_finance_kpis(fees_list),
            "results": FeeSerializer(fees_list, many=True).data,
        })

    data = request.data
    try:
        student = get_object_or_404(Student, id=int(data["student_id"]))
        month = get_object_or_404(Month, id=int(data["month_id"]))
        year = _resolve_year(data.get("year_id"))
        class_section = None
        if data.get("class_id") and str(data["class_id"]).isdigit():
            class_section = Classes.objects.filter(id=int(data["class_id"])).first()
        if not class_section:
            sc = StudentClass.objects.filter(student=student, academice_year=year).first() or StudentClass.objects.filter(student=student).first()
            class_section = sc.classs if sc else None

        p_date_str = data.get("payment_date")
        try:
            p_date = datetime.datetime.strptime(p_date_str, "%Y-%m-%d").date() if p_date_str else datetime.date.today()
        except Exception:
            p_date = datetime.date.today()

        receipt_no = (data.get("receipt_number") or "").strip() or f"REC-{year.year}-{Fee.objects.count() + 1001}"
        fee = Fee.objects.create(
            student=student,
            class_section=class_section,
            month=month,
            academice_year=year,
            amount=int(float(data.get("amount") or 0)),
            paied=int(float(data.get("paied") or 0)),
            payment_date=p_date,
            payment_method=(data.get("payment_method") or "نقدی (صندوق مکتب)").strip(),
            fee_category=(data.get("fee_category") or "شهریه ماهوار").strip(),
            receipt_number=receipt_no,
            notes=(data.get("notes") or "").strip(),
        )
        return Response(FeeSerializer(fee).data, status=status.HTTP_201_CREATED)
    except Exception as exc:
        return Response({"detail": f"خطا در ثبت قبض فیس: {exc}"}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAdminUserOnly])
def api_finance_fee_detail(request, pk):
    fee = get_object_or_404(Fee.objects.select_related("student", "class_section", "month", "academice_year"), id=pk)
    if request.method == "GET":
        payload = FeeSerializer(fee).data
        payload["paied_words"] = number_to_dari_words(fee.paied or 0)
        payload["amount_words"] = number_to_dari_words(fee.amount or 0)
        payload["remaining_words"] = number_to_dari_words(fee.remaining) if fee.remaining > 0 else "صفر افغانی"
        payload["today_str"] = get_current_jalali_date_str()
        return Response(payload)
    if request.method == "DELETE":
        fee.delete()
        return Response({"detail": "قبض پرداختی با موفقیت حذف گردید."})

    data = request.data
    for fk, attr in [("class_id", "class_section_id"), ("month_id", "month_id"), ("year_id", "academice_year_id")]:
        if fk in data and str(data[fk]).isdigit():
            setattr(fee, attr, int(data[fk]))
    if "amount" in data:
        fee.amount = int(float(data["amount"] or 0))
    if "paied" in data:
        fee.paied = int(float(data["paied"] or 0))
    if data.get("payment_date"):
        try:
            fee.payment_date = datetime.datetime.strptime(data["payment_date"], "%Y-%m-%d").date()
        except Exception:
            pass
    for tf in ["payment_method", "fee_category", "receipt_number", "notes"]:
        if tf in data:
            setattr(fee, tf, (data[tf] or "").strip())
    fee.save()
    return Response(FeeSerializer(fee).data)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_finance_expenses(request):
    if request.method == "GET":
        qs = Expense.objects.select_related("academice_year", "month").order_by("-payment_date", "-id")
        year_id = request.GET.get("year_id")
        month_id = request.GET.get("month_id")
        category = request.GET.get("category")
        search = (request.GET.get("search") or "").strip()

        if year_id and year_id != "all" and str(year_id).isdigit():
            qs = qs.filter(academice_year_id=int(year_id))
        elif year_id is None:
            y1403 = AcademiceYear.objects.filter(year=1403).first()
            if y1403:
                qs = qs.filter(academice_year=y1403)
        if month_id and str(month_id).isdigit():
            qs = qs.filter(month_id=int(month_id))
        if category and category != "all":
            qs = qs.filter(category=category)
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(recipient__icontains=search) | Q(receipt_number__icontains=search))

        expenses_list = list(qs)
        return Response({
            "total_expenses": sum(e.amount or 0 for e in expenses_list),
            "salaries_total": sum(e.amount or 0 for e in expenses_list if "معاش" in (e.category or "")),
            "categories": [
                "معاشات استادان و پرسونل", "کرایه تعمیر مکتب", "برق، آب و انترنت",
                "قرطاسیه، چاپ و مواد درسی", "تعمیرات، حفظ و مراقبت",
                "تجهیزات و فناوری", "مصارف پذیرایی و اداری", "متفرقه",
            ],
            "results": ExpenseSerializer(expenses_list, many=True).data,
        })

    data = request.data
    try:
        year = _resolve_year(data.get("year_id"))
        month_id = data.get("month_id")
        month = Month.objects.filter(id=int(month_id)).first() if month_id and str(month_id).isdigit() else None
        p_date_str = data.get("payment_date")
        try:
            p_date = datetime.datetime.strptime(p_date_str, "%Y-%m-%d").date() if p_date_str else datetime.date.today()
        except Exception:
            p_date = datetime.date.today()

        receipt_no = (data.get("receipt_number") or "").strip() or f"EXP-{year.year if year else '1403'}-{Expense.objects.count() + 501}"
        expense = Expense.objects.create(
            category=(data.get("category") or "متفرقه").strip(),
            title=(data.get("title") or "هزینه مکتب").strip(),
            amount=int(float(data.get("amount") or 0)),
            payment_date=p_date,
            recipient=(data.get("recipient") or "").strip(),
            receipt_number=receipt_no,
            payment_method=(data.get("payment_method") or "نقدی").strip(),
            academice_year=year,
            month=month,
            notes=(data.get("notes") or "").strip(),
        )
        return Response(ExpenseSerializer(expense).data, status=status.HTTP_201_CREATED)
    except Exception as exc:
        return Response({"detail": f"خطا در ثبت مصرف: {exc}"}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["DELETE"])
@permission_classes([IsAdminUserOnly])
def api_finance_expense_delete(request, pk):
    exp = get_object_or_404(Expense, id=pk)
    exp.delete()
    return Response({"detail": "سند هزینه با موفقیت حذف گردید."})


@api_view(["GET"])
@permission_classes([IsAdminUserOnly])
def api_finance_report(request):
    year_obj = _resolve_year(request.GET.get("year_id"))
    raw = calculate_financial_report(year_obj)
    serialized_report = {
        "academic_year": raw["academic_year"].year if raw.get("academic_year") else None,
        "total_revenue_approved": raw["total_revenue_approved"],
        "total_revenue_collected": raw["total_revenue_collected"],
        "total_outstanding_debt": raw["total_outstanding_debt"],
        "total_expenses": raw["total_expenses"],
        "net_operating_balance": raw["net_operating_balance"],
        "is_profit": raw["is_profit"],
        "expense_categories": raw["expense_categories"],
        "monthly_summary": [
            {
                "month_id": item["month"].id,
                "month_name": item["month"].name,
                "revenue": item["revenue"],
                "expense": item["expense"],
                "net": item["net"],
                "is_positive": item["is_positive"],
            }
            for item in raw.get("monthly_summary", [])
        ],
        "fees_count": raw["fees_count"],
        "expenses_count": raw["expenses_count"],
    }
    return Response({
        "selected_year_id": year_obj.id if year_obj else None,
        "selected_year_val": year_obj.year if year_obj else None,
        "today_str": get_current_jalali_date_str(),
        "report": serialized_report,
    })


# ==============================================================================
# Timetable Endpoints
# ==============================================================================

def _serialize_matrix(matrix_data):
    days_out = []
    for row in matrix_data.get("weekly_grid", []):
        day_info = row["day"]
        days_out.append({
            "day_num": day_info["num"],
            "day_name": day_info["name"],
            "periods": [_serialize_timetable_slot(item["slot"]) for item in row.get("slots", [])],
        })
    return {
        "days": days_out,
        "total_hours": matrix_data.get("total_teaching_hours") or matrix_data.get("total_assigned", 0),
        "completion_percent": matrix_data.get("completion_rate", 0),
    }


@api_view(["GET"])
@permission_classes([IsAdminUserOnly])
def api_timetable_view(request):
    mode = request.GET.get("mode", "class")
    year_obj = _resolve_year(request.GET.get("year_id"))
    if not year_obj:
        return Response({"detail": "سال تعلیمی یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    base = {
        "days": DAYS,
        "periods": PERIODS,
        "recess_info": RECESS_INFO,
        "year_id": year_obj.id,
        "year_val": year_obj.year,
        "today_str": get_current_jalali_date_str(),
    }

    if mode == "teacher":
        teacher_id = request.GET.get("teacher_id")
        teacher_obj = (
            Teacher.objects.filter(id=int(teacher_id)).first()
            if teacher_id and str(teacher_id).isdigit()
            else Teacher.objects.filter(status_id=1).order_by("name").first()
        )
        matrix = get_teacher_timetable_matrix(teacher_obj.id, year_obj.id) if teacher_obj else {"weekly_grid": []}
        return Response({
            **base,
            "mode": "teacher",
            "teacher_id": teacher_obj.id if teacher_obj else None,
            "teacher_name": f"{teacher_obj.name} {teacher_obj.last_name}".strip() if teacher_obj else "",
            "matrix": _serialize_matrix(matrix),
        })

    if mode == "master":
        try:
            day_num = max(1, min(6, int(request.GET.get("day", 1))))
        except (ValueError, TypeError):
            day_num = 1
        master = get_master_timetable_matrix(year_obj.id, day_num)
        return Response({
            **base,
            "mode": "master",
            "day_num": day_num,
            "day_name": master["day"]["name"],
            "rows": [
                {
                    "class_id": r["class"].id,
                    "class_label": f"{r['class'].alpha_grade} - {r['class'].section}",
                    "periods": [_serialize_timetable_slot(item["slot"]) for item in r.get("slots", [])],
                }
                for r in master.get("class_rows", [])
            ],
        })

    # Default: class mode
    cls_obj = _resolve_class(request.GET.get("class_id"))
    matrix = get_class_timetable_matrix(cls_obj.id, year_obj.id) if cls_obj else {"weekly_grid": []}
    class_subjects = list(cls_obj.subjects.all().order_by("name")) if cls_obj else []
    if not class_subjects:
        class_subjects = list(Subject.objects.all().order_by("name"))

    return Response({
        **base,
        "mode": "class",
        "class_id": cls_obj.id if cls_obj else None,
        "class_label": f"{cls_obj.alpha_grade} - {cls_obj.section}" if cls_obj else "",
        "guidance_teacher": f"{cls_obj.guidence.name} {cls_obj.guidence.last_name}".strip() if cls_obj and cls_obj.guidence else None,
        "class_subjects": [{"id": s.id, "name": s.name} for s in class_subjects],
        "matrix": _serialize_matrix(matrix),
    })


@api_view(["POST"])
@permission_classes([IsAdminUserOnly])
def api_timetable_slot_save(request):
    data = request.data
    try:
        class_id = int(data["class_id"])
        teacher_id = int(data["teacher_id"])
        subject_id = int(data["subject_id"])
        day_of_week = int(data["day_of_week"])
        period = int(data["period"])
        year_id = int(data["year_id"])
        slot_id = data.get("slot_id")
        exclude_id = int(slot_id) if slot_id and str(slot_id).isdigit() else None

        is_valid, conflict_msg = validate_timetable_slot(
            class_id=class_id,
            teacher_id=teacher_id,
            day_of_week=day_of_week,
            period=period,
            academic_year_id=year_id,
            exclude_slot_id=exclude_id,
        )
        if not is_valid:
            return Response({"detail": conflict_msg}, status=status.HTTP_400_BAD_REQUEST)

        room_number = (data.get("room_number") or "اتاق صنف").strip()
        notes = (data.get("notes") or "").strip()

        if exclude_id:
            slot = get_object_or_404(TimeTable, id=exclude_id)
            slot.classs_id = class_id
            slot.teacher_id = teacher_id
            slot.subject_id = subject_id
            slot.day_of_week = day_of_week
            slot.period = period
            slot.academic_year_id = year_id
            slot.room_number = room_number
            slot.notes = notes
            slot.save()
        else:
            slot, _ = TimeTable.objects.update_or_create(
                classs_id=class_id,
                day_of_week=day_of_week,
                period=period,
                academic_year_id=year_id,
                defaults={
                    "teacher_id": teacher_id,
                    "subject_id": subject_id,
                    "room_number": room_number,
                    "notes": notes,
                },
            )
        return Response({
            "detail": f"ساعت درسی {slot.day_name} ({slot.period_name}) با موفقیت ذخیره شد.",
            "slot": _serialize_timetable_slot(slot),
        })
    except Exception as exc:
        return Response({"detail": f"خطا در ثبت ساعت درسی: {exc}"}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["DELETE"])
@permission_classes([IsAdminUserOnly])
def api_timetable_slot_delete(request, pk):
    slot = get_object_or_404(TimeTable, id=pk)
    slot.delete()
    return Response({"detail": "ساعت درسی با موفقیت حذف گردید."})

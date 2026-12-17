import jdatetime
from django.contrib.auth import authenticate
from django.db.models import Q, Sum
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from core.utils import get_current_jalali_date_str, get_active_academic_year
from dashboard.models import (
    Status, Language, Degree, Job, Province, District,
    Student, Teacher, Classes, Subject, Month, ExamType,
    AcademiceYear, StudentClass, Attendance, Exam, Fee,
    Expense, TimeTable, ExamMark,
)
from .permissions import IsAdminUserOnly
from .serializers import (
    StudentSerializer, TeacherSerializer, ClassesSerializer,
    AcademicYearSerializer, DistrictSerializer, SimpleNamedSerializer,
)


def _serialize_user_payload(user):
    teacher_profile = getattr(user, "teacher_profile", None)
    role = "teacher" if (teacher_profile and not user.is_staff) else "admin"
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "last_name": user.last_name,
        "is_staff": user.is_staff,
        "role": role,
        "teacher_id": teacher_profile.id if teacher_profile else None,
        "teacher_name": f"{teacher_profile.name} {teacher_profile.last_name}".strip() if teacher_profile else None,
    }


@api_view(["POST"])
@permission_classes([AllowAny])
def api_login_view(request):
    email = (request.data.get("email") or "").strip()
    password = (request.data.get("password") or "").strip()
    if not email or not password:
        return Response({"detail": "ایمیل و رمز عبور الزامی است."}, status=status.HTTP_400_BAD_REQUEST)

    user = authenticate(email=email, password=password)
    if user is None:
        return Response({"detail": "ایمیل یا رمز عبور اشتباه است!"}, status=status.HTTP_401_UNAUTHORIZED)
    if not user.is_active:
        return Response({"detail": "حساب کاربری غیرفعال است."}, status=status.HTTP_403_FORBIDDEN)

    refresh = RefreshToken.for_user(user)
    active_year = get_active_academic_year()
    return Response({
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": _serialize_user_payload(user),
        "jalali_date_str": get_current_jalali_date_str(),
        "active_academic_year": AcademicYearSerializer(active_year).data if active_year else None,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def api_me_view(request):
    active_year = get_active_academic_year()
    return Response({
        "user": _serialize_user_payload(request.user),
        "jalali_date_str": get_current_jalali_date_str(),
        "active_academic_year": AcademicYearSerializer(active_year).data if active_year else None,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def api_lookups_view(request):
    active_year = get_active_academic_year()
    return Response({
        "jalali_date_str": get_current_jalali_date_str(),
        "active_academic_year": AcademicYearSerializer(active_year).data if active_year else None,
        "academic_years": AcademicYearSerializer(AcademiceYear.objects.all().order_by("-year"), many=True).data,
        "months": SimpleNamedSerializer(Month.objects.all().order_by("id"), many=True).data,
        "statuses": SimpleNamedSerializer(Status.objects.all().order_by("id"), many=True).data,
        "languages": SimpleNamedSerializer(Language.objects.all().order_by("id"), many=True).data,
        "degrees": SimpleNamedSerializer(Degree.objects.all().order_by("id"), many=True).data,
        "jobs": SimpleNamedSerializer(Job.objects.all().order_by("id"), many=True).data,
        "provinces": SimpleNamedSerializer(Province.objects.all().order_by("name"), many=True).data,
        "districts": DistrictSerializer(District.objects.select_related("province").all().order_by("name"), many=True).data,
        "exam_types": SimpleNamedSerializer(ExamType.objects.all().order_by("id"), many=True).data,
        "classes": [
            {
                "id": c.id,
                "grade": c.grade,
                "alpha_grade": c.alpha_grade,
                "section": c.section,
                "label": f"{c.alpha_grade} - {c.section}",
                "short_label": f"{c.grade}-{c.section}",
            }
            for c in Classes.objects.all().order_by("grade", "section")
        ],
        "subjects": [
            {"id": s.id, "name": s.name, "code": s.code, "category": s.category, "weekly_hours": s.weekly_hours, "is_active": s.is_active}
            for s in Subject.objects.all().order_by("name")
        ],
        "teachers": [
            {"id": t.id, "name": t.name, "last_name": t.last_name, "full_name": f"{t.name} {t.last_name}".strip(), "phone": t.phone, "status_id": t.status_id}
            for t in Teacher.objects.all().order_by("name", "last_name")
        ],
    })


@api_view(["GET"])
@permission_classes([IsAdminUserOnly])
def api_dashboard_overview(request):
    att_stats = Attendance.objects.aggregate(total_p=Sum("present"), total_all=Sum("alldays"))
    if att_stats.get("total_all") and att_stats["total_all"] > 0:
        overall_attendance_rate = round((att_stats["total_p"] / att_stats["total_all"]) * 100, 1)
    else:
        overall_attendance_rate = 94.2

    fee_collected = Fee.objects.aggregate(total=Sum("paied"))["total"] or 0
    expenses_total = Expense.objects.aggregate(total=Sum("amount"))["total"] or 0
    net_balance = fee_collected - expenses_total

    recent_students = Student.objects.select_related("status").order_by("-id")[:5]
    recent_classes = Classes.objects.select_related("guidence", "academice_year").order_by("grade", "section")[:4]
    active_year = get_active_academic_year()

    return Response({
        "students_count": Student.objects.count(),
        "teachers_count": Teacher.objects.count(),
        "classes_count": Classes.objects.count(),
        "exams_count": Exam.objects.count(),
        "overall_attendance_rate": overall_attendance_rate,
        "fee_collected": fee_collected,
        "expenses_total": expenses_total,
        "net_balance": net_balance,
        "timetable_count": TimeTable.objects.count(),
        "shaqqa_count": ExamMark.objects.count(),
        "jalali_date_str": get_current_jalali_date_str(),
        "active_academic_year": AcademicYearSerializer(active_year).data if active_year else None,
        "recent_students": StudentSerializer(recent_students, many=True).data,
        "recent_classes": ClassesSerializer(recent_classes, many=True).data,
    })


# ---------------- Students CRUD ----------------

@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_students_list_create(request):
    if request.method == "GET":
        qs = Student.objects.select_related(
            "status", "mother_language", "father_job",
            "now_province", "now_district", "original_province", "original_district"
        ).prefetch_related("studentclass__classs", "studentclass__academice_year").order_by("-id")

        search = (request.GET.get("search") or "").strip()
        status_id = request.GET.get("status_id")
        class_id = request.GET.get("class_id")

        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(fname__icontains=search)
                | Q(card_id__icontains=search)
                | Q(school_id__icontains=search)
                | Q(phone__icontains=search)
            )
        if status_id and str(status_id).isdigit():
            qs = qs.filter(status_id=int(status_id))
        if class_id and str(class_id).isdigit():
            qs = qs.filter(studentclass__classs_id=int(class_id)).distinct()

        return Response({
            "count": qs.count(),
            "results": StudentSerializer(qs, many=True).data,
        })

    data = request.data
    try:
        father_job_val = data.get("father_job")
        if father_job_val and not str(father_job_val).isdigit():
            fjob, _ = Job.objects.get_or_create(name=str(father_job_val).strip())
        elif father_job_val:
            fjob = get_object_or_404(Job, id=int(father_job_val))
        else:
            fjob = Job.objects.first()

        student = Student.objects.create(
            school_id=int(data["school_id"]),
            card_id=data["card_id"],
            name=data["name"],
            fname=data["fname"],
            gfname=data["gfname"],
            birth_date=data["birth_date"],
            nationality=data.get("nationality", "افغان"),
            father_job=fjob,
            phone=data["phone"],
            mother_language_id=int(data["mother_language"]),
            status_id=int(data.get("status") or 1),
            registered_date=data["registered_date"],
            now_province_id=int(data["now_province"]),
            now_district_id=int(data["now_district"]),
            now_zone=int(data.get("now_zone") or 1),
            now_village=data["now_village"],
            original_province_id=int(data["original_province"]),
            original_district_id=int(data["original_district"]),
            original_zone=int(data.get("original_zone") or 1),
            original_village=data["original_village"],
        )

        class_id = data.get("class_id")
        academic_year_id = data.get("academic_year_id")
        year_obj = (
            AcademiceYear.objects.filter(id=int(academic_year_id)).first()
            if academic_year_id and str(academic_year_id).isdigit()
            else get_active_academic_year()
        )
        cls_obj = Classes.objects.filter(id=int(class_id)).first() if class_id and str(class_id).isdigit() else None
        if cls_obj and year_obj:
            StudentClass.objects.create(student=student, classs=cls_obj, academice_year=year_obj)

        return Response(StudentSerializer(student).data, status=status.HTTP_201_CREATED)
    except Exception as exc:
        return Response({"detail": f"خطا در ثبت دانش‌آموز: {exc}"}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH"])
@permission_classes([IsAdminUserOnly])
def api_student_detail_update(request, pk):
    student = get_object_or_404(Student, id=pk)
    if request.method == "GET":
        return Response(StudentSerializer(student).data)

    data = request.data
    try:
        for field in ["name", "fname", "gfname", "card_id", "birth_date", "nationality", "registered_date", "phone", "now_village", "original_village"]:
            if field in data:
                setattr(student, field, data[field])
        for int_field in ["school_id", "mother_language", "status", "now_province", "now_district", "now_zone", "original_province", "original_district", "original_zone"]:
            if int_field in data and data[int_field] not in (None, ""):
                target_attr = f"{int_field}_id" if int_field in ["mother_language", "status", "now_province", "now_district", "original_province", "original_district"] else int_field
                setattr(student, target_attr, int(data[int_field]))

        if "father_job" in data and data["father_job"]:
            fj = data["father_job"]
            if str(fj).isdigit():
                student.father_job_id = int(fj)
            else:
                fjob, _ = Job.objects.get_or_create(name=str(fj).strip())
                student.father_job = fjob

        student.save()

        class_id = data.get("class_id")
        if class_id and str(class_id).isdigit():
            academic_year_id = data.get("academic_year_id")
            year_obj = (
                AcademiceYear.objects.filter(id=int(academic_year_id)).first()
                if academic_year_id and str(academic_year_id).isdigit()
                else get_active_academic_year()
            )
            cls_obj = Classes.objects.filter(id=int(class_id)).first()
            if cls_obj and year_obj:
                StudentClass.objects.update_or_create(
                    student=student, academice_year=year_obj, defaults={"classs": cls_obj}
                )

        return Response(StudentSerializer(student).data)
    except Exception as exc:
        return Response({"detail": f"خطا در ویرایش دانش‌آموز: {exc}"}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["POST"])
@permission_classes([IsAdminUserOnly])
def api_student_disable(request, pk):
    student = get_object_or_404(Student, id=pk)
    student.detached_date = str(jdatetime.date.today())
    student.status_id = 2
    student.save()
    return Response({
        "detail": f"پرونده دانش‌آموز «{student.name}» با موفقیت غیرفعال گردید.",
        "student": StudentSerializer(student).data,
    })


# ---------------- Teachers / Workers CRUD ----------------

@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_workers_list_create(request):
    if request.method == "GET":
        qs = Teacher.objects.select_related("job", "degree", "status", "user").prefetch_related("classes_set").order_by("-id")
        search = (request.GET.get("search") or "").strip()
        status_id = request.GET.get("status_id")
        if search:
            qs = qs.filter(
                Q(name__icontains=search) | Q(last_name__icontains=search) | Q(fname__icontains=search) | Q(phone__icontains=search)
            )
        if status_id and str(status_id).isdigit():
            qs = qs.filter(status_id=int(status_id))
        return Response({"count": qs.count(), "results": TeacherSerializer(qs, many=True).data})

    data = request.data
    try:
        deg_val = data.get("degree")
        degree = Degree.objects.get(id=int(deg_val)) if str(deg_val).isdigit() else Degree.objects.get_or_create(name=str(deg_val).strip())[0]
        job_val = data.get("job")
        job = Job.objects.get(id=int(job_val)) if str(job_val).isdigit() else Job.objects.get_or_create(name=str(job_val).strip())[0]

        teacher = Teacher.objects.create(
            name=data["name"],
            fname=data["fname"],
            last_name=data["last_name"],
            phone=data["phone"],
            major=data["major"],
            degree=degree,
            job=job,
            years_of_service=int(data.get("years_of_service") or 0),
            registered_date=data["registered_date"],
            detached_date=data.get("detached_date") or None,
            graduation_year=int(data.get("graduation_year") or 1398),
            salary=int(data.get("salary") or 0),
            tax=int(data.get("tax") or 0),
            status_id=int(data.get("status") or 1),
        )
        guidance_class_id = data.get("guidance_class_id")
        if guidance_class_id and str(guidance_class_id).isdigit():
            cls_obj = Classes.objects.filter(id=int(guidance_class_id)).first()
            if cls_obj:
                cls_obj.guidence = teacher
                cls_obj.save()

        return Response(TeacherSerializer(teacher).data, status=status.HTTP_201_CREATED)
    except Exception as exc:
        return Response({"detail": f"خطا در ثبت استاد/کارمند: {exc}"}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH"])
@permission_classes([IsAdminUserOnly])
def api_worker_detail_update(request, pk):
    teacher = get_object_or_404(Teacher, id=pk)
    if request.method == "GET":
        return Response(TeacherSerializer(teacher).data)

    data = request.data
    try:
        for field in ["name", "fname", "last_name", "phone", "major", "registered_date"]:
            if field in data:
                setattr(teacher, field, data[field])
        if "detached_date" in data:
            teacher.detached_date = data["detached_date"] or None
        for int_field in ["years_of_service", "graduation_year", "salary", "tax"]:
            if int_field in data and data[int_field] not in (None, ""):
                setattr(teacher, int_field, int(data[int_field]))
        if "status" in data and str(data["status"]).isdigit():
            teacher.status_id = int(data["status"])
        if "degree" in data and data["degree"]:
            dv = data["degree"]
            teacher.degree = Degree.objects.get(id=int(dv)) if str(dv).isdigit() else Degree.objects.get_or_create(name=str(dv).strip())[0]
        if "job" in data and data["job"]:
            jv = data["job"]
            teacher.job = Job.objects.get(id=int(jv)) if str(jv).isdigit() else Job.objects.get_or_create(name=str(jv).strip())[0]
        teacher.save()

        if "guidance_class_id" in data:
            gcid = data.get("guidance_class_id")
            if gcid and str(gcid).isdigit():
                cls_obj = Classes.objects.filter(id=int(gcid)).first()
                if cls_obj:
                    Classes.objects.filter(guidence=teacher).exclude(id=cls_obj.id).update(guidence=None)
                    cls_obj.guidence = teacher
                    cls_obj.save()
            else:
                Classes.objects.filter(guidence=teacher).update(guidence=None)

        return Response(TeacherSerializer(teacher).data)
    except Exception as exc:
        return Response({"detail": f"خطا در ویرایش پرونده استاد: {exc}"}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["POST"])
@permission_classes([IsAdminUserOnly])
def api_worker_disable(request, pk):
    teacher = get_object_or_404(Teacher, id=pk)
    teacher.detached_date = str(jdatetime.date.today())
    teacher.status_id = 2
    teacher.save()
    return Response({
        "detail": f"پرونده استاد «{teacher.name} {teacher.last_name}» با موفقیت غیرفعال گردید.",
        "worker": TeacherSerializer(teacher).data,
    })


# ---------------- Classes CRUD ----------------

@api_view(["GET", "POST"])
@permission_classes([IsAdminUserOnly])
def api_classes_list_create(request):
    if request.method == "GET":
        qs = Classes.objects.select_related("guidence", "academice_year", "status").prefetch_related("studentclass").order_by("grade", "section")
        return Response({
            "count": qs.count(),
            "teachers_count": Teacher.objects.count(),
            "students_count": Student.objects.count(),
            "results": ClassesSerializer(qs, many=True).data,
        })

    data = request.data
    try:
        year_id = data.get("academice_year")
        year_obj = (
            AcademiceYear.objects.filter(id=int(year_id)).first()
            if year_id and str(year_id).isdigit()
            else get_active_academic_year()
        )
        guidence_id = data.get("guidence")
        guidence_obj = Teacher.objects.filter(id=int(guidence_id)).first() if guidence_id and str(guidence_id).isdigit() else None

        cls_obj = Classes.objects.create(
            grade=int(data["grade"]),
            alpha_grade=data["alpha_grade"],
            section=data["section"],
            guidence=guidence_obj,
            academice_year=year_obj,
            capacity=int(data.get("capacity") or 30),
            start_time=data.get("start_time") or "08:00",
            end_time=data.get("end_time") or "12:50",
            turn=data.get("turn") or "صبح",
            status_id=int(data.get("status") or 1),
        )
        return Response(ClassesSerializer(cls_obj).data, status=status.HTTP_201_CREATED)
    except Exception as exc:
        return Response({"detail": f"خطا در ثبت صنف: {exc}"}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "PATCH"])
@permission_classes([IsAdminUserOnly])
def api_class_detail_update(request, pk):
    cls_obj = get_object_or_404(Classes.objects.select_related("guidence", "academice_year", "status"), id=pk)
    if request.method == "GET":
        enrollments = StudentClass.objects.filter(classs=cls_obj).select_related("student").order_by("student__name")
        students_data = [
            {
                "id": sc.student.id,
                "school_id": sc.student.school_id,
                "name": sc.student.name,
                "fname": sc.student.fname,
                "phone": sc.student.phone,
                "status_name": sc.student.status.name if sc.student.status else "",
            }
            for sc in enrollments
        ]
        payload = ClassesSerializer(cls_obj).data
        payload["students"] = students_data
        return Response(payload)

    data = request.data
    try:
        if "grade" in data:
            cls_obj.grade = int(data["grade"])
        for field in ["alpha_grade", "section", "start_time", "end_time", "turn"]:
            if field in data:
                setattr(cls_obj, field, data[field])
        if "capacity" in data:
            cls_obj.capacity = int(data["capacity"])
        if "academice_year" in data and str(data["academice_year"]).isdigit():
            cls_obj.academice_year_id = int(data["academice_year"])
        if "guidence" in data:
            gid = data["guidence"]
            cls_obj.guidence_id = int(gid) if gid and str(gid).isdigit() else None
        if "status" in data and str(data["status"]).isdigit():
            cls_obj.status_id = int(data["status"])
        cls_obj.save()
        return Response(ClassesSerializer(cls_obj).data)
    except Exception as exc:
        return Response({"detail": f"خطا در ویرایش صنف: {exc}"}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["POST"])
@permission_classes([IsAdminUserOnly])
def api_class_disable(request, pk):
    cls_obj = get_object_or_404(Classes, id=pk)
    cls_obj.status_id = 2
    cls_obj.save()
    return Response({
        "detail": f"صنف «{cls_obj.grade} - {cls_obj.section}» با موفقیت غیرفعال گردید.",
        "class_obj": ClassesSerializer(cls_obj).data,
    })

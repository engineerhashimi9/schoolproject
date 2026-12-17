from rest_framework import serializers
from dashboard.models import (
    Status, Language, Degree, Job, Province, District,
    Student, Teacher, Subject, Month, ExamType, AcademiceYear,
    Classes, StudentClass, Attendance, Assessment, ExamMark,
    ExamAttendance, Fee, Expense, TimeTable
)


class SimpleNamedSerializer(serializers.Serializer):
    id = serializers.IntegerField(read_only=True)
    name = serializers.CharField(read_only=True)


class DistrictSerializer(serializers.ModelSerializer):
    province_name = serializers.CharField(source="province.name", read_only=True)

    class Meta:
        model = District
        fields = ["id", "name", "province", "province_name"]


class AcademicYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademiceYear
        fields = ["id", "year", "start_date", "end_date"]


class StudentSerializer(serializers.ModelSerializer):
    status_name = serializers.CharField(source="status.name", read_only=True, default="")
    mother_language_name = serializers.CharField(source="mother_language.name", read_only=True, default="")
    father_job_name = serializers.CharField(source="father_job.name", read_only=True, default="")
    now_province_name = serializers.CharField(source="now_province.name", read_only=True, default="")
    now_district_name = serializers.CharField(source="now_district.name", read_only=True, default="")
    original_province_name = serializers.CharField(source="original_province.name", read_only=True, default="")
    original_district_name = serializers.CharField(source="original_district.name", read_only=True, default="")
    current_class = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = [
            "id", "school_id", "name", "fname", "gfname", "card_id",
            "birth_date", "mother_language", "mother_language_name",
            "nationality", "father_job", "father_job_name",
            "original_province", "original_province_name",
            "original_district", "original_district_name",
            "original_zone", "original_village",
            "now_province", "now_province_name",
            "now_district", "now_district_name",
            "now_zone", "now_village",
            "registered_date", "detached_date", "phone",
            "status", "status_name", "current_class",
        ]

    def get_current_class(self, obj):
        sc = obj.studentclass.select_related("classs", "academice_year").order_by("-academice_year__year").first()
        if not sc or not sc.classs:
            return None
        return {
            "id": sc.classs.id,
            "grade": sc.classs.grade,
            "alpha_grade": sc.classs.alpha_grade,
            "section": sc.classs.section,
            "label": f"{sc.classs.grade}-{sc.classs.section}",
            "academic_year": sc.academice_year.year if sc.academice_year else None,
        }


class TeacherSerializer(serializers.ModelSerializer):
    degree_name = serializers.CharField(source="degree.name", read_only=True, default="")
    job_name = serializers.CharField(source="job.name", read_only=True, default="")
    status_name = serializers.CharField(source="status.name", read_only=True, default="")
    full_name = serializers.CharField(read_only=True)
    total_salary = serializers.IntegerField(read_only=True)
    user_email = serializers.CharField(source="user.email", read_only=True, default=None)
    guidance_class = serializers.SerializerMethodField()

    class Meta:
        model = Teacher
        fields = [
            "id", "name", "fname", "last_name", "full_name", "phone", "major",
            "degree", "degree_name", "job", "job_name", "years_of_service",
            "registered_date", "detached_date", "graduation_year",
            "salary", "tax", "total_salary", "status", "status_name",
            "user_email", "guidance_class",
        ]

    def get_guidance_class(self, obj):
        cls = obj.classes_set.first()
        if not cls:
            return None
        return {
            "id": cls.id,
            "grade": cls.grade,
            "alpha_grade": cls.alpha_grade,
            "section": cls.section,
            "label": f"{cls.grade}-{cls.section}",
        }


class ClassesSerializer(serializers.ModelSerializer):
    guidence_name = serializers.SerializerMethodField()
    academic_year_val = serializers.IntegerField(source="academice_year.year", read_only=True, default=None)
    status_name = serializers.CharField(source="status.name", read_only=True, default="")
    registered_count = serializers.SerializerMethodField()
    remaining_capacity = serializers.SerializerMethodField()
    registered_percentage = serializers.SerializerMethodField()

    class Meta:
        model = Classes
        fields = [
            "id", "grade", "alpha_grade", "section", "guidence", "guidence_name",
            "academice_year", "academic_year_val", "capacity",
            "start_time", "end_time", "turn", "status", "status_name",
            "registered_count", "remaining_capacity", "registered_percentage",
        ]

    def get_guidence_name(self, obj):
        if obj.guidence:
            return f"{obj.guidence.name} {obj.guidence.last_name}".strip()
        return None

    def get_registered_count(self, obj):
        return obj.get_registered_count()

    def get_remaining_capacity(self, obj):
        return obj.get_remaining_capacity()

    def get_registered_percentage(self, obj):
        return round(obj.get_registered_percentage(), 1)


class SubjectSerializer(serializers.ModelSerializer):
    assigned_classes_count = serializers.IntegerField(read_only=True)
    class_ids = serializers.PrimaryKeyRelatedField(
        source="classes", many=True, queryset=Classes.objects.all(), required=False
    )

    class Meta:
        model = Subject
        fields = [
            "id", "name", "code", "category", "educational_level",
            "weekly_hours", "passing_score", "total_score", "is_active",
            "description", "assigned_classes_count", "class_ids",
        ]


class AttendanceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.name", read_only=True)
    student_fname = serializers.CharField(source="student.fname", read_only=True)
    student_school_id = serializers.IntegerField(source="student.school_id", read_only=True)
    class_label = serializers.SerializerMethodField()
    month_name = serializers.CharField(source="month.name", read_only=True)
    academic_year_val = serializers.IntegerField(source="academice_year.year", read_only=True)
    present_percentage = serializers.SerializerMethodField()

    class Meta:
        model = Attendance
        fields = [
            "id", "student", "student_name", "student_fname", "student_school_id",
            "classs", "class_label", "month", "month_name",
            "present", "absent", "sick", "excused", "alldays",
            "academice_year", "academic_year_val", "present_percentage",
        ]

    def get_class_label(self, obj):
        return f"{obj.classs.alpha_grade} - {obj.classs.section}" if obj.classs else ""

    def get_present_percentage(self, obj):
        return obj.get_present_percentage()


class AssessmentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.name", read_only=True)
    student_fname = serializers.CharField(source="student.fname", read_only=True)
    student_school_id = serializers.IntegerField(source="student.school_id", read_only=True)
    teacher_name = serializers.SerializerMethodField()
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    class_label = serializers.SerializerMethodField()
    month_name = serializers.CharField(source="month.name", read_only=True)
    academic_year_val = serializers.IntegerField(source="academice_year.year", read_only=True)
    percentage = serializers.SerializerMethodField()
    rank_label = serializers.SerializerMethodField()

    class Meta:
        model = Assessment
        fields = [
            "id", "student", "student_name", "student_fname", "student_school_id",
            "teacher", "teacher_name", "subject", "subject_name",
            "classs", "class_label", "month", "month_name",
            "score", "max_score", "academice_year", "academic_year_val",
            "percentage", "rank_label",
        ]

    def get_teacher_name(self, obj):
        return f"{obj.teacher.name} {obj.teacher.last_name}".strip() if obj.teacher else ""

    def get_class_label(self, obj):
        return f"{obj.classs.alpha_grade} - {obj.classs.section}" if obj.classs else ""

    def get_percentage(self, obj):
        return obj.getPercentage()

    def get_rank_label(self, obj):
        return obj.get_student_rank()


class FeeSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.name", read_only=True)
    student_fname = serializers.CharField(source="student.fname", read_only=True)
    student_school_id = serializers.IntegerField(source="student.school_id", read_only=True)
    class_label = serializers.SerializerMethodField()
    month_name = serializers.CharField(source="month.name", read_only=True)
    academic_year_val = serializers.IntegerField(source="academice_year.year", read_only=True)
    remaining = serializers.IntegerField(read_only=True)
    percent = serializers.SerializerMethodField()
    status_label = serializers.CharField(read_only=True)

    class Meta:
        model = Fee
        fields = [
            "id", "student", "student_name", "student_fname", "student_school_id",
            "class_section", "class_label", "month", "month_name",
            "amount", "paied", "remaining", "percent", "status_label",
            "payment_date", "academice_year", "academic_year_val",
            "receipt_number", "payment_method", "fee_category", "notes",
        ]

    def get_class_label(self, obj):
        return f"{obj.class_section.alpha_grade} - {obj.class_section.section}" if obj.class_section else ""

    def get_percent(self, obj):
        return obj.get_percent()


class ExpenseSerializer(serializers.ModelSerializer):
    month_name = serializers.CharField(source="month.name", read_only=True, default=None)
    academic_year_val = serializers.IntegerField(source="academice_year.year", read_only=True, default=None)

    class Meta:
        model = Expense
        fields = [
            "id", "category", "title", "amount", "payment_date",
            "recipient", "receipt_number", "payment_method",
            "academice_year", "academic_year_val", "month", "month_name", "notes",
        ]


class TimeTableSerializer(serializers.ModelSerializer):
    class_label = serializers.SerializerMethodField()
    teacher_name = serializers.SerializerMethodField()
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    day_name = serializers.CharField(read_only=True)
    period_name = serializers.CharField(read_only=True)
    period_time = serializers.CharField(read_only=True)

    class Meta:
        model = TimeTable
        fields = [
            "id", "classs", "class_label", "teacher", "teacher_name",
            "subject", "subject_name", "academic_year",
            "day_of_week", "day_name", "period", "period_name", "period_time",
            "room_number", "notes",
        ]

    def get_class_label(self, obj):
        return f"{obj.classs.alpha_grade} - {obj.classs.section}" if obj.classs else ""

    def get_teacher_name(self, obj):
        return f"{obj.teacher.name} {obj.teacher.last_name}".strip() if obj.teacher else ""

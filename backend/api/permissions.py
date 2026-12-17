from rest_framework.permissions import BasePermission


class IsAdminUserOnly(BasePermission):
    """
    Allows access only to authenticated administrative staff users.
    """
    message = "فقط مدیران سیستم اجازه دسترسی به این بخش را دارند."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


class IsTeacherOrAdmin(BasePermission):
    """
    Allows access to authenticated teachers (with teacher_profile) and staff administrators.
    """
    message = "شما دسترسی لازم به پورتال اساتید را ندارید."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff:
            return True
        return bool(hasattr(request.user, "teacher_profile") and request.user.teacher_profile)

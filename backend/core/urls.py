from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("api.urls", namespace="api")),
    path("", include("accounts.urls")),
    path("dashboard/", include("dashboard.urls")),
    path("teachers/", include("teachers.urls", namespace="teachers")),
]

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework_simplejwt.views import (
    TokenRefreshView,
)
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from apps.core.views import MyTokenObtainPairView
from apps.core.template_views import (
    home_view, signup_view, login_view, logout_view, profile_view,
    project_list_view, project_detail_view,
    project_create_view, project_edit_view, project_delete_view, project_update_status_view,
    task_create_view, task_update_status_view,
)

urlpatterns = [
    # ── Django Admin ───────────────────────────────────────────────
    path('admin/', admin.site.urls),

    # ── Objectif 1 : Django Templates (Native HTML Interface) ─────
    path('', home_view, name='home'),
    path('login/', login_view, name='login'),
    path('signup/', signup_view, name='signup'),
    path('logout/', logout_view, name='logout'),
    path('profile/', profile_view, name='profile'),
    path('dashboard/', project_list_view, name='project_list'),
    path('projects/', project_list_view, name='project_list_alt'),
    path('projects/create/', project_create_view, name='project_create'),
    path('projects/<int:pk>/', project_detail_view, name='project_detail'),
    path('projects/<int:pk>/edit/', project_edit_view, name='project_edit'),
    path('projects/<int:pk>/delete/', project_delete_view, name='project_delete'),
    path('projects/<int:pk>/status/', project_update_status_view, name='project_update_status'),
    path('projects/<int:project_pk>/tasks/create/', task_create_view, name='task_create'),
    path('tasks/<int:pk>/status/', task_update_status_view, name='task_update_status'),

    # ── Objectif 2 : REST API (pour React) ────────────────────────
    path('api/auth/token/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/', include('apps.core.urls')),

    # ── Documentation API (Swagger/Redoc) ─────────────────────────
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # ── Django Allauth (session-based auth support) ────────────────
    path('accounts/', include('allauth.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

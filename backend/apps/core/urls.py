from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    RegisterView, UserViewSet,
    ProjectViewSet, TaskViewSet,
    StatisticsView, BonusView,
)

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')
router.register(r'projects', ProjectViewSet, basename='project')
router.register(r'tasks', TaskViewSet, basename='task')

urlpatterns = [
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('stats/', StatisticsView.as_view(), name='statistics'),
    path('stats/bonuses/', BonusView.as_view(), name='bonuses'),
    path('', include(router.urls)),
]

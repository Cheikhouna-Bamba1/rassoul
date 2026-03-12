import pytest
from django.contrib.auth import get_user_model

User = get_user_model()


@pytest.fixture
def api_client():
    from rest_framework.test import APIClient
    return APIClient()


@pytest.fixture
def professor(db):
    return User.objects.create_user(
        username='prof_diallo',
        email='diallo@esmt.sn',
        password='securepass123',
        first_name='Ibrahima',
        last_name='Diallo',
        role='professeur'
    )


@pytest.fixture
def student(db):
    return User.objects.create_user(
        username='etu_fall',
        email='fall@esmt.sn',
        password='securepass123',
        first_name='Aminata',
        last_name='Fall',
        role='etudiant'
    )


@pytest.fixture
def project(db, professor):
    from apps.core.models import Project
    p = Project.objects.create(
        title='Projet Django Tests',
        description='Un projet pour les tests',
        creator=professor
    )
    p.members.add(professor)
    return p


@pytest.fixture
def task(db, project, student):
    from apps.core.models import Task
    from django.utils import timezone
    from datetime import timedelta
    return Task.objects.create(
        title='Implémenter les tests',
        description='Créer des tests unitaires',
        deadline=timezone.now() + timedelta(days=7),
        project=project,
        assigned_to=student,
        status='a_faire'
    )

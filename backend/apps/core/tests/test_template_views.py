"""
Tests for Django Template Views (Objectif 1) — Native HTML Interface
Tests the session-based views: auth, profile, project CRUD.
"""
import pytest
from django.urls import reverse
from django.test import Client
from django.contrib.messages import get_messages
from apps.core.models import User, Project, Task


# ─────────────────────────────────────────────────────────
# FIXTURES
# ─────────────────────────────────────────────────────────

@pytest.fixture
def prof(db):
    return User.objects.create_user(
        username='prof@esmt.sn',
        email='prof@esmt.sn',
        first_name='Issa',
        last_name='Diallo',
        password='prof1234!',
        role='professeur',
    )


@pytest.fixture
def student(db):
    return User.objects.create_user(
        username='etu@esmt.sn',
        email='etu@esmt.sn',
        first_name='Aminata',
        last_name='Fall',
        password='etu1234!',
        role='etudiant',
    )


@pytest.fixture
def prof_client(prof):
    c = Client()
    c.force_login(prof)
    return c


@pytest.fixture
def student_client(student):
    c = Client()
    c.force_login(student)
    return c


@pytest.fixture
def proj(prof):
    return Project.objects.create(title='Projet Test', description='Desc', creator=prof)


# ─────────────────────────────────────────────────────────
# HOME & AUTH TESTS
# ─────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestTemplateauth:
    def test_home_page_loads(self, client):
        response = client.get('/')
        assert response.status_code == 200
        assert b'ESMT' in response.content

    def test_login_page_loads(self, client):
        response = client.get('/login/')
        assert response.status_code == 200

    def test_signup_page_loads(self, client):
        response = client.get('/signup/')
        assert response.status_code == 200

    def test_signup_creates_user(self, client):
        response = client.post('/signup/', {
            'first_name': 'Moussa',
            'last_name': 'Sow',
            'username': 'moussa_sow',
            'email': 'moussa@esmt.sn',
            'role': 'etudiant',
            'password': 'testpass123',
            'password2': 'testpass123',
        })
        assert response.status_code == 302  # redirects to dashboard
        assert User.objects.filter(email='moussa@esmt.sn').exists()

    def test_signup_password_mismatch(self, client):
        response = client.post('/signup/', {
            'username': 'bad', 'email': 'bad@esmt.sn',
            'password': 'abc', 'password2': 'xyz', 'role': 'etudiant',
        })
        assert response.status_code == 200  # re-renders form with error

    def test_login_valid(self, client, prof):
        response = client.post('/login/', {
            'username': 'prof@esmt.sn',
            'password': 'prof1234!',
        })
        assert response.status_code == 302

    def test_login_invalid(self, client):
        response = client.post('/login/', {
            'username': 'ghost@esmt.sn',
            'password': 'wrong',
        })
        assert response.status_code == 200

    def test_logout(self, prof_client):
        response = prof_client.post('/logout/')
        assert response.status_code == 302


# ─────────────────────────────────────────────────────────
# PROFILE TEMPLATE TESTS
# ─────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestTemplateProfile:
    def test_profile_requires_login(self, client):
        response = client.get('/profile/')
        assert response.status_code == 302

    def test_profile_page_loads(self, prof_client):
        response = prof_client.get('/profile/')
        assert response.status_code == 200
        assert b'Profil' in response.content

    def test_update_name(self, prof_client, prof):
        response = prof_client.post('/profile/', {
            'first_name': 'Cheikh',
            'last_name': 'Diallo',
            'bio': '',
            'email': 'prof@esmt.sn',
        })
        assert response.status_code == 302
        prof.refresh_from_db()
        assert prof.first_name == 'Cheikh'

    def test_update_email(self, prof_client, prof):
        response = prof_client.post('/profile/', {
            'first_name': prof.first_name,
            'last_name': prof.last_name,
            'bio': '',
            'email': 'new_email@esmt.sn',
        })
        assert response.status_code == 302
        prof.refresh_from_db()
        assert prof.email == 'new_email@esmt.sn'

    def test_update_password(self, prof_client, prof):
        response = prof_client.post('/profile/', {
            'first_name': prof.first_name,
            'last_name': prof.last_name,
            'bio': '',
            'email': prof.email,
            'password': 'NewPass1234!',
            'password2': 'NewPass1234!',
        })
        assert response.status_code == 302
        prof.refresh_from_db()
        assert prof.check_password('NewPass1234!')

    def test_update_password_mismatch(self, prof_client, prof):
        response = prof_client.post('/profile/', {
            'first_name': prof.first_name,
            'last_name': prof.last_name,
            'bio': '',
            'email': prof.email,
            'password': 'abc12345',
            'password2': 'xyz12345',
        })
        assert response.status_code == 302  # redirects but error message added
        messages = list(get_messages(response.wsgi_request))
        assert any('correspond' in str(m) for m in messages)


# ─────────────────────────────────────────────────────────
# PROJECT TEMPLATE TESTS
# ─────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestTemplateProjects:
    def test_dashboard_requires_login(self, client):
        response = client.get('/dashboard/')
        assert response.status_code == 302

    def test_dashboard_shows_projects(self, prof_client, proj):
        response = prof_client.get('/dashboard/')
        assert response.status_code == 200
        assert b'Projet Test' in response.content

    def test_create_project_as_prof(self, prof_client):
        response = prof_client.post('/projects/create/', {
            'title': 'Mon Super Projet',
            'description': 'Collaboration ESMT',
        })
        assert response.status_code == 302
        assert Project.objects.filter(title='Mon Super Projet').exists()

    def test_student_can_create_project(self, student_client):
        response = student_client.post('/projects/create/', {
            'title': 'Projet Etu Template',
            'description': 'Test',
        })
        assert response.status_code == 302
        assert Project.objects.filter(title='Projet Etu Template').exists()

    def test_create_task_as_creator(self, prof_client, proj):
        response = prof_client.post(f'/projects/{proj.pk}/tasks/create/', {
            'title': 'Nouvelle Tache Template',
            'deadline': '2026-12-31T23:59',
            'status': 'a_faire',
        })
        assert response.status_code == 302
        assert Task.objects.filter(title='Nouvelle Tache Template', project=proj).exists()

    def test_edit_project(self, prof_client, proj):
        response = prof_client.post(f'/projects/{proj.pk}/edit/', {
            'title': 'Titre Modifi\u00e9',
            'description': 'Nouvelle description',
        })
        assert response.status_code == 302
        proj.refresh_from_db()
        assert proj.title == 'Titre Modifi\u00e9'

    def test_delete_project(self, prof_client, proj):
        pk = proj.pk
        response = prof_client.post(f'/projects/{pk}/delete/')
        assert response.status_code == 302
        assert not Project.objects.filter(pk=pk).exists()

    def test_non_creator_cannot_delete(self, student_client, proj):
        pk = proj.pk
        student_client.post(f'/projects/{pk}/delete/')
        assert Project.objects.filter(pk=pk).exists()

    def test_project_detail_page(self, prof_client, proj):
        response = prof_client.get(f'/projects/{proj.pk}/')
        assert response.status_code == 200
        assert b'Projet Test' in response.content

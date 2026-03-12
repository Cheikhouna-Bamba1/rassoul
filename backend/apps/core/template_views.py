"""
Django Template Views (Objective 1) — Native HTML Interface for ESMT Task Manager
"""
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import login, logout, authenticate, update_session_auth_hash
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.views.generic import ListView, DetailView, CreateView, UpdateView, DeleteView
from django.contrib.auth.mixins import LoginRequiredMixin, UserPassesTestMixin
from django.urls import reverse_lazy
from django import forms
from .models import User, Project, Task


# ──────────────────────────────────────────────────────────────────
# FORMS
# ──────────────────────────────────────────────────────────────────

class SignUpForm(forms.Form):
    first_name = forms.CharField(max_length=150)
    last_name = forms.CharField(max_length=150)
    username = forms.CharField(max_length=150)
    email = forms.EmailField()
    role = forms.ChoiceField(choices=[('etudiant', 'Étudiant'), ('professeur', 'Professeur')])
    password = forms.CharField(widget=forms.PasswordInput, min_length=8)
    password2 = forms.CharField(widget=forms.PasswordInput)

    def clean(self):
        cleaned_data = super().clean()
        if cleaned_data.get('password') != cleaned_data.get('password2'):
            raise forms.ValidationError("Les mots de passe ne correspondent pas.")
        
        email = cleaned_data.get('email')
        if email and User.objects.filter(email=email).exists():
            raise forms.ValidationError("Cet email est déjà utilisé.")
            
        username = cleaned_data.get('username')
        if username and User.objects.filter(username=username).exists():
            raise forms.ValidationError("Ce nom d'utilisateur est déjà pris.")
            
        return cleaned_data


class ProjectForm(forms.ModelForm):
    class Meta:
        model = Project
        fields = ['title', 'description', 'status']
        widgets = {
            'title': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Titre du projet'}),
            'description': forms.Textarea(attrs={'class': 'form-control', 'rows': 4}),
            'status': forms.Select(attrs={'class': 'form-select'}),
        }


class TaskForm(forms.ModelForm):
    class Meta:
        model = Task
        fields = ['title', 'description', 'deadline', 'assigned_to', 'status']
        widgets = {
            'title': forms.TextInput(attrs={'class': 'form-control'}),
            'description': forms.Textarea(attrs={'class': 'form-control', 'rows': 3}),
            'deadline': forms.DateTimeInput(attrs={'class': 'form-control', 'type': 'datetime-local'}),
            'assigned_to': forms.Select(attrs={'class': 'form-select'}),
            'status': forms.Select(attrs={'class': 'form-select'}),
        }

    def __init__(self, *args, **kwargs):
        project = kwargs.pop('project', None)
        super().__init__(*args, **kwargs)
        if project:
            # Only allow assigning to project members who are students
            self.fields['assigned_to'].queryset = project.members.filter(role='etudiant')


# ──────────────────────────────────────────────────────────────────
# AUTH VIEWS (TEMPLATE-BASED)
# ──────────────────────────────────────────────────────────────────

def home_view(request):
    return render(request, 'home.html')


def signup_view(request):
    form = SignUpForm()
    if request.method == 'POST':
        form = SignUpForm(request.POST)
        if form.is_valid():
            user = User.objects.create_user(
                username=form.cleaned_data['username'],
                email=form.cleaned_data['email'],
                first_name=form.cleaned_data['first_name'],
                last_name=form.cleaned_data['last_name'],
                password=form.cleaned_data['password'],
                role=form.cleaned_data['role'],
            )
            login(request, user, backend='django.contrib.auth.backends.ModelBackend')
            messages.success(request, f"Bienvenue {user.first_name} ! Compte créé avec succès.")
            return redirect('project_list')
    return render(request, 'registration/signup.html', {'form': form})


def login_view(request):
    if request.user.is_authenticated:
        return redirect('project_list')
    error = None
    if request.method == 'POST':
        email = request.POST.get('username', '')  # field name is 'username' in the form
        password = request.POST.get('password', '')
        user = authenticate(request, email=email, password=password)
        if user:
            login(request, user)
            messages.success(request, f"Bonjour {user.first_name} !")
            return redirect('project_list')
        error = True
    return render(request, 'registration/login.html', {'form': type('obj', (object,), {'errors': error})()})


def logout_view(request):
    if request.method == 'POST':
        logout(request)
        return redirect('login')
    return redirect('project_list')


@login_required
def profile_view(request):
    user = request.user
    if request.method == 'POST':
        user.first_name = request.POST.get('first_name', user.first_name)
        user.last_name = request.POST.get('last_name', user.last_name)
        user.bio = request.POST.get('bio', user.bio)
        new_email = request.POST.get('email', '').strip()
        if new_email and new_email != user.email:
            if User.objects.filter(email=new_email).exclude(pk=user.pk).exists():
                messages.error(request, "Cet email est déjà utilisé par un autre compte.")
            else:
                user.email = new_email
                user.username = new_email
        if request.FILES.get('avatar'):
            user.avatar = request.FILES['avatar']
        password = request.POST.get('password', '').strip()
        password2 = request.POST.get('password2', '').strip()
        if password:
            if password != password2:
                messages.error(request, "Les mots de passe ne correspondent pas.")
            elif len(password) < 8:
                messages.error(request, "Le mot de passe doit contenir au moins 8 caractères.")
            else:
                user.set_password(password)
                update_session_auth_hash(request, user)
                messages.success(request, "Mot de passe mis à jour.")
        user.save()
        messages.success(request, "Profil mis à jour avec succès !")
        return redirect('profile')
    return render(request, 'profile.html', {'form': None})


# ──────────────────────────────────────────────────────────────────
# PROJECT VIEWS (TEMPLATE-BASED)
# ──────────────────────────────────────────────────────────────────

@login_required
def project_list_view(request):
    user = request.user
    if user.role == 'professeur':
        projects = Project.objects.filter(creator=user) | Project.objects.filter(members=user)
    else:
        projects = Project.objects.filter(members=user) | Project.objects.filter(creator=user)
    projects = projects.distinct()

    completed_count = sum(1 for p in projects if getattr(p, 'completion_rate', 0) == 100)
    total_tasks = sum(getattr(p, 'task_count', 0) for p in projects)

    return render(request, 'project_list.html', {
        'projects': projects,
        'completed_count': completed_count,
        'total_tasks': total_tasks,
    })


@login_required
def project_detail_view(request, pk):
    project = get_object_or_404(Project, pk=pk)
    status_filter = request.GET.get('status', 'all')
    tasks = project.tasks.all()
    if status_filter != 'all':
        tasks = tasks.filter(status=status_filter)

    total = project.tasks.count()
    done = project.tasks.filter(status='termine').count()
    completion_rate = int((done / total) * 100) if total > 0 else 0

    return render(request, 'project_detail.html', {
        'project': project,
        'tasks': tasks,
        'status_filter': status_filter,
        'completion_rate': completion_rate,
        'task_count': total,
        'member_count': project.members.count(),
    })


@login_required
def project_create_view(request):
    form = ProjectForm()
    if request.method == 'POST':
        form = ProjectForm(request.POST)
        if form.is_valid():
            project = form.save(commit=False)
            project.creator = request.user
            project.save()
            messages.success(request, f"Projet « {project.title} » créé avec succès !")
            return redirect('project_detail', pk=project.pk)
    return render(request, 'project_form.html', {'form': form})


@login_required
def project_edit_view(request, pk):
    project = get_object_or_404(Project, pk=pk)
    if project.creator != request.user:
        messages.error(request, "Vous n'êtes pas le créateur de ce projet.")
        return redirect('project_list')
    form = ProjectForm(instance=project)
    if request.method == 'POST':
        form = ProjectForm(request.POST, instance=project)
        if form.is_valid():
            form.save()
            messages.success(request, "Projet mis à jour !")
            return redirect('project_detail', pk=project.pk)
    return render(request, 'project_form.html', {'form': form})


@login_required
def project_delete_view(request, pk):
    project = get_object_or_404(Project, pk=pk)
    if project.creator != request.user:
        messages.error(request, "Vous n'êtes pas le créateur de ce projet.")
        return redirect('project_list')
    if request.method == 'POST':
        title = project.title
        project.delete()
        messages.success(request, f"Projet « {title} » supprimé.")
    return redirect('project_list')


@login_required
def task_create_view(request, project_pk):
    project = get_object_or_404(Project, pk=project_pk)
    if project.creator != request.user:
        messages.error(request, "Seul le créateur du projet peut ajouter des tâches.")
        return redirect('project_detail', pk=project_pk)

    if request.method == 'POST':
        form = TaskForm(request.POST, project=project)
        if form.is_valid():
            task = form.save(commit=False)
            task.project = project
            task.save()
            messages.success(request, "Tâche ajoutée avec succès.")
            return redirect('project_detail', pk=project_pk)
    else:
        form = TaskForm(project=project)

    return render(request, 'task_form.html', {'form': form, 'project': project})


@login_required
def task_update_status_view(request, pk):
    task = get_object_or_404(Task, pk=pk)
    if request.method == 'POST':
        user = request.user
        is_creator = task.project.creator == user
        is_assigned = task.assigned_to == user
        if is_creator or is_assigned:
            new_status = request.POST.get('status')
            if new_status in ['a_faire', 'en_cours', 'termine']:
                if new_status == 'termine' and not task.completed_at:
                    from django.utils import timezone
                    task.completed_at = timezone.now()
                task.status = new_status
                task.save()
                messages.success(request, "Statut de la tâche mis à jour.")
        else:
            messages.error(request, "Vous n'avez pas la permission de modifier cette tâche.")
    return redirect('project_detail', pk=task.project.pk)


@login_required
def project_update_status_view(request, pk):
    project = get_object_or_404(Project, pk=pk)
    if request.method == 'POST':
        if project.creator == request.user:
            new_status = request.POST.get('status')
            if new_status in dict(Project.STATUS_CHOICES):
                project.status = new_status
                project.save()
                messages.success(request, "Statut du projet mis à jour.")
            else:
                messages.error(request, "Statut invalide.")
        else:
            messages.error(request, "Seul le créateur peut modifier le statut du projet.")
    return redirect('project_detail', pk=project.pk)

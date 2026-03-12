from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


class User(AbstractUser):
    """Extended user model with role (student/teacher) and avatar."""

    ROLE_CHOICES = [
        ('etudiant', 'Étudiant'),
        ('professeur', 'Professeur'),
    ]

    username = models.CharField(max_length=150, unique=True, null=True, blank=True)
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='etudiant')
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    bio = models.TextField(blank=True, default='')
    supervisor = models.ForeignKey(
        'self', on_delete=models.SET_NULL, 
        null=True, blank=True, 
        related_name='subordinates',
        verbose_name='Supérieur (Professeur)'
    )

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    class Meta:
        verbose_name = 'Utilisateur'
        verbose_name_plural = 'Utilisateurs'
        ordering = ['last_name', 'first_name']

    def __str__(self):
        return f"{self.get_full_name()} ({self.role})"

    def save(self, *args, **kwargs):
        if not self.username:
            self.username = self.email
        super().save(*args, **kwargs)

    @property
    def is_professor(self):
        return self.role == 'professeur'

    @property
    def is_student(self):
        return self.role == 'etudiant'


class Project(models.Model):
    """Collaborative project managed by a teacher or student."""

    STATUS_CHOICES = [
        ('en_attente', 'En attente'),
        ('en_cours', 'En cours'),
        ('termine', 'Terminé'),
        ('annule', 'Annulé'),
    ]

    title = models.CharField(max_length=200, verbose_name='Titre')
    description = models.TextField(blank=True, verbose_name='Description')
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES,
        default='en_attente', verbose_name='Statut'
    )
    creator = models.ForeignKey(
        User, on_delete=models.CASCADE,
        related_name='created_projects',
        verbose_name='Créateur'
    )
    members = models.ManyToManyField(
        User, related_name='member_projects',
        blank=True, verbose_name='Membres'
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Date de création')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Dernière modification')

    class Meta:
        verbose_name = 'Projet'
        verbose_name_plural = 'Projets'
        ordering = ['-created_at']

    def __str__(self):
        return self.title

    def get_completion_rate(self):
        """Returns percentage of tasks completed."""
        if self.status == 'termine':
            return 100
        tasks = self.tasks.all()
        if not tasks.exists():
            return 0
        done = tasks.filter(status='termine').count()
        return round((done / tasks.count()) * 100)


class Task(models.Model):
    """Task associated to a project, assigned to a user."""

    STATUS_CHOICES = [
        ('a_faire', 'À faire'),
        ('en_cours', 'En cours'),
        ('termine', 'Terminé'),
    ]

    title = models.CharField(max_length=200, verbose_name='Titre')
    description = models.TextField(blank=True, verbose_name='Description')
    deadline = models.DateTimeField(verbose_name='Date limite')
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES,
        default='a_faire', verbose_name='Statut'
    )
    project = models.ForeignKey(
        Project, on_delete=models.CASCADE,
        related_name='tasks', verbose_name='Projet'
    )
    assigned_to = models.ForeignKey(
        User, on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='assigned_tasks',
        verbose_name='Assigné à'
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Date de création')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Dernière modification')
    completed_at = models.DateTimeField(
        null=True, blank=True, verbose_name='Date de completion'
    )

    class Meta:
        verbose_name = 'Tâche'
        verbose_name_plural = 'Tâches'
        ordering = ['deadline']

    def __str__(self):
        return f"{self.title} [{self.get_status_display()}]"

    def save(self, *args, **kwargs):
        """Auto-set completed_at when status changes to 'termine'."""
        if self.status == 'termine' and self.completed_at is None:
            self.completed_at = timezone.now()
        elif self.status != 'termine':
            self.completed_at = None
        super().save(*args, **kwargs)

    @property
    def is_overdue(self):
        return self.status != 'termine' and timezone.now() > self.deadline

    @property
    def is_completed_on_time(self):
        if self.status == 'termine' and self.completed_at:
            return self.completed_at <= self.deadline
        return False


class Evaluation(models.Model):
    """Quarterly/Annual evaluation of a user's task completion rate and bonus."""

    PERIOD_CHOICES = [
        ('T1', 'Trimestre 1 (Jan-Mar)'),
        ('T2', 'Trimestre 2 (Avr-Jun)'),
        ('T3', 'Trimestre 3 (Jul-Sep)'),
        ('T4', 'Trimestre 4 (Oct-Déc)'),
        ('A', 'Annuel'),
    ]

    BONUS_CHOICES = [
        (0, 'Aucune prime'),
        (30000, 'Prime partielle (30 000 FCFA)'),
        (100000, 'Prime complète (100 000 FCFA)'),
    ]

    user = models.ForeignKey(
        User, on_delete=models.CASCADE,
        related_name='evaluations', verbose_name='Utilisateur'
    )
    period = models.CharField(max_length=2, choices=PERIOD_CHOICES, verbose_name='Période')
    year = models.IntegerField(verbose_name='Année')
    total_tasks = models.IntegerField(default=0, verbose_name='Total tâches')
    completed_on_time = models.IntegerField(default=0, verbose_name='Complétées dans les délais')
    completion_rate = models.FloatField(default=0.0, verbose_name='Taux de complétion (%)')
    bonus = models.IntegerField(choices=BONUS_CHOICES, default=0, verbose_name='Prime (FCFA)')
    calculated_at = models.DateTimeField(auto_now=True, verbose_name='Calculée le')

    class Meta:
        verbose_name = 'Évaluation'
        verbose_name_plural = 'Évaluations'
        unique_together = ['user', 'period', 'year']
        ordering = ['-year', 'period']

    def __str__(self):
        return f"{self.user} - {self.get_period_display()} {self.year} ({self.completion_rate}%)"

    def calculate_bonus(self):
        """Apply bonus rules: 100k if 100%, 30k if >= 90%, 0 otherwise."""
        if self.completion_rate == 100:
            self.bonus = 100000
        elif self.completion_rate >= 90:
            self.bonus = 30000
        else:
            self.bonus = 0
        return self.bonus

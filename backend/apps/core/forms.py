from django import forms
from .models import User

class CustomUserCreationForm(forms.ModelForm):
    """Formulaire pour créer un utilisateur dans l'admin."""
    password = forms.CharField(label='Mot de passe', widget=forms.PasswordInput)

    class Meta:
        model = User
        fields = ('email', 'first_name', 'last_name', 'role', 'supervisor')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if 'supervisor' in self.fields:
            self.fields['supervisor'].queryset = User.objects.filter(role='professeur')

    def save(self, commit=True):
        user = super().save(commit=False)
        user.set_password(self.cleaned_data["password"])
        if commit:
            user.save()
        return user

class CustomUserChangeForm(forms.ModelForm):
    """Formulaire pour modifier un utilisateur dans l'admin."""
    class Meta:
        model = User
        fields = ('email', 'first_name', 'last_name', 'role', 'avatar', 'bio', 'supervisor', 'is_active', 'is_staff')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['supervisor'].queryset = User.objects.filter(role='professeur')

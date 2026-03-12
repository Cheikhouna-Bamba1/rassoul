from django.apps import AppConfig


class CoreConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.core'
    verbose_name = 'Gestion des Tâches ESMT'

    def ready(self):
        # Patch for Python 3.13+ compatibility with Django < 5.1
        # Fixes: AttributeError: 'super' object has no attribute 'dicts'
        import sys
        if sys.version_info >= (3, 13):
            from django.template import context
            from copy import copy

            def patched_copy(self):
                cls = self.__class__
                obj = cls.__new__(cls)
                for k, v in self.__dict__.items():
                    setattr(obj, k, copy(v))
                return obj

            context.BaseContext.__copy__ = patched_copy

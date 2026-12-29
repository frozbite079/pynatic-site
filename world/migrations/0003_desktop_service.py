from django.db import migrations

DESKTOP = {
    'slug': 'desktop',
    'title': 'Desktop Application',
    'tagline': 'A cosy workstation where powerful tools come to life.',
    'description': (
        'Fast, dependable desktop software for Windows, macOS and Linux: internal tools, '
        'data-heavy dashboards and creative apps with offline support, native integrations and auto-updates.'
    ),
    'technologies': 'Electron, Tauri, Qt, .NET MAUI, Python, Rust',
    'accent': '#8f7bff',
    'order': 3,
}


def add(apps, schema_editor):
    Service = apps.get_model('world', 'Service')
    Service.objects.update_or_create(slug=DESKTOP['slug'], defaults=DESKTOP)
    Service.objects.filter(slug='mobile').update(order=4)


def remove(apps, schema_editor):
    Service = apps.get_model('world', 'Service')
    Service.objects.filter(slug=DESKTOP['slug']).delete()
    Service.objects.filter(slug='mobile').update(order=3)


class Migration(migrations.Migration):

    dependencies = [('world', '0002_seed_services')]

    operations = [migrations.RunPython(add, remove)]

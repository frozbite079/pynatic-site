from django.db import migrations


def remove_starter_content(apps, schema_editor):
    # Posts and case studies are published from the dashboard; gallery images are deleted with their parent.
    apps.get_model('world', 'BlogPost').objects.all().delete()
    apps.get_model('world', 'CaseStudy').objects.all().delete()


class Migration(migrations.Migration):
    dependencies = [
        ('world', '0005_seed_blog_and_cases'),
    ]

    operations = [
        migrations.RunPython(remove_starter_content, migrations.RunPython.noop),
    ]

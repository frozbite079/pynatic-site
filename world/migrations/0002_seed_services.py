from django.db import migrations

SERVICES = [
    {
        'slug': 'web',
        'title': 'Web Development',
        'tagline': 'Cosy cottages for your ideas on the open web.',
        'description': (
            'Fast, accessible and beautifully crafted websites and web apps. '
            'From landing pages to full-stack platforms, built to grow with you.'
        ),
        'technologies': 'Django, React, TypeScript, Three.js, PostgreSQL',
        'accent': '#ffb347',
        'order': 1,
    },
    {
        'slug': 'ai',
        'title': 'AI Development',
        'tagline': 'A glowing crystal of machine intelligence.',
        'description': (
            'Practical AI that does real work: LLM assistants, retrieval systems, '
            'computer vision and data pipelines, integrated cleanly into your product.'
        ),
        'technologies': 'Python, PyTorch, LangChain, OpenAI APIs, Vector databases',
        'accent': '#6fe3ff',
        'order': 2,
    },
    {
        'slug': 'mobile',
        'title': 'Mobile App Development',
        'tagline': 'Windmills that spin in everyone\'s pocket.',
        'description': (
            'Smooth native-feeling apps for iOS and Android with a single codebase, '
            'offline support, push notifications and store-ready releases.'
        ),
        'technologies': 'Flutter, React Native, Swift, Kotlin, Firebase',
        'accent': '#ff8fb8',
        'order': 3,
    },
]


def seed(apps, schema_editor):
    Service = apps.get_model('world', 'Service')
    for data in SERVICES:
        Service.objects.update_or_create(slug=data['slug'], defaults=data)


def unseed(apps, schema_editor):
    apps.get_model('world', 'Service').objects.filter(slug__in=[s['slug'] for s in SERVICES]).delete()


class Migration(migrations.Migration):

    dependencies = [('world', '0001_initial')]

    operations = [migrations.RunPython(seed, unseed)]

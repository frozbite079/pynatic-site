import datetime

from django.db import migrations

# The starter posts and case studies that used to live in world/content.py.
POSTS = [{'slug': 'ship-small-ship-often',
  'tag': 'Product',
  'published_on': '2026-11-18',
  'title': 'Ship small, ship often',
  'excerpt': 'Why weekly working releases beat big launches, and how to make them routine.',
  'body': 'Big launches feel productive because everyone is busy. They are risky for the same reason: '
          'nothing real reaches a user until the end.\n'
          '\n'
          'We aim for a working release every week. Each one is small enough to review in minutes and safe '
          'enough to roll back in seconds.\n'
          '\n'
          'The habit changes conversations. Instead of debating what users might want, you watch what they '
          "do with last week's change and decide from that.\n"
          '\n'
          'Start with one rule: nothing stays unreleased for more than five working days. Feature flags, '
          'small pull requests and automated checks make that rule realistic.'},
 {'slug': 'ai-features-that-earn-trust',
  'tag': 'AI',
  'published_on': '2026-10-30',
  'title': 'AI features that earn trust',
  'excerpt': 'Citations, evaluations and graceful failure: the boring parts that make AI useful.',
  'body': 'A demo that works nine times out of ten is impressive. A product that fails the tenth time '
          'without warning is a liability.\n'
          '\n'
          'Trust comes from showing sources. When an answer cites the document and page it came from, users '
          'can check it in seconds.\n'
          '\n'
          'Write evaluations before you tune prompts. A set of real questions with known good answers tells '
          'you whether a change helped or quietly broke something.\n'
          '\n'
          'Plan for failure. When the model is unsure, say so, and hand the task back to a person instead of '
          'guessing.'},
 {'slug': 'fast-sites-win',
  'tag': 'Web',
  'published_on': '2026-09-12',
  'title': 'Fast sites win, especially on slow phones',
  'excerpt': 'A practical performance checklist for modern web apps.',
  'body': 'Most visitors do not use the laptop your site was built on. Test on a mid-range phone with a '
          'throttled connection and the truth appears quickly.\n'
          '\n'
          'Ship less JavaScript. Render the important content on the server, load the rest when it is '
          'needed, and measure bundle size in code review.\n'
          '\n'
          'Optimise images first. Correct sizes and modern formats usually remove more weight than any code '
          'change.\n'
          '\n'
          'Set a performance budget and let the build fail when you exceed it. What is measured stays fast.'},
 {'slug': 'one-codebase-two-stores',
  'tag': 'Mobile',
  'published_on': '2026-08-05',
  'title': 'One codebase, two app stores',
  'excerpt': 'When cross-platform makes sense, and what still needs native care.',
  'body': 'A single codebase for iOS and Android saves time when most of your app is screens, lists and '
          'forms. It saves less when you lean heavily on platform features.\n'
          '\n'
          'Keep the native parts thin: camera, location, biometrics and notifications behave differently on '
          'each platform and deserve real device testing.\n'
          '\n'
          'Design for offline from the start. Phones lose signal, and an app that stays useful without it '
          'feels dependable.\n'
          '\n'
          'Plan for store review. Allow time for it, keep release notes honest and ship updates in small '
          'steps.'}]

CASES = [{'slug': 'harvest-ledger',
  'kind': 'web',
  'accent': '#2f9e6b',
  'year': '2025',
  'title': 'Harvest Ledger',
  'client': 'Farm co-op marketplace',
  'summary': 'A marketplace web app that lets small growers list produce and get paid in days, not weeks.',
  'challenge': 'Growers sold through spreadsheets and phone calls. Orders were lost, prices drifted and '
               'payouts took weeks.',
  'solution': 'We built a Django and React marketplace with live inventory, order tracking and automated '
              'payouts, plus a fast storefront that works on slow rural connections.',
  'results': '9 days | to first paid order\n-60% | admin time per order\n98 | Lighthouse performance',
  'stack': 'Django, React, PostgreSQL, Stripe',
  'order': 1},
 {'slug': 'clause-pilot',
  'kind': 'ai',
  'accent': '#6a5acd',
  'year': '2025',
  'title': 'ClausePilot',
  'client': 'Legal operations team',
  'summary': 'An AI assistant that reads contracts, flags risky clauses and cites the page it found them on.',
  'challenge': 'Reviewers spent hours hunting through long contracts, and earlier chatbot demos made up '
               'answers.',
  'solution': "We built retrieval over the firm's own documents, answers that always cite their source, and "
              'an evaluation suite that blocks releases when quality drops.',
  'results': '4x | faster first review\n100% | answers with citations\n-45% | model cost per query',
  'stack': 'Python, FastAPI, pgvector, LLM APIs',
  'order': 2},
 {'slug': 'trailmate',
  'kind': 'mobile',
  'accent': '#e8743b',
  'year': '2024',
  'title': 'TrailMate',
  'client': 'Outdoor community startup',
  'summary': 'An offline-first hiking app with maps, group tracking and safety check-ins on iOS and Android.',
  'challenge': 'Hikers lose signal exactly when they need the app, and the old app lost their data when it '
               'did.',
  'solution': 'A Flutter app with offline maps, background sync that survives bad networks, and a check-in '
              'system that alerts a trusted contact.',
  'results': '4.8 | store rating\n2 apps | one codebase\n0 | data loss on reconnect',
  'stack': 'Flutter, Dart, SQLite, Firebase',
  'order': 3}]


def seed(apps, schema_editor):
    BlogPost = apps.get_model('world', 'BlogPost')
    CaseStudy = apps.get_model('world', 'CaseStudy')
    for data in POSTS:
        data = {**data, 'published_on': datetime.date.fromisoformat(data['published_on'])}
        BlogPost.objects.update_or_create(slug=data['slug'], defaults=data)
    for data in CASES:
        CaseStudy.objects.update_or_create(slug=data['slug'], defaults=data)


def unseed(apps, schema_editor):
    apps.get_model('world', 'BlogPost').objects.filter(slug__in=[p['slug'] for p in POSTS]).delete()
    apps.get_model('world', 'CaseStudy').objects.filter(slug__in=[c['slug'] for c in CASES]).delete()


class Migration(migrations.Migration):

    dependencies = [('world', '0004_blog_and_case_studies')]

    operations = [migrations.RunPython(seed, unseed)]

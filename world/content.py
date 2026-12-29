"""Copy for the classic (non-3D) site that is not stored in the database."""

BRAND = 'Pynatic'

EXTRAS = {
    'web': {
        'icon': 'web',
        'tagline': 'Fast, accessible websites and web apps.',
        'highlights': [
            'Marketing sites and landing pages that load fast',
            'Full-stack web apps and dashboards',
            'REST and GraphQL APIs, authentication and payments',
            'Accessible, responsive interfaces that work on every screen',
        ],
        'outcome': 'A production-ready product you can launch, measure and keep improving.',
    },
    'ai': {
        'icon': 'ai',
        'tagline': 'Practical AI that works in your product.',
        'highlights': [
            'LLM assistants and chatbots grounded in your own data',
            'Retrieval-augmented search over documents and databases',
            'Computer vision and document-processing pipelines',
            'Evaluation, monitoring and cost control for AI features',
        ],
        'outcome': 'AI that solves a real task in your product, not a demo that stays in a notebook.',
    },
    'desktop': {
        'icon': 'desktop',
        'tagline': 'Fast, reliable desktop apps for Windows, macOS and Linux.',
        'highlights': [
            'Cross-platform desktop apps for Windows, macOS and Linux',
            'Offline-first tools with local storage and background sync',
            'File system, printer, USB and system-tray integrations',
            'Installers, code signing and automatic updates',
        ],
        'outcome': 'A dependable desktop tool your team installs once and uses every day.',
    },
    'mobile': {
        'icon': 'mobile',
        'tagline': 'Native-feeling apps for iOS and Android.',
        'highlights': [
            'iOS and Android apps from a single codebase',
            'Offline-first sync and push notifications',
            'Native integrations: camera, location, biometrics',
            'App Store and Google Play submission and updates',
        ],
        'outcome': 'A smooth, native-feeling app in your users\' pockets.',
    },
}

DEFAULT_EXTRA = {
    'icon': 'web',
    'highlights': [],
    'outcome': '',
}

PROCESS = [
    ('Discover', 'Problem framing, user conversations and a clear product thesis before any code.'),
    ('Architect', 'Data model, system design and a shared design foundation for web and mobile.'),
    ('Build', 'Web, AI, desktop and mobile work shipped in short, reviewable increments you can try every week.'),
    ('Launch', 'Staged release, store review, analytics and monitoring from day one.'),
    ('Operate', 'We keep it running and improving, and carry what users teach us into the next release.'),
]

ENGAGEMENTS = [
    {
        'name': 'Product Sprint',
        'blurb': 'A few focused weeks to turn an idea into a tested prototype and a plan to build it.',
        'points': ['Discovery and the riskiest questions answered first', 'A clickable prototype tested with real users',
                   'Architecture and a staged build plan you can take anywhere'],
        'interest': 'Something else',
    },
    {
        'name': 'Co-build',
        'blurb': 'We build the product with you as one team, from first sketch to launch.',
        'points': ['One squad, one codebase, no hand-offs', 'Web, AI, desktop and mobile under one roof',
                   'Milestones tied to goals we share'],
        'interest': 'Web Development',
    },
    {
        'name': 'Run & Grow',
        'blurb': 'After launch we keep the product healthy and improving.',
        'points': ['Steady releases on a roadmap we plan together', 'Monitoring, performance and app store upkeep',
                   'Experiments that lift activation and retention'],
        'interest': 'Something else',
    },
]

FAQ = [
    ('How long does a typical project take?',
     'Small sites ship in a few weeks. Apps and AI features usually take 6 to 12 weeks, depending on scope.'),
    ('Can you work with our existing codebase?',
     'Yes. We regularly extend and modernise existing web, mobile and data projects.'),
    ('Do you build AI features into existing products?',
     'Yes. We add assistants, search and automation to products you already have, and measure that they work.'),
    ('How do we get started?',
     'Send a short message from the contact page. We reply within a day with next steps.'),
]

QUOTE = ('We only ship products we would be proud to use ourselves.', 'The Pynatic team')

STATS = [('3', 'Disciplines under one roof'), ('1', 'Team from idea to launch'), ('24h', 'Typical reply time')]

# Sample projects: illustrative placeholders, replace with real client work.
CASES = [
    {
        'slug': 'harvest-ledger', 'kind': 'web', 'icon': 'web', 'accent': '#2f9e6b', 'year': '2025',
        'title': 'Harvest Ledger', 'client': 'Farm co-op marketplace',
        'summary': 'A marketplace web app that lets small growers list produce and get paid in days, not weeks.',
        'challenge': 'Growers sold through spreadsheets and phone calls. Orders were lost, prices drifted and payouts took weeks.',
        'solution': 'We built a Django and React marketplace with live inventory, order tracking and automated payouts, '
                    'plus a fast storefront that works on slow rural connections.',
        'results': [('9 days', 'to first paid order'), ('-60%', 'admin time per order'), ('98', 'Lighthouse performance')],
        'stack': ['Django', 'React', 'PostgreSQL', 'Stripe'],
    },
    {
        'slug': 'clause-pilot', 'kind': 'ai', 'icon': 'ai', 'accent': '#6a5acd', 'year': '2025',
        'title': 'ClausePilot', 'client': 'Legal operations team',
        'summary': 'An AI assistant that reads contracts, flags risky clauses and cites the page it found them on.',
        'challenge': 'Reviewers spent hours hunting through long contracts, and earlier chatbot demos made up answers.',
        'solution': 'We built retrieval over the firm\'s own documents, answers that always cite their source, and an evaluation '
                    'suite that blocks releases when quality drops.',
        'results': [('4x', 'faster first review'), ('100%', 'answers with citations'), ('-45%', 'model cost per query')],
        'stack': ['Python', 'FastAPI', 'pgvector', 'LLM APIs'],
    },
    {
        'slug': 'trailmate', 'kind': 'mobile', 'icon': 'mobile', 'accent': '#e8743b', 'year': '2024',
        'title': 'TrailMate', 'client': 'Outdoor community startup',
        'summary': 'An offline-first hiking app with maps, group tracking and safety check-ins on iOS and Android.',
        'challenge': 'Hikers lose signal exactly when they need the app, and the old app lost their data when it did.',
        'solution': 'A Flutter app with offline maps, background sync that survives bad networks, and a check-in system '
                    'that alerts a trusted contact.',
        'results': [('4.8', 'store rating'), ('2 apps', 'one codebase'), ('0', 'data loss on reconnect')],
        'stack': ['Flutter', 'Dart', 'SQLite', 'Firebase'],
    },
]

# Sample articles: short starter posts you can edit or replace.
POSTS = [
    {
        'slug': 'ship-small-ship-often', 'tag': 'Product', 'date': '2026-11-18', 'read': 4,
        'title': 'Ship small, ship often',
        'excerpt': 'Why weekly working releases beat big launches, and how to make them routine.',
        'body': [
            'Big launches feel productive because everyone is busy. They are risky for the same reason: nothing real reaches a user until the end.',
            'We aim for a working release every week. Each one is small enough to review in minutes and safe enough to roll back in seconds.',
            'The habit changes conversations. Instead of debating what users might want, you watch what they do with last week\'s change and decide from that.',
            'Start with one rule: nothing stays unreleased for more than five working days. Feature flags, small pull requests and automated checks make that rule realistic.',
        ],
    },
    {
        'slug': 'ai-features-that-earn-trust', 'tag': 'AI', 'date': '2026-10-30', 'read': 5,
        'title': 'AI features that earn trust',
        'excerpt': 'Citations, evaluations and graceful failure: the boring parts that make AI useful.',
        'body': [
            'A demo that works nine times out of ten is impressive. A product that fails the tenth time without warning is a liability.',
            'Trust comes from showing sources. When an answer cites the document and page it came from, users can check it in seconds.',
            'Write evaluations before you tune prompts. A set of real questions with known good answers tells you whether a change helped or quietly broke something.',
            'Plan for failure. When the model is unsure, say so, and hand the task back to a person instead of guessing.',
        ],
    },
    {
        'slug': 'fast-sites-win', 'tag': 'Web', 'date': '2026-09-12', 'read': 4,
        'title': 'Fast sites win, especially on slow phones',
        'excerpt': 'A practical performance checklist for modern web apps.',
        'body': [
            'Most visitors do not use the laptop your site was built on. Test on a mid-range phone with a throttled connection and the truth appears quickly.',
            'Ship less JavaScript. Render the important content on the server, load the rest when it is needed, and measure bundle size in code review.',
            'Optimise images first. Correct sizes and modern formats usually remove more weight than any code change.',
            'Set a performance budget and let the build fail when you exceed it. What is measured stays fast.',
        ],
    },
    {
        'slug': 'one-codebase-two-stores', 'tag': 'Mobile', 'date': '2026-08-05', 'read': 5,
        'title': 'One codebase, two app stores',
        'excerpt': 'When cross-platform makes sense, and what still needs native care.',
        'body': [
            'A single codebase for iOS and Android saves time when most of your app is screens, lists and forms. It saves less when you lean heavily on platform features.',
            'Keep the native parts thin: camera, location, biometrics and notifications behave differently on each platform and deserve real device testing.',
            'Design for offline from the start. Phones lose signal, and an app that stays useful without it feels dependable.',
            'Plan for store review. Allow time for it, keep release notes honest and ship updates in small steps.',
        ],
    },
]


FOUNDER = {
    'name': 'Om Badhe',
    'role': 'Developer of Pynatic',
    'initials': 'OB',
    'linkedin': 'https://www.linkedin.com/in/om-badhe-25123b2b7/',
    'interest': 'AI / ML development',
    'education': ['M.Tech', 'B.Tech', 'Diploma in Computer Science'],
    'bio': (
        'Om Badhe is the developer behind Pynatic. He studied computer science through a Diploma, a B.Tech and an M.Tech, '
        'and he is especially enthusiastic about AI and machine-learning development.'
    ),
    # What the character in the 3D meadow says, one line per click.
    'dialogue': [
        'Hey! Do you know Om Badhe? He is the developer who built this whole meadow. Yes, even me!',
        'Om has studied computer science all the way: a Diploma, a B.Tech and an M.Tech. That is a lot of learning!',
        'These days he is really enthusiastic about AI and machine-learning development, and it shows in everything he builds here.',
        'Want to connect with him? Say hi on LinkedIn!',
    ],
}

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
     'Small sites ship in a few days. Apps and AI features usually take 6 to 12 weeks, depending on scope.'),
    ('Can you work with our existing codebase?',
     'Yes. We regularly extend and modernise existing web, mobile and data projects.'),
    ('Do you build AI features into existing products?',
     'Yes. We add assistants, search and automation to products you already have, and measure that they work.'),
    ('How do we get started?',
     'Send a short message from the contact page. We reply within a day with next steps.'),
]

QUOTE = ('We only ship products we would be proud to use ourselves.', 'The Pynatic team')

STATS = [('3', 'Disciplines under one roof'), ('1', 'Team from idea to launch'), ('24h', 'Typical reply time')]

FOUNDER = {
    'name': 'Om Badhe',
    'role': 'Founder & Developer of Pynatic',
    'initials': 'OB',
    'linkedin': 'https://www.linkedin.com/in/om-badhe-25123b2b7/',
    'huggingface': 'https://huggingface.co/frozbite',
    'interest': 'AI / ML development',
    'education': ['M.Tech', 'B.Tech', 'Diploma in Computer Science'],
    # Diploma, then B.Tech, then M.Tech: shown as a path on the About page.
    'path': [
        ('Diploma', 'Computer Science', 'Where the journey into software began.'),
        ('B.Tech', 'Computer Science', 'Building on the foundations with a full engineering degree.'),
        ('M.Tech', 'Computer Science', 'Postgraduate study, taking the craft further.'),
    ],
    'focus': [
        ('AI / ML development', 'Genuinely enthusiastic about building intelligent products, from idea to working feature.'),
        ('Founder of Pynatic', 'Started Pynatic and personally designed and built this website, including the 3D meadow you can explore.'),
    ],
    'bio': (
        'Om Badhe is the founder and developer of Pynatic. He studied computer science through a Diploma, a B.Tech and an M.Tech, '
        'and he is especially enthusiastic about AI and machine-learning development.'
    ),
    # What the character in the 3D meadow says, one line per click.
    'dialogue': [
        'Hey! Do you know Om Badhe? He is the founder of Pynatic and the developer who built this whole meadow. Yes, even me!',
        'Om has studied computer science all the way: a Diploma, a B.Tech and an M.Tech. That is a lot of learning!',
        'These days he is really enthusiastic about AI and machine-learning development, and it shows in everything he builds here.',
        'Want to connect with him? Say hi on LinkedIn, or see his AI models and projects on Hugging Face!',
    ],
}

# Pynatic

A Django + Three.js website for web, AI, desktop and mobile development.

- **Classic site** at `/`: Home, Services, About, Case Study, Blogs, Contact.
- **3D meadow** at `/world/`: a walkable Three.js world with the same content.
- **Dashboard** at `/dashboard/` (staff only): publish blog posts and case studies, and read the AI chats.
- **Pyantic AI**: a chat assistant on every page, powered by Sarvam AI. Conversations are saved in the database.
- **Contact form**: messages are saved and emailed to the studio.

## Run

```bash
python -m venv ../venv && source ../venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then fill in your keys
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Open http://127.0.0.1:8000/. Run the tests with `python manage.py test`.

## Settings (`.env`)

| Variable | Purpose |
| --- | --- |
| `SARVAM_API_KEY` | Turns on the AI chat (hidden without it) |
| `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` | Gmail address and App Password for contact emails (sent with yagmail) |
| `SITE_URL` | Your real domain, e.g. `https://pynatic.com` |

For a server, also set `DJANGO_ALLOWED_HOSTS` (your IP / domain) and `DJANGO_CSRF_TRUSTED_ORIGINS`, and run
`python manage.py runserver 0.0.0.0:8000` so it listens on all interfaces (the default only listens on localhost).

`.env` is git-ignored. Never commit keys.

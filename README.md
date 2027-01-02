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

## Deploy (systemd)

```bash
pip install -r requirements.txt
python manage.py migrate && python manage.py collectstatic --noinput
sudo cp deploy/pynatic.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now pynatic
```

Set `DJANGO_SECRET_KEY` in `.env` too. Logs: `journalctl -u pynatic -f`. After a code change: `sudo systemctl restart pynatic`.

### nginx + HTTPS (pynatic.com)

Point the domain's DNS `A` records (`pynatic.com` and `www`) at the server's public IP, and open ports 80 and 443 in the AWS security group.

```bash
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx
sudo cp deploy/nginx-pynatic.conf /etc/nginx/sites-available/pynatic
sudo ln -s /etc/nginx/sites-available/pynatic /etc/nginx/sites-enabled/pynatic
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d pynatic.com -d www.pynatic.com
```

Then add to the server's `.env` and restart (`sudo systemctl restart pynatic`):

```
DJANGO_ALLOWED_HOSTS=pynatic.com,www.pynatic.com,35.154.184.73
DJANGO_CSRF_TRUSTED_ORIGINS=https://pynatic.com,https://www.pynatic.com
DJANGO_BEHIND_PROXY=1
SITE_URL=https://pynatic.com
```

Once nginx works, change `--bind 0.0.0.0:8000` to `--bind 127.0.0.1:8000` in `deploy/pynatic.service` so only nginx can reach the app.

`.env` is git-ignored. Never commit keys.

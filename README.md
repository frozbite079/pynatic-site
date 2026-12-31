# Pynatic — 3D meadow website + classic site

Django + Three.js. A scroll-driven, hand-painted (toon-shaded, procedural textures) meadow with landmarks for
Web, AI, Desktop and Mobile development, plus a campfire contact form.

## Run

```bash
source ../venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Open http://127.0.0.1:8000/ for the regular site (it always opens first). The 3D meadow is at
http://127.0.0.1:8000/world/ (the "3D world" link in the header): scroll, move the mouse for parallax, click landmarks to jump to them.

- **Play as Sprout:** click "Explore as Sprout" (or "Take control") to walk around the meadow. WASD/arrows move,
  Shift runs, Space jumps, drag to look, wheel zooms, H waves, F visits a landmark (press F again to close it) (Esc goes back to the tour).
  On phones a joystick and jump/run buttons appear.
- **Music:** a relaxing, generated-live ambient soundtrack (WebAudio, no audio files) starts on your first click/key press;
  the 🎵 Music button in the header mutes or resumes it and remembers your choice.
- **Om Badhe (the developer):** a character near the start of the 3D meadow (with a floating neural-net hologram) tells visitors about
  Om when you press F / tap next to him. The same profile appears in "Meet the developer" on the classic Home and About pages.
  Edit `FOUNDER` in `world/content.py` to change the text, links or dialogue.
- **Blog pavilion:** the 3D tour has a Blog stop (an open-air reading pavilion with a lectern and floating pages) that lists the latest
  posts from the database (managed in the dashboard) and links to the full blog.
- **Meadow quest:** while exploring, a checklist appears. Visit the Web cottage, AI shrine, Desktop studio, Mobile windmill, Blog pavilion and campfire (F)
  and collect all 12 glowing leaves. Finishing it gives Sprout a new "Meadow Hero" outfit (no discounts or codes involved).
  Progress is kept in the browser's localStorage and can be restarted from the quest panel.
- **Regular website:** `/` (landing page; `/classic/` redirects to it) is a modern multi-page site (Home, Services, About, Case Study, Blogs, Contact)
  with a layered parallax hero (scroll and pointer driven; disabled for `prefers-reduced-motion`).
  It works without WebGL or JavaScript. The About page has an "About me" section (Om Badhe's profile, education path and LinkedIn link,
  from `FOUNDER` in `world/content.py`). Visitors whose browser can't run WebGL are redirected there automatically.
- **Dashboard:** `python manage.py createsuperuser`, then sign in at `/dashboard/`.
  It replaces Django's admin and is only for publishing **blog posts** and **case studies**,
  each with a cover image and extra gallery images.
  - *Blog posts* and *Case studies*: write them, upload a cover image and extra images (screenshots, with captions), save as draft
    or publish. In the body, start a line with `## ` for a heading. Case-study results are one `value | label` per line.
    Drafts stay hidden from visitors but staff who are logged in can preview them on the site. Images must be real pictures up to 5 MB.
  - Services and contact-form messages are not part of the dashboard.
  - Uploaded files go to `media/` (git-ignored). Django serves them only when `DEBUG` is on; in production serve `MEDIA_ROOT` at `/media/`
    from your web server or object storage. Uploads need Pillow (in `requirements.txt`).
- **Pyantic AI chat assistant:** a floating chat on every public page (classic site and the 3D world) that answers questions about the services, case studies,
  blog posts and the developer, using live data from the database. When someone asks about a page it opens it (including the 3D world).
  It calls Sarvam AI (`sarvam-105b`) from the server, so put your key in a git-ignored `.env` file (`SARVAM_API_KEY=...`, see `.env.example`).
  Each visitor's conversation is kept in their own browser (localStorage, clearable from the chat header) and also saved anonymously in the database
  (`chatbot.ChatConversation` / `ChatMessage`: messages, the page they started on, no IP address). Staff read or delete them under **AI chats** in `/dashboard/`. The name is `CHATBOT_NAME` in `config/settings.py`.
  Without a key the chat button is hidden.
- **Contact form:** visitors enter their name, their own email, an optional mobile number, what they're interested in and a message (classic site and the 3D mailbox). Every message
  is stored in the database and delivered to `pynatic079@gmail.com` (`CONTACT_EMAIL`) with the visitor's address as the reply address. Delivery needs no
  password by default: it uses the free [FormSubmit](https://formsubmit.co) relay, and the **first** message after you deploy makes FormSubmit email
  pynatic079@gmail.com an activation link; click it once and every later message arrives. Set `SITE_URL` to your real domain (e.g. `https://pynatic.com`).
  To send through Gmail instead, set `EMAIL_HOST_USER` and `EMAIL_HOST_PASSWORD` (a Gmail App Password) and it is sent with the [yagmail](https://github.com/kootenpv/yagmail) library over Gmail SMTP (it takes priority over the relay; it needs a network that allows outgoing mail). A delivery failure never shows the
  visitor an error and never loses the message; it is logged.
- **Icon:** `world/static/world/img/` (`favicon.svg`, `favicon.ico`, Apple touch and PWA icons) plus `site.webmanifest`.
- URL options: `?q=low` for weaker GPUs, `?q=high` for more grass, `?fps` for an fps / draw-call overlay, `?perf=0` to turn off the
  adaptive quality governor (it lowers resolution, then depth of field, bloom and shadows if the frame rate stays under 40 fps; the
  level it settled on is remembered in localStorage `pynatic-perf`). Grass and flowers are split into tiles that are frustum-culled.
- three.js is vendored in `world/static/world/vendor/three/`, so no CDN is needed.

## Layout

- `world/` — Django app (models, views, templates, tests).
- `world/static/world/js/` — `layout.js` (camera stops, landmark positions), `terrain.js`, `sky.js`,
  `landmarks.js`, `textures.js`, `post.js`, `main.js`, `app.js`.

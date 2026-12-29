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
  posts from `world/content.py` and links to the full blog.
- **Meadow quest:** while exploring, a checklist appears. Visit the Web cottage, AI shrine, Desktop studio, Mobile windmill, Blog pavilion and campfire (F)
  and collect all 12 glowing leaves. Finishing it gives Sprout a new "Meadow Hero" outfit (no discounts or codes involved).
  Progress is kept in the browser's localStorage and can be restarted from the quest panel.
- **Regular website:** `/` (landing page; `/classic/` redirects to it) is a modern multi-page site (Home, Services, About, Case Study, Blogs, Contact)
  with a layered parallax hero (scroll and pointer driven; disabled for `prefers-reduced-motion`).
  It works without WebGL or JavaScript. Case studies and blog posts are sample content in `world/content.py`
  (`CASES`, `POSTS`), so replace them with your own. Visitors whose browser can't run WebGL are redirected there automatically.
- Admin: `python manage.py createsuperuser`, then `/admin/` to edit the services (title, tagline, technologies)
  and read contact messages.
- URL options: `?q=low` for weaker GPUs, `?q=high` for more grass.
- three.js is vendored in `world/static/world/vendor/three/`, so no CDN is needed.

## Layout

- `world/` — Django app (models, views, templates, tests).
- `world/static/world/js/` — `layout.js` (camera stops, landmark positions), `terrain.js`, `sky.js`,
  `landmarks.js`, `textures.js`, `post.js`, `main.js`, `app.js`.

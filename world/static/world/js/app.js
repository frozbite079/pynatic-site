import { startWorld } from './main.js';
import { createMusic } from './music.js';

const stops = [...document.querySelectorAll('section.stop')];
const navLinks = [...document.querySelectorAll('.nav nav a')];
const dots = [...document.querySelectorAll('.dots li')];
const loader = document.getElementById('loader');

function goTo(index) {
  if (exploring) setExploring(false);
  scrollTo({ top: index * innerHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

document.querySelectorAll('a[data-stop]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    goTo(Number(a.dataset.stop));
  });
});

function updateActive() {
  const index = Math.min(stops.length - 1, Math.max(0, Math.round(scrollY / innerHeight)));
  document.body.dataset.stop = index;
  stops.forEach((s, i) => s.classList.toggle('is-active', i === index));
  dots.forEach((d, i) => d.classList.toggle('is-active', i === index));
  navLinks.forEach((a) => a.classList.toggle('is-active', Number(a.dataset.stop) === index));
}
addEventListener('scroll', updateActive, { passive: true });
addEventListener('resize', updateActive);
updateActive();

const form = document.getElementById('contact-form');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button');
  status.className = 'form-status';
  status.textContent = 'Sending…';
  button.disabled = true;
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'X-Requested-With': 'fetch' } });
    const data = await res.json();
    if (data.ok) {
      form.reset();
      status.classList.add('is-ok');
      status.textContent = 'Delivered! We’ll be in touch soon. 🌼';
    } else {
      const first = Object.entries(data.errors || {})[0];
      status.classList.add('is-error');
      status.textContent = first ? `${first[0]}: ${first[1][0].message}` : 'Something went wrong.';
    }
  } catch {
    status.classList.add('is-error');
    status.textContent = 'Network error, please try again.';
  } finally {
    button.disabled = false;
  }
});

// ---- Explore mode: control Sprout the character -----------------------------
const hud = document.getElementById('hud');
const exploreBtn = document.getElementById('explore-btn');
const prompt = document.getElementById('hud-prompt');
const card = document.getElementById('info-card');
const cardBody = document.getElementById('info-body');
const isTouch = matchMedia('(pointer: coarse)').matches;
const LABELS = { web: 'the Web cottage', ai: 'the AI shrine', desktop: 'the Desktop studio', mobile: 'the Mobile windmill', blog: 'the Blog pavilion', om: 'Om Badhe', contact: 'the campfire' };
let world = null;
let exploring = false;
let savedScroll = 0;
let nearKey = null;

if (isTouch) {
  document.body.classList.add('is-touch');
  document.getElementById('touch').hidden = false;
}

// ---- Relaxing music: starts on the first click/key (browsers block autoplay) unless the visitor turned it off.
const MUSIC_KEY = 'pynatic-music';
const music = createMusic();
const musicBtn = document.getElementById('music-btn');
let wantMusic = true;
try { wantMusic = localStorage.getItem(MUSIC_KEY) !== 'off'; } catch { /* default on */ }

function syncMusicBtn() {
  musicBtn.setAttribute('aria-pressed', String(music.playing));
  musicBtn.title = music.playing ? 'Mute the music' : 'Play relaxing music';
}

async function setMusic(on, remember = true) {
  try {
    if (on) await music.start(); else music.stop();
  } catch (err) {
    console.warn('Music unavailable', err);
  }
  if (remember) {
    wantMusic = on;
    try { localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
  }
  syncMusicBtn();
}

musicBtn.addEventListener('click', (e) => { e.stopPropagation(); setMusic(!music.playing); });
const firstGesture = (e) => {
  if (e.target.closest?.('#music-btn')) return;
  removeEventListener('pointerdown', firstGesture, true);
  removeEventListener('keydown', firstGesture, true);
  if (wantMusic) setMusic(true, false);
};
addEventListener('pointerdown', firstGesture, true);
addEventListener('keydown', firstGesture, true);
let resumeOnShow = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    resumeOnShow = music.playing;
    if (resumeOnShow) setMusic(false, false);
  } else if (resumeOnShow && wantMusic) {
    resumeOnShow = false;
    setMusic(true, false);
  }
});
syncMusicBtn();

// ---- Meadow quest: visit the four landmarks, collect every leaf, then Sprout gets new clothes.
const QUEST_KEY = 'pynatic-quest-v1';
const LEAF_TOTAL = 12;
const questEl = document.getElementById('quest');
const toastEl = document.getElementById('toast');
const quest = { leaves: [], visited: [], done: false };
let toastTimer = 0;
let audioCtx = null;

try {
  Object.assign(quest, JSON.parse(localStorage.getItem(QUEST_KEY)) || {});
} catch { /* private mode or bad data: start fresh */ }

function saveQuest() {
  try { localStorage.setItem(QUEST_KEY, JSON.stringify(quest)); } catch { /* ignore */ }
}

function toast(text, ms = 3500) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
}

function chime(freqs = [880, 1175]) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const t0 = audioCtx.currentTime + i * 0.09;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + 0.4);
    });
  } catch { /* audio is optional */ }
}

function renderQuest() {
  const leafCount = quest.leaves.length;
  const state = {
    web: quest.visited.includes('web'),
    ai: quest.visited.includes('ai'),
    desktop: quest.visited.includes('desktop'),
    mobile: quest.visited.includes('mobile'),
    blog: quest.visited.includes('blog'),
    contact: quest.visited.includes('contact'),
    leaves: leafCount >= LEAF_TOTAL,
  };
  const doneCount = Object.values(state).filter(Boolean).length;
  questEl.querySelectorAll('[data-q]').forEach((li) => li.classList.toggle('is-done', state[li.dataset.q]));
  document.getElementById('quest-leaves').textContent = `${leafCount}/${LEAF_TOTAL}`;
  document.getElementById('quest-count').textContent = `${doneCount}/7`;
  document.getElementById('quest-bar').style.width = `${(doneCount / 7) * 100}%`;
  questEl.classList.toggle('is-complete', quest.done);
  document.getElementById('quest-reset').hidden = !quest.done;
  document.getElementById('quest-reward').textContent = quest.done
    ? 'Quest complete! Sprout is wearing the Meadow Hero outfit.'
    : 'Finish all seven and Sprout gets brand-new clothes.';
  return doneCount === Object.keys(state).length;
}

function checkQuest(announce) {
  const complete = renderQuest();
  saveQuest();
  if (complete && !quest.done) {
    quest.done = true;
    saveQuest();
    renderQuest();
    if (announce) {
      world?.celebrate();
      chime([660, 880, 1175, 1568]);
      toast('🎉 Quest complete! Sprout got new clothes — the Meadow Hero outfit!', 6000);
    }
  }
}

function onLeaf(id, count) {
  if (!quest.leaves.includes(id)) quest.leaves.push(id);
  chime();
  if (count < LEAF_TOTAL) toast(`🍃 Leaf collected · ${count}/${LEAF_TOTAL}`, 1800);
  else toast('🍃 All 12 leaves found!', 2500);
  checkQuest(true);
}

function onVisit(key) {
  if (quest.visited.includes(key)) return;
  quest.visited.push(key);
  if (!quest.done) {
    toast(`✔ You visited ${LABELS[key]}`, 2200);
    chime([740]);
  }
  checkQuest(true);
}

function resetQuest() {
  quest.leaves = [];
  quest.visited = [];
  quest.done = false;
  world?.quest.setCollected([]);
  world?.setOutfit(false);
  renderQuest();
  saveQuest();
  toast('Quest restarted — happy hunting!', 2500);
}

document.getElementById('quest-reset').addEventListener('click', resetQuest);
if (matchMedia('(max-width: 640px)').matches) questEl.open = false;
renderQuest();

function closeCard() {
  chat = null;
  if (card.contains(document.activeElement)) document.activeElement.blur();
  card.hidden = true;
  cardBody.replaceChildren();
}

// Om Badhe's chat: one line per press of Next (or F / Enter), then LinkedIn.
let founder = {};
try { founder = JSON.parse(document.getElementById('founder-data').textContent); } catch { /* optional */ }
let chat = null;

function renderChat() {
  const lines = founder.dialogue || [];
  const last = chat.step >= lines.length - 1;
  cardBody.replaceChildren();
  card.style.setProperty('--accent', '#2e3a8c');
  const kicker = document.createElement('p');
  kicker.className = 'panel__kicker';
  kicker.textContent = `${founder.name} · ${founder.role}`.toUpperCase();
  const say = document.createElement('p');
  say.className = 'chat__line';
  say.textContent = lines[chat.step] || '';
  const dots = document.createElement('p');
  dots.className = 'chat__step';
  dots.textContent = `${chat.step + 1} / ${lines.length}`;
  cardBody.append(kicker, say);
  if (last) {
    const tags = document.createElement('ul');
    tags.className = 'tags';
    [...(founder.education || []), founder.interest].filter(Boolean).forEach((t) => {
      const li = document.createElement('li');
      li.textContent = t;
      tags.append(li);
    });
    const link = document.createElement('a');
    link.className = 'btn';
    link.href = founder.linkedin;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Connect on LinkedIn →';
    cardBody.append(tags, link);
    if (founder.huggingface) {
      const hf = document.createElement('a');
      hf.className = 'btn';
      hf.href = founder.huggingface;
      hf.target = '_blank';
      hf.rel = 'noopener noreferrer';
      hf.textContent = 'Hugging Face profile →';
      cardBody.append(hf);
    }
  } else {
    const next = document.createElement('button');
    next.className = 'btn btn--small';
    next.type = 'button';
    next.textContent = 'Next ▸';
    next.addEventListener('click', advanceChat);
    cardBody.append(next);
  }
  cardBody.append(dots);
}

// Returns true while there is still more to say, so F doesn't close the card mid-story.
function advanceChat() {
  if (!chat) return false;
  const lines = founder.dialogue || [];
  if (chat.step >= lines.length - 1) return false;
  chat.step += 1;
  renderChat();
  return true;
}

function openChat() {
  chat = { step: 0 };
  renderChat();
  card.hidden = false;
  world?.greet('om');
}

function openCard(key) {
  if (key === 'om') { openChat(); return; }
  chat = null;
  cardBody.replaceChildren();
  const panel = key === 'contact' ? null : document.querySelector(`#${key} .panel`);
  if (panel) {
    cardBody.append(...[...panel.children].map((n) => n.cloneNode(true)));
    card.style.setProperty('--accent', panel.style.getPropertyValue('--accent'));
  } else {
    cardBody.innerHTML = '<p class="panel__kicker">05 / CAMPFIRE</p><h2>Let’s build something</h2>' +
      '<p class="panel__tagline">Drop a note in the mailbox — we reply within a day.</p>';
    const open = document.createElement('button');
    open.className = 'btn';
    open.type = 'button';
    open.textContent = 'Open the contact form';
    open.addEventListener('click', () => goTo(5));
    cardBody.append(open);
  }
  card.hidden = false;
  world?.explorer.wave();
  onVisit(key);
}

function showPrompt(key) {
  nearKey = key;
  if (!key) {
    prompt.hidden = true;
    closeCard();
    return;
  }
  prompt.replaceChildren();
  if (!isTouch) {
    const kbd = document.createElement('kbd');
    kbd.textContent = 'F';
    prompt.append(kbd);
  }
  const verb = key === 'om' ? 'talk to' : 'visit';
  prompt.append(isTouch ? `Tap to ${verb} ${LABELS[key]}` : `${verb[0].toUpperCase()}${verb.slice(1)} ${LABELS[key]}`);
  prompt.hidden = false;
}

// F / Enter / tap on the prompt toggles the description card.
function interact() {
  if (!exploring) return;
  if (!card.hidden) {
    if (!advanceChat()) closeCard();
  } else if (nearKey) openCard(nearKey);
}

function setExploring(on) {
  if (!world || on === exploring) return;
  exploring = on;
  if (on) savedScroll = scrollY;
  document.documentElement.classList.toggle('explore-lock', on);
  document.body.classList.toggle('is-explore', on);
  hud.hidden = !on;
  exploreBtn.setAttribute('aria-pressed', String(on));
  world.setExplore(on);
  if (!on) {
    showPrompt(null);
    scrollTo({ top: savedScroll, behavior: 'instant' });
    updateActive();
  }
}

exploreBtn.addEventListener('click', () => setExploring(true));
document.querySelectorAll('[data-explore]').forEach((b) => b.addEventListener('click', () => setExploring(true)));
document.getElementById('hud-exit').addEventListener('click', () => setExploring(false));
document.getElementById('info-close').addEventListener('click', closeCard);
prompt.addEventListener('click', interact);
addEventListener('keydown', (e) => {
  if (!exploring) return;
  if (e.key === 'Escape') {
    if (!card.hidden) closeCard();
    else setExploring(false);
  } else if (e.key.toLowerCase() === 'f' || e.key === 'Enter') {
    if (!e.repeat && e.target?.tagName !== 'BUTTON') interact();
  }
});

// Touch controls
const joystick = document.getElementById('joystick');
const knob = joystick.firstElementChild;
let stickId = null;
function moveStick(e) {
  const r = joystick.getBoundingClientRect();
  const max = r.width / 2;
  let dx = e.clientX - (r.left + max);
  let dy = e.clientY - (r.top + max);
  const len = Math.hypot(dx, dy);
  if (len > max) {
    dx = (dx / len) * max;
    dy = (dy / len) * max;
  }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  world?.explorer.setMove(dx / max, -dy / max);
}
joystick.addEventListener('pointerdown', (e) => {
  stickId = e.pointerId;
  joystick.setPointerCapture(stickId);
  moveStick(e);
});
joystick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
const releaseStick = (e) => {
  if (e.pointerId !== stickId) return;
  stickId = null;
  knob.style.transform = '';
  world?.explorer.setMove(0, 0);
};
joystick.addEventListener('pointerup', releaseStick);
joystick.addEventListener('pointercancel', releaseStick);
document.getElementById('touch-jump').addEventListener('pointerdown', () => world?.explorer.jump());
const runBtn = document.getElementById('touch-run');
runBtn.addEventListener('click', () => {
  runBtn.classList.toggle('is-on');
  world?.explorer.setRun(runBtn.classList.contains('is-on'));
});

// ---- Boot ----------------------------------------------------------------------
function useClassicSite() {
  location.replace(document.querySelector('.nav__classic').href + '?from=3d');
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

if (!hasWebGL()) {
  useClassicSite();
} else {
  try {
    world = startWorld(document.getElementById('world'), {
      onReady: () => setTimeout(() => loader.classList.add('is-done'), 400),
      onHover: (key) => { document.body.style.cursor = key ? 'pointer' : ''; },
      onPick: goTo,
      onNear: showPrompt,
    });
    world.quest.setCollected(quest.leaves);
    world.quest.onCollect = onLeaf;
    if (quest.done) world.setOutfit(true);
  } catch (err) {
    console.error(err);
    useClassicSite();
  }
}

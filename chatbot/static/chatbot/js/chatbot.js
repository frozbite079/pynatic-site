(() => {
  const root = document.getElementById('pyai');
  if (!root) return;

  const $ = (id) => document.getElementById(id);
  const launch = $('pyai-launch');
  const panel = $('pyai-panel');
  const log = $('pyai-log');
  const form = $('pyai-form');
  const input = $('pyai-input');
  const send = $('pyai-send');
  const chips = $('pyai-chips');
  const confirmBar = $('pyai-confirm');
  const teaser = $('pyai-teaser');
  const NAME = root.dataset.name || 'Pyantic AI';
  const API = root.dataset.api;
  const KEY = 'pyantic-chat-v1';
  const MAX_STORED = 40;
  const REDIRECT_MS = 2200;
  const SUGGESTIONS = [
    'What services do you offer?',
    'Take me to the 3D world',
    'Show your case studies',
    'How do I get started?',
  ];
  const WELCOME = `Hi, I'm **${NAME}**. I can tell you about our services, work, blog and the 3D world, and open any page for you. What would you like to know?`;

  function newId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.floor(Math.random() * 16);
      return (c === 'x' ? r : (r & 3) | 8).toString(16);
    });
  }

  let state = load();
  let abort = null;
  let redirectTimer = null;

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.messages)) return { open: !!s.open, messages: s.messages.slice(-MAX_STORED), cid: s.cid || newId() };
    } catch (_) { /* no storage or corrupt data */ }
    return { open: false, messages: [], cid: newId() };
  }
  function save() {
    state.messages = state.messages.slice(-MAX_STORED);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* storage full or blocked */ }
  }

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function inline(text) {
    let s = esc(text);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\[([^\]]+)\]\(((?:https:\/\/|\/)[^\s)]+)\)/g, (_, label, url) => {
      const external = url.startsWith('https://');
      return `<a href="${url}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
    });
    return s;
  }

  function markdown(text) {
    const out = [];
    let list = null;
    for (const raw of text.replace(/\r/g, '').split('\n')) {
      const line = raw.trim();
      const item = line.match(/^[-*•]\s+(.*)$/) || line.match(/^\d+[.)]\s+(.*)$/);
      if (item) {
        if (!list) { list = []; out.push(list); }
        list.push(item[1]);
      } else {
        list = null;
        if (line) out.push(line.replace(/^#+\s*/, ''));
      }
    }
    return out.map((b) => (Array.isArray(b) ? `<ul>${b.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>` : `<p>${inline(b)}</p>`)).join('');
  }

  const atBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  const toBottom = () => { log.scrollTop = log.scrollHeight; };

  function bubble(role, html) {
    const msg = document.createElement('div');
    msg.className = `pyai__msg pyai__msg--${role}`;
    const b = document.createElement('div');
    b.className = 'pyai__bubble';
    b.innerHTML = html;
    msg.appendChild(b);
    log.appendChild(msg);
    return { msg, b };
  }

  const samePage = (path) => location.pathname + location.search === path || (!path.includes('?') && location.pathname === path);

  function navCard(msgEl, target, auto) {
    const card = document.createElement('div');
    card.className = 'pyai__go';
    const here = samePage(target.path);
    card.innerHTML = `<div><b>${esc(target.label)}</b>${here ? '<small>You are already on this page.</small>' : ''}</div>`;
    if (here) { msgEl.appendChild(card); return; }
    const actions = document.createElement('div');
    actions.className = 'pyai__go-actions';
    const open = document.createElement('a');
    open.href = target.path;
    open.textContent = auto ? 'Open now' : 'Open page';
    open.addEventListener('click', () => { state.open = true; save(); });
    actions.appendChild(open);
    if (auto) {
      const bar = document.createElement('div');
      bar.className = 'pyai__bar';
      bar.innerHTML = '<i></i>';
      const stay = document.createElement('button');
      stay.type = 'button';
      stay.textContent = 'Stay here';
      stay.addEventListener('click', () => {
        clearTimeout(redirectTimer);
        bar.remove();
        stay.remove();
        open.textContent = 'Open page';
      });
      actions.appendChild(stay);
      card.append(actions, bar);
      clearTimeout(redirectTimer);
      redirectTimer = setTimeout(() => { state.open = true; save(); location.href = target.path; }, REDIRECT_MS);
    } else {
      card.appendChild(actions);
    }
    msgEl.appendChild(card);
  }

  function renderAll() {
    log.innerHTML = '';
    const welcome = bubble('bot', markdown(WELCOME));
    welcome.msg.dataset.welcome = '1';
    state.messages.forEach((m) => {
      const r = bubble(m.role === 'user' ? 'user' : 'bot', m.role === 'user' ? `<p>${esc(m.content)}</p>` : markdown(m.content));
      if (m.open) navCard(r.msg, m.open, false);
    });
    renderChips();
    toBottom();
  }

  function renderChips() {
    chips.innerHTML = '';
    if (state.messages.length) return;
    SUGGESTIONS.forEach((text) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'pyai__chip';
      c.textContent = text;
      c.addEventListener('click', () => ask(text));
      chips.appendChild(c);
    });
  }

  function setBusy(on) {
    root.classList.toggle('is-busy', on);
    send.setAttribute('aria-label', on ? 'Stop' : 'Send');
  }

  function csrf() {
    return form.querySelector('[name=csrfmiddlewaretoken]')?.value || '';
  }

  async function ask(text) {
    text = text.trim();
    if (!text || abort) return;
    clearTimeout(redirectTimer);
    log.querySelectorAll('.pyai__bar').forEach((b) => b.remove());
    chips.innerHTML = '';
    state.messages.push({ role: 'user', content: text });
    save();
    bubble('user', `<p>${esc(text)}</p>`);
    input.value = '';
    grow();
    await reply();
  }

  async function reply() {
    const wait = bubble('bot', '<span class="pyai__dots"><i></i><i></i><i></i></span>');
    toBottom();
    abort = new AbortController();
    setBusy(true);
    let text = '';
    let target = null;
    let failed = '';
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf() },
        body: JSON.stringify({
          messages: state.messages.map(({ role, content, open }) => ({ role, content, open: open && open.path })),
          page: location.pathname,
          conversation: state.cid,
        }),
        signal: abort.signal,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Something went wrong. Please try again.');
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n\n')) !== -1) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 2);
          if (!line.startsWith('data:')) continue;
          let ev;
          try { ev = JSON.parse(line.slice(5)); } catch (_) { continue; }
          if (ev.error) throw new Error(ev.error);
          if (ev.t) {
            text += ev.t;
            const stick = atBottom();
            wait.b.innerHTML = markdown(text);
            if (stick) toBottom();
          }
          if (ev.done && ev.open) target = ev.open;
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') failed = err.message || 'Something went wrong. Please try again.';
    }
    abort = null;
    setBusy(false);

    const clean = text.trim();
    if (clean) {
      state.messages.push(target ? { role: 'assistant', content: clean, open: target } : { role: 'assistant', content: clean });
      wait.b.innerHTML = markdown(clean);
      if (target) navCard(wait.msg, target, true);
    } else if (failed) {
      wait.msg.classList.add('pyai__msg--error');
      wait.b.innerHTML = `<p>${esc(failed)}</p>`;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'pyai__retry';
      retry.textContent = 'Try again';
      retry.addEventListener('click', () => { wait.msg.remove(); reply(); });
      wait.msg.appendChild(retry);
    } else {
      wait.msg.remove();
    }
    if (failed && clean) {
      const note = bubble('error', `<p>${esc(failed)}</p>`);
      note.msg.classList.add('pyai__msg--error');
    }
    save();
    toBottom();
  }

  function grow() {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  }

  function setOpen(open, focus = true) {
    state.open = open;
    save();
    root.classList.toggle('is-open', open);
    panel.hidden = !open;
    launch.setAttribute('aria-expanded', String(open));
    teaser.hidden = true;
    if (open) {
      toBottom();
      if (focus) setTimeout(() => input.focus({ preventScroll: true }), 30);
    } else {
      launch.focus({ preventScroll: true });
    }
  }

  // Keep typing, wheel and pointer events inside the chat so the 3D world does not react to them.
  ['keydown', 'keyup', 'keypress', 'wheel', 'pointerdown', 'pointermove', 'touchstart'].forEach((t) =>
    root.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); setOpen(false); }
  });

  launch.addEventListener('click', () => setOpen(true));
  $('pyai-close').addEventListener('click', () => setOpen(false));
  $('pyai-teaser-open').addEventListener('click', () => setOpen(true));
  $('pyai-teaser-x').addEventListener('click', () => {
    teaser.hidden = true;
    try { sessionStorage.setItem('pyantic-teaser', '1'); } catch (_) { /* ignore */ }
  });

  $('pyai-clear').addEventListener('click', () => { confirmBar.hidden = !confirmBar.hidden; });
  $('pyai-confirm-no').addEventListener('click', () => { confirmBar.hidden = true; });
  $('pyai-confirm-yes').addEventListener('click', () => {
    if (abort) abort.abort();
    clearTimeout(redirectTimer);
    state.messages = [];
    state.cid = newId();
    save();
    confirmBar.hidden = true;
    renderAll();
    input.focus({ preventScroll: true });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (abort) { abort.abort(); return; }
    ask(input.value);
  });
  input.addEventListener('input', grow);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
  });

  renderAll();
  if (state.open) setOpen(true, false);
  else {
    let seen = false;
    try { seen = sessionStorage.getItem('pyantic-teaser') === '1'; } catch (_) { /* ignore */ }
    if (!seen && !state.messages.length) {
      setTimeout(() => {
        if (panel.hidden) {
          teaser.hidden = false;
          try { sessionStorage.setItem('pyantic-teaser', '1'); } catch (_) { /* ignore */ }
        }
      }, 3500);
    }
  }
})();

document.documentElement.classList.add('js');

const header = document.getElementById('site-header');
const progress = document.getElementById('progress');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const speedEls = [...document.querySelectorAll('[data-speed]')];
const parallaxEls = [...document.querySelectorAll('[data-parallax]')];
const fadeEls = [...document.querySelectorAll('[data-fade]')];
let ticking = false;

function update() {
  ticking = false;
  const y = scrollY;
  header.classList.toggle('is-scrolled', y > 8);
  const max = document.documentElement.scrollHeight - innerHeight;
  progress?.style.setProperty('--progress', max > 0 ? (y / max).toFixed(4) : 0);
  if (reduceMotion) return;
  const vh = innerHeight;
  speedEls.forEach((el) => el.style.setProperty('--py', (y * el.dataset.speed).toFixed(1)));
  parallaxEls.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) return;
    const offset = (r.top + r.height / 2 - vh / 2) * el.dataset.parallax * -1;
    el.style.setProperty('--py', offset.toFixed(1));
  });
  fadeEls.forEach((el) => {
    const p = Math.min(1, y / (vh * 0.7));
    el.style.opacity = (1 - p).toFixed(3);
    el.style.transform = `translate3d(0, ${(y * 0.25).toFixed(1)}px, 0)`;
  });
}
const requestUpdate = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
addEventListener('scroll', requestUpdate, { passive: true });
addEventListener('resize', requestUpdate);
update();

// Pointer parallax for the hero scene
const scene = document.getElementById('scene');
if (scene && !reduceMotion && matchMedia('(pointer: fine)').matches) {
  const depthEls = scene.querySelectorAll('[data-depth]');
  scene.addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5;
    const ny = e.clientY / innerHeight - 0.5;
    depthEls.forEach((el) => {
      const d = Number(el.dataset.depth);
      el.style.setProperty('--mx', (nx * d).toFixed(1));
      el.style.setProperty('--my', (ny * d).toFixed(1));
    });
  });
}

// Subtle 3D tilt on cards
if (!reduceMotion && matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('.tilt').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-4px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('primary-nav');
toggle?.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', String(open));
});

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const targets = document.querySelectorAll('.card, .row-card, .steps li, .section__head, .process li, .tile, .case, .post, .metrics div, .founder, .about-me__side');
targets.forEach((el) => el.classList.add('reveal'));
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  targets.forEach((el) => io.observe(el));
} else {
  targets.forEach((el) => el.classList.add('is-in'));
}

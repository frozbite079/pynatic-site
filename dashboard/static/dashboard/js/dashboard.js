const side = document.getElementById('side');
const menuBtn = document.getElementById('menu-btn');

menuBtn?.addEventListener('click', () => {
  const open = side.classList.toggle('is-open');
  menuBtn.setAttribute('aria-expanded', String(open));
});
document.getElementById('main')?.addEventListener('click', () => {
  side?.classList.remove('is-open');
  menuBtn?.setAttribute('aria-expanded', 'false');
});

document.querySelectorAll('form[data-confirm]').forEach((form) => {
  form.addEventListener('submit', (e) => {
    if (!confirm(form.dataset.confirm)) e.preventDefault();
  });
});

// Shows a thumbnail of the picked file before it is uploaded.
function bindPreview(root) {
  root.querySelectorAll('input[type="file"]').forEach((input) => {
    if (input.dataset.bound) return;
    input.dataset.bound = '1';
    input.addEventListener('change', () => {
      const box = input.closest('[data-gallery-item], .card')?.querySelector('[data-preview]');
      const file = input.files[0];
      if (!box || !file) return;
      const img = document.createElement('img');
      img.alt = 'Selected image';
      img.src = URL.createObjectURL(file);
      box.replaceChildren(img);
    });
  });
}
bindPreview(document);

// Fills the web address from the title until the address is edited by hand.
const title = document.getElementById('id_title');
const slug = document.getElementById('id_slug');
if (title && slug && !slug.value) {
  let touched = false;
  slug.addEventListener('input', () => { touched = true; });
  title.addEventListener('input', () => {
    if (touched) return;
    slug.value = title.value.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 50);
  });
}

document.querySelectorAll('[data-gallery]').forEach((gallery) => {
  const list = gallery.querySelector('[data-gallery-list]');
  const template = gallery.querySelector('[data-gallery-template]');
  const total = gallery.querySelector('input[name$="-TOTAL_FORMS"]');
  gallery.querySelector('[data-gallery-add]').addEventListener('click', () => {
    const index = Number(total.value);
    const holder = document.createElement('div');
    holder.innerHTML = template.innerHTML.replaceAll('__prefix__', String(index));
    const item = holder.firstElementChild;
    list.append(item);
    total.value = String(index + 1);
    bindPreview(item);
    item.querySelector('input[type="file"]')?.focus();
  });
  gallery.addEventListener('change', (e) => {
    if (e.target.matches('input[type="checkbox"][name$="-DELETE"]')) {
      e.target.closest('[data-gallery-item]').classList.toggle('is-removed', e.target.checked);
    }
  });
});

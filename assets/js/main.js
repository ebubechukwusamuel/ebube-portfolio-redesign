const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const nav = $('.nav');
const burger = $('.burger');

function setMenu(open) {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
matchMedia('(min-width:1025px)').addEventListener('change', () => setMenu(false));
addEventListener('scroll', () => { if (!nav.classList.contains('open')) nav.classList.toggle('small', scrollY > 40); }, { passive: true });

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.05 });
  $$('[data-reveal]').forEach((el) => io.observe(el));
} else $$('[data-reveal]').forEach((el) => el.classList.add('in'));

$$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  $$('[data-tags]').forEach((c) => {
    c.hidden = b.dataset.filter !== 'all' && !c.dataset.tags.split(' ').includes(b.dataset.filter);
    c.classList.add('in');
  });
}));

$$('[data-rail]').forEach((b) => b.addEventListener('click', () => {
  const rail = $('.rail');
  rail.scrollBy({ left: Number(b.dataset.rail) * ($('figure', rail).offsetWidth + 20), behavior: 'smooth' });
}));

$$('.zoom').forEach((b) => b.addEventListener('click', () => {
  const d = document.createElement('dialog');
  d.append($('img', b).cloneNode());
  d.addEventListener('click', () => d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}));

const form = $('.form');
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const status = $('.status', form);
  if (!form.checkValidity()) { status.textContent = 'Add your name, a valid email and a short message.'; form.reportValidity(); return; }
  const button = $('button', form);
  button.disabled = true;
  status.textContent = 'Sending';
  try {
    const res = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    if (!res.ok) throw new Error();
    form.reset();
    status.textContent = 'Message sent. I will reply by email.';
  } catch {
    status.innerHTML = `The message did not send. Email me at <a href="mailto:${status.dataset.email}">${status.dataset.email}</a>.`;
  }
  button.disabled = false;
});

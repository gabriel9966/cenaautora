const toggle = document.querySelector('#menu-toggle');
const menu = document.querySelector('#menu-principal');

function setOpen(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setOpen(false);
    toggle.focus();
  }
});

// Entrada suave das seções (só quando o navegador permite movimento)
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calm && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js-reveal');
  const targets = document.querySelectorAll('.section-head, .kicker, main h2, .lead, .service-grid article, .split-grid > div, .steps li, .team-grid article, .checklist li, .report-cards > div, .proof-card, .stat, .cast-card, .pillars-grid > div, .faq details, .wizard');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  targets.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.setProperty('--d', `${(i % 4) * 70}ms`);
    io.observe(el);
  });
}

// Brilho cobre que acompanha o cursor (só com mouse, e sem "reduzir movimento")
if (!calm && window.matchMedia('(pointer: fine)').matches) {
  const glow = document.createElement('div');
  glow.className = 'cursor-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);
  let raf = 0;
  window.addEventListener('pointermove', (event) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      glow.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      glow.classList.add('on');
      raf = 0;
    });
  }, { passive: true });
  document.addEventListener('pointerleave', () => glow.classList.remove('on'));
}

// CTA fixo no celular: aparece depois do hero e some na candidatura
const sticky = document.querySelector('#sticky-cta');
const heroEl = document.querySelector('.hero');
const applyEl = document.querySelector('#candidatura');
if (sticky && heroEl && applyEl && 'IntersectionObserver' in window) {
  const state = { hero: true, apply: false };
  const update = () => sticky.classList.toggle('show', !state.hero && !state.apply);
  new IntersectionObserver(([e]) => { state.hero = e.isIntersecting; update(); }).observe(heroEl);
  new IntersectionObserver(([e]) => { state.apply = e.isIntersecting; update(); }, { threshold: 0.05 }).observe(applyEl);
}

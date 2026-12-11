/* ===== Общий скрипт сайта «Грация» ===== */

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initMenu();
  initReveal();
  initCounter();
  initReviews();
  initWriteButtons();
  initParallax();
});

/* Прилипающая шапка */
function initHeader() {
  const header = document.querySelector('.header');
  if (!header) return;
  const toggle = () => header.classList.toggle('scrolled', window.scrollY > 40);
  toggle();
  window.addEventListener('scroll', toggle, { passive: true });
}

/* Мобильное меню */
function initMenu() {
  const burger = document.querySelector('.burger');
  const menu = document.querySelector('.mobile-menu');
  if (!burger || !menu) return;

  const close = () => {
    burger.classList.remove('open');
    menu.classList.remove('open');
    document.body.style.overflow = '';
  };

  burger.addEventListener('click', () => {
    const open = burger.classList.toggle('open');
    menu.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });

  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  window.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

/* Появление блоков при прокрутке */
function initReveal() {
  const items = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
  if (!items.length) return;

  if (!('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
    return;
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

  items.forEach(el => io.observe(el));
}

/* Счётчики в hero */
function initCounter() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length || !('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10);
      const suffix = el.dataset.suffix || '';
      const duration = 1400;
      const start = performance.now();

      const step = now => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      io.unobserve(el);
    });
  }, { threshold: 0.6 });

  counters.forEach(el => io.observe(el));
}

/* Слайдер отзывов */
function initReviews() {
  const track = document.querySelector('.reviews__track');
  if (!track) return;

  const slides = [...track.children];
  const prev = document.querySelector('.reviews__btn--prev');
  const next = document.querySelector('.reviews__btn--next');
  const dotsWrap = document.querySelector('.reviews__dots');
  let index = 0;
  let timer = null;

  const dots = slides.map((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'reviews__dot' + (i === 0 ? ' is-active' : '');
    dot.setAttribute('aria-label', 'Отзыв ' + (i + 1));
    dotsWrap && dotsWrap.appendChild(dot);
    return dot;
  });

  const go = i => {
    index = (i + slides.length) % slides.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, k) => d.classList.toggle('is-active', k === index));
  };

  const start = () => { timer = setInterval(() => go(index + 1), 6500); };
  const stop = () => { clearInterval(timer); };
  const restart = () => { stop(); start(); };

  prev && prev.addEventListener('click', () => { go(index - 1); restart(); });
  next && next.addEventListener('click', () => { go(index + 1); restart(); });
  dots.forEach((d, k) => d.addEventListener('click', () => { go(k); restart(); }));

  const slider = document.querySelector('.reviews');
  slider && slider.addEventListener('mouseenter', stop);
  slider && slider.addEventListener('mouseleave', start);

  /* свайп на мобильных */
  let startX = 0;
  track.addEventListener('touchstart', e => { startX = e.touches[0].clientX; stop(); }, { passive: true });
  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
    start();
  }, { passive: true });

  start();
}

/* Кнопки «Записаться» с выбранной услугой передают параметр на страницу записи */
function initWriteButtons() {
  document.querySelectorAll('[data-service]').forEach(btn => {
    btn.addEventListener('click', () => {
      const service = btn.dataset.service;
      if (service && btn.tagName === 'A') {
        btn.href = 'record.html?service=' + encodeURIComponent(service);
      }
    });
  });
}

/* Лёгкий параллакс декоративных элементов и hero-картинки */
function initParallax() {
  const els = document.querySelectorAll('[data-parallax]');
  if (!els.length) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    els.forEach(el => {
      const speed = parseFloat(el.dataset.parallax) || 0.1;
      el.style.transform = `translate3d(0, ${y * speed}px, 0)`;
    });
  }, { passive: true });
}

/* Рipple-эффект для кнопок */
document.addEventListener('pointermove', e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;
  const r = btn.getBoundingClientRect();
  btn.style.setProperty('--mx', (e.clientX - r.left) + 'px');
  btn.style.setProperty('--my', (e.clientY - r.top) + 'px');
});

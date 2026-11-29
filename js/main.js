(() => {
  'use strict';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ORDER = ['home', 'about', 'projects', 'services', 'contacts'];
  const TITLES = {
    home: 'Hermes — Full-stack разработчик', about: 'Обо мне — Hermes', projects: 'Проекты — Hermes',
    services: 'Услуги — Hermes', contacts: 'Контакты — Hermes'
  };
  const pages = Object.fromEntries(ORDER.map(id => [id, document.getElementById(id)]));
  const links = [...document.querySelectorAll('.nav__link')];
  const nav = document.querySelector('.nav');
  const indicator = document.querySelector('.nav__indicator');

  /* ---------- Индикатор меню ---------- */
  const moveIndicator = (link, animate = true) => {
    if (!link) return;
    if (!animate) indicator.style.transition = 'none';
    indicator.style.width = link.offsetWidth + 'px';
    indicator.style.transform = `translateX(${link.offsetLeft}px)`;
    if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => (indicator.style.transition = '')));
  };

  /* ---------- Роутер: одна вкладка = один экран ---------- */
  let current = null;
  const timers = {};

  const resetPage = (el) => {                      // мгновенно вернуть вкладку в «до появления»
    el.classList.add('reset');
    el.classList.remove('in');
    void el.offsetWidth;
    el.classList.remove('reset');
  };

  const show = (id, { instant = false } = {}) => {
    if (!pages[id] || id === current) return;
    const prev = current && pages[current];
    const next = pages[id];
    current = id;

    if (prev) {
      prev.classList.remove('is-active');
      clearTimeout(timers[prev.id]);
      timers[prev.id] = setTimeout(() => resetPage(prev), 800);
    }
    clearTimeout(timers[id]);
    if (!next.classList.contains('in') || instant) resetPage(next);
    next.scrollTop = 0;
    next.classList.add('is-active');
    requestAnimationFrame(() => requestAnimationFrame(() => next.classList.add('in')));

    links.forEach(l => l.classList.toggle('is-active', l.dataset.section === id));
    moveIndicator(links.find(l => l.dataset.section === id), !instant);
    document.title = TITLES[id];
    document.querySelectorAll('.art').forEach(a => { a.style.removeProperty('--px'); a.style.removeProperty('--py'); });
  };

  const idFromHash = () => {
    const id = decodeURIComponent(location.hash.replace('#', ''));
    return pages[id] ? id : 'home';
  };

  addEventListener('hashchange', () => show(idFromHash()));
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1);
    if (!pages[id]) { e.preventDefault(); return; }
    e.preventDefault();
    if (idFromHash() !== id || !location.hash) history.pushState(null, '', '#' + id);
    show(id);
  }));
  addEventListener('popstate', () => show(idFromHash()));

  // стрелки на клавиатуре
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
    const i = ORDER.indexOf(current);
    let to = null;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') to = ORDER[Math.min(i + 1, ORDER.length - 1)];
    if (e.key === 'ArrowLeft'  || e.key === 'PageUp')   to = ORDER[Math.max(i - 1, 0)];
    if (to && to !== current) { history.pushState(null, '', '#' + to); show(to); }
  });

  // старт
  const start = () => { show(idFromHash(), { instant: true }); };
  indicator.style.transition = 'none';
  start();
  document.fonts && document.fonts.ready.then(() => moveIndicator(links.find(l => l.classList.contains('is-active')), false));
  addEventListener('resize', () => moveIndicator(links.find(l => l.classList.contains('is-active')), false));

  /* ---------- Печатающаяся роль на «Главной» ---------- */
  const typedEl = document.getElementById('typed');
  if (typedEl && !reduceMotion) {
    // Добавьте сюда другие роли — они будут сменять друг друга.
    const words = ['Full-stack Разработчик', 'Frontend Разработчик', 'Backend Разработчик', 'Full-stack Разработчик'];
    let w = 0, i = typedEl.textContent.length, deleting = true;
    const tick = () => {
      const word = words[w];
      typedEl.textContent = word.slice(0, i);
      let delay = deleting ? 42 : 80;
      if (!deleting && i === word.length) {
        deleting = true; delay = 2800;
        if (w === words.length - 1) return;
      } else if (deleting && i === 0) {
        deleting = false; w = (w + 1) % words.length; delay = 380;
      } else {
        i += deleting ? -1 : 1;
      }
      setTimeout(tick, delay);
    };
    setTimeout(tick, 4200);
  }

  /* ---------- Мягкий параллакс маскота (через CSS-переменные) ---------- */
  if (!reduceMotion && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      if (innerWidth <= 1100) return;
      const art = document.querySelector('.page.is-active .art');
      if (!art) return;
      art.style.setProperty('--px', ((e.clientX / innerWidth - .5) * -1.6) + 'rem');
      art.style.setProperty('--py', ((e.clientY / innerHeight - .5) * -1.0) + 'rem');
    }, { passive: true });
  }

  /* ---------- Проекты: активная карточка следует за курсором ---------- */
  const pcards = [...document.querySelectorAll('.pcard')];
  const activate = (card) => pcards.forEach(c => c.classList.toggle('is-active', c === card));
  pcards.forEach(card => {
    card.addEventListener('pointerenter', () => activate(card));
    card.addEventListener('focus', () => activate(card));
  });

  /* ---------- Контакты: копирование + уведомление ---------- */
  const toast = document.getElementById('toast');
  let toastTimer;
  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  };
  document.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const text = btn.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove();
    }
    showToast('Скопировано: ' + text);
  }));
})();

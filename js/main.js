(() => {
  'use strict';
  const ORDER = ['home', 'about', 'projects', 'services', 'contacts'];
  const TITLES = {
    home: 'Hermes — Full-stack разработчик', about: 'Обо мне — Hermes', projects: 'Проекты — Hermes',
    services: 'Услуги — Hermes', contacts: 'Контакты — Hermes'
  };
  const pages = Object.fromEntries(ORDER.map(id => [id, document.getElementById(id)]));
  const links = [...document.querySelectorAll('.nav__link')];
  const nav = document.querySelector('.nav');

  /* ---------- Чёрное пятно меню ----------
     Поверх меню лежит копия кнопок с белым текстом на чёрном фоне.
     Двигается только «окно» (clip-path) — поэтому белый текст и иконка
     проявляются ровно тем краем пятна, который до них доехал. */
  const ink = document.createElement('div');
  ink.className = 'nav__ink';
  ink.setAttribute('aria-hidden', 'true');
  const clones = links.map(l => {
    const c = document.createElement('span');
    c.className = 'nav__link';
    c.innerHTML = l.innerHTML;
    ink.appendChild(c);
    return c;
  });
  nav.appendChild(ink);

  const moveIndicator = (link, animate = true) => {
    if (!link) return;
    const idx = links.indexOf(link);
    clones.forEach((c, k) => c.classList.toggle('is-active', k === idx));   // та же раскладка, что у меню
    if (!animate) ink.style.transition = 'none';
    const left = link.offsetLeft, right = left + link.offsetWidth;
    const top = link.offsetTop, bottom = ink.clientHeight - top - link.offsetHeight;
    ink.style.clipPath = `inset(${top}px calc(100% - ${right}px) ${bottom}px ${left}px round 99rem)`;
    if (!animate) { void ink.offsetWidth; ink.style.transition = ''; }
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
  start();
  document.fonts && document.fonts.ready.then(() => moveIndicator(links.find(l => l.classList.contains('is-active')), false));
  addEventListener('resize', () => moveIndicator(links.find(l => l.classList.contains('is-active')), false));

  /* ---------- Печатающаяся роль на «Главной» ----------
     Палочка живёт внутри последнего слова (.nw), поэтому всегда стоит в конце
     последней строки, не уезжает на новую и ничего не сдвигает. */
  const typedEl = document.getElementById('typed');
  if (typedEl) {
    // Добавьте сюда другие роли — они будут сменять друг друга.
    const words = ['Full-stack Разработчик', 'Frontend Разработчик', 'Backend Разработчик', 'Full-stack Разработчик'];
    const render = (t) => {
      const k = t.lastIndexOf(' ');
      const head = k < 0 ? '' : t.slice(0, k + 1);
      const tail = k < 0 ? t : t.slice(k + 1);
      typedEl.innerHTML = head + '<span class="nw">' + tail + '<i class="caret"></i></span>';
    };
    let w = 0, i = words[0].length, deleting = true;
    const tick = () => {
      const word = words[w];
      render(word.slice(0, i));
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

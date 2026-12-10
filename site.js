const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scroller = document.querySelector('.carousel-window');
const character = document.querySelector('.character');
const journal = document.querySelector('.journal');

if (journal) {
  const pages = Array.from(journal.querySelectorAll('[data-journal-page]'));
  const pagination = journal.querySelector('.journal-pagination');
  const buttons = Array.from(pagination.querySelectorAll('[data-journal-step]'));
  const pageCount = pagination.querySelector('.journal-page-count');
  const singlePage = window.matchMedia('(max-width: 1024px)');
  let pageIndex = 0;

  const renderPages = (direction = 1) => {
    const visibleCount = singlePage.matches ? 1 : 2;
    if (visibleCount === 2) pageIndex -= pageIndex % 2;
    journal.classList.toggle('is-turned', pageIndex >= 2);
    journal.classList.toggle('is-turning-back', direction < 0);
    for (const [index, page] of pages.entries()) {
      const visible = index >= pageIndex && index < pageIndex + visibleCount;
      page.inert = !visible;
      page.classList.toggle('is-current', visible);
    }
    const first = pageIndex + 1;
    const last = pageIndex + visibleCount;
    pageCount.textContent = (first === last ? first : first + '–' + last) + ' of ' + pages.length;
    buttons[0].setAttribute('aria-disabled', String(pageIndex === 0));
    buttons[1].setAttribute('aria-disabled', String(last === pages.length));
  };

  const turn = direction => {
    const count = singlePage.matches ? 1 : 2;
    const target = Math.min(pages.length - count, Math.max(0, pageIndex + direction * count));
    if (target === pageIndex) return;
    pageIndex = target;
    renderPages(direction);
  };

  for (const button of buttons) {
    button.addEventListener('click', () => turn(Number(button.dataset.journalStep)));
  }
  pagination.addEventListener('keydown', event => {
    const directions = { ArrowLeft: -1, ArrowRight: 1 };
    if (!(event.key in directions)) return;
    event.preventDefault();
    turn(directions[event.key]);
  });
  singlePage.addEventListener('change', () => renderPages());
  renderPages();
}

if (character) {
  const hero = character.closest('.hero');
  const menu = document.getElementById(character.getAttribute('aria-controls'));
  const setMenu = open => {
    character.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
  };

  character.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', () => setMenu(false));
  document.addEventListener('pointerdown', event => {
    if (!character.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  });
  hero.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) {
      setMenu(false);
      character.focus();
    }
  });

  hero.addEventListener('pointermove', event => {
    if (reduceMotion.matches || event.pointerType !== 'mouse') return;
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    character.style.setProperty('--lean-x', (x * 15).toFixed(1) + 'px');
    character.style.setProperty('--lean-y', (y * 8).toFixed(1) + 'px');
    character.style.setProperty('--lean-rotate', (x * 3).toFixed(2) + 'deg');
  });
  hero.addEventListener('pointerleave', () => {
    for (const property of ['--lean-x', '--lean-y', '--lean-rotate']) {
      character.style.removeProperty(property);
    }
  });
}

if (scroller) {
  const carousel = scroller.closest('.carousel');
  const cards = Array.from(scroller.querySelectorAll('.hanging'));
  const previous = carousel.querySelector('[data-step="-1"]');
  const next = carousel.querySelector('[data-step="1"]');
  const progress = carousel.querySelector('.project-range');
  const storageKey = 'revati-aurora-project-index';
  let gesture;
  let skipClick = false;

  const visibleCount = () => Number(getComputedStyle(carousel).getPropertyValue('--per-screen'));
  const stepWidth = () => cards[1].offsetLeft - cards[0].offsetLeft;
  const lastIndex = () => cards.length - visibleCount();
  const currentIndex = () => Math.max(0, Math.min(lastIndex(), Math.round(scroller.scrollLeft / stepWidth())));
  const show = (index, smooth = true) => {
    const target = Math.max(0, Math.min(lastIndex(), index));
    scroller.scrollTo({
      left: target * stepWidth(),
      behavior: smooth && !reduceMotion.matches ? 'smooth' : 'instant'
    });
  };

  const update = () => {
    const start = currentIndex();
    const announcement = start + 1 + '–' + (start + visibleCount()) + ' of ' + cards.length;
    if (progress.textContent !== announcement) progress.textContent = announcement;
    previous.disabled = start <= 0;
    next.disabled = start >= lastIndex();
  };

  previous.addEventListener('click', () => show(currentIndex() - 1));
  next.addEventListener('click', () => show(currentIndex() + 1));
  scroller.addEventListener('scroll', update, { passive: true });
  scroller.addEventListener('dragstart', event => event.preventDefault());
  scroller.addEventListener('keydown', event => {
    const movement = { ArrowLeft: -1, ArrowRight: 1 };
    if (!(event.key in movement)) return;
    event.preventDefault();
    show(currentIndex() + movement[event.key]);
  });
  window.addEventListener('resize', update, { passive: true });

  scroller.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    skipClick = false;
    if (event.pointerType === 'touch') return;
    gesture = { id: event.pointerId, startX: event.clientX, startY: event.clientY, index: currentIndex(), moved: false };
  });

  scroller.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    const deltaX = event.clientX - gesture.startX;
    if (!gesture.moved) {
      const deltaY = event.clientY - gesture.startY;
      if (Math.abs(deltaX) < 10 || Math.abs(deltaX) < Math.abs(deltaY)) return;
      gesture.moved = true;
      scroller.setPointerCapture(event.pointerId);
      scroller.classList.add('is-dragging');
    }
    const step = stepWidth();
    scroller.scrollLeft = gesture.index * step - Math.max(-step, Math.min(step, deltaX));
  });

  const endGesture = event => {
    if (gesture?.id !== event.pointerId) return;
    if (gesture.moved) {
      const delta = event.clientX - gesture.startX;
      const advance = event.type === 'pointerup' && Math.abs(delta) >= 36;
      skipClick = event.type === 'pointerup';
      scroller.classList.remove('is-dragging');
      show(gesture.index + (advance ? -Math.sign(delta) : 0));
    }
    gesture = undefined;
  };
  scroller.addEventListener('pointerup', endGesture);
  scroller.addEventListener('pointercancel', endGesture);

  scroller.addEventListener('click', event => {
    if (skipClick && event.detail) {
      event.preventDefault();
      event.stopPropagation();
      skipClick = false;
      return;
    }
    if (event.target.closest('.project-card')) {
      try { sessionStorage.setItem(storageKey, String(currentIndex())); } catch {}
    }
  }, { capture: true });

  if (location.hash === '#projects') {
    try { show(Number(sessionStorage.getItem(storageKey)) || 0, false); } catch {}
  }
  update();
}

document.querySelector('.print-button')?.addEventListener('click', () => window.print());

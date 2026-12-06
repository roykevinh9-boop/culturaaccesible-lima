import { $, element } from '../views/catalog-view.js';

const rotationMs = 6500;
const dateLabel = new Intl.DateTimeFormat('es-PE', {
  day: 'numeric', month: 'short', timeZone: 'UTC',
});

export async function startHeroCarousel(model,openEvent) {
  const root = $('hero-carousel');
  const viewport = $('hero-slides');
  const toggle = $('hero-autoplay');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedMotion.matches || document.documentElement.classList.contains('reduce-motion');
  let hover = false;
  let index = 0;

  let items;
  try {
    ({items} = await model.search({source: 'official', date: 'upcoming'}));
  } catch {
    return;
  }
  const seen = new Set();
  const featured = items.filter(item => {
    const title = item.title.trim().toLocaleLowerCase('es');
    if (seen.has(title)) return false;
    seen.add(title);
    return true;
  }).slice(0, 10);
  if (!featured.length) return;

  const slides = featured.map((item, position) => {
    const slide = element('figure', 'hero-photo hero-event');
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'diapositiva');
    slide.setAttribute('aria-label', (position + 1) + ' de ' + featured.length);
    const art = element('div', 'hero-event-art');
    const fallback = element('div', 'hero-event-fallback', item.category);
    fallback.setAttribute('aria-hidden', 'true');
    art.append(fallback);
    let photo;
    try {
      const url = new URL(item.image_url);
      if (url.protocol === 'https:') {
        photo = element('img');
        photo.alt = item.image_alt || '';
        photo.loading = position === 0 ? 'eager' : 'lazy';
        photo.decoding = 'async';
        photo.addEventListener('error', () => photo.remove(), {once: true});
        photo.src = url.href;
        art.append(photo);
      }
    } catch {
      // Las fichas sin imagen muestran su disciplina.
    }
    const caption = element('figcaption');
    const date = dateLabel.format(new Date(item.date + 'T12:00:00Z'));
    caption.append(element('p', 'hero-event-date', date + ' · ' + item.district));
    const link = element('a', 'hero-event-link', item.title);
    link.href = '#funcion=' + item.id;
    link.addEventListener('click', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      openEvent(item.id, link);
    });
    caption.append(link);
    if (photo && item.image_credit) {
      const credit = element('small', '', 'Imagen: ' + item.image_credit);
      photo.addEventListener('error', () => credit.remove(), {once: true});
      caption.append(credit);
    }
    slide.append(art, caption);
    return slide;
  });
  viewport.replaceChildren(...slides);

  function updatePosition() {
    $('hero-position').textContent = (index + 1) + ' / ' + slides.length;
    slides.forEach((slide, n) => {
      slide.querySelector('a').tabIndex = n === index ? 0 : -1;
      slide.inert = n !== index;
    });
  }

  function updatePlayback() {
    toggle.textContent = paused ? 'Reproducir' : 'Pausar';
    toggle.setAttribute('aria-label', paused ? 'Reproducir carrusel' : 'Pausar carrusel');
  }

  function goTo(next) {
    index = (next + slides.length) % slides.length;
    const instant = reducedMotion.matches || document.documentElement.classList.contains('reduce-motion');
    viewport.scrollTo({left: index * viewport.clientWidth, behavior: instant ? 'instant' : 'smooth'});
    updatePosition();
  }

  function manualStep(step) {
    paused = true;
    updatePlayback();
    goTo(index + step);
  }

  updatePosition();
  if (slides.length === 1) return;
  $('hero-controls').hidden = false;
  viewport.tabIndex = 0;
  updatePlayback();

  $('hero-prev').addEventListener('click', () => manualStep(-1));
  $('hero-next').addEventListener('click', () => manualStep(1));
  let timer;
  function schedule() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (!paused && !hover && !document.hidden && !viewport.contains(document.activeElement) &&
          root.getBoundingClientRect().bottom > 0 && root.getBoundingClientRect().top < innerHeight) {
        goTo(index + 1);
      }
    }, rotationMs);
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    updatePlayback();
    schedule();
  });
  viewport.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') hover = true; });
  viewport.addEventListener('pointerleave', () => { hover = false; });
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      paused = true;
      updatePlayback();
    }
  });
  viewport.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    viewport.focus({preventScroll: true});
    manualStep(event.key === 'ArrowLeft' ? -1 : 1);
  });
  viewport.addEventListener('scrollend', () => {
    index = Math.min(slides.length - 1, Math.round(viewport.scrollLeft / viewport.clientWidth));
    updatePosition();
  });
  const pauseReducedMotion = () => {
    if (reducedMotion.matches || document.documentElement.classList.contains('reduce-motion')) {
      paused = true;
      updatePlayback();
    }
  };
  reducedMotion.addEventListener('change', pauseReducedMotion);
  $('reduce-motion').addEventListener('change', pauseReducedMotion);
  $('reset-access').addEventListener('click', pauseReducedMotion);
  new ResizeObserver(() => viewport.scrollTo({left: index * viewport.clientWidth, behavior: 'instant'})).observe(viewport);
  schedule();
}

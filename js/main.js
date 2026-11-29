const briefForm = document.querySelector('#brief');
const statusMessage = document.querySelector('#status');

briefForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = new FormData(briefForm);
  const scope = fields.get('scope').trim();
  const location = fields.get('location').trim();
  if (!location || !scope) {
    statusMessage.textContent = 'Enter the project location and project or equipment requirements.';
    briefForm.elements[location ? 'scope' : 'location'].focus();
    return;
  }

  const brief = [
    'AMES Solar Project Brief',
    '',
    'Service needed: ' + fields.get('service'),
    'Project type: ' + fields.get('type'),
    'Project location: ' + location,
    'Planned capacity: ' + (fields.get('capacity').trim() || 'To be confirmed'),
    '',
    'Project or equipment requirements',
    scope,
  ].join('\n');
  const url = URL.createObjectURL(new Blob([brief], { type: 'text/plain;charset=utf-8' }));
  const download = document.createElement('a');
  download.href = url;
  download.download = 'AMES-Solar-Project-Brief.txt';
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  statusMessage.textContent = 'Your brief is ready to share.';
});

const mobileMenu = document.querySelector('.mobile-nav');
mobileMenu.addEventListener('click', (event) => {
  if (event.target.closest('a')) mobileMenu.open = false;
});
mobileMenu.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-service]');
  if (!link) return;
  briefForm.elements.namedItem('service').value = link.dataset.service;
  briefForm.elements.namedItem('type').value = link.dataset.project || '';
});

function initializeCarousel(carousel) {
  const track = carousel.querySelector('.card-track');
  const arrows = carousel.querySelectorAll('.carousel-arrow');
  const originals = Array.from(track.children);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let rotating = !reducedMotion.matches;
  let mouseOver = false;
  let onscreen = false;
  let settleTimer;
  let cycle = 0;
  let lastMove = 0;

  function cloneCards() {
    return originals.map((card) => {
      const copy = card.cloneNode(true);
      for (const link of copy.querySelectorAll('a')) link.tabIndex = -1;
      copy.setAttribute('aria-hidden', 'true');
      return copy;
    });
  }

  track.prepend(...cloneCards());
  track.append(...cloneCards());
  carousel.classList.add('is-looping');
  for (const arrow of arrows) arrow.hidden = false;
  track.tabIndex = 0;
  track.setAttribute('role', 'region');
  track.setAttribute('aria-label', carousel.getAttribute('aria-label'));

  function cardWidth() {
    return originals[1].offsetLeft - originals[0].offsetLeft;
  }

  function wrapPosition() {
    const start = originals[0].offsetLeft;
    const position = track.scrollLeft;
    if (position < start - 2) track.scrollLeft = position + cycle;
    if (position >= start + cycle - 2) track.scrollLeft = position - cycle;
  }

  function measureCards() {
    const first = originals[0];
    const nextCopy = track.children[originals.length * 2];
    const oldCycle = cycle;
    cycle = nextCopy.offsetLeft - first.offsetLeft;
    const index = oldCycle ? Math.round(track.scrollLeft / oldCycle * originals.length) % originals.length : 0;
    track.scrollLeft = first.offsetLeft + cardWidth() * index;
  }

  function moveCard(direction) {
    lastMove = performance.now();
    track.scrollTo({
      left: track.scrollLeft + direction * cardWidth(),
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  }

  measureCards();
  new ResizeObserver(measureCards).observe(track);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !onscreen) lastMove = performance.now();
    onscreen = entry.isIntersecting;
  }).observe(carousel);

  track.addEventListener('scroll', () => {
    lastMove = performance.now();
    clearTimeout(settleTimer);
    settleTimer = setTimeout(wrapPosition, 115);
  }, { passive: true });

  for (const button of carousel.querySelectorAll('[data-slide]')) {
    button.addEventListener('click', () => moveCard(Number(button.dataset.slide)));
  }

  track.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      moveCard(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) rotating = false;
  });
  carousel.addEventListener('pointerenter', (event) => {
    mouseOver = event.pointerType === 'mouse';
  });
  carousel.addEventListener('pointerleave', () => {
    mouseOver = false;
  });
  setInterval(() => {
    if (rotating && onscreen && !mouseOver && !carousel.contains(document.activeElement)
      && !document.hidden && performance.now() - lastMove >= 4500) moveCard(1);
  }, 1000);
}

for (const carousel of document.querySelectorAll('.card-carousel')) initializeCarousel(carousel);

const siteHeader = document.querySelector('.header');
if (siteHeader) {
  const syncHeaderScroll = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
  syncHeaderScroll();
  window.addEventListener('scroll', syncHeaderScroll, { passive: true });
}

const revealSelector = [
  '.section-intro',
  '.about-copy',
  '.profile-highlights',
  '.solution-card',
  '.service',
  '.bess-media',
  '.bess-cap-card',
  '.bess-scope-card',
  '.feature-item',
  '.features-visual',
  '.stats-banner',
  '.projects-top',
  '.approach-head',
  '.steps li',
  '.career-panel',
  '.enquiry-copy',
  '#brief',
].join(', ');

const revealTargets = Array.from(document.querySelectorAll(revealSelector));
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReduced && 'IntersectionObserver' in window && revealTargets.length) {
  const staggerGroups = new Map();
  for (const el of revealTargets) {
    el.classList.add('reveal');
    const parent = el.parentElement;
    const count = staggerGroups.get(parent) || 0;
    el.style.setProperty('--reveal-delay', `${Math.min(count * 70, 280)}ms`);
    staggerGroups.set(parent, count + 1);
  }

  const revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

  for (const el of revealTargets) {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.classList.add('is-visible');
    } else {
      revealObserver.observe(el);
    }
  }
}

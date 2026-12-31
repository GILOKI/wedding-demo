const cover = document.querySelector('#invitation-cover');
const heroScene = document.querySelector('.hero-scene');
const heroStage = document.querySelector('.hero-stage');
const heroPrints = document.querySelector('.hero-prints');
const venue = document.querySelector('[data-venue]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value) => Math.max(0, Math.min(1, value));
const smoothstep = (value) => value * value * (3 - 2 * value);

if (cover.showModal && !location.hash && window.scrollY < 32) {
  cover.showModal();
  const button = cover.querySelector('button');
  cover.addEventListener('click', async () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    button.setAttribute('aria-disabled', 'true');

    if (!reducedMotion.matches && cover.animate) {
      const exit = cover.animate(
        [{ transform: 'translateY(0)' }, { transform: 'translateY(-101%)' }],
        { duration: 840, easing: 'cubic-bezier(.76, 0, .24, 1)', fill: 'forwards' },
      );
      await exit.finished;
      cover.close();
      exit.cancel();
    } else {
      cover.close();
    }
  });
  cover.addEventListener('close', () => {
    document.querySelector('#couple').focus({ preventScroll: true });
    if (!reducedMotion.matches && heroStage.animate) {
      heroStage.querySelector('.hero').animate(
        [{ opacity: .7, translate: '0 .85rem' }, { opacity: 1, translate: '0 0' }],
        { duration: 630, easing: 'cubic-bezier(.22, 1, .36, 1)' },
      );
    }
  });
}

const revealTargets = document.querySelectorAll('[data-reveal]');
const observer = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('revealed');
    observer.unobserve(entry.target);
  }
}, { threshold: .12 }) : null;

const prints = [...heroPrints.children];
let pendingFrame = 0;

function render() {
  pendingFrame = 0;
  document.body.classList.toggle('scrolled', window.scrollY > 30);
  if (reducedMotion.matches) return;

  const scene = heroScene.getBoundingClientRect();
  const stage = heroStage.getBoundingClientRect();
  const progress = clamp((stage.top - scene.top) / Math.max(1, scene.height - stage.height));
  const collapse = smoothstep(clamp(progress / .68));
  const mobile = stage.width <= 700;
  const titleOpacity = 1 - smoothstep(clamp(progress / .32));
  heroStage.style.setProperty('--title-opacity', titleOpacity);
  heroStage.style.setProperty('--title-visibility', titleOpacity === 0 ? 'hidden' : 'visible');
  heroStage.style.setProperty('--title-offset', `${-collapse * 24}px`);
  const finalSide = Math.min(stage.width * (mobile ? .76 : .42), stage.height * (mobile ? .46 : .74));
  const tileWidth = mobile
    ? Math.max(24, (finalSide - 8) / 2)
    : Math.max(24, Math.min(finalSide * .48, (stage.width - finalSide) / 2 - 16));
  heroStage.style.setProperty('--collage-side', `${finalSide}px`);
  heroStage.style.setProperty('--collage-tile', `${tileWidth}px`);
  heroStage.style.setProperty('--hero-width', `${stage.width + (finalSide - stage.width) * collapse}px`);
  heroStage.style.setProperty('--hero-height', `${stage.height + (finalSide - stage.height) * collapse}px`);
  heroStage.style.setProperty('--hero-scale', 1);
  heroStage.style.setProperty('--hero-x', '0px');
  heroStage.style.setProperty('--hero-y', '0px');
  heroStage.style.setProperty('--hero-tilt', '0deg');

  for (const [index, print] of prints.entries()) {
    const reveal = smoothstep(clamp((progress - .05 - index * .025) / .48));
    const direction = index < 2 ? -1 : 1;
    print.style.setProperty('--print-opacity', reveal);
    print.style.setProperty('--print-x', `${direction * (1 - reveal) * stage.width * .23}px`);
    print.style.setProperty('--print-y', `${(index % 2 ? 1 : -1) * (1 - reveal) * 70}px`);
  }


  const venueFrame = venue.getBoundingClientRect();
  const venueProgress = clamp((window.innerHeight - venueFrame.top) / (window.innerHeight + venueFrame.height));
  venue.style.setProperty('--venue-shift', `${(venueProgress - .5) * 12}%`);
}

function requestRender() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(render);
}

function updateMotionPreference() {
  const enabled = !reducedMotion.matches;
  document.body.classList.toggle('motion-enabled', enabled);
  heroPrints.hidden = !enabled;
  for (const target of revealTargets) {
    if (enabled && observer) observer.observe(target);
    else {
      observer?.unobserve(target);
      target.classList.add('revealed');
    }
  }
  if (!enabled) {
    heroStage.removeAttribute('style');
    venue.removeAttribute('style');
  }
  requestRender();
}

reducedMotion.addEventListener('change', updateMotionPreference);
window.addEventListener('scroll', requestRender, { passive: true });
window.addEventListener('resize', requestRender);
window.addEventListener('pageshow', requestRender);
updateMotionPreference();

const album = document.querySelector('#album');
const albumUploadUrl = album.dataset.uploadUrl.trim();
if (albumUploadUrl) {
  try {
    const url = new URL(albumUploadUrl);
    if (url.protocol === 'https:' && url.hostname === 'drive.google.com') {
      const uploadLink = album.querySelector('.album-upload');
      uploadLink.href = url.href;
      uploadLink.hidden = false;
      album.querySelector('.album-pending').hidden = true;
    }
  } catch {
    // Leave the placeholder visible until a valid Google Drive link is provided.
  }
}

const countdown = document.querySelector('.countdown');
const weddingDate = Date.parse(countdown.dataset.target);
if (Number.isFinite(weddingDate)) {
  const units = Object.entries({ days: 86400, hours: 3600, minutes: 60, seconds: 1 });
  const fields = units.map(([unit, size]) => [countdown.querySelector(`[data-unit="${unit}"]`), size]);
  const updateCountdown = () => {
    let remaining = Math.max(0, Math.ceil((weddingDate - Date.now()) / 1000));
    for (const [field, size] of fields) {
      const value = Math.floor(remaining / size);
      field.textContent = size === 86400 ? String(value) : String(value).padStart(2, '0');
      remaining %= size;
    }
  };
  updateCountdown();
  countdown.hidden = false;
  if (weddingDate > Date.now()) {
    const timer = setInterval(() => {
      updateCountdown();
      if (Date.now() >= weddingDate) clearInterval(timer);
    }, 1000);
  }
}

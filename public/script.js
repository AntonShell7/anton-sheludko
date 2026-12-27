// Navigation and small enhancements. All content and links work without scripts.
document.documentElement.classList.add('js');
const header = document.querySelector('#site-header');
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-nav');
menuButton.hidden = false;
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});

header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) closeMenu();
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const slides = Array.from(document.querySelectorAll('main .slide'));
// A single arrow press should also turn the page on browsers that scroll it
// by just a few pixels. Leave tall slides, controls and dialogs to the browser.
document.addEventListener('keydown', event => {
  const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
  if (!direction || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (reducedMotion.matches || event.target !== document.body || document.querySelector('dialog[open]')) return;
  const index = slides.findIndex(slide => {
    const rect = slide.getBoundingClientRect();
    return Math.abs(direction > 0 ? rect.bottom - innerHeight : rect.top) < 3;
  });
  if (index < 0 || !slides[index + direction]) return;
  event.preventDefault();
  slides[index + direction].scrollIntoView({ block:direction > 0 ? 'start' : 'end', behavior:'smooth' });
});

// Native scroll snap handles wheels, trackpads and touch. A viewport resize can
// interrupt it. Only correct a seam between two slides, never a long slide.
let settleTimer;
function settleAfterResize() {
  clearTimeout(settleTimer);
  const y = scrollY;
  settleTimer = setTimeout(() => {
    if (reducedMotion.matches || window.visualViewport?.scale > 1 || document.querySelector('dialog[open]')) return;
    if (scrollY !== y) return settleAfterResize();
    const height = document.documentElement.clientHeight;
    for (const slide of slides) {
      const top = slide.getBoundingClientRect().top;
      if (top > 1 && top < height - 1) {
        window.scrollBy({top:top < height / 2 ? top : top - height, behavior:'smooth'});
        break;
      }
    }
  }, 180);
}
window.addEventListener('resize', settleAfterResize);
document.addEventListener('scrollend', settleAfterResize);

const sectionIds = { teams:'hockey', move:'hockey' };
const cover = slides[0];
const coverLight = cover.querySelector('.light');
const coverType = cover.querySelector('.cover-type');
const period = cover.querySelector('.period');
const byline = cover.querySelector('.byline');
const about = document.querySelector('#about');
let currentSection;
let scrollScheduled = false;

function updateNavigation() {
  scrollScheduled = false;
  const height = innerHeight;
  const positions = slides.map(slide => slide.getBoundingClientRect().top);
  const index = positions.findLastIndex(top => top <= height * .47);
  const active = slides[index]?.id || 'top';
  const location = sectionIds[active] || active;
  header.classList.toggle('is-scrolled', scrollY > height * .48);
  if (location !== currentSection) {
    currentSection = location;
    navigation.querySelectorAll('a').forEach(link => {
      if (link.hash === '#' + location) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  if (reducedMotion.matches || scrollY > height * 2) return;
  const distance = Math.min(height, Math.max(0, -positions[0]));
  const t = Math.max(0, Math.min(1, (distance / height - .12) / .63));
  cover.style.setProperty('--opacity', 1 - t * t * (3 - 2 * t));
  coverLight.style.setProperty('--drift', distance * .13 + 'px');
  coverType.style.setProperty('--drift', -distance * .09 + 'px');
  period.style.setProperty('--drift', -distance * .1 + 'px');
  byline.style.setProperty('--drift', -distance * .22 + 'px');
  // The portrait arrives first, followed by its title and the profile links.
  about.style.setProperty('--entrance', Math.max(0, positions[1]) * .22 + 'px');
}
function scheduleNavigation() {
  if (scrollScheduled) return;
  scrollScheduled = true;
  requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll', scheduleNavigation, { passive:true });
window.addEventListener('resize', scheduleNavigation);
reducedMotion.addEventListener('change', scheduleNavigation);
window.addEventListener('load', updateNavigation);
updateNavigation();
document.querySelector('#current-year').textContent = new Date().getFullYear();

// Reveal individual elements just once. The original content is visible without JS.
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const reveals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (entry.boundingClientRect.top > 0) entry.target.classList.add('reveal');
      reveals.unobserve(entry.target);
    }
  }, { threshold:.03 });
  document.querySelectorAll('[data-rise]').forEach(element => reveals.observe(element));
}

const projectDialog = document.querySelector('#project-dialog');
const caseBody = projectDialog.querySelector('.case-body');
if (typeof projectDialog.showModal === 'function') {
  document.querySelectorAll('[data-project]').forEach(link => {
    const details = document.getElementById(link.dataset.project);
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      caseBody.append(details);
      projectDialog.setAttribute('aria-labelledby', details.querySelector('h3').id);
      projectDialog.showModal();
      caseBody.scrollTop = 0;
      projectDialog.addEventListener('close', () => {
        link.closest('.sheet').append(details);
      }, { once:true });
    });
  });
  projectDialog.addEventListener('click', event => {
    if (event.target === projectDialog) projectDialog.close();
  });
}

// On narrow screens each photo strip has native horizontal scrolling and buttons.
document.querySelectorAll('[data-rail]').forEach(rail => {
  const cards = Array.from(rail.children);
  const controls = rail.nextElementSibling;
  const [back, next] = controls.querySelectorAll('button');
  const label = controls.querySelector('span');
  let active = 0;
  function refresh() {
    const origin = cards[0].offsetLeft + rail.scrollLeft;
    const offsets = cards.map(card => Math.abs(card.offsetLeft - origin));
    active = offsets.indexOf(Math.min(...offsets));
    back.disabled = active === 0;
    next.disabled = active === cards.length - 1;
    const current = (active + 1) + ' / ' + cards.length;
    if (label.textContent !== current) label.textContent = current;
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const card = cards[active + Number(button.dataset.step)];
    if (card) rail.scrollTo({ left:card.offsetLeft - cards[0].offsetLeft, behavior:reducedMotion.matches ? 'instant' : 'smooth' });
  });
  rail.addEventListener('scroll', refresh, { passive:true });
  window.addEventListener('resize', refresh);
  refresh();
});

// Keep the rink sequence chronological. Personal photos and the move have their own viewers.
const photoDialog = document.querySelector('#photo-dialog');
const photoCaption = photoDialog.querySelector('.photo-caption');
const photoStage = photoDialog.querySelector('.photo-stage');
const photoControls = photoDialog.querySelector('.photo-controls');
const albums = new Map();
let photos = [];
let photoIndex = 0;

function displayPhoto(index, direction = 0) {
  photoIndex = (index + photos.length) % photos.length;
  const frame = photos[photoIndex];
  const image = frame.querySelector('img[alt]:not([alt=""])');
  // Keep the portrait lighting and the restored corners of the rink photos when enlarged.
  const source = frame.querySelector('.rink') || (frame.matches('.portrait,.memory-photo,.childhood-photo') ? frame : image);
  const content = source.cloneNode(true);
  content.removeAttribute('data-album');
  content.querySelectorAll('button,.photo-age').forEach(element => element.remove());
  if (content.tagName === 'IMG') content.loading = 'eager';
  content.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
  photoStage.style.setProperty('--direction', (direction * 20) + 'px');
  if (direction && !reducedMotion.matches) {
    const leaving = photoStage.lastElementChild;
    leaving.setAttribute('aria-hidden', 'true');
    const fade = leaving.animate([{ opacity:1 }, { opacity:0, translate:(-direction * 18) + 'px' }], {
      duration:300, easing:'ease-out', fill:'forwards'
    });
    fade.onfinish = () => leaving.remove();
    photoStage.append(content);
  } else {
    photoStage.replaceChildren(content);
  }
  photoControls.classList.toggle('single', photos.length === 1);
  photoCaption.textContent = frame.dataset.caption;
}
function stepPhoto(direction) {
  if (photos.length > 1) displayPhoto(photoIndex + direction, direction);
}
if (typeof photoDialog.showModal === 'function') {
  for (const frame of document.querySelectorAll('[data-album]')) {
    const key = frame.dataset.album;
    if (!albums.has(key)) albums.set(key, []);
    const group = albums.get(key);
    group.push(frame);
    const zoom = document.createElement('button');
    zoom.className = 'zoom-photo';
    zoom.type = 'button';
    zoom.setAttribute('aria-label', 'Enlarge photo — ' + frame.dataset.caption);
    zoom.setAttribute('aria-haspopup', 'dialog');
    zoom.addEventListener('click', () => {
      photos = group;
      displayPhoto(photos.indexOf(frame));
      photoDialog.showModal();
    });
    frame.append(zoom);
  }
  albums.get('ice')?.sort((a,b) => Number(a.dataset.order) - Number(b.dataset.order));
  photoDialog.querySelector('.close-photo').addEventListener('click', () => photoDialog.close());
  photoControls.querySelector('button:first-child').addEventListener('click', () => stepPhoto(-1));
  photoControls.querySelector('button:last-child').addEventListener('click', () => stepPhoto(1));
  photoDialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') stepPhoto(-1);
    if (event.key === 'ArrowRight') stepPhoto(1);
  });
  let touchStart;
  photoStage.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive:true });
  photoStage.addEventListener('touchend', event => {
    if (!touchStart || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.6)) stepPhoto(dx < 0 ? 1 : -1);
    touchStart = null;
  }, { passive:true });
  photoDialog.addEventListener('close', () => photoStage.replaceChildren());
}


// Keep the full archive in the page for browsers without dialog support.
const archive = document.querySelector('#achievements-content');
const folderLinks = [...archive.querySelectorAll('[data-collection-toggle]')];
const collectionPanels = [...archive.querySelectorAll('[data-collection-panel]')];
const collectionDialog = document.querySelector('#collection-dialog');
const certificateDialog = document.querySelector('#certificate-dialog');
let activeCollection;
let collectionTrigger;
let documentTrigger;
function syncDocumentLock() {
  document.body.classList.toggle('document-open', collectionDialog.open || certificateDialog.open);
}
function selectDocumentLanguage(panel, language, focus = false) {
  panel.querySelectorAll('[data-document-language-tab]').forEach(tab => {
    const active = tab.dataset.documentLanguageTab === language;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active && focus) tab.focus({ preventScroll:true });
  });
  panel.querySelectorAll('[data-document-language-panel]').forEach(list => {
    list.hidden = list.dataset.documentLanguagePanel !== language;
  });
  panel.querySelector('.collection-documents').scrollTop = 0;
}
function openCollection(key, trigger) {
  const panel = collectionPanels.find(item => item.dataset.collectionPanel === key);
  if (!panel) return;
  activeCollection = panel;
  collectionTrigger = trigger;
  panel.hidden = false;
  collectionDialog.append(panel);
  collectionDialog.setAttribute('aria-labelledby', panel.id + '-title');
  const firstLanguage = panel.querySelector('[data-document-language-tab]:not(:disabled)');
  selectDocumentLanguage(panel, firstLanguage.dataset.documentLanguageTab);
  folderLinks.forEach(link => link.setAttribute('aria-expanded', String(link === trigger)));
  collectionDialog.showModal();
  syncDocumentLock();
  panel.querySelector('[data-close-collection]').focus({ preventScroll:true });
}
if (typeof collectionDialog.showModal === 'function') {
  folderLinks.forEach(link => {
    link.setAttribute('role', 'button');
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', 'collection-dialog');
    link.setAttribute('aria-expanded', 'false');
    link.addEventListener('keydown', event => {
      if (event.key === ' ') { event.preventDefault(); link.click(); }
    });
  });
  collectionPanels.forEach(panel => {
    panel.hidden = true;
    panel.querySelector('[data-close-collection]').hidden = false;
    panel.querySelector('[data-language-tabs]').hidden = false;
    panel.querySelectorAll('[data-document-language-panel]').forEach(list => {
      list.setAttribute('role', 'tabpanel');
      list.setAttribute('aria-labelledby', list.id + '-tab');
      list.querySelector('.archive-language-heading').hidden = true;
    });
  });
  archive.addEventListener('click', event => {
    const folder = event.target.closest('[data-collection-toggle]');
    if (!folder || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openCollection(folder.dataset.collectionToggle, folder);
  });
  collectionDialog.addEventListener('close', () => {
    if (activeCollection) {
      activeCollection.hidden = true;
      archive.append(activeCollection);
      activeCollection = null;
    }
    folderLinks.forEach(link => link.setAttribute('aria-expanded', 'false'));
    syncDocumentLock();
    collectionTrigger?.focus({ preventScroll:true });
  });
  collectionDialog.addEventListener('click', event => {
    if (event.target.closest('[data-close-collection]')) collectionDialog.close();
    const tab = event.target.closest('[data-document-language-tab]');
    if (tab && !tab.disabled) selectDocumentLanguage(activeCollection, tab.dataset.documentLanguageTab);
  });
  collectionDialog.addEventListener('keydown', event => {
    const tab = event.target.closest('[data-document-language-tab]');
    if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...activeCollection.querySelectorAll('[data-document-language-tab]:not(:disabled)')];
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    selectDocumentLanguage(activeCollection, tabs[index].dataset.documentLanguageTab, true);
  });
  if (location.hash.startsWith('#awards-')) {
    const key = location.hash.slice(8);
    openCollection(key, folderLinks.find(link => link.dataset.collectionToggle === key));
  }
}

// The collection already shows large pages. A second dialog is optional zoom.
function enlargeDocument(event) {
  const link = event.target.closest('a[data-certificate-preview]');
  if (!link || typeof certificateDialog.showModal !== 'function' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  documentTrigger = link;
  document.querySelector('#certificate-dialog-title').textContent = link.dataset.documentTitle;
  document.querySelector('#certificate-dialog-language').textContent = link.dataset.documentLanguage || 'Document preview';
  const image = document.querySelector('#certificate-dialog-image');
  image.src = link.dataset.certificatePreview;
  image.alt = link.dataset.documentTitle + ' — full document preview';
  document.querySelector('#certificate-download').href = link.href;
  certificateDialog.showModal();
  syncDocumentLock();
}
archive.addEventListener('click', enlargeDocument);
collectionDialog.addEventListener('click', enlargeDocument);
certificateDialog.addEventListener('close', () => {
  syncDocumentLock();
  document.querySelector('#certificate-dialog-image').removeAttribute('src');
  documentTrigger?.focus({ preventScroll:true });
});
for (const dialog of [collectionDialog, certificateDialog]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

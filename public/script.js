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

const slides = Array.from(document.querySelectorAll('.slide'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sectionIds = { eaglish:'projects', showcase:'projects', det:'projects', teams:'hockey', move:'hockey', recognition:'achievements' };
const layers = Array.from(document.querySelectorAll('.cover,.chapter,.about,.showcase'), slide => ({
  slide,
  light:slide.querySelector('.light'),
  title:slide.querySelector('.display,.device'),
  period:slide.querySelector('.period'),
  credit:slide.querySelector('.byline')
}));
let currentSection;
let scrollScheduled = false;

function updateNavigation() {
  scrollScheduled = false;
  const height = innerHeight;
  const positions = slides.map(slide => slide.getBoundingClientRect());
  let active = 'top';
  slides.forEach((slide, i) => {
    if (positions[i].top <= height * .47 && slide.id) active = sectionIds[slide.id] || slide.id;
  });
  header.classList.toggle('is-scrolled', scrollY > height * .48);
  if (active !== currentSection) {
    currentSection = active;
    navigation.querySelectorAll('a').forEach(link => {
      if (link.hash === '#' + active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  if (reducedMotion.matches) return;
  // The text travels ahead of its light as the next screen comes up.
  for (const {slide, light, title, period, credit} of layers) {
    const { top, bottom } = positions[slides.indexOf(slide)];
    const offset = Math.max(-height, Math.min(height, top));
    if (bottom < -height || top > height * 2) continue;
    light.style.setProperty('--drift', -offset * .25 + 'px');
    title?.style.setProperty('--drift', offset * .16 + 'px');
    period?.style.setProperty('--drift', offset * .21 + 'px');
    credit?.style.setProperty('--drift', offset * .49 + 'px');
    slide.style.setProperty('--opacity', Math.min(1, Math.max(0, 1.33 - Math.abs(offset / height) * 2.45)));
  }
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

if ('IntersectionObserver' in window) {
  const reveals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.boundingClientRect.top > 0) entry.target.classList.add('entering');
      if (!entry.isIntersecting) entry.target.classList.remove('entering');
    }
  }, { rootMargin:'0px 0px -14% 0px' });
  slides.slice(1).forEach(slide => reveals.observe(slide));
}

// Open original photographs without overlays. Keep the two restored rink corners.
const photoDialog = document.querySelector('#photo-dialog');
const photos = Array.from(document.querySelectorAll('.portrait-photo,.move figure,.moment-image'));
const photoCaption = photoDialog.querySelector('.photo-caption');
const photoStage = photoDialog.querySelector('.photo-stage');
let photoIndex = 0;
function pictureIn(frame) {
  return frame.querySelector('img[alt]:not([alt=""])');
}
function displayPhoto(index) {
  photoIndex = (index + photos.length) % photos.length;
  const frame = photos[photoIndex];
  const image = pictureIn(frame);
  const withRepair = frame.querySelector('.photo-repair,.childhood-original');
  const content = withRepair ? frame.cloneNode(true) : image.cloneNode();
  content.querySelectorAll('button,.photo-age,.moment-copy').forEach(element => element.remove());
  if (content.tagName === 'IMG') content.loading = 'eager';
  content.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
  photoStage.replaceChildren(content);
  photoCaption.textContent = frame.querySelector('blockquote')?.innerText.replaceAll('\n', ' ') ||
    frame.closest('.gallery-item')?.querySelector('h3')?.textContent || 'Moving to Saint Petersburg';
}
if (typeof photoDialog.showModal === 'function') {
  photos.forEach((frame, i) => {
    const zoom = document.createElement('button');
    zoom.className = 'zoom-photo';
    zoom.type = 'button';
    zoom.setAttribute('aria-label', 'Enlarge photo — ' + pictureIn(frame).alt);
    zoom.setAttribute('aria-haspopup', 'dialog');
    zoom.addEventListener('click', () => {
      displayPhoto(i);
      photoDialog.showModal();
    });
    frame.append(zoom);
  });
  photoDialog.querySelector('.close-photo').addEventListener('click', () => photoDialog.close());
  photoDialog.querySelector('.photo-controls button:first-child').addEventListener('click', () => displayPhoto(photoIndex - 1));
  photoDialog.querySelector('.photo-controls button:last-child').addEventListener('click', () => displayPhoto(photoIndex + 1));
  photoDialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') displayPhoto(photoIndex - 1);
    if (event.key === 'ArrowRight') displayPhoto(photoIndex + 1);
  });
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

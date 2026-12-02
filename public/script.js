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
window.matchMedia('(min-width: 801px)').addEventListener('change', closeMenu);

const sections = [...document.querySelectorAll('main section[id]')];
let currentSection = '';
let scrollScheduled = false;
function updateNavigation() {
  scrollScheduled = false;
  header.classList.toggle('is-scrolled', window.scrollY > 35);
  let active = '';
  sections.forEach(section => {
    if (section.getBoundingClientRect().top <= 180) active = section.id;
  });
  if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3) active = 'contact';
  if (active === currentSection) return;
  currentSection = active;
  navigation.querySelectorAll('a').forEach(link => {
    if (link.hash === '#' + active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function scheduleNavigation() {
  if (scrollScheduled) return;
  scrollScheduled = true;
  requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll', scheduleNavigation, { passive:true });
window.addEventListener('resize', scheduleNavigation);
window.addEventListener('load', updateNavigation);
updateNavigation();
document.querySelector('#current-year').textContent = new Date().getFullYear();

// A slight rise on entry, without making any text invisible while waiting.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold:0.08 });
  document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
}

// Folder links still lead to complete document lists when JavaScript is off.
const archive = document.querySelector('#achievements-content');
const folderLinks = [...archive.querySelectorAll('[data-collection-toggle]')];
const collectionPanels = [...archive.querySelectorAll('[data-collection-panel]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function selectDocumentLanguage(panel, language, focus = false) {
  panel.querySelectorAll('[data-document-language-tab]').forEach(tab => {
    const active = tab.dataset.documentLanguageTab === language;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active && focus) tab.focus();
  });
  panel.querySelectorAll('[data-document-language-panel]').forEach(list => {
    list.hidden = list.dataset.documentLanguagePanel !== language;
  });
}
function selectCollection(key, scroll = false) {
  folderLinks.forEach(link => link.setAttribute('aria-expanded', String(link.dataset.collectionToggle === key)));
  collectionPanels.forEach(panel => { panel.hidden = panel.dataset.collectionPanel !== key; });
  const panel = collectionPanels.find(item => item.dataset.collectionPanel === key);
  if (panel && scroll) panel.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}
folderLinks.forEach(link => {
  link.setAttribute('role', 'button');
  link.setAttribute('aria-controls', link.hash.slice(1));
  link.setAttribute('aria-expanded', 'false');
  link.addEventListener('keydown', event => {
    if (event.key === ' ') { event.preventDefault(); link.click(); }
  });
});
collectionPanels.forEach(panel => {
  panel.querySelector('[data-close-collection]').hidden = false;
  panel.querySelector('[data-language-tabs]').hidden = false;
  panel.querySelectorAll('[data-document-language-panel]').forEach(list => {
    list.setAttribute('role', 'tabpanel');
    list.setAttribute('aria-labelledby', list.id + '-tab');
    list.querySelector('.archive-language-heading').hidden = true;
  });
  const firstLanguage = panel.querySelector('[data-document-language-tab]:not(:disabled)');
  selectDocumentLanguage(panel, firstLanguage.dataset.documentLanguageTab);
});
selectCollection(location.hash.startsWith('#awards-') ? location.hash.slice(8) : '');
archive.addEventListener('click', event => {
  const folder = event.target.closest('[data-collection-toggle]');
  if (folder && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    selectCollection(folder.getAttribute('aria-expanded') === 'true' ? '' : folder.dataset.collectionToggle, true);
  }
  const close = event.target.closest('[data-close-collection]');
  if (close) {
    const key = close.closest('[data-collection-panel]').dataset.collectionPanel;
    selectCollection('');
    folderLinks.find(link => link.dataset.collectionToggle === key)?.focus();
  }
  const tab = event.target.closest('[data-document-language-tab]');
  if (tab && !tab.disabled) selectDocumentLanguage(tab.closest('[data-collection-panel]'), tab.dataset.documentLanguageTab);
});
archive.addEventListener('keydown', event => {
  const tab = event.target.closest('[data-document-language-tab]');
  if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const panel = tab.closest('[data-collection-panel]');
  const tabs = [...panel.querySelectorAll('[data-document-language-tab]:not(:disabled)')];
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
  selectDocumentLanguage(panel, tabs[index].dataset.documentLanguageTab, true);
});

const certificateDialog = document.querySelector('#certificate-dialog');
let documentTrigger;
document.querySelector('#achievements-content').addEventListener('click', event => {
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
  document.body.classList.add('document-open');
});
certificateDialog.addEventListener('close', () => {
  document.body.classList.remove('document-open');
  document.querySelector('#certificate-dialog-image').removeAttribute('src');
  documentTrigger?.focus({ preventScroll:true });
});
certificateDialog.addEventListener('click', event => {
  if (event.target !== certificateDialog) return;
  const bounds = certificateDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) certificateDialog.close();
});

import { COLLECTIONS, LANGUAGE_LABELS, achievementCategory, achievementLanguage } from './achievement-meta.mjs';
import { compareAchievements, collectionCovers } from './award-presentation.mjs';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
const preview = record => record.preview ? `/previews/${record.id}` : record.file?.type?.startsWith('image/') ? `/files/${record.id}` : '';
const number = n => String(n).padStart(2, '0');

function renderDocument(record, index, list) {
  const title = escape(record.title), image = preview(record), language = escape(LANGUAGE_LABELS[achievementLanguage(record)]);
  const paper = image ? `<a class="archive-document-preview" href="/files/${record.id}" data-certificate-preview="${image}" data-document-title="${title}" data-document-language="${language}" aria-label="Enlarge ${title}, ${language}"><img src="${image}" alt="${title} — ${language} certificate" loading="lazy" decoding="async"><span class="archive-enlarge" aria-hidden="true">View full size ↗</span></a>` : '<div class="archive-document-preview archive-document-unavailable"><span>PDF</span></div>';
  const download = record.file ? `<a class="archive-download" href="/files/${record.id}" download aria-label="Download ${title}, ${language}">Download document ${arrow}</a>` : '';
  const source = record.proofUrl ? `<a class="archive-source" href="${escape(record.proofUrl)}" target="_blank" rel="noopener noreferrer">Official source<span class="sr-only"> for ${title} (opens in a new tab)</span> ↗</a>` : '';
  return `<li><article class="archive-document" data-reveal>${paper}<div class="archive-document-copy"><p class="archive-document-position">${number(index + 1)} <span>/ ${number(list.length)}</span></p><p class="archive-document-meta">${record.year}<span aria-hidden="true">·</span>${language}</p><h4 class="archive-document-title">${title}</h4>${record.organizer ? `<p class="archive-document-organizer">${escape(record.organizer)}</p>` : ''}${record.description ? `<p class="archive-document-description">${escape(record.description)}</p>` : ''}<div class="archive-document-links">${download}${source}</div></div></article></li>`;
}

export function renderAchievements(records) {
  if (!records.length) return null;
  const groups = COLLECTIONS.map((group, index) => {
    const items = records.filter(record => achievementCategory(record) === group.category).sort(compareAchievements);
    return { ...group, index: number(index + 1), items, english: items.filter(record => achievementLanguage(record) === 'en'), originals: items.filter(record => achievementLanguage(record) !== 'en') };
  });
  const folders = groups.map(group => {
    const sheets = collectionCovers(group.items).reverse().map(record => `<span class="folder-sheet"><img src="${preview(record)}" alt="" loading="lazy" decoding="async"></span>`).join('');
    const content = `<span class="folder-topline"><span>${group.index}</span></span><span class="document-fan" aria-hidden="true">${sheets || '<span class="folder-sheet folder-sheet-empty"></span>'}</span><span class="folder-heading"><span>${group.title}</span>${arrow}</span><span class="folder-description">${group.description}</span>`;
    return group.items.length ? `<a class="award-folder" href="#awards-${group.key}" data-collection-toggle="${group.key}" aria-label="Open ${group.title}, ${group.items.length} documents">${content}</a>` : `<div class="award-folder is-empty">${content}</div>`;
  }).join('');
  const panels = groups.filter(group => group.items.length).map(group => {
    const tabs = [['en', 'English', group.english], ['originals', 'Originals', group.originals]];
    const languages = [...new Set(group.originals.map(record => LANGUAGE_LABELS[achievementLanguage(record)].replace(' original', '')))];
    return `<section class="award-collection-panel" id="awards-${group.key}" data-collection-panel="${group.key}" aria-labelledby="awards-${group.key}-title">
      <header class="collection-panel-header"><div class="collection-panel-heading"><div><p class="eyebrow">${group.index} / The collection</p><h3 id="awards-${group.key}-title">${group.title}</h3></div><button class="collection-close" type="button" data-close-collection hidden aria-label="Close ${group.title}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
      <div class="archive-language-tabs" data-language-tabs role="tablist" aria-label="Document language for ${group.title}" hidden>${tabs.map(([key, title, list]) => `<button type="button" role="tab" id="awards-${group.key}-${key}-tab" aria-controls="awards-${group.key}-${key}" aria-selected="false" tabindex="-1" data-document-language-tab="${key}"${!list.length ? ' disabled' : ''}>${title}<span>${list.length}</span></button>`).join('')}<span class="collection-scroll-hint" aria-hidden="true">Scroll to explore ↓</span></div></header>
      <div class="collection-documents">${tabs.map(([key, title, list]) => `<div class="archive-language-panel" id="awards-${group.key}-${key}" data-document-language-panel="${key}" tabindex="0"><h4 class="archive-language-heading">${title}</h4>${key === 'originals' && list.length ? `<p class="archive-language-note">${escape(languages.join(' and '))} documents, as issued.</p>` : ''}${list.length ? `<ol class="archive-document-list">${list.map(renderDocument).join('')}</ol>` : '<p class="empty-note">No documents in this language yet.</p>'}</div>`).join('')}</div>
    </section>`;
  }).join('');
  return `<div class="archive-overview"><p>English translations and original documents</p><span>${records.length} ${records.length === 1 ? 'document' : 'documents'} · ${groups.length} collections</span></div><div class="award-folders" aria-label="Certificate collections">${folders}</div>${panels}`;
}

import { COLLECTIONS, LANGUAGE_LABELS, achievementCategory, achievementLanguage } from './achievement-meta.mjs';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
const preview = record => record.preview ? `/previews/${record.id}` : record.file?.type.startsWith('image/') ? `/files/${record.id}` : '';
const countLabel = n => `${n} document${n === 1 ? '' : 's'}`;

function renderDocument(record) {
  const title = escape(record.title), image = preview(record), language = achievementLanguage(record);
  const attributes = image ? ` data-certificate-preview="${image}" data-document-title="${title}" data-document-language="${escape(LANGUAGE_LABELS[language])}"` : '';
  const thumb = image ? `<img src="${image}" alt="" loading="lazy" decoding="async">` : '<span aria-hidden="true">PDF</span>';
  const copy = `<span class="archive-document-copy"><span class="archive-document-meta">${record.year}<span aria-hidden="true">·</span>${escape(LANGUAGE_LABELS[language])}</span><span class="archive-document-title">${title}</span>${record.organizer ? `<span class="archive-document-organizer">${escape(record.organizer)}</span>` : ''}${record.description ? `<span class="archive-document-description">${escape(record.description)}</span>` : ''}</span>`;
  const contents = `<span class="archive-document-thumb">${thumb}</span>${copy}<span class="archive-document-action">${image ? 'View' : 'Download'}${arrow}</span>`;
  const document = record.file ? `<a class="archive-document" href="/files/${record.id}"${attributes} aria-label="${image ? 'View' : 'Download'} ${title}, ${escape(LANGUAGE_LABELS[language])}">${contents}</a>` : `<div class="archive-document">${contents}</div>`;
  const source = record.proofUrl ? `<a class="archive-source" href="${escape(record.proofUrl)}" target="_blank" rel="noopener noreferrer">Official source<span class="sr-only"> for ${title} (opens in a new tab)</span> ↗</a>` : '';
  return `<li>${document}${source}</li>`;
}

export function renderAchievements(records) {
  if (!records.length) return null;
  const groups = COLLECTIONS.map((group, index) => {
    const items = records.filter(record => achievementCategory(record) === group.category)
      .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, 'en'));
    const english = items.filter(record => achievementLanguage(record) === 'en');
    const originals = items.filter(record => achievementLanguage(record) !== 'en');
    return { ...group, index: String(index + 1).padStart(2, '0'), items, english, originals };
  });
  const folders = groups.map(group => {
    const covers = [...group.english, ...group.originals].filter(record => preview(record)).slice(0, 3).reverse();
    const sheets = covers.map(record => `<span class="folder-sheet"><img src="${preview(record)}" alt="" loading="lazy" decoding="async"></span>`).join('');
    const content = `<span class="folder-topline"><span>${group.index}</span><span>${countLabel(group.items.length)}</span></span><span class="document-fan" aria-hidden="true">${sheets || '<span class="folder-sheet folder-sheet-empty"></span>'}</span><span class="folder-heading"><span>${group.title}</span>${arrow}</span><span class="folder-description">${group.description}</span>`;
    return group.items.length ? `<a class="award-folder" href="#awards-${group.key}" data-collection-toggle="${group.key}">${content}</a>` : `<div class="award-folder is-empty">${content}</div>`;
  }).join('');
  const panels = groups.filter(group => group.items.length).map(group => {
    const tabs = [['en', 'English', group.english], ['originals', 'Originals', group.originals]];
    const languages = [...new Set(group.originals.map(record => LANGUAGE_LABELS[achievementLanguage(record)].replace(' original', '')))];
    return `<section class="award-collection-panel" id="awards-${group.key}" data-collection-panel="${group.key}" aria-labelledby="awards-${group.key}-title">
      <div class="collection-panel-heading"><div><p class="eyebrow">${group.index} / The collection</p><h3 id="awards-${group.key}-title">${group.title}</h3></div><button class="collection-close" type="button" data-close-collection hidden aria-label="Close ${group.title}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
      <div class="archive-language-tabs" data-language-tabs role="tablist" aria-label="Document language for ${group.title}" hidden>${tabs.map(([key, title, list]) => `<button type="button" role="tab" id="awards-${group.key}-${key}-tab" aria-controls="awards-${group.key}-${key}" aria-selected="false" tabindex="-1" data-document-language-tab="${key}"${!list.length ? ' disabled' : ''}>${title}<span>${list.length}</span></button>`).join('')}</div>
      ${tabs.map(([key, title, list]) => `<div class="archive-language-panel" id="awards-${group.key}-${key}" data-document-language-panel="${key}"><h4 class="archive-language-heading">${title}</h4><p class="archive-language-note">${key === 'en' ? 'English versions, ready to explore.' : `${escape(languages.join(' and '))} documents, as issued.`}</p>${list.length ? `<ol class="archive-document-list">${list.map(renderDocument).join('')}</ol>` : '<p class="empty-note">No documents in this language yet.</p>'}</div>`).join('')}
    </section>`;
  }).join('');
  return `<div class="archive-overview"><p>Small milestones. A bigger story.</p><span>${countLabel(records.length)}<span aria-hidden="true"> / </span>4 collections</span></div><div class="award-folders" aria-label="Certificate collections">${folders}</div>${panels}`;
}

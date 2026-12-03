import { achievementCategory, achievementLanguage } from './achievement-meta.mjs';

// Editorial order for Anton's collection: competition results before course
// completion and participation. Translations share the same position.
const featured = {
  Programming: ['XJTLU Dream-Chasers Competition', 'Introduction to C++ Programming', 'XJTLU Technopreneurship Summer School', 'Python Start'],
  Olympiad: ['DANO — second qualifying round', 'DANO — first qualifying round', 'English Olympiad — school stage', 'AI Olympiad — qualifying stage'],
  Hockey: ['Far Eastern Championship — U12', 'Children of Primorye — 3×3 Hockey', 'Children of Primorye — Phygital Hockey', 'Far Eastern Championship — U14', 'Shenyang Revitalization Cup', 'Sirius Hockey Program — November', 'Sirius Hockey Program — August'],
  Other: ['School Chess Championship', 'Municipal Futsal Competition', 'School Recognition'],
};
const coverTitles = {
  Programming: ['XJTLU Dream-Chasers Competition', 'Introduction to C++ Programming', 'Python Start'],
  Olympiad: ['DANO — second qualifying round', 'DANO — first qualifying round', 'English Olympiad — school stage'],
  Hockey: ['Far Eastern Championship — U12', 'Children of Primorye — 3×3 Hockey', 'Shenyang Revitalization Cup'],
};
const position = record => {
  const index = (featured[achievementCategory(record)] || []).indexOf(record.title);
  return index < 0 ? 100 : index;
};
export const compareAchievements = (a, b) => position(a) - position(b) || b.year - a.year || a.title.localeCompare(b.title, 'en');

export function collectionCovers(items) {
  const available = items.filter(record => record.preview || record.file?.type?.startsWith('image/'));
  const preferredLanguage = [...available.filter(r => achievementLanguage(r) === 'en'), ...available.filter(r => achievementLanguage(r) !== 'en')];
  const selected = [];
  const identities = new Set();
  const add = record => {
    if (!record || selected.length === 3) return;
    const identity = record.title + ':' + record.year;
    if (!identities.has(identity)) { selected.push(record); identities.add(identity); }
  };
  for (const title of coverTitles[achievementCategory(items[0] || {})] || []) add(preferredLanguage.find(r => r.title === title));
  preferredLanguage.forEach(add);
  return selected;
}

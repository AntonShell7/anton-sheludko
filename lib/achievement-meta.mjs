export const MAX_FILE_MB = 40;
export const MAX_PREVIEW_MB = 2;

export const COLLECTIONS = [
  { key: 'olympiads', category: 'Olympiad', title: 'Olympiads', description: 'Data analysis, languages, and new challenges.' },
  { key: 'hockey', category: 'Hockey', title: 'Hockey Awards', description: 'Tournaments, team results, and training on the ice.' },
  { key: 'programming', category: 'Programming', title: 'Programming', description: 'Code, robotics, and ideas put into practice.' },
  { key: 'other', category: 'Other', title: 'Other Awards', description: 'Chess, school, and other interests.' },
];
export const LANGUAGE_LABELS = { en: 'English', ru: 'Russian original', zh: 'Chinese original' };

// Old records remain readable while the owner adopts the new collections.
export function achievementCategory(record) {
  if (COLLECTIONS.some(group => group.category === record.category)) return record.category;
  const text = [record.title, record.organizer, record.description].join(' ');
  if (/olympiad|\bDANO\b/i.test(text)) return 'Olympiad';
  if (/hockey/i.test(text)) return 'Hockey';
  if (/python|c\+\+|programming|robotics/i.test(text)) return 'Programming';
  return 'Other';
}
export function achievementLanguage(record) {
  return Object.hasOwn(LANGUAGE_LABELS, record.language) ? record.language : 'en';
}

const categoryTerms = {
  gaming: ['game', 'gaming', 'gamer', 'mgl', 'amk'],
  funny: ['funny', 'laugh', 'lol', 'kocak', 'meme'],
  reaction: ['reaction', 'react', 'face', 'emoji'],
  love: ['love', 'heart', 'cinta', 'kiss'],
  sad: ['sad', 'cry', 'sedih', 'tears'],
  victory: ['victory', 'win', 'champion', 'juara', 'gg'],
  mgl: ['mgl'],
  'amk+69': ['amk', '69'],
};

export const emojiCategories = Object.keys(categoryTerms);

export function filterEmojiCategory(items, category) {
  if (!category) return [...items];
  const terms = categoryTerms[String(category).toLowerCase()];
  if (!terms) return [];
  return [...items].filter(item => {
    const tokens = String(item.name ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    if (category === 'amk+69') return terms.every(term => tokens.includes(term));
    return terms.some(term => tokens.includes(term));
  });
}

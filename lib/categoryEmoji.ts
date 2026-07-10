export function categoryEmoji(category: string): string {
  const map: Record<string, string> = {
    clothes: '👔', sneakers: '👟', shoes: '👞', slides: '🩴',
    watches: '⌚', belts: '🪢', caps: '🧢', accessories: '💍',
  };
  return map[category] || '🛍️';
}

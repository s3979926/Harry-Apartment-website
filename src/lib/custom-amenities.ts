import { amenityGroups } from './amenities';

export const customAmenityCategories = ['Essentials', 'Entertainment', 'Building facilities', 'Property features'] as const;
export type CustomAmenityCategory = (typeof customAmenityCategories)[number];
export type CustomAmenity = { category: CustomAmenityCategory; name: string };
export const customAmenityNameLimit = 100;

/** Validate on both client and server before attempting to persist custom amenities. */
export function validateCustomAmenities(value: unknown): { items: CustomAmenity[]; error?: string } {
  if (!Array.isArray(value)) return { items: [], error: 'Invalid custom amenities.' };
  const reserved = new Set([...Object.values(amenityGroups).flat(), 'Kitchen', 'Hair dryer'].map(name => name.trim().toLocaleLowerCase('en-US')));
  const seen = new Set<string>();
  const items: CustomAmenity[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || typeof entry.name !== 'string' || !customAmenityCategories.includes(entry.category)) return { items: [], error: 'Invalid custom amenity.' };
    const name = entry.name.trim();
    if (!name || name.length > customAmenityNameLimit) return { items: [], error: `Enter an amenity name between 1 and ${customAmenityNameLimit} characters.` };
    const normalized = name.toLocaleLowerCase('en-US');
    const key = `${entry.category}\u0000${normalized}`;
    if (reserved.has(normalized) || seen.has(key)) return { items: [], error: `“${name}” is already listed. Choose a different name.` };
    seen.add(key);
    items.push({ category: entry.category, name });
  }
  return { items };
}

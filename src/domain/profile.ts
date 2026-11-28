/** The person's name on this phone. Never leaves it except inside a backup file they share. */

export const MAX_PROFILE_NAME_LENGTH = 40;

/** Trims, collapses runs of spaces and caps the length. An empty result means "no name". */
export function cleanProfileName(raw: string): string {
  return Array.from(raw.replace(/\s+/g, ' ').trim())
    .slice(0, MAX_PROFILE_NAME_LENGTH)
    .join('')
    .trim();
}

/**
 * One or two letters for the round avatar: the first letter of the first and last word
 * ("Tofayel Babu" -> "TB"). Works per character, not per byte, so Bangla names are not cut
 * in the middle of a letter.
 */
export function profileInitials(name: string): string {
  const words = cleanProfileName(name)
    .split(' ')
    .filter((w) => w !== '');
  const first = words[0];
  if (!first) return '';
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  const letter = (word: string) => (Array.from(word)[0] ?? '').toUpperCase();
  return letter(first) + (last ? letter(last) : '');
}

/** The first word of the name: "Tofayel Ahmmed Babu" -> "Tofayel". Empty without a name. */
export function firstName(name: string): string {
  return cleanProfileName(name).split(' ')[0] ?? '';
}

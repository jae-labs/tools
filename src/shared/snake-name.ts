export const SNAKE_NAME_MAX_LENGTH = 20;
export const SNAKE_NAME_PATTERN = /^[A-Za-z0-9]{1,20}$/;

export type SnakeNameValidation =
  | { ok: true; name: string }
  | { ok: false; reason: 'empty' | 'format' | 'profanity'; message: string };

const SUBSTRING_BLOCKED = [
  // English
  'fuck', 'fuk', 'fck', 'fock', 'fuq', 'phuck', 'phuk', 'shit', 'shyt', 'bitch', 'btch', 'cunt', 'dick', 'cock',
  'pussy', 'whore', 'slut', 'bastard', 'asshole', 'arsehole', 'motherfucker',
  'bullshit', 'jackass', 'dumbass', 'dipshit', 'douche', 'twat', 'wanker',
  'bollocks', 'prick', 'blowjob', 'handjob', 'porn', 'nigger', 'nigga', 'faggot',
  'retard', 'kike', 'chink', 'spic', 'wetback', 'tranny', 'nazi', 'hitler',
  'cocksucker',
  // Portuguese
  'caralho', 'porra', 'merda', 'putaria', 'buceta', 'boceta', 'foda', 'foder',
  'fodase', 'viado', 'cuzao', 'arrombado', 'cacete', 'desgraca', 'vagabundo',
  'vagabunda', 'filhodaputa', 'fdp',
  // Spanish
  'cabron', 'chinga', 'pendejo', 'gilipollas', 'joder', 'cojones', 'maricon',
  'verga', 'culero',
] as const;

const EXACT_OR_EDGE_BLOCKED = new Set<string>([
  'ass', 'arse', 'cum', 'tit', 'tits', 'crap', 'hell', 'damn', 'piss', 'hoe',
  'sex', 'sexy', 'anal', 'rape', 'kkk', 'fag', 'cnt', 'puta', 'cu', 'stfu',
  'gtfo', 'wtf', 'lmfao', 'milf',
]);

function normalizeLeetspeak(input: string, oneAs: 'i' | 'l'): string {
  return input
    .replace(/0/g, 'o')
    .replace(/1/g, oneAs)
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/8/g, 'b');
}

function buildVariants(raw: string): string[] {
  const lower = raw.toLowerCase();
  const base = [
    lower,
    normalizeLeetspeak(lower, 'i'),
    normalizeLeetspeak(lower, 'l'),
  ];
  const variants = new Set<string>();
  for (const item of base) {
    variants.add(item);
    variants.add(item.replace(/(.)\1{2,}/g, '$1'));
    variants.add(item.replace(/(.)\1+/g, '$1'));
  }
  return [...variants];
}

function containsProfanity(value: string): boolean {
  const variants = buildVariants(value);
  for (const candidate of variants) {
    for (const term of SUBSTRING_BLOCKED) {
      if (candidate.includes(term)) return true;
    }
    const lettersOnly = candidate.replace(/[0-9]+/g, '');
    if (lettersOnly && EXACT_OR_EDGE_BLOCKED.has(lettersOnly)) return true;
    if (lettersOnly) {
      const collapsed = lettersOnly.replace(/(.)\1{2,}/g, '$1');
      if (EXACT_OR_EDGE_BLOCKED.has(collapsed)) return true;
    }
  }
  return false;
}

export function validateSnakeName(raw: unknown): SnakeNameValidation {
  if (typeof raw !== 'string') {
    return {
      ok: false,
      reason: 'empty',
      message: 'Enter a single-word name using letters and numbers only.',
    };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      reason: 'empty',
      message: 'Enter a single-word name using letters and numbers only.',
    };
  }
  if (!SNAKE_NAME_PATTERN.test(trimmed)) {
    return {
      ok: false,
      reason: 'format',
      message: 'Name must be a single word with letters and numbers only (no spaces or special characters).',
    };
  }
  if (containsProfanity(trimmed)) {
    return {
      ok: false,
      reason: 'profanity',
      message: 'That name is not allowed. Please pick another name.',
    };
  }
  return { ok: true, name: trimmed };
}

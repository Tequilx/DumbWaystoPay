// Name validation for monster names and voter names. Runs on the server (authoritative)
// and may also run in the input box for instant feedback.
import { NAME_MAX_LENGTH } from './rules.ts'

/**
 * Starter list only. Kaiwhan owns this list; add words in lowercase.
 * Matching ignores spaces, punctuation and repeated letters. Avoid very short Thai words:
 * substring matching would block normal words (e.g. หีบ, สัดส่วน).
 */
export const BANNED_WORDS: readonly string[] = [
  // Thai
  'ควย',
  'เหี้ย',
  'สัส',
  'เย็ด',
  'แตด',
  'ไอ้สัตว์',
  'มึง',
  'ระยำ',
  'ชิบหาย',
  'อีดอก',
  'กะหรี่',
  // English
  'fuck',
  'shit',
  'bitch',
  'cunt',
  'dick',
  'pussy',
  'asshole',
  'nigger',
  'whore',
]

export type NameError = 'empty' | 'tooLong' | 'banned' | 'taken'

function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}_]+/gu, '')
    .replace(/(.)\1+/gu, '$1')
}

const NORMALIZED_BANNED = BANNED_WORDS.map(normalize)

export function containsBannedWord(text: string): boolean {
  const n = normalize(text)
  return NORMALIZED_BANNED.some((w) => w.length > 0 && n.includes(w))
}

/** Length counts user-visible characters, so Thai combining marks are not counted twice. */
export function nameLength(name: string): number {
  const seg = new Intl.Segmenter('th', { granularity: 'grapheme' })
  return [...seg.segment(name.trim())].length
}

export function validateName(
  name: string,
  takenNames: Iterable<string> = [],
): { ok: true; name: string } | { ok: false; error: NameError } {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  if (trimmed.length === 0) return { ok: false, error: 'empty' }
  if (nameLength(trimmed) > NAME_MAX_LENGTH) return { ok: false, error: 'tooLong' }
  if (containsBannedWord(trimmed)) return { ok: false, error: 'banned' }
  const lower = trimmed.toLowerCase()
  for (const t of takenNames) {
    if (t.trim().toLowerCase() === lower) return { ok: false, error: 'taken' }
  }
  return { ok: true, name: trimmed }
}

/** Thai messages for each NameError, used by screens. */
export const NAME_ERROR_TEXT: Record<NameError, string> = {
  empty: 'กรุณาใส่ชื่อ',
  tooLong: `ชื่อยาวได้ไม่เกิน ${NAME_MAX_LENGTH} ตัวอักษร`,
  banned: 'ชื่อนี้มีคำที่ไม่เหมาะสม',
  taken: 'ชื่อนี้มีคนใช้แล้ว',
}

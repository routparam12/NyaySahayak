import en from '../content/i18n/en.json' with { type: 'json' };
import hi from '../content/i18n/hi.json' with { type: 'json' };
import type { Language, LocalizedText } from '../content/rules/types.ts';

const DICTIONARIES: Record<Language, Record<string, unknown>> = { en, hi };

export function t(lang: Language, key: string, vars?: Record<string, string | number>): string {
  const parts = key.split('.');
  let cur: unknown = DICTIONARIES[lang] ?? DICTIONARIES.en;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      cur = undefined;
      break;
    }
  }
  if (typeof cur !== 'string') {
    // fallback to English
    let fallback: unknown = DICTIONARIES.en;
    for (const part of parts) {
      if (fallback && typeof fallback === 'object' && part in (fallback as Record<string, unknown>)) {
        fallback = (fallback as Record<string, unknown>)[part];
      } else {
        return key;
      }
    }
    cur = typeof fallback === 'string' ? fallback : key;
  }

  let result = cur as string;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      result = result.replaceAll(`{${k}}`, String(v));
    }
  }
  return result;
}

export function pickText(text: LocalizedText | undefined, lang: Language): string {
  if (!text) return '';
  return text[lang] || text.en || '';
}

/**
 * The languages the app speaks (ADR 0114). To add one: a catalogue like `ru.ts` (English text
 * → that language, exported under its code), a line here, and its code in `app.html`, which
 * picks the language and loads only its words (ADR 0166; `scripts/strings.mjs` checks they match).
 */

/** A plural entry: Intl.PluralRules' categories for the language (Russian: one, few, many). */
export type Forms = Partial<Record<Intl.LDMLPluralRule, string>>;
export type Entry = string | Forms;

export interface LanguageInfo {
  /** BCP 47 code; also what the device's language is matched on (its first part). */
  value: string;
  /** The language's own name, so people can find theirs whatever is showing. */
  label: string;
  /** For dates and numbers, when the device's own locale is another language's. */
  locale: string;
  /** Reads right to left. */
  rtl?: boolean;
}

export const LANGUAGES: LanguageInfo[] = [
  { value: 'en', label: 'English', locale: 'en-AU' },
  { value: 'ru', label: 'Русский', locale: 'ru-RU' },
  { value: 'es', label: 'Español', locale: 'es' },
  { value: 'zh', label: '中文', locale: 'zh-CN' },
  { value: 'fr', label: 'Français', locale: 'fr-FR' },
  { value: 'hi', label: 'हिन्दी', locale: 'hi-IN' },
  { value: 'pt', label: 'Português', locale: 'pt-BR' },
  { value: 'id', label: 'Bahasa Indonesia', locale: 'id-ID' },
  { value: 'bn', label: 'বাংলা', locale: 'bn' },
  { value: 'ar', label: 'العربية', locale: 'ar', rtl: true },
];

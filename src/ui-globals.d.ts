// The page's UI-text helpers, defined once per page by an inline script in src/layouts/BaseLayout.astro.
// They are globals rather than imports from src/lib/ui-text.ts so that the components' client scripts
// stay self-contained and Astro can inline them (a shared import would make each one a separate request).
import type { UiKey } from './lib/ui-text';

declare global {
  /** A UI string in the page's language, with {name} values filled in. */
  function pqUi(key: UiKey, values?: Record<string, string | number>): string;
  /** The page's language for Intl and localeCompare ('en-GB' for English: the site writes dates day first). */
  function pqLang(): string;
  /** A site path in the page's language: /briefs/x/ on a Chinese page is /zh/briefs/x/. */
  function pqPath(path: string): string;
}
export {};

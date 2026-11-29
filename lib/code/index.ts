// Syntax highlighting for the site's code frames. sugar-high is a ~10 kB
// tokenizer with no grammar files, WASM or async loading, so it runs the same
// on the server and in the browser, synchronously, on every keystroke of the
// editor. It emits spans coloured by --sh-* variables, which app/globals.css
// maps to the theme's --code-* tokens (light and dark).
import { highlight as sugarHigh } from "sugar-high";

export type CodeLang = "tsx" | "jsx" | "shell";

const LANGS = { tsx: "typescript", jsx: "javascript", shell: "shell" } as const;

/** HTML for `code` (escaped, one span per line), to render inside a <pre><code>. */
export function highlight(code: string, lang: CodeLang): string {
  return sugarHigh(code, { lang: LANGS[lang] });
}

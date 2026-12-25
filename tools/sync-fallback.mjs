// Copies the English text from translations.json into index.html, so the page
// still reads correctly if translations.json doesn't load.
// Run it after changing English text: node tools/sync-fallback.mjs
import { writeFileSync, readFileSync } from "node:fs";
import { I18N, escapeHtml, indexFile, words } from "./content.mjs";

const before = readFileSync(indexFile, "utf8");
const after = before.replace(I18N, (all, open, tag, key, text, close) => {
  if (!(key in words.en)) { throw new Error(`index.html uses an unknown key: ${key}`); }
  return open + escapeHtml(words.en[key]) + close;
});
if (after !== before) { writeFileSync(indexFile, after); }
console.log(after === before ? "index.html is already up to date." : "index.html updated.");

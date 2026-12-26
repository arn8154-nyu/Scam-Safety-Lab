// Shared helpers for the tests and tools: reads the site's data files.
import { readdirSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
export const read = (name) => readFileSync(new URL(name, root), "utf8").replace(/\r\n/g, "\n");
export const indexFile = new URL("index.html", root);

export const english = JSON.parse(read("translations.json")).en;
// Every other language has its own file: { words, items: { message id: text } }.
export const languages = Object.fromEntries(
  readdirSync(new URL("languages/", root))
    .filter((name) => name.endsWith(".json"))
    .map((name) => [name.replace(".json", ""), JSON.parse(read(`languages/${name}`))])
);
const sets = JSON.parse(read("scenarios.json")).sets;
export const practiceSets = sets.map((set) => ({
  id: set.id,
  items: set.scenarios.map((item) => ({ ...item, channel: item.channel || set.channel || "text" })),
}));
export const practice = practiceSets.flatMap((set) => set.items);
const quizzes = JSON.parse(read("quiz.json"));
export const quiz = { pre: quizzes.pre, post: quizzes.post };

// Finds each element in index.html that carries a data-i18n key. These
// elements hold plain text only, never other elements.
export const I18N = /(<(\w+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g;
export const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

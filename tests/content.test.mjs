// Automatic checks for the site's content. Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { I18N, escapeHtml, english, languages, practice, practiceSets, quiz, read } from "../tools/content.mjs";

const LANGUAGES = Object.keys(languages);
// The tester quiz (?test) exists only in the languages the study used.
const TESTER_LANGUAGES = ["es", "bn", "zh"];
const TESTER_WORDS = /^(study|quiz|conf|break|sus|agree|summary)/;
const quizItems = [...quiz.pre, ...quiz.post];
const allItems = [...practice, ...quizItems];
// Languages write amounts differently (6,99 $ in French, ৬.৯৯ in Bengali), so
// only the digits are compared: no currency sign, no separators inside a number.
const plainFact = (text) => text
  .replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d))
  .replace(/(\d)[.,\s](?=\d)/g, "$1")
  .replace(/\$/g, "");
const placeholders = (text) => (text.match(/\{\w+\}/g) || []).sort();

test("each homepage highlight matches its translated heading", () => {
  for (const code of ["en", ...LANGUAGES]) {
    const words = code === "en" ? english : languages[code].words;
    assert.ok(words.homeTitleHighlight && words.homeTitle.includes(words.homeTitleHighlight), code);
  }
});

test("every practice set and quiz is half scams and half safe", () => {
  const groups = [...practiceSets.map((set) => set.items), quiz.pre, quiz.post];
  for (const items of groups) {
    assert.ok(items.length > 0);
    assert.equal(items.filter((m) => m.isScam).length * 2, items.length);
  }
});

test("message ids are unique", () => {
  assert.equal(new Set(allItems.map((m) => m.id)).size, allItems.length);
});

test("every message has the parts its screen needs", () => {
  for (const m of allItems) {
    assert.equal(typeof m.isScam, "boolean", m.id);
    assert.ok(["text", "email", "call"].includes(m.channel), m.id);
    assert.ok(m.sender && m.time && m.message, m.id);
    if (m.channel === "email") { assert.ok(m.senderAddress && m.subject, m.id); }
    if (m.channel === "call") {
      for (const line of m.message.split(/\n\s*\n/)) { assert.match(line, /^[^:\n]{1,40}:/, m.id); }
    }
  }
  for (const m of practice) { assert.ok(m.signs.length >= 3 && m.tip, m.id); }
});

test("every message is fully translated", () => {
  const check = (m, tr, where) => {
    assert.ok(tr?.message, where);
    assert.equal(Boolean(tr.context), Boolean(m.context), `${where} Situation note`);
    assert.equal(Boolean(tr.subject), Boolean(m.subject), `${where} subject`);
    if (m.signs) {
      assert.equal(tr.signs?.length, m.signs.length, `${where} signs`);
      assert.ok(tr.signs.every((sign) => sign.title && sign.detail), `${where} signs`);
    }
    if (m.tip) { assert.ok(tr.tip, `${where} tip`); }
  };
  for (const code of LANGUAGES) {
    const { items } = languages[code];
    assert.deepEqual(Object.keys(items).sort(), practice.map((m) => m.id).sort(), code);
    for (const m of practice) { check(m, items[m.id], `${m.id} (${code})`); }
  }
  for (const code of TESTER_LANGUAGES) {
    for (const m of quizItems) { check(m, m.translations?.[code], `${m.id} (${code})`); }
  }
});

test("translations keep the phone numbers, codes, amounts and web addresses", () => {
  const facts = /\$[\d,]+(?:\.\d+)?|\d[\d-]*\d{3,}|\b[\w-]+\.(?:com|net|org|gov|info|co)\b/g;
  for (const code of LANGUAGES) {
    for (const m of practice) {
      const tr = languages[code].items[m.id];
      for (const part of ["message", "tip"]) {
        for (const fact of m[part].match(facts) || []) {
          assert.ok(plainFact(tr[part]).includes(plainFact(fact)), `${m.id} (${code}) ${part}: ${fact}`);
        }
      }
    }
  }
});

test("next steps have three choices, one good answer or more, and full translations", () => {
  const asked = practice.filter((m) => m.nextSteps);
  for (const m of asked) {
    assert.equal(m.nextSteps.length, 3, m.id);
    const results = m.nextSteps.map((step) => step.result);
    assert.ok(results.every((r) => ["good", "weak", "risky"].includes(r)), m.id);
    assert.ok(results.includes("good") && results.some((r) => r !== "good"), m.id);
    const versions = [m.nextSteps, ...LANGUAGES.map((code) => languages[code].items[m.id].nextSteps)];
    for (const steps of versions) {
      assert.equal(steps?.length, 3, m.id);
      assert.ok(steps.every((step) => step.label && step.note), m.id);
    }
  }
  assert.equal(asked.filter((m) => m.isScam).length * 2, asked.length, "half scams, half safe");
  for (const set of practiceSets) {
    const share = set.items.filter((m) => m.nextSteps).length / set.items.length;
    assert.ok(share >= 0.25 && share <= 0.5, `${set.id} asks on ${share} of its messages`);
  }
});

test("every highlight marks words that are in the message and belongs to a sign", () => {
  for (const m of practice) {
    assert.ok(Array.isArray(m.highlights), m.id);
    for (const { sign, text } of m.highlights) {
      assert.ok(m.signs[sign - 1], `${m.id}: no sign ${sign}`);
      const parts = [m.sender, m.senderAddress, m.subject, m.message];
      assert.ok(text && parts.some((part) => part?.includes(text)), `${m.id}: "${text}" is not in the message`);
    }
  }
});

test("interface text matches across languages, including {placeholders}", () => {
  // The app shows the English for a missing key, so links and tester words may be left out.
  const mayBeMissing = (code, key) =>
    key.endsWith("Url") || (TESTER_WORDS.test(key) && !TESTER_LANGUAGES.includes(code));
  for (const code of LANGUAGES) {
    const { words } = languages[code];
    for (const key of Object.keys(words)) { assert.ok(key in english, `${code} has an unknown key: ${key}`); }
    for (const [key, text] of Object.entries(english)) {
      if (!(key in words)) { assert.ok(mayBeMissing(code, key), `${code} ${key} is missing`); continue; }
      if (text) { assert.ok(words[key], `${code} ${key} is empty`); }
      assert.deepEqual(placeholders(words[key]), placeholders(text), `${code} ${key}`);
    }
  }
});

test("the language list matches the language files", () => {
  const html = read("index.html");
  const listed = [...html.matchAll(/<option value="(\w+)" lang="[^"]+"[^>]*>([^<]+)</g)];
  assert.deepEqual(listed.map(([, code]) => code).sort(), ["en", ...LANGUAGES].sort());
  for (const [, code, name] of listed) {
    if (code !== "en") { assert.equal(name, languages[code].words.langName, code); }
  }
});

test("index.html holds the current English text", () => {
  const html = read("index.html");
  const found = [...html.matchAll(I18N)];
  assert.equal(found.length, html.match(/\bdata-i18n="/g).length, "a data-i18n element holds more than plain text");
  for (const [, , , key, text] of found) {
    assert.ok(key in english, `unknown key ${key}`);
    assert.equal(text, escapeHtml(english[key]), `${key}: run node tools/sync-fallback.mjs`);
  }
});

test("the message for when app.js doesn't load is in every language", () => {
  const html = read("index.html");
  for (const words of [english, ...LANGUAGES.map((code) => languages[code].words)]) {
    assert.ok(html.includes(`>${escapeHtml(words.loadError)}</p>`), words.langName);
  }
});

test("the page keeps its strict security policy", () => {
  const html = read("index.html");
  assert.match(html, /script-src 'self'; style-src 'self'/);
  assert.doesNotMatch(html, /unsafe-inline|<style|\sstyle="|\son\w+="/);
});

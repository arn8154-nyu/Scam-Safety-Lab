// Automatic checks for the site's content. Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { I18N, escapeHtml, practice, practiceSets, quiz, read, words } from "../tools/content.mjs";

const OTHER_LANGUAGES = ["es", "bn", "zh"];
const quizItems = [...quiz.pre, ...quiz.post];
const allItems = [...practice, ...quizItems];
const placeholders = (text) => (text.match(/\{\w+\}/g) || []).sort();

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
  for (const m of allItems) {
    for (const code of OTHER_LANGUAGES) {
      const tr = m.translations?.[code];
      const where = `${m.id} (${code})`;
      assert.ok(tr?.message, where);
      assert.equal(Boolean(tr.context), Boolean(m.context), `${where} Situation note`);
      assert.equal(Boolean(tr.subject), Boolean(m.subject), `${where} subject`);
      if (m.signs) { assert.equal(tr.signs.length, m.signs.length, `${where} signs`); }
      if (m.tip) { assert.ok(tr.tip, `${where} tip`); }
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
    const versions = [m.nextSteps, ...OTHER_LANGUAGES.map((code) => m.translations[code].nextSteps)];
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
  for (const code of OTHER_LANGUAGES) {
    assert.deepEqual(Object.keys(words[code]).sort(), Object.keys(words.en).sort(), code);
    for (const [key, text] of Object.entries(words.en)) {
      if (text) { assert.ok(words[code][key], `${code} ${key} is empty`); }
      assert.deepEqual(placeholders(words[code][key]), placeholders(text), `${code} ${key}`);
    }
  }
});

test("index.html holds the current English text", () => {
  const html = read("index.html");
  const found = [...html.matchAll(I18N)];
  assert.equal(found.length, html.match(/\bdata-i18n="/g).length, "a data-i18n element holds more than plain text");
  for (const [, , , key, text] of found) {
    assert.ok(key in words.en, `unknown key ${key}`);
    assert.equal(text, escapeHtml(words.en[key]), `${key}: run node tools/sync-fallback.mjs`);
  }
});

test("the message for when app.js doesn't load is in every language", () => {
  const html = read("index.html");
  for (const code of ["en", ...OTHER_LANGUAGES]) { assert.ok(html.includes(`>${escapeHtml(words[code].loadError)}</p>`), code); }
});

test("the page keeps its strict security policy", () => {
  const html = read("index.html");
  assert.match(html, /script-src 'self'; style-src 'self'/);
  assert.doesNotMatch(html, /unsafe-inline|<style|\sstyle="|\son\w+="/);
});

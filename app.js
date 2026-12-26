/* Scam-Safety Practice Lab (texts, emails, and phone calls)
   Two tabs: Practice and Learn. Practice is the engine for text-message,
   email, and phone-call scenarios. Learn is a page for reading about common
   scams, the warning signs, how to check a message, what to do after a
   scam, and where to get help, with no practice needed.
   People choose what to practice on the home page: texts, emails, calls,
   or a mix of all three. Calls can be read aloud with the browser's own
   speech feature, so nothing is sent to an outside service.
   Scenarios live in scenarios.json and the app's words live in
   translations.json, both separate from this code, so messages and
   translations can be changed without touching the app.
   Language: instructions and feedback can be shown in 13 languages. Each
   one besides English has a file in the languages folder, which loads only
   when someone picks that language. The practice messages themselves always
   stay in English, the way they would arrive on a real phone. People
   reading in another language can choose to see a translation of the
   message underneath the English, but it never replaces the English text.
   Security note: every piece of text from the data files is placed on the
   page with textContent, never innerHTML, so nothing in them can run as code.
   Nothing the user chooses is stored or sent anywhere. The only things saved
   in the browser are the text-size and language settings, plus, in a tester
   session opened with the ?test link, each tester's quiz results under a
   tester number (never a name), kept on that device only. Read-aloud uses
   the browser's own speech, so the call text never leaves the device. */

(function () {
  "use strict";

  var DATA_URL = "scenarios.json";
  var WORDS_URL = "translations.json";
  var SIZE_KEY = "ssl-text-size";
  var THEME_KEY = "ssl-theme"; // theme.js reads this too
  var LANG_KEY = "ssl-language";
  // tag: the language tag for the page, so screen readers and fonts pick the
  // right voice and characters. speech: the voice to prefer for reading aloud.
  var LANGUAGES = {
    en: { tag: "en", speech: "en-US" },
    es: { tag: "es", speech: "es-US" },
    bn: { tag: "bn", speech: "bn-BD" },
    zh: { tag: "zh-Hans", speech: "zh-CN" },
    fr: { tag: "fr", speech: "fr-FR" },
    pt: { tag: "pt-BR", speech: "pt-BR" },
    ru: { tag: "ru", speech: "ru-RU" },
    id: { tag: "id", speech: "id-ID" },
    hi: { tag: "hi", speech: "hi-IN" },
    ar: { tag: "ar", speech: "ar-SA", rightToLeft: true },
    vi: { tag: "vi", speech: "vi-VN" },
    tl: { tag: "fil", speech: "fil-PH" },
    ko: { tag: "ko", speech: "ko-KR" }
  };
  // The tester quiz is only translated into these.
  var TESTER_LANGS = ["en", "es", "bn", "zh"];

  var sets = [];           // all sets from scenarios.json
  var textSets = [];       // texts: the main 12, then 12 new ones for a retry
  var emailSet = [];       // 8 emails
  var callSet = [];        // 8 phone calls
  var MIX_EACH = 4;        // the mix uses 4 of each kind (12 in all)
  var kind = "text";       // what the person chose: "text", "email", "call", or "mix"
  // "main" (texts, set 1), "round2" (texts, set 2), "textmix" (texts, mixed),
  // "email", "call", or "mix" (all three kinds)
  var mode = "main";
  var scenarios = [];      // the messages in the current practice
  var words = null;        // the app's words by language: English, plus any language loaded since
  var packs = {};          // each loaded language's practice translations, by message id
  var wordsReady = null;   // settles when the English words have loaded
  var langRequest = 0;     // ignores a slow language file if another was chosen since
  var lang = "en";
  var current = 0;
  var answers = [];        // one entry per message: { isScam, correct, step }
  var stepOrder = [];      // the shuffled next steps for the current message
  var lastChoice = null;   // the choice on the feedback screen, so it can be redrawn
  var translationOpen = { practice: false, step: false, feedback: false, quiz: false };
  var screenNow = "home";
  var loadFailed = false;

  function $(id) { return document.getElementById(id); }

  /* ---------- Words and numbers ---------- */

  // Look up a word in the current language, fall back to English, then
  // fill in any {placeholders}.
  function t(key, values) {
    var text = "";
    if (words) {
      var set = words[lang] || {};
      text = set[key] !== undefined ? set[key] : (words.en[key] || "");
    }
    if (values) {
      Object.keys(values).forEach(function (name) {
        text = text.split("{" + name + "}").join(values[name]);
      });
    }
    return text;
  }

  // Bengali uses its own digits.
  var BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  function num(n) {
    var s = String(n);
    if (lang !== "bn") { return s; }
    return s.replace(/[0-9]/g, function (d) { return BN_DIGITS[Number(d)]; });
  }

  // A message's translation in the current language, or null in English.
  // Quiz messages carry their own translations.
  function translated(scenario) {
    if (lang === "en") { return null; }
    var pack = packs[lang] || {};
    return pack[scenario.id] || (scenario.translations && scenario.translations[lang]) || null;
  }

  // The parts of a scenario that get translated: the signs and the tip.
  function explain(scenario) {
    var tr = translated(scenario);
    if (tr) { return { signs: tr.signs, tip: tr.tip }; }
    return { signs: scenario.signs, tip: scenario.tip };
  }

  // One next step ({ label, note }) in the current language.
  function stepWords(scenario, index) {
    var tr = translated(scenario);
    if (tr && tr.nextSteps) { return tr.nextSteps[index]; }
    return scenario.nextSteps[index];
  }

  // The step to suggest when someone picks a worse one.
  function bestStep(scenario) {
    return scenario.nextSteps.findIndex(function (s) { return s.result === "good"; });
  }

  /* ---------- Screens ---------- */

  var screens = {
    home: $("screen-home"),
    learn: $("screen-learn"),
    lesson: $("screen-lesson"),
    practice: $("screen-practice"),
    step: $("screen-step"),
    feedback: $("screen-feedback"),
    done: $("screen-done"),
    studyStart: $("screen-study-start"),
    rate: $("screen-study-rate"),
    quiz: $("screen-study-quiz"),
    pause: $("screen-study-break"),
    summary: $("screen-study-summary")
  };
  var headings = {
    home: "home-title",
    learn: "learn-page-title",
    lesson: "lesson-title",
    practice: "practice-title",
    step: "step-title",
    feedback: "feedback-title",
    done: "done-title",
    studyStart: "study-start-title",
    rate: "rate-title",
    quiz: "quiz-title",
    pause: "break-title",
    summary: "summary-title"
  };

  /* The browser's back button. Each main place in the app gets its own
     history entry: home, Learn, the lesson, and the practice round as a
     whole (practice, next step, feedback, and results). Back moves one place back
     inside the app instead of leaving it, and never reopens a message that
     was already answered. Tester sessions are left out on purpose. */
  var restoring = false;     // true while showing a screen because of Back or Forward
  var lastRoundScreen = "";  // "practice", "step", "feedback", or "done"

  function historyPlace(name) {
    if (["practice", "step", "feedback", "done"].indexOf(name) !== -1) { return "round"; }
    if (name === "home" || name === "learn" || name === "lesson") { return name; }
    return "";
  }

  function remember(name) {
    var place = historyPlace(name);
    if (!place || studyMode || restoring || !window.history || !history.pushState) { return; }
    var state = { place: place };
    try {
      if (history.state && history.state.place === place) { history.replaceState(state, ""); }
      else { history.pushState(state, ""); }
    } catch (e) { /* history blocked: the app still works without it */ }
  }

  function onHistory(event) {
    if (studyMode) { return; }
    var place = (event.state && event.state.place) || "home";
    restoring = true;
    if (place === "round" && lastRoundScreen && scenarios.length) {
      if (lastRoundScreen === "practice") { drawPractice(); }
      if (lastRoundScreen === "step") { drawStep(); }
      if (lastRoundScreen === "feedback") { drawFeedback(); }
      if (lastRoundScreen === "done") { drawDone(); }
      show(lastRoundScreen);
    } else if (place === "learn" || place === "lesson") {
      show(place);
    } else {
      show("home");
    }
    restoring = false;
  }

  /* Double taps. When a tap changes the screen or the question, a second
     quick tap would land on whatever appears next, and in a quiz it would
     answer a message the person hasn't read. Taps inside the page are
     ignored for a moment after each change. */
  var SETTLE_MS = 600;
  var lastShown = -Infinity;

  function ignoreExtraTaps(event) {
    if (performance.now() - lastShown >= SETTLE_MS) { return; }
    event.preventDefault();
    event.stopPropagation();
  }

  function show(name, keepFocus) {
    lastShown = performance.now();
    if (name !== screenNow && typeof stopSpeaking === "function") { stopSpeaking(); }
    if (name !== screenNow && typeof stopReading === "function") { stopReading(); }
    screenNow = name;
    if (historyPlace(name) === "round") { lastRoundScreen = name; }
    remember(name);
    Object.keys(screens).forEach(function (key) {
      screens[key].hidden = key !== name;
    });
    // The Learn tab is marked while the Learn page shows; every other
    // screen (home, lesson, practice, results) belongs to the Practice tab.
    Array.prototype.forEach.call(document.querySelectorAll(".tab-btn"), function (tab) {
      var mine = tab.getAttribute("data-tab") === (name === "learn" ? "learn" : "home");
      if (mine) { tab.setAttribute("aria-current", "page"); } else { tab.removeAttribute("aria-current"); }
    });
    if (keepFocus) { return; }
    window.scrollTo(0, 0);
    // Move keyboard and screen-reader focus to the new screen's heading.
    var heading = $(headings[name]);
    if (heading) { heading.focus(); }
  }

  /* ---------- Text size ---------- */

  // The page is light unless the person turns on dark mode.
  function setTheme(dark) {
    if (dark) { document.documentElement.setAttribute("data-theme", "dark"); }
    else { document.documentElement.removeAttribute("data-theme"); }
    $("theme-btn").setAttribute("aria-checked", String(dark));
    try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch (e) { /* storage blocked: fine */ }
  }

  function isDark() { return document.documentElement.getAttribute("data-theme") === "dark"; }

  function setTextSize(size) {
    var large = size === "large";
    document.documentElement.classList.toggle("text-large", large);
    $("size-normal").setAttribute("aria-pressed", String(!large));
    $("size-large").setAttribute("aria-pressed", String(large));
    try { localStorage.setItem(SIZE_KEY, size); } catch (e) { /* storage blocked: fine */ }
  }

  function loadTextSize() {
    var saved = null;
    try { saved = localStorage.getItem(SIZE_KEY); } catch (e) { saved = null; }
    setTextSize(saved === "large" ? "large" : "normal");
  }

  /* ---------- Language ---------- */

  function isOffered(code) {
    if (studyMode) { return TESTER_LANGS.indexOf(code) !== -1; }
    return Object.prototype.hasOwnProperty.call(LANGUAGES, code);
  }

  // First visit: use the device's language if we have it, otherwise English.
  function startingLanguage() {
    var saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch (e) { saved = null; }
    if (isOffered(saved)) { return saved; }
    var device = (navigator.languages && navigator.languages[0]) || navigator.language || "en";
    var code = String(device).toLowerCase().split(/[-_]/)[0];
    if (code === "fil") { code = "tl"; }  // devices call Tagalog "Filipino"
    return isOffered(code) ? code : "en";
  }

  // Loads a language's file the first time it is needed.
  function loadLanguage(code) {
    if (words[code]) { return Promise.resolve(); }
    return getJSON("languages/" + code + ".json").then(function (data) {
      packs[code] = data.items;
      words[code] = data.words;
    });
  }

  // Switches the page once the language has loaded. If it can't load, the
  // page stays in the language it was in and says so.
  function setLanguage(code, remember) {
    langRequest += 1;
    var request = langRequest;
    $("lang-select").value = code;
    $("lang-status").textContent = "";
    return wordsReady
      .then(function () { return loadLanguage(code); })
      .then(function () {
        if (request !== langRequest) { return; }
        lang = code;
        // Tells screen readers and the browser which language the page is in.
        document.documentElement.lang = LANGUAGES[code].tag;
        document.documentElement.dir = LANGUAGES[code].rightToLeft ? "rtl" : "ltr";
        if (remember) {
          try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* storage blocked: fine */ }
        }
        applyWords();
      })
      .catch(function () {
        if (request !== langRequest) { return; }
        $("lang-select").value = lang;
        // Without the English words, loadData shows its own message.
        if (words) { $("lang-status").textContent = t("langLoadError"); }
      });
  }

  // The highlighted phrase can occur anywhere in a translated heading.
  function highlightHeading(heading, phrase) {
    var text = heading.textContent;
    var start = text.indexOf(phrase);
    if (!phrase || start < 0) { return; }
    heading.replaceChildren(text.slice(0, start), el("span", "heading-stroke", phrase),
      text.slice(start + phrase.length));
  }

  // Put the current language's words into every element marked data-i18n,
  // then redraw whatever screen is showing.
  function applyWords() {
    if (!words) { return; }
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    highlightHeading($("home-title"), t("homeTitleHighlight"));
    highlightHeading($("why-title"), t("whyTitle"));
    // Links whose address changes with the language (Spanish FTC pages, for example).
    Array.prototype.forEach.call(document.querySelectorAll("[data-href]"), function (el) {
      var url = t(el.getAttribute("data-href"));
      if (/^https:\/\//.test(url)) { el.setAttribute("href", url); }
    });
    $("size-group").setAttribute("aria-label", t("textSize"));
    $("tabs").setAttribute("aria-label", t("tabsLabel"));
    stopReading();
    fillHow2();
    if (sets.length) { fillCounts(); }
    if (loadFailed) { $("load-status").textContent = t("loadError"); }

    if (screenNow === "practice") { drawPractice(); }
    if (screenNow === "step") { drawStep(); }
    if (screenNow === "feedback") { drawFeedback(); }
    if (screenNow === "done") { drawDone(); }
    if (screenNow === "rate") { drawRate(); }
    if (screenNow === "quiz") { drawQuiz(); }
    if (screenNow === "pause") { drawBreak(); }
    if (screenNow === "summary") { drawSummary(); }
  }

  // How many practice items each choice on the home page has.
  function fillCounts() {
    $("count-text").textContent = t("countTexts", { n: num(textSets.length ? textSets[0].length : 0) });
    $("count-email").textContent = t("countEmails", { n: num(emailSet.length) });
    $("count-call").textContent = t("countCalls", { n: num(callSet.length) });
    $("count-mix").textContent = t("countMix", { n: num(MIX_EACH * 3) });
  }

  // "Choose {safe} or {suspicious}." with the two button names in bold.
  function fillHow2() {
    var item = $("how2");
    var parts = t("how2").split(/(\{safe\}|\{suspicious\})/);
    item.textContent = "";
    parts.forEach(function (part) {
      if (part === "{safe}" || part === "{suspicious}") {
        var strong = document.createElement("strong");
        strong.textContent = t(part === "{safe}" ? "looksSafe" : "seemsSuspicious");
        item.appendChild(strong);
      } else if (part) {
        item.appendChild(document.createTextNode(part));
      }
    });
  }

  /* ---------- Building a message card ---------- */

  // A call is written one speaker per paragraph: "Caller: ...", "You: ...".
  function callLines(text) {
    return String(text).split(/\n\s*\n/).map(function (part) {
      var m = part.match(/^([^:\n]{1,40}):\s*([\s\S]*)$/);
      return m ? { label: m[1], text: m[2] } : { label: "", text: part };
    });
  }

  function addLines(box, text, lineLang) {
    callLines(text).forEach(function (line) {
      var p = document.createElement("p");
      p.className = "call-line";
      if (lineLang) { p.lang = lineLang; }
      if (line.label) {
        var who = document.createElement("strong");
        who.textContent = line.label + ":";
        p.appendChild(who);
      }
      p.appendChild(document.createTextNode(line.text));
      box.appendChild(p);
    });
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) { node.className = cls; }
    if (text !== undefined) { node.textContent = text; }
    return node;
  }

  function fillMessage(container, scenario) {
    container.textContent = "";

    // Everything inside the message card stays in English, like a real phone.
    container.lang = "en";
    container.setAttribute("data-channel", scenario.channel || "text");

    if (scenario.channel === "email") {
      var efrom = el("p", "message-from");
      efrom.appendChild(document.createTextNode("From: "));
      efrom.appendChild(el("strong", "", scenario.sender));
      efrom.appendChild(document.createTextNode(" <" + scenario.senderAddress + ">"));
      var subject = el("p", "email-subject");
      subject.appendChild(document.createTextNode("Subject: "));
      subject.appendChild(el("strong", "", scenario.subject));
      container.appendChild(efrom);
      container.appendChild(subject);
      container.appendChild(el("p", "message-time", scenario.time));
      container.appendChild(el("div", "email-body", scenario.message));
      return;
    }

    if (scenario.channel === "call") {
      var head = el("div", "call-head");
      var icon = el("span", "call-icon");
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>';
      var who = el("div");
      who.appendChild(el("p", "call-label", "Incoming call"));
      who.appendChild(el("p", "call-from", scenario.sender));
      head.appendChild(icon);
      head.appendChild(who);
      container.appendChild(head);
      container.appendChild(el("p", "message-time", scenario.time));
      var transcript = el("div", "call-transcript");
      transcript.appendChild(el("p", "call-transcript-head", "What you hear:"));
      addLines(transcript, scenario.message);
      container.appendChild(transcript);
      return;
    }

    var from = document.createElement("p");
    from.className = "message-from";
    from.appendChild(document.createTextNode("From: "));
    var sender = document.createElement("strong");
    sender.textContent = scenario.sender;
    from.appendChild(sender);

    var bubble = document.createElement("p");
    bubble.className = "message-bubble";
    bubble.textContent = scenario.message;

    var time = document.createElement("p");
    time.className = "message-time";
    time.textContent = scenario.time;

    if (container.id === "practice-message") {
      var contact = el("div", "text-contact");
      contact.append($("text-avatar").content.cloneNode(true), from);
      container.append(contact, time, bubble);
    } else {
      container.append(from, bubble, time);
    }
  }

  /* ---------- Marking the signs on the message ---------- */

  // Where a note can go after a marked phrase: the end of its sentence or
  // line, so a note never splits a sentence. "Dr." and "U.S." don't count.
  function sentenceEnd(text, from) {
    var ends = /[.!?]+(?=\s|$)|\n|$/g;
    ends.lastIndex = from;
    var m = ends.exec(text);
    while (m[0] && /(Dr|U\.S)$/.test(text.slice(0, m.index))) { m = ends.exec(text); }
    return m[0] === "\n" ? m.index : m.index + m[0].length;
  }

  function signNumber(n) {
    var badge = el("span", "sign-number", num(n));
    badge.setAttribute("aria-hidden", "true");
    return badge;
  }

  // Marks a phrase and adds its number. The last few letters, the number and
  // any punctuation right after it are kept on one line. Only a few letters,
  // so a long web address can still wrap on a small screen.
  function appendMark(parts, h, after) {
    var tail = h.text.match(/\S{1,6}$/)[0];
    var start = h.text.slice(0, h.text.length - tail.length);
    if (start) { parts.appendChild(el("mark", "sign-mark sign-mark-start", start)); }
    var keep = el("span", "sign-keep");
    keep.appendChild(el("mark", "sign-mark" + (start ? " sign-mark-end" : ""), tail));
    keep.appendChild(signNumber(h.sign));
    keep.appendChild(document.createTextNode(after));
    parts.appendChild(keep);
  }

  // The note shows the sign's title. The full reason is in the list below,
  // under the same number.
  function signNote(n, signs) {
    var note = el("span", "sign-note");
    note.lang = LANGUAGES[lang].tag;
    note.appendChild(signNumber(n));
    var title = el("span", "", signs[n - 1].title);
    // The card is laid out left to right, so an Arabic title needs its own direction.
    title.dir = "auto";
    note.appendChild(title);
    return note;
  }

  // Rebuilds one piece of text with its phrases marked and its notes added.
  function markText(node, found, signs, noted) {
    var text = node.nodeValue;
    var parts = document.createDocumentFragment();
    var at = 0;
    found.forEach(function (h, i) {
      parts.appendChild(document.createTextNode(text.slice(at, h.start)));
      at = h.start + h.text.length;
      var after = /^[.,!?;:>)]/.test(text.slice(at)) ? text.charAt(at) : "";
      appendMark(parts, h, after);
      if (noted.indexOf(h.sign) === -1) { h.note = true; noted.push(h.sign); }
      var end = sentenceEnd(text, at);
      at += after.length;
      if (found[i + 1] && found[i + 1].start < end) { found[i + 1].before = (h.before || []).concat(h); return; }
      parts.appendChild(document.createTextNode(text.slice(at, end)));
      (h.before || []).concat(h).forEach(function (f) {
        if (f.note) { parts.appendChild(signNote(f.sign, signs)); }
      });
      // A note already starts a new line, so drop the line break after it.
      at = text.charAt(end) === "\n" ? end + 1 : end;
    });
    parts.appendChild(document.createTextNode(text.slice(at)));
    node.parentNode.replaceChild(parts, node);
  }

  // Each phrase is marked where it first appears. Signs are numbered from the
  // top of the message down, and any sign with no words to mark comes last.
  // Returns the signs in that order, so the list below can match.
  function markSigns(container, scenario, signs) {
    container.classList.toggle("is-safe", !scenario.isScam);
    var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    var nodes = [], noted = [];
    while (walker.nextNode()) { nodes.push({ node: walker.currentNode, found: [] }); }
    (scenario.highlights || []).forEach(function (h) {
      nodes.some(function (n) {
        var start = n.node.nodeValue.indexOf(h.text);
        if (start === -1) { return false; }
        n.found.push({ sign: h.sign, text: h.text, start: start });
        return true;
      });
    });
    var order = [];
    nodes.forEach(function (n) {
      n.found.sort(function (a, b) { return a.start - b.start; });
      n.found.forEach(function (h) {
        if (order.indexOf(signs[h.sign - 1]) === -1) { order.push(signs[h.sign - 1]); }
      });
    });
    signs.forEach(function (sign) { if (order.indexOf(sign) === -1) { order.push(sign); } });
    nodes.forEach(function (n) {
      n.found.forEach(function (h) { h.sign = order.indexOf(signs[h.sign - 1]) + 1; });
      if (n.found.length) { markText(n.node, n.found, order, noted); }
    });
    return order;
  }

  /* ---------- Which messages to practice ---------- */

  // Puts a list in a random order (Fisher-Yates shuffle).
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  // n scams and n safe ones, picked at random from a list.
  function pick(list, n) {
    var scams = shuffle(list.filter(function (s) { return s.isScam; })).slice(0, n);
    var safe = shuffle(list.filter(function (s) { return !s.isScam; })).slice(0, n);
    return scams.concat(safe);
  }

  // Texts only: a fresh mix of 6 scams and 6 safe from all 24 texts.
  function textMix() {
    var all = [];
    textSets.forEach(function (s) { all = all.concat(s); });
    return shuffle(pick(all, Math.floor(textSets[0].length / 2)));
  }

  // All three kinds: 4 texts, 4 emails, and 4 calls, always 6 scams and 6 safe.
  // Each kind gives 2 scams and 2 safe, so the 6/6 balance always holds.
  function allMix() {
    var all = [];
    textSets.forEach(function (s) { all = all.concat(s); });
    var half = MIX_EACH / 2;
    return shuffle(pick(all, half).concat(pick(emailSet, half), pick(callSet, half)));
  }

  /* ---------- Situation note (some safe messages depend on what you know) ---------- */

  function drawContext(scenario, boxId, labelKey) {
    var box = $(boxId || "practice-context");
    var tr = translated(scenario);
    var text = (tr && tr.context) ? tr.context : scenario.context;
    box.textContent = "";
    if (!text) { box.hidden = true; return; }
    // A blue card with its own label so it stands out from the message.
    // Testers often skipped the old note and called real reminders scams.
    var icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("class", "context-icon");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("width", "30"); icon.setAttribute("height", "30");
    icon.setAttribute("viewBox", "0 0 24 24"); icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor"); icon.setAttribute("stroke-width", "2.2");
    icon.setAttribute("stroke-linecap", "round"); icon.setAttribute("stroke-linejoin", "round");
    [["circle", { cx: "12", cy: "12", r: "10" }], ["path", { d: "M12 11v6" }], ["path", { d: "M12 7.5h.01" }]]
      .forEach(function (p) {
        var n = document.createElementNS("http://www.w3.org/2000/svg", p[0]);
        Object.keys(p[1]).forEach(function (k) { n.setAttribute(k, p[1][k]); });
        icon.appendChild(n);
      });
    var body = el("span", "context-body");
    body.appendChild(el("strong", "context-label", t(labelKey || "contextLabel")));
    body.appendChild(el("span", "", text));
    box.appendChild(icon);
    box.appendChild(body);
    box.hidden = false;
  }

  /* ---------- Optional translation of the message ---------- */

  // Shows a "Translate this message" button under the English message.
  // Nothing is translated until the person asks for it.
  function drawTranslation(slotId, which, scenario) {
    var slot = $(slotId);
    slot.textContent = "";
    var tr = translated(scenario);
    if (!tr || !tr.message) {
      slot.hidden = true;
      return;
    }
    slot.hidden = false;
    var open = translationOpen[which];
    var panelId = slotId + "-panel";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "translate-btn";
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-controls", panelId);
    btn.textContent = t(open ? "hideTranslation" :
      (scenario.channel === "call" ? "translateCall" : "translateMessage"));
    btn.addEventListener("click", function () {
      translationOpen[which] = !translationOpen[which];
      drawTranslation(slotId, which, scenario);
      var again = slot.querySelector(".translate-btn");
      if (again) { again.focus(); }
    });
    slot.appendChild(btn);

    var panel = document.createElement("div");
    panel.className = "translate-panel";
    panel.id = panelId;
    panel.hidden = !open;

    var label = document.createElement("p");
    label.className = "translate-label";
    label.textContent = t("translationLabel");

    panel.appendChild(label);
    if (scenario.channel === "email" && tr.subject) {
      var subject = el("p", "translated");
      subject.lang = LANGUAGES[lang].tag;
      subject.appendChild(el("strong", "", t("subjectLabel") + " "));
      subject.appendChild(document.createTextNode(tr.subject));
      panel.appendChild(subject);
    }
    if (scenario.channel === "call") {
      addLines(panel, tr.message, LANGUAGES[lang].tag);
    } else {
      var text = el("p", "translated", tr.message);
      text.lang = LANGUAGES[lang].tag;
      panel.appendChild(text);
    }

    var note = el("p", "note", t("translationNote"));
    panel.appendChild(note);
    slot.appendChild(panel);
  }

  /* ---------- Practice round ---------- */

  // The first round of a kind, chosen on the home page.
  function firstMode(k) {
    if (k === "text") { return "main"; }
    return k;
  }

  // What the retry button on the results page starts next.
  function nextMode() {
    if (mode === "main" && textSets.length > 1) { return "round2"; }
    if (mode === "main" || mode === "round2" || mode === "textmix") { return "textmix"; }
    return mode;
  }

  function startRound(newMode) {
    stopSpeaking();
    mode = newMode;
    // Every round is shuffled, so the order never gives away an answer.
    if (mode === "round2") { scenarios = shuffle(textSets[1]); }
    else if (mode === "textmix") { scenarios = textMix(); }
    else if (mode === "email") { scenarios = shuffle(emailSet); }
    else if (mode === "call") { scenarios = shuffle(callSet); }
    else if (mode === "mix") { scenarios = allMix(); }
    else { scenarios = shuffle(textSets[0]); }
    current = 0;
    answers = [];
    showPractice();
  }

  function countLabel(index) {
    var values = { i: num(index + 1), n: num(scenarios.length) };
    // "Round 2" is only mentioned for the retry with new text messages.
    if (mode === "round2") {
      values.r = num(2);
      return t("roundMessageCount", values);
    }
    if (mode === "email") { return t("emailCount", values); }
    if (mode === "call") { return t("callCount", values); }
    if (mode === "mix") { return t("mixCount", values); }
    return t("messageCount", values);
  }

  // Words that change with the kind of message on screen.
  var CHANNEL_WORDS = {
    text: { chip: "chipText", question: "question", note: "practiceNote" },
    email: { chip: "chipEmail", question: "questionEmail", note: "practiceNoteEmail" },
    call: { chip: "chipCall", question: "questionCall", note: "practiceNoteCall" }
  };
  function channelWords(scenario) {
    return CHANNEL_WORDS[scenario.channel] || CHANNEL_WORDS.text;
  }

  /* ---------- Read-aloud for phone calls ---------- */

  // Uses the browser's built-in speech (no outside service). The caller's
  // lines are read in English; "You:" lines are skipped because those are
  // the listener's own words. A second voice is read a little lower so the
  // two people on the call sound different.
  var speaking = false;
  var speakToken = 0;      // ignores "ended" events from speech that was stopped
  function canSpeak() {
    return typeof window.speechSynthesis !== "undefined" &&
      typeof window.SpeechSynthesisUtterance !== "undefined";
  }

  function englishVoice() {
    var voices = [];
    try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
    var us = voices.filter(function (v) { return /^en[-_]US/i.test(v.lang); });
    var en = voices.filter(function (v) { return /^en/i.test(v.lang); });
    return us[0] || en[0] || null;
  }

  function stopSpeaking() {
    speakToken += 1;
    if (speaking && canSpeak()) { window.speechSynthesis.cancel(); }
    speaking = false;
    redrawListen();
  }

  function speakCall(scenario) {
    if (!canSpeak()) { return; }
    window.speechSynthesis.cancel();
    speakToken += 1;
    var token = speakToken;
    var voice = englishVoice();
    var lines = callLines(scenario.message).filter(function (line) {
      return !/^you$/i.test(line.label.trim());
    });
    var speakers = [];
    lines.forEach(function (line, index) {
      var u = new window.SpeechSynthesisUtterance(line.text);
      u.lang = "en-US";
      if (voice) { u.voice = voice; }
      if (speakers.indexOf(line.label) === -1) { speakers.push(line.label); }
      u.pitch = speakers.indexOf(line.label) === 1 ? 0.75 : 1;
      u.rate = /recorded/i.test(line.label) ? 0.9 : 0.95;
      if (index === lines.length - 1) {
        u.onend = function () {
          if (token !== speakToken) { return; }
          speaking = false;
          redrawListen();
        };
        u.onerror = u.onend;
      }
      window.speechSynthesis.speak(u);
    });
    speaking = lines.length > 0;
    redrawListen();
  }

  var listenSlots = [];   // the listen areas on screen, so they can be redrawn
  function drawListen(slotId, scenario) {
    var slot = $(slotId);
    slot.textContent = "";
    listenSlots = listenSlots.filter(function (s) { return s.id !== slotId; });
    if (scenario.channel !== "call" || !canSpeak()) { slot.hidden = true; return; }
    listenSlots.push({ id: slotId, scenario: scenario });
    slot.hidden = false;

    var btn = el("button", "listen-btn");
    btn.type = "button";
    var icon = el("span");
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = speaking ?
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>' :
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
    btn.appendChild(icon);
    btn.appendChild(el("span", "", t(speaking ? "stopListening" : "listen")));
    btn.addEventListener("click", function () {
      if (speaking) { stopSpeaking(); } else { speakCall(scenario); }
      var again = slot.querySelector(".listen-btn");
      if (again) { again.focus(); }
    });
    slot.appendChild(btn);
    slot.appendChild(el("p", "listen-note", t("listenNote")));
  }

  function redrawListen() {
    listenSlots.slice().forEach(function (s) {
      var focused = document.activeElement && $(s.id).contains(document.activeElement);
      drawListen(s.id, s.scenario);
      if (focused) {
        var btn = $(s.id).querySelector(".listen-btn");
        if (btn) { btn.focus(); }
      }
    });
  }

  function drawPractice() {
    var scenario = scenarios[current];
    $("practice-count").textContent = countLabel(current);
    $("screen-practice").classList.toggle("text-practice", (scenario.channel || "text") === "text");
    $("practice-fill").style.width = ((current + 1) / scenarios.length * 100) + "%";
    var cw = channelWords(scenario);
    $("practice-chip").textContent = t(cw.chip);
    $("practice-note").textContent = t(cw.note);
    $("practice-title").textContent = t(cw.question);
    drawContext(scenario);
    fillMessage($("practice-message"), scenario);
    drawListen("practice-listen", scenario);
    drawTranslation("practice-translate", "practice", scenario);
  }

  function showPractice() {
    translationOpen.practice = false;
    drawPractice();
    show("practice");
  }

  function answer(choice) {
    stopSpeaking();
    var scenario = scenarios[current];
    var saidScam = choice === "suspicious";
    var correct = saidScam === scenario.isScam;
    answers.push({ isScam: scenario.isScam, correct: correct });
    lastChoice = choice;
    if (scenario.nextSteps) { showStep(); } else { showFeedback(); }
  }

  /* ---------- "What would you do next?" ---------- */

  // Only some messages ask this, so it stays a real decision and not a
  // routine. It comes before the feedback, so it can't give the answer away.
  function drawStep() {
    var scenario = scenarios[current];
    $("step-count").textContent = countLabel(current);
    $("step-choice").textContent = choiceText();
    var list = $("step-list");
    list.textContent = "";
    stepOrder.forEach(function (index) {
      var btn = el("button", "btn btn-choice", stepWords(scenario, index).label);
      btn.type = "button";
      btn.addEventListener("click", function () { chooseStep(index); });
      list.appendChild(btn);
    });
    drawContext(scenario, "step-context");
    fillMessage($("step-message"), scenario);
    drawListen("step-listen", scenario);
    drawTranslation("step-translate", "step", scenario);
  }

  function showStep() {
    stepOrder = shuffle(scenarios[current].nextSteps.map(function (s, i) { return i; }));
    translationOpen.step = false;
    drawStep();
    show("step");
  }

  function chooseStep(index) {
    stopSpeaking();
    answers[current].step = index;
    showFeedback();
  }

  function choiceText() {
    return t("youChose", { choice: t(lastChoice === "suspicious" ? "seemsSuspicious" : "looksSafe") });
  }

  function showFeedback() {
    translationOpen.feedback = false;
    drawFeedback();
    show("feedback");
  }

  var STEP_TITLES = { good: "stepGoodTitle", weak: "stepWeakTitle", risky: "stepRiskyTitle" };

  // The next step gets a result box as large as the one for safe or
  // suspicious, just below it, in the order the questions were asked.
  function drawStepResult(scenario, chosen) {
    var box = $("step-result");
    var asked = chosen !== undefined;
    var good = asked && scenario.nextSteps[chosen].result === "good";
    box.hidden = !asked;
    if (!asked) { return; }
    var step = stepWords(scenario, chosen);
    box.classList.toggle("is-wrong", !good);
    $("step-result-title").textContent = t(STEP_TITLES[scenario.nextSteps[chosen].result]);
    $("step-result-choice").textContent = t("youChose", { choice: step.label });
    $("step-result-note").textContent = step.note;
    $("step-better").hidden = good;
    $("step-better-text").textContent = stepWords(scenario, bestStep(scenario)).label;
  }

  /* ---------- Feedback ---------- */

  // Wording depends on two things: was the message a scam, and did the
  // user get it right. Safe messages get their own wording so the app
  // teaches people how to check, not just to distrust everything.
  function drawFeedback() {
    var scenario = scenarios[current];
    var correct = answers[current].correct;
    var key = (scenario.isScam ? "scam" : "safe") + (correct ? "Right" : "Wrong");
    var info = explain(scenario);

    $("feedback-count").textContent = countLabel(current);
    $("result-box").classList.toggle("is-wrong", !correct);
    $("feedback-title").textContent = t(key + "Title");
    $("feedback-choice").textContent = choiceText();
    $("feedback-note").textContent = t(key + "Note");
    drawStepResult(scenario, answers[current].step);
    // Point back to the situation, since that is often how you can tell.
    drawContext(scenario, "feedback-context", "contextRecall");

    $("signs-title").textContent = t(scenario.isScam ? "warningSigns" : "howYouCanTell");
    fillMessage($("feedback-message"), scenario);
    var signs = markSigns($("feedback-message"), scenario, info.signs);
    var list = $("signs-list");
    list.textContent = "";
    signs.forEach(function (sign) {
      var item = document.createElement("li");
      var text = document.createElement("p");
      var strong = document.createElement("strong");
      strong.textContent = sign.title;
      text.appendChild(strong);
      text.appendChild(document.createTextNode(" " + sign.detail));
      item.appendChild(text);
      list.appendChild(item);
    });

    $("tip-title").textContent = t(scenario.isScam ? "whatToDo" : "stillNotSure");
    $("tip-text").textContent = info.tip;

    drawListen("feedback-listen", scenario);
    drawTranslation("feedback-translate", "feedback", scenario);
    var last = current === scenarios.length - 1;
    $("next-btn").textContent = t(last ? "seeResults" : "next");
  }

  function next() {
    stopSpeaking();
    if (current < scenarios.length - 1) {
      current += 1;
      showPractice();
    } else {
      drawDone();
      show("done");
    }
  }

  /* ---------- Results ---------- */

  // Scams and safe messages are scored separately, the same way the
  // pre/post quiz will be, so we can see whether people get better at
  // telling them apart and not just more suspicious overall.
  function drawDone() {
    var total = answers.length;
    var right = 0, scamTotal = 0, scamRight = 0, safeTotal = 0, safeRight = 0;
    answers.forEach(function (a) {
      if (a.correct) { right += 1; }
      if (a.isScam) {
        scamTotal += 1;
        if (a.correct) { scamRight += 1; }
      } else {
        safeTotal += 1;
        if (a.correct) { safeRight += 1; }
      }
    });

    $("done-title").textContent = mode === "round2" ? t("doneTitleRound", { r: num(2) }) : t("doneTitle");
    // After the main 12, the retry gives 12 new messages (round 2).
    // After that, it gives a fresh mix from all the messages.
    var again = $("again-btn");
    var upNext = nextMode();
    if (upNext === "round2") {
      again.textContent = t("retryNew", { n: num(textSets[1].length) });
    } else if (upNext === "textmix") {
      again.textContent = t("retryMixTexts");
    } else if (upNext === "mix") {
      again.textContent = t("retryMix");
    } else {
      again.textContent = t("retrySame");
    }

    // In a tester session, the results page leads on to the final quiz instead.
    var inStudy = study.active && study.step === "practice";
    again.hidden = inStudy;
    $("study-continue-btn").hidden = !inStudy;
    Array.prototype.forEach.call(screens.done.querySelectorAll("[data-go]"), function (b) { b.hidden = inStudy; });

    $("score-total").textContent = t("scoreTotal", { right: num(right), total: num(total) });
    $("score-scam").textContent = t("ofN", { a: num(scamRight), b: num(scamTotal) });
    $("score-safe").textContent = t("ofN", { a: num(safeRight), b: num(safeTotal) });
    $("bar-scam").style.width = (scamTotal ? scamRight / scamTotal * 100 : 0) + "%";
    $("bar-safe").style.width = (safeTotal ? safeRight / safeTotal * 100 : 0) + "%";
    drawStepScore();
  }

  // Next steps have their own score. Someone can judge a message correctly
  // and still do something risky, and one combined number would hide that.
  function drawStepScore() {
    var asked = 0, good = 0;
    var list = $("steps-list");
    list.textContent = "";
    answers.forEach(function (a, i) {
      if (a.step === undefined) { return; }
      asked += 1;
      if (scenarios[i].nextSteps[a.step].result === "good") { good += 1; return; }
      list.appendChild(el("li", "", stepWords(scenarios[i], bestStep(scenarios[i])).label));
    });
    $("score-step-row").hidden = !asked;
    $("score-step").textContent = t("ofN", { a: num(good), b: num(asked) });
    $("bar-step").style.width = (asked ? good / asked * 100 : 0) + "%";
    $("steps-review").hidden = good === asked;
  }

  /* ---------- Read-aloud on the Learn page ---------- */

  // Each section of the Learn page can be read aloud in the language the
  // page is showing, using the browser's own speech (nothing is sent to an
  // outside service). The button only appears when the device has a voice
  // for that language, so Spanish or Bengali text is never read by an
  // English voice. Each paragraph is spoken separately, which keeps some
  // browsers from cutting off long speech.
  var readingSection = null;   // the Learn section being read, if any
  var readToken = 0;           // ignores "ended" events from speech that was stopped

  function voiceFor(code) {
    var voices = [];
    try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
    var want = LANGUAGES[code].speech.toLowerCase();
    var re = new RegExp("^" + want.split("-")[0] + "([-_]|$)", "i");
    var all = voices.filter(function (v) { return re.test(v.lang); });
    // Prefer the exact voice (es-US, for example), then any voice for the language.
    var exact = all.filter(function (v) { return String(v.lang).toLowerCase().replace("_", "-") === want; });
    return exact[0] || all[0] || null;
  }

  function canRead() {
    if (!canSpeak()) { return false; }
    // English can use the device's default voice; other languages need their own voice.
    return lang === "en" || voiceFor(lang) !== null;
  }

  function readParts(section) {
    var parts = [];
    Array.prototype.forEach.call(section.querySelectorAll("h2, h3, p"), function (node) {
      if (node.closest(".read-slot")) { return; }
      if (node.children.length === 1 && node.firstElementChild.tagName === "A" &&
          node.textContent.trim() === node.firstElementChild.textContent.trim()) { return; }  // a link on its own
      var text = node.textContent.replace(/\s+/g, " ").trim();
      if (text) { parts.push(text); }
    });
    return parts;
  }

  function stopReading() {
    readToken += 1;
    if (readingSection && canSpeak()) { window.speechSynthesis.cancel(); }
    readingSection = null;
    drawReadButtons();
  }

  function startReading(section) {
    stopReading();
    var token = readToken;
    var voice = voiceFor(lang);
    var parts = readParts(section);
    parts.forEach(function (text, index) {
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = LANGUAGES[lang].speech;
      if (voice) { u.voice = voice; }
      u.rate = 0.9;
      if (index === parts.length - 1) {
        u.onend = function () {
          if (token !== readToken) { return; }
          readingSection = null;
          drawReadButtons();
        };
        u.onerror = u.onend;
      }
      window.speechSynthesis.speak(u);
    });
    readingSection = parts.length ? section : null;
    drawReadButtons();
  }

  function drawReadButtons() {
    var available = canRead();
    Array.prototype.forEach.call(document.querySelectorAll("[data-read]"), function (section) {
      var slot = section.querySelector(".read-slot");
      var hadFocus = document.activeElement && slot.contains(document.activeElement);
      slot.textContent = "";
      if (!available) { return; }
      var on = readingSection === section;
      var btn = el("button", "read-btn");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(on));
      var icon = el("span");
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = on ?
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>' :
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
      btn.appendChild(icon);
      btn.appendChild(el("span", "", words ? t(on ? "learnStop" : "learnListen") : (on ? "Stop reading" : "Read this part aloud")));
      btn.addEventListener("click", function () {
        if (readingSection === section) { stopReading(); } else { startReading(section); }
      });
      slot.appendChild(btn);
      if (hadFocus) { btn.focus(); }
    });
  }

  /* ---------- Tester session (pre/post quiz, only through the ?test link) ---------- */

  // A tester session runs: confidence rating, quiz A (10 messages, no
  // feedback), the warning-signs lesson, a practice round with the mix of
  // all three kinds, quiz B (10 different messages), confidence again, and
  // the 10 ease-of-use questions (System Usability Scale). The results are
  // shown at the end for the facilitator and kept only in this browser,
  // under a tester number, never a name. Nothing is sent anywhere.
  var QUIZ_URL = "quiz.json";
  var RESULTS_KEY = "ssl-study-results";
  var studyMode = /(^|[?&])test(=|&|$)/.test(window.location.search.slice(1));
  var quizSets = { pre: [], post: [] };
  var study = { active: false };
  var quizItems = [];
  var quizIndex = 0;
  var rateIndex = 0;
  var pauseKind = "";
  var lastResult = null;

  function minutesBetween(a, b) {
    if (!a || !b) { return ""; }
    return String(Math.max(1, Math.round((b - a) / 60000)));
  }

  function newStudy() {
    var code = String($("study-code").value || "").trim().slice(0, 12);
    return {
      active: true,
      code: code || "(none)",
      startLang: lang,
      step: "confPre",
      times: { start: Date.now() },
      confPre: null, confPost: null,
      pre: [], post: [], practice: null, sus: []
    };
  }

  function setStudyChrome(on) {
    // While a tester session is running, hide the "Home" links so a tester
    // can't leave the session by accident.
    Array.prototype.forEach.call(document.querySelectorAll(".progress-row [data-go='home']"), function (b) {
      b.hidden = on;
    });
  }

  /* Ratings: confidence (before and after) and the 10 ease-of-use questions */

  function rateConfig() {
    if (study.step === "confPre" || study.step === "confPost") {
      return {
        count: t(study.step === "confPre" ? "confBeforeCount" : "confAfterCount"),
        title: t("confQuestion"),
        note: t("confNote"),
        labels: [t("conf1"), t("conf2"), t("conf3"), t("conf4"), t("conf5")]
      };
    }
    return {
      count: t("susCount", { i: num(rateIndex + 1), n: num(10) }),
      title: t("sus" + (rateIndex + 1)),
      note: t("susNote"),
      labels: [t("agree1"), t("agree2"), t("agree3"), t("agree4"), t("agree5")]
    };
  }

  function drawRate() {
    var cfg = rateConfig();
    $("rate-count").textContent = cfg.count;
    $("rate-title").textContent = cfg.title;
    $("rate-note").textContent = cfg.note;
    var box = $("rate-options");
    box.textContent = "";
    cfg.labels.forEach(function (label, i) {
      var btn = el("button", "rate-btn");
      btn.type = "button";
      // The number and the words are both read out ("1 Not sure at all").
      btn.appendChild(el("span", "rate-num", num(i + 1)));
      btn.appendChild(document.createTextNode(" "));
      btn.appendChild(el("span", "", label));
      btn.addEventListener("click", function () { rate(i + 1); });
      box.appendChild(btn);
    });
  }

  function showRate() { drawRate(); show("rate"); }

  function rate(value) {
    if (study.step === "confPre") {
      study.confPre = value;
      startQuiz("pre");
    } else if (study.step === "confPost") {
      study.confPost = value;
      study.times.confPostEnd = Date.now();
      showPause("sus");
    } else if (study.step === "sus") {
      study.sus[rateIndex] = value;
      if (rateIndex < 9) {
        rateIndex += 1;
        showRate();
      } else {
        study.times.end = Date.now();
        finishStudy();
      }
    }
  }

  /* Quiz: like practice, but no feedback until the end */

  function startQuiz(which) {
    study.step = which;
    study.times[which + "Start"] = Date.now();
    quizItems = shuffle(quizSets[which]);
    quizIndex = 0;
    showQuiz();
  }

  function drawQuiz() {
    var scenario = quizItems[quizIndex];
    $("quiz-count").textContent = t(study.step === "pre" ? "quizCountPre" : "quizCountPost",
      { i: num(quizIndex + 1), n: num(quizItems.length) });
    $("quiz-fill").style.width = ((quizIndex + 1) / quizItems.length * 100) + "%";
    var cw = channelWords(scenario);
    $("quiz-chip").textContent = t(cw.chip);
    $("quiz-title").textContent = t(cw.question);
    drawContext(scenario, "quiz-context");
    fillMessage($("quiz-message"), scenario);
    drawListen("quiz-listen", scenario);
    drawTranslation("quiz-translate", "quiz", scenario);
  }

  function showQuiz() {
    translationOpen.quiz = false;
    drawQuiz();
    show("quiz");
  }

  function quizAnswer(choice) {
    stopSpeaking();
    var scenario = quizItems[quizIndex];
    var saidScam = choice === "suspicious";
    study[study.step].push({
      id: scenario.id, category: scenario.category, isScam: scenario.isScam,
      choice: choice, correct: saidScam === scenario.isScam
    });
    if (quizIndex < quizItems.length - 1) {
      quizIndex += 1;
      showQuiz();
      return;
    }
    study.times[study.step + "End"] = Date.now();
    if (study.step === "pre") {
      showPause("practice");
    } else {
      study.step = "confPost";
      showRate();
    }
  }

  /* Short pauses between the parts */

  function drawBreak() {
    if (pauseKind === "practice") {
      $("break-title").textContent = t("breakPracticeTitle");
      $("break-text").textContent = t("breakPracticeText");
      $("break-btn").textContent = t("breakPracticeBtn");
    } else if (pauseKind === "post") {
      $("break-title").textContent = t("breakPostTitle");
      $("break-text").textContent = t("breakPostText");
      $("break-btn").textContent = t("breakPostBtn");
    } else {
      $("break-title").textContent = t("breakSusTitle");
      $("break-text").textContent = t("breakSusText");
      $("break-btn").textContent = t("breakSusBtn");
    }
  }

  function showPause(which) {
    pauseKind = which;
    drawBreak();
    show("pause");
  }

  function pauseNext() {
    if (pauseKind === "practice") {
      study.step = "practice";
      kind = "mix";
      show("lesson");
    } else if (pauseKind === "post") {
      startQuiz("post");
    } else {
      study.step = "sus";
      rateIndex = 0;
      showRate();
    }
  }

  // Called from the lesson's start button and the results page.
  function studyPracticeStart() {
    study.times.practiceStart = Date.now();
    mode = "";
    startRound("mix");
  }

  function studyPracticeDone() {
    var right = answers.filter(function (a) { return a.correct; }).length;
    study.practice = { right: right, total: answers.length };
    study.times.practiceEnd = Date.now();
    showPause("post");
  }

  /* Scores and the summary */

  function scoreOf(list) {
    var r = { right: 0, total: list.length, scam: 0, scamTotal: 0, safe: 0, safeTotal: 0 };
    list.forEach(function (a) {
      if (a.correct) { r.right += 1; }
      if (a.isScam) { r.scamTotal += 1; if (a.correct) { r.scam += 1; } }
      else { r.safeTotal += 1; if (a.correct) { r.safe += 1; } }
    });
    return r;
  }

  // System Usability Scale: odd items count (answer - 1), even items count
  // (5 - answer); the total times 2.5 gives a score out of 100.
  function susScore(list) {
    if (list.length !== 10) { return null; }
    var sum = 0;
    list.forEach(function (v, i) { sum += (i % 2 === 0) ? v - 1 : 5 - v; });
    return sum * 2.5;
  }

  function missed(list) {
    return list.filter(function (a) { return !a.correct; }).map(function (a) {
      return a.category + " (" + (a.isScam ? "scam" : "safe") + ", answered " +
        (a.choice === "safe" ? "Looks safe" : "Seems suspicious") + ")";
    });
  }

  function buildResult() {
    var pre = scoreOf(study.pre), post = scoreOf(study.post);
    var d = new Date(study.times.start);
    return {
      code: study.code,
      date: d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2),
      language: study.startLang + (lang !== study.startLang ? " then " + lang : ""),
      pre: pre, post: post,
      change: post.right - pre.right,
      confPre: study.confPre, confPost: study.confPost,
      sus: susScore(study.sus), susAnswers: study.sus.slice(),
      practice: study.practice,
      minutes: {
        quiz1: minutesBetween(study.times.preStart, study.times.preEnd),
        practice: minutesBetween(study.times.practiceStart, study.times.practiceEnd),
        quiz2: minutesBetween(study.times.postStart, study.times.postEnd),
        total: minutesBetween(study.times.start, study.times.end)
      },
      missedPre: missed(study.pre),
      missedPost: missed(study.post)
    };
  }

  var LANG_NAMES = { en: "English", es: "Spanish", bn: "Bengali", zh: "Chinese" };
  function langLabel(code) {
    return String(code).split(" then ").map(function (c) { return LANG_NAMES[c] || c; }).join(", then ");
  }

  function resultRows(r) {
    return [
      ["Tester", r.code],
      ["Date", r.date],
      ["Language", langLabel(r.language)],
      ["Quiz before practice", r.pre.right + " of " + r.pre.total + " (scams caught " + r.pre.scam + " of " + r.pre.scamTotal +
        ", safe recognized " + r.pre.safe + " of " + r.pre.safeTotal + ")"],
      ["Quiz after practice", r.post.right + " of " + r.post.total + " (scams caught " + r.post.scam + " of " + r.post.scamTotal +
        ", safe recognized " + r.post.safe + " of " + r.post.safeTotal + ")"],
      ["Change", (r.change > 0 ? "+" : "") + r.change],
      ["Confidence (1 to 5)", "before " + r.confPre + ", after " + r.confPost],
      ["Ease of use (SUS, out of 100)", r.sus === null ? "not finished" : String(r.sus)],
      ["Practice round", r.practice ? r.practice.right + " of " + r.practice.total : ""],
      ["Minutes", "quiz 1: " + r.minutes.quiz1 + ", practice: " + r.minutes.practice + ", quiz 2: " + r.minutes.quiz2 +
        ", total: " + r.minutes.total],
      ["Missed in quiz 1", r.missedPre.length ? r.missedPre.join("; ") : "none"],
      ["Missed in quiz 2", r.missedPost.length ? r.missedPost.join("; ") : "none"]
    ];
  }

  function resultText(r) {
    return resultRows(r).map(function (row) { return row[0] + ": " + row[1]; }).join("\n");
  }

  var TABLE_HEAD = ["Tester", "Date", "Language", "Quiz 1 score", "Quiz 1 scams", "Quiz 1 safe",
    "Quiz 2 score", "Quiz 2 scams", "Quiz 2 safe", "Change", "Confidence before", "Confidence after",
    "SUS", "Practice score", "Minutes total", "Missed in quiz 1", "Missed in quiz 2",
    "SUS answers (1-10)"];
  function tableRow(r) {
    return [r.code, r.date, langLabel(r.language), r.pre.right, r.pre.scam, r.pre.safe,
      r.post.right, r.post.scam, r.post.safe, r.change, r.confPre, r.confPost,
      r.sus === null ? "" : r.sus, r.practice ? r.practice.right : "", r.minutes.total,
      r.missedPre.join("; "), r.missedPost.join("; "), (r.susAnswers || []).join(" ")].join("\t");
  }

  function loadResults() {
    try {
      var list = JSON.parse(localStorage.getItem(RESULTS_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function saveResult(r) {
    var list = loadResults();
    list.push(r);
    try { localStorage.setItem(RESULTS_KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
  }

  function finishStudy() {
    lastResult = buildResult();
    var saved = saveResult(lastResult);
    study.active = false;
    study.step = "";
    setStudyChrome(false);
    drawSummary();
    $("summary-status").textContent = saved ? "Saved on this device." :
      "This browser would not save the results. Copy them now before closing the page.";
    show("summary");
  }

  function drawSummary() {
    if (!lastResult) { return; }
    var r = lastResult;
    $("summary-before").textContent = t("summaryBefore", { right: num(r.pre.right), total: num(r.pre.total) });
    $("summary-after").textContent = t("summaryAfter", { right: num(r.post.right), total: num(r.post.total) });
    var dl = $("fac-list");
    dl.textContent = "";
    resultRows(r).forEach(function (row) {
      dl.appendChild(el("dt", "", row[0]));
      dl.appendChild(el("dd", "", String(row[1])));
    });
  }

  // Copy to the clipboard; if the browser won't allow it, show the text in
  // a box so it can be selected and copied by hand.
  function copyText(text, box, status) {
    box.value = text;
    function fallback() {
      box.hidden = false;
      box.focus();
      box.select();
      status.textContent = "Copying is blocked here. The text is selected in the box below: copy it by hand.";
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        status.textContent = "Copied.";
      }, fallback);
    } else {
      fallback();
    }
  }

  function drawSaved() {
    var list = loadResults();
    $("saved-count").textContent = list.length === 1 ? "1 saved session." : list.length + " saved sessions.";
    var ul = $("saved-list");
    ul.textContent = "";
    list.forEach(function (r) {
      ul.appendChild(el("li", "", r.code + ", " + r.date + ": quiz " + r.pre.right + " to " + r.post.right +
        " of 10, confidence " + r.confPre + " to " + r.confPost + ", SUS " + (r.sus === null ? "-" : r.sus)));
    });
    $("saved-copy-btn").disabled = !list.length;
    $("saved-clear-btn").disabled = !list.length;
  }

  var clearArmed = false;
  function clearSaved() {
    var btn = $("saved-clear-btn");
    if (!clearArmed) {
      clearArmed = true;
      btn.textContent = "Tap again to delete all saved results";
      $("saved-status").textContent = "Copy the results first if you still need them.";
      return;
    }
    clearArmed = false;
    btn.textContent = "Delete saved results";
    try { localStorage.removeItem(RESULTS_KEY); } catch (e) { /* nothing saved */ }
    $("saved-status").textContent = "Saved results deleted from this device.";
    drawSaved();
  }

  function showStudyStart() {
    study = { active: false };
    setStudyChrome(false);
    $("saved-text").hidden = true;
    $("saved-status").textContent = "";
    drawSaved();
    show("studyStart");
  }

  function beginStudy() {
    if (!words || !quizSets.pre.length || !quizSets.post.length) {
      $("saved-status").textContent = "The quiz messages didn't load. Check the internet connection and refresh.";
      return;
    }
    study = newStudy();
    setStudyChrome(true);
    showRate();
  }

  function wireStudy() {
    $("study-begin-btn").addEventListener("click", beginStudy);
    $("break-btn").addEventListener("click", pauseNext);
    $("study-continue-btn").addEventListener("click", studyPracticeDone);
    Array.prototype.forEach.call(document.querySelectorAll("[data-quiz-answer]"), function (btn) {
      btn.addEventListener("click", function () { quizAnswer(btn.getAttribute("data-quiz-answer")); });
    });
    $("summary-copy-btn").addEventListener("click", function () {
      copyText(resultText(lastResult), $("summary-text"), $("summary-status"));
    });
    $("summary-new-btn").addEventListener("click", function () {
      $("study-code").value = "";
      $("summary-text").hidden = true;
      showStudyStart();
    });
    $("saved-copy-btn").addEventListener("click", function () {
      var rows = [TABLE_HEAD.join("\t")].concat(loadResults().map(tableRow));
      copyText(rows.join("\n"), $("saved-text"), $("saved-status"));
    });
    $("saved-clear-btn").addEventListener("click", clearSaved);
  }

  function loadQuiz() {
    return getJSON(QUIZ_URL).then(function (data) {
      quizSets.pre = (data && data.pre) || [];
      quizSets.post = (data && data.post) || [];
    });
  }

  /* ---------- Loading the data files ---------- */

  function getJSON(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) { throw new Error("HTTP " + response.status); }
      return response.json();
    });
  }

  function loadData() {
    var status = $("load-status");
    // Words load first so the page switches language as early as possible.
    // Practice can't run without them (the questions, results, and buttons
    // would be blank), so if either file fails the choices stay disabled.
    wordsReady = getJSON(WORDS_URL).then(function (data) {
      words = { en: data.en };
      applyWords();
    });
    var languageReady = setLanguage(startingLanguage());
    wordsReady
      .then(function () { return Promise.all([getJSON(DATA_URL), languageReady]); })
      .then(function (loaded) { return loaded[0]; })
      .then(function (data) {
        sets = (data && data.sets) || [];
        textSets = sets.filter(function (s) { return (s.channel || "text") === "text"; })
          .map(function (s) { return s.scenarios; });
        sets.forEach(function (s) {
          if (s.channel === "email") { emailSet = emailSet.concat(s.scenarios); }
          if (s.channel === "call") { callSet = callSet.concat(s.scenarios); }
        });
        if (!textSets.length || !textSets[0].length) { throw new Error("No scenarios"); }
        scenarios = textSets[0];
        applyWords();
        Array.prototype.forEach.call(document.querySelectorAll("[data-kind]"), function (btn) {
          var k = btn.getAttribute("data-kind");
          var empty = (k === "email" && !emailSet.length) || (k === "call" && !callSet.length) ||
            (k === "mix" && (!emailSet.length || !callSet.length));
          btn.disabled = empty;
        });
        status.textContent = "";
      })
      .catch(function () {
        loadFailed = true;
        // Without words, the page keeps showing its built-in English text.
        status.textContent = words ? t("loadError") :
          "The practice messages didn't load. Check your internet connection, then refresh the page.";
      });
  }

  /* ---------- Wiring up the buttons ---------- */

  function init() {
    // The app has started, so the page's own "didn't load" message isn't needed.
    $("not-started").remove();
    loadTextSize();
    document.querySelector("main").addEventListener("click", ignoreExtraTaps, true);
    Array.prototype.forEach.call($("lang-select").querySelectorAll("option"), function (option) {
      if (!isOffered(option.value)) { option.remove(); }
    });
    $("lang-select").addEventListener("change", function () { setLanguage(this.value, true); });

    $("theme-btn").setAttribute("aria-checked", String(isDark()));
    $("theme-btn").addEventListener("click", function () { setTheme(!isDark()); });
    $("size-normal").addEventListener("click", function () { setTextSize("normal"); });
    $("size-large").addEventListener("click", function () { setTextSize("large"); });

    // People pick what to practice, then see the warning signs first.
    Array.prototype.forEach.call(document.querySelectorAll("[data-kind]"), function (btn) {
      btn.addEventListener("click", function () {
        kind = btn.getAttribute("data-kind");
        show("lesson");
      });
    });
    $("lesson-start-btn").addEventListener("click", function () {
      if (study.active && study.step === "practice") { studyPracticeStart(); return; }
      mode = "";
      startRound(firstMode(kind));
    });
    $("again-btn").addEventListener("click", function () { startRound(nextMode()); });
    $("next-btn").addEventListener("click", next);

    Array.prototype.forEach.call(document.querySelectorAll("[data-answer]"), function (btn) {
      btn.addEventListener("click", function () { answer(btn.getAttribute("data-answer")); });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-go]"), function (btn) {
      btn.addEventListener("click", function () { show(btn.getAttribute("data-go")); });
    });
    // The browser's back and forward buttons move between places in the app.
    if (!studyMode) {
      try { history.replaceState({ place: "home" }, ""); } catch (e) { /* fine */ }
      window.addEventListener("popstate", onHistory);
    }
    // The Practice and Learn tabs under the header.
    Array.prototype.forEach.call(document.querySelectorAll(".tab-btn"), function (tab) {
      tab.addEventListener("click", function () { show(tab.getAttribute("data-tab")); });
    });
    drawReadButtons();
    if (canSpeak() && window.speechSynthesis.addEventListener) {
      // Voices often load a moment after the page does.
      window.speechSynthesis.addEventListener("voiceschanged", drawReadButtons);
    }

    loadData();
    if (studyMode) {
      // Testers stay inside the session, so the tabs are hidden.
      $("tabs").hidden = true;
      // The tester link opens straight to the tester session.
      wireStudy();
      showStudyStart();
      loadQuiz().catch(function () {
        $("saved-status").textContent = "The quiz messages didn't load. Check the internet connection and refresh.";
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

# Scam-Safety Practice Lab

I built this free web app so older adults can practice spotting scam texts, emails, and phone calls in a safe place. You read a realistic message or call, decide if it looks safe or suspicious, and then the app explains why. For scams it shows the warning signs, and for real messages it shows how you could tell they were real. Every answer ends with one thing to do next.

I got the idea from watching my parents struggle with technology, and I wanted to make something they could use on their own. It started as my senior project at NYU School of Professional Studies in Fall 2026. The course is over, and I am now building it further on my own.

## Latest update: 13 languages

The app now works in 13 languages. I added French, Portuguese, Russian, Indonesian, Hindi, Arabic, Vietnamese, Tagalog, and Korean to the English, Spanish, Bengali, and Chinese it already had. That covers ten of the most spoken languages in the world, plus three that many families in the U.S. speak at home. Each one has the buttons, the lesson, the feedback, the Learn page, and a translation of every practice message. The practice messages themselves still stay in English.

A row of 13 buttons wouldn't fit, so you now pick your language from a list at the top, and each language is written in its own name. Arabic reads from right to left, so the whole page flips for it, while the English messages still read from left to right.

No fluent speaker has reviewed the nine new translations. The app says so at the top of the page in each of those languages and points people to the English if something is unclear.

Each language is in its own file and only downloads when someone picks it, so the page is lighter for everyone. The new languages use fonts already on the phone or computer.

## Earlier update: a new look, with the signs marked on the message

I redesigned how the whole app looks. The pages are white with bright yellow where it matters most, like a highlighter, and there are new drawings for texts, emails, calls, and each of the eight common scams on the Learn page. Each kind of message has its own color, and the color never tells you if it's safe. The practice messages, the lesson, and the scoring work the same as before.

The answer page changed the most. It used to list the warning signs under a button that showed the message again. Now the message stays on the page with the exact words highlighted and numbered, and the full list below uses the same numbers. Real messages work the same way, with the words that helped show they were real. Some signs have no words to point to, like "It doesn't ask for anything," so those are only in the list.

On the home page, the practice choices now come before "Why practice?" so you can start sooner. The top of the page also takes up about half as much space on a phone.

I also picked new fonts. Headlines use Bricolage Grotesque, and everything you read uses Atkinson Hyperlegible Next, the newer version of the font I had before. I compared a few options, and one of them made a capital I and a small l look almost the same. That's a problem in an app that teaches people to read web addresses closely.

The app now always opens in its light version, and there is a Dark mode switch at the top. Before this, it copied your device's setting, so some people saw a dark page without choosing it. The app remembers your choice on that device.

## Earlier update: what would you do next?

On about one in three practice messages, the app now asks a second question before the feedback: "What would you do next?" You pick from three choices, like opening the store's app, replying, or tapping the link. I added it because spotting a scam is only half of staying safe. Someone who isn't sure about a message is still fine if their next step is a good one.

If the choice is risky or there is a better one, the feedback says so in its own box, right under the safe or suspicious answer, and tells you what to do instead. Next steps have their own score on the results page, because someone can judge a message correctly and still do something risky. The best answer isn't always to check. Sometimes it's fine to just reply to your daughter, and sometimes there is nothing to do.

I also rewrote parts of 21 practice messages. Some gave away the answer without reading them, because most scam texts came from a (555) number and most real ones didn't. Others taught people to trust something a scammer can fake, like a saved name, a familiar voice, or an email address. The real Chase call used to ask people to press a button, and now it asks them to hang up and call the number on their card. The quiz messages in `quiz.json` are unchanged, but practice is different now, so sessions from before and after this update shouldn't be treated as the same test.

No fluent speaker has reviewed the new Spanish, Bengali, and Chinese text yet. The app now says so in all three languages, and points people to the English if something is unclear.

## Earlier update: more reliable

I fixed three problems. A quick double tap no longer answers two questions at once. If part of the app doesn't load, it now says so instead of opening practice with blank buttons. And the audio for a phone call now stops properly if you stop it and start it again quickly.

I also added automatic checks for the messages and translations. They run with `node --test` and need nothing else installed. `node tools/content-report.mjs` shows whether something other than the message itself, like the kind of sender, could give away the answer.

## Earlier update: Chinese

The app now has a fourth language, Simplified Chinese (中文). Chinese is the most common language spoken at home in the U.S. after English and Spanish, so it reaches a large group of older adults who may be more comfortable reading Chinese. Everything that is available in Spanish and Bengali is available in Chinese: the buttons and instructions, the lesson, the feedback, the Learn page, and a translation of every practice message and quiz message. The practice messages themselves still stay in English.

No native speaker has reviewed the Chinese yet, so I added a short note at the top of the page, shown only in Chinese, saying the translation hasn't been reviewed and that the English is the version to rely on. The page uses the Chinese font already on the phone or computer, so nothing extra downloads, and read aloud uses a Chinese voice when the device has one. I added only translations to `quiz.json`; the English quiz messages are unchanged.

## Earlier update: harder to guess, closer to real scams, and a working back button

When I reviewed the practice messages, I found patterns that could give away the answer without reading the message. Almost every real message had a Situation note and almost no scam did, every scam text came from an unknown number, and the first round always showed the messages in the same order. Someone could score well by spotting those patterns instead of learning to check a message.

So I changed four things. Situation notes now appear on scams too, like "You ordered a gift online a few days ago" before a fake delivery text, because real scams often match something in your life. Those scams have a new warning sign that explains why being a customer or expecting a package doesn't make a message real. I took the note off three real messages that make sense without it. Two scam texts now show a company name or an email address as the sender, with a sign explaining that a sender name can be faked, and two real texts come from ordinary phone numbers. Every practice round is now shuffled. The lesson also reminds people that a scam can match their situation, so they should still check what the message asks them to do.

I also fixed three other things from my review. The browser's back button now moves back one step inside the app (Learn, home, the lesson, or the practice round) instead of leaving the site, and it never reopens a message you already answered. Three real messages used "There's no link" as a reason they were safe, which isn't true in real life, since real delivery and bank texts often include links. They now teach that you don't need the link because you can open the app yourself. The fourth warning sign now names the payment methods scammers ask for: gift cards, cryptocurrency, wire transfers, and payment apps like Zelle. And the Learn page has two new cards, for investment and crypto offers and for romance scams, since the FBI reports these cause some of the biggest losses for people over 60.

I did not change the quiz messages in `quiz.json`, so the results from my five tester sessions can still be compared with any future sessions. The new Spanish and Bengali text needs a review by native speakers.

## Earlier update: a Learn tab

The app now has two tabs at the top: Practice and Learn. Practice holds everything I built before. Learn is a page where people can read about scams at their own pace without having to practice first. The first person who tried the app asked how to learn more and how to recognize a scam they had never seen before, so I wanted a place for that.

The Learn page covers eight common scams (bank alerts, fake deliveries, Medicare, tech support, family emergency calls, fake bills, investment and crypto offers, and romance scams), the four warning signs, how to check if a message is real using contact information you already trust, what to do if you already clicked, replied, or paid, and where to report a scam and get help. The section on checking a message also reminds people that many messages are real, so the goal is to check, not to distrust everything.

Like the rest of the app, the Learn page works in English, Spanish, and Bengali, and the links go to the Spanish FTC pages when Spanish is chosen. Each section has a button that reads it aloud in the chosen language with the device's own voice. That button only shows up when the device has a voice for that language, so Bengali text is never read by an English voice. The home page also has a link to the Learn page for people who are new to this. The tabs are hidden in tester mode, so testers stay inside their session.

I tested it on a phone, a small 320 pixel phone with large text, and a laptop, in light and dark mode and all three languages. axe found no WCAG 2.2 AA problems, nothing scrolls sideways, and the practice rounds still work the same. The new Spanish and Bengali text still needs a review by native speakers.

## Earlier update: making the Situation note easier to see

Some real messages only make sense if you know what happened before them, like a reminder for an appointment you booked. For those, the app shows a short Situation note above the message. When I tested the app with five people over 50, every real message they marked as suspicious was one of these. They were skipping right past the note.

So I changed three things. The note is now a blue card with an icon and a bold label, so it stands out from the message. After you answer, the feedback screen shows the situation again under "Remember the situation," since that is usually how you could have told the message was real. And the warning signs lesson now tells people to read the Situation note first.

## Sprint 3: tester sessions with a before and after quiz

I run usability testing inside the app through a separate link: **https://arn8154-nyu.github.io/Scam-Safety-Lab/?test**. Regular visitors never see this part.

A tester session goes in this order. The tester rates how confident they are (1 to 5), takes a first quiz of 10 messages, learns the 4 warning signs, practices with a mix of 12 texts, emails, and calls with feedback, takes a final quiz of 10 different messages, rates their confidence again, and answers 10 ease of use questions. Those questions come from the System Usability Scale, reworded in plain language so they talk about "this app." At the end there is a summary.

The two quizzes are in `quiz.json`. Each one has 5 scams and 5 safe messages, split into 4 texts, 3 emails, and 3 calls. I matched the messages in pairs (the `pair` number) so both quizzes are about equally hard, and none of them appear in the regular practice. The quiz doesn't say if an answer is right or wrong until the end, but the Translate and Listen buttons work the same as in practice, and the order is shuffled for every tester.

I score each quiz two ways: scams caught and safe messages recognized. That way I can see if people actually got better at telling them apart, and not just more suspicious of everything. The ease of use score is worked out the standard way. For questions 1, 3, 5, 7, and 9, I take the answer and subtract 1. For questions 2, 4, 6, 8, and 10, I subtract the answer from 5. Then I add everything up and multiply by 2.5 to get a score out of 100.

The summary shows the tester both quiz scores in their own language. Below that is a section in English for me with the tester number, date, language, both scores, the change, confidence before and after, the ease of use score, the practice score, minutes per part, and which messages they missed. A "Copy these results" button copies it all as text.

Each finished session is saved only in that browser, under a tester number and never a name. The tester start page has a "Saved results on this device" section where I can copy every session as a table to paste into a spreadsheet, or delete them.

I also hid the Home links during a session so nobody leaves by accident. On phones, buttons only change color when you hover with a mouse, so a tapped answer doesn't look already picked on the next question.

## Sprint 2, part 2: emails, phone calls, and a full accessibility check

The home page now asks what you want to practice: text messages (12, then 12 new ones if you try again), emails (8), phone calls (8), or a mix of all three. The mix has 4 texts, 4 emails, and 4 calls, always 6 scams and 6 safe messages, picked fresh each time.

The 8 emails include 4 scams (a fake antivirus renewal charge, a copycat store website, a gift card favor from someone pretending to be a person you know, and a fake tax refund) and 4 real ones (an order notice, a bank statement, a newsletter, and a patient portal notice). The 8 calls include 4 scams (a grandchild in trouble call, with a note that voices can now be copied with AI, a fake bank fraud call asking for a code, a fake tech support call, and a fake Social Security robocall) and 4 real ones (a pharmacy call, an appointment confirmation, a bank fraud alert, and a call from a family member).

I paired real and fake messages from the same company across different kinds. For example, there is a fake Chase call asking for a code and a real Chase alert that only asks you to answer yes or no. The point is to teach people how to check, not to distrust everything.

Emails show the sender's name and full address, the subject, and the message. Calls show the caller ID and what you hear, with one speaker per line. You can also have a call read out loud in English using your device's own voice. This uses the browser's speech feature, so nothing gets sent to an outside service. The second person on the call is read in a lower voice, and your own lines are skipped.

Emails and calls stay in English like the texts, with the same Translate button (email translations include the subject). The warning signs lesson, the safe way to check, and the results page now cover all three kinds, for example "Caller ID and email names can be faked." I also switched to real bank and pharmacy names (Chase, Capital One, CVS, Walgreens), using their real text short codes where they show up, and added a note on the home page that the app isn't connected to any of these companies.

## Sprint 2, part 1: languages, an intro, a warning signs lesson, and help resources

The main practice became 12 text messages (6 scams and 6 safe), including real and fake pairs from the same type of sender, like a delivery company, a family member, and a bank. The results page has a retry button. The first retry gives 12 new messages you haven't seen yet (shown as Round 2), and after that you get a fresh mix of 6 scams and 6 safe messages from all 24.

I added the Situation note in this sprint for real messages that are only safe because of something you already know, like "You just opened your bank's app and are signing in."

My first tester's feedback shaped a lot of this sprint. They asked how they could know a message is a scam if they had never seen that kind before, so I added a short lesson before practice. It teaches 4 warning signs: it rushes or scares you, it wants you to tap a link or call a number, you didn't sign up for it, and it asks for money, gift cards, passwords, codes, or secrecy. It also covers the safe way to check and reminds people that real messages exist too. They also needed the purpose explained before they started, so the home page now has a "Why practice?" section. It explains what scam texts are and how common they are (the FTC says people reported losing $470 million to text scams in 2024). The tester missed the fake delivery text, so I rewrote that scenario's third sign to explain that delivery companies only text about a problem if you signed up for updates. Expecting a package doesn't make a text real.

The results screen now has a "Learn more and get help" section. It tells you to forward scam texts to 7726, how to report to the FTC (Spanish users get ReporteFraude.ftc.gov and the FTC's Spanish guide), where to find the FTC's guide to scam texts, and the number for the free AARP Fraud Watch Network Helpline (877 908 3360, with translation available) with a button to call it.

Instructions, buttons, feedback, and results can be shown in English, Español, বাংলা (Bengali), or 中文 (Simplified Chinese, added later). The practice messages stay in English on purpose, because that's how real scam texts usually show up, and the app explains this. In Spanish or Bengali, a "Translate this message" button shows a translation under the English. It stays closed until you tap it and never replaces the English, so people still learn what the real message looks like. Links, phone numbers, and company names aren't translated. A note in your language also suggests using your phone's or computer's translation feature for real messages, copying only the words and never tapping links.

Each language is listed in its own name so anyone can find theirs. The app remembers your choice, and on a first visit it uses your device's language if the app has it. Bengali uses Bengali numbers and the Noto Sans Bengali font, since the other fonts don't have Bengali letters. The page's language tag changes with the setting and the English messages are tagged as English, so screen readers pronounce both correctly. A native speaker checked the first Bengali translations, and the newer Spanish and Bengali text still needs a final review.

## Sprint 1

The first version had six practice text messages, three scams and three safe ones (these are now part of the 12 message set). It gave feedback for all four outcomes: scam caught, scam missed, safe recognized, and safe flagged. Results scored scams and safe messages separately. It had a text size control (A and A+), large buttons, and one task per screen. The layout was built for phones first and switches to two columns on laptops and tablets, with light and dark mode following the device setting.

## What's next

I still plan to add a saved progress tracker, so people can see how they are doing over time, and a family view so relatives can help someone practice.

## How it's built

I wrote it in plain HTML, CSS, and JavaScript, with no frameworks and no build step. It's hosted on GitHub Pages.

| File | What it does |
|---|---|
| `index.html` | The page structure: the Practice and Learn tabs, home, Learn page, lesson, practice, feedback, results, and tester screens |
| `styles.css` | Layout, colors, text sizes, and the phone and laptop layouts |
| `theme.js` | Turns dark mode on before the page is drawn, if you chose it before |
| `app.js` | Loads the scenarios, switches tabs, runs practice and tester sessions, shows feedback, counts results, and reads the Learn page aloud |
| `scenarios.json` | The practice texts, emails, and calls with their feedback, kept separate from the code. It has two sets of 12 texts (main practice and retry), 8 emails, and 8 calls. |
| `quiz.json` | The two quizzes used in tester sessions |
| `tools/` | The local web server, the content report, and a script that keeps the English text in `index.html` up to date |
| `tests/` | Automatic checks for the messages and translations |
| `translations.json` | Every word the app shows (buttons, instructions, feedback, results) in English |
| `languages/` | One file for each other language, with the app's words and a translation of every practice message |
| `atkinson-hyperlegible-next-latin.woff2` | Atkinson Hyperlegible Next, a font made for readers with low vision, used for reading text (license in `OFL-LICENSE.txt`) |
| `bricolage-grotesque-latin-750.woff2` | Bricolage Grotesque, used for headlines and buttons (license in `BRICOLAGE-OFL-LICENSE.txt`) |
| `noto-sans-bengali-*.woff2` | Noto Sans Bengali, used only for Bengali letters (license in `NOTO-OFL-LICENSE.txt`) |

## Adding a scenario

To add a scenario, add an entry to a set's `scenarios` list in `scenarios.json`. It needs an `id`, a `channel` (`text`, `email`, or `call`), `isScam` (true or false), a `category`, `sender`, `time`, `message`, three `signs` (each with a `title` and `detail`), a `tip`, a `highlights` list (the exact words to mark in the message, each with the number of its sign; it can be empty), an optional `context` (the situation the person is in), optional `nextSteps` (three choices, each with a `label`, a `note`, and a `result` of `good`, `weak`, or `risky`), and then a translation of the message, signs, tip, context, and next steps under the same `id` in every file in `languages/`. Emails also need a `senderAddress` and `subject`. Calls are written with one speaker per paragraph, each starting with a label like `Caller:` or `You:`. The people, phone numbers, and scam websites are all made up. Real company names are only there to show what real and fake messages from them look like.

## Privacy and security

There are no accounts, and the app doesn't collect any personal information. Practice answers aren't saved or sent anywhere. The only things stored in the browser are your text size, language, and dark mode settings. In tester sessions only (the `?test` link), each finished session's results are saved under a tester number on that device and never sent anywhere.

Read aloud uses the browser's own speech, so call text never leaves the device. The fonts are hosted with the app, so the page doesn't make requests to other websites. A Content Security Policy only lets the app's own files load, and scenario text is always shown as plain text, never as HTML, so nothing in the data files can run as code.

## Running it

GitHub Pages serves the site straight from this repository. To test it on your own computer, you need to run it through a local web server (with Node installed, run `node tools/serve.mjs` and open http://localhost:8000), because browsers block loading `scenarios.json` if you just open `index.html` from a folder.

## Accessibility check (November 15, 2026)

I ran the axe accessibility checker, version 4 (the WCAG 2.0, 2.1, and 2.2 A and AA rules) on every screen: home, lesson, practice, feedback with the message shown again, and results. I checked texts, emails, calls, and the mix, in English, Spanish, and Bengali, on a phone size screen (390 by 844) and a laptop size screen (1280 by 800). That was 92 screen checks with 0 violations.

On the home page, Lighthouse 12 gave it 100 for Accessibility on both phone and desktop, 96 for Best Practices, and 93 (phone) and 100 (desktop) for Performance on a local test server.

Everything can be used with just a keyboard, using Tab and Enter, and focus moves to each new screen's heading. At 320 pixels wide with large text in Bengali, the longest language, nothing scrolls sideways on any practice item or screen. I later checked the tester screens and the new Situation card the same way, in all three languages, with 0 violations.

Still to do: a WAVE check on the live site and a screen reader pass with VoiceOver on iPhone.

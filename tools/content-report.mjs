// Shows whether something other than the message itself gives away the answer.
// Run it whenever practice or quiz messages change: node tools/content-report.mjs
// It reports and never fails, because some clues are real warning signs (a
// deadline, for example). A person has to judge which ones are a problem.
import { practice, quiz } from "./content.mjs";

const median = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];
const CLUES = {
  "Situation note": (m) => Boolean(m.context),
  "Sender is a (555) number": (m) => m.sender.includes("(555)"),
  "Contains a web address": (m) => /\b[a-z0-9-]+\.(com|net|org|gov|info|co|club)\b/i.test(m.message),
  "Contains a phone number": (m) => /\d{3}\)?[-. ]\d{3}[-. ]\d{4}/.test(m.message),
  "Mentions a dollar amount": (m) => m.message.includes("$"),
  "Longer than the group's median": (m, group) => m.message.length > median(group.map((x) => x.message.length)),
};
// A clue is worth a look when guessing from it alone is right this often.
const WARN_AT = 0.7;

function report(title, group) {
  const scams = group.filter((m) => m.isScam);
  const safe = group.filter((m) => !m.isScam);
  console.log(`\n${title}: ${scams.length} scams, ${safe.length} safe`);
  for (const [name, test] of Object.entries(CLUES)) {
    const inScams = scams.filter((m) => test(m, group)).length;
    const inSafe = safe.filter((m) => test(m, group)).length;
    const hits = inScams + safe.length - inSafe;
    const best = Math.max(hits, group.length - hits);
    const flag = best / group.length >= WARN_AT ? "  <-- check" : "";
    console.log(`  ${name.padEnd(32)} scams ${inScams}, safe ${inSafe}; guessing from it alone gets ${best} of ${group.length}${flag}`);
  }
}

for (const channel of ["text", "email", "call"]) {
  report(`Practice ${channel}s`, practice.filter((m) => m.channel === channel));
}
report("Quiz before practice", quiz.pre);
report("Quiz after practice", quiz.post);

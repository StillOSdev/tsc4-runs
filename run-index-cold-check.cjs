#!/usr/bin/env node
'use strict';
/*
 * run-index-cold-check.cjs - an INDEPENDENT reader of the row rule published by
 * github.com/holistis/x402-run-index, for the index of suite runs in
 * x402-foundation/tsc#4.
 *
 * WHY THIS EXISTS. Nine runners now depend on one classifier of a four-clause
 * rule, and the index has no second implementation. Its own checks pass (71/71
 * tests, offline 0 problems, online 0 problems), which is exactly the condition
 * under which a second reading is worth something: a green run tells you the
 * implementation agrees with itself.
 *
 * INDEPENDENCE, stated exactly. Written only from README.md of that repository -
 * "The rule" (parts 1-4) and "What a row holds" (figures, not_figures, pins).
 * NOT opened: scripts/lib.mjs, scripts/build.mjs, test/index.test.mjs. The
 * plumbing half of scripts/verify.mjs (its API fetch and file loading) was read
 * before this file was written; it carries no part of the rule. Expectations
 * were not read back from data/runs.json: this reader classifies first, and the
 * diff is computed afterwards.
 *
 * WHAT THIS CHECKS AND WHAT IT CANNOT. Parts 1, 3 and 4 are mechanical: on the
 * issue, a figure written a/b or a of b with both numbers at least 2, and at
 * least one commit-like token or version. Part 2 - whether the author ran the
 * thing and reports their own run - is a judgment made by reading, and this
 * reader makes none. So a form-pass set is an UPPER BOUND on the rows, never a
 * verdict, and the only interesting output is a disagreement: a comment whose
 * form passes here while the index classes it C (not a run under the rule), or
 * a row here that fails form.
 *
 * USAGE
 *   node run-index-cold-check.cjs <comments.json> [--diff <runs.json> <considered.json>]
 * where comments.json is the array the GitHub API returns for
 *   gh api repos/x402-foundation/tsc/issues/4/comments --paginate
 */

const fs = require('fs');

// ---- part 3. "at least one result written a/b or a of b, where both numbers
// are at least 2". Written from the README's own wording, including its two
// stated exclusions: link targets, and lists of RFC numbers.
// Thousands separators are part of the number: reading "20,999 of 84,753" as
// "999 of 84" was this reader's own first defect, caught against RayR-audit's
// comment 6771090510 before any of this was published.
const FIG = /(\d[\d,]*)\s*(?:\/|\s+of\s+)\s*(\d[\d,]*)/g;

function stripNonProse(body) {
  // Link targets: the README says they are not read. A markdown link's target
  // and a bare URL both carry slashed numbers that are not results.
  return String(body)
    .replace(/\]\([^)]*\)/g, ']()')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/`[^`\n]*`/g, (m) => (/\d+\s*(?:\/|\s+of\s+)\s*\d+/.test(m) ? m : ' '));
}

function figures(body) {
  const text = stripNonProse(body);
  const out = [];
  let m;
  FIG.lastIndex = 0;
  while ((m = FIG.exec(text))) {
    const a = Number(String(m[1]).replace(/,/g, ""));
    const b = Number(String(m[2]).replace(/,/g, ""));
    if (!(a >= 2 && b >= 2)) continue;
    const at = m.index;
    const before = text.slice(Math.max(0, at - 24), at);
    const after = text.slice(at + m[0].length, at + m[0].length + 24);
    // A date written 10/12 or 2026/10/12, and a numbered range such as RFC
    // 8785/9054, are hits of the pattern that are not results.
    if (/\d\s*$/.test(before) || /^\s*\/\s*\d/.test(after)) continue;
    if (/\b(?:RFC|rfc)\s*$/.test(before)) continue;
    if (/^\s*(?:,\s*\d+)/.test(after) && /\b(?:RFC|rfc)\b/.test(before)) continue;
    out.push({ fig: m[0].replace(/\s+/g, ' ').trim(), a, b, before: before.slice(-18), after: after.slice(0, 18) });
  }
  return out;
}

// ---- part 4. "a commit-like token (7 to 40 hex characters with a letter and a
// digit), plus a version number where that is the only pin".
function pins(body) {
  const text = String(body);
  const hex = [];
  const re = /\b[0-9a-f]{7,40}\b/g;
  let m;
  while ((m = re.exec(text))) {
    const t = m[0];
    if (!/[a-f]/.test(t) || !/\d/.test(t)) continue;
    hex.push(t);
  }
  const vers = [];
  const vre = /\bv?(\d+\.\d+(?:\.\d+)?)\b/g;
  while ((m = vre.exec(text))) vers.push(m[0]);
  return { hex: [...new Set(hex)], versions: [...new Set(vers)] };
}

function classify(c) {
  const figs = figures(c.body);
  const p = pins(c.body);
  const hasFigure = figs.length > 0;
  const hasPin = p.hex.length > 0 || p.versions.length > 0;
  return {
    id: String(c.id),
    author: c.user,
    date: c.created_at,
    part3: hasFigure,
    part4: hasPin,
    formPass: hasFigure && hasPin,
    figures: figs.map((f) => f.fig),
    pins: p.hex,
    versions: p.versions,
  };
}

function main() {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node run-index-cold-check.cjs <comments.json> [--diff <runs.json> <considered.json>]');
    process.exit(2);
  }
  const comments = JSON.parse(fs.readFileSync(file, 'utf8'));
  const seen = comments.map(classify);
  const form = seen.filter((r) => r.formPass);
  console.log(`comments read        ${seen.length}`);
  console.log(`part 3 figure        ${seen.filter((r) => r.part3).length}`);
  console.log(`part 4 pin           ${seen.filter((r) => r.part4).length}`);
  console.log(`form pass (3 and 4)  ${form.length}   upper bound on rows; part 2 is a judgment, not checked`);

  const di = process.argv.indexOf('--diff');
  if (di < 0) {
    for (const r of form) console.log(`  ${r.date} ${r.author.padEnd(26)} ${r.id}  figs ${r.figures.slice(0, 3).join(' ')}`);
    process.exit(0);
  }
  const runs = JSON.parse(fs.readFileSync(process.argv[di + 1], 'utf8'));
  const cons = JSON.parse(fs.readFileSync(process.argv[di + 2], 'utf8'));
  const rowIds = new Set((runs.runs || runs.rows || runs).map((r) => String(r.comment_id)));
  const consBy = new Map((cons.comments || cons).map((c) => [String(c.comment_id), c]));
  const byId = new Map(seen.map((r) => [r.id, r]));
  const newest = String(runs.newest_comment_id || '');

  const rowsFailingForm = [...rowIds].filter((id) => byId.has(id) && !byId.get(id).formPass);
  const cPassingForm = form.filter((r) => !rowIds.has(r.id) && consBy.get(r.id) && consBy.get(r.id).class === 'C');
  const bPassingForm = form.filter((r) => !rowIds.has(r.id) && consBy.get(r.id) && consBy.get(r.id).class === 'B');
  const unclassified = form.filter((r) => !rowIds.has(r.id) && !consBy.has(r.id));

  console.log(`\nindex rows           ${rowIds.size}`);
  console.log(`considered           ${consBy.size}`);
  console.log(`\nDISAGREEMENTS (the only output that is a finding)`);
  console.log(`  rows failing form here        ${rowsFailingForm.length}`);
  for (const id of rowsFailingForm) {
    const r = byId.get(id);
    console.log(`    ${id} ${r.author} part3=${r.part3} part4=${r.part4}`);
  }
  console.log(`  class C that passes form here ${cPassingForm.length}  (index says: not a run; part 2 may still be why)`);
  for (const r of cPassingForm) {
    console.log(`    ${r.date} ${r.author.padEnd(24)} ${r.id} figs ${r.figures.slice(0, 2).join(' ')} pin ${(r.pins[0] || r.versions[0] || '')}`);
    console.log(`      index reason: ${String(consBy.get(r.id).reason || '').slice(0, 110)}`);
  }
  console.log(`\nAGREEMENTS`);
  console.log(`  class B that passes form here ${bPassingForm.length}  (a claimable row either way)`);
  console.log(`  form pass, not classified     ${unclassified.length}  (posted after the snapshot ${newest || '?'})`);
  for (const r of unclassified) console.log(`    ${r.date} ${r.author} ${r.id}`);
  process.exit(0);
}

if (require.main === module) main();
module.exports = { figures, pins, classify };

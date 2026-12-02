#!/usr/bin/env node
// Validates every record in src/records and every claim reference in src/stories.
// Exits non-zero on the first category of failure so CI and `npm run build` stop before publishing bad data.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const root = new URL("../src/", import.meta.url).pathname;
const schema = JSON.parse(readFileSync(join(root, "_data/schema.json"), "utf8"));
const domains = JSON.parse(readFileSync(join(root, "_data/domains.json"), "utf8")).map((d) => d.slug);

const errors = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const isDate = (s) => typeof s === "string" && !Number.isNaN(Date.parse(s));
const inEnum = (v, list) => list.includes(v);

function loadDir(name) {
  const dir = join(root, "records", name);
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      try {
        return { file: `records/${name}/${f}`, data: JSON.parse(readFileSync(join(dir, f), "utf8")) };
      } catch (e) {
        err(`records/${name}/${f}`, `invalid JSON (${e.message})`);
        return null;
      }
    })
    .filter(Boolean);
}

const sources = loadDir("sources");
const claims = loadDir("claims");
const sourceIds = new Set(sources.map((s) => s.data.id));
const sourceById = new Map(sources.map((s) => [s.data.id, s.data]));
const claimIds = new Set(claims.map((c) => c.data.id));

// ---- Sources ----
for (const { file, data: s } of sources) {
  if (!/^src-[a-z0-9-]+$/.test(s.id || "")) err(file, "id must match src-<slug>");
  if (file !== `records/sources/${s.id}.json`) err(file, `file name must be ${s.id}.json`);
  if (!s.name) err(file, "name is required");
  if (!inEnum(s.kind, schema.source_kinds)) err(file, `kind must be one of ${schema.source_kinds.join(", ")}`);
  if (!s.url || !/^https?:\/\//.test(s.url)) err(file, "url must be an http(s) URL");
  if (!inEnum(s.domain, domains)) err(file, `domain must be one of ${domains.join(", ")}`);
  if (s.first_seen && !isDate(s.first_seen)) err(file, "first_seen must be a date");
  if (s.last_crawled && !isDate(s.last_crawled)) err(file, "last_crawled must be a date");
}

// ---- Claims ----
for (const { file, data: c } of claims) {
  if (!/^clm-\d{4}-\d{4,}$/.test(c.id || "")) err(file, "id must match clm-YYYY-NNNN");
  if (file !== `records/claims/${c.id}.json`) err(file, `file name must be ${c.id}.json`);
  if (!c.statement || c.statement.length < 10) err(file, "statement is required");
  if (!inEnum(c.kind, schema.kinds)) err(file, `kind must be one of ${schema.kinds.join(", ")}`);
  if (!inEnum(c.domain, domains)) err(file, `domain must be one of ${domains.join(", ")}`);
  if (!inEnum(c.label, schema.labels)) err(file, `label must be one of ${schema.labels.join(", ")}`);
  if (!inEnum(c.status, schema.statuses)) err(file, `status must be one of ${schema.statuses.join(", ")}`);
  if (!inEnum(c.method, schema.methods)) err(file, `method must be one of ${schema.methods.join(", ")}`);
  if (!c.verifier) err(file, "verifier is required");
  if (!isDate(c.asserted_at)) err(file, "asserted_at must be a date");
  if (typeof c.confidence !== "number" || c.confidence < 0 || c.confidence > 1) err(file, "confidence must be a number from 0 to 1");
  for (const id of c.asserted_by || []) if (!sourceIds.has(id)) err(file, `asserted_by references unknown source ${id}`);
  if (!Array.isArray(c.evidence)) err(file, "evidence must be an array");
  for (const e of c.evidence || []) {
    if (!sourceIds.has(e.source)) err(file, `evidence references unknown source ${e.source}`);
    if (!inEnum(e.stance, schema.stances)) err(file, `evidence stance must be one of ${schema.stances.join(", ")}`);
  }
  if (!Array.isArray(c.history) || c.history.length === 0) err(file, "history must have at least one entry");
  else {
    for (const h of c.history) {
      if (!isDate(h.at)) err(file, "history.at must be a date");
      if (!inEnum(h.label, schema.labels)) err(file, `history.label must be one of ${schema.labels.join(", ")}`);
      if (!h.by) err(file, "history.by is required");
    }
    const last = c.history[c.history.length - 1];
    if (last.label !== c.label) err(file, `label (${c.label}) must equal the last history entry (${last.label})`);
  }
  for (const id of c.related || []) if (!claimIds.has(id)) err(file, `related references unknown claim ${id}`);

  // ---- Evidence rules: a label may not exceed what the evidence supports ----
  if (inEnum(c.label, schema.labels) && Array.isArray(c.evidence)) {
    const need = evidenceGap(c);
    if (need.length) err(file, `label "${c.label}" is not supported by the evidence. Needs: ${need.join("; ")}`);
  }
  for (const m of c.media || []) {
    const p = join(root, m.file.replace(/^\//, ""));
    if (!m.file || !existsSync(p)) { err(file, `media file not found: ${m.file}`); continue; }
    if (!m.alt) err(file, `media ${m.file} needs alt text`);
    if (m.sha256) {
      const actual = createHash("sha256").update(readFileSync(p)).digest("hex");
      if (actual !== m.sha256) err(file, `media ${m.file} hash mismatch (expected ${m.sha256}, got ${actual})`);
    }
  }
}

// Returns the list of things still missing for the claim's label, or [] if the label is earned.
function evidenceGap(c) {
  const rules = schema.evidence_rules[c.label] || {};
  const kindRule = schema.kind_rules[c.kind];
  const need = [];
  if (kindRule && !kindRule.allowed_labels.includes(c.label)) {
    need.push(`kind "${c.kind}" only allows labels ${kindRule.allowed_labels.join(", ")}`);
    return need;
  }
  const strong = new Set(schema.strong_source_kinds);
  const credible = new Set(schema.credible_source_kinds);
  const srcKind = (id) => (sourceById.get(id) || {}).kind;
  const host = (id, url) => { try { return new URL(url || (sourceById.get(id) || {}).url || "").hostname; } catch { return ""; } };
  const ev = c.evidence.filter((e) => sourceById.has(e.source));
  const supports = ev.filter((e) => e.stance === "supports");
  const contradicts = ev.filter((e) => e.stance === "contradicts");
  const strongSupports = supports.filter((e) => strong.has(srcKind(e.source)));
  const credibleSupports = supports.filter((e) => credible.has(srcKind(e.source)));
  const strongContradicts = contradicts.filter((e) => strong.has(srcKind(e.source)));
  const credibleContradicts = contradicts.filter((e) => credible.has(srcKind(e.source)));
  const independentStrongSupports = new Set(strongSupports.map((e) => host(e.source, e.url) || e.source)).size;

  if (rules.min_independent_strong_supports && independentStrongSupports < rules.min_independent_strong_supports)
    need.push(`${rules.min_independent_strong_supports - independentStrongSupports} more independent supporting source(s) of kind ${schema.strong_source_kinds.join("/")}`);
  if (rules.min_credible_supports && credibleSupports.length < rules.min_credible_supports)
    need.push(`${rules.min_credible_supports - credibleSupports.length} more supporting source(s) of kind ${schema.credible_source_kinds.join("/")}`);
  if (rules.min_credible_contradicts && credibleContradicts.length < rules.min_credible_contradicts)
    need.push(`${rules.min_credible_contradicts - credibleContradicts.length} more credible contradicting source(s)`);
  if (rules.min_strong_contradicts && strongContradicts.length < rules.min_strong_contradicts)
    need.push(`${rules.min_strong_contradicts - strongContradicts.length} more contradicting source(s) of kind ${schema.strong_source_kinds.join("/")}`);
  if (rules.max_credible_contradicts === 0 && credibleContradicts.length > 0)
    need.push(`no credible contradiction allowed, found ${credibleContradicts.length} (use "disputed")`);
  if (rules.max_strong_supports === 0 && strongSupports.length > 0)
    need.push(`no strong support allowed, found ${strongSupports.length} (use "disputed")`);
  return need;
}

// ---- Stories: every [[clm-…]] reference must exist ----
const storiesDir = join(root, "stories");
for (const f of readdirSync(storiesDir).filter((f) => f.endsWith(".md"))) {
  const text = readFileSync(join(storiesDir, f), "utf8");
  for (const m of text.matchAll(/\[\[(clm-[^\]]+)\]\]/g)) {
    if (!claimIds.has(m[1])) err(`stories/${f}`, `references unknown claim ${m[1]}`);
  }
}

if (errors.length) {
  console.error(`\n${errors.length} record problem(s):\n`);
  for (const e of errors) console.error("  - " + e);
  console.error("");
  process.exit(1);
}
console.log(`records ok: ${claims.length} claims, ${sources.length} sources`);

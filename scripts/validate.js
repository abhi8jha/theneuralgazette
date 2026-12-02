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

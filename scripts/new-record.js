#!/usr/bin/env node
// Creates a correctly shaped record so a person, a crawler, or an agent can add one with a single commit.
//   npm run new:claim  -- "Statement" [domain] [method] [kind]
//   npm run new:source -- "Name" <url> [kind] [domain]
import { readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../src/records/", import.meta.url).pathname;
const [kind, ...args] = process.argv.slice(2);
const now = new Date().toISOString();
const today = now.slice(0, 10);

if (kind === "claim") {
  const [statement = "Statement goes here.", domain = "technology-ai", method = "agent", kind = "event"] = args;
  const year = today.slice(0, 4);
  const existing = readdirSync(join(root, "claims"))
    .map((f) => f.match(new RegExp(`^clm-${year}-(\\d+)\\.json$`)))
    .filter(Boolean)
    .map((m) => Number(m[1]));
  const next = (existing.length ? Math.max(...existing) : 0) + 1;
  const id = `clm-${year}-${String(next).padStart(4, "0")}`;
  const record = {
    id,
    type: "claim",
    statement,
    kind,
    entities: [],
    domain,
    tags: [],
    asserted_by: [],
    asserted_at: today,
    label: "unverified",
    confidence: 0.5,
    status: "active",
    method,
    verifier: "unassigned",
    evidence: [],
    history: [{ at: now, label: "unverified", by: "new-record", note: "Logged." }],
    related: [],
    media: [],
  };
  const file = join(root, "claims", `${id}.json`);
  writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
  console.log(`created src/records/claims/${id}.json`);
} else if (kind === "source") {
  const [name, url, srcKind = "press", domain = "technology-ai"] = args;
  if (!name || !url) { console.error('usage: npm run new:source -- "Name" <url> [kind] [domain]'); process.exit(1); }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const id = `src-${slug}`;
  const file = join(root, "sources", `${id}.json`);
  if (existsSync(file)) { console.error(`${id} already exists`); process.exit(1); }
  const record = { id, type: "source", name, kind: srcKind, url, domain, first_seen: today, last_crawled: now };
  writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
  console.log(`created src/records/sources/${id}.json`);
} else {
  console.error("usage: node scripts/new-record.js claim|source ...");
  process.exit(1);
}

// Loads every record from src/records/** and derives the fields nobody should maintain by hand.
// This is the whole "database": one JSON file per record, committed to the repo.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("../records/", import.meta.url).pathname;

function loadDir(name) {
  const dir = join(ROOT, name);
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
}

const LABEL_WEIGHT = { verified: 1, likely: 0.6, unverified: 0.5, disputed: 0.3, false: 0 };

export default function () {
  const claims = loadDir("claims");
  const sources = loadDir("sources");

  // ---- Claims: derived fields ----
  for (const c of claims) {
    const history = c.history || [];
    const last = history[history.length - 1];
    c.last_checked = last ? last.at : c.asserted_at;
    c.first_logged = history[0] ? history[0].at : c.asserted_at;
    c.source_count = new Set((c.evidence || []).map((e) => e.source)).size;
    c.url = `/claims/${c.id}/`;
    c.api_url = `/api/v1/claims/${c.id}.json`;
    c.stories = [];
  }
  claims.sort((a, b) => new Date(b.last_checked) - new Date(a.last_checked));

  // ---- Sources: reliability computed from the claims that cite them ----
  const byId = Object.fromEntries(sources.map((s) => [s.id, s]));
  for (const s of sources) {
    s.cited = [];
    s.url_page = `/sources/${s.id}/`;
    s.api_url = `/api/v1/sources/${s.id}.json`;
  }
  for (const c of claims) {
    for (const e of c.evidence || []) {
      const s = byId[e.source];
      if (s) s.cited.push({ claim: c.id, stance: e.stance, label: c.label, statement: c.statement, url: c.url });
    }
  }
  for (const s of sources) {
    const supports = s.cited.filter((x) => x.stance === "supports");
    const counts = { verified: 0, likely: 0, unverified: 0, disputed: 0, false: 0 };
    for (const x of supports) counts[x.label] = (counts[x.label] || 0) + 1;
    const n = supports.length;
    const score = n ? supports.reduce((acc, x) => acc + (LABEL_WEIGHT[x.label] ?? 0.5), 0) / n : null;
    s.reliability = { score: score === null ? null : Math.round(score * 100) / 100, supported: n, ...counts };
  }
  sources.sort((a, b) => a.name.localeCompare(b.name));

  // ---- Stats ----
  const stats = { claims: claims.length, sources: sources.length, by_label: {}, by_domain: {}, by_method: {} };
  for (const c of claims) {
    stats.by_label[c.label] = (stats.by_label[c.label] || 0) + 1;
    stats.by_domain[c.domain] = (stats.by_domain[c.domain] || 0) + 1;
    stats.by_method[c.method] = (stats.by_method[c.method] || 0) + 1;
  }

  return { claims, sources, claimsById: Object.fromEntries(claims.map((c) => [c.id, c])), sourcesById: byId, stats };
}

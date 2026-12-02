# Backlog

Work items for The Neural Gazette, in rough priority order. Dates are when the
item was raised. Owner decisions are marked **decide**.

## Now (v2 branch, before merge to main)

- [ ] Review v2 locally; report anything off. (2026-12-02)
- [ ] Replace the placeholder contact email in `src/_data/site.json`. **decide** (2026-12-01)
- [ ] Replace example claims and the sample story with real records, or keep them marked as examples at launch. **decide** (2026-12-02)
- [ ] Commit v2, merge to main, switch Pages source to GitHub Actions. Explicit go-ahead required. (2026-12-01)

## Next: open the record to the public

Raised 2026-12-02. Everything stays on GitHub.

- [ ] Fact posting: an issue form that captures a claim (statement, domain, sources, evidence URLs). A scheduled Action converts accepted issues into claim records and opens a PR. **decide**: auto-merge or human review.
- [ ] Claim challenges: an issue form keyed to a claim ID with the contradicting evidence. The claim gets a `challenges` list and, while open, a visible "challenged" state. Resolution appends a history entry.
- [ ] Contributor identity: GitHub login as the identity layer (free, no auth code). Record the GitHub handle in `history.by` and on evidence.
- [ ] Moderation: label a submission `spam`, `duplicate`, `needs-evidence`; only `accepted` ones become records. Rate limits come from GitHub's own abuse controls.
- [ ] Enable GitHub Discussions for debate that is not a formal challenge. Requires owner.
- [ ] CONTRIBUTING.md and a CODE_OF_CONDUCT.md so public submissions have rules.

## Next: privacy boundary

Raised 2026-12-02. A public repository discloses everything committed, including history.

- [x] Private working repo created: `abhi8jha/theneuralgazette_backoffice` (empty, collaborator push access). (2026-12-02)
- [ ] Verification protocol, remaining: "needs" shown on claim pages and per queue item in the backoffice; single-authority sources; weighting by source reliability. (2026-12-02)
- [ ] Bootstrap the backoffice repo: layout, intake queue format, publish Action that moves approved records into this repo. Scope first.
- [ ] Rule: nothing enters this repo unless it is meant to be public forever. Removing something later needs a history rewrite and still cannot recall copies.
- [ ] Tamper evidence: publish the commit hash of the record in `/api/v1/manifest.json` and sign commits that change records, so anyone can verify fetched data against the repository.
- [ ] Choose a data license for the record (CC BY 4.0, ODbL, or other) and a code license for the site. No LICENSE file exists today. **decide**

## Next: storage and compression

Raised 2026-12-02. Requirement: compression that goes beyond general-purpose
codecs, so the record scales within GitHub's limits.

- [ ] Canonical minimal records: store only asserted facts; keep deriving counts, reliability, cross-references at build time (already the case).
- [ ] Schema-aware encoding for bulk exports: dictionary-encode enums, source IDs, domains, verifier names; delta-encode history timestamps; columnar layout (Parquet or Arrow) for the bulk file.
- [ ] Trained shared dictionary: train a zstd dictionary on the corpus of records and publish it alongside dictionary-compressed bulk files. Small similar JSON documents compress several times better with a trained dictionary than with gzip.
- [ ] Content addressing for media: store evidence media by SHA-256, dedupe identical captures, reference by hash.
- [ ] String interning across records: a sources table and an entities table so claims hold IDs, not repeated names (partly done for sources; do entities).
- [ ] Pre-compressed static assets: emit `.br` and `.gz` siblings for bulk files so clients can request compressed bytes directly.
- [ ] Sharding plan: split records and API indexes by domain and year before any single file nears tens of MB; document the cutover.
- [ ] Measure: a build step that reports repo size, `_site` size, and largest files, failing if a file exceeds 50 MB.

## Next: graph export (option 1)

Raised 2026-12-02.

- [ ] Emit `/api/v1/graph.json` (nodes + edges) at build time.
- [ ] Emit JSON-LD for every record using schema.org `Claim` / `ClaimReview` where it fits, and a site-wide context.
- [ ] Emit RDF Turtle for the whole graph.
- [ ] Document how to load the exports into Neo4j, Kùzu, and a triple store.

## Later

- [ ] UI revamp. The v2 design is a first pass; the owner wants a brainstorm on what the design should be before another revamp. Inputs to gather: who the primary reader is, what the first screen must answer, how much the newspaper metaphor should remain, how claims and stories relate visually. (2026-12-02)

- [ ] Intake pipeline: scheduled Actions running crawlers, feed readers, and social fetchers that write records and open PRs. API keys in Actions secrets.
- [ ] Build-time graph analytics with an embedded graph DB (contradiction clusters, most-cited sources). Graph option 2.
- [ ] In-browser query explorer with a WebAssembly graph DB. Graph option 3.
- [ ] Datasets as a fourth record type.
- [ ] Analytics: GitHub Pages has none. Any analytics is a third-party script. **decide**
- [ ] Staging preview site. Declined for now; run locally.

## Decided

- Public record. Accepted claims and sources live in this repo; the backoffice holds queue, crawls, drafts, moderation, and pipeline. Accepted on the recommendation of 2026-12-02; reversible later by moving files.

- The truth resides in `src/records/` on `main` of the public record repo; git history is the ledger. Site, API, feeds, and exports are regenerated projections. The private working repo holds candidates only. (2026-12-02)

- Repository stays public on GitHub Free. GitHub Pro ($4/month) is only needed if the source should become private while the site stays public; it changes nothing else. (2026-12-02)

## Done

- [x] Verification protocol, bare minimum: claim `kind` and per-label evidence rules in schema.json (v1.1.0); validator refuses unearned labels and reports what is missing; rules published in the API manifest and docs. (2026-12-02)

- [x] Push access: rishu24jha added as collaborator with push rights. (2026-12-02)

- [x] Eleventy rebuild with GitHub Actions deploy, feeds, sitemap, llms.txt, redesign. (2026-12-01)
- [x] Record model: claims, sources, stories; validator; generators; static JSON API; label system; domain pages. (2026-12-02)

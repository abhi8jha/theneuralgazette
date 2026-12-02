# The Neural Gazette

A gazette of record: verified, labeled claims with their evidence and history,
for humans and thinking systems. Live at [theneuralgazette.com](https://theneuralgazette.com).

The repository **is** the database. Every claim and source is one JSON file
under `src/records/`. [Eleventy](https://www.11ty.dev/) builds the pages, the
feeds, and the static JSON API from those files, and a GitHub Actions workflow
deploys the result to GitHub Pages on every push to `main`. No server, no
database, no JavaScript shipped to readers.

## Branches

- `main` is what is live. The deploy workflow only runs on `main`.
- `v2` is the rebuild in progress. Run it locally; nothing merges to `main`
  until it has been reviewed.

## Run locally

```sh
npm install
npm start        # http://localhost:8080 with live reload; drafts are shown
npm run build    # validates records, then builds into _site/
```

Requires Node 20 or newer.

## Add a claim

1. Generate a record. The ID is assigned automatically.

   ```sh
   npm run new:claim -- "One checkable sentence." technology-ai agent event
   ```

   This writes `src/records/claims/clm-YYYY-NNNN.json` with label `unverified`.

2. Fill in the evidence, label, confidence, verifier, and history. The shape:

   ```json
   {
     "id": "clm-2026-0001",
     "statement": "One checkable sentence.",
     "kind": "event",
     "entities": ["Who or what it is about"],
     "domain": "technology-ai",
     "tags": [],
     "asserted_by": ["src-some-source"],
     "asserted_at": "2026-01-12",
     "label": "likely",
     "confidence": 0.7,
     "status": "active",
     "method": "agent",
     "verifier": "neural-gazette/agent-v1",
     "evidence": [
       { "source": "src-some-source", "url": "https://...", "stance": "supports", "excerpt": "..." }
     ],
     "history": [
       { "at": "2026-01-12T09:10:00Z", "label": "unverified", "by": "crawler", "note": "Logged." },
       { "at": "2026-01-12T11:00:00Z", "label": "likely", "by": "neural-gazette/agent-v1", "note": "Single primary source." }
     ],
     "related": [],
     "media": []
   }
   ```

   Rules the validator enforces: `label` must equal the last `history` entry,
   every `source` must exist in `src/records/sources/`, `confidence` is 0 to 1,
   and enums come from `src/_data/schema.json`. Labels are appended to
   `history`, never overwritten.

   **A label must be earned.** Every claim has a `kind` (`event`, `quantity`,
   `attribution`, `finding`, `status`, `prediction`), and each label has an
   evidence rule in `src/_data/schema.json`:

   | Label | Needs |
   |---|---|
   | verified | 2+ independent supporting sources of kind official/primary/academic, no credible contradiction |
   | likely | 1+ supporting source of kind official/primary/academic/press |
   | disputed | 1+ credible supporting and 1+ credible contradicting source |
   | false | 1+ contradicting official/primary/academic source, no strong support |
   | unverified | nothing |

   Independent means different source IDs with different URL hostnames.
   Predictions stay `unverified` until they resolve. When a label is not
   earned, `npm run validate` says exactly what is missing.

3. Optionally attach media. Put the file under `src/assets/media/<claim-id>/`
   and add an entry with `file`, `alt`, `caption`, `captured_at`, and a
   `sha256` from:

   ```sh
   npm run media:hash -- src/assets/media/clm-2026-0001/screenshot.png
   ```

   The validator checks the file exists and the hash matches.

4. Run `npm run validate`, then commit.

## Add a source

```sh
npm run new:source -- "Source name" https://example.org official technology-ai
```

Kinds: `official`, `primary`, `academic`, `press`, `social`, `secondary`.
Reliability is **computed at build time** from the claims each source
supported and how those claims were labeled. Nobody edits it.

## Write a story

Stories are Markdown files in `src/stories/` with front matter for `title`,
`description`, `date`, `domain`, and optionally `author`, `method`,
`takeaways`, `updated`, `image`, and `draft`. Mark a factual sentence with the
claim it rests on:

```markdown
Agents formed chains to carry resources to a central point. [[clm-2026-0001]]
```

The mark renders as a label chip linking to the claim, and the story's API
record lists every claim it cites. The validator rejects unknown claim IDs.
`draft: true` keeps a story out of production builds.

## Automating intake

The pieces an agent or crawler needs are already here:

- `npm run new:claim` and `npm run new:source` create well-formed records.
- `npm run validate` rejects anything malformed before it can build.
- Reliability, counts, last-checked dates, and cross-references are derived
  at build time, so a pipeline only writes records.

A scheduled GitHub Actions workflow that runs a crawler, writes records, and
commits them is the next step. API keys go in Actions secrets. Human
submissions can come through issue forms.

## API

Static JSON under `/api/v1/`, documented at `/api/`. Start at
`/api/v1/manifest.json`. Also `/feed.json`, `/feed.xml`, `/sitemap.xml`, and
`/llms.txt`.

## Layout of the repository

```
src/
  _data/            site.json, domains.json, schema.json (enums), records.js (loads and derives)
  _includes/
    layouts/        base.njk, story.njk, page.njk
    partials/       ledger, claim-row, story-list, reliability, chip
  records/
    claims/         one JSON file per claim
    sources/        one JSON file per source
  stories/          one Markdown file per story
  api/              static JSON endpoint templates and /api/ docs
  assets/           css, brand images, media
  index.njk         front page
  claims.njk, claim.njk, sources.njk, source.njk, domain.njk
  about.md, 404.md, feed.*.njk, sitemap.xml.njk, llms.txt.njk, robots.txt.njk
  CNAME
scripts/            validate.js, new-record.js, hash-media.js
eleventy.config.js
.github/workflows/deploy.yml
```

## Deployment

GitHub Pages with the source set to **GitHub Actions**. The workflow builds
with Node 22 and deploys `_site/`. The custom domain is `src/CNAME`.

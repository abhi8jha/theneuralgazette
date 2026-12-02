---
layout: layouts/page.njk
title: API
description: Everything in the record is available as static JSON. No keys, no rate limits, no JavaScript. Read it with any HTTP client.
permalink: /api/
---

All endpoints are files under `/api/v1/` and are regenerated on every build. Start with the manifest: it lists every endpoint, the enums, the label definitions, and current counts.

| Endpoint | Contents |
|---|---|
| [`/api/v1/manifest.json`](/api/v1/manifest.json) | Schema version, endpoints, enums, counts |
| [`/api/v1/claims/index.json`](/api/v1/claims/index.json) | Every claim, summary fields |
| `/api/v1/claims/{id}.json` | One claim: evidence, history, media, stories citing it |
| [`/api/v1/sources/index.json`](/api/v1/sources/index.json) | Every source with computed reliability |
| `/api/v1/sources/{id}.json` | One source and every claim it was cited in |
| [`/api/v1/stories/index.json`](/api/v1/stories/index.json) | Every story |
| `/api/v1/stories/{slug}.json` | One story with full text and its claim list |
| `/api/v1/domains/{slug}.json` | Claims, sources, and stories in a domain |
| [`/api/v1/latest.json`](/api/v1/latest.json) | The last 50 records of any type |

Also available: a [JSON Feed](/feed.json) and an [Atom feed](/feed.xml) of stories, a [sitemap](/sitemap.xml), and [`/llms.txt`](/llms.txt), a plain-text index for language models.

## Labels

{% for l in schema.labels -%}
- **{{ l | labelName(schema) }}** (`{{ l }}`): {{ schema.label_definitions[l] }}
{% endfor %}
A claim's `label` always equals the last entry in its `history`. Labels are never overwritten, only appended, so the history shows how a verdict evolved. `status` is a lifecycle flag on top: `active`, `retracted`, or `superseded`.

## Evidence rules

A label must be earned. The validator refuses a record whose label exceeds its evidence, and says what is missing. {{ schema.independence }}

{% for l in schema.labels -%}
- **{{ l | labelName(schema) }}**: {{ schema.evidence_rules[l].text }}
{% endfor %}
Every claim has a `kind`, which says what settles it:

{% for k in schema.kinds -%}
- `{{ k }}`: {{ schema.kind_definitions[k] }}
{% endfor %}
## Example

```sh
curl -s {{ site.url }}/api/v1/claims/index.json | jq '.items[] | select(.label == "verified") | .statement'
```

## Schema

Version `{{ schema.version }}`. Breaking changes will go to `/api/v2/`; `v1` stays until then. The records themselves are plain JSON files in the [repository]({{ site.repo }}) under `src/records/`, one file per record, so the API and the repository are the same data.

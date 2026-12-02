export const data = { permalink: "/api/v1/manifest.json", eleventyExcludeFromCollections: true };
export function render({ site, schema, domains, records, buildTime, collections }) {
  return JSON.stringify({
    name: site.name,
    description: site.description,
    schema_version: schema.version,
    generated_at: buildTime.toISOString(),
    base_url: site.url + "/api/v1/",
    endpoints: {
      manifest: "/api/v1/manifest.json",
      claims: "/api/v1/claims/index.json",
      claim: "/api/v1/claims/{id}.json",
      sources: "/api/v1/sources/index.json",
      source: "/api/v1/sources/{id}.json",
      stories: "/api/v1/stories/index.json",
      story: "/api/v1/stories/{slug}.json",
      domain: "/api/v1/domains/{slug}.json",
      latest: "/api/v1/latest.json",
    },
    enums: { labels: schema.labels, kinds: schema.kinds, statuses: schema.statuses, methods: schema.methods, source_kinds: schema.source_kinds, stances: schema.stances },
    label_definitions: schema.label_definitions,
    kinds: schema.kinds,
    kind_definitions: schema.kind_definitions,
    evidence_rules: schema.evidence_rules,
    kind_rules: schema.kind_rules,
    independence: schema.independence,
    domains: domains.map((d) => ({ slug: d.slug, name: d.name, claims: records.stats.by_domain[d.slug] || 0 })),
    counts: { claims: records.stats.claims, sources: records.stats.sources, stories: collections.stories.length, by_label: records.stats.by_label, by_method: records.stats.by_method },
  }, null, 2);
}

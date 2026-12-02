export const data = {
  pagination: { data: "domains", size: 1, alias: "domain" },
  permalink: (d) => `/api/v1/domains/${d.domain.slug}.json`,
  eleventyExcludeFromCollections: true,
};
export function render({ site, domain, records, collections }) {
  return JSON.stringify({
    ...domain,
    url: `${site.url}/domains/${domain.slug}/`,
    claims: records.claims.filter((c) => c.domain === domain.slug).map((c) => ({ id: c.id, statement: c.statement, label: c.label, last_checked: c.last_checked, api_url: site.url + c.api_url })),
    sources: records.sources.filter((s) => s.domain === domain.slug).map((s) => ({ id: s.id, name: s.name, kind: s.kind, api_url: site.url + s.api_url })),
    stories: collections.stories.filter((s) => s.data.domain === domain.slug).map((s) => ({ slug: s.fileSlug, title: s.data.title, api_url: `${site.url}/api/v1/stories/${s.fileSlug}.json` })),
  }, null, 2);
}

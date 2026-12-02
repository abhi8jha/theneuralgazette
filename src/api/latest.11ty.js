export const data = { permalink: "/api/v1/latest.json", eleventyExcludeFromCollections: true };
export function render({ site, records, collections, buildTime }) {
  const items = [
    ...records.claims.map((c) => ({ type: "claim", id: c.id, at: c.last_checked, label: c.label, title: c.statement, api_url: site.url + c.api_url })),
    ...records.sources.map((s) => ({ type: "source", id: s.id, at: s.last_crawled || s.first_seen, title: s.name, api_url: site.url + s.api_url })),
    ...collections.stories.map((s) => ({ type: "story", id: s.fileSlug, at: s.date.toISOString(), title: s.data.title, api_url: `${site.url}/api/v1/stories/${s.fileSlug}.json` })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 50);
  return JSON.stringify({ generated_at: buildTime.toISOString(), count: items.length, items }, null, 2);
}

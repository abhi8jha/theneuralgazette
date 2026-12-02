export const data = { permalink: "/api/v1/sources/index.json", eleventyExcludeFromCollections: true };
export function render({ site, records, buildTime }) {
  return JSON.stringify({
    generated_at: buildTime.toISOString(),
    count: records.sources.length,
    items: records.sources.map((s) => ({
      id: s.id, name: s.name, kind: s.kind, url: s.url, domain: s.domain, reliability: s.reliability,
      claims_cited: s.cited.length, last_crawled: s.last_crawled, page_url: site.url + s.url_page, api_url: site.url + s.api_url,
    })),
  }, null, 2);
}

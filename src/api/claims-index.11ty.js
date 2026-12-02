export const data = { permalink: "/api/v1/claims/index.json", eleventyExcludeFromCollections: true };
export function render({ site, records, buildTime }) {
  return JSON.stringify({
    generated_at: buildTime.toISOString(),
    count: records.claims.length,
    items: records.claims.map((c) => ({
      id: c.id, statement: c.statement, domain: c.domain, label: c.label, confidence: c.confidence, status: c.status,
      method: c.method, asserted_at: c.asserted_at, last_checked: c.last_checked, source_count: c.source_count,
      url: site.url + c.url, api_url: site.url + c.api_url,
    })),
  }, null, 2);
}

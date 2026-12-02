export const data = { permalink: "/api/v1/stories/index.json", eleventyExcludeFromCollections: true };
export function render({ site, collections, buildTime }) {
  return JSON.stringify({
    generated_at: buildTime.toISOString(),
    count: collections.stories.length,
    items: collections.stories.map((s) => ({
      slug: s.fileSlug, title: s.data.title, description: s.data.description, domain: s.data.domain, author: s.data.author,
      method: s.data.method, date: s.date.toISOString().slice(0, 10), url: site.url + s.url, api_url: `${site.url}/api/v1/stories/${s.fileSlug}.json`,
    })),
  }, null, 2);
}

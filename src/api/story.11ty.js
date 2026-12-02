export const data = {
  pagination: { data: "collections.stories", size: 1, alias: "story" },
  permalink: (d) => `/api/v1/stories/${d.story.fileSlug}.json`,
  eleventyExcludeFromCollections: true,
};
export function render({ site, story, records }) {
  const raw = story.rawInput || "";
  const ids = [];
  for (const m of raw.matchAll(/\[\[(clm-[^\]]+)\]\]/g)) if (!ids.includes(m[1])) ids.push(m[1]);
  const html = story.templateContent.replace(/\[\[(clm-[^\]]+)\]\]/g, "");
  return JSON.stringify({
    slug: story.fileSlug, type: "story", title: story.data.title, description: story.data.description, domain: story.data.domain,
    author: story.data.author, method: story.data.method, date: story.date.toISOString().slice(0, 10),
    updated: story.data.updated ? new Date(story.data.updated).toISOString().slice(0, 10) : undefined,
    takeaways: story.data.takeaways || [], url: site.url + story.url,
    claims: ids.map((id) => { const c = records.claimsById[id]; return c ? { id, label: c.label, statement: c.statement, api_url: site.url + c.api_url } : { id }; }),
    content_html: html,
    content_text: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
  }, null, 2);
}

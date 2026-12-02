export const data = {
  pagination: { data: "records.claims", size: 1, alias: "claim" },
  permalink: (d) => `/api/v1/claims/${d.claim.id}.json`,
  eleventyExcludeFromCollections: true,
};
export function render({ site, claim, records, collections }) {
  const stories = collections.stories
    .filter((s) => (s.rawInput || "").includes(`[[${claim.id}]]`))
    .map((s) => ({ slug: s.fileSlug, title: s.data.title, url: site.url + s.url, api_url: `${site.url}/api/v1/stories/${s.fileSlug}.json` }));
  const { url, api_url, ...rest } = claim;
  return JSON.stringify({
    ...rest,
    url: site.url + url,
    api_url: site.url + api_url,
    evidence: (claim.evidence || []).map((e) => ({ ...e, source_name: records.sourcesById[e.source]?.name, source_api_url: `${site.url}/api/v1/sources/${e.source}.json` })),
    media: (claim.media || []).map((m) => ({ ...m, url: site.url + m.file })),
    stories,
  }, null, 2);
}

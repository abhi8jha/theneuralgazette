export const data = {
  pagination: { data: "records.sources", size: 1, alias: "source" },
  permalink: (d) => `/api/v1/sources/${d.source.id}.json`,
  eleventyExcludeFromCollections: true,
};
export function render({ site, source }) {
  const { url_page, api_url, cited, ...rest } = source;
  return JSON.stringify({
    ...rest,
    page_url: site.url + url_page,
    api_url: site.url + api_url,
    cited: cited.map((x) => ({ claim: x.claim, stance: x.stance, label: x.label, statement: x.statement, url: site.url + x.url })),
  }, null, 2);
}

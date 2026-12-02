import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";

const SITE_URL = "https://theneuralgazette.com";

export default function (eleventyConfig) {
  // ---------- Markdown ----------
  const md = markdownIt({ html: true, linkify: true, typographer: true }).use(markdownItAnchor, {
    level: [2, 3],
    permalink: markdownItAnchor.permalink.headerLink({ safariReaderFix: true }),
  });
  eleventyConfig.setLibrary("md", md);

  // ---------- Drafts ----------
  // Stories with `draft: true` build locally (npm start) but are excluded from production builds.
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft && process.env.ELEVENTY_RUN_MODE === "build") return false;
  });

  // ---------- Static files ----------
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/CNAME": "CNAME" });
  eleventyConfig.addWatchTarget("src/assets/css/");
  eleventyConfig.addWatchTarget("src/records/");

  // ---------- Collections ----------
  eleventyConfig.addCollection("stories", (api) =>
    api.getFilteredByGlob("src/stories/*.md").sort((a, b) => b.date - a.date)
  );

  // ---------- Filters ----------
  const monthLong = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  const dateTime = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", hour12: false });

  eleventyConfig.addFilter("readableDate", (d) => monthLong.format(new Date(d)));
  eleventyConfig.addFilter("readableDateTime", (d) => dateTime.format(new Date(d)) + " UTC");
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("rfc3339", (d) => new Date(d).toISOString());
  eleventyConfig.addFilter("absoluteUrl", (path) => new URL(path, SITE_URL).href);
  eleventyConfig.addFilter("limit", (arr, n) => arr.slice(0, n));
  eleventyConfig.addFilter("percent", (n) => (n === null || n === undefined ? "n/a" : Math.round(n * 100) + "%"));

  eleventyConfig.addFilter("byDomain", (items, slug) => items.filter((x) => (x.data ? x.data.domain : x.domain) === slug));
  eleventyConfig.addFilter("domainName", (slug, domains) => {
    const d = domains.find((x) => x.slug === slug);
    return d ? d.name : slug;
  });
  eleventyConfig.addFilter("labelName", (slug, schema) => schema.label_names[slug] || slug);

  // Reading time: 200 wpm over the rendered story, tags stripped.
  eleventyConfig.addFilter("readingTime", (html) => {
    const words = String(html || "").replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  });

  // Table of contents from the rendered h2 headings.
  eleventyConfig.addFilter("toc", (html) => {
    const out = [];
    const re = /<h2[^>]*id="([^"]+)"[^>]*>(.*?)<\/h2>/gs;
    let m;
    while ((m = re.exec(String(html || "")))) out.push({ id: m[1], text: m[2].replace(/<[^>]+>/g, "").trim() });
    return out;
  });

  // Plain text for feeds, API, and llms.txt.
  eleventyConfig.addFilter("plain", (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());

  // Claim marks: [[clm-2026-0001]] in a story becomes a label chip linking to the claim record.
  eleventyConfig.addFilter("claimMarks", (html, records, schema) =>
    String(html || "").replace(/\[\[(clm-[^\]]+)\]\]/g, (_, id) => {
      const c = records.claimsById[id];
      if (!c) return `<span class="chip chip--missing" title="Unknown claim ${id}">?</span>`;
      const name = schema.label_names[c.label] || c.label;
      return `<a class="chip chip--${c.label} chip--inline" href="${c.url}" title="${name}: ${c.statement.replace(/"/g, "&quot;")}">${name}</a>`;
    })
  );

  // Claim IDs referenced by a story, in order of first appearance.
  eleventyConfig.addFilter("claimRefs", (html) => {
    const seen = [];
    for (const m of String(html || "").matchAll(/\[\[(clm-[^\]]+)\]\]/g)) if (!seen.includes(m[1])) seen.push(m[1]);
    return seen;
  });

  eleventyConfig.addFilter("storiesCiting", (stories, claimId) =>
    stories.filter((s) => (s.rawInput || "").includes(`[[${claimId}]]`))
  );

  // ---------- Global data ----------
  eleventyConfig.addGlobalData("buildTime", () => new Date());

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    templateFormats: ["md", "njk", "html", "11ty.js"],
  };
}

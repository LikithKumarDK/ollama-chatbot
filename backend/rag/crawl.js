const axios = require("axios");
const cheerio = require("cheerio");
const fs = require("fs");
const path = require("path");

const BASE_URL = "https://nichi.com";
const OUTPUT_FILE = path.join(__dirname, "data.txt");

const visited = new Set();
const MAX_PAGES = 30; // keep it safe

async function crawl(url) {
    if (visited.has(url) || visited.size >= MAX_PAGES) return;
    visited.add(url);

    console.log("🔍 Crawling:", url);

    try {
        const { data } = await axios.get(url, { timeout: 10000 });
        const $ = cheerio.load(data);

        // Remove junk
        $("script, style, nav, footer, header").remove();

        const text = $("body").text().replace(/\s+/g, " ").trim();

        if (text.length > 200) {
            fs.appendFileSync(OUTPUT_FILE, `\n\n--- SOURCE: ${url} ---\n\n${text}`);
        }

        // Find internal links
        $("a[href]").each((_, el) => {
            const href = $(el).attr("href");
            if (!href) return;

            let nextUrl = href.startsWith("http")
                ? href
                : BASE_URL + href;

            if (nextUrl.startsWith(BASE_URL)) {
                crawl(nextUrl);
            }
        });

    } catch (err) {
        console.error("❌ Failed:", url);
    }
}

(async () => {
    fs.writeFileSync(OUTPUT_FILE, "");
    await crawl(BASE_URL);
    console.log("✅ Website crawl complete");
})();

import * as cheerio from "cheerio";

/** Converts a page to plain text, keeping headings as Markdown so chunking can see them. */
export async function extractHtml(data: Uint8Array): Promise<string> {
    const $ = cheerio.load(new TextDecoder("utf-8").decode(data));
    $("script, style, noscript, nav, header, footer, aside, iframe").remove();

    $("h1, h2, h3, h4, h5, h6").each((_, el) => {
        const level = Number(el.tagName.slice(1));
        $(el).replaceWith(`\n\n${"#".repeat(level)} ${$(el).text().replace(/\s+/g, " ").trim()}\n\n`);
    });
    $("td, th").append(" | ");
    $("p, li, tr, div, br, table").append("\n\n");

    return $("body")
        .text()
        .replace(/[ \t]+/g, " ")
        .replace(/ ?\n ?/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

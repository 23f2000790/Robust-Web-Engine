import { parse as parseHtml } from "node-html-parser";
import { logger } from "./logger";

export interface ScrapedPage {
  url: string;
  finalUrl: string;
  html: string;
  statusCode: number;
  headers: Record<string, string>;
  error?: string;
  viaJina?: boolean;
}

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.3 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0",
];

// Extra headers that mimic a real browser more convincingly
const BROWSER_HEADERS = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  "Accept-Encoding": "gzip, deflate, br",
  "Cache-Control": "no-cache",
  Pragma: "no-cache",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Ch-Ua": '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"',
  "Sec-Ch-Ua-Mobile": "?0",
  "Sec-Ch-Ua-Platform": '"Windows"',
  "Upgrade-Insecure-Requests": "1",
  Connection: "keep-alive",
};

function randomUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

export function normalizeUrl(input: string): string {
  let url = input.trim();
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "https://" + url;
  }
  try {
    const parsed = new URL(url);
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return url;
  }
}

export function extractDomain(url: string): string {
  try {
    const parsed = new URL(normalizeUrl(url));
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit & { timeout?: number } = {},
  timeoutMs = 20000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function tryFetch(url: string, userAgent: string): Promise<ScrapedPage> {
  const response = await fetchWithTimeout(url, {
    headers: { "User-Agent": userAgent, ...BROWSER_HEADERS },
    redirect: "follow",
  });

  const responseHeaders: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    responseHeaders[key] = value;
  });

  const html = await response.text();
  return {
    url,
    finalUrl: response.url || url,
    html,
    statusCode: response.status,
    headers: responseHeaders,
  };
}

/**
 * Jina AI reader — bypasses bot protection by rendering pages server-side.
 * Returns clean markdown/text which we wrap in minimal HTML so our parser works.
 * https://jina.ai/reader/
 */
async function tryJinaReader(url: string): Promise<ScrapedPage> {
  const jinaUrl = `https://r.jina.ai/${url}`;
  logger.info({ url, jinaUrl }, "Attempting Jina AI reader fallback");

  const response = await fetchWithTimeout(
    jinaUrl,
    {
      headers: {
        Accept: "text/plain,text/markdown,*/*",
        "X-No-Cache": "true",
      },
    },
    30000
  );

  if (!response.ok) {
    throw new Error(`Jina reader returned ${response.status}`);
  }

  const text = await response.text();
  if (!text || text.length < 100) {
    throw new Error("Jina reader returned empty content");
  }

  // Jina returns markdown — extract key metadata lines it includes at the top
  // Format: "Title: ...\nURL Source: ...\nPublished Time: ...\n\nMarkdown Content:\n..."
  const titleMatch = text.match(/^Title:\s*(.+)$/m);
  const title = titleMatch?.[1]?.trim() ?? "";

  // Wrap in minimal HTML so our existing HTML parsers work
  const html = `<html><head><title>${title}</title></head><body><article>${text
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")}</article></body></html>`;

  return {
    url,
    finalUrl: url,
    html,
    statusCode: 200,
    headers: {},
    viaJina: true,
  };
}

/** Try archive.org as last resort for totally blocked pages */
async function tryWaybackMachine(url: string): Promise<ScrapedPage | null> {
  try {
    // Get the most recent snapshot URL from the CDX API
    const cdxUrl = `https://archive.org/wayback/available?url=${encodeURIComponent(url)}&timestamp=`;
    const response = await fetchWithTimeout(cdxUrl, {}, 10000);
    if (!response.ok) return null;

    const data = (await response.json()) as {
      archived_snapshots?: { closest?: { url?: string; available?: boolean } };
    };
    const snapshotUrl = data.archived_snapshots?.closest?.url;
    if (!snapshotUrl || !data.archived_snapshots?.closest?.available) return null;

    logger.info({ url, snapshotUrl }, "Using Wayback Machine snapshot");
    const page = await tryFetch(snapshotUrl, randomUserAgent());
    if (page.statusCode === 200 && page.html.length > 500) {
      return { ...page, url, finalUrl: url };
    }
    return null;
  } catch {
    return null;
  }
}

export async function scrapePage(rawUrl: string): Promise<ScrapedPage> {
  const url = normalizeUrl(rawUrl);

  // Strategy 1: Try with multiple real browser user agents
  for (const agent of USER_AGENTS) {
    try {
      const result = await tryFetch(url, agent);
      if (result.statusCode === 200 && result.html.length > 500) {
        return result;
      }
      // Page does not exist — no point trying other strategies
      if (result.statusCode === 404) {
        return result;
      }
      if (result.statusCode === 403 || result.statusCode === 429) {
        logger.warn({ url, status: result.statusCode }, "Bot-blocked, trying next strategy");
        break; // Don't retry the same URL with different agents if Cloudflare blocked
      }
    } catch (err) {
      logger.warn({ url, err }, "Direct fetch failed");
    }
  }

  // Strategy 2: Try with www prefix / without www
  try {
    const parsed = new URL(url);
    const altHostname = parsed.hostname.startsWith("www.")
      ? parsed.hostname.slice(4)
      : `www.${parsed.hostname}`;
    const altUrl = `${parsed.protocol}//${altHostname}${parsed.pathname}`;
    const result = await tryFetch(altUrl, randomUserAgent());
    if (result.statusCode === 200 && result.html.length > 500) {
      return result;
    }
    // Also stop here if the alt URL gives a definitive not-found
    if (result.statusCode === 404) {
      return result;
    }
  } catch {}

  // Strategy 3: Jina AI reader (bypasses Cloudflare, renders JS)
  try {
    const jinaResult = await tryJinaReader(url);
    if (jinaResult.html.length > 200) {
      logger.info({ url }, "Jina reader succeeded");
      return jinaResult;
    }
  } catch (err) {
    logger.warn({ url, err }, "Jina reader failed");
  }

  // Strategy 4: Wayback Machine (last resort)
  try {
    const waybackResult = await tryWaybackMachine(url);
    if (waybackResult) {
      logger.info({ url }, "Wayback Machine fallback succeeded");
      return waybackResult;
    }
  } catch (err) {
    logger.warn({ url, err }, "Wayback Machine fallback failed");
  }

  // All strategies exhausted
  logger.error({ url }, "All scraping strategies failed");
  return {
    url,
    finalUrl: url,
    html: "",
    statusCode: 0,
    headers: {},
    error: "All fetch strategies failed (direct, www-alt, Jina reader, Wayback Machine)",
  };
}

export async function scrapeMultiplePages(
  rawUrl: string
): Promise<{ main: ScrapedPage; pricing?: ScrapedPage; features?: ScrapedPage }> {
  const baseUrl = normalizeUrl(rawUrl);
  const domain = extractDomain(rawUrl);
  const mainBlocked = { direct: false };

  const main = await scrapePage(baseUrl);

  // If the main page was fetched via Jina, sub-pages likely need Jina too
  const mainViaJina = main.viaJina ?? false;
  if (main.statusCode === 0) {
    mainBlocked.direct = true;
  }

  const pricingPaths = ["/pricing", "/en/pricing", "/plans", "/pricing-plans", "/cost", "/buy"];
  const featurePaths = ["/features", "/en/features", "/product", "/solutions", "/platform", "/capabilities"];

  let pricing: ScrapedPage | undefined;
  let features: ScrapedPage | undefined;

  async function tryPath(paths: string[]): Promise<ScrapedPage | undefined> {
    // If main page was blocked, go straight to Jina for sub-pages
    if (mainBlocked.direct || mainViaJina) {
      for (const p of paths) {
        const candidate = `https://${domain}${p}`;
        try {
          const result = await tryJinaReader(candidate);
          if (result.html.length > 500) return result;
        } catch {}
      }
      return undefined;
    }

    // Otherwise try direct first
    for (const p of paths) {
      const candidate = `https://${domain}${p}`;
      try {
        const page = await scrapePage(candidate);
        if (page.statusCode === 200 && page.html.length > 1000) return page;
        if (page.viaJina) return page; // already used Jina, counts as success
      } catch {}
    }
    return undefined;
  }

  const [pricingResult, featuresResult] = await Promise.allSettled([
    tryPath(pricingPaths),
    tryPath(featurePaths),
  ]);

  if (pricingResult.status === "fulfilled" && pricingResult.value) {
    pricing = pricingResult.value;
  }
  if (featuresResult.status === "fulfilled" && featuresResult.value) {
    features = featuresResult.value;
  }

  return { main, pricing, features };
}

export function extractText(html: string): string {
  if (!html) return "";
  const root = parseHtml(html);
  root.querySelectorAll("script,style,noscript,svg,iframe,nav,footer").forEach((el) =>
    el.remove()
  );
  return root.textContent
    .replace(/\s+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 20000); // increased limit for Jina content
}

export function extractMetaTags(html: string): Record<string, string> {
  if (!html) return {};
  const root = parseHtml(html);
  const meta: Record<string, string> = {};

  root.querySelectorAll("meta").forEach((el) => {
    const name =
      el.getAttribute("name") ||
      el.getAttribute("property") ||
      el.getAttribute("itemprop");
    const content = el.getAttribute("content");
    if (name && content) {
      meta[name.toLowerCase()] = content;
    }
  });

  const title = root.querySelector("title");
  if (title) meta["title"] = title.textContent.trim();

  return meta;
}

export function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

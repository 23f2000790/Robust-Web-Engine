import { parse as parseHtml } from "node-html-parser";
import { logger } from "./logger";

export interface ScrapedPage {
  url: string;
  finalUrl: string;
  html: string;
  statusCode: number;
  headers: Record<string, string>;
  error?: string;
}

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.3 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
  "Googlebot/2.1 (+http://www.google.com/bot.html)",
];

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
  timeoutMs = 15000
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

async function tryFetch(
  url: string,
  userAgent: string,
  followRedirects = true
): Promise<ScrapedPage> {
  const headers: Record<string, string> = {
    "User-Agent": userAgent,
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    "Cache-Control": "no-cache",
    Pragma: "no-cache",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Upgrade-Insecure-Requests": "1",
  };

  const response = await fetchWithTimeout(url, {
    headers,
    redirect: followRedirects ? "follow" : "manual",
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

export async function scrapePage(rawUrl: string): Promise<ScrapedPage> {
  const url = normalizeUrl(rawUrl);
  const attempts = [
    { url, agent: randomUserAgent() },
    { url, agent: USER_AGENTS[3] }, // Googlebot
    {
      url: url.startsWith("https://")
        ? url.replace("https://", "http://")
        : url.replace("http://", "https://"),
      agent: randomUserAgent(),
    },
  ];

  let lastError: Error | null = null;

  for (const attempt of attempts) {
    try {
      const result = await tryFetch(attempt.url, attempt.agent);
      if (result.statusCode < 400 || result.statusCode === 403) {
        if (result.statusCode === 403) {
          logger.warn({ url: attempt.url }, "Got 403, attempting Googlebot agent");
        }
        return result;
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      logger.warn(
        { url: attempt.url, error: lastError.message },
        "Fetch attempt failed"
      );
    }
  }

  return {
    url,
    finalUrl: url,
    html: "",
    statusCode: 0,
    headers: {},
    error: lastError?.message ?? "All fetch attempts failed",
  };
}

export async function scrapeMultiplePages(
  rawUrl: string
): Promise<{ main: ScrapedPage; pricing?: ScrapedPage; features?: ScrapedPage }> {
  const baseUrl = normalizeUrl(rawUrl);
  const domain = extractDomain(rawUrl);

  const main = await scrapePage(baseUrl);

  const pricingPaths = ["/pricing", "/plans", "/pricing-plans", "/cost", "/subscribe"];
  const featurePaths = ["/features", "/product", "/solutions", "/capabilities", "/platform"];

  let pricing: ScrapedPage | undefined;
  let features: ScrapedPage | undefined;

  const [pricingResult, featuresResult] = await Promise.allSettled([
    (async () => {
      for (const p of pricingPaths) {
        const url = `https://${domain}${p}`;
        try {
          const page = await scrapePage(url);
          if (page.statusCode === 200 && page.html.length > 1000) {
            return page;
          }
        } catch {
          continue;
        }
      }
      return undefined;
    })(),
    (async () => {
      for (const p of featurePaths) {
        const url = `https://${domain}${p}`;
        try {
          const page = await scrapePage(url);
          if (page.statusCode === 200 && page.html.length > 1000) {
            return page;
          }
        } catch {
          continue;
        }
      }
      return undefined;
    })(),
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
    .slice(0, 15000);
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

import { parse as parseHtml, HTMLElement } from "node-html-parser";

export { parseHtml, HTMLElement };

export function extractStructuredData(html: string): boolean {
  return (
    html.includes('application/ld+json') ||
    html.includes('itemscope') ||
    html.includes('itemtype')
  );
}

export function extractOpenGraph(html: string): boolean {
  return html.includes('og:title') || html.includes('og:description');
}

export function extractTwitterCard(html: string): boolean {
  return html.includes('twitter:card') || html.includes('twitter:title');
}

export function extractCanonical(html: string): string | null {
  const root = parseHtml(html);
  const canonical = root.querySelector('link[rel="canonical"]');
  return canonical ? (canonical.getAttribute("href") || null) : null;
}

export function extractH1(html: string): string | null {
  const root = parseHtml(html);
  const h1 = root.querySelector("h1");
  return h1 ? h1.textContent.trim() : null;
}

export function extractInternalLinksCount(html: string, domain: string): number {
  const root = parseHtml(html);
  const links = root.querySelectorAll("a[href]");
  let count = 0;
  for (const link of links) {
    const href = link.getAttribute("href") || "";
    if (href.startsWith("/") || href.includes(domain)) {
      count++;
    }
  }
  return count;
}

export function extractFavicon(html: string, baseUrl: string): string | null {
  const root = parseHtml(html);
  const favicon =
    root.querySelector('link[rel="icon"]') ||
    root.querySelector('link[rel="shortcut icon"]') ||
    root.querySelector('link[rel="apple-touch-icon"]');

  if (favicon) {
    const href = favicon.getAttribute("href") || "";
    if (href.startsWith("http")) return href;
    if (href.startsWith("//")) return "https:" + href;
    if (href.startsWith("/")) {
      try {
        const base = new URL(baseUrl);
        return base.origin + href;
      } catch {
        return null;
      }
    }
    return href;
  }

  try {
    const base = new URL(baseUrl);
    return `${base.origin}/favicon.ico`;
  } catch {
    return null;
  }
}

export function extractHeadline(html: string): string | null {
  const root = parseHtml(html);
  // Try various hero/headline selectors
  const selectors = [
    "h1",
    "[class*='hero'] h1",
    "[class*='hero'] h2",
    "[class*='headline']",
    "[class*='tagline']",
    "main h1",
    ".hero h1",
    "#hero h1",
  ];

  for (const sel of selectors) {
    try {
      const el = root.querySelector(sel);
      if (el) {
        const text = el.textContent.trim();
        if (text.length > 5 && text.length < 200) return text;
      }
    } catch {
      continue;
    }
  }
  return null;
}

export function extractSubheadline(html: string): string | null {
  const root = parseHtml(html);
  const selectors = [
    "h1 + p",
    "h1 ~ p",
    "[class*='hero'] p",
    "[class*='subtitle']",
    "[class*='subheadline']",
    "main p",
    ".hero p",
  ];

  for (const sel of selectors) {
    try {
      const el = root.querySelector(sel);
      if (el) {
        const text = el.textContent.trim();
        if (text.length > 10 && text.length < 500) return text;
      }
    } catch {
      continue;
    }
  }
  return null;
}

export function extractCTA(html: string): string | null {
  const root = parseHtml(html);
  const ctaPatterns = [
    "Get Started", "Start Free", "Try Free", "Sign Up", "Get Started Free",
    "Start for Free", "Try it Free", "Book a Demo", "Request Demo",
    "Get a Demo", "Start Trial", "Free Trial", "Join Now", "Learn More",
    "Contact Sales", "Get Access", "Watch Demo"
  ];

  const buttons = root.querySelectorAll("a, button");
  for (const btn of buttons) {
    const text = btn.textContent.trim();
    for (const pattern of ctaPatterns) {
      if (text.toLowerCase().includes(pattern.toLowerCase())) {
        return text;
      }
    }
  }

  // Fallback: first notable button/link
  for (const btn of buttons) {
    const text = btn.textContent.trim();
    if (text.length > 3 && text.length < 40) {
      const cls = btn.getAttribute("class") || "";
      if (
        cls.includes("cta") ||
        cls.includes("primary") ||
        cls.includes("btn-primary") ||
        cls.includes("hero")
      ) {
        return text;
      }
    }
  }

  return null;
}

export function extractPageFeatures(html: string): string[] {
  const root = parseHtml(html);
  const features: string[] = [];

  // Look for feature sections, checkmark lists, feature grids
  const featureSelectors = [
    "[class*='feature'] h3",
    "[class*='feature'] h4",
    "[class*='features'] li",
    "[class*='benefit'] h3",
    "[class*='benefit'] h4",
    ".features li",
    "#features li",
    "ul li",
  ];

  for (const sel of featureSelectors) {
    try {
      const elements = root.querySelectorAll(sel);
      for (const el of elements) {
        const text = el.textContent.trim();
        if (text.length > 5 && text.length < 150 && !features.includes(text)) {
          features.push(text);
          if (features.length >= 30) break;
        }
      }
    } catch {
      continue;
    }
    if (features.length >= 30) break;
  }

  return features.slice(0, 20);
}

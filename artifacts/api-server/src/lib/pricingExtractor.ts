import { parse as parseHtml } from "node-html-parser";

export interface PricingTier {
  name: string;
  price: string | null;
  period: string | null;
  features: string[];
}

export interface PricingInfo {
  model: "Freemium" | "Free" | "Paid" | "Usage-based" | "Enterprise" | "Open-source" | null;
  tiers: PricingTier[];
  hasFreeTrial: boolean;
  raw: string | null;
}

const PRICE_REGEX = /\$[\d,]+(?:\.\d{2})?(?:\s*(?:\/|per|a)\s*(?:month|mo|year|yr|user|seat|request|k))?/gi;
const FREE_KEYWORDS = /\bfree\b|\bfreemium\b|\bforever free\b|\bfree plan\b|\bfree tier\b|\bfree forever\b|\bfree account\b/i;
const ENTERPRISE_KEYWORDS = /enterprise|custom pricing|contact us|contact sales|talk to sales|custom plan|request a quote|get a quote|get in touch|schedule a (call|demo|consultation)/i;
const USAGE_KEYWORDS = /pay as you go|usage.based|per request|per api call|per message|per token/i;
const OPEN_SOURCE_KEYWORDS = /open.source|open source|github\.com|apache license|mit license/i;
const FREE_TRIAL_KEYWORDS = /free trial|try for free|14.day|30.day|7.day|\d+ day trial/i;
// Detect true service/agency businesses where "free" means "free consultation", not a free SaaS tier
// Deliberately narrow — avoid matching SaaS/tech companies that incidentally use words like "services" or "strategy"
const SERVICE_AGENCY_KEYWORDS = /\b(marketing agency|digital agency|advertising agency|creative agency|design agency|seo agency|pr agency|full.service agency|full service agency|consulting firm|we are an agency|our agency)\b/i;

export function extractPricingInfo(
  html: string,
  pricingPageHtml?: string
): PricingInfo {
  const combinedHtml = [html, pricingPageHtml].filter(Boolean).join("\n");
  const root = parseHtml(combinedHtml);

  // Get pricing page text
  root.querySelectorAll("script,style,noscript,nav,footer").forEach((el) =>
    el.remove()
  );
  const text = root.textContent.replace(/\s+/g, " ").toLowerCase();

  const hasFree = FREE_KEYWORDS.test(text);
  const hasEnterprise = ENTERPRISE_KEYWORDS.test(text);
  const hasUsageBased = USAGE_KEYWORDS.test(text);
  const isOpenSource = OPEN_SOURCE_KEYWORDS.test(text);
  const hasFreeTrial = FREE_TRIAL_KEYWORDS.test(text);
  const isServiceBusiness = SERVICE_AGENCY_KEYWORDS.test(text);

  // Find all prices in text
  const prices = combinedHtml.match(PRICE_REGEX) || [];

  // Parse tier cards first — JS-rendered sites may have tier cards but no visible $ prices
  const tierContainers = combinedHtml ? parsePricingTiers(combinedHtml) : [];
  const hasTiers = tierContainers.length >= 2;

  let model: PricingInfo["model"] = null;
  if (isOpenSource) model = "Open-source";
  else if (hasUsageBased) model = "Usage-based";
  else if (hasFree && (prices.length > 0 || hasTiers)) model = "Freemium"; // tiers found = clearly a paid product with free option
  else if (hasFree && !isServiceBusiness) model = "Free";
  else if (hasEnterprise || (isServiceBusiness && prices.length === 0)) model = "Enterprise";
  else if (prices.length > 0 || hasTiers) model = "Paid";

  // Extract raw pricing snippet
  const pricingSection = extractPricingSection(combinedHtml);

  return {
    model,
    tiers: tierContainers.length > 0 ? tierContainers : fallbackTiers(text, prices),
    hasFreeTrial,
    raw: pricingSection,
  };
}

function parsePricingTiers(html: string): PricingTier[] {
  const root = parseHtml(html);
  const tiers: PricingTier[] = [];

  // Common pricing card patterns
  const tierSelectors = [
    "[class*='pricing-card']",
    "[class*='price-card']",
    "[class*='plan-card']",
    "[class*='plan-item']",
    "[class*='pricing-tier']",
    "[class*='price-tier']",
    "[class*='pricing-plan']",
    "[class*='plan']",
    "[class*='tier']",
  ];

  for (const selector of tierSelectors) {
    try {
      const cards = root.querySelectorAll(selector);
      if (cards.length >= 2 && cards.length <= 8) {
        for (const card of cards) {
          const name =
            card.querySelector("h2,h3,h4,[class*='plan-name'],[class*='tier-name']")
              ?.textContent?.trim() ?? null;
          const priceEl = card.querySelector(
            "[class*='price'],[class*='amount'],[class*='cost'],h2,h3"
          );
          const priceText = priceEl?.textContent?.trim() ?? null;
          const priceMatch = priceText?.match(PRICE_REGEX)?.[0] ?? null;

          const featureEls = card.querySelectorAll("li,p");
          const features: string[] = [];
          for (const el of featureEls) {
            const t = el.textContent.trim();
            if (t.length > 3 && t.length < 100 && !features.includes(t)) {
              features.push(t);
            }
          }

          if (name) {
            tiers.push({
              name,
              price: priceMatch,
              period: detectPeriod(priceText || ""),
              features: features.slice(0, 8),
            });
          }
        }

        if (tiers.length >= 2) break;
      }
    } catch {
      continue;
    }
  }

  return tiers.slice(0, 6);
}

function detectPeriod(text: string): string | null {
  const lower = text.toLowerCase();
  if (/\/mo|per month|monthly/i.test(lower)) return "month";
  if (/\/yr|\/year|per year|annually|annual/i.test(lower)) return "year";
  if (/\/user|per user|per seat/i.test(lower)) return "user/month";
  if (/\/request|per request/i.test(lower)) return "request";
  return null;
}

function extractPricingSection(html: string): string | null {
  const root = parseHtml(html);
  const sections = root.querySelectorAll(
    "[class*='pricing'],[id*='pricing'],[class*='plans'],[id*='plans']"
  );
  if (sections.length > 0) {
    return sections[0].textContent
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 2000);
  }
  return null;
}

function fallbackTiers(text: string, prices: string[]): PricingTier[] {
  if (prices.length === 0) return [];
  return prices.slice(0, 4).map((price, i) => ({
    name: `Plan ${i + 1}`,
    price,
    period: detectPeriod(text),
    features: [],
  }));
}

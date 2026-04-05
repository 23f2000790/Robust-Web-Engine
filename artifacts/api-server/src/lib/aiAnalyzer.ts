import { logger } from "./logger";

export interface CompanyProfile {
  url: string;
  domain: string;
  name: string;
  isOwn: boolean;
  favicon: string | null;
  tagline: string | null;
  description: string | null;
  pricing: import("./pricingExtractor").PricingInfo;
  features: string[];
  techStack: import("./techDetector").TechStack;
  messaging: MessagingProfile;
  seo: SeoProfile;
  designStyle: string | null;
  sentiment: "Positive" | "Neutral" | "Negative" | null;
}

export interface MessagingProfile {
  headline: string | null;
  subheadline: string | null;
  cta: string | null;
  toneKeywords: string[];
  targetAudience: string | null;
  valueProp: string | null;
}

export interface SeoProfile {
  title: string | null;
  metaDescription: string | null;
  h1: string | null;
  hasStructuredData: boolean;
  hasOpenGraph: boolean;
  hasTwitterCard: boolean;
  pageSpeed: string | null;
  canonicalUrl: string | null;
  internalLinksCount: number;
  wordCount: number;
}

export interface AnalysisResults {
  companies: CompanyProfile[];
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  } | null;
  battleCards: BattleCard[];
  competitiveBrief: string | null;
}

export interface BattleCard {
  competitorDomain: string;
  winReasons: string[];
  loseReasons: string[];
  keyDifferences: string[];
  talkingPoints: string[];
}

interface OpenAIMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

async function callOpenAI(
  messages: OpenAIMessage[],
  temperature = 0.4,
  maxTokens = 2000
): Promise<string> {
  const token = process.env.AIPIPE_TOKEN;
  if (!token) {
    throw new Error("AIPIPE_TOKEN is not set");
  }

  const response = await fetch("https://aipipe.org/openrouter/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      model: "google/gemini-2.0-flash-lite-001",
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`AI API error: ${response.status} ${error}`);
  }

  const data = (await response.json()) as {
    choices: Array<{ message: { content: string } }>;
  };
  return data.choices[0]?.message?.content ?? "";
}

/** Strip markdown formatting from a single string value */
function stripMarkdownFromString(s: string): string {
  return s
    .replace(/\*\*(.+?)\*\*/g, "$1")   // **bold**
    .replace(/\*(.+?)\*/g, "$1")        // *italic*
    .replace(/`(.+?)`/g, "$1")          // `code`
    .replace(/#{1,6}\s+/g, "")          // # headers
    .replace(/^\s*[-*+]\s+/gm, "")      // bullet list markers
    .replace(/^\s*\d+\.\s+/gm, "")      // numbered list markers
    .trim();
}

/** Recursively strip markdown from all string values in a parsed JSON object */
function stripMarkdown<T>(value: T): T {
  if (typeof value === "string") return stripMarkdownFromString(value) as unknown as T;
  if (Array.isArray(value)) return value.map(stripMarkdown) as unknown as T;
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      result[k] = stripMarkdown(v);
    }
    return result as T;
  }
  return value;
}

function safeJson<T>(text: string, fallback: T): T {
  try {
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/) ||
      text.match(/(\{[\s\S]*\})/) ||
      text.match(/(\[[\s\S]*\])/);
    const jsonStr = match ? match[1] : text;
    const parsed = JSON.parse(jsonStr) as T;
    return stripMarkdown(parsed);
  } catch {
    return fallback;
  }
}

export async function analyzeCompanyWithAI(
  domain: string,
  pageText: string,
  pricingText: string,
  featuresText: string,
  existingData: Partial<CompanyProfile>
): Promise<Partial<CompanyProfile>> {
  const prompt = `Analyze this company website content and extract structured information.

Domain: ${domain}
Main page text (truncated):
${pageText.slice(0, 3000)}

Pricing page text (if available):
${pricingText.slice(0, 1500)}

Features page text (if available):
${featuresText.slice(0, 1500)}

Already extracted:
- Company name: ${existingData.name || "unknown"}
- Tagline: ${existingData.tagline || "unknown"}

Return a JSON object with these exact fields:
{
  "name": "Company name",
  "tagline": "Short tagline/slogan",
  "description": "2-3 sentence company description",
  "messaging": {
    "headline": "Main hero headline",
    "subheadline": "Hero subheadline/subtitle",
    "cta": "Primary call-to-action button text",
    "toneKeywords": ["professional", "casual", "technical", etc - 3-5 tone words],
    "targetAudience": "Who they target",
    "valueProp": "Core value proposition in one sentence"
  },
  "features": ["feature1", "feature2", ...up to 15 key features],
  "designStyle": "one of: Minimal, Bold, Corporate, Playful, Technical, Modern, Classic",
  "sentiment": "one of: Positive, Neutral, Negative (overall brand sentiment)"
}

Return ONLY valid JSON, no markdown, no explanation.`;

  try {
    const response = await callOpenAI([
      {
        role: "system",
        content:
          "You are a competitive intelligence analyst. Extract accurate, factual information from website content. Return only valid JSON. IMPORTANT: All string values must be plain text — no markdown, no asterisks, no backticks, no hashtags, no bullet characters.",
      },
      { role: "user", content: prompt },
    ]);

    return safeJson<Partial<CompanyProfile>>(response, {});
  } catch (err) {
    logger.error({ err, domain }, "AI company analysis failed");
    return {};
  }
}

export async function generateSWOT(
  ownCompany: CompanyProfile,
  competitors: CompanyProfile[]
): Promise<AnalysisResults["swot"]> {
  if (!ownCompany) return null;

  const ownSummary = summarizeCompany(ownCompany);
  const compSummaries = competitors.map(summarizeCompany).join("\n\n");

  const prompt = `Perform a SWOT analysis for ${ownCompany.name || ownCompany.domain} based strictly on the scraped data below.

CRITICAL RULES:
- Only reference facts that appear explicitly in the data below.
- If a competitor's data is marked LIMITED or PARTIAL, do NOT invent capabilities or market positions for them. Instead, acknowledge the data gap (e.g., "Competitor data was limited — full comparison not possible").
- Do NOT pad output with generic industry statements. Every bullet must be grounded in the data.

YOUR COMPANY:
${ownSummary}

COMPETITORS:
${compSummaries}

Return a JSON object:
{
  "strengths": ["strength1", "strength2", ... 4-6 items based on actual data],
  "weaknesses": ["weakness1", "weakness2", ... 3-5 items, including honest gaps in your own data],
  "opportunities": ["opportunity1", ... 3-5 items grounded in what was actually found"],
  "threats": ["threat1", "threat2", ... 3-5 items, noting if threat assessment is limited by missing competitor data]
}

Return ONLY valid JSON.`;

  try {
    const response = await callOpenAI([
      {
        role: "system",
        content: "You are a senior competitive intelligence analyst. Be specific and data-driven. All string values must be plain text — no markdown, no asterisks, no backticks, no hashtags.",
      },
      { role: "user", content: prompt },
    ]);

    return safeJson(response, null);
  } catch (err) {
    logger.error({ err }, "SWOT generation failed");
    return null;
  }
}

export async function generateBattleCards(
  ownCompany: CompanyProfile,
  competitors: CompanyProfile[]
): Promise<BattleCard[]> {
  if (!ownCompany || competitors.length === 0) return [];

  const battleCards: BattleCard[] = [];

  for (const competitor of competitors) {
    const compQuality = dataQualityScore(competitor);
    const qualityNote = compQuality < 3
      ? `\nNOTE: Competitor data is LIMITED (website was bot-protected or could not be scraped). Only reference what is explicitly listed. Do NOT fabricate competitor capabilities. Where data is missing, say so directly (e.g., "Competitor pricing unknown — could not be scraped").`
      : compQuality < 5
      ? `\nNOTE: Competitor data is PARTIAL. Be conservative — only reference facts explicitly in the data.`
      : "";

    const prompt = `Create a sales battle card comparing ${ownCompany.name || ownCompany.domain} vs ${competitor.name || competitor.domain}.${qualityNote}

YOUR COMPANY (${ownCompany.domain}):
${summarizeCompany(ownCompany)}

COMPETITOR (${competitor.domain}):
${summarizeCompany(competitor)}

Return JSON:
{
  "winReasons": ["reason1", ... 4-5 specific reasons you win against this competitor],
  "loseReasons": ["reason1", ... 3-4 areas where competitor is stronger],
  "keyDifferences": ["diff1", ... 4-5 key differentiators],
  "talkingPoints": ["point1", ... 4-5 specific sales talking points to use against this competitor]
}

Be specific and actionable. Return ONLY valid JSON.`;

    try {
      const response = await callOpenAI([
        {
          role: "system",
          content:
            "You are a sales enablement expert creating battle cards. Be specific, direct, and actionable. All string values must be plain text — no markdown, no asterisks, no backticks, no hashtags.",
        },
        { role: "user", content: prompt },
      ]);

      const card = safeJson<Omit<BattleCard, "competitorDomain">>(response, {
        winReasons: [],
        loseReasons: [],
        keyDifferences: [],
        talkingPoints: [],
      });

      battleCards.push({
        competitorDomain: competitor.domain,
        ...card,
      });
    } catch (err) {
      logger.error({ err, competitor: competitor.domain }, "Battle card generation failed");
    }
  }

  return battleCards;
}

export async function generateCompetitiveBrief(
  ownCompany: CompanyProfile,
  competitors: CompanyProfile[]
): Promise<string | null> {
  if (!ownCompany) return null;

  const all = [ownCompany, ...competitors];

  const sparseCompetitors = competitors.filter((c) => dataQualityScore(c) < 3).map((c) => c.domain);
  const sparseNote = sparseCompetitors.length > 0
    ? `\nDATA CAVEAT: The following competitors could not be fully scraped (likely bot-protected): ${sparseCompetitors.join(", ")}. Do NOT invent data about them. Explicitly acknowledge these gaps in your brief.`
    : "";

  const prompt = `Write a concise competitive brief (executive summary) for ${ownCompany.name || ownCompany.domain}.${sparseNote}

RULES: Only reference facts explicitly present in the company profiles below. Where data is missing, say so — do not fill gaps with assumptions or industry generalities.

Companies analyzed:
${all.map(summarizeCompany).join("\n\n---\n\n")}

Write a 3-4 paragraph executive summary covering:
1. Market landscape overview (based only on what was scraped)
2. How ${ownCompany.name || ownCompany.domain} is positioned vs competitors (noting where competitor data was unavailable)
3. Key competitive threats and opportunities grounded in the data
4. Strategic recommendations

Professional analyst tone. Plain text only, no markdown, no bullet points.`;

  try {
    const response = await callOpenAI(
      [
        {
          role: "system",
          content:
            "You are a senior market analyst writing competitive intelligence briefs for executives.",
        },
        { role: "user", content: prompt },
      ],
      0.5,
      1000
    );

    return stripMarkdownFromString(response.trim());
  } catch (err) {
    logger.error({ err }, "Competitive brief generation failed");
    return null;
  }
}

function dataQualityScore(company: CompanyProfile): number {
  let score = 0;
  if (company.name && company.name !== company.domain) score++;
  if (company.tagline) score++;
  if (company.description) score++;
  if (company.features.length > 3) score++;
  if (company.messaging.headline) score++;
  if (company.messaging.valueProp) score++;
  if (company.pricing.model) score++;
  return score; // 0–7, >=4 = good, <3 = sparse
}

function summarizeCompany(company: CompanyProfile): string {
  const quality = dataQualityScore(company);
  const sparseWarning = quality < 3
    ? `\n⚠️  DATA QUALITY: LIMITED — website could not be fully scraped (likely bot-protected). Only use data explicitly listed below; do NOT invent or assume additional details.`
    : quality < 5
    ? `\n⚠️  DATA QUALITY: PARTIAL — some sections are incomplete.`
    : "";

  return `Company: ${company.name || company.domain} (${company.domain})${sparseWarning}
Tagline: ${company.tagline || "NOT AVAILABLE"}
Description: ${company.description || "NOT AVAILABLE"}
Pricing Model: ${company.pricing.model || "NOT AVAILABLE"}
Pricing Tiers: ${company.pricing.tiers.map((t) => `${t.name}: ${t.price ?? "N/A"}`).join(", ") || "NOT AVAILABLE"}
Has Free Trial: ${company.pricing.hasFreeTrial}
Features detected (${company.features.length}): ${company.features.slice(0, 10).join(", ") || "NONE DETECTED"}
Tech Stack: Frontend: ${company.techStack.frontend.join(", ") || "N/A"} | Backend: ${company.techStack.backend.join(", ") || "N/A"} | Analytics: ${company.techStack.analytics.join(", ") || "N/A"}
Target Audience: ${company.messaging.targetAudience || "NOT AVAILABLE"}
Value Proposition: ${company.messaging.valueProp || "NOT AVAILABLE"}
Hero Headline: ${company.messaging.headline || "NOT AVAILABLE"}
Tone: ${company.messaging.toneKeywords.join(", ") || "NOT AVAILABLE"}
Design Style: ${company.designStyle || "N/A"}
SEO: Title="${company.seo.title || "N/A"}" | Word Count: ${company.seo.wordCount} | Has Structured Data: ${company.seo.hasStructuredData}`;
}

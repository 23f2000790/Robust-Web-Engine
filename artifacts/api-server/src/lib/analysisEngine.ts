import { logger } from "./logger";
import { scrapePage, scrapeMultiplePages, extractText, extractMetaTags, extractDomain, normalizeUrl, countWords } from "./scraper";
import { detectTechStack } from "./techDetector";
import { extractPricingInfo } from "./pricingExtractor";
import {
  extractStructuredData,
  extractOpenGraph,
  extractTwitterCard,
  extractCanonical,
  extractH1,
  extractInternalLinksCount,
  extractFavicon,
  extractHeadline,
  extractSubheadline,
  extractCTA,
  extractPageFeatures,
} from "./htmlParser";
import {
  analyzeCompanyWithAI,
  generateSWOT,
  generateBattleCards,
  generateCompetitiveBrief,
  CompanyProfile,
  SeoProfile,
  MessagingProfile,
  AnalysisResults,
} from "./aiAnalyzer";

export interface AnalysisJob {
  id: string;
  yourUrl: string;
  competitorUrls: string[];
  status: "pending" | "running" | "complete" | "failed";
  steps: AnalysisStepInfo[];
  currentStep: string | null;
  progress: number;
  results: AnalysisResults | null;
  error: string | null;
  createdAt: Date;
  completedAt: Date | null;
}

export interface AnalysisStepInfo {
  name: string;
  label: string;
  status: "pending" | "running" | "complete" | "failed";
  message: string | null;
}

// In-memory store (replace with DB for production persistence)
const analysisJobs = new Map<string, AnalysisJob>();

function makeSteps(urls: string[]): AnalysisStepInfo[] {
  const steps: AnalysisStepInfo[] = [
    { name: "init", label: "Initializing analysis", status: "pending", message: null },
  ];

  for (const url of urls) {
    const domain = extractDomain(url);
    steps.push({
      name: `scrape_${domain}`,
      label: `Scraping ${domain}`,
      status: "pending",
      message: null,
    });
  }

  steps.push(
    { name: "ai_analyze", label: "AI analysis", status: "pending", message: null },
    { name: "swot", label: "Generating SWOT analysis", status: "pending", message: null },
    { name: "battlecards", label: "Building battle cards", status: "pending", message: null },
    { name: "brief", label: "Writing competitive brief", status: "pending", message: null },
    { name: "complete", label: "Finalizing results", status: "pending", message: null }
  );

  return steps;
}

function updateStep(job: AnalysisJob, name: string, status: AnalysisStepInfo["status"], message?: string): void {
  const step = job.steps.find((s) => s.name === name);
  if (step) {
    step.status = status;
    if (message) step.message = message;
  }
  if (status === "running") job.currentStep = name;
  
  const completed = job.steps.filter((s) => s.status === "complete").length;
  job.progress = Math.round((completed / job.steps.length) * 100);
}

interface ScrapeResult {
  main: ReturnType<typeof extractMetaTags>;
  mainHtml: string;
  mainText: string;
  mainHeaders: Record<string, string>;
  pricingHtml: string;
  featuresHtml: string;
  finalUrl: string;
}

async function scrapeCompany(url: string): Promise<ScrapeResult> {
  const { main, pricing, features } = await scrapeMultiplePages(url);
  const meta = extractMetaTags(main.html);
  const text = extractText(main.html);
  
  return {
    main: meta,
    mainHtml: main.html,
    mainText: text,
    mainHeaders: main.headers,
    pricingHtml: pricing?.html ?? "",
    featuresHtml: features?.html ?? "",
    finalUrl: main.finalUrl,
  };
}

function buildSeoProfile(
  html: string,
  meta: Record<string, string>,
  domain: string,
  finalUrl: string
): SeoProfile {
  const text = extractText(html);
  return {
    title: meta["title"] || null,
    metaDescription: meta["description"] || meta["og:description"] || null,
    h1: extractH1(html),
    hasStructuredData: extractStructuredData(html),
    hasOpenGraph: extractOpenGraph(html),
    hasTwitterCard: extractTwitterCard(html),
    pageSpeed: null, // Would need PageSpeed Insights API
    canonicalUrl: extractCanonical(html) || finalUrl,
    internalLinksCount: extractInternalLinksCount(html, domain),
    wordCount: countWords(text),
  };
}

function buildMessaging(html: string): MessagingProfile {
  return {
    headline: extractHeadline(html),
    subheadline: extractSubheadline(html),
    cta: extractCTA(html),
    toneKeywords: [],
    targetAudience: null,
    valueProp: null,
  };
}

async function analyzeCompany(
  url: string,
  isOwn: boolean,
  job: AnalysisJob
): Promise<{ profile: CompanyProfile; scrapeResult: ScrapeResult }> {
  const domain = extractDomain(url);
  const stepName = `scrape_${domain}`;

  updateStep(job, stepName, "running", `Fetching ${domain}...`);

  const scraped = await scrapeCompany(url);

  updateStep(job, stepName, "running", "Extracting data...");

  const pricing = extractPricingInfo(scraped.mainHtml, scraped.pricingHtml);
  const techStack = detectTechStack(scraped.mainHtml, scraped.mainHeaders, scraped.mainText);
  const seo = buildSeoProfile(scraped.mainHtml, scraped.main, domain, scraped.finalUrl);
  const messaging = buildMessaging(scraped.mainHtml);
  const features = extractPageFeatures(
    scraped.featuresHtml || scraped.mainHtml
  );
  const favicon = extractFavicon(scraped.mainHtml, scraped.finalUrl);

  // Extract company name from meta or domain
  const name =
    scraped.main["og:site_name"] ||
    scraped.main["application-name"] ||
    scraped.main["title"]?.split(/[|\-–]/)[0]?.trim() ||
    domain.split(".")[0].charAt(0).toUpperCase() + domain.split(".")[0].slice(1);

  const tagline =
    scraped.main["og:description"] ||
    scraped.main["description"]?.slice(0, 120) ||
    messaging.subheadline?.slice(0, 120) ||
    null;

  const description =
    scraped.main["description"] ||
    scraped.main["og:description"] ||
    null;

  const baseProfile: CompanyProfile = {
    url: normalizeUrl(url),
    domain,
    name,
    isOwn,
    favicon,
    tagline,
    description,
    pricing,
    features,
    techStack,
    messaging,
    seo,
    designStyle: null,
    sentiment: null,
  };

  updateStep(job, stepName, "complete", `${domain} analyzed`);

  return { profile: baseProfile, scrapeResult: scraped };
}

async function enrichWithAI(
  profiles: CompanyProfile[],
  scrapeCache: Map<string, ScrapeResult>,
  job: AnalysisJob
): Promise<CompanyProfile[]> {
  updateStep(job, "ai_analyze", "running", "Running AI enrichment...");

  const enriched = await Promise.all(
    profiles.map(async (profile) => {
      try {
        // Reuse the already-scraped data — no second round-trip
        const cached = scrapeCache.get(profile.domain);
        const mainText = cached?.mainText ?? "";
        const pricingText = cached ? extractText(cached.pricingHtml) : "";
        const featuresText = cached ? extractText(cached.featuresHtml) : "";

        const aiData = await analyzeCompanyWithAI(
          profile.domain,
          mainText,
          pricingText,
          featuresText,
          profile
        );

        // Merge AI data carefully
        return {
          ...profile,
          name: aiData.name || profile.name,
          tagline: aiData.tagline || profile.tagline,
          description: aiData.description || profile.description,
          features: (aiData.features && aiData.features.length > 0) ? aiData.features : profile.features,
          designStyle: aiData.designStyle || profile.designStyle,
          sentiment: aiData.sentiment || profile.sentiment,
          messaging: {
            ...profile.messaging,
            ...(aiData.messaging || {}),
            toneKeywords: aiData.messaging?.toneKeywords || profile.messaging.toneKeywords,
          },
        };
      } catch (err) {
        logger.error({ err, domain: profile.domain }, "AI enrichment failed for company");
        return profile;
      }
    })
  );

  updateStep(job, "ai_analyze", "complete");
  return enriched;
}

export function createAnalysisJob(
  id: string,
  yourUrl: string,
  competitorUrls: string[]
): AnalysisJob {
  const allUrls = [yourUrl, ...competitorUrls];
  const job: AnalysisJob = {
    id,
    yourUrl,
    competitorUrls,
    status: "pending",
    steps: makeSteps(allUrls),
    currentStep: null,
    progress: 0,
    results: null,
    error: null,
    createdAt: new Date(),
    completedAt: null,
  };
  analysisJobs.set(id, job);
  return job;
}

export function getJob(id: string): AnalysisJob | undefined {
  return analysisJobs.get(id);
}

export function getAllJobs(): AnalysisJob[] {
  return Array.from(analysisJobs.values()).sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  );
}

export async function runAnalysis(job: AnalysisJob): Promise<void> {
  job.status = "running";
  updateStep(job, "init", "running");

  try {
    updateStep(job, "init", "complete");

    const allUrls = [job.yourUrl, ...job.competitorUrls];

    // Scrape all companies in parallel; collect scraped data for reuse in AI step
    const scrapeResults = await Promise.all(
      allUrls.map((url, i) => analyzeCompany(url, i === 0, job))
    );
    const profiles = scrapeResults.map((r) => r.profile);
    const scrapeCache = new Map<string, ScrapeResult>(
      scrapeResults.map((r) => [r.profile.domain, r.scrapeResult])
    );

    // AI enrichment — reuses cached scraped data, no second round-trip
    const enrichedProfiles = await enrichWithAI(profiles, scrapeCache, job);

    const ownCompany = enrichedProfiles[0];
    const competitors = enrichedProfiles.slice(1);

    // SWOT
    updateStep(job, "swot", "running");
    const swot = await generateSWOT(ownCompany, competitors);
    updateStep(job, "swot", "complete");

    // Battle cards
    updateStep(job, "battlecards", "running");
    const battleCards = await generateBattleCards(ownCompany, competitors);
    updateStep(job, "battlecards", "complete");

    // Competitive brief
    updateStep(job, "brief", "running");
    const competitiveBrief = await generateCompetitiveBrief(ownCompany, enrichedProfiles.slice(1));
    updateStep(job, "brief", "complete");

    // Finalize
    updateStep(job, "complete", "running");
    job.results = {
      companies: enrichedProfiles,
      swot,
      battleCards,
      competitiveBrief,
    };
    updateStep(job, "complete", "complete");

    job.status = "complete";
    job.progress = 100;
    job.completedAt = new Date();

    logger.info({ id: job.id }, "Analysis completed successfully");
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    logger.error({ err, id: job.id }, "Analysis failed");
    job.status = "failed";
    job.error = error;
    job.completedAt = new Date();

    const currentStep = job.steps.find((s) => s.status === "running");
    if (currentStep) {
      currentStep.status = "failed";
      currentStep.message = error;
    }
  }
}

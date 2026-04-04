import { Router, type IRouter } from "express";
import { v4 as uuidv4 } from "uuid";
import {
  createAnalysisJob,
  getJob,
  getAllJobs,
  runAnalysis,
} from "../lib/analysisEngine";
import { normalizeUrl } from "../lib/scraper";

const router: IRouter = Router();

// POST /api/analyses — start a new analysis
router.post("/analyses", async (req, res): Promise<void> => {
  const { yourUrl, competitorUrls } = req.body as {
    yourUrl?: string;
    competitorUrls?: unknown;
  };

  if (!yourUrl || typeof yourUrl !== "string") {
    res.status(400).json({ error: "yourUrl is required" });
    return;
  }

  if (!Array.isArray(competitorUrls) || competitorUrls.length === 0) {
    res.status(400).json({ error: "competitorUrls must be a non-empty array" });
    return;
  }

  if (competitorUrls.length > 4) {
    res.status(400).json({ error: "Maximum 4 competitor URLs allowed" });
    return;
  }

  const invalidUrls = competitorUrls.filter((u) => typeof u !== "string" || !u.trim());
  if (invalidUrls.length > 0) {
    res.status(400).json({ error: "All competitor URLs must be valid strings" });
    return;
  }

  const id = uuidv4();
  const normalizedYourUrl = normalizeUrl(yourUrl);
  const normalizedCompetitorUrls = (competitorUrls as string[]).map(normalizeUrl);

  const job = createAnalysisJob(id, normalizedYourUrl, normalizedCompetitorUrls);

  // Run analysis in background (don't await)
  runAnalysis(job).catch((err: unknown) => {
    req.log.error({ err, id }, "Background analysis run failed");
  });

  res.status(201).json({
    id: job.id,
    yourUrl: job.yourUrl,
    competitorUrls: job.competitorUrls,
    status: job.status,
    createdAt: job.createdAt.toISOString(),
    completedAt: job.completedAt ? job.completedAt.toISOString() : null,
  });
});

// GET /api/analyses — list all analyses
router.get("/analyses", async (_req, res): Promise<void> => {
  const jobs = getAllJobs();
  res.json(
    jobs.map((job) => ({
      id: job.id,
      yourUrl: job.yourUrl,
      competitorUrls: job.competitorUrls,
      status: job.status,
      createdAt: job.createdAt.toISOString(),
      completedAt: job.completedAt ? job.completedAt.toISOString() : null,
    }))
  );
});

// GET /api/analyses/:id — get analysis details
router.get("/analyses/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const job = getJob(raw);

  if (!job) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  res.json({
    id: job.id,
    yourUrl: job.yourUrl,
    competitorUrls: job.competitorUrls,
    status: job.status,
    createdAt: job.createdAt.toISOString(),
    completedAt: job.completedAt ? job.completedAt.toISOString() : null,
    results: job.results,
  });
});

// GET /api/analyses/:id/status — get progress/status
router.get("/analyses/:id/status", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const job = getJob(raw);

  if (!job) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  res.json({
    id: job.id,
    status: job.status,
    steps: job.steps,
    currentStep: job.currentStep,
    progress: job.progress,
  });
});

export default router;

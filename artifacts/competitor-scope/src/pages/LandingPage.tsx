import { useState } from "react";
import { useLocation } from "wouter";
import { Plus, X } from "lucide-react";
import { useStartAnalysis } from "@workspace/api-client-react";

const HOW_IT_WORKS = [
  {
    num: "01",
    title: "Paste URLs",
    description: "Enter your website and up to 4 competitor URLs. Any website, any tech stack.",
  },
  {
    num: "02",
    title: "We scrape",
    description: "Our engine fetches pricing, features, messaging, tech stack, and SEO data across all pages.",
  },
  {
    num: "03",
    title: "AI analyzes",
    description: "GPT-4o-mini synthesizes the raw data into structured competitive intelligence.",
  },
  {
    num: "04",
    title: "Get insights",
    description: "Review your dashboard: SWOT, battle cards, feature matrix, and a full competitive brief.",
  },
];

export default function LandingPage() {
  const [, setLocation] = useLocation();
  const [yourUrl, setYourUrl] = useState("");
  const [competitors, setCompetitors] = useState<string[]>([""]);
  const [error, setError] = useState<string | null>(null);

  const startAnalysis = useStartAnalysis();

  function addCompetitor() {
    if (competitors.length < 4) {
      setCompetitors([...competitors, ""]);
    }
  }

  function removeCompetitor(index: number) {
    if (competitors.length > 1) {
      setCompetitors(competitors.filter((_, i) => i !== index));
    }
  }

  function updateCompetitor(index: number, value: string) {
    const next = [...competitors];
    next[index] = value;
    setCompetitors(next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!yourUrl.trim()) {
      setError("Please enter your website URL.");
      return;
    }

    const validCompetitors = competitors.filter((u) => u.trim());
    if (validCompetitors.length === 0) {
      setError("Please enter at least one competitor URL.");
      return;
    }

    startAnalysis.mutate(
      { data: { yourUrl: yourUrl.trim(), competitorUrls: validCompetitors } },
      {
        onSuccess: (analysis) => {
          setLocation(`/analysis/${analysis.id}/progress`);
        },
        onError: (err) => {
          setError("Failed to start analysis. Please try again.");
          console.error(err);
        },
      }
    );
  }

  return (
    <div
      style={{ backgroundColor: "var(--bg-primary)", minHeight: "100vh" }}
      className="px-6 pb-24"
    >
      {/* Header */}
      <header className="max-w-[720px] mx-auto pt-8 pb-2 flex items-center justify-between">
        <span
          style={{
            fontFamily: "var(--font-sans)",
            color: "var(--text-primary)",
            fontWeight: 600,
            fontSize: 15,
            letterSpacing: "-0.01em",
          }}
        >
          CompetitorScope
        </span>
        <a
          href="/analyses"
          style={{
            fontFamily: "var(--font-sans)",
            color: "var(--text-tertiary)",
            fontSize: 13,
            fontWeight: 400,
            textDecoration: "none",
          }}
        >
          Past analyses
        </a>
      </header>

      {/* Hero */}
      <main className="max-w-[720px] mx-auto pt-24">
        <h1
          style={{
            fontFamily: "var(--font-sans)",
            fontWeight: 600,
            fontSize: "clamp(28px, 5vw, 36px)",
            letterSpacing: "-0.03em",
            color: "var(--text-primary)",
            lineHeight: 1.15,
            marginBottom: 16,
          }}
          data-testid="hero-heading"
        >
          Competitive Intelligence,
          <br />
          Automated.
        </h1>
        <p
          style={{
            fontFamily: "var(--font-sans)",
            fontWeight: 400,
            fontSize: 16,
            color: "var(--text-secondary)",
            lineHeight: 1.6,
            maxWidth: 480,
            marginBottom: 32,
          }}
        >
          Paste your URL and your competitors'. Get a complete strategic analysis
          in 60 seconds.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} data-testid="analysis-form">
          {/* Your URL */}
          <div style={{ marginBottom: 20 }}>
            <label
              htmlFor="your-url"
              style={{
                display: "block",
                fontFamily: "var(--font-sans)",
                fontWeight: 500,
                fontSize: 13,
                color: "var(--text-primary)",
                marginBottom: 6,
              }}
            >
              Your website URL
            </label>
            <input
              id="your-url"
              type="text"
              value={yourUrl}
              onChange={(e) => setYourUrl(e.target.value)}
              placeholder="https://yourcompany.com"
              data-testid="input-your-url"
              style={{
                display: "block",
                width: "100%",
                height: 44,
                border: "1px solid var(--border-default)",
                borderRadius: "var(--radius-sm, 6px)",
                padding: "0 14px",
                fontFamily: "var(--font-sans)",
                fontSize: 14,
                fontWeight: 400,
                color: "var(--text-primary)",
                backgroundColor: "var(--bg-elevated)",
                outline: "none",
                boxSizing: "border-box",
                transition: "border-color 150ms ease, box-shadow 150ms ease",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "var(--accent)";
                e.currentTarget.style.boxShadow = "0 0 0 3px var(--accent-subtle)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "var(--border-default)";
                e.currentTarget.style.boxShadow = "none";
              }}
            />
          </div>

          {/* Competitor URLs */}
          <div style={{ marginBottom: 8 }}>
            <label
              style={{
                display: "block",
                fontFamily: "var(--font-sans)",
                fontWeight: 500,
                fontSize: 13,
                color: "var(--text-primary)",
                marginBottom: 6,
              }}
            >
              Competitor URLs
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {competitors.map((url, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => updateCompetitor(i, e.target.value)}
                    placeholder={`https://competitor${i + 1}.com`}
                    data-testid={`input-competitor-${i}`}
                    style={{
                      flex: 1,
                      height: 44,
                      border: "1px solid var(--border-default)",
                      borderRadius: "var(--radius-sm, 6px)",
                      padding: "0 14px",
                      fontFamily: "var(--font-sans)",
                      fontSize: 14,
                      color: "var(--text-primary)",
                      backgroundColor: "var(--bg-elevated)",
                      outline: "none",
                      transition: "border-color 150ms ease, box-shadow 150ms ease",
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = "var(--accent)";
                      e.currentTarget.style.boxShadow = "0 0 0 3px var(--accent-subtle)";
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = "var(--border-default)";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                  />
                  {competitors.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCompetitor(i)}
                      data-testid={`btn-remove-competitor-${i}`}
                      style={{
                        width: 36,
                        height: 36,
                        border: "none",
                        background: "none",
                        cursor: "pointer",
                        color: "var(--text-tertiary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: "var(--radius-sm, 6px)",
                        flexShrink: 0,
                        transition: "color 150ms",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text-primary)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-tertiary)")}
                    >
                      <X size={16} strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Add competitor button */}
          {competitors.length < 4 && (
            <button
              type="button"
              onClick={addCompetitor}
              data-testid="btn-add-competitor"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                fontWeight: 400,
                color: "var(--text-secondary)",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "4px 0",
                marginBottom: 24,
                transition: "color 150ms",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text-primary)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
            >
              <Plus size={14} strokeWidth={1.5} />
              Add competitor
            </button>
          )}

          {/* Error message */}
          {error && (
            <p
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                color: "var(--negative)",
                marginBottom: 12,
              }}
            >
              {error}
            </p>
          )}

          {/* CTA button */}
          <button
            type="submit"
            disabled={startAnalysis.isPending}
            data-testid="btn-analyze"
            style={{
              display: "block",
              width: "100%",
              height: 48,
              backgroundColor: startAnalysis.isPending ? "var(--accent-hover)" : "var(--accent)",
              color: "white",
              fontFamily: "var(--font-sans)",
              fontSize: 14,
              fontWeight: 500,
              border: "none",
              borderRadius: "var(--radius-sm, 6px)",
              cursor: startAnalysis.isPending ? "not-allowed" : "pointer",
              transition: "background-color 150ms ease",
              letterSpacing: "0",
            }}
            onMouseEnter={(e) => {
              if (!startAnalysis.isPending)
                e.currentTarget.style.backgroundColor = "var(--accent-hover)";
            }}
            onMouseLeave={(e) => {
              if (!startAnalysis.isPending)
                e.currentTarget.style.backgroundColor = "var(--accent)";
            }}
          >
            {startAnalysis.isPending ? "Starting analysis..." : "Analyze Competition →"}
          </button>
        </form>

        {/* How it works */}
        <section style={{ marginTop: 96 }}>
          <h2
            style={{
              fontFamily: "var(--font-sans)",
              fontWeight: 600,
              fontSize: 20,
              letterSpacing: "-0.01em",
              color: "var(--text-primary)",
              marginBottom: 32,
            }}
          >
            How it works
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 24,
              position: "relative",
            }}
          >
            {HOW_IT_WORKS.map((step, i) => (
              <div key={i} style={{ position: "relative" }}>
                {i < HOW_IT_WORKS.length - 1 && (
                  <div
                    style={{
                      position: "absolute",
                      top: 20,
                      right: "-50%",
                      width: "100%",
                      height: 1,
                      backgroundColor: "var(--border-subtle)",
                      zIndex: 0,
                    }}
                  />
                )}
                <div style={{ position: "relative", zIndex: 1 }}>
                  <span
                    style={{
                      display: "block",
                      fontFamily: "var(--font-mono)",
                      fontWeight: 500,
                      fontSize: 32,
                      color: "var(--text-tertiary)",
                      lineHeight: 1,
                      marginBottom: 12,
                    }}
                  >
                    {step.num}
                  </span>
                  <span
                    style={{
                      display: "block",
                      fontFamily: "var(--font-sans)",
                      fontWeight: 500,
                      fontSize: 14,
                      color: "var(--text-primary)",
                      marginBottom: 6,
                    }}
                  >
                    {step.title}
                  </span>
                  <span
                    style={{
                      display: "block",
                      fontFamily: "var(--font-sans)",
                      fontWeight: 400,
                      fontSize: 13,
                      color: "var(--text-secondary)",
                      lineHeight: 1.6,
                    }}
                  >
                    {step.description}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

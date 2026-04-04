import { useLocation } from "wouter";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { useListAnalyses } from "@workspace/api-client-react";

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  complete: { bg: "var(--positive-bg)", color: "var(--positive)", label: "Complete" },
  running: { bg: "var(--accent-subtle)", color: "var(--accent-text)", label: "Running" },
  pending: { bg: "var(--bg-tertiary)", color: "var(--text-secondary)", label: "Pending" },
  failed: { bg: "var(--negative-bg)", color: "var(--negative)", label: "Failed" },
};

export default function AnalysesListPage() {
  const [, setLocation] = useLocation();
  const { data: analyses, isLoading } = useListAnalyses();

  return (
    <div
      style={{
        backgroundColor: "var(--bg-primary)",
        minHeight: "100vh",
        padding: "48px 24px",
      }}
    >
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 40 }}>
          <button
            onClick={() => setLocation("/")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontFamily: "var(--font-sans)",
              fontSize: 14,
              color: "var(--text-secondary)",
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              transition: "color 150ms",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text-primary)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
          </button>
          <h1
            style={{
              fontFamily: "var(--font-sans)",
              fontWeight: 600,
              fontSize: 22,
              color: "var(--text-primary)",
              letterSpacing: "-0.01em",
            }}
          >
            Past analyses
          </h1>
        </div>

        {isLoading && (
          <div
            style={{
              height: 14,
              backgroundColor: "var(--bg-tertiary)",
              borderRadius: 4,
              width: "40%",
              animation: "shimmer 1.5s infinite",
            }}
          />
        )}

        {!isLoading && (!analyses || analyses.length === 0) && (
          <div
            style={{
              textAlign: "center",
              padding: "64px 0",
            }}
          >
            <p
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 14,
                color: "var(--text-tertiary)",
                marginBottom: 16,
              }}
            >
              No analyses yet.
            </p>
            <button
              onClick={() => setLocation("/")}
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 14,
                color: "var(--accent)",
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              Start your first analysis →
            </button>
          </div>
        )}

        {analyses && analyses.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {analyses.map((analysis) => {
              const statusStyle = STATUS_STYLES[analysis.status] ?? STATUS_STYLES.pending;
              const date = new Date(analysis.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              return (
                <button
                  key={analysis.id}
                  onClick={() =>
                    analysis.status === "complete"
                      ? setLocation(`/analysis/${analysis.id}`)
                      : analysis.status === "running" || analysis.status === "pending"
                      ? setLocation(`/analysis/${analysis.id}/progress`)
                      : null
                  }
                  data-testid={`row-analysis-${analysis.id}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "16px 0",
                    background: "none",
                    borderTop: "none",
                    borderLeft: "none",
                    borderRight: "none",
                    borderBottom: "1px solid var(--border-subtle)",
                    cursor: analysis.status === "failed" ? "default" : "pointer",
                    textAlign: "left",
                    transition: "background 150ms",
                    width: "100%",
                  }}
                  onMouseEnter={(e) => {
                    if (analysis.status !== "failed") {
                      (e.currentTarget as HTMLButtonElement).style.backgroundColor =
                        "var(--bg-secondary)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.backgroundColor =
                      "transparent";
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontWeight: 500,
                        fontSize: 14,
                        color: "var(--text-primary)",
                        marginBottom: 4,
                      }}
                    >
                      {new URL(
                        analysis.yourUrl.startsWith("http")
                          ? analysis.yourUrl
                          : `https://${analysis.yourUrl}`
                      ).hostname.replace("www.", "")}
                      {" "}
                      <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>
                        vs {analysis.competitorUrls.length} competitor
                        {analysis.competitorUrls.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <div
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 12,
                        color: "var(--text-tertiary)",
                      }}
                    >
                      {date}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        padding: "3px 10px",
                        borderRadius: 100,
                        fontFamily: "var(--font-sans)",
                        fontWeight: 500,
                        fontSize: 12,
                        backgroundColor: statusStyle.bg,
                        color: statusStyle.color,
                      }}
                    >
                      {statusStyle.label}
                    </span>
                    {analysis.status === "complete" && (
                      <ArrowUpRight size={16} strokeWidth={1.5} color="var(--text-tertiary)" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <style>{`@keyframes shimmer { 0% { opacity: 0.6; } 50% { opacity: 1; } 100% { opacity: 0.6; } }`}</style>
    </div>
  );
}

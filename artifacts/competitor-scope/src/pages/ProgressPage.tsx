import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import { Check } from "lucide-react";
import { useGetAnalysisStatus, getGetAnalysisStatusQueryKey } from "@workspace/api-client-react";

const FUN_FACTS = [
  "The average SaaS company has 12 direct competitors within their market segment.",
  "Companies that monitor competitors regularly are 2x more likely to hit revenue targets.",
  "Pricing pages are the most-visited pages on SaaS websites, after the homepage.",
  "73% of buyers research at least 3 competitors before making a purchase decision.",
  "The average time to discover a competitor's pricing change is 47 days without monitoring.",
  "Feature parity is cited as the #1 reason customers switch between competing products.",
  "Companies with documented competitive positioning close deals 20% faster.",
];

type StepStatus = "pending" | "running" | "complete" | "failed";

interface AnalysisStep {
  name: string;
  label: string;
  status: StepStatus;
  message: string | null;
}

function StepIcon({ status }: { status: StepStatus }) {
  if (status === "complete") {
    return (
      <div
        style={{
          width: 20,
          height: 20,
          borderRadius: "50%",
          backgroundColor: "var(--positive)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          transition: "transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      >
        <Check size={12} strokeWidth={2.5} color="white" />
      </div>
    );
  }

  if (status === "running") {
    return (
      <div
        style={{
          width: 20,
          height: 20,
          borderRadius: "50%",
          backgroundColor: "var(--accent)",
          flexShrink: 0,
          animation: "cs-pulse 2s ease-in-out infinite",
        }}
      />
    );
  }

  if (status === "failed") {
    return (
      <div
        style={{
          width: 20,
          height: 20,
          borderRadius: "50%",
          border: "2px solid var(--negative)",
          backgroundColor: "var(--negative-bg)",
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: 20,
        height: 20,
        borderRadius: "50%",
        border: "2px solid var(--text-tertiary)",
        flexShrink: 0,
      }}
    />
  );
}

export default function ProgressPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [, setLocation] = useLocation();
  const [factIndex, setFactIndex] = useState(0);
  const [factVisible, setFactVisible] = useState(true);

  const { data: statusData } = useGetAnalysisStatus(id, {
    query: {
      queryKey: getGetAnalysisStatusQueryKey(id),
      refetchInterval: (query) => {
        const data = query.state.data;
        if (!data) return 2000;
        if (data.status === "complete" || data.status === "failed") return false;
        return 2000;
      },
    },
  });

  // Rotate fun facts
  useEffect(() => {
    const interval = setInterval(() => {
      setFactVisible(false);
      setTimeout(() => {
        setFactIndex((i) => (i + 1) % FUN_FACTS.length);
        setFactVisible(true);
      }, 300);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Redirect when complete or failed
  useEffect(() => {
    if (statusData?.status === "complete") {
      setTimeout(() => setLocation(`/analysis/${id}`), 800);
    }
    if (statusData?.status === "failed") {
      setTimeout(() => setLocation(`/`), 3000);
    }
  }, [statusData?.status, id, setLocation]);

  const steps = (statusData?.steps as AnalysisStep[]) ?? [];
  const progress = statusData?.progress ?? 0;

  return (
    <div
      style={{
        backgroundColor: "var(--bg-primary)",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 24px",
      }}
    >
      <style>{`
        @keyframes cs-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>

      <div style={{ maxWidth: 480, width: "100%" }}>
        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <h1
            style={{
              fontFamily: "var(--font-sans)",
              fontWeight: 600,
              fontSize: 22,
              color: "var(--text-primary)",
              letterSpacing: "-0.01em",
              marginBottom: 6,
            }}
          >
            Analyzing your competitors
          </h1>
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontWeight: 400,
              fontSize: 14,
              color: "var(--text-secondary)",
            }}
          >
            This usually takes 30–90 seconds. Hang tight.
          </p>
        </div>

        {/* Steps */}
        <div style={{ position: "relative" }}>
          {steps.map((step, i) => (
            <div
              key={step.name}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                marginBottom: i < steps.length - 1 ? 0 : 0,
                position: "relative",
              }}
            >
              {/* Vertical connector line */}
              {i < steps.length - 1 && (
                <div
                  style={{
                    position: "absolute",
                    left: 9,
                    top: 24,
                    width: 1,
                    height: 28,
                    backgroundColor: "var(--border-subtle)",
                  }}
                />
              )}

              <StepIcon status={step.status} />

              <div style={{ flex: 1, paddingBottom: 28 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontWeight: step.status === "running" ? 500 : 400,
                      fontSize: 14,
                      color:
                        step.status === "pending"
                          ? "var(--text-tertiary)"
                          : step.status === "failed"
                          ? "var(--negative)"
                          : "var(--text-primary)",
                    }}
                  >
                    {step.label}
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 12,
                      color: "var(--text-tertiary)",
                    }}
                  >
                    {step.status === "running" && "In progress..."}
                    {step.status === "complete" && "Done"}
                    {step.status === "failed" && "Failed"}
                  </span>
                </div>
                {step.message && step.status === "running" && (
                  <p
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 12,
                      color: "var(--text-tertiary)",
                      marginTop: 2,
                    }}
                  >
                    {step.message}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div
          style={{
            height: 2,
            backgroundColor: "var(--bg-tertiary)",
            borderRadius: 2,
            marginBottom: 32,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${progress}%`,
              backgroundColor: "var(--accent)",
              borderRadius: 2,
              transition: "width 500ms ease",
            }}
          />
        </div>

        {/* Fun fact */}
        <div
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderRadius: "var(--radius-md, 10px)",
            padding: "16px 20px",
            opacity: factVisible ? 1 : 0,
            transition: "opacity 300ms ease",
          }}
        >
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              color: "var(--text-secondary)",
              lineHeight: 1.6,
            }}
          >
            💡 {FUN_FACTS[factIndex]}
          </p>
        </div>
      </div>
    </div>
  );
}

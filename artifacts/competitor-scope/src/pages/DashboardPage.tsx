import { useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  ArrowLeft,
  Download,
  Layers,
  CreditCard,
  Code,
  MessageSquare,
  Search,
  Swords,
  Grid2X2,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import {
  useGetAnalysis,
  getGetAnalysisQueryKey,
} from "@workspace/api-client-react";
import type {
  CompanyProfile,
  BattleCard,
} from "@workspace/api-client-react";

const TABS = [
  { id: "overview", label: "Overview", Icon: Grid2X2 },
  { id: "pricing", label: "Pricing", Icon: CreditCard },
  { id: "features", label: "Features", Icon: Layers },
  { id: "messaging", label: "Messaging", Icon: MessageSquare },
  { id: "tech", label: "Tech", Icon: Code },
  { id: "seo", label: "SEO", Icon: Search },
  { id: "battlecards", label: "Battle Cards", Icon: Swords },
  { id: "swot", label: "SWOT", Icon: Grid2X2 },
];

const CHART_COLORS = [
  "var(--chart-own)",
  "var(--chart-comp-1)",
  "var(--chart-comp-2)",
  "var(--chart-comp-3)",
  "var(--chart-comp-4)",
];

function SkeletonCard() {
  return (
    <div
      style={{
        background: "var(--bg-elevated)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-md, 10px)",
        padding: 24,
        boxShadow: "var(--shadow-sm)",
      }}
    >
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            height: 14,
            backgroundColor: "var(--bg-tertiary)",
            borderRadius: 4,
            marginBottom: 12,
            width: i === 1 ? "60%" : i === 2 ? "80%" : "40%",
            animation: "shimmer 1.5s infinite",
          }}
        />
      ))}
    </div>
  );
}

function Badge({
  children,
  variant = "default",
}: {
  children: React.ReactNode;
  variant?: "default" | "accent" | "positive" | "negative" | "caution" | "info";
}) {
  const styles = {
    default: { bg: "var(--bg-tertiary)", color: "var(--text-secondary)" },
    accent: { bg: "var(--accent-subtle)", color: "var(--accent-text)" },
    positive: { bg: "var(--positive-bg)", color: "var(--positive)" },
    negative: { bg: "var(--negative-bg)", color: "var(--negative)" },
    caution: { bg: "var(--caution-bg)", color: "var(--caution)" },
    info: { bg: "var(--info-bg)", color: "var(--info)" },
  };
  const s = styles[variant];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "3px 10px",
        borderRadius: 100,
        fontFamily: "var(--font-sans)",
        fontWeight: 500,
        fontSize: 12,
        backgroundColor: s.bg,
        color: s.color,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

function SentimentBadge({ sentiment }: { sentiment: string | null }) {
  if (!sentiment) return <Badge>Unknown</Badge>;
  if (sentiment === "Positive") return <Badge variant="positive">Positive</Badge>;
  if (sentiment === "Negative") return <Badge variant="negative">Negative</Badge>;
  return <Badge>Neutral</Badge>;
}

function PricingModelBadge({ model }: { model: string | null }) {
  if (!model) return <Badge>Unknown</Badge>;
  if (model === "Freemium") return <Badge variant="accent">Freemium</Badge>;
  if (model === "Free") return <Badge variant="positive">Free</Badge>;
  if (model === "Paid") return <Badge>Paid</Badge>;
  if (model === "Enterprise") return <Badge variant="info">Enterprise</Badge>;
  if (model === "Usage-based") return <Badge variant="caution">Usage-based</Badge>;
  if (model === "Open-source") return <Badge variant="positive">Open-source</Badge>;
  return <Badge>{model}</Badge>;
}

function ContextLine({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontFamily: "var(--font-sans)",
        fontSize: 14,
        color: "var(--text-secondary)",
        maxWidth: 600,
        lineHeight: 1.6,
        marginBottom: 24,
      }}
    >
      {children}
    </p>
  );
}

function AILabel() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 4,
        marginBottom: 12,
      }}
    >
      <Sparkles size={11} strokeWidth={1.5} color="var(--text-tertiary)" />
      <span
        style={{
          fontFamily: "var(--font-sans)",
          fontWeight: 500,
          fontSize: 11,
          color: "var(--text-tertiary)",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        AI-generated
      </span>
    </div>
  );
}

function AISection({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        borderLeft: "2px solid var(--accent-subtle)",
        paddingLeft: 16,
        marginBottom: 24,
      }}
    >
      <AILabel />
      {children}
    </div>
  );
}

function clientDataQuality(company: CompanyProfile): "good" | "partial" | "limited" {
  let score = 0;
  if (company.name && company.name !== company.domain) score++;
  if (company.tagline) score++;
  if (company.features.length > 3) score++;
  if (company.messaging?.headline) score++;
  if (company.messaging?.valueProp) score++;
  if (company.pricing?.model) score++;
  if (score >= 4) return "good";
  if (score >= 2) return "partial";
  return "limited";
}

function DataWarning({ company }: { company: CompanyProfile }) {
  const quality = clientDataQuality(company);
  if (quality === "good") return null;

  const msg = quality === "limited"
    ? `${company.domain}'s website is bot-protected — most data could not be scraped. AI analysis for this competitor may be incomplete.`
    : `${company.domain}'s data is partially available. Some details may be missing.`;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 8,
        backgroundColor: "var(--caution-bg)",
        border: "1px solid var(--caution)",
        borderRadius: "var(--radius-sm, 6px)",
        padding: "10px 14px",
        marginBottom: 12,
      }}
    >
      <AlertTriangle size={14} strokeWidth={1.5} color="var(--caution)" style={{ flexShrink: 0, marginTop: 1 }} />
      <span
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: 12,
          color: "var(--caution)",
          lineHeight: 1.5,
        }}
      >
        {msg}
      </span>
    </div>
  );
}

// ─── OVERVIEW TAB ─────────────────────────────────────────────────────────────

function OverviewTab({ companies }: { companies: CompanyProfile[] }) {
  return (
    <div>
      <ContextLine>
        A high-level snapshot of all analyzed companies — their positioning,
        pricing model, key features, and overall market sentiment.
      </ContextLine>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: 16,
        }}
      >
        {companies.map((company, i) => (
          <div
            key={company.domain}
            data-testid={`card-company-${company.domain}`}
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border-subtle)",
              borderLeft: company.isOwn
                ? "2px solid var(--accent)"
                : "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-md, 10px)",
              padding: 24,
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <DataWarning company={company} />
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              {company.favicon ? (
                <img
                  src={company.favicon}
                  alt={company.name}
                  width={20}
                  height={20}
                  style={{ borderRadius: 4, flexShrink: 0 }}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                    flexShrink: 0,
                    opacity: 0.6,
                  }}
                />
              )}
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontWeight: 500,
                    fontSize: 15,
                    color: "var(--text-primary)",
                    lineHeight: 1.2,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {company.name || company.domain}
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 12,
                    color: "var(--text-tertiary)",
                  }}
                >
                  {company.domain}
                </div>
              </div>
            </div>

            {/* Tagline */}
            {company.tagline && (
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  color: "var(--text-secondary)",
                  lineHeight: 1.5,
                  marginBottom: 16,
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {company.tagline}
              </p>
            )}

            {/* Stat pills */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {company.features.length > 0 && (
                <Badge>{company.features.length} features</Badge>
              )}
              <PricingModelBadge model={company.pricing?.model} />
              <SentimentBadge sentiment={company.sentiment} />
              {company.designStyle && <Badge>{company.designStyle}</Badge>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── PRICING TAB ──────────────────────────────────────────────────────────────

function PricingTab({ companies }: { companies: CompanyProfile[] }) {
  return (
    <div>
      <ContextLine>
        Pricing models and tier comparisons across all analyzed companies.
      </ContextLine>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {companies.map((company) => (
          <div
            key={company.domain}
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-md, 10px)",
              padding: 24,
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <span
                style={{
                  fontFamily: "var(--font-sans)",
                  fontWeight: 500,
                  fontSize: 15,
                  color: "var(--text-primary)",
                }}
              >
                {company.name || company.domain}
              </span>
              <PricingModelBadge model={company.pricing?.model} />
              {company.pricing?.hasFreeTrial && (
                <Badge variant="positive">Free Trial</Badge>
              )}
            </div>

            {/* Pricing tiers */}
            {company.pricing?.tiers && company.pricing.tiers.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                  gap: 12,
                }}
              >
                {company.pricing.tiers.map((tier, i) => (
                  <div
                    key={i}
                    style={{
                      backgroundColor: "var(--bg-secondary)",
                      borderRadius: "var(--radius-sm, 6px)",
                      padding: "12px 16px",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontWeight: 500,
                        fontSize: 13,
                        color: "var(--text-primary)",
                        marginBottom: 4,
                      }}
                    >
                      {tier.name}
                    </div>
                    {tier.price && (
                      <div
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontWeight: 500,
                          fontSize: 18,
                          color: "var(--text-primary)",
                        }}
                      >
                        {tier.price}
                        {tier.period && (
                          <span
                            style={{
                              fontFamily: "var(--font-sans)",
                              fontSize: 12,
                              color: "var(--text-tertiary)",
                              fontWeight: 400,
                            }}
                          >
                            /{tier.period}
                          </span>
                        )}
                      </div>
                    )}
                    {tier.features.length > 0 && (
                      <ul style={{ marginTop: 8, paddingLeft: 0, listStyle: "none" }}>
                        {tier.features.slice(0, 4).map((f, j) => (
                          <li
                            key={j}
                            style={{
                              fontFamily: "var(--font-sans)",
                              fontSize: 11,
                              color: "var(--text-secondary)",
                              marginBottom: 2,
                            }}
                          >
                            {f}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  color: "var(--text-tertiary)",
                }}
              >
                No pricing tiers found. May require custom quote.
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── FEATURES TAB ─────────────────────────────────────────────────────────────

function FeaturesTab({ companies }: { companies: CompanyProfile[] }) {
  // Collect all unique features
  const allFeatures = Array.from(
    new Set(companies.flatMap((c) => c.features))
  ).slice(0, 30);

  if (allFeatures.length === 0) {
    return (
      <div>
        <ContextLine>Feature comparison across all analyzed companies.</ContextLine>
        <p style={{ color: "var(--text-tertiary)", fontFamily: "var(--font-sans)", fontSize: 14 }}>
          No features could be extracted from these websites.
        </p>
      </div>
    );
  }

  return (
    <div>
      <ContextLine>
        Feature comparison across all analyzed companies. Features marked ✓ are
        explicitly mentioned on the website.
      </ContextLine>
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontFamily: "var(--font-sans)",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  textAlign: "left",
                  padding: "12px 16px",
                  fontWeight: 500,
                  fontSize: 12,
                  color: "var(--text-tertiary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  borderBottom: "1px solid var(--border-default)",
                  position: "sticky",
                  left: 0,
                  backgroundColor: "var(--bg-elevated)",
                  minWidth: 200,
                }}
              >
                Feature
              </th>
              {companies.map((c) => (
                <th
                  key={c.domain}
                  style={{
                    textAlign: "center",
                    padding: "12px 16px",
                    fontWeight: 500,
                    fontSize: 12,
                    color: "var(--text-tertiary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    borderBottom: "1px solid var(--border-default)",
                    whiteSpace: "nowrap",
                    minWidth: 120,
                  }}
                >
                  {c.name || c.domain}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {allFeatures.map((feature, i) => (
              <tr
                key={i}
                style={{ borderBottom: "1px solid var(--border-subtle)" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = "var(--bg-secondary)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.backgroundColor = "transparent")
                }
              >
                <td
                  style={{
                    padding: "12px 16px",
                    fontWeight: 500,
                    fontSize: 13,
                    color: "var(--text-primary)",
                    position: "sticky",
                    left: 0,
                    backgroundColor: "var(--bg-elevated)",
                    borderRight: "1px solid var(--border-subtle)",
                    maxWidth: 280,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {feature}
                </td>
                {companies.map((c) => {
                  const has = c.features.some(
                    (f) =>
                      f.toLowerCase().includes(feature.toLowerCase()) ||
                      feature.toLowerCase().includes(f.toLowerCase())
                  );
                  return (
                    <td
                      key={c.domain}
                      style={{
                        textAlign: "center",
                        padding: "12px 16px",
                        fontSize: 14,
                      }}
                    >
                      {has ? (
                        <span style={{ color: "var(--positive)", fontWeight: 600 }}>✓</span>
                      ) : (
                        <span style={{ color: "var(--text-tertiary)" }}>✗</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── MESSAGING TAB ────────────────────────────────────────────────────────────

function MessagingTab({ companies }: { companies: CompanyProfile[] }) {
  return (
    <div>
      <ContextLine>
        How each company positions itself — their headline, messaging, audience,
        and brand tone.
      </ContextLine>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {companies.map((company) => (
          <div
            key={company.domain}
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-md, 10px)",
              padding: 24,
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div style={{ marginBottom: 16 }}>
              <span
                style={{
                  fontFamily: "var(--font-sans)",
                  fontWeight: 500,
                  fontSize: 15,
                  color: "var(--text-primary)",
                }}
              >
                {company.name || company.domain}
              </span>
              {company.designStyle && (
                <span style={{ marginLeft: 8 }}>
                  <Badge>{company.designStyle}</Badge>
                </span>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: 16,
              }}
            >
              {company.messaging?.headline && (
                <div>
                  <label
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontWeight: 500,
                      fontSize: 11,
                      color: "var(--text-tertiary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      display: "block",
                      marginBottom: 4,
                    }}
                  >
                    Headline
                  </label>
                  <p
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 14,
                      color: "var(--text-primary)",
                      lineHeight: 1.5,
                    }}
                  >
                    "{company.messaging.headline}"
                  </p>
                </div>
              )}

              {company.messaging?.subheadline && (
                <div>
                  <label
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontWeight: 500,
                      fontSize: 11,
                      color: "var(--text-tertiary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      display: "block",
                      marginBottom: 4,
                    }}
                  >
                    Subheadline
                  </label>
                  <p
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 13,
                      color: "var(--text-secondary)",
                      lineHeight: 1.5,
                    }}
                  >
                    {company.messaging.subheadline}
                  </p>
                </div>
              )}

              {company.messaging?.cta && (
                <div>
                  <label
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontWeight: 500,
                      fontSize: 11,
                      color: "var(--text-tertiary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      display: "block",
                      marginBottom: 4,
                    }}
                  >
                    Primary CTA
                  </label>
                  <span>
                    <Badge variant="accent">{company.messaging.cta}</Badge>
                  </span>
                </div>
              )}

              {company.messaging?.targetAudience && (
                <div>
                  <label
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontWeight: 500,
                      fontSize: 11,
                      color: "var(--text-tertiary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      display: "block",
                      marginBottom: 4,
                    }}
                  >
                    Target Audience
                  </label>
                  <p
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 13,
                      color: "var(--text-secondary)",
                    }}
                  >
                    {company.messaging.targetAudience}
                  </p>
                </div>
              )}

              {company.messaging?.valueProp && (
                <div>
                  <label
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontWeight: 500,
                      fontSize: 11,
                      color: "var(--text-tertiary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      display: "block",
                      marginBottom: 4,
                    }}
                  >
                    Value Proposition
                  </label>
                  <p
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 13,
                      color: "var(--text-secondary)",
                      lineHeight: 1.5,
                    }}
                  >
                    {company.messaging.valueProp}
                  </p>
                </div>
              )}
            </div>

            {company.messaging?.toneKeywords && company.messaging.toneKeywords.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <label
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontWeight: 500,
                    fontSize: 11,
                    color: "var(--text-tertiary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    display: "block",
                    marginBottom: 8,
                  }}
                >
                  Tone
                </label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {company.messaging.toneKeywords.map((kw, i) => (
                    <Badge key={i}>{kw}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── TECH TAB ─────────────────────────────────────────────────────────────────

function TechTab({ companies }: { companies: CompanyProfile[] }) {
  const categories = [
    { key: "frontend", label: "Frontend" },
    { key: "backend", label: "Backend" },
    { key: "analytics", label: "Analytics" },
    { key: "hosting", label: "Hosting / CDN" },
    { key: "cms", label: "CMS" },
    { key: "other", label: "Other" },
  ] as const;

  return (
    <div>
      <ContextLine>
        Technology stack detected across all analyzed companies. Detected via
        HTML patterns, headers, and script signatures.
      </ContextLine>
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontFamily: "var(--font-sans)",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  textAlign: "left",
                  padding: "12px 16px",
                  fontWeight: 500,
                  fontSize: 12,
                  color: "var(--text-tertiary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  borderBottom: "1px solid var(--border-default)",
                  position: "sticky",
                  left: 0,
                  backgroundColor: "var(--bg-elevated)",
                  minWidth: 140,
                }}
              >
                Category
              </th>
              {companies.map((c) => (
                <th
                  key={c.domain}
                  style={{
                    textAlign: "left",
                    padding: "12px 16px",
                    fontWeight: 500,
                    fontSize: 12,
                    color: "var(--text-tertiary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    borderBottom: "1px solid var(--border-default)",
                    whiteSpace: "nowrap",
                    minWidth: 200,
                  }}
                >
                  {c.name || c.domain}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map(({ key, label }) => (
              <tr
                key={key}
                style={{ borderBottom: "1px solid var(--border-subtle)" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = "var(--bg-secondary)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.backgroundColor = "transparent")
                }
              >
                <td
                  style={{
                    padding: "12px 16px",
                    fontWeight: 500,
                    fontSize: 13,
                    color: "var(--text-secondary)",
                    position: "sticky",
                    left: 0,
                    backgroundColor: "var(--bg-elevated)",
                    borderRight: "1px solid var(--border-subtle)",
                  }}
                >
                  {label}
                </td>
                {companies.map((c) => {
                  const techs = (c.techStack as Record<string, string[]>)[key] || [];
                  return (
                    <td key={c.domain} style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {techs.length > 0 ? (
                          techs.map((t, i) => (
                            <Badge key={i}>{t}</Badge>
                          ))
                        ) : (
                          <span
                            style={{
                              fontFamily: "var(--font-sans)",
                              fontSize: 13,
                              color: "var(--text-tertiary)",
                            }}
                          >
                            —
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── SEO TAB ──────────────────────────────────────────────────────────────────

function SeoTab({ companies }: { companies: CompanyProfile[] }) {
  return (
    <div>
      <ContextLine>
        SEO and on-page metrics for each analyzed company.
      </ContextLine>
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontFamily: "var(--font-sans)",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  textAlign: "left",
                  padding: "12px 16px",
                  fontWeight: 500,
                  fontSize: 12,
                  color: "var(--text-tertiary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  borderBottom: "1px solid var(--border-default)",
                  position: "sticky",
                  left: 0,
                  backgroundColor: "var(--bg-elevated)",
                  minWidth: 160,
                }}
              >
                Metric
              </th>
              {companies.map((c) => (
                <th
                  key={c.domain}
                  style={{
                    textAlign: "left",
                    padding: "12px 16px",
                    fontWeight: 500,
                    fontSize: 12,
                    color: "var(--text-tertiary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    borderBottom: "1px solid var(--border-default)",
                    whiteSpace: "nowrap",
                    minWidth: 200,
                  }}
                >
                  {c.name || c.domain}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              { key: "title", label: "Page Title" },
              { key: "metaDescription", label: "Meta Description" },
              { key: "h1", label: "H1" },
              { key: "wordCount", label: "Word Count" },
              { key: "internalLinksCount", label: "Internal Links" },
              { key: "hasStructuredData", label: "Structured Data" },
              { key: "hasOpenGraph", label: "Open Graph" },
              { key: "hasTwitterCard", label: "Twitter Card" },
            ].map(({ key, label }) => (
              <tr
                key={key}
                style={{ borderBottom: "1px solid var(--border-subtle)" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = "var(--bg-secondary)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.backgroundColor = "transparent")
                }
              >
                <td
                  style={{
                    padding: "12px 16px",
                    fontWeight: 500,
                    fontSize: 13,
                    color: "var(--text-secondary)",
                    position: "sticky",
                    left: 0,
                    backgroundColor: "var(--bg-elevated)",
                    borderRight: "1px solid var(--border-subtle)",
                  }}
                >
                  {label}
                </td>
                {companies.map((c) => {
                  const val = (c.seo as Record<string, unknown>)[key];
                  let display: React.ReactNode;

                  if (typeof val === "boolean") {
                    display = val ? (
                      <span style={{ color: "var(--positive)", fontWeight: 600 }}>✓</span>
                    ) : (
                      <span style={{ color: "var(--text-tertiary)" }}>✗</span>
                    );
                  } else if (typeof val === "number") {
                    display = (
                      <span
                        style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}
                      >
                        {val.toLocaleString()}
                      </span>
                    );
                  } else if (typeof val === "string" && val) {
                    display = (
                      <span
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 12,
                          color: "var(--text-secondary)",
                          display: "block",
                          maxWidth: 280,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                        title={val}
                      >
                        {val}
                      </span>
                    );
                  } else {
                    display = (
                      <span style={{ color: "var(--text-tertiary)", fontSize: 13 }}>—</span>
                    );
                  }

                  return (
                    <td key={c.domain} style={{ padding: "12px 16px" }}>
                      {display}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── BATTLE CARDS TAB ─────────────────────────────────────────────────────────

function BattleCardsTab({
  battleCards,
  companies,
}: {
  battleCards: BattleCard[];
  companies: CompanyProfile[];
}) {
  const limitedCompetitors = companies.filter((c) => !c.isOwn && clientDataQuality(c) === "limited");

  if (!battleCards || battleCards.length === 0) {
    return (
      <div>
        <ContextLine>Battle cards are generated after the AI analysis completes.</ContextLine>
        {limitedCompetitors.map((c) => <DataWarning key={c.domain} company={c} />)}
        <p style={{ color: "var(--text-tertiary)", fontFamily: "var(--font-sans)", fontSize: 14 }}>
          No battle cards available yet.
        </p>
      </div>
    );
  }

  return (
    <div>
      <ContextLine>
        Sales battle cards for each competitor. Use these talking points in
        competitive deals.
      </ContextLine>
      {limitedCompetitors.map((c) => <DataWarning key={c.domain} company={c} />)}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(400px, 1fr))",
          gap: 24,
        }}
      >
        {battleCards.map((card) => {
          const company = companies.find(
            (c) => c.domain === card.competitorDomain || c.domain.includes(card.competitorDomain)
          );
          return (
            <div
              key={card.competitorDomain}
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "var(--radius-md, 10px)",
                padding: 24,
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <div style={{ marginBottom: 16 }}>
                <h3
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontWeight: 500,
                    fontSize: 15,
                    color: "var(--text-primary)",
                    marginBottom: 4,
                  }}
                >
                  vs {company?.name || card.competitorDomain}
                </h3>
                <AILabel />
              </div>

              {[
                { key: "winReasons", label: "Why you win", variant: "positive" as const },
                { key: "loseReasons", label: "Where they're stronger", variant: "caution" as const },
                { key: "keyDifferences", label: "Key differences", variant: "info" as const },
                { key: "talkingPoints", label: "Talking points", variant: "default" as const },
              ].map(({ key, label, variant }) => {
                const items = (card as Record<string, string[]>)[key] || [];
                if (items.length === 0) return null;
                return (
                  <div key={key} style={{ marginBottom: 16 }}>
                    <label
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontWeight: 500,
                        fontSize: 11,
                        color: "var(--text-tertiary)",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        display: "block",
                        marginBottom: 8,
                      }}
                    >
                      {label}
                    </label>
                    <ul style={{ paddingLeft: 0, listStyle: "none", margin: 0 }}>
                      {items.map((item, i) => (
                        <li
                          key={i}
                          style={{
                            display: "flex",
                            gap: 8,
                            fontFamily: "var(--font-sans)",
                            fontSize: 13,
                            color: "var(--text-secondary)",
                            lineHeight: 1.5,
                            marginBottom: 6,
                          }}
                        >
                          <span
                            style={{
                              flexShrink: 0,
                              marginTop: 2,
                              width: 6,
                              height: 6,
                              borderRadius: "50%",
                              backgroundColor:
                                variant === "positive"
                                  ? "var(--positive)"
                                  : variant === "caution"
                                  ? "var(--caution)"
                                  : variant === "info"
                                  ? "var(--info)"
                                  : "var(--text-tertiary)",
                              display: "inline-block",
                            }}
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── SWOT TAB ─────────────────────────────────────────────────────────────────

interface SwotData {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

function SwotTab({
  swot,
  competitiveBrief,
  companies,
}: {
  swot: SwotData | null;
  competitiveBrief: string | null;
  companies: CompanyProfile[];
}) {
  const limitedCompetitors = companies.filter((c) => !c.isOwn && clientDataQuality(c) === "limited");

  if (!swot) {
    return (
      <div>
        <ContextLine>SWOT analysis is generated after AI analysis completes.</ContextLine>
        {limitedCompetitors.map((c) => <DataWarning key={c.domain} company={c} />)}
        <p style={{ color: "var(--text-tertiary)", fontFamily: "var(--font-sans)", fontSize: 14 }}>
          No SWOT data available yet.
        </p>
      </div>
    );
  }

  const quadrants = [
    { key: "strengths", label: "Strengths", variant: "positive" as const, color: "var(--positive-bg)", borderColor: "var(--positive)" },
    { key: "weaknesses", label: "Weaknesses", variant: "negative" as const, color: "var(--negative-bg)", borderColor: "var(--negative)" },
    { key: "opportunities", label: "Opportunities", variant: "info" as const, color: "var(--info-bg)", borderColor: "var(--info)" },
    { key: "threats", label: "Threats", variant: "caution" as const, color: "var(--caution-bg)", borderColor: "var(--caution)" },
  ];

  return (
    <div>
      <ContextLine>
        SWOT analysis for your company relative to the competitive landscape.
      </ContextLine>
      {limitedCompetitors.map((c) => <DataWarning key={c.domain} company={c} />)}

      {competitiveBrief && (
        <AISection>
          <h3
            style={{
              fontFamily: "var(--font-sans)",
              fontWeight: 500,
              fontSize: 14,
              color: "var(--text-primary)",
              marginBottom: 12,
            }}
          >
            Competitive Brief
          </h3>
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 14,
              color: "var(--text-secondary)",
              lineHeight: 1.7,
              maxWidth: 680,
            }}
          >
            {competitiveBrief}
          </p>
        </AISection>
      )}

      <AISection>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 16,
          }}
        >
          {quadrants.map(({ key, label, color, borderColor }) => (
            <div
              key={key}
              style={{
                backgroundColor: color,
                borderRadius: "var(--radius-md, 10px)",
                padding: 20,
                border: `1px solid ${borderColor}22`,
              }}
            >
              <h4
                style={{
                  fontFamily: "var(--font-sans)",
                  fontWeight: 600,
                  fontSize: 14,
                  color: borderColor,
                  marginBottom: 12,
                  letterSpacing: "-0.01em",
                }}
              >
                {label}
              </h4>
              <ul style={{ paddingLeft: 0, listStyle: "none", margin: 0 }}>
                {((swot as Record<string, string[]>)[key] || []).map(
                  (item: string, i: number) => (
                    <li
                      key={i}
                      style={{
                        display: "flex",
                        gap: 8,
                        fontFamily: "var(--font-sans)",
                        fontSize: 13,
                        color: "var(--text-secondary)",
                        lineHeight: 1.5,
                        marginBottom: 8,
                      }}
                    >
                      <span
                        style={{
                          flexShrink: 0,
                          marginTop: 5,
                          width: 5,
                          height: 5,
                          borderRadius: "50%",
                          backgroundColor: borderColor,
                          display: "inline-block",
                        }}
                      />
                      {item}
                    </li>
                  )
                )}
              </ul>
            </div>
          ))}
        </div>
      </AISection>
    </div>
  );
}

// ─── MAIN DASHBOARD ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");

  const { data, isLoading, isError } = useGetAnalysis(id, {
    query: {
      queryKey: getGetAnalysisQueryKey(id),
    },
  });

  const companies = data?.results?.companies ?? [];
  const ownCompany = companies.find((c) => c.isOwn);
  const competitors = companies.filter((c) => !c.isOwn);

  if (isLoading) {
    return (
      <div style={{ backgroundColor: "var(--bg-primary)", minHeight: "100vh" }}>
        <style>{`@keyframes shimmer { 0% { opacity: 0.6; } 50% { opacity: 1; } 100% { opacity: 0.6; } }`}</style>
        <div
          style={{ height: 56, borderBottom: "1px solid var(--border-subtle)", backgroundColor: "var(--bg-primary)" }}
        />
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 32px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              gap: 16,
            }}
          >
            {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div
        style={{
          backgroundColor: "var(--bg-primary)",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <p style={{ fontFamily: "var(--font-sans)", color: "var(--text-secondary)", marginBottom: 16 }}>
            Could not load analysis.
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
            ← Back to home
          </button>
        </div>
      </div>
    );
  }

  const vsLabel =
    ownCompany && competitors.length > 0
      ? `${ownCompany.domain} vs ${competitors.length} competitor${competitors.length > 1 ? "s" : ""}`
      : data.yourUrl;

  const createdAt = new Date(data.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div style={{ backgroundColor: "var(--bg-primary)", minHeight: "100vh" }}>
      <style>{`
        @keyframes shimmer { 0% { opacity: 0.6; } 50% { opacity: 1; } 100% { opacity: 0.6; } }
      `}</style>

      {/* Sticky header */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          height: 56,
          backgroundColor: "rgba(250, 250, 249, 0.85)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid var(--border-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 32px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button
            onClick={() => setLocation("/")}
            data-testid="btn-back"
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
              padding: "4px 0",
              transition: "color 150ms",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text-primary)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
          </button>
          <span
            style={{
              fontFamily: "var(--font-sans)",
              fontWeight: 500,
              fontSize: 14,
              color: "var(--text-primary)",
            }}
          >
            {vsLabel}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              color: "var(--text-tertiary)",
              display: "none",
            }}
            className="sm:inline"
          >
            {createdAt}
          </span>
          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              color: "var(--text-primary)",
              background: "transparent",
              border: "1px solid var(--border-default)",
              borderRadius: "var(--radius-sm, 6px)",
              padding: "6px 12px",
              cursor: "pointer",
              transition: "background 150ms",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.backgroundColor = "var(--bg-tertiary)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.backgroundColor = "transparent")
            }
          >
            <Download size={14} strokeWidth={1.5} />
            <span style={{ display: "none" }} className="sm:inline">Export</span>
          </button>
        </div>
      </header>

      {/* Sticky tab bar */}
      <nav
        style={{
          position: "sticky",
          top: 56,
          zIndex: 99,
          backgroundColor: "rgba(250, 250, 249, 0.85)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid var(--border-subtle)",
          overflowX: "auto",
          scrollbarWidth: "none",
        }}
      >
        <div
          style={{
            display: "flex",
            padding: "0 32px",
            gap: 4,
            maxWidth: 1200,
          }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              data-testid={`tab-${tab.id}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontFamily: "var(--font-sans)",
                fontWeight: 500,
                fontSize: 13,
                color: activeTab === tab.id ? "var(--text-primary)" : "var(--text-tertiary)",
                background: "none",
                border: "none",
                borderBottom: activeTab === tab.id
                  ? "2px solid var(--accent)"
                  : "2px solid transparent",
                padding: "10px 16px",
                cursor: "pointer",
                transition: "color 150ms, border-color 150ms",
                whiteSpace: "nowrap",
                marginBottom: -1,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Content */}
      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 32px 64px" }}>
        {companies.length === 0 ? (
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 14,
              color: "var(--text-tertiary)",
            }}
          >
            Analysis results are being processed. Check back soon.
          </p>
        ) : (
          <>
            {activeTab === "overview" && <OverviewTab companies={companies} />}
            {activeTab === "pricing" && <PricingTab companies={companies} />}
            {activeTab === "features" && <FeaturesTab companies={companies} />}
            {activeTab === "messaging" && <MessagingTab companies={companies} />}
            {activeTab === "tech" && <TechTab companies={companies} />}
            {activeTab === "seo" && <SeoTab companies={companies} />}
            {activeTab === "battlecards" && (
              <BattleCardsTab
                battleCards={(data.results?.battleCards as BattleCard[]) ?? []}
                companies={companies}
              />
            )}
            {activeTab === "swot" && (
              <SwotTab
                swot={data.results?.swot as SwotData | null}
                competitiveBrief={data.results?.competitiveBrief ?? null}
                companies={companies}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

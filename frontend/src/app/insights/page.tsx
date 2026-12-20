import { Lightbulb, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";

import { WorkspaceShell } from "@/components/workspace-shell";

const DOMAIN_BARS = [
  { label: "Natural Language Processing", pct: 46, color: "bg-secondary" },
  { label: "Information Retrieval", pct: 28, color: "bg-vibrant-cyan" },
  { label: "Biomedical Informatics", pct: 16, color: "bg-soft-violet" },
  { label: "Knowledge Graphs", pct: 10, color: "bg-vibrant-amber" },
];

const KEYWORDS = [
  { label: "Citation Grounding", count: 34 },
  { label: "Dense Passage Retrieval", count: 29 },
  { label: "Hallucination Mitigation", count: 24 },
  { label: "Multi-Hop QA", count: 19 },
  { label: "Self-Reflection", count: 15 },
  { label: "Graph Indexing", count: 12 },
];

export default function InsightsPage() {
  return (
    <WorkspaceShell>
      <div className="flex flex-col gap-gutter-lg">
        {/* Header */}
        <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-center">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Research Insights
            </h1>
            <p className="mt-1 text-body-md text-on-surface-variant">
              Corpus intelligence across your 48 saved papers, separating
              verified metrics from AI-suggested gaps.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-1 font-label text-label-sm text-on-success-container">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Verified Corpus Data</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary-container px-2.5 py-1 font-label text-label-sm text-on-tertiary-container">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI-Generated Suggestions</span>
            </span>
          </div>
        </div>

        {/* Top Row: Topic Trends Chart & Domain Distribution */}
        <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
          <section className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm lg:col-span-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-title text-title-md text-on-surface">
                  Research Topic Trends (2020 – 2026)
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Publication velocity across your tracked RAG &amp; Grounding
                  subfields
                </p>
              </div>
              <span className="rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                Verified
              </span>
            </div>

            <div className="w-full pt-2">
              <svg
                viewBox="0 0 640 200"
                className="h-48 w-full overflow-visible"
                role="img"
                aria-label="Research topic trends from 2020 to 2026"
              >
                <line
                  x1="40"
                  y1="20"
                  x2="620"
                  y2="20"
                  stroke="#E2E8F0"
                  strokeDasharray="4 4"
                />
                <line
                  x1="40"
                  y1="70"
                  x2="620"
                  y2="70"
                  stroke="#E2E8F0"
                  strokeDasharray="4 4"
                />
                <line
                  x1="40"
                  y1="120"
                  x2="620"
                  y2="120"
                  stroke="#E2E8F0"
                  strokeDasharray="4 4"
                />
                <line x1="40" y1="170" x2="620" y2="170" stroke="#CBD5E1" />

                <polyline
                  fill="none"
                  stroke="#0891B2"
                  strokeWidth="3"
                  points="40,160 136,148 232,124 328,88 424,54 520,34 620,22"
                />
                <polyline
                  fill="none"
                  stroke="#8B5CF6"
                  strokeWidth="3"
                  points="40,165 136,162 232,150 328,132 424,96 520,66 620,44"
                />
                <polyline
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  points="40,130 136,105 232,90 328,86 424,95 520,108 620,118"
                />

                <g className="fill-on-surface-variant font-mono text-[11px]">
                  <text x="40" y="190" textAnchor="middle">
                    2020
                  </text>
                  <text x="136" y="190" textAnchor="middle">
                    2021
                  </text>
                  <text x="232" y="190" textAnchor="middle">
                    2022
                  </text>
                  <text x="328" y="190" textAnchor="middle">
                    2023
                  </text>
                  <text x="424" y="190" textAnchor="middle">
                    2024
                  </text>
                  <text x="520" y="190" textAnchor="middle">
                    2025
                  </text>
                  <text x="620" y="190" textAnchor="middle">
                    2026
                  </text>
                </g>
              </svg>
              <div className="flex flex-wrap items-center gap-gutter-lg pt-3 text-label-md text-on-surface-variant">
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block h-1 w-3 bg-vibrant-cyan" />
                  Adaptive RAG
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block h-1 w-3 bg-soft-violet" />
                  Graph RAG
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block h-1 w-3 bg-vibrant-emerald" />
                  Static Dense Retrieval
                </span>
              </div>
            </div>
          </section>

          {/* Research Domain Distribution */}
          <section className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-on-surface">
                Domain Distribution
              </h2>
              <span className="rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                Verified
              </span>
            </div>

            <div className="flex flex-col gap-gutter-md pt-2">
              {DOMAIN_BARS.map((bar) => (
                <div key={bar.label} className="flex flex-col gap-1">
                  <div className="flex justify-between text-body-sm">
                    <span className="font-medium text-on-surface">
                      {bar.label}
                    </span>
                    <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                      {bar.pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-low">
                    <div
                      className={`h-full rounded-full ${bar.color}`}
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Middle Row: Keywords & Methodologies */}
        <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
          <section className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-on-surface">
                Frequently Appearing Keywords
              </h2>
              <span className="rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                Verified
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {KEYWORDS.map((kw) => (
                <span
                  key={kw.label}
                  className="rounded-full border border-outline-variant bg-surface px-3 py-1.5 text-label-md text-on-surface"
                >
                  {kw.label}{" "}
                  <strong className="ml-1 font-mono text-secondary">
                    {kw.count}
                  </strong>
                </span>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-on-surface">
                Common Methodologies
              </h2>
              <span className="rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                Verified
              </span>
            </div>
            <ul className="flex flex-col gap-2.5 text-body-sm text-on-surface-variant">
              <li className="flex items-center justify-between border-b border-outline-variant pb-2">
                <span className="font-medium text-on-surface">
                  Bi-Encoder Dense Retrieval + Cross-Encoder Reranking
                </span>
                <span className="font-mono text-mono-sm tabular-nums">
                  22 papers
                </span>
              </li>
              <li className="flex items-center justify-between border-b border-outline-variant pb-2">
                <span className="font-medium text-on-surface">
                  Natural Language Inference (NLI) Entailment Scoring
                </span>
                <span className="font-mono text-mono-sm tabular-nums">
                  14 papers
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="font-medium text-on-surface">
                  Entity-Centric Community Graph Summarization
                </span>
                <span className="font-mono text-mono-sm tabular-nums">
                  9 papers
                </span>
              </li>
            </ul>
          </section>
        </div>

        {/* Bottom Row: Emerging Research Areas & Potential Research Gaps */}
        <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
          <section className="flex flex-col gap-gutter-sm rounded-md border border-soft-violet/40 bg-surface-container-lowest p-gutter-lg shadow-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-title text-title-md text-on-surface">
                <TrendingUp
                  className="h-[18px] w-[18px] text-tertiary"
                  aria-hidden="true"
                />
                <span>Emerging Research Areas</span>
              </span>
              <span className="rounded-full bg-tertiary-container px-2 py-0.5 font-label text-label-sm text-on-tertiary-container">
                AI Suggestion
              </span>
            </div>
            <ul className="flex flex-col gap-2 pt-1 text-body-sm text-on-surface-variant">
              <li>
                <strong className="text-on-surface">
                  Multimodal Figure &amp; Table RAG:
                </strong>{" "}
                Retrieving directly from scientific plots and LaTeX tables
                rather than OCR text alone.
              </li>
              <li>
                <strong className="text-on-surface">
                  Verifier-Free Speculative Retrieval:
                </strong>{" "}
                Reducing citation-checking latency using lightweight token-level
                probes.
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-gutter-sm rounded-md border border-soft-violet/40 bg-surface-container-lowest p-gutter-lg shadow-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-title text-title-md text-on-surface">
                <Lightbulb
                  className="h-[18px] w-[18px] text-tertiary"
                  aria-hidden="true"
                />
                <span>Potential Research Gaps</span>
              </span>
              <span className="rounded-full bg-tertiary-container px-2 py-0.5 font-label text-label-sm text-on-tertiary-container">
                AI Suggestion
              </span>
            </div>
            <ul className="flex flex-col gap-2 pt-1 text-body-sm text-on-surface-variant">
              <li>
                <strong className="text-on-surface">
                  Cross-Lingual Citation Verification:
                </strong>{" "}
                Only 2 of 48 papers evaluate entailment when source papers and
                queries differ in language.
              </li>
              <li>
                <strong className="text-on-surface">
                  Temporal Contradiction Resolution:
                </strong>{" "}
                Few benchmarks test how RAG systems reconcile newer retractions
                with older highly-cited papers.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}

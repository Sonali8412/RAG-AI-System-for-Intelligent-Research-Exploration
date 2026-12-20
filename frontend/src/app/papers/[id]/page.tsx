"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GitCompareArrows,
  Send,
  Sparkles,
} from "lucide-react";

import { WorkspaceShell } from "@/components/workspace-shell";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import {
  listSavedPapers,
  savePaper,
  summarizeDocument,
  unsavePaper,
} from "@/services/chat";
import type { SummarizeResponse } from "@/services/chat";
import { listMyDocuments } from "@/services/documents";
import { fetchPaperById } from "@/services/papers";
import type { PaperApiRecord, ResearchPaper } from "@/types/research";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapApiToViewPaper(record: PaperApiRecord): ResearchPaper & {
  pdfUrl?: string | null;
  externalUrl?: string | null;
} {
  return {
    id: record.paper_id,
    title: record.title,
    authors:
      record.authors.length > 0 ? record.authors.join(", ") : "Unknown Authors",
    year: record.publication_year ?? 0,
    venue: record.venue ?? record.source,
    domain: record.domain ?? "Academic Research",
    publicationType: "Journal Article",
    source: (record.source as ResearchPaper["source"]) || "OpenAlex",
    doi: record.doi ?? "Unavailable",
    citationsCount: record.citation_count ?? 0,
    openAccess: record.access_status === "open_access",
    abstract:
      record.abstract ?? "Abstract unavailable from the source repository.",
    tags: [record.source, record.domain].filter(Boolean) as string[],
    pdfUrl: record.pdf_url,
    externalUrl: record.external_url,
  };
}

export default function PaperDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { token } = useAuth();

  const isUuid = UUID_REGEX.test(id);

  const [apiPaper, setApiPaper] = useState<
    (ResearchPaper & { pdfUrl?: string | null; externalUrl?: string | null }) | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [summaryResult, setSummaryResult] = useState<SummarizeResponse | null>(
    null
  );
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryActionError, setSummaryActionError] = useState<string | null>(
    null
  );
  const [saved, setSaved] = useState(false);
  const [isTogglingSave, setIsTogglingSave] = useState(false);
  const [copiedDoi, setCopiedDoi] = useState(false);
  const [highlightSummary, setHighlightSummary] = useState(false);
  const [viewMode, setViewMode] = useState<"reader" | "pdf">("reader");
  const [question, setQuestion] = useState("");

  useEffect(() => {
    if (!isUuid || !token) {
      setLoading(false);
      setLoadError(
        !isUuid ? "Invalid paper identifier." : "Please sign in to view details."
      );
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    Promise.all([
      fetchPaperById(id, token, controller.signal),
      listSavedPapers(token),
      listMyDocuments(token),
    ])
      .then(([record, savedPapers, documents]) => {
        if (controller.signal.aborted) return;
        setApiPaper(mapApiToViewPaper(record));
        setSaved(savedPapers.some((paper) => paper.paper_id === id));
        setDocumentId(
          documents.find((document) => document.paper_id === id)?.document_id ??
            null
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setApiPaper(null);
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load publication details."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id, isUuid, token]);

  const paper = apiPaper;
  const pdfUrl = apiPaper?.pdfUrl ?? null;

  const handleCopyDoi = async () => {
    if (!paper) return;
    try {
      await navigator.clipboard.writeText(paper.doi);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
    setCopiedDoi(true);
    setTimeout(() => setCopiedDoi(false), 2000);
  };

  const handleToggleSave = async () => {
    if (!token || !isUuid) return;
    const wasSaved = saved;
    setIsTogglingSave(true);
    setSaved(!wasSaved);
    try {
      if (wasSaved) {
        await unsavePaper(id, token);
      } else {
        await savePaper(id, token);
      }
    } catch {
      setSaved(wasSaved);
      setLoadError("Unable to update saved papers. Please try again.");
    } finally {
      setIsTogglingSave(false);
    }
  };

  const handleSummarizeClick = async () => {
    setHighlightSummary(true);
    setSummaryActionError(null);
    document
      .getElementById("ai-summary-card")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });

    if (!documentId || !token) {
      setSummaryActionError(
        "Upload this paper's PDF to generate a full-text summary."
      );
      setTimeout(() => setHighlightSummary(false), 2400);
      return;
    }

    setIsSummarizing(true);
    try {
      const result = await summarizeDocument(documentId, token);
      setSummaryResult(result);
    } catch (error) {
      setSummaryActionError(
        error instanceof Error ? error.message : "Unable to summarize this paper."
      );
    } finally {
      setIsSummarizing(false);
      setTimeout(() => setHighlightSummary(false), 2400);
    }
  };

  const summary = paper
    ? summaryResult
      ? {
          pages: "Full Text",
          overview: summaryResult.summary,
          keyFindings: Object.entries(summaryResult.sections).map(
            ([heading, text]) => ({ page: heading, text })
          ),
          contributions: Object.entries(summaryResult.sections)
            .filter(([heading]) => /contribution|finding|result/i.test(heading))
            .map(([, text]) => text),
          limitations: Object.entries(summaryResult.sections)
            .filter(([heading]) => /limit|challenge|future/i.test(heading))
            .map(([, text]) => text),
        }
      : {
          pages: "Abstract",
          overview:
            "This is a quick overview from the paper abstract. Use Summarize for full-paper sections.",
          keyFindings: paper.abstract
            ? paper.abstract
                .split(/(?<=[.!?])\s+/)
                .map((text) => text.trim())
                .filter((text) => text.length > 30)
                .slice(0, 4)
                .map((text, index) => ({
                  page: `Point ${index + 1}`,
                  text,
                }))
            : [
                {
                  page: "Point 1",
                  text: "No abstract is available for this paper yet.",
                },
              ],
          contributions: [
            `Source: ${paper.source}${paper.venue ? ` • ${paper.venue}` : ""}${
              paper.year ? ` • ${paper.year}` : ""
            }`,
            documentId
              ? "PDF is indexed and ready for full-text summary."
              : "Upload the PDF to get a full-paper summary.",
          ],
          limitations: ["Full-paper limitations will appear after summarization."],
        }
    : {
        pages: "Unavailable",
        overview: "",
        keyFindings: [],
        contributions: [],
        limitations: [],
      };

  const sections = summaryResult
    ? Object.entries(summaryResult.sections).map(([heading, content], index) => ({
        heading: `${index + 1}. ${heading}`,
        pages: "Indexed Full Text",
        content,
      }))
    : paper
    ? [
        {
          heading: "1. Metadata & Provenance",
          pages: "Source Record",
          content: `Indexed via ${paper.source}. ${
            pdfUrl
              ? "An open-access PDF link is available for full-text ingestion."
              : "Only metadata and abstract are available from the upstream source."
          }`,
        },
      ]
    : [];

  return (
    <WorkspaceShell>
      {loading ? (
        <div className="p-gutter-lg text-body-md text-on-surface-variant">
          Loading publication details...
        </div>
      ) : !paper ? (
        <div className="flex flex-col gap-3 p-gutter-lg">
          <p className="text-body-md text-on-surface">
            {loadError ?? "Paper details are unavailable."}
          </p>
          <Link
            href="/discover"
            className="w-fit rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary"
          >
            Back to Discover
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-lg">
          {/* Breadcrumb & Action Bar */}
          <div className="flex flex-col justify-between gap-gutter-md lg:flex-row lg:items-center">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-body-sm text-on-surface-variant"
            >
              <Link href="/discover" className="hover:text-on-surface">
                Discover Research
              </Link>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              <span className="font-medium text-on-surface">Paper Details</span>
            </nav>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => void handleToggleSave()}
                disabled={isTogglingSave || !token}
                className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-lowest px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low disabled:opacity-50"
              >
                {saved ? (
                  <BookmarkCheck
                    className="h-4 w-4 text-secondary"
                    aria-hidden="true"
                  />
                ) : (
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{saved ? "Saved" : "Save Paper"}</span>
              </button>

              {pdfUrl ? (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-lowest px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>Open PDF</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setViewMode("pdf")}
                  className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-lowest px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>PDF Viewer</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleCopyDoi()}
                className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-lowest px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
              >
                {copiedDoi ? (
                  <Check className="h-4 w-4 text-success" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{copiedDoi ? "Copied DOI" : "Copy DOI"}</span>
              </button>

              <Link
                href="/compare"
                className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-lowest px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
              >
                <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                <span>Compare Paper</span>
              </Link>

              <button
                type="button"
                onClick={() => void handleSummarizeClick()}
                disabled={isSummarizing}
                className="inline-flex items-center gap-1.5 rounded bg-tertiary px-3.5 py-2 font-label text-label-md text-on-tertiary shadow-sm transition-colors duration-state-change hover:bg-soft-violet disabled:opacity-50"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>{isSummarizing ? "Summarizing..." : "Summarize Paper"}</span>
              </button>

              <Link
                href={
                  documentId
                    ? `/assistant?document_id=${encodeURIComponent(documentId)}`
                    : "/assistant"
                }
                className="inline-flex items-center gap-1.5 rounded bg-primary px-3.5 py-2 font-label text-label-md text-on-primary hover:bg-secondary"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Chat with Paper</span>
              </Link>
            </div>
          </div>

          {loadError && (
            <div
              role="alert"
              className="rounded bg-error-container p-3 text-body-sm text-on-error-container"
            >
              {loadError}
            </div>
          )}

          {/* Two-Column Reading & Analysis Workspace */}
          <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
            {/* Left / Main Reading Section */}
            <article className="flex flex-col gap-gutter-lg rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-xl shadow-sm lg:col-span-8">
              <header className="flex flex-col gap-gutter-sm border-b border-outline-variant pb-gutter-lg">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container">
                      {paper.source} · {paper.venue}
                    </span>
                    {paper.openAccess && (
                      <span className="rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container">
                        Open Access PDF
                      </span>
                    )}
                    <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                      Cited by {paper.citationsCount.toLocaleString()}
                    </span>
                  </div>

                  <div className="inline-flex rounded border border-outline-variant bg-surface p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("reader")}
                      className={cn(
                        "rounded px-2.5 py-1 font-label text-label-sm",
                        viewMode === "reader"
                          ? "bg-surface-container-lowest text-on-surface shadow-sm"
                          : "text-on-surface-variant"
                      )}
                    >
                      Structured Reader
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("pdf")}
                      className={cn(
                        "rounded px-2.5 py-1 font-label text-label-sm",
                        viewMode === "pdf"
                          ? "bg-surface-container-lowest text-on-surface shadow-sm"
                          : "text-on-surface-variant"
                      )}
                    >
                      PDF Viewer
                    </button>
                  </div>
                </div>

                <h1 className="text-balance font-headline text-headline-lg text-on-surface">
                  {paper.title}
                </h1>

                <p className="text-body-md text-on-surface">{paper.authors}</p>

                <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-1 text-body-sm text-on-surface-variant">
                  {paper.affiliations && <span>{paper.affiliations}</span>}
                  <span className="font-mono text-mono-sm">
                    DOI: {paper.doi}
                  </span>
                  {paper.year > 0 && (
                    <span>
                      Published: {paper.year} ({paper.venue})
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {paper.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-outline-variant bg-surface px-2.5 py-1 text-label-md text-on-surface"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </header>

              {viewMode === "pdf" ? (
                <div className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface p-gutter-lg">
                  <div className="flex items-center justify-between border-b border-outline-variant pb-2">
                    <span className="font-mono text-mono-sm text-on-surface">
                      {pdfUrl ? pdfUrl : `${paper.id}.pdf`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewMode("reader")}
                      className="font-label text-label-sm text-secondary hover:underline"
                    >
                      Return to Structured Reader
                    </button>
                  </div>
                  <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded border border-dashed border-outline bg-surface-container-lowest p-8 text-center">
                    <FileText
                      className="h-10 w-10 text-secondary"
                      aria-hidden="true"
                    />
                    <p className="font-title text-title-md text-on-surface">
                      Embedded PDF Document Canvas
                    </p>
                    {pdfUrl ? (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary"
                      >
                        <ExternalLink className="h-4 w-4" />
                        <span>Open Source PDF in New Tab</span>
                      </a>
                    ) : (
                      <p className="max-w-md text-body-sm text-on-surface-variant">
                        Full PDF rendering and page-anchored citation jumping
                        will connect to uploaded PDFs and PyMuPDF chunks in
                        Phase 5.
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <section className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Abstract
                      </h2>
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        Page 1
                      </span>
                    </div>
                    <p className="max-w-prose text-body-md leading-relaxed text-on-surface">
                      {paper.abstract}
                    </p>
                  </section>

                  {sections.map((section) => (
                    <section
                      key={section.heading}
                      className="flex flex-col gap-2 border-t border-outline-variant pt-gutter-md"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          {section.heading}
                        </h2>
                        <span className="font-mono text-mono-sm text-on-surface-variant">
                          {section.pages}
                        </span>
                      </div>
                      <p className="max-w-prose text-body-md leading-relaxed text-on-surface">
                        {section.content}
                      </p>
                    </section>
                  ))}
                </>
              )}
            </article>

            {/* Right AI Analysis Sidebar */}
            <aside className="flex flex-col gap-gutter-md lg:col-span-4">
              <section
                id="ai-summary-card"
                className={cn(
                  "flex flex-col gap-gutter-sm rounded-md border border-soft-violet/40 bg-surface-container-lowest p-gutter-lg shadow-sm transition-shadow duration-state-change",
                  highlightSummary && "ring-2 ring-soft-violet"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-title text-title-md text-on-surface">
                    <Sparkles
                      className="h-[18px] w-[18px] text-tertiary"
                      aria-hidden="true"
                    />
                    <span>AI Summary</span>
                  </span>
                  <span className="rounded-full bg-tertiary-container px-2 py-0.5 font-mono text-mono-sm text-on-tertiary-container">
                    {summary.pages}
                  </span>
                </div>
                <p className="text-body-sm leading-relaxed text-on-surface-variant">
                  {summary.overview}
                </p>
                {summaryActionError && (
                  <p
                    role="alert"
                    className="rounded bg-error-container p-2 text-body-sm text-on-error-container"
                  >
                    {summaryActionError}
                  </p>
                )}
              </section>

              <section className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
                <h2 className="font-title text-title-md text-on-surface">
                  Key Points
                </h2>
                <ul className="flex flex-col gap-3 text-body-sm text-on-surface-variant">
                  {summary.keyFindings.map((finding) => (
                    <li
                      key={`${finding.page}-${finding.text.slice(0, 24)}`}
                      className="rounded border border-outline-variant bg-surface p-3"
                    >
                      <p className="font-label text-label-sm text-secondary">
                        {finding.page}
                      </p>
                      <p className="mt-1 leading-relaxed text-on-surface">
                        {finding.text}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
                <h2 className="font-title text-title-md text-on-surface">
                  Important Contributions
                </h2>
                <ul className="flex flex-col gap-2 text-body-sm text-on-surface-variant">
                  {summary.contributions.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
                <h2 className="font-title text-title-md text-on-surface">
                  Research Limitations
                </h2>
                <ul className="flex flex-col gap-2 text-body-sm text-on-surface-variant">
                  {summary.limitations.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
                <h2 className="font-title text-title-md text-on-surface">
                  Ask AI About This Paper
                </h2>
                <textarea
                  rows={3}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., How does IsSUP scoring work during beam search?"
                  className="w-full rounded border border-outline bg-surface p-2.5 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                />
                <Link
                  href={(() => {
                    const params = new URLSearchParams();
                    if (documentId) params.set("document_id", documentId);
                    if (question.trim()) params.set("prompt", question.trim());
                    const query = params.toString();
                    return query ? `/assistant?${query}` : "/assistant";
                  })()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded bg-primary py-2 font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-secondary"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Ask with Page Grounding</span>
                </Link>
              </section>
            </aside>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}

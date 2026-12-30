"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  FileText,
  GitCompareArrows,
  Loader2,
  Search,
} from "lucide-react";

import { WorkspaceShell } from "@/components/workspace-shell";
import { useAuth } from "@/context/auth-context";
import { listSavedPapers, savePaper, unsavePaper } from "@/services/chat";
import { fetchSourceCatalog, searchAcademicPapers } from "@/services/papers";
import type {
  PaperApiRecord,
  SourceCatalogItem,
  SourceKey,
  SourceSearchStatus,
} from "@/types/research";

const FALLBACK_SOURCES: SourceCatalogItem[] = [
  { key: "semantic_scholar", name: "Semantic Scholar", description: "AI and multidisciplinary literature", enabled: true },
  { key: "openalex", name: "OpenAlex", description: "Global scholarly works", enabled: true },
  { key: "arxiv", name: "arXiv", description: "Quantitative preprints", enabled: true },
  { key: "crossref", name: "Crossref", description: "Publisher DOI metadata", enabled: true },
  { key: "pubmed", name: "PubMed", description: "Biomedical literature", enabled: true },
  { key: "europe_pmc", name: "Europe PMC", description: "Life sciences full text", enabled: true },
  { key: "doaj", name: "DOAJ", description: "Open-access journals", enabled: true },
  { key: "openaire", name: "OpenAIRE", description: "European repositories", enabled: true },
  { key: "plos", name: "PLOS", description: "PLOS open-access journals", enabled: true },
  { key: "datacite", name: "DataCite", description: "Registered research outputs", enabled: true },
];

const ALL_SOURCE_KEYS: SourceKey[] = FALLBACK_SOURCES.map((s) => s.key);

const SOURCE_BADGE_CLASSES: Record<string, string> = {
  arXiv: "bg-cyan-container text-on-cyan-container",
  "Semantic Scholar": "bg-secondary-container text-on-secondary-container",
  OpenAlex: "bg-emerald-container text-on-emerald-container",
  PubMed: "bg-rose-container text-on-rose-container",
  "Europe PMC": "bg-tertiary-container text-on-tertiary-container",
  DOAJ: "bg-amber-container text-on-amber-container",
  OpenAIRE: "bg-success-container text-on-success-container",
  PLOS: "bg-cyan-container text-on-cyan-container",
  DataCite: "bg-primary-container text-on-primary-container",
  CORE: "bg-secondary-container text-on-secondary-container",
};

function getSourceBadgeClass(source: string): string {
  return SOURCE_BADGE_CLASSES[source] ?? "bg-primary-container text-on-primary-container";
}

function DiscoverContent() {
  const searchParams = useSearchParams();
  const { token } = useAuth();
  const initialQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(
    initialQuery || "retrieval augmented generation"
  );
  const [selectedSources, setSelectedSources] =
    useState<SourceKey[]>(ALL_SOURCE_KEYS);
  const [yearRange, setYearRange] = useState<"all" | "3y" | "5y">("all");
  const [domain, setDomain] = useState<string>("All Domains");
  const [authorFilter, setAuthorFilter] = useState("");
  const [openAccessOnly, setOpenAccessOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"relevance" | "newest" | "cited">(
    "relevance"
  );

  const [sourceCatalog, setSourceCatalog] =
    useState<SourceCatalogItem[]>(FALLBACK_SOURCES);
  const [papers, setPapers] = useState<PaperApiRecord[]>([]);
  const [sourceStatuses, setSourceStatuses] = useState<SourceSearchStatus[]>(
    []
  );
  const [cachedResult, setCachedResult] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetchSourceCatalog(controller.signal)
      .then((catalog) => {
        if (controller.signal.aborted) return;
        const enabled = catalog.sources.filter((s) => s.enabled);
        if (enabled.length > 0) {
          setSourceCatalog(enabled);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!token) {
      setSavedIds([]);
      return;
    }

    const controller = new AbortController();
    listSavedPapers(token)
      .then((papers) => {
        if (!controller.signal.aborted) {
          setSavedIds(papers.map((paper) => paper.paper_id));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setSavedIds([]);
      });

    return () => controller.abort();
  }, [token]);

  const executeSearch = useCallback(
    async (signal?: AbortSignal) => {
      if (!token || query.trim().length < 2 || selectedSources.length === 0) {
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        const currentYear = new Date().getFullYear();
        const yearFrom =
          yearRange === "3y"
            ? currentYear - 2
            : yearRange === "5y"
            ? currentYear - 5
            : undefined;

        const res = await searchAcademicPapers(
          {
            query: query.trim(),
            sources: selectedSources,
            yearFrom,
            author: authorFilter,
            domain,
            openAccessOnly,
            sort: sortBy,
            limit: 6,
          },
          token,
          signal
        );
        setPapers(res.papers);
        setSourceStatuses(res.source_statuses);
        setCachedResult(res.cached);
      } catch (err) {
        if (signal?.aborted) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Unable to complete academic paper search."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [
      authorFilter,
      domain,
      openAccessOnly,
      query,
      selectedSources,
      sortBy,
      token,
      yearRange,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    void executeSearch(controller.signal);
    return () => controller.abort();
  }, [executeSearch]);

  const toggleSource = (src: SourceKey) => {
    setSelectedSources((prev) => {
      if (prev.includes(src)) {
        return prev.length > 1 ? prev.filter((s) => s !== src) : prev;
      }
      return [...prev, src];
    });
  };

  const toggleSave = async (id: string) => {
    if (!token) return;
    const wasSaved = savedIds.includes(id);
    setSavedIds((previous) =>
      wasSaved ? previous.filter((item) => item !== id) : [...previous, id]
    );
    try {
      if (wasSaved) {
        await unsavePaper(id, token);
      } else {
        await savePaper(id, token);
      }
    } catch {
      setSavedIds((previous) =>
        wasSaved ? [...previous, id] : previous.filter((item) => item !== id)
      );
      setErrorMsg("Unable to update saved papers. Please try again.");
    }
  };

  const resetFilters = () => {
    setSelectedSources(sourceCatalog.map((s) => s.key));
    setYearRange("all");
    setDomain("All Domains");
    setAuthorFilter("");
    setOpenAccessOnly(false);
    setSortBy("relevance");
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Search Header */}
      <section className="flex flex-col gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Discover Research
          </h1>
          <p className="mt-1 text-body-md text-on-surface-variant">
            Federated search across {sourceCatalog.length} scholarly indexes —
            DOI-aware deduplication, relevance ranking, and source-level
            provenance on every paper.
          </p>
        </div>

        {/* Academic Search Engine Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void executeSearch();
          }}
          className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-sm md:flex-row"
        >
          <div className="relative flex flex-1 items-center">
            <Search
              className="pointer-events-none absolute left-3 h-5 w-5 text-on-surface-variant"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search papers, topics, authors, keywords, or DOI..."
              className="w-full rounded border border-outline bg-surface-container-lowest py-2.5 pl-10 pr-4 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading || query.trim().length < 2}
            className="inline-flex items-center justify-center gap-2 rounded bg-primary px-gutter-lg py-2.5 font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-secondary disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? "Searching..." : "Search Papers"}</span>
          </button>
        </form>

        {/* Source Status Indicators */}
        {sourceStatuses.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-label-sm">
            {sourceStatuses.map((st) => (
              <span
                key={st.source}
                title={st.error ?? `${st.count} results`}
                className={
                  st.ok
                    ? "rounded-full bg-emerald-container px-2.5 py-0.5 text-on-emerald-container"
                    : "rounded-full bg-amber-container px-2.5 py-0.5 text-on-amber-container"
                }
              >
                {st.source}: {st.ok ? `${st.count} hits` : "Unavailable"}
              </span>
            ))}
            {cachedResult && (
              <span className="rounded-full bg-surface-container-low px-2.5 py-0.5 font-mono text-on-surface-variant">
                Cached
              </span>
            )}
          </div>
        )}
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-error/30 bg-error-container p-gutter-md text-body-sm text-on-error-container"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Two-Column Search Layout: Filters + Results */}
      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
        {/* Left Filter Sidebar */}
        <aside className="flex flex-col gap-gutter-lg rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm lg:col-span-3">
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <h2 className="font-title text-title-md text-on-surface">
              Filters
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="font-label text-label-md text-secondary hover:underline"
            >
              Reset All
            </button>
          </div>

          {/* Source Filters */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface">
                Sources ({selectedSources.length}/{sourceCatalog.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedSources(sourceCatalog.map((s) => s.key))
                }
                className="font-label text-label-md text-secondary hover:underline"
              >
                Select all
              </button>
            </div>
            <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
              {sourceCatalog.map((src) => (
                <label
                  key={src.key}
                  title={src.description}
                  className="flex cursor-pointer items-start gap-2 text-body-sm text-on-surface"
                >
                  <input
                    type="checkbox"
                    checked={selectedSources.includes(src.key)}
                    onChange={() => toggleSource(src.key)}
                    className="mt-0.5 rounded border-outline text-primary focus:ring-royal-blue"
                  />
                  <span className="flex flex-col leading-tight">
                    <span>{src.name}</span>
                    <span className="text-label-sm text-on-surface-variant">
                      {src.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Publication Year */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="filter-year"
              className="font-label text-label-md text-on-surface"
            >
              Publication Year
            </label>
            <select
              id="filter-year"
              value={yearRange}
              onChange={(e) =>
                setYearRange(e.target.value as "all" | "3y" | "5y")
              }
              className="rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 text-body-sm text-on-surface focus:border-royal-blue focus:ring-royal-blue"
            >
              <option value="all">All Years</option>
              <option value="3y">Last 3 Years</option>
              <option value="5y">Last 5 Years</option>
            </select>
          </div>

          {/* Research Domain */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="filter-domain"
              className="font-label text-label-md text-on-surface"
            >
              Research Domain
            </label>
            <select
              id="filter-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="rounded border border-outline bg-surface-container-lowest px-2.5 py-1.5 text-body-sm text-on-surface focus:border-royal-blue focus:ring-royal-blue"
            >
              <option>All Domains</option>
              <option>Computer Science</option>
              <option>Natural Language Processing</option>
              <option>Information Retrieval</option>
              <option>Medicine</option>
            </select>
          </div>

          {/* Author Filter */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="filter-author"
              className="font-label text-label-md text-on-surface"
            >
              Author
            </label>
            <input
              id="filter-author"
              type="text"
              value={authorFilter}
              onChange={(e) => setAuthorFilter(e.target.value)}
              placeholder="Filter by author name..."
              className="rounded border border-outline bg-surface-container-lowest px-3 py-1.5 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:ring-royal-blue"
            />
          </div>

          {/* Open Access */}
          <label className="flex cursor-pointer items-center justify-between border-t border-outline-variant pt-2">
            <span className="font-label text-label-md text-on-surface">
              Open Access Only
            </span>
            <input
              type="checkbox"
              checked={openAccessOnly}
              onChange={(e) => setOpenAccessOnly(e.target.checked)}
              aria-label="Open Access Only"
              className="rounded border-outline text-success focus:ring-success"
            />
          </label>
        </aside>

        {/* Right Results Column */}
        <div className="flex flex-col gap-gutter-md lg:col-span-9">
          {/* Results Toolbar & Sorting */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest px-gutter-lg py-3">
            <p className="text-body-sm tabular-nums text-on-surface-variant">
              {loading ? (
                "Querying integrated academic indexes..."
              ) : (
                <>
                  Showing{" "}
                  <strong className="text-on-surface">{papers.length}</strong>{" "}
                  deduplicated results
                </>
              )}
            </p>
            <div className="flex items-center gap-2">
              <span className="font-label text-label-md text-on-surface-variant">
                Sort by:
              </span>
              <select
                aria-label="Sort results"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "relevance" | "newest" | "cited")
                }
                className="rounded border border-outline bg-surface-container-lowest py-1 pl-2.5 pr-8 text-body-sm text-on-surface focus:border-royal-blue focus:ring-royal-blue"
              >
                <option value="relevance">Most Relevant</option>
                <option value="newest">Newest</option>
                <option value="cited">Most Cited</option>
              </select>
            </div>
          </div>

          {!loading && papers.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-xl text-center">
              <p className="font-title text-title-md text-on-surface">
                No papers match your active query or filters
              </p>
              <p className="text-body-sm text-on-surface-variant">
                Try broadening your query or resetting filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            papers.map((paper) => {
              const isSaved = savedIds.includes(paper.paper_id);
              const isOA = paper.access_status === "open_access";
              return (
                <article
                  key={paper.paper_id}
                  className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm transition-colors duration-state-change hover:border-outline"
                >
                  <header className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {(paper.sources_found.length > 0
                          ? paper.sources_found
                          : [paper.source]
                        ).map((src) => (
                          <span
                            key={src}
                            className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${getSourceBadgeClass(
                              src
                            )}`}
                          >
                            {src}
                          </span>
                        ))}
                        {isOA ? (
                          <span className="rounded-full bg-emerald-container px-2.5 py-0.5 font-label text-label-sm text-on-emerald-container">
                            Open Access
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-container px-2.5 py-0.5 font-label text-label-sm text-on-amber-container">
                            Metadata Only
                          </span>
                        )}
                      </div>
                      {paper.citation_count !== null && (
                        <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                          Cited by {paper.citation_count.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <h3 className="font-title text-title-md text-on-surface">
                      {paper.title}
                    </h3>
                    <p className="text-body-sm text-on-surface-variant">
                      {paper.authors.length > 0
                        ? paper.authors.slice(0, 6).join(", ")
                        : "Authors unavailable"}
                      {paper.venue ? ` · ${paper.venue}` : ""}
                      {paper.publication_year
                        ? ` (${paper.publication_year})`
                        : ""}
                    </p>
                  </header>

                  <p className="line-clamp-4 text-body-md text-on-surface-variant">
                    {paper.abstract ??
                      "Abstract unavailable from upstream provider."}
                  </p>

                  <footer className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-outline-variant pt-gutter-sm">
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {paper.doi ? `DOI: ${paper.doi}` : "DOI unavailable"}
                    </span>
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => toggleSave(paper.paper_id)}
                        className="inline-flex items-center gap-1.5 rounded border border-outline px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                      >
                        {isSaved ? (
                          <BookmarkCheck
                            className="h-4 w-4 text-secondary"
                            aria-hidden="true"
                          />
                        ) : (
                          <Bookmark className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>{isSaved ? "Saved" : "Save"}</span>
                      </button>

                      {paper.pdf_url && (
                        <a
                          href={paper.pdf_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded border border-outline px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          <span>PDF</span>
                        </a>
                      )}

                      <Link
                        href={`/papers/${paper.paper_id}#ai-summary-card`}
                        className="inline-flex items-center gap-1.5 rounded bg-tertiary-container px-3 py-1.5 font-label text-label-md text-on-tertiary-container transition-colors duration-state-change hover:bg-tertiary hover:text-on-tertiary"
                      >
                        <FileText className="h-4 w-4" aria-hidden="true" />
                        <span>Summarize</span>
                      </Link>
                      <Link
                        href="/compare"
                        className="inline-flex items-center gap-1.5 rounded border border-outline px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                      >
                        <GitCompareArrows
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                        <span>Add to Comparison</span>
                      </Link>
                      <Link
                        href={`/papers/${paper.paper_id}`}
                        className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-1.5 font-label text-label-md text-on-primary hover:bg-secondary"
                      >
                        <span>View Details</span>
                      </Link>
                    </div>
                  </footer>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <WorkspaceShell>
      <Suspense
        fallback={
          <div className="p-gutter-lg text-body-md text-on-surface-variant">
            Loading research discovery workspace...
          </div>
        }
      >
        <DiscoverContent />
      </Suspense>
    </WorkspaceShell>
  );
}

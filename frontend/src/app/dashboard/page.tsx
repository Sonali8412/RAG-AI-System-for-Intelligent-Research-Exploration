"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  Compass,
  FileText,
  GitCompareArrows,
  MessageSquare,
  Sparkles,
  Upload,
} from "lucide-react";

import { WorkspaceShell } from "@/components/workspace-shell";
import { useAuth } from "@/context/auth-context";
import {
  listCollections,
  listConversations,
  listSavedPapers,
} from "@/services/chat";
import type { Conversation } from "@/services/chat";
import { listMyDocuments } from "@/services/documents";
import type { DocumentRecord } from "@/services/documents";
import type { PaperApiRecord } from "@/types/research";

function authorsLabel(paper: PaperApiRecord): string {
  if (paper.authors.length === 0) return "Unknown Authors";
  if (paper.authors.length > 2) return `${paper.authors[0]} et al.`;
  return paper.authors.join(", ");
}

function fileNameFromPath(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

export default function DashboardPage() {
  const { token } = useAuth();
  const [savedPapers, setSavedPapers] = useState<PaperApiRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [collectionCount, setCollectionCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    Promise.all([
      listSavedPapers(token),
      listMyDocuments(token),
      listConversations(token),
      listCollections(token),
    ])
      .then(([papers, documentRecords, conversationRecords, collections]) => {
        if (controller.signal.aborted) return;
        setSavedPapers(papers);
        setDocuments(documentRecords);
        setConversations(conversationRecords);
        setCollectionCount(collections.length);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load dashboard activity."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [token]);

  const indexedDocuments = useMemo(
    () =>
      documents.filter((document) => document.processing_status === "completed"),
    [documents]
  );

  return (
    <WorkspaceShell>
      <div className="flex flex-col gap-gutter-xl">
        <section className="relative overflow-hidden rounded-xl border border-outline-variant/80 bg-surface-container-lowest/80 p-gutter-lg shadow-sm backdrop-blur-sm">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-soft-violet/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-8 left-10 h-24 w-24 rounded-full bg-royal-blue/10 blur-2xl" />
          <div className="relative flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-center">
            <div>
              <p className="font-label text-label-md uppercase tracking-wider text-secondary">Research Workspace</p>
              <h1 className="mt-1 font-headline text-headline-lg text-on-surface">
                Welcome back! Ready to explore something new?
              </h1>
              <p className="mt-1 max-w-2xl text-body-md text-on-surface-variant">
                Pick up where you left off, review your saved evidence, and keep your research moving.
              </p>
            </div>
            <Link
              href="/assistant"
              className="inline-flex w-fit items-center justify-center gap-gutter-sm rounded-md bg-primary px-gutter-md py-2.5 font-label text-label-lg text-on-primary shadow-sm transition-all duration-state-change hover:-translate-y-px hover:bg-secondary hover:shadow-md"
            >
              <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>New Research Session</span>
            </Link>
          </div>
        </section>

        {loadError && (
          <div
            role="alert"
            className="rounded bg-error-container p-3 text-body-sm text-on-error-container"
          >
            {loadError}
          </div>
        )}

        <section aria-labelledby="quick-actions-heading">
          <h2
            id="quick-actions-heading"
            className="mb-gutter-md font-headline text-headline-sm text-on-surface"
          >
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 xl:grid-cols-4">
            <Link
              href="/discover"
              className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm transition-colors duration-state-change hover:border-royal-blue"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded bg-cyan-container text-on-cyan-container">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="h-[18px] w-[18px] text-on-surface-variant"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-title text-title-md text-on-surface">
                Discover Research Papers
              </h3>
              <p className="text-body-sm text-on-surface-variant">
                Search 4 scholarly databases with citation filters.
              </p>
            </Link>

            <Link
              href="/library"
              className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm transition-colors duration-state-change hover:border-vibrant-amber"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded bg-amber-container text-on-amber-container">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="h-[18px] w-[18px] text-on-surface-variant"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-title text-title-md text-on-surface">
                Upload PDF
              </h3>
              <p className="text-body-sm text-on-surface-variant">
                Index full-text manuscripts for RAG analysis.
              </p>
            </Link>

            <Link
              href="/assistant"
              className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm transition-colors duration-state-change hover:border-soft-violet"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded bg-tertiary-container text-on-tertiary-container">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="h-[18px] w-[18px] text-on-surface-variant"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-title text-title-md text-on-surface">
                Chat with AI
              </h3>
              <p className="text-body-sm text-on-surface-variant">
                Ask evidence-grounded questions with page citations.
              </p>
            </Link>

            <Link
              href="/compare"
              className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm transition-colors duration-state-change hover:border-vibrant-emerald"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded bg-emerald-container text-on-emerald-container">
                  <GitCompareArrows className="h-5 w-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="h-[18px] w-[18px] text-on-surface-variant"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-title text-title-md text-on-surface">
                Compare Papers
              </h3>
              <p className="text-body-sm text-on-surface-variant">
                Analyze saved papers across methods and findings.
              </p>
            </Link>
          </div>
        </section>

        <section aria-labelledby="stats-heading">
          <h2
            id="stats-heading"
            className="mb-gutter-md font-headline text-headline-sm text-on-surface"
          >
            Research Statistics
          </h2>
          <div className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 xl:grid-cols-4">
            <article className="flex flex-col gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface-variant">
                  Papers Saved
                </span>
                <Bookmark
                  className="h-[18px] w-[18px] text-secondary"
                  aria-hidden="true"
                />
              </div>
              <p className="font-headline text-headline-lg tabular-nums text-on-surface">
                {isLoading ? "—" : savedPapers.length}
              </p>
              <p className="text-body-sm text-on-surface-variant">
                Available for comparison
              </p>
            </article>

            <article className="flex flex-col gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface-variant">
                  PDFs Indexed
                </span>
                <BarChart3
                  className="h-[18px] w-[18px] text-tertiary"
                  aria-hidden="true"
                />
              </div>
              <p className="font-headline text-headline-lg tabular-nums text-on-surface">
                {isLoading ? "—" : indexedDocuments.length}
              </p>
              <p className="text-body-sm text-on-surface-variant">
                {documents.length - indexedDocuments.length} still processing
              </p>
            </article>

            <article className="flex flex-col gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface-variant">
                  Research Sessions
                </span>
                <MessageSquare
                  className="h-[18px] w-[18px] text-vibrant-cyan"
                  aria-hidden="true"
                />
              </div>
              <p className="font-headline text-headline-lg tabular-nums text-on-surface">
                {isLoading ? "—" : conversations.length}
              </p>
              <p className="text-body-sm text-on-surface-variant">
                Saved AI conversations
              </p>
            </article>

            <article className="flex flex-col gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface-variant">
                  Collections
                </span>
                <FileText
                  className="h-[18px] w-[18px] text-vibrant-emerald"
                  aria-hidden="true"
                />
              </div>
              <p className="font-headline text-headline-lg tabular-nums text-on-surface">
                {isLoading ? "—" : collectionCount}
              </p>
              <p className="text-body-sm text-on-surface-variant">
                Custom literature groups
              </p>
            </article>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
          <section className="flex flex-col rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm lg:col-span-8">
            <div className="flex items-center justify-between border-b border-outline-variant px-gutter-lg py-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Recent Research
              </h2>
              <Link
                href="/library"
                className="font-label text-label-md text-secondary hover:underline"
              >
                View All
              </Link>
            </div>
            <div className="divide-y divide-outline-variant">
              {savedPapers.slice(0, 3).map((paper) => (
                <div
                  key={paper.paper_id}
                  className="flex flex-col justify-between gap-gutter-md p-gutter-lg transition-colors duration-state-change hover:bg-surface-container-low/40 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                        {paper.source}
                      </span>
                      <span className="text-label-md text-on-surface-variant">
                        {paper.domain ?? "Academic Research"} ·{" "}
                        {paper.publication_year ?? "n.d."}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-on-surface">
                      {paper.title}
                    </h3>
                    <p className="text-body-sm text-on-surface-variant">
                      {authorsLabel(paper)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/papers/${paper.paper_id}#ai-summary-card`}
                      className="inline-flex items-center gap-1 rounded bg-tertiary-container px-3 py-1.5 font-label text-label-md text-on-tertiary-container transition-colors duration-state-change hover:bg-tertiary hover:text-on-tertiary"
                    >
                      <FileText className="h-[15px] w-[15px]" aria-hidden="true" />
                      <span>Summary</span>
                    </Link>
                    <Link
                      href={`/papers/${paper.paper_id}`}
                      className="inline-flex items-center justify-center rounded border border-outline px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              ))}

              {savedPapers.length === 0 &&
                documents.slice(0, 3).map((document) => (
                  <div
                    key={document.document_id}
                    className="flex flex-col justify-between gap-gutter-md p-gutter-lg transition-colors duration-state-change hover:bg-surface-container-low/40 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="w-fit rounded-full bg-amber-container px-2 py-0.5 font-label text-label-sm text-on-amber-container">
                        Uploaded PDF
                      </span>
                      <h3 className="truncate font-title text-title-md text-on-surface">
                        {fileNameFromPath(document.file_path)}
                      </h3>
                      <p className="text-body-sm text-on-surface-variant">
                        {document.processing_status}
                      </p>
                    </div>
                    <Link
                      href="/assistant"
                      className="inline-flex items-center justify-center rounded border border-outline px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                    >
                      Ask AI
                    </Link>
                  </div>
                ))}

              {!isLoading && savedPapers.length === 0 && documents.length === 0 && (
                <p className="p-gutter-lg text-body-sm text-on-surface-variant">
                  No research yet. Discover papers or upload a PDF to get started.
                </p>
              )}
            </div>
          </section>

          <section className="flex flex-col rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm lg:col-span-4">
            <div className="border-b border-outline-variant px-gutter-lg py-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Recent Activity
              </h2>
            </div>
            <div className="flex flex-col gap-gutter-md p-gutter-lg">
              {conversations.slice(0, 3).map((conversation) => (
                <div key={conversation.conversation_id} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-tertiary-container text-on-tertiary-container">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block truncate font-label text-label-md text-on-surface">
                      {conversation.title}
                    </span>
                    <span className="text-body-sm text-on-surface-variant">
                      {conversation.messages.length} messages ·{" "}
                      {new Date(conversation.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}

              {documents.slice(0, 2).map((document) => (
                <div key={document.document_id} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-primary-container text-on-primary-container">
                    <Upload className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block truncate font-label text-label-md text-on-surface">
                      {fileNameFromPath(document.file_path)}
                    </span>
                    <span className="text-body-sm text-on-surface-variant">
                      {document.processing_status} ·{" "}
                      {new Date(document.uploaded_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}

              {!isLoading &&
                conversations.length === 0 &&
                documents.length === 0 && (
                  <p className="text-body-sm text-on-surface-variant">
                    Your sessions and uploads will appear here.
                  </p>
                )}
            </div>
          </section>
        </div>

        <section aria-labelledby="library-heading">
          <div className="mb-gutter-md flex items-center justify-between">
            <h2
              id="library-heading"
              className="font-headline text-headline-sm text-on-surface"
            >
              From Your Library
            </h2>
            <Link
              href="/discover"
              className="font-label text-label-md text-secondary hover:underline"
            >
              Explore More
            </Link>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-gutter-md md:grid-cols-3">
            {savedPapers.slice(0, 3).map((paper) => (
              <article
                key={`library-${paper.paper_id}`}
                className="flex flex-col justify-between gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-sm"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <span className="w-fit rounded-full bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                    {paper.venue ?? paper.source} · {paper.publication_year ?? "n.d."}
                  </span>
                  <h3 className="line-clamp-2 font-title text-title-md text-on-surface">
                    {paper.title}
                  </h3>
                  <p className="text-body-sm text-on-surface-variant">
                    {authorsLabel(paper)}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-outline-variant pt-gutter-sm">
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    {paper.citation_count?.toLocaleString() ?? "0"} citations
                  </span>
                  <Link
                    href={`/papers/${paper.paper_id}`}
                    className="font-label text-label-md text-secondary hover:underline"
                  >
                    View Details
                  </Link>
                </div>
              </article>
            ))}
            {savedPapers.length === 0 && (
              <p className="text-body-sm text-on-surface-variant md:col-span-3">
                Save papers from Discover to see them here.
              </p>
            )}
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}

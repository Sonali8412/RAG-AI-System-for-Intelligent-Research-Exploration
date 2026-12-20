"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  GitCompare,
  Loader2,
  Plus,
  Sparkles,
  X,
} from "lucide-react";

import { WorkspaceShell } from "@/components/workspace-shell";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import {
  comparePapers,
  listSavedPapers,
} from "@/services/chat";
import type { ComparisonResponse } from "@/services/chat";
import type { PaperApiRecord } from "@/types/research";

function paperColumnLabel(paper: PaperApiRecord, index: number): string {
  const author = paper.authors[0]?.split(" ").pop() ?? "Unknown";
  return `Paper ${index + 1}: ${author} (${paper.publication_year ?? "n.d."})`;
}

function paperAuthors(paper: PaperApiRecord): string {
  if (paper.authors.length === 0) return "Unknown Authors";
  const first = paper.authors[0];
  return paper.authors.length > 1 ? `${first} et al.` : first;
}

export default function ComparePage() {
  const { token } = useAuth();
  const [availablePapers, setAvailablePapers] = useState<PaperApiRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [comparison, setComparison] = useState<ComparisonResponse | null>(null);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isComparing, setIsComparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    listSavedPapers(token)
      .then((papers) => {
        if (controller.signal.aborted) return;
        setAvailablePapers(papers);
        setSelectedIds(papers.slice(0, 4).map((paper) => paper.paper_id));
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load saved papers."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [token]);

  const selectedPapers = useMemo(
    () =>
      selectedIds
        .map((id) => availablePapers.find((paper) => paper.paper_id === id))
        .filter((paper): paper is PaperApiRecord => paper !== undefined),
    [availablePapers, selectedIds]
  );

  const unselectedPapers = useMemo(
    () =>
      availablePapers.filter(
        (paper) => !selectedIds.includes(paper.paper_id)
      ),
    [availablePapers, selectedIds]
  );

  useEffect(() => {
    if (!token || selectedIds.length < 2) {
      setComparison(null);
      return;
    }

    const controller = new AbortController();
    setIsComparing(true);
    setError(null);
    comparePapers({ paper_ids: selectedIds }, token)
      .then((result) => {
        if (!controller.signal.aborted) setComparison(result);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to compare selected papers."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsComparing(false);
      });

    return () => controller.abort();
  }, [selectedIds, token]);

  const removePaper = (id: string) => {
    if (selectedIds.length <= 2) return;
    setSelectedIds((previous) => previous.filter((item) => item !== id));
  };

  const addPaper = (id: string) => {
    if (selectedIds.length >= 4) return;
    setSelectedIds((previous) => [...previous, id]);
    setShowAddPicker(false);
  };

  const exportCsv = () => {
    if (!comparison) return;
    const headers = [
      "Dimension",
      ...selectedPapers.map((paper, index) =>
        `"${paperColumnLabel(paper, index)}"`
      ),
    ].join(",");
    const lines = comparison.parameters.map((parameter) =>
      [
        `"${parameter.parameter}"`,
        ...selectedPapers.map((paper) => {
          const value = parameter.values[paper.paper_id] ?? "";
          return `"${value.replace(/"/g, '""')}"`;
        }),
      ].join(",")
    );
    const csv = [headers, ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "raise-paper-comparison.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const objective = comparison?.parameters[0];
  const limitations = comparison?.parameters.find((parameter) =>
    parameter.parameter.toLowerCase().includes("limitation")
  );

  return (
    <WorkspaceShell>
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-center">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Compare Research Papers
            </h1>
            <p className="mt-1 text-body-md text-on-surface-variant">
              Compare 2–4 saved papers using indexed full text and verified
              evidence.
            </p>
          </div>
          <div className="relative flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              disabled={
                selectedIds.length >= 4 || unselectedPapers.length === 0
              }
              onClick={() => setShowAddPicker((previous) => !previous)}
              className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-lowest px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Paper ({selectedPapers.length} / 4)</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={!comparison}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-3.5 py-2 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Comparison</span>
            </button>

            {showAddPicker && unselectedPapers.length > 0 && (
              <div className="absolute right-0 top-12 z-20 w-72 rounded-md border border-outline-variant bg-surface-container-lowest p-2 shadow-md">
                {unselectedPapers.map((paper) => (
                  <button
                    key={paper.paper_id}
                    type="button"
                    onClick={() => addPaper(paper.paper_id)}
                    className="flex w-full flex-col rounded p-2 text-left hover:bg-surface-container-low"
                  >
                    <span className="font-label text-label-md text-on-surface">
                      {paper.title}
                    </span>
                    <span className="text-body-sm text-on-surface-variant">
                      {paperAuthors(paper)} · {paper.publication_year ?? "n.d."}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded bg-error-container p-3 text-body-sm text-on-error-container"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center gap-2 rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg text-body-sm text-on-surface-variant">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading saved papers...
          </div>
        ) : availablePapers.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-md border border-dashed border-outline bg-surface-container-lowest p-gutter-lg">
            <p className="text-body-md text-on-surface">
              Save at least two papers to create a comparison.
            </p>
            <Link
              href="/discover"
              className="rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary"
            >
              Discover Papers
            </Link>
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 xl:grid-cols-4">
              {selectedPapers.map((paper, index) => (
                <div
                  key={paper.paper_id}
                  className="flex items-start justify-between gap-2 rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md"
                >
                  <div className="min-w-0">
                    <span className="rounded bg-secondary-container px-2 py-0.5 font-mono text-mono-sm text-on-secondary-container">
                      {paperColumnLabel(paper, index)}
                    </span>
                    <h2 className="mt-1.5 line-clamp-2 font-title text-title-md text-on-surface">
                      {paper.title}
                    </h2>
                    <p className="text-body-sm text-on-surface-variant">
                      {paperAuthors(paper)} · {paper.venue ?? paper.source}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={selectedPapers.length <= 2}
                    onClick={() => removePaper(paper.paper_id)}
                    aria-label={`Remove ${paper.title}`}
                    className="text-on-surface-variant hover:text-on-surface disabled:opacity-30"
                  >
                    <X className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </section>

            <section className="grid grid-cols-1 items-stretch gap-gutter-md md:grid-cols-2 xl:grid-cols-4">
              <article className="flex flex-col gap-1.5 rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-sm">
                <span className="inline-flex items-center gap-1.5 font-label text-label-md font-semibold text-tertiary">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Comparison Summary</span>
                </span>
                <p className="text-body-sm text-on-surface-variant">
                  {isComparing
                    ? "Generating a grounded comparison..."
                    : objective
                    ? `${objective.parameter}: ${selectedPapers
                        .map(
                          (paper) =>
                            `${paperAuthors(paper)} — ${
                              objective.values[paper.paper_id] ??
                              "Not mentioned in indexed content."
                            }`
                        )
                        .join(" ")}`
                    : "Select at least two papers."}
                </p>
              </article>

              <article className="flex flex-col gap-1.5 rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-sm">
                <span className="inline-flex items-center gap-1.5 font-label text-label-md font-semibold text-success">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Indexed Dimensions</span>
                </span>
                <p className="text-body-sm text-on-surface-variant">
                  {comparison
                    ? `${comparison.parameters.length} shared dimensions were checked across ${selectedPapers.length} papers.`
                    : "Waiting for comparison results."}
                </p>
              </article>

              <article className="flex flex-col gap-1.5 rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-sm">
                <span className="inline-flex items-center gap-1.5 font-label text-label-md font-semibold text-warning">
                  <GitCompare className="h-4 w-4" aria-hidden="true" />
                  <span>Evidence Base</span>
                </span>
                <p className="text-body-sm text-on-surface-variant">
                  {comparison
                    ? `${comparison.citations.length} indexed passages support this comparison.`
                    : "Citations will appear after comparison."}
                </p>
              </article>

              <article className="flex flex-col gap-1.5 rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-sm">
                <span className="inline-flex items-center gap-1.5 font-label text-label-md font-semibold text-error">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Shared Limitations</span>
                </span>
                <p className="text-body-sm text-on-surface-variant">
                  {limitations
                    ? selectedPapers
                        .map(
                          (paper) =>
                            `${paperAuthors(paper)}: ${
                              limitations.values[paper.paper_id] ??
                              "Not mentioned in indexed content."
                            }`
                        )
                        .join(" ")
                    : "Limitations are extracted from indexed content."}
                </p>
              </article>
            </section>

            <section className="overflow-x-auto rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    <th
                      scope="col"
                      className="w-48 px-gutter-md py-3.5 font-label text-label-md uppercase tracking-wider text-on-surface"
                    >
                      Dimension
                    </th>
                    {selectedPapers.map((paper, index) => (
                      <th
                        key={paper.paper_id}
                        scope="col"
                        className="px-gutter-md py-3.5 font-label text-label-md text-on-surface"
                      >
                        {paperColumnLabel(paper, index)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant text-body-sm">
                  {comparison?.parameters.map((parameter) => (
                    <tr
                      key={parameter.parameter}
                      className="hover:bg-surface-container-low/40"
                    >
                      <td className="px-gutter-md py-3.5 font-label text-label-lg text-on-surface">
                        {parameter.parameter}
                      </td>
                      {selectedPapers.map((paper) => (
                        <td
                          key={`${parameter.parameter}-${paper.paper_id}`}
                          className={cn(
                            "px-gutter-md py-3.5 text-on-surface-variant",
                            !(
                              parameter.values[paper.paper_id] ?? ""
                            ).startsWith("Not mentioned") && "text-on-surface"
                          )}
                        >
                          {parameter.values[paper.paper_id] ??
                            "Not mentioned in indexed content."}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}

"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FolderKanban,
  FolderPlus,
  LayoutGrid,
  List,
  Loader2,
  Search,
  Trash2,
  Upload,
  X,
  FileText,
} from "lucide-react";

import { WorkspaceShell } from "@/components/workspace-shell";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import {
  createCollection,
  listCollectionPapers,
  listCollections,
  listSavedPapers,
  unsavePaper,
} from "@/services/chat";
import type { Collection } from "@/services/chat";
import { listMyDocuments, uploadDocument } from "@/services/documents";
import type { DocumentRecord } from "@/services/documents";
import type { PaperApiRecord } from "@/types/research";

type LibraryTab = "saved" | "uploaded";

interface LibraryItem {
  id: string;
  title: string;
  authors: string;
  year: number | null;
  source: string;
  collectionName: string | null;
  indexed: boolean;
  href: string;
  canUnsave: boolean;
}

function fileNameFromPath(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

function authorsLabel(paper: PaperApiRecord): string {
  if (paper.authors.length === 0) return "Unknown Authors";
  if (paper.authors.length > 2) return `${paper.authors[0]} et al.`;
  return paper.authors.join(", ");
}

export default function LibraryPage() {
  const { token } = useAuth();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [collectionPapers, setCollectionPapers] = useState<
    Record<string, PaperApiRecord[]>
  >({});
  const [savedPapers, setSavedPapers] = useState<PaperApiRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [activeTab, setActiveTab] = useState<LibraryTab>("saved");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"recent" | "title" | "year">("recent");
  const [showNewCollection, setShowNewCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    fileName: string;
    pageCount: number;
    chunkCount: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);

  const loadLibrary = useCallback(async () => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    try {
      const [collectionRecords, savedRecords, documentRecords] =
        await Promise.all([
          listCollections(token),
          listSavedPapers(token),
          listMyDocuments(token),
        ]);

      const collectionPaperEntries = await Promise.all(
        collectionRecords.map(async (collection) => {
          const papers = await listCollectionPapers(collection.collection_id, token);
          return [collection.collection_id, papers] as const;
        })
      );

      setCollections(collectionRecords);
      setSavedPapers(savedRecords);
      setDocuments(documentRecords);
      setCollectionPapers(Object.fromEntries(collectionPaperEntries));
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load your library."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  const visibleItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const savedItems: LibraryItem[] = savedPapers.map((paper) => {
      const collectionName =
        collections.find((collection) =>
          collectionPapers[collection.collection_id]?.some(
            (item) => item.paper_id === paper.paper_id
          )
        )?.collection_name ?? null;
      return {
        id: paper.paper_id,
        title: paper.title,
        authors: authorsLabel(paper),
        year: paper.publication_year,
        source: paper.venue ?? paper.source,
        collectionName,
        indexed: false,
        href: `/papers/${paper.paper_id}`,
        canUnsave: true,
      };
    });

    const uploadedItems: LibraryItem[] = documents.map((document) => ({
      id: document.document_id,
      title: fileNameFromPath(document.file_path),
      authors: "Uploaded manuscript",
      year: null,
      source: "Uploaded PDF",
      collectionName: null,
      indexed: document.processing_status === "completed",
      href: document.paper_id ? `/papers/${document.paper_id}` : "/assistant",
      canUnsave: false,
    }));

    let list = activeTab === "saved" ? savedItems : uploadedItems;

    if (collectionFilter !== "all") {
      const ids = new Set(
        (collectionPapers[collectionFilter] ?? []).map((paper) => paper.paper_id)
      );
      list = list.filter((item) => ids.has(item.id));
      if (activeTab === "uploaded") list = [];
    }

    if (query) {
      list = list.filter((item) =>
        `${item.title} ${item.authors} ${item.source} ${
          item.collectionName ?? ""
        }`.toLowerCase().includes(query)
      );
    }

    if (sortBy === "title") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === "year") {
      return [...list].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    }
    return list;
  }, [
    activeTab,
    collectionFilter,
    collectionPapers,
    collections,
    documents,
    savedPapers,
    searchQuery,
    sortBy,
  ]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedFile(event.target.files?.[0] ?? null);
    setUploadError(null);
    setUploadResult(null);
  };

  const handleUpload = async () => {
    if (!selectedFile || !token) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      const result = await uploadDocument(selectedFile, token);
      setUploadResult({
        fileName: selectedFile.name,
        pageCount: result.page_count,
        chunkCount: result.chunk_count,
      });
      setActiveTab("uploaded");
      await loadLibrary();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setIsUploading(false);
      setSelectedFile(null);
    }
  };

  const handleCreateCollection = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newCollectionName.trim();
    if (!trimmed || !token) return;
    setIsCreatingCollection(true);
    setLoadError(null);
    try {
      await createCollection({ name: trimmed }, token);
      setNewCollectionName("");
      setShowNewCollection(false);
      await loadLibrary();
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to create collection."
      );
    } finally {
      setIsCreatingCollection(false);
    }
  };

  const handleUnsave = async (paperId: string) => {
    if (!token) return;
    setLoadError(null);
    try {
      await unsavePaper(paperId, token);
      await loadLibrary();
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to remove saved paper."
      );
    }
  };

  return (
    <WorkspaceShell>
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-center">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              My Research Library
            </h1>
            <p className="mt-1 text-body-md text-on-surface-variant">
              Organize saved papers, uploaded PDFs, and custom literature
              collections.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => setShowNewCollection(true)}
              className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-lowest px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
            >
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              <span>New Collection</span>
            </button>
            <button
              type="button"
              onClick={() => setShowUploadDialog(true)}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-3.5 py-2 font-label text-label-md text-on-primary hover:bg-secondary"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Upload PDF</span>
            </button>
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

        {isLoading ? (
          <div className="flex items-center gap-2 rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg text-body-sm text-on-surface-variant">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading library...
          </div>
        ) : (
          <>
            <section id="collections" aria-labelledby="collections-heading">
              <h2
                id="collections-heading"
                className="mb-gutter-md font-headline text-headline-sm text-on-surface"
              >
                Collections
              </h2>
              <div className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 xl:grid-cols-4">
                {collections.length === 0 && (
                  <p className="text-body-sm text-on-surface-variant">
                    No collections yet. Create one to organize your research.
                  </p>
                )}
                {collections.map((collection) => {
                  const isSelected = collectionFilter === collection.collection_id;
                  return (
                    <button
                      key={collection.collection_id}
                      type="button"
                      onClick={() =>
                        setCollectionFilter(
                          isSelected ? "all" : collection.collection_id
                        )
                      }
                      className={cn(
                        "flex flex-col gap-1.5 rounded-md border bg-surface-container-lowest p-gutter-md text-left shadow-sm transition-colors duration-state-change hover:border-royal-blue",
                        isSelected
                          ? "border-royal-blue ring-1 ring-royal-blue"
                          : "border-outline-variant"
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <FolderKanban
                          className="h-[22px] w-[22px] text-secondary"
                          aria-hidden="true"
                        />
                        <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                          {collection.paper_count} papers
                        </span>
                      </div>
                      <h3 className="font-title text-title-md text-on-surface">
                        {collection.collection_name}
                      </h3>
                      <p className="text-body-sm text-on-surface-variant">
                        Created {new Date(collection.created_at).toLocaleDateString()}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("saved")}
                    className={cn(
                      "rounded px-3 py-1.5 font-label text-label-md transition-colors",
                      activeTab === "saved"
                        ? "bg-primary text-on-primary"
                        : "border border-outline-variant bg-surface text-on-surface-variant hover:text-on-surface"
                    )}
                  >
                    Saved Papers ({savedPapers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("uploaded")}
                    className={cn(
                      "rounded px-3 py-1.5 font-label text-label-md transition-colors",
                      activeTab === "uploaded"
                        ? "bg-primary text-on-primary"
                        : "border border-outline-variant bg-surface text-on-surface-variant hover:text-on-surface"
                    )}
                  >
                    Uploaded PDFs ({documents.length})
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Grid view"
                    onClick={() => setViewMode("grid")}
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded",
                      viewMode === "grid"
                        ? "bg-surface-container-low text-on-surface"
                        : "text-on-surface-variant hover:bg-surface-container-low"
                    )}
                  >
                    <LayoutGrid className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="List view"
                    onClick={() => setViewMode("list")}
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded",
                      viewMode === "list"
                        ? "bg-surface-container-low text-on-surface"
                        : "text-on-surface-variant hover:bg-surface-container-low"
                    )}
                  >
                    <List className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-stretch justify-between gap-gutter-sm md:flex-row md:items-center">
                <div className="relative flex max-w-md flex-1 items-center">
                  <Search
                    className="pointer-events-none absolute left-3 h-[18px] w-[18px] text-on-surface-variant"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search within your library..."
                    className="w-full rounded border border-outline bg-surface py-1.5 pl-10 pr-3 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-royal-blue"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter by collection"
                    value={collectionFilter}
                    onChange={(event) => setCollectionFilter(event.target.value)}
                    className="rounded border border-outline bg-surface-container-lowest py-1.5 pl-2.5 pr-8 text-body-sm text-on-surface"
                  >
                    <option value="all">All Collections</option>
                    {collections.map((collection) => (
                      <option
                        key={collection.collection_id}
                        value={collection.collection_id}
                      >
                        {collection.collection_name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort library"
                    value={sortBy}
                    onChange={(event) =>
                      setSortBy(event.target.value as "recent" | "title" | "year")
                    }
                    className="rounded border border-outline bg-surface-container-lowest py-1.5 pl-2.5 pr-8 text-body-sm text-on-surface"
                  >
                    <option value="recent">Recently Added</option>
                    <option value="title">Title (A–Z)</option>
                    <option value="year">Publication Year</option>
                  </select>
                </div>
              </div>

              <div
                className={cn(
                  "pt-2",
                  viewMode === "grid"
                    ? "grid grid-cols-1 gap-gutter-md md:grid-cols-2 lg:grid-cols-3"
                    : "flex flex-col gap-gutter-sm"
                )}
              >
                {visibleItems.length === 0 && (
                  <p className="text-body-sm text-on-surface-variant">
                    No items match the current filters.
                  </p>
                )}
                {visibleItems.map((item) => (
                  <article
                    key={item.id}
                    className={cn(
                      "flex justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-md",
                      viewMode === "grid"
                        ? "flex-col"
                        : "flex-col sm:flex-row sm:items-center"
                    )}
                  >
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                          {item.source}
                          {item.year ? ` · ${item.year}` : ""}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-label text-label-sm",
                            item.indexed
                              ? "bg-success-container text-on-success-container"
                              : "bg-amber-container text-on-amber-container"
                          )}
                        >
                          {item.indexed ? "PDF Indexed" : "Metadata Only"}
                        </span>
                      </div>
                      <h3 className="line-clamp-2 font-title text-title-md text-on-surface">
                        {item.title}
                      </h3>
                      <p className="text-body-sm text-on-surface-variant">
                        {item.authors}
                      </p>
                    </div>
                    <div
                      className={cn(
                        "flex items-center justify-between gap-4",
                        viewMode === "grid"
                          ? "border-t border-outline-variant pt-2"
                          : "shrink-0"
                      )}
                    >
                      <span className="font-label text-label-sm text-on-surface-variant">
                        {item.collectionName ?? "Unsorted"}
                      </span>
                      <div className="flex items-center gap-3">
                        {item.canUnsave && (
                          <button
                            type="button"
                            onClick={() => void handleUnsave(item.id)}
                            aria-label={`Remove ${item.title} from saved papers`}
                            className="text-on-surface-variant hover:text-error"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        <Link
                          href={item.href}
                          className="font-label text-label-md text-secondary hover:underline"
                        >
                          Open
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </div>

      {showNewCollection && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create new collection"
        >
          <form
            onSubmit={handleCreateCollection}
            className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-headline text-headline-sm text-on-surface">
                New Research Collection
              </h2>
              <button
                type="button"
                onClick={() => setShowNewCollection(false)}
                aria-label="Close"
                className="rounded p-1 text-on-surface-variant hover:bg-surface-container-low"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Collection Name
              </span>
              <input
                type="text"
                required
                value={newCollectionName}
                onChange={(event) => setNewCollectionName(event.target.value)}
                placeholder="e.g., Agentic RAG Evaluation"
                className="rounded border border-outline bg-surface px-3 py-2 text-body-md text-on-surface focus:border-royal-blue focus:outline-none"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewCollection(false)}
                className="rounded border border-outline px-4 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingCollection}
                className="rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-50"
              >
                {isCreatingCollection ? "Creating..." : "Create Collection"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showUploadDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Upload research PDF"
        >
          <div className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-lg">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Upload Research PDF
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowUploadDialog(false);
                  setSelectedFile(null);
                  setUploadResult(null);
                  setUploadError(null);
                }}
                aria-label="Close"
                className="rounded p-1 text-on-surface-variant hover:bg-surface-container-low"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {uploadResult ? (
              <div className="flex flex-col items-center gap-4 p-6 text-center">
                <FileText className="h-10 w-10 text-success" aria-hidden="true" />
                <h3 className="font-title text-title-md text-on-surface">
                  PDF Indexed Successfully
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  <strong>{uploadResult.fileName}</strong> has been processed.
                </p>
                <div className="flex w-full flex-col gap-1 text-left">
                  <span className="text-body-sm text-on-surface-variant">
                    Pages extracted: {uploadResult.pageCount}
                  </span>
                  <span className="text-body-sm text-on-surface-variant">
                    Chunks indexed: {uploadResult.chunkCount}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowUploadDialog(false);
                    setUploadResult(null);
                  }}
                  className="rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-outline bg-surface p-8 text-center">
                  <Upload className="h-8 w-8 text-secondary" aria-hidden="true" />
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.querySelector(
                        'input[type="file"]'
                      ) as HTMLInputElement | null;
                      input?.click();
                    }}
                    disabled={isUploading}
                    className={cn(
                      "flex items-center gap-2 rounded border border-outline bg-surface-container-lowest px-4 py-3 font-label text-label-md text-on-surface hover:bg-surface-container-low disabled:opacity-60",
                      selectedFile && "border-royal-blue bg-royal-blue/10"
                    )}
                  >
                    {selectedFile ? (
                      <>
                        <FileText className="h-4 w-4" aria-hidden="true" />
                        <span>{selectedFile.name}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        <span>Select a scholarly PDF manuscript</span>
                      </>
                    )}
                  </button>
                  <p className="text-body-sm text-on-surface-variant">
                    PDF extraction, chunking, and ChromaDB indexing run
                    automatically after upload.
                  </p>
                </div>

                {uploadError && (
                  <div
                    role="alert"
                    className="rounded bg-error-container p-3 text-body-sm text-on-error-container"
                  >
                    {uploadError}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowUploadDialog(false);
                      setSelectedFile(null);
                      setUploadResult(null);
                      setUploadError(null);
                    }}
                    className="rounded border border-outline px-4 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUpload()}
                    disabled={!selectedFile || isUploading || !token}
                    className={cn(
                      "inline-flex items-center rounded px-4 py-2 font-label text-label-md",
                      selectedFile && !isUploading && token
                        ? "bg-primary text-on-primary hover:bg-secondary"
                        : "bg-surface-container text-on-surface-variant"
                    )}
                  >
                    {isUploading && (
                      <Loader2
                        className="mr-2 h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    {isUploading ? "Indexing..." : "Upload & Index PDF"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}

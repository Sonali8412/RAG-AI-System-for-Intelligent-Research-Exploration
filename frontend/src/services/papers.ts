import { apiFetch } from "@/services/api-client";
import type {
  PaperApiRecord,
  PaperSearchResponse,
  SourceCatalogResponse,
  SourceKey,
} from "@/types/research";

export interface SearchPapersParams {
  query: string;
  sources: SourceKey[];
  yearFrom?: number;
  yearTo?: number;
  author?: string;
  domain?: string;
  openAccessOnly?: boolean;
  sort?: "relevance" | "newest" | "cited";
  limit?: number;
}

export function fetchSourceCatalog(
  signal?: AbortSignal
): Promise<SourceCatalogResponse> {
  return apiFetch<SourceCatalogResponse>("/api/papers/sources", {
    method: "GET",
    signal,
    cache: "no-store",
  });
}

export function searchAcademicPapers(
  params: SearchPapersParams,
  token: string,
  signal?: AbortSignal
): Promise<PaperSearchResponse> {
  const qs = new URLSearchParams();
  qs.set("q", params.query);
  if (params.sources.length > 0) {
    qs.set("sources", params.sources.join(","));
  }
  if (params.yearFrom) qs.set("year_from", String(params.yearFrom));
  if (params.yearTo) qs.set("year_to", String(params.yearTo));
  if (params.author?.trim()) qs.set("author", params.author.trim());
  if (params.domain && params.domain !== "All Domains") {
    qs.set("domain", params.domain);
  }
  if (params.openAccessOnly) qs.set("open_access_only", "true");
  if (params.sort) qs.set("sort", params.sort);
  if (params.limit) qs.set("limit", String(params.limit));

  return apiFetch<PaperSearchResponse>(`/api/papers/search?${qs.toString()}`, {
    method: "GET",
    token,
    signal,
    cache: "no-store",
  });
}

export function fetchPaperById(
  paperId: string,
  token: string,
  signal?: AbortSignal
): Promise<PaperApiRecord> {
  return apiFetch<PaperApiRecord>(`/api/papers/${encodeURIComponent(paperId)}`, {
    method: "GET",
    token,
    signal,
    cache: "no-store",
  });
}

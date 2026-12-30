export type AcademicSource =
  | "Semantic Scholar"
  | "OpenAlex"
  | "arXiv"
  | "Crossref"
  | "PubMed"
  | "Europe PMC"
  | "DOAJ"
  | "OpenAIRE"
  | "PLOS"
  | "DataCite"
  | "CORE"
  | "Uploaded PDF";

export type SourceKey =
  | "semantic_scholar"
  | "openalex"
  | "arxiv"
  | "crossref"
  | "pubmed"
  | "europe_pmc"
  | "doaj"
  | "openaire"
  | "plos"
  | "datacite"
  | "core";

export interface SourceCatalogItem {
  key: SourceKey;
  name: string;
  description: string;
  enabled: boolean;
}

export interface SourceCatalogResponse {
  sources: SourceCatalogItem[];
}

export interface PaperApiRecord {
  paper_id: string;
  title: string;
  abstract: string | null;
  authors: string[];
  publication_year: number | null;
  doi: string | null;
  source: string;
  sources_found: string[];
  pdf_url: string | null;
  access_status: string;
  citation_count: number | null;
  venue: string | null;
  domain: string | null;
  publication_type: string | null;
  external_url: string | null;
}

export interface SourceSearchStatus {
  source: string;
  ok: boolean;
  count: number;
  error?: string | null;
}

export interface PaperSearchResponse {
  query: string;
  total: number;
  cached: boolean;
  source_statuses: SourceSearchStatus[];
  papers: PaperApiRecord[];
}

export interface ResearchPaper {
  id: string;
  title: string;
  authors: string;
  affiliations?: string;
  year: number;
  venue: string;
  domain: string;
  publicationType: "Journal Article" | "Conference Paper" | "Preprint";
  source: AcademicSource;
  doi: string;
  citationsCount: number;
  openAccess: boolean;
  abstract: string;
  tags: string[];
  collectionName?: string;
  pdfIndexed?: boolean;
  sections?: {
    heading: string;
    pages: string;
    content: string;
  }[];
  aiSummary?: {
    pages: string;
    summary: string;
    keyFindings: { page: string; text: string }[];
    contributions: string[];
    limitations: string[];
  };
}

export interface ResearchCollection {
  id: string;
  name: string;
  paperCount: number;
  updatedAt: string;
  accentColor: "secondary" | "tertiary" | "success" | "primary";
}

export interface ResearchNote {
  id: string;
  tag: string;
  tagColor: "cyan" | "tertiary" | "emerald";
  updatedLabel: string;
  linkedPaper: string;
  title: string;
  body: string;
}

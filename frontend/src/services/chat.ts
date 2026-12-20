import { getApiBaseUrl } from "@/services/api-client";
import type { PaperApiRecord } from "@/types/research";

export interface ChatMessage {
  message: string;
  document_ids?: string[];
  top_k?: number;
  conversation_id?: string;
}

export interface Citation {
  citation_id: string;
  document_id: string;
  chunk_id: string;
  page_number: number | null;
  section_name: string | null;
  quote: string;
  label: string;
}

export interface ChatResponse {
  message_id: string;
  conversation_id?: string | null;
  answer: string;
  citations: Citation[];
  evidence_passages: Array<{
    citation_label: string;
    page_number: number | null;
    quote: string;
    document_id: string;
  }>;
  abstained: boolean;
}

export interface SemanticSearchRequest {
  query: string;
  document_ids?: string[];
  top_k?: number;
}

export interface SemanticSearchResult {
  chunk_id: string;
  document_id: string;
  page_number: number | null;
  section_name: string | null;
  chunk_text: string;
  score: number;
}

export interface SemanticSearchResponse {
  query: string;
  results: SemanticSearchResult[];
}

export interface SummarizeRequest {
  document_id: string;
  summary_type?: string;
}

export interface SummarizeResponse {
  document_id: string;
  summary: string;
  sections: Record<string, string>;
  citations: Citation[];
}

export interface ComparisonRequest {
  paper_ids: string[];
}

export interface ComparisonAttribute {
  parameter: string;
  values: Record<string, string>;
}

export interface ComparisonResponse {
  comparison_id: string;
  parameters: ComparisonAttribute[];
  citations: Citation[];
}

export interface Collection {
  collection_id: string;
  user_id: string;
  collection_name: string;
  created_at: string;
  paper_count: number;
}

export interface CollectionCreateRequest {
  name: string;
}

export interface CollectionPaperRequest {
  paper_id: string;
}

export interface CollectionPaperResponse {
  collection_id: string;
  paper_id: string;
  message: string;
}

async function jsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `API request failed (${response.status} ${response.statusText})`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") {
        message = errorData.detail;
      }
    } catch {
      // Keep generic message
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export async function sendChatMessage(
  payload: ChatMessage,
  token: string
): Promise<ChatResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return jsonResponse<ChatResponse>(response);
}

export async function semanticSearch(
  payload: SemanticSearchRequest,
  token: string
): Promise<SemanticSearchResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/search/semantic`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return jsonResponse<SemanticSearchResponse>(response);
}

export async function summarizeDocument(
  documentId: string,
  token: string
): Promise<SummarizeResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(
    `${baseUrl}/api/documents/${encodeURIComponent(documentId)}/summarize`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ document_id: documentId }),
    }
  );
  return jsonResponse<SummarizeResponse>(response);
}

export async function comparePapers(
  payload: ComparisonRequest,
  token: string
): Promise<ComparisonResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/papers/compare`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return jsonResponse<ComparisonResponse>(response);
}

export async function listCollections(
  token: string
): Promise<Collection[]> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/collections`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return jsonResponse<Collection[]>(response);
}

export async function createCollection(
  payload: CollectionCreateRequest,
  token: string
): Promise<Collection> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/collections`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return jsonResponse<Collection>(response);
}

export async function addPaperToCollection(
  collectionId: string,
  payload: CollectionPaperRequest,
  token: string
): Promise<CollectionPaperResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(
    `${baseUrl}/api/collections/${encodeURIComponent(collectionId)}/papers`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );
  return jsonResponse<CollectionPaperResponse>(response);
}

export async function removePaperFromCollection(
  collectionId: string,
  paperId: string,
  token: string
): Promise<CollectionPaperResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(
    `${baseUrl}/api/collections/${encodeURIComponent(collectionId)}/papers/${encodeURIComponent(paperId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return jsonResponse<CollectionPaperResponse>(response);
}

export interface ConversationMessage {
  message_id: string;
  role: string;
  message_content: string;
  created_at: string;
}

export interface Conversation {
  conversation_id: string;
  title: string;
  created_at: string;
  messages: ConversationMessage[];
}

export async function listConversations(
  token: string
): Promise<Conversation[]> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/conversations`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return jsonResponse<Conversation[]>(response);
}

export async function listSavedPapers(
  token: string
): Promise<PaperApiRecord[]> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/papers/saved`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return jsonResponse<PaperApiRecord[]>(response);
}

export async function savePaper(
  paperId: string,
  token: string
): Promise<CollectionPaperResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(
    `${baseUrl}/api/papers/${encodeURIComponent(paperId)}/save`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return jsonResponse<CollectionPaperResponse>(response);
}

export async function unsavePaper(
  paperId: string,
  token: string
): Promise<{ message: string }> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(
    `${baseUrl}/api/papers/${encodeURIComponent(paperId)}/save`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return jsonResponse<{ message: string }>(response);
}

export async function listCollectionPapers(
  collectionId: string,
  token: string
): Promise<PaperApiRecord[]> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(
    `${baseUrl}/api/collections/${encodeURIComponent(collectionId)}/papers`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return jsonResponse<PaperApiRecord[]>(response);
}

import { getApiBaseUrl } from "@/services/api-client";

export interface DocumentUploadResult {
  document_id: string;
  file_path: string;
  processing_status: string;
  chunk_count: number;
  page_count: number;
  uploaded_at: string;
}

export interface DocumentStatus {
  document_id: string;
  processing_status: string;
  chunk_count: number;
  error_message: string | null;
}

export interface DocumentRecord {
  document_id: string;
  paper_id: string | null;
  user_id: string;
  file_path: string;
  processing_status: string;
  uploaded_at: string;
}

export async function uploadDocument(
  file: File,
  token: string
): Promise<DocumentUploadResult> {
  const baseUrl = getApiBaseUrl();
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${baseUrl}/api/documents/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    let message = `Document upload failed (${response.status} ${response.statusText})`;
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

  return (await response.json()) as DocumentUploadResult;
}

export async function getDocumentStatus(
  documentId: string,
  token: string
): Promise<DocumentStatus> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(
    `${baseUrl}/api/documents/${encodeURIComponent(documentId)}/status`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch document status (${response.status} ${response.statusText})`
    );
  }

  return (await response.json()) as DocumentStatus;
}

export async function listMyDocuments(
  token: string
): Promise<DocumentRecord[]> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/documents`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Failed to list documents (${response.status} ${response.statusText})`
    );
  }

  return (await response.json()) as DocumentRecord[];
}

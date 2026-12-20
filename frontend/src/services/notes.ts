import { apiFetch } from "@/services/api-client";

export interface NoteRecord {
  note_id: string;
  user_id: string;
  paper_id: string | null;
  title: string;
  content: string;
  tag: string;
  linked_paper_label: string;
  created_at: string;
  updated_at: string;
}

export interface NoteCreatePayload {
  title: string;
  content: string;
  tag?: string;
  linked_paper_label?: string;
  paper_id?: string | null;
}

export interface NoteUpdatePayload {
  title?: string;
  content?: string;
  tag?: string;
  linked_paper_label?: string;
  paper_id?: string | null;
}

export function listNotes(token: string): Promise<NoteRecord[]> {
  return apiFetch<NoteRecord[]>("/api/notes", {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export function createNote(
  payload: NoteCreatePayload,
  token: string
): Promise<NoteRecord> {
  return apiFetch<NoteRecord>("/api/notes", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function updateNote(
  noteId: string,
  payload: NoteUpdatePayload,
  token: string
): Promise<NoteRecord> {
  return apiFetch<NoteRecord>(`/api/notes/${encodeURIComponent(noteId)}`, {
    method: "PATCH",
    token,
    body: JSON.stringify(payload),
  });
}

export function deleteNote(
  noteId: string,
  token: string
): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(
    `/api/notes/${encodeURIComponent(noteId)}`,
    {
      method: "DELETE",
      token,
    }
  );
}

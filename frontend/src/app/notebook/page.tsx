"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  List,
  Plus,
  Quote,
  Save,
  Search,
  Trash2,
} from "lucide-react";

import { WorkspaceShell } from "@/components/workspace-shell";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import {
  createNote,
  deleteNote,
  listNotes,
  type NoteRecord,
  updateNote,
} from "@/services/notes";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export default function NotebookPage() {
  const { token } = useAuth();
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState("Saved");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    let active = true;
    setIsLoading(true);
    listNotes(token)
      .then((records) => {
        if (!active) return;
        setNotes(records);
        if (records.length > 0) {
          setSelectedId(records[0].note_id);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Unable to load notes."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const activeNote =
    notes.find((n) => n.note_id === selectedId) ?? notes[0] ?? null;

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tag.toLowerCase().includes(q)
    );
  }, [notes, searchQuery]);

  const wordCount = useMemo(() => {
    const trimmed = activeNote?.content.trim() ?? "";
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [activeNote]);

  const updateLocalNote = (patch: Partial<NoteRecord>) => {
    if (!activeNote) return;
    setSavedFeedback("Unsaved edits");
    setNotes((prev) =>
      prev.map((n) => (n.note_id === activeNote.note_id ? { ...n, ...patch } : n))
    );
  };

  const handleCreateNote = async () => {
    if (!token) return;
    setErrorMsg(null);
    setIsSaving(true);
    try {
      const created = await createNote(
        {
          title: "Untitled Research Note",
          content: "",
          tag: "Research Note",
          linked_paper_label: "Unlinked Draft",
        },
        token
      );
      setNotes((prev) => [created, ...prev]);
      setSelectedId(created.note_id);
      setSavedFeedback("Saved");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to create note."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNote = async () => {
    if (!token || !activeNote) return;
    setErrorMsg(null);
    setIsSaving(true);
    try {
      const updated = await updateNote(
        activeNote.note_id,
        {
          title: activeNote.title || "Untitled Research Note",
          content: activeNote.content,
          tag: activeNote.tag,
          linked_paper_label: activeNote.linked_paper_label,
        },
        token
      );
      setNotes((prev) =>
        prev.map((n) => (n.note_id === updated.note_id ? updated : n))
      );
      setSavedFeedback("Saved just now");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save note.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteNote = async () => {
    if (!token || !activeNote) return;
    setErrorMsg(null);
    setIsSaving(true);
    try {
      await deleteNote(activeNote.note_id, token);
      const remaining = notes.filter((n) => n.note_id !== activeNote.note_id);
      setNotes(remaining);
      setSelectedId(remaining[0]?.note_id ?? null);
      setSavedFeedback("Saved");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to delete note."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleInsertCitation = () => {
    if (!activeNote) return;
    updateLocalNote({
      content: `${activeNote.content}\n[Paper Citation — Page #, Section]`,
    });
  };

  return (
    <WorkspaceShell>
      <div className="flex flex-col gap-gutter-lg">
        {/* Header */}
        <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-center">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              My Notebook
            </h1>
            <p className="mt-1 text-body-md text-on-surface-variant">
              Capture literature review notes, hypotheses, and citation-linked
              observations.
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleCreateNote()}
            className="inline-flex w-fit items-center gap-1.5 rounded bg-primary px-3.5 py-2 font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-secondary disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Note</span>
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-md border border-error/30 bg-error-container p-gutter-md text-body-sm text-on-error-container"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Two-Pane Notebook Workspace */}
        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
          {/* Left Pane: Notes List */}
          <aside className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-sm lg:col-span-4">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-[18px] w-[18px] text-on-surface-variant"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes..."
                className="w-full rounded border border-outline bg-surface py-1.5 pl-10 pr-3 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-royal-blue"
              />
            </div>

            {isLoading ? (
              <p className="p-3 text-body-sm text-on-surface-variant">
                Loading your notes...
              </p>
            ) : filteredNotes.length === 0 ? (
              <div className="rounded border border-dashed border-outline p-4 text-center text-body-sm text-on-surface-variant">
                No notes yet. Click &ldquo;New Note&rdquo; to start writing.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredNotes.map((note) => {
                  const isSelected = activeNote?.note_id === note.note_id;
                  return (
                    <button
                      key={note.note_id}
                      type="button"
                      onClick={() => {
                        setSelectedId(note.note_id);
                        setSavedFeedback("Saved");
                      }}
                      className={cn(
                        "flex flex-col gap-1 rounded border p-3 text-left transition-colors duration-state-change",
                        isSelected
                          ? "border-royal-blue bg-secondary-container/30"
                          : "border-outline-variant bg-surface hover:border-outline"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="rounded-full bg-cyan-container px-2 py-0.5 font-label text-label-sm text-on-cyan-container">
                          {note.tag}
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-variant">
                          {formatShortDate(note.updated_at)}
                        </span>
                      </div>
                      <span className="font-title text-title-md text-on-surface">
                        {note.title}
                      </span>
                      <span className="line-clamp-2 text-body-sm text-on-surface-variant">
                        {note.content || "Empty note..."}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Pane: Note Editor */}
          <section className="flex flex-col rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm lg:col-span-8">
            {!activeNote ? (
              <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 p-gutter-xl text-center">
                <p className="font-title text-title-md text-on-surface">
                  No note selected
                </p>
                <p className="text-body-sm text-on-surface-variant">
                  Create a new note to record citation-linked research
                  observations.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCreateNote()}
                  className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Create First Note</span>
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant px-gutter-lg py-gutter-md">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-cyan-container px-2.5 py-0.5 font-label text-label-sm text-on-cyan-container">
                      Linked: {activeNote.linked_paper_label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-container px-2 py-0.5 font-label text-label-sm text-on-emerald-container">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isSaving ? "Saving..." : savedFeedback}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleInsertCitation}
                      className="inline-flex items-center gap-1.5 rounded bg-tertiary-container px-3 py-1.5 font-label text-label-md text-on-tertiary-container transition-colors duration-state-change hover:bg-tertiary hover:text-on-tertiary"
                    >
                      <Quote className="h-4 w-4" aria-hidden="true" />
                      <span>Insert Citation</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleSaveNote()}
                      className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-1.5 font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-secondary disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      <span>Save Note</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleDeleteNote()}
                      aria-label="Delete note"
                      className="inline-flex items-center gap-1.5 rounded border border-outline px-2.5 py-1.5 font-label text-label-md text-on-surface hover:bg-rose-container/50 hover:text-on-rose-container disabled:opacity-60"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Formatting Toolbar */}
                <div className="flex flex-wrap items-center gap-1 border-b border-outline-variant bg-surface-container-low px-gutter-lg py-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateLocalNote({ content: `${activeNote.content}\n## ` })
                    }
                    className="rounded px-2 py-1 font-label text-label-md text-on-surface hover:bg-surface-container-lowest"
                  >
                    H2
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateLocalNote({
                        content: `${activeNote.content}**bold**`,
                      })
                    }
                    className="rounded px-2 py-1 text-label-md font-bold text-on-surface hover:bg-surface-container-lowest"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateLocalNote({
                        content: `${activeNote.content}*italic*`,
                      })
                    }
                    className="rounded px-2 py-1 text-label-md italic text-on-surface hover:bg-surface-container-lowest"
                  >
                    I
                  </button>
                  <button
                    type="button"
                    aria-label="Bullet list"
                    onClick={() =>
                      updateLocalNote({ content: `${activeNote.content}\n- ` })
                    }
                    className="rounded p-1 text-on-surface hover:bg-surface-container-lowest"
                  >
                    <List className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                  <span className="ml-auto font-mono text-mono-sm tabular-nums text-on-surface">
                    {wordCount} words
                  </span>
                </div>

                {/* Editor Body */}
                <div className="flex flex-col gap-gutter-md p-gutter-lg">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) => updateLocalNote({ title: e.target.value })}
                    className="w-full border-0 border-b border-outline-variant bg-transparent pb-2 font-headline text-headline-md text-on-surface focus:border-royal-blue focus:outline-none"
                  />

                  <textarea
                    rows={12}
                    value={activeNote.content}
                    onChange={(e) =>
                      updateLocalNote({ content: e.target.value })
                    }
                    placeholder="Start writing citation-grounded research notes..."
                    className="w-full rounded border border-outline-variant bg-surface p-gutter-md text-body-md leading-relaxed text-on-surface focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                  />
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}

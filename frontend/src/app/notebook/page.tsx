"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  List,
  Plus,
  Quote,
  Save,
  Search,
} from "lucide-react";

import { WorkspaceShell } from "@/components/workspace-shell";
import { SAMPLE_NOTES } from "@/data/research-mock";
import { cn } from "@/lib/utils";
import type { ResearchNote } from "@/types/research";

export default function NotebookPage() {
  const [notes, setNotes] = useState<ResearchNote[]>(SAMPLE_NOTES);
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_NOTES[0].id);
  const [searchQuery, setSearchQuery] = useState("");
  const [savedFeedback, setSavedFeedback] = useState("Saved");

  const activeNote =
    notes.find((n) => n.id === selectedId) ?? notes[0];

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.tag.toLowerCase().includes(q)
    );
  }, [notes, searchQuery]);

  const wordCount = useMemo(() => {
    const trimmed = activeNote?.body.trim() ?? "";
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [activeNote]);

  const updateActiveNote = (patch: Partial<ResearchNote>) => {
    setSavedFeedback("Unsaved edits");
    setNotes((prev) =>
      prev.map((n) => (n.id === activeNote.id ? { ...n, ...patch } : n))
    );
  };

  const handleCreateNote = () => {
    const newNote: ResearchNote = {
      id: `note-${Date.now()}`,
      tag: "Draft",
      tagColor: "cyan",
      updatedLabel: "Just now",
      linkedPaper: "Unlinked Draft",
      title: "Untitled Research Note",
      body: "",
    };
    setNotes((prev) => [newNote, ...prev]);
    setSelectedId(newNote.id);
    setSavedFeedback("New note");
  };

  const handleInsertCitation = () => {
    updateActiveNote({
      body: `${activeNote.body}\n[Asai et al., 2024 — Page 5, Section 2.2]`,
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
            onClick={handleCreateNote}
            className="inline-flex w-fit items-center gap-1.5 rounded bg-primary px-3.5 py-2 font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-secondary"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Note</span>
          </button>
        </div>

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

            <div className="flex flex-col gap-2">
              {filteredNotes.map((note) => {
                const isSelected = note.id === activeNote.id;
                const badgeClass =
                  note.tagColor === "cyan"
                    ? "bg-cyan-container text-on-cyan-container"
                    : note.tagColor === "tertiary"
                    ? "bg-tertiary-container text-on-tertiary-container"
                    : "bg-emerald-container text-on-emerald-container";

                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(note.id);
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
                      <span
                        className={`rounded-full px-2 py-0.5 font-label text-label-sm ${badgeClass}`}
                      >
                        {note.tag}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        {note.updatedLabel}
                      </span>
                    </div>
                    <span className="font-title text-title-md text-on-surface">
                      {note.title}
                    </span>
                    <span className="line-clamp-2 text-body-sm text-on-surface-variant">
                      {note.body || "Empty note..."}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Pane: Note Editor */}
          <section className="flex flex-col rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant px-gutter-lg py-gutter-md">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-cyan-container px-2.5 py-0.5 font-label text-label-sm text-on-cyan-container">
                  Linked: {activeNote.linkedPaper}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-container px-2 py-0.5 font-label text-label-sm text-on-emerald-container">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{savedFeedback}</span>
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
                  onClick={() => setSavedFeedback("Saved just now")}
                  className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-1.5 font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-secondary"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Save Note</span>
                </button>
              </div>
            </div>

            {/* Formatting Toolbar */}
            <div className="flex flex-wrap items-center gap-1 border-b border-outline-variant bg-surface-container-low px-gutter-lg py-2">
              <button
                type="button"
                onClick={() =>
                  updateActiveNote({ body: `${activeNote.body}\n## ` })
                }
                className="rounded px-2 py-1 font-label text-label-md text-on-surface hover:bg-surface-container-lowest"
              >
                H2
              </button>
              <button
                type="button"
                onClick={() =>
                  updateActiveNote({ body: `${activeNote.body}**bold**` })
                }
                className="rounded px-2 py-1 text-label-md font-bold text-on-surface hover:bg-surface-container-lowest"
              >
                B
              </button>
              <button
                type="button"
                onClick={() =>
                  updateActiveNote({ body: `${activeNote.body}*italic*` })
                }
                className="rounded px-2 py-1 text-label-md italic text-on-surface hover:bg-surface-container-lowest"
              >
                I
              </button>
              <button
                type="button"
                aria-label="Bullet list"
                onClick={() =>
                  updateActiveNote({ body: `${activeNote.body}\n- ` })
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
                onChange={(e) => updateActiveNote({ title: e.target.value })}
                className="w-full border-0 border-b border-outline-variant bg-transparent pb-2 font-headline text-headline-md text-on-surface focus:border-royal-blue focus:outline-none"
              />

              <textarea
                rows={12}
                value={activeNote.body}
                onChange={(e) => updateActiveNote({ body: e.target.value })}
                placeholder="Start writing citation-grounded research notes..."
                className="w-full rounded border border-outline-variant bg-surface p-gutter-md text-body-md leading-relaxed text-on-surface focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
              />
            </div>
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}

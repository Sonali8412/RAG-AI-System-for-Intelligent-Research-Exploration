"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Eraser,
  FileText,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";

import { WorkspaceShell } from "@/components/workspace-shell";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { sendChatMessage } from "@/services/chat";
import type { Citation } from "@/services/chat";
import { listMyDocuments } from "@/services/documents";
import type { DocumentRecord } from "@/services/documents";

interface ChatTurn {
  id: string;
  userPrompt: string;
  answer: string;
  citations: Citation[];
  abstained: boolean;
}

const SUGGESTED_PROMPTS = [
  "Explain the methodology of this paper.",
  "What are the key findings?",
  "What limitations did the authors identify?",
  "Compare the approaches used in these documents.",
  "Explain this research in simple language.",
];

function documentLabel(document: DocumentRecord): string {
  return document.file_path.split(/[\\/]/).pop() ?? "Research document";
}

function formatReadableText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/([.,:;!?])(?=[A-Za-z0-9])/g, "$1 ")
    .replace(/([)\]])(?=[A-Za-z0-9])/g, "$1 ")
    .replace(/([A-Za-z0-9])(?=[(])/g, "$1 ")
    .replace(/(^|\s)([-*])(?=[A-Za-z0-9])/gm, "$1$2 ")
    .replace(/(^|\s)(\d+\.)(?=[A-Za-z0-9])/gm, "$1$2 ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();
}

export default function AssistantPage() {
  const { token } = useAuth();
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [composerValue, setComposerValue] = useState("");
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [isSending, setIsSending] = useState(false);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setIsLoadingDocuments(false);
      return;
    }

    const controller = new AbortController();
    setIsLoadingDocuments(true);
    listMyDocuments(token)
      .then((records) => {
        if (controller.signal.aborted) return;
        const readyDocuments = records.filter(
          (document) => document.processing_status === "completed"
        );
        setDocuments(readyDocuments);
        setSelectedIds((previous) =>
          previous.length > 0
            ? previous
            : readyDocuments.slice(0, 3).map((document) => document.document_id)
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setSendError(
            error instanceof Error
              ? error.message
              : "Unable to load indexed research documents."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingDocuments(false);
      });

    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prompt = params.get("prompt");
    const requestedDocumentId = params.get("document_id");
    if (prompt) setComposerValue(prompt);
    if (requestedDocumentId) {
      setSelectedIds((previous) =>
        previous.includes(requestedDocumentId)
          ? previous
          : [requestedDocumentId, ...previous]
      );
    }
  }, []);

  const toggleDocument = (id: string) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const handleSend = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      const trimmed = composerValue.trim();
      if (!trimmed) return;
      if (!token) {
        setSendError("Please sign in to ask questions.");
        return;
      }
      if (selectedIds.length === 0) {
        setSendError("Select at least one indexed PDF to ground your question.");
        return;
      }

      setIsSending(true);
      setSendError(null);

      const optimisticTurn: ChatTurn = {
        id: `turn-${Date.now()}`,
        userPrompt: trimmed,
        answer: "",
        citations: [],
        abstained: false,
      };
      setTurns((previous) => [...previous, optimisticTurn]);
      setComposerValue("");

      try {
        const response = await sendChatMessage(
          {
            message: trimmed,
            document_ids: selectedIds,
            top_k: 5,
            conversation_id: conversationId,
          },
          token
        );
        setConversationId(response.conversation_id ?? undefined);
        setTurns((previous) =>
          previous.map((turn) =>
            turn.id === optimisticTurn.id
              ? {
                  ...turn,
                  answer: response.answer || "No answer generated.",
                  citations: response.citations,
                  abstained: response.abstained,
                }
              : turn
          )
        );
      } catch (error) {
        setSendError(
          error instanceof Error ? error.message : "Failed to get a response."
        );
        setTurns((previous) =>
          previous.filter((turn) => turn.id !== optimisticTurn.id)
        );
      } finally {
        setIsSending(false);
      }
    },
    [composerValue, conversationId, selectedIds, token]
  );

  const clearConversation = () => {
    setTurns([]);
    setConversationId(undefined);
  };

  return (
    <WorkspaceShell>
      <div className="flex flex-col gap-gutter-md">
        <div className="flex flex-col justify-between gap-gutter-sm md:flex-row md:items-center">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              AI Research Assistant
            </h1>
            <p className="text-body-md text-on-surface-variant">
              Ask questions grounded in your indexed research documents.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Link
              href="/library"
              className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-lowest px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Upload PDF</span>
            </Link>
            <button
              type="button"
              onClick={clearConversation}
              className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-lowest px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
              <span>New Conversation</span>
            </button>
          </div>
        </div>

        {sendError && (
          <div
            role="alert"
            className="rounded bg-error-container p-3 text-body-sm text-on-error-container"
          >
            {sendError}
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-gutter-md lg:grid-cols-12">
          <aside className="flex flex-col gap-gutter-lg rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-sm lg:col-span-3">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-on-surface">
                  Indexed Documents ({selectedIds.length})
                </h2>
                <Link
                  href="/library"
                  className="font-label text-label-md text-secondary hover:underline"
                >
                  + Add from Library
                </Link>
              </div>

              {isLoadingDocuments && (
                <p className="text-body-sm text-on-surface-variant">
                  Loading indexed documents...
                </p>
              )}

              {!isLoadingDocuments && documents.length === 0 && (
                <p className="text-body-sm text-on-surface-variant">
                  No indexed PDFs yet. Upload a paper in the library to begin.
                </p>
              )}

              {documents.map((document) => {
                const checked = selectedIds.includes(document.document_id);
                return (
                  <label
                    key={document.document_id}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded border p-2.5",
                      checked
                        ? "border-royal-blue bg-primary-container/40"
                        : "border-outline-variant bg-surface"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDocument(document.document_id)}
                      className="mt-0.5 rounded border-outline text-primary focus:ring-royal-blue"
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate font-label text-label-md text-on-surface">
                        {documentLabel(document)}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        {document.processing_status}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </aside>

          <section className="flex flex-col rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between border-b border-outline-variant px-gutter-lg py-3">
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-tertiary">
                <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                <span>Grounded in {selectedIds.length} Selected Documents</span>
              </span>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                Strict Citation Mode
              </span>
            </div>

            <div className="flex max-h-[560px] flex-col gap-gutter-lg overflow-y-auto p-gutter-lg">
              {turns.length === 0 ? (
                <div className="rounded-md border border-dashed border-outline bg-surface p-gutter-lg text-center text-body-sm text-on-surface-variant">
                  Select indexed documents and ask a question.
                </div>
              ) : (
                turns.map((turn) => (
                  <React.Fragment key={turn.id}>
                    <div className="flex justify-end">
                      <div className="max-w-md rounded-md bg-primary px-gutter-md py-3 text-on-primary">
                        <p className="text-body-md">{turn.userPrompt}</p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface p-gutter-md">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-label text-label-md font-semibold text-tertiary">
                          <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
                          <span>
                            {turn.abstained ? "Insufficient Evidence" : "AI Explanation"}
                          </span>
                        </span>
                        {turn.citations.length > 0 && (
                          <span className="rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                            {turn.citations.length} Verified Citations
                          </span>
                        )}
                      </div>

                      <div className="text-body-md leading-relaxed text-on-surface">
                        {formatReadableText(turn.answer)
                          .split(/\n{2,}/)
                          .map((paragraph) => paragraph.trim())
                          .filter(Boolean)
                          .map((paragraph, index) => (
                            <p key={index} className="mb-3 whitespace-pre-wrap break-words last:mb-0">
                              {paragraph}
                            </p>
                          ))}
                      </div>

                      {turn.citations.length > 0 && (
                        <div className="mt-2 rounded border border-outline-variant bg-surface-container-lowest p-3">
                          <p className="mb-1 font-label text-label-sm text-on-surface-variant">
                            Supporting Evidence
                          </p>
                          <ul className="space-y-2 text-body-sm text-on-surface-variant">
                            {turn.citations.map((citation) => (
                              <li key={citation.citation_id} className="rounded border border-outline-variant bg-surface p-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-mono-xs text-secondary">
                                    {citation.label}
                                  </span>
                                  {citation.page_number != null && (
                                    <span className="text-label-sm text-on-surface-variant">
                                      Page {citation.page_number}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 whitespace-pre-wrap break-words italic leading-relaxed">
                                  {formatReadableText(citation.quote)}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                ))
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="flex flex-col gap-gutter-sm border-t border-outline-variant bg-surface-container-lowest p-gutter-md"
            >
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setComposerValue(prompt)}
                    disabled={!token || selectedIds.length === 0}
                    className={cn(
                      "rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-label-sm",
                      !token || selectedIds.length === 0
                        ? "text-on-surface-variant opacity-50"
                        : "text-on-surface hover:border-royal-blue"
                    )}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={composerValue}
                  onChange={(event) => setComposerValue(event.target.value)}
                  placeholder={
                    selectedIds.length === 0
                      ? "Select a document first..."
                      : "Ask a question grounded in your documents..."
                  }
                  disabled={!token || selectedIds.length === 0}
                  className={cn(
                    "flex-1 rounded border border-outline bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20",
                    !token || selectedIds.length === 0 ? "opacity-50" : ""
                  )}
                />
                <button
                  type="submit"
                  disabled={isSending || !token || selectedIds.length === 0}
                  className={cn(
                    "inline-flex items-center justify-center rounded px-4 py-2 font-label text-label-lg transition-colors disabled:opacity-60",
                    isSending || !token || selectedIds.length === 0
                      ? "bg-surface-container text-on-surface-variant"
                      : "bg-primary text-on-primary hover:bg-secondary"
                  )}
                >
                  {isSending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  {isSending ? "Thinking..." : "Send"}
                </button>
              </div>
            </form>
          </section>

          <aside className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-sm lg:col-span-4">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-title text-title-md text-on-surface">
                Retrieved Evidence
              </h2>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {turns.length > 0 ? turns[turns.length - 1].citations.length : 0} Passages
              </span>
            </div>

            {turns.length > 0 && turns[turns.length - 1].citations.length > 0 ? (
              <div className="flex flex-col gap-2">
                {turns[turns.length - 1].citations.map((citation) => (
                  <div
                    key={citation.citation_id}
                    className="flex flex-col gap-2 rounded border border-outline-variant bg-surface p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-tertiary-container px-2 py-0.5 font-mono text-mono-sm text-on-tertiary-container">
                        {citation.label}
                      </span>
                      {citation.page_number != null && (
                        <span className="font-mono text-mono-sm text-success">
                          Page {citation.page_number}
                        </span>
                      )}
                    </div>
                    <blockquote className="whitespace-pre-wrap break-words border-l-2 border-soft-violet pl-2.5 text-body-sm italic leading-relaxed text-on-surface-variant">
                      {formatReadableText(citation.quote)}
                    </blockquote>
                    <Link
                      href="/library"
                      className="inline-flex items-center gap-1 font-label text-label-sm text-secondary hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Open in Library
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-outline bg-surface p-gutter-lg text-center text-body-sm text-on-surface-variant">
                Send a question to see retrieved evidence passages.
              </div>
            )}
          </aside>
        </div>
      </div>
    </WorkspaceShell>
  );
}

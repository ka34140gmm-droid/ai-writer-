import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  FileText,
  Mail,
  PenLine,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import type { EmailMessage, MessageStatus } from "../types";
import { countWords, formatShortDate } from "../utils/placeholders";

interface PreviousMessagesProps {
  messages: EmailMessage[];
  onOpenInWriter: (message: EmailMessage) => void;
  onDeleteMessage: (id: string) => void;
  onClearAll: () => void;
  onMarkSent: (id: string) => void;
  onGoToWriter: () => void;
}

type StatusFilter = "all" | MessageStatus;

export function PreviousMessages({
  messages,
  onOpenInWriter,
  onDeleteMessage,
  onClearAll,
  onMarkSent,
  onGoToWriter,
}: PreviousMessagesProps) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(messages[0]?.id ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showOriginalDiff, setShowOriginalDiff] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      const matchesStatus = filter === "all" || m.status === filter;
      const matchesQuery =
        !q ||
        m.subject.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q) ||
        m.recipientName.toLowerCase().includes(q) ||
        m.recipientType.toLowerCase().includes(q) ||
        m.purpose.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [messages, filter, search]);

  const activeMessage = useMemo(() => {
    return (
      filteredMessages.find((m) => m.id === selectedId) ??
      filteredMessages[0] ??
      null
    );
  }, [filteredMessages, selectedId]);

  const handleCopy = async (msg: EmailMessage) => {
    const text = `Subject: ${msg.subject}\n\n${msg.body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((curr) => (curr === msg.id ? null : curr)), 2000);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  const renderStatusLabel = (msg: EmailMessage) => {
    if (msg.status === "sent") {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <Send className="w-3 h-3" />
          <span>Sent</span>
        </span>
      );
    }
    if (msg.wasEditedByUser || msg.status === "edited") {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
          <PenLine className="w-3 h-3" />
          <span>Edited</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
        <FileText className="w-3 h-3" />
        <span>AI Draft</span>
      </span>
    );
  };

  return (
    <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
            Previous Messages
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
            Every email you generated, corrected, or sent is saved here so you can review, reuse, or edit it anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search past emails..."
              aria-label="Search previous messages"
              className="w-full pl-10 pr-4 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {messages.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="px-3.5 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-red-700 dark:hover:text-red-400 border border-zinc-200 dark:border-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              Clear History
            </button>
          )}

          {confirmClearAll && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClearAll(false);
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                Confirm Clear All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-2">
        {(
          [
            { id: "all", label: "All Messages" },
            { id: "draft", label: "AI Drafts" },
            { id: "edited", label: "Edited by You" },
            { id: "sent", label: "Sent" },
          ] as Array<{ id: StatusFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
              filter === tab.id
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Empty State */}
      {messages.length === 0 ? (
        <div className="mt-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center">
          <Mail className="w-8 h-8 text-zinc-400 mx-auto" />
          <h2 className="mt-4 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            No previous messages yet
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
            Once you generate an email in AI Writer, it automatically appears here so you can revisit, edit mistakes, or resend it.
          </p>
          <button
            type="button"
            onClick={onGoToWriter}
            className="mt-5 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            Write Your First Email
          </button>
        </div>
      ) : filteredMessages.length === 0 ? (
        <div className="mt-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            No messages match this filter
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setSearch("");
            }}
            className="mt-3 px-4 py-2 text-xs font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        /* Split Master-Detail View */
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Message List */}
          <div className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden divide-y divide-zinc-200 dark:divide-zinc-800">
            {filteredMessages.map((msg) => {
              const isSelected = activeMessage?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(msg.id);
                    setShowOriginalDiff(false);
                  }}
                  className={`w-full text-left p-4 transition-colors cursor-pointer block ${
                    isSelected
                      ? "bg-blue-50/70 dark:bg-blue-950/30"
                      : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {msg.recipientName ? `${msg.recipientName} (${msg.recipientType})` : msg.recipientType}
                      {" · "}
                      {msg.purpose}
                    </span>
                    {renderStatusLabel(msg)}
                  </div>

                  <p className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {msg.subject || "(Untitled Subject)"}
                  </p>

                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                    {msg.body}
                  </p>

                  <div className="mt-2.5 flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-500 font-mono-tabular">
                    <span>{formatShortDate(msg.updatedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.tone}</span>
                    <span aria-hidden="true">·</span>
                    <span>{countWords(msg.body)} words</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail Preview Pane */}
          {activeMessage && (
            <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    {renderStatusLabel(activeMessage)}
                    <span aria-hidden="true">·</span>
                    <span>{activeMessage.purpose}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeMessage.tone} tone</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      Updated {formatShortDate(activeMessage.updatedAt)}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
                    {activeMessage.subject}
                  </h2>

                  {(activeMessage.recipientName || activeMessage.recipientEmail) && (
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      To:{" "}
                      <span className="text-zinc-900 dark:text-zinc-200">
                        {activeMessage.recipientName}
                        {activeMessage.recipientEmail ? ` <${activeMessage.recipientEmail}>` : ""}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenInWriter(activeMessage)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Open & Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(activeMessage)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    {copiedId === activeMessage.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Toggle to compare user edits vs original AI message */}
              {activeMessage.wasEditedByUser && activeMessage.originalAiBody && (
                <div className="mt-4 flex items-center justify-between gap-4 py-2 px-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg">
                  <span className="text-xs text-zinc-600 dark:text-zinc-400">
                    You corrected this message after AI wrote it.
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowOriginalDiff((prev) => !prev)}
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showOriginalDiff ? "Show Your Final Version" : "View Original AI Draft"}
                  </button>
                </div>
              )}

              {/* Message Body */}
              <div className="mt-6">
                {showOriginalDiff ? (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Original AI Subject: {activeMessage.originalAiSubject}
                    </p>
                    <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-5">
                      {activeMessage.originalAiBody}
                    </div>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-800 dark:text-zinc-200">
                    {activeMessage.body}
                  </div>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="mt-8 pt-5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={`mailto:${encodeURIComponent(activeMessage.recipientEmail || "")}?subject=${encodeURIComponent(
                      activeMessage.subject
                    )}&body=${encodeURIComponent(activeMessage.body)}`}
                    onClick={() => onMarkSent(activeMessage.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Open in Mail App</span>
                  </a>

                  {activeMessage.status !== "sent" && (
                    <button
                      type="button"
                      onClick={() => onMarkSent(activeMessage.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark as Sent</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onDeleteMessage(activeMessage.id);
                    setSelectedId(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

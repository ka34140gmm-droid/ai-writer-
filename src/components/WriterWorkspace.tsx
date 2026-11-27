import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Loader2,
  Redo2,
  RefreshCw,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Undo2,
  Wand2,
} from "lucide-react";
import {
  EMAIL_LENGTHS,
  EMAIL_PURPOSES,
  EMAIL_TONES,
  QUICK_POINTS,
  RECIPIENT_TYPES,
  SCENARIO_PRESETS,
} from "../data/presets";
import type {
  EmailConfig,
  EmailMessage,
  RefineAction,
  ScenarioPreset,
} from "../types";
import {
  countWords,
  extractPlaceholders,
  formatShortDate,
  replacePlaceholderInText,
} from "../utils/placeholders";

interface DraftSnapshot {
  subject: string;
  body: string;
}

interface WriterWorkspaceProps {
  config: EmailConfig;
  onChangeConfig: (next: EmailConfig) => void;
  activeMessage: EmailMessage | null;
  onUpdateDraftFields: (updates: {
    subject?: string;
    body?: string;
    recipientName?: string;
    recipientEmail?: string;
  }) => void;
  onGenerateEmail: (overrideConfig?: EmailConfig) => Promise<void>;
  onRefineEmail: (action: RefineAction) => Promise<string[]>;
  onMarkSent: (id: string) => void;
  onResetToOriginalAi: () => void;
  undoStack: DraftSnapshot[];
  redoStack: DraftSnapshot[];
  onUndo: () => void;
  onRedo: () => void;
  isGenerating: boolean;
  isRefining: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  recentMessages: EmailMessage[];
  onOpenMessage: (msg: EmailMessage) => void;
  onViewAllHistory: () => void;
  onViewAllScenarios: () => void;
}

export function WriterWorkspace({
  config,
  onChangeConfig,
  activeMessage,
  onUpdateDraftFields,
  onGenerateEmail,
  onRefineEmail,
  onMarkSent,
  onResetToOriginalAi,
  undoStack,
  redoStack,
  onUndo,
  onRedo,
  isGenerating,
  isRefining,
  errorMessage,
  onDismissError,
  recentMessages,
  onOpenMessage,
  onViewAllHistory,
  onViewAllScenarios,
}: WriterWorkspaceProps) {
  const [showOptionalInputs, setShowOptionalInputs] = useState(false);
  const [placeholderInputs, setPlaceholderInputs] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [refineChanges, setRefineChanges] = useState<string[]>([]);

  const toggleQuickPoint = (point: string) => {
    const exists = config.quickPoints.includes(point);
    const nextPoints = exists
      ? config.quickPoints.filter((p) => p !== point)
      : [...config.quickPoints, point];
    onChangeConfig({ ...config, quickPoints: nextPoints });
  };

  const handleApplyStarter = async (preset: ScenarioPreset) => {
    const nextConfig: EmailConfig = {
      ...config,
      recipientType: preset.config.recipientType,
      purpose: preset.config.purpose,
      tone: preset.config.tone,
      length: preset.config.length,
      quickPoints: preset.config.quickPoints,
    };
    onChangeConfig(nextConfig);
    setRefineChanges([]);
    await onGenerateEmail(nextConfig);
  };

  const handleGenerateClick = async () => {
    setRefineChanges([]);
    setPlaceholderInputs({});
    await onGenerateEmail();
  };

  const handleRefineClick = async (action: RefineAction) => {
    const changes = await onRefineEmail(action);
    setRefineChanges(changes);
  };

  const placeholders = activeMessage
    ? extractPlaceholders(activeMessage.subject, activeMessage.body)
    : [];

  const handleApplyPlaceholders = () => {
    if (!activeMessage) return;
    let nextSubject = activeMessage.subject;
    let nextBody = activeMessage.body;
    const appliedTokens: string[] = [];

    for (const token of placeholders) {
      const replacement = placeholderInputs[token];
      if (replacement && replacement.trim()) {
        nextSubject = replacePlaceholderInText(nextSubject, token, replacement);
        nextBody = replacePlaceholderInText(nextBody, token, replacement);
        appliedTokens.push(token);
      }
    }

    if (appliedTokens.length > 0) {
      onUpdateDraftFields({ subject: nextSubject, body: nextBody });
      setPlaceholderInputs((prev) => {
        const next = { ...prev };
        for (const t of appliedTokens) delete next[t];
        return next;
      });
    }
  };

  const handleCopyEmail = async () => {
    if (!activeMessage) return;
    const text = `Subject: ${activeMessage.subject}\n\n${activeMessage.body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be restricted in some environments
    }
  };

  const handleSaveSent = () => {
    if (!activeMessage) return;
    onMarkSent(activeMessage.id);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const wordCount = activeMessage ? countWords(activeMessage.body) : 0;

  return (
    <main className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Intro Heading Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
            Write complete emails without typing
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
            Select who you are writing to and what you need. Review the AI draft and easily fix any mistake before sending.
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={onViewAllScenarios}
            className="text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse all scenarios
          </button>
          {recentMessages.length > 0 && (
            <button
              type="button"
              onClick={onViewAllHistory}
              className="text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Previous messages ({recentMessages.length})
            </button>
          )}
        </div>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Rail: Guided Zero-Typing Selections */}
        <section
          aria-label="Email selections"
          className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 sm:p-6 space-y-6"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              <span>1. Select Options</span>
            </h2>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              No writing needed
            </span>
          </div>

          {/* Recipient Type */}
          <div>
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2.5">
              Who is this email for?
            </p>
            <div className="flex flex-wrap gap-2">
              {RECIPIENT_TYPES.map((type) => {
                const selected = config.recipientType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, recipientType: type })}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                      selected
                        ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100"
                        : "bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Purpose */}
          <div>
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2.5">
              What is the email about?
            </p>
            <div className="flex flex-wrap gap-2">
              {EMAIL_PURPOSES.map((purpose) => {
                const selected = config.purpose === purpose;
                return (
                  <button
                    key={purpose}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, purpose })}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                      selected
                        ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100"
                        : "bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                    }`}
                  >
                    {purpose}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tone & Length */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                Tone
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {EMAIL_TONES.map((tone) => {
                  const selected = config.tone === tone;
                  return (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, tone })}
                      className={`px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer min-h-[38px] ${
                        selected
                          ? "bg-blue-700 text-white border-blue-700 dark:bg-blue-600 dark:border-blue-600"
                          : "bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      {tone}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                Length
              </p>
              <div className="flex flex-col gap-1.5">
                {EMAIL_LENGTHS.map((len) => {
                  const selected = config.length === len;
                  return (
                    <button
                      key={len}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, length: len })}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer text-left min-h-[38px] ${
                        selected
                          ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100"
                          : "bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      {len}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Points */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Points to include (tap any)
              </p>
              {config.quickPoints.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeConfig({ ...config, quickPoints: [] })}
                  className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_POINTS.map((point) => {
                const selected = config.quickPoints.includes(point);
                return (
                  <button
                    key={point}
                    type="button"
                    onClick={() => toggleQuickPoint(point)}
                    className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap cursor-pointer min-h-[34px] ${
                      selected
                        ? "bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-800 font-medium"
                        : "bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    {point}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Names / Extra Note Disclosure */}
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setShowOptionalInputs((prev) => !prev)}
              className="w-full flex items-center justify-between py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              <span>Add names or extra note (optional)</span>
              {showOptionalInputs ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showOptionalInputs && (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="recipient-name"
                      className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1"
                    >
                      Recipient Name
                    </label>
                    <input
                      id="recipient-name"
                      type="text"
                      value={config.recipientName}
                      onChange={(e) =>
                        onChangeConfig({ ...config, recipientName: e.target.value })
                      }
                      placeholder="e.g. Alex"
                      className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sender-name"
                      className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1"
                    >
                      Your Name
                    </label>
                    <input
                      id="sender-name"
                      type="text"
                      value={config.senderName}
                      onChange={(e) =>
                        onChangeConfig({ ...config, senderName: e.target.value })
                      }
                      placeholder="e.g. Jordan"
                      className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="extra-note"
                    className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1"
                  >
                    Extra detail (optional)
                  </label>
                  <textarea
                    id="extra-note"
                    rows={2}
                    value={config.extraNote}
                    onChange={(e) =>
                      onChangeConfig({ ...config, extraNote: e.target.value })
                    }
                    placeholder="Leave blank if you don't want to type anything..."
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Generate CTA */}
          <button
            type="button"
            disabled={isGenerating || isRefining}
            onClick={handleGenerateClick}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[46px]"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Writing Your Email...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>{activeMessage ? "Write Fresh Draft" : "Write Email with AI"}</span>
              </>
            )}
          </button>
        </section>

        {/* Right Workspace: Draft Review, Mistake Correction & Sending */}
        <section
          aria-label="Email draft and mistake correction"
          className="lg:col-span-7 space-y-6"
        >
          {errorMessage && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-sm text-red-800 dark:text-red-300"
            >
              <div className="flex items-start gap-2.5 flex-1 min-w-[200px]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  disabled={isGenerating || isRefining}
                  onClick={handleGenerateClick}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500 disabled:opacity-60 rounded-md cursor-pointer whitespace-nowrap"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={onDismissError}
                  className="text-xs font-medium underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {!activeMessage ? (
            /* Empty / Instant Starter State */
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-10">
              <div className="max-w-lg">
                <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                  2. Review & Correct Any Mistake
                </h2>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Click <strong className="font-semibold text-zinc-900 dark:text-zinc-200">Write Email with AI</strong> on the left, or tap one of the quick starters below. Once generated, you can edit any word or let AI fix mistakes with one click.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SCENARIO_PRESETS.slice(0, 3).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => handleApplyStarter(preset)}
                    className="text-left p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:border-blue-500 dark:hover:border-blue-500 rounded-xl transition-colors cursor-pointer group"
                  >
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {preset.config.recipientType} · {preset.config.tone}
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {preset.title}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                      <span>Write now</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Active Editable Email Canvas */
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              {/* Top Draft Header Strip */}
              <div className="px-5 sm:px-6 py-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                  {activeMessage.status === "sent" ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Saved as Sent</span>
                    </span>
                  ) : activeMessage.wasEditedByUser ? (
                    <span className="inline-flex items-center gap-1 font-medium text-blue-700 dark:text-blue-400">
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edited by you</span>
                    </span>
                  ) : (
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      AI Draft Ready
                    </span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{activeMessage.purpose}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{wordCount} words</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={undoStack.length === 0}
                    onClick={onUndo}
                    title="Undo last edit"
                    aria-label="Undo last edit"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer min-h-[34px]"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Undo</span>
                  </button>
                  <button
                    type="button"
                    disabled={redoStack.length === 0}
                    onClick={onRedo}
                    title="Redo edit"
                    aria-label="Redo edit"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer min-h-[34px]"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Redo</span>
                  </button>
                  {activeMessage.wasEditedByUser && (
                    <button
                      type="button"
                      onClick={onResetToOriginalAi}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap min-h-[34px]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Original AI</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Placeholder Quick-Fix Helper (when AI leaves [Name] or [Date] tokens) */}
              {placeholders.length > 0 && (
                <div className="px-5 sm:px-6 py-4 bg-amber-50/70 dark:bg-amber-950/25 border-b border-amber-200/80 dark:border-amber-900/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-300">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>
                        Fill in {placeholders.length} placeholder
                        {placeholders.length > 1 ? "s" : ""} before sending, or edit directly below:
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-end gap-2.5">
                    {placeholders.map((token) => (
                      <div key={token} className="flex-1 min-w-[160px] max-w-[230px]">
                        <label className="block text-[11px] font-mono-tabular text-amber-900/80 dark:text-amber-300/90 mb-1">
                          {token}
                        </label>
                        <input
                          type="text"
                          value={placeholderInputs[token] ?? ""}
                          onChange={(e) =>
                            setPlaceholderInputs((prev) => ({
                              ...prev,
                              [token]: e.target.value,
                            }))
                          }
                          placeholder={`Replace ${token}`}
                          className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-800 rounded-md text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleApplyPlaceholders}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-amber-700 hover:bg-amber-800 rounded-md whitespace-nowrap cursor-pointer min-h-[34px]"
                    >
                      Apply Fill-Ins
                    </button>
                  </div>
                </div>
              )}

              {/* AI Correction Summary (after clicking Fix Mistakes / Polish) */}
              {refineChanges.length > 0 && (
                <div className="px-5 sm:px-6 py-3 bg-emerald-50/70 dark:bg-emerald-950/25 border-b border-emerald-200 dark:border-emerald-900/50 flex items-start justify-between gap-3">
                  <div className="text-xs text-emerald-900 dark:text-emerald-300">
                    <span className="font-semibold">Updated by AI:</span>{" "}
                    {refineChanges.join(" · ")}
                  </div>
                  <button
                    type="button"
                    onClick={() => setRefineChanges([])}
                    className="text-xs text-emerald-800 dark:text-emerald-400 underline shrink-0 cursor-pointer"
                  >
                    Hide
                  </button>
                </div>
              )}

              {/* Direct Inline Editable Email Fields */}
              <div className="p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pb-3 border-b border-zinc-100 dark:border-zinc-800">
                  <label
                    htmlFor="draft-to-email"
                    className="sm:col-span-2 text-xs font-medium text-zinc-500 dark:text-zinc-400"
                  >
                    To (Email)
                  </label>
                  <input
                    id="draft-to-email"
                    type="email"
                    value={activeMessage.recipientEmail}
                    onChange={(e) =>
                      onUpdateDraftFields({ recipientEmail: e.target.value })
                    }
                    placeholder="Optional recipient email address..."
                    className="sm:col-span-10 w-full text-sm bg-transparent text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pb-3 border-b border-zinc-100 dark:border-zinc-800">
                  <label
                    htmlFor="draft-subject"
                    className="sm:col-span-2 text-xs font-medium text-zinc-500 dark:text-zinc-400"
                  >
                    Subject
                  </label>
                  <input
                    id="draft-subject"
                    type="text"
                    value={activeMessage.subject}
                    onChange={(e) =>
                      onUpdateDraftFields({ subject: e.target.value })
                    }
                    placeholder="Subject line..."
                    className="sm:col-span-10 w-full text-sm sm:text-base font-semibold bg-transparent text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="draft-body"
                      className="text-xs font-medium text-zinc-500 dark:text-zinc-400"
                    >
                      Message (click anywhere to correct mistakes before sending)
                    </label>
                  </div>
                  <textarea
                    id="draft-body"
                    rows={13}
                    value={activeMessage.body}
                    onChange={(e) => onUpdateDraftFields({ body: e.target.value })}
                    className="w-full text-[15px] sm:text-base leading-relaxed bg-zinc-50/50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                  />
                </div>

                {/* One-Tap AI Mistake Fix & Adjustment Controls */}
                <div className="pt-2">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2.5">
                    One-tap mistake fix & adjustments:
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isRefining || isGenerating}
                      onClick={() => handleRefineClick("fix_mistakes")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
                    >
                      {isRefining ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>Fix Mistakes & Grammar</span>
                    </button>

                    {(
                      [
                        { id: "shorten", label: "Shorten" },
                        { id: "more_polite", label: "More Polite" },
                        { id: "more_direct", label: "More Direct" },
                        { id: "more_formal", label: "More Formal" },
                        { id: "expand", label: "Add Detail" },
                      ] as Array<{ id: RefineAction; label: string }>
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isRefining || isGenerating}
                        onClick={() => handleRefineClick(item.id)}
                        className="px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Send / Copy / Save Bar */}
              <div className="px-5 sm:px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-zinc-600 dark:text-zinc-400">
                  {placeholders.length > 0
                    ? `${placeholders.length} placeholder${placeholders.length > 1 ? "s" : ""} left to review`
                    : "Looks ready to send"}
                </span>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Copied Email</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveSent}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{savedNotice ? "Saved to Sent" : "Mark as Sent"}</span>
                  </button>

                  <a
                    href={`mailto:${encodeURIComponent(
                      activeMessage.recipientEmail || ""
                    )}?subject=${encodeURIComponent(
                      activeMessage.subject
                    )}&body=${encodeURIComponent(activeMessage.body)}`}
                    onClick={() => onMarkSent(activeMessage.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send in Mail App</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Quick Recent Previous Messages Strip */}
          {recentMessages.length > 0 && (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Recent Previous Messages
                </h3>
                <button
                  type="button"
                  onClick={onViewAllHistory}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View All ({recentMessages.length})
                </button>
              </div>
              <div className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800">
                {recentMessages.slice(0, 3).map((msg) => (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => onOpenMessage(msg)}
                    className="w-full py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-4 text-left hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {msg.subject || "(Untitled Subject)"}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                        {msg.recipientType} · {msg.purpose} · {msg.tone}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400 block">
                        {formatShortDate(msg.updatedAt)}
                      </span>
                      <span className="text-[11px] text-blue-700 dark:text-blue-400 font-medium">
                        {msg.id === activeMessage?.id ? "Currently open" : "Open & edit"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

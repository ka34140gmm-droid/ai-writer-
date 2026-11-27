import { useEffect, useRef, useState } from "react";
import { TopBar } from "./components/TopBar";
import type { AppSection } from "./components/TopBar";
import { WriterWorkspace } from "./components/WriterWorkspace";
import { ScenariosDirectory } from "./components/ScenariosDirectory";
import { PreviousMessages } from "./components/PreviousMessages";
import type {
  EmailConfig,
  EmailMessage,
  RefineAction,
  ScenarioPreset,
} from "./types";
import {
  loadMessages,
  loadTheme,
  saveMessages,
  saveTheme,
} from "./utils/storage";

interface DraftSnapshot {
  subject: string;
  body: string;
}

const DEFAULT_CONFIG: EmailConfig = {
  recipientType: "Client",
  recipientName: "",
  recipientEmail: "",
  senderName: "",
  purpose: "Follow Up",
  tone: "Professional",
  length: "Medium",
  quickPoints: ["Express appreciation", "Suggest next steps"],
  extraNote: "",
};

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [theme, setTheme] = useState<"light" | "dark">(() => loadTheme());
  const [activeSection, setActiveSection] = useState<AppSection>("writer");
  const [config, setConfig] = useState<EmailConfig>(DEFAULT_CONFIG);
  const [messages, setMessages] = useState<EmailMessage[]>(() => loadMessages());
  const [activeMessageId, setActiveMessageId] = useState<string | null>(() => {
    const initial = loadMessages();
    return initial[0]?.id ?? null;
  });

  const [undoStack, setUndoStack] = useState<DraftSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<DraftSnapshot[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const lastEditTimeRef = useRef<number>(0);

  async function parseApiResponse(response: Response) {
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      return {
        error: response.ok
          ? "Received an unexpected response format."
          : `Request failed (${response.status}). Please try again.`,
      };
    }
  }

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveMessages(messages);
  }, [messages]);

  const activeMessage =
    messages.find((m) => m.id === activeMessageId) ?? null;

  const handleGenerateEmail = async (overrideConfig?: EmailConfig) => {
    const targetConfig = overrideConfig ?? config;
    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/email/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(targetConfig),
      });
      const data = await parseApiResponse(response);

      if (!response.ok) {
        throw new Error(data.error || "Could not generate email.");
      }

      const now = new Date().toISOString();
      const newMessage: EmailMessage = {
        id: createId(),
        subject: data.subject,
        body: data.body,
        originalAiSubject: data.subject,
        originalAiBody: data.body,
        recipientName: targetConfig.recipientName,
        recipientEmail: targetConfig.recipientEmail,
        recipientType: targetConfig.recipientType,
        purpose: targetConfig.purpose,
        tone: targetConfig.tone,
        length: targetConfig.length,
        status: "draft",
        wasEditedByUser: false,
        createdAt: now,
        updatedAt: now,
      };

      setMessages((prev) => [newMessage, ...prev]);
      setActiveMessageId(newMessage.id);
      setUndoStack([]);
      setRedoStack([]);
      setActiveSection("writer");
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to generate email."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefineEmail = async (action: RefineAction): Promise<string[]> => {
    if (!activeMessage) return [];
    setIsRefining(true);
    setErrorMessage(null);

    const prevSnapshot: DraftSnapshot = {
      subject: activeMessage.subject,
      body: activeMessage.body,
    };

    try {
      const response = await fetch("/api/email/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: activeMessage.subject,
          body: activeMessage.body,
          action,
        }),
      });
      const data = await parseApiResponse(response);

      if (!response.ok) {
        throw new Error(data.error || "Could not refine email.");
      }

      setUndoStack((prev) => [...prev.slice(-14), prevSnapshot]);
      setRedoStack([]);

      const now = new Date().toISOString();
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== activeMessage.id) return m;
          const edited =
            data.subject !== m.originalAiSubject || data.body !== m.originalAiBody;
          return {
            ...m,
            subject: data.subject,
            body: data.body,
            wasEditedByUser: edited || m.wasEditedByUser,
            status: m.status === "sent" ? "sent" : edited ? "edited" : "draft",
            updatedAt: now,
          };
        })
      );

      return Array.isArray(data.changesMade) ? data.changesMade : [];
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to refine email."
      );
      return [];
    } finally {
      setIsRefining(false);
    }
  };

  const handleUpdateDraftFields = (updates: {
    subject?: string;
    body?: string;
    recipientName?: string;
    recipientEmail?: string;
  }) => {
    if (!activeMessage) return;

    const nowMs = Date.now();
    if (updates.subject !== undefined || updates.body !== undefined) {
      if (nowMs - lastEditTimeRef.current > 700) {
        setUndoStack((prev) => [
          ...prev.slice(-14),
          { subject: activeMessage.subject, body: activeMessage.body },
        ]);
      }
      lastEditTimeRef.current = nowMs;
      setRedoStack([]);
    }

    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== activeMessage.id) return m;
        const nextSubject = updates.subject ?? m.subject;
        const nextBody = updates.body ?? m.body;
        const edited =
          nextSubject !== m.originalAiSubject || nextBody !== m.originalAiBody;
        return {
          ...m,
          subject: nextSubject,
          body: nextBody,
          recipientName: updates.recipientName ?? m.recipientName,
          recipientEmail: updates.recipientEmail ?? m.recipientEmail,
          wasEditedByUser: edited,
          status: m.status === "sent" ? "sent" : edited ? "edited" : "draft",
          updatedAt: now,
        };
      })
    );
  };

  const handleUndo = () => {
    if (!activeMessage || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [
      ...prev,
      { subject: activeMessage.subject, body: activeMessage.body },
    ]);

    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== activeMessage.id) return m;
        const edited =
          previous.subject !== m.originalAiSubject ||
          previous.body !== m.originalAiBody;
        return {
          ...m,
          subject: previous.subject,
          body: previous.body,
          wasEditedByUser: edited,
          status: m.status === "sent" ? "sent" : edited ? "edited" : "draft",
          updatedAt: now,
        };
      })
    );
  };

  const handleRedo = () => {
    if (!activeMessage || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [
      ...prev,
      { subject: activeMessage.subject, body: activeMessage.body },
    ]);

    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== activeMessage.id) return m;
        const edited =
          next.subject !== m.originalAiSubject || next.body !== m.originalAiBody;
        return {
          ...m,
          subject: next.subject,
          body: next.body,
          wasEditedByUser: edited,
          status: m.status === "sent" ? "sent" : edited ? "edited" : "draft",
          updatedAt: now,
        };
      })
    );
  };

  const handleResetToOriginalAi = () => {
    if (!activeMessage) return;
    setUndoStack((prev) => [
      ...prev.slice(-14),
      { subject: activeMessage.subject, body: activeMessage.body },
    ]);
    setRedoStack([]);
    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === activeMessage.id
          ? {
              ...m,
              subject: m.originalAiSubject,
              body: m.originalAiBody,
              wasEditedByUser: false,
              status: m.status === "sent" ? "sent" : "draft",
              updatedAt: now,
            }
          : m
      )
    );
  };

  const handleMarkSent = (id: string) => {
    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, status: "sent", updatedAt: now } : m
      )
    );
  };

  const handleOpenInWriter = (msg: EmailMessage) => {
    setActiveMessageId(msg.id);
    setConfig((prev) => ({
      ...prev,
      recipientType: msg.recipientType,
      recipientName: msg.recipientName,
      recipientEmail: msg.recipientEmail,
      purpose: msg.purpose,
      tone: msg.tone,
      length: msg.length,
    }));
    setUndoStack([]);
    setRedoStack([]);
    setActiveSection("writer");
  };

  const handleDeleteMessage = (id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    if (activeMessageId === id) {
      setActiveMessageId(null);
    }
  };

  const handleClearAll = () => {
    setMessages([]);
    setActiveMessageId(null);
    setUndoStack([]);
    setRedoStack([]);
  };

  const handleSelectScenario = async (preset: ScenarioPreset) => {
    const nextConfig: EmailConfig = {
      ...config,
      recipientType: preset.config.recipientType,
      purpose: preset.config.purpose,
      tone: preset.config.tone,
      length: preset.config.length,
      quickPoints: preset.config.quickPoints,
    };
    setConfig(nextConfig);
    setActiveSection("writer");
    await handleGenerateEmail(nextConfig);
  };

  const handleNewEmail = () => {
    setActiveMessageId(null);
    setUndoStack([]);
    setRedoStack([]);
    setErrorMessage(null);
    setActiveSection("writer");
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        messageCount={messages.length}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === "light" ? "dark" : "light"))
        }
        onNewEmail={handleNewEmail}
      />

      <div className="flex-1">
        {activeSection === "writer" && (
          <WriterWorkspace
            config={config}
            onChangeConfig={setConfig}
            activeMessage={activeMessage}
            onUpdateDraftFields={handleUpdateDraftFields}
            onGenerateEmail={handleGenerateEmail}
            onRefineEmail={handleRefineEmail}
            onMarkSent={handleMarkSent}
            onResetToOriginalAi={handleResetToOriginalAi}
            undoStack={undoStack}
            redoStack={redoStack}
            onUndo={handleUndo}
            onRedo={handleRedo}
            isGenerating={isGenerating}
            isRefining={isRefining}
            errorMessage={errorMessage}
            onDismissError={() => setErrorMessage(null)}
            recentMessages={messages}
            onOpenMessage={handleOpenInWriter}
            onViewAllHistory={() => setActiveSection("history")}
            onViewAllScenarios={() => setActiveSection("scenarios")}
          />
        )}

        {activeSection === "scenarios" && (
          <ScenariosDirectory
            onSelectScenario={handleSelectScenario}
            isGenerating={isGenerating}
          />
        )}

        {activeSection === "history" && (
          <PreviousMessages
            messages={messages}
            onOpenInWriter={handleOpenInWriter}
            onDeleteMessage={handleDeleteMessage}
            onClearAll={handleClearAll}
            onMarkSent={handleMarkSent}
            onGoToWriter={() => setActiveSection("writer")}
          />
        )}
      </div>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-5 px-4 sm:px-6 mt-12">
        <div className="max-w-[1380px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <span>AI Writer — Guided email drafting & mistake correction</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveSection("writer")}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
            >
              Writer
            </button>
            <button
              type="button"
              onClick={() => setActiveSection("scenarios")}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
            >
              All Scenarios
            </button>
            <button
              type="button"
              onClick={() => setActiveSection("history")}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
            >
              Previous Messages
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

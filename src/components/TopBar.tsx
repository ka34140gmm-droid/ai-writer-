import { Moon, Plus, Sun } from "lucide-react";

export type AppSection = "writer" | "scenarios" | "history";

interface TopBarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  messageCount: number;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onNewEmail: () => void;
}

export function TopBar({
  activeSection,
  onSelectSection,
  messageCount,
  theme,
  onToggleTheme,
  onNewEmail,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectSection("writer")}
          className="font-display text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          AI Writer
        </button>

        {/* Zone 2: Clean Single-Line Section Navigation */}
        <nav aria-label="Primary sections" className="hidden md:flex items-center gap-7">
          <button
            type="button"
            onClick={() => onSelectSection("writer")}
            className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === "writer"
                ? "border-blue-700 dark:border-blue-500 text-zinc-950 dark:text-white"
                : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            Writer
          </button>
          <button
            type="button"
            onClick={() => onSelectSection("scenarios")}
            className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === "scenarios"
                ? "border-blue-700 dark:border-blue-500 text-zinc-950 dark:text-white"
                : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            All Scenarios
          </button>
          <button
            type="button"
            onClick={() => onSelectSection("history")}
            className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
              activeSection === "history"
                ? "border-blue-700 dark:border-blue-500 text-zinc-950 dark:text-white"
                : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            <span>Previous Messages</span>
            {messageCount > 0 && (
              <span className="font-mono-tabular text-xs text-zinc-500 dark:text-zinc-400">
                ({messageCount})
              </span>
            )}
          </button>
        </nav>

        {/* Zone 3: Theme Toggle & Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="hidden sm:inline">{theme === "dark" ? "Light Theme" : "Dark Theme"}</span>
          </button>

          <button
            type="button"
            onClick={onNewEmail}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>New Email</span>
          </button>
        </div>
      </div>

      {/* Mobile Section Strip */}
      <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => onSelectSection("writer")}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            activeSection === "writer"
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "text-zinc-600 dark:text-zinc-400"
          }`}
        >
          Writer
        </button>
        <button
          type="button"
          onClick={() => onSelectSection("scenarios")}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            activeSection === "scenarios"
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "text-zinc-600 dark:text-zinc-400"
          }`}
        >
          All Scenarios
        </button>
        <button
          type="button"
          onClick={() => onSelectSection("history")}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            activeSection === "history"
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "text-zinc-600 dark:text-zinc-400"
          }`}
        >
          Previous Messages ({messageCount})
        </button>
      </div>
    </header>
  );
}

import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { SCENARIO_PRESETS } from "../data/presets";
import type { ScenarioPreset } from "../types";

interface ScenariosDirectoryProps {
  onSelectScenario: (preset: ScenarioPreset) => void;
  isGenerating: boolean;
}

const CATEGORIES: Array<"All" | ScenarioPreset["category"]> = [
  "All",
  "Work & Team",
  "Clients & Sales",
  "Job & Career",
  "Academic",
  "Personal & Support",
];

export function ScenariosDirectory({ onSelectScenario, isGenerating }: ScenariosDirectoryProps) {
  const [selectedCategory, setSelectedCategory] = useState<"All" | ScenarioPreset["category"]>("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SCENARIO_PRESETS.filter((item) => {
      const matchCat = selectedCategory === "All" || item.category === selectedCategory;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.config.purpose.toLowerCase().includes(q) ||
        item.config.recipientType.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [selectedCategory, query]);

  return (
    <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
            All Email Scenarios
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Pick any everyday situation below. AI Writer will immediately draft the entire email for you—no typing required.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter scenarios..."
            aria-label="Filter email scenarios"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="mt-6 flex items-center gap-1.5 overflow-x-auto pb-2">
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                active
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Scenarios Grid */}
      {filtered.length === 0 ? (
        <div className="mt-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            No matching scenarios found
          </p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Try clearing your search or switching back to All categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setQuery("");
            }}
            className="mt-4 px-4 py-2 text-xs font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-lg cursor-pointer whitespace-nowrap"
          >
            Show All Scenarios
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((preset) => (
            <article
              key={preset.id}
              className="flex flex-col justify-between bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>{preset.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{preset.config.tone}</span>
                  <span aria-hidden="true">·</span>
                  <span>{preset.config.length}</span>
                </div>

                <h2 className="mt-2 font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                  {preset.title}
                </h2>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {preset.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-4">
                <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  To: {preset.config.recipientType}
                </span>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => onSelectScenario(preset)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  <span>Write This Email</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

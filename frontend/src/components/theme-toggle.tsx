"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_STORAGE_KEY = "raise-theme";

export function ThemeToggle({ compactLabel = false }: { compactLabel?: boolean }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark") {
        document.documentElement.classList.add("dark");
        setIsDark(true);
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    document.documentElement.classList.toggle("dark", nextDark);
    setIsDark(nextDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // Ignore storage access errors
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle night mode"
      title="Toggle Night Mode"
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-2.5 text-on-surface-variant transition-colors duration-state-change hover:bg-surface-container-low hover:text-on-surface"
    >
      {isDark ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
      <span
        className={
          compactLabel
            ? "hidden font-label text-label-md md:inline"
            : "font-label text-label-md"
        }
      >
        {isDark ? "Day Mode" : "Night Mode"}
      </span>
    </button>
  );
}

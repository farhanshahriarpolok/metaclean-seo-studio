"use client";

import { useCallback, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "metaclean-theme";

function subscribeToTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  window.addEventListener("storage", callback);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", callback);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerThemeSnapshot(): "dark" | "light" | null {
  return null;
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const toggleTheme = useCallback(() => {
    const isCurrentlyDark =
      document.documentElement.classList.contains("dark");
    const nextTheme = isCurrentlyDark ? "light" : "dark";
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // ignore storage errors in restricted contexts
    }
  }, []);

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        theme === null
          ? "Toggle color theme"
          : isDark
          ? "Switch to light mode"
          : "Switch to dark mode"
      }
      title={
        theme === null
          ? "Toggle color theme"
          : isDark
          ? "Switch to light mode"
          : "Switch to dark mode"
      }
      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] dark:border-white/12 bg-white/80 dark:bg-white/[0.05] text-[#475569] dark:text-[#9c9c9d] hover:border-sky-300 dark:hover:border-sky-400/40 hover:bg-sky-50 dark:hover:bg-sky-400/12 hover:text-sky-700 dark:hover:text-sky-300 transition-colors cursor-pointer"
    >
      {theme === null ? (
        <span className="h-3.5 w-3.5" aria-hidden="true" />
      ) : isDark ? (
        <Sun className="h-3.5 w-3.5" />
      ) : (
        <Moon className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

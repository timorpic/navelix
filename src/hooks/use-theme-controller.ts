"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * 主题 DOM、Cookie 与系统明暗监听。
 *
 * Provider 只负责把当前主题传进来；组件不维护私有主题状态。
 */
export function useThemeController(theme: string) {
  const [resolvedDark, setResolvedDark] = useState(false);

  const applyThemeToDom = useCallback((nextTheme: string) => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const isDark = nextTheme === "dark" || (nextTheme === "system" && media.matches);

    const docEl = document.documentElement;
    if (docEl.classList.contains("dark") !== isDark) {
      docEl.classList.add("theme-transitioning");
      docEl.classList.toggle("dark", isDark);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          docEl.classList.remove("theme-transitioning");
        });
      });
    }

    setResolvedDark(media.matches);

    try {
      document.cookie = `navelix_theme=${nextTheme};path=/;max-age=31536000;SameSite=Lax`;
      document.cookie = `navelix_theme_dark=${isDark ? "1" : "0"};path=/;max-age=31536000;SameSite=Lax`;
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    queueMicrotask(() => setResolvedDark(media.matches));
  }, []);

  useEffect(() => {
    if (theme !== "system" || typeof window === "undefined") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => applyThemeToDom("system");
    media.addEventListener("change", handleSystemChange);
    return () => media.removeEventListener("change", handleSystemChange);
  }, [theme, applyThemeToDom]);

  return { resolvedDark, applyThemeToDom };
}

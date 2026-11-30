import type { ReactNode } from "react";

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONES: Record<BadgeTone, string> = {
  success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
  warning: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border-amber-200 dark:border-amber-800",
  danger: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border-rose-200 dark:border-rose-800",
  info: "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400 border-sky-200 dark:border-sky-800",
  neutral: "bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-600",
};

/** 紧凑状态徽章；语义色同时依赖文字，不单独用颜色表达状态。 */
export default function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${TONES[tone]} ${className}`.trim()}>
      {children}
    </span>
  );
}

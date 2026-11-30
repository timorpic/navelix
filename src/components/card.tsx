import type { ReactNode } from "react";

/**
 * 后台与工作区共用的基础卡片容器。
 *
 * 承载统一的白底/深色底、圆角、细边框、内边距与纵向间距；调用方只追加
 * 语义变体类，不再各自复制整串样式。
 */
export default function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white dark:bg-slate-800/90 rounded-2xl p-6 border border-gray-100 dark:border-slate-700 shadow-2xs space-y-4 transition-colors ${className}`.trim()}
    >
      {children}
    </div>
  );
}

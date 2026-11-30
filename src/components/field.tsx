import type { ReactNode } from "react";

/** 表单输入/选择框的统一外观。 */
export const FIELD_INPUT_CLASS =
  "w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200/80 dark:border-slate-700 rounded-xl text-xs text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C776]/40";

/** Label 与控件的标准组合，保持表单可访问关联。 */
export default function Field({
  htmlFor,
  label,
  children,
}: {
  htmlFor: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}

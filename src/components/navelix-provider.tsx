"use client";

import { useTranslations } from "next-intl";
import type { UserDataResult } from "@/lib/user-data";
import { NavelixConfigContext, NavelixDataContext } from "@/context/navelix-context";
import { useNavelixWorkspace } from "@/hooks/use-navelix-workspace";

export function clearCachedUserData(): void {
  try {
    localStorage.removeItem("navelix.user.categories");
    localStorage.removeItem("navelix.user.links");
    localStorage.removeItem("navelix.user.config");
    localStorage.removeItem("navelix_theme");
  } catch {
    // localStorage 不可用时静默忽略
  }
}

export function NavelixProvider({
  children,
  initialData,
}: {
  children: React.ReactNode;
  initialData?: UserDataResult;
}) {
  const tx = useTranslations();
  const { dataApi, configApi, saveError, dismissSaveError } = useNavelixWorkspace(initialData);

  return (
    <NavelixDataContext.Provider value={dataApi}>
      <NavelixConfigContext.Provider value={configApi}>
        {saveError && <div role="alert" className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-red-700 p-3 text-sm text-white">
          {saveError}<button type="button" className="ml-3 underline" onClick={dismissSaveError}>{tx("workspace_notice_dismiss")}</button>
        </div>}
        {children}
      </NavelixConfigContext.Provider>
    </NavelixDataContext.Provider>
  );
}

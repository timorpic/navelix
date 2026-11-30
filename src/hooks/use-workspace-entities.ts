"use client";

import { useCallback } from "react";
import type { Category, Project, SiteLink } from "@/types";
import { mergeBookmarkData } from "@/lib/bookmark-merge";
import { categories as seedCategories, siteLinks as seedLinks } from "@/data/links";

interface WorkspaceEntityOptions {
  categoriesRef: { current: Category[] };
  linksRef: { current: SiteLink[] };
  commitData: (nextCats: Category[], nextLinks: SiteLink[]) => Promise<boolean>;
  saveSnapshot: (snapshot: { projects?: Project[] }) => Promise<boolean>;
  setProjects: (projects: Project[]) => void;
}

/**
 * 工作区分类、链接与项目的本地变更操作。
 *
 * 只负责计算下一份快照并交给 Provider 的保存队列；不直接请求 API，
 * 保持单一数据源与串行保存语义。
 */
export function useWorkspaceEntities({
  categoriesRef,
  linksRef,
  commitData,
  saveSnapshot,
  setProjects,
}: WorkspaceEntityOptions) {
  const addCategory = useCallback(
    (name: string, icon: string, isTeamShared?: boolean) => {
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const id = `${slug || "category"}-${Math.random().toString(36).slice(2, 7)}`;
      const nextCats = [
        ...categoriesRef.current,
        {
          id,
          name: name.trim(),
          label: name.trim().slice(0, 3),
          icon: icon || "📁",
          color: "#00C776",
          isTeamShared: Boolean(isTeamShared),
        },
      ];
      commitData(nextCats, linksRef.current);
    },
    [categoriesRef, commitData, linksRef],
  );

  const deleteCategory = useCallback(
    (id: string) => {
      if (categoriesRef.current.some(c => c.id === id && c.isSubscribed)) return;
      const nextCats = categoriesRef.current.filter((c) => c.id !== id);
      const nextLinks = linksRef.current.filter((l) => l.category !== id);
      commitData(nextCats, nextLinks);
    },
    [categoriesRef, commitData, linksRef],
  );

  const addLink = useCallback(
    (link: Omit<SiteLink, "id">) => {
      if (categoriesRef.current.some(c => c.id === link.category && c.isSubscribed)) return;
      const nextLinks = [
        ...linksRef.current,
        { ...link, id: crypto.randomUUID() },
      ];
      commitData(categoriesRef.current, nextLinks);
    },
    [categoriesRef, commitData, linksRef],
  );

  const deleteLink = useCallback(
    (id: string) => {
      const nextLinks = linksRef.current.filter((l) => l.id !== id);
      commitData(categoriesRef.current, nextLinks);
    },
    [categoriesRef, commitData, linksRef],
  );

  const updateLink = useCallback(
    (id: string, patch: Omit<SiteLink, "id">) => {
      if (linksRef.current.some(l => l.id === id && l.isSubscribed)) return;
      const nextLinks = linksRef.current.map((l) =>
        l.id === id ? { ...patch, id } : l,
      );
      commitData(categoriesRef.current, nextLinks);
    },
    [categoriesRef, commitData, linksRef],
  );

  const updateCategory = useCallback(
    (id: string, patch: { name: string; icon: string; isTeamShared?: boolean }) => {
      if (categoriesRef.current.some(c => c.id === id && c.isSubscribed)) return;
      const nextCats = categoriesRef.current.map((c) =>
        c.id === id
          ? {
              ...c,
              name: patch.name.trim(),
              label: patch.name.trim().slice(0, 3),
              icon: patch.icon || c.icon,
              isTeamShared:
                patch.isTeamShared !== undefined
                  ? Boolean(patch.isTeamShared)
                  : c.isTeamShared,
            }
          : c,
      );
      commitData(nextCats, linksRef.current);
    },
    [categoriesRef, commitData, linksRef],
  );

  const toggleQuickAccess = useCallback(
    (id: string) => {
      const nextLinks = linksRef.current.map((l) =>
        l.id === id ? { ...l, isQuickAccess: !l.isQuickAccess } : l,
      );
      commitData(categoriesRef.current, nextLinks);
    },
    [categoriesRef, commitData, linksRef],
  );

  const importData = useCallback(
    (cats: Category[], lnks: SiteLink[]) => {
      commitData(cats, lnks);
    },
    [commitData],
  );

  const resetData = useCallback(() => {
    commitData(seedCategories, seedLinks);
  }, [commitData]);

  const mergeBookmarks = useCallback(
    async (cats: Category[], lnks: SiteLink[]) => {
      const merged = mergeBookmarkData(categoriesRef.current, linksRef.current, cats, lnks);
      const saved = await commitData(merged.categories, merged.links);
      if (!saved) throw new Error("Bookmark import was not saved");
      return merged.summary;
    },
    [categoriesRef, commitData, linksRef],
  );

  const deleteAllLinks = useCallback(() => {
    commitData(categoriesRef.current, []);
  }, [categoriesRef, commitData]);

  const saveProjects = useCallback((nextProjects: Project[]) => {
    setProjects(nextProjects);
    saveSnapshot({ projects: nextProjects });
  }, [saveSnapshot, setProjects]);

  return {
    addCategory,
    deleteCategory,
    addLink,
    deleteLink,
    updateLink,
    updateCategory,
    toggleQuickAccess,
    importData,
    resetData,
    mergeBookmarks,
    deleteAllLinks,
    saveProjects,
  };
}

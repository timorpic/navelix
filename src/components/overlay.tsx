"use client";

import { useEffect, useRef } from "react";

/**
 * 弹窗遮罩层 —— 收敛多处重复的遮罩 class，并为调用方提供可选的
 * Escape / 点击遮罩关闭能力。
 *
 * 内层尺寸、标题与按钮仍由调用方决定；新弹窗优先使用 `Modal`。
 * children 必须直接传入面板元素，不要额外包一层 div（遮罩是 flex 居中容器）。
 */
interface OverlayProps {
  children: React.ReactNode;
  /** 提供后启用 Escape 与点击遮罩关闭；不提供则维持纯展示遮罩。 */
  onClose?: () => void;
}

export default function Overlay({ children, onClose }: OverlayProps) {
  const pressedBackdrop = useRef(false);

  useEffect(() => {
    if (!onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={onClose
        ? (event) => {
            pressedBackdrop.current = event.target === event.currentTarget;
          }
        : undefined}
      onClick={onClose
        ? (event) => {
            const shouldClose = pressedBackdrop.current && event.target === event.currentTarget;
            pressedBackdrop.current = false;
            if (shouldClose) onClose();
          }
        : undefined}
    >
      {children}
    </div>
  );
}

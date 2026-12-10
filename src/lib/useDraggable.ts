import { useState, useRef, useCallback, useEffect } from "react";

interface DraggableOptions {
  storageKey?: string;
  boundsPadding?: number;
}

export function useDraggable(options: DraggableOptions = {}) {
  const { storageKey, boundsPadding = 12 } = options;

  const [offset, setOffset] = useState<{ x: number; y: number }>(() => {
    if (typeof window !== "undefined" && storageKey) {
      try {
        const saved = sessionStorage.getItem(storageKey);
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return { x: 0, y: 0 };
  });

  const [isDragging, setIsDragging] = useState(false);
  const dragInfo = useRef({
    startX: 0,
    startY: 0,
    initialOffsetX: 0,
    initialOffsetY: 0,
    hasMoved: false,
    pointerId: -1,
  });

  const elementRef = useRef<HTMLDivElement | null>(null);

  // Sync to session storage when offset changes
  useEffect(() => {
    if (typeof window !== "undefined" && storageKey) {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(offset));
      } catch {}
    }
  }, [offset, storageKey]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    // Only drag on primary pointer (left click or touch)
    if (e.button !== 0) return;

    // Interactive controls must keep their normal click target; drag the surrounding handle instead.
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("input") || target.closest("textarea") || target.closest("select")) {
      return;
    }

    dragInfo.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialOffsetX: offset.x,
      initialOffsetY: offset.y,
      hasMoved: false,
      pointerId: e.pointerId,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}

    setIsDragging(true);
  }, [offset]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (dragInfo.current.pointerId !== e.pointerId) return;

    const dx = e.clientX - dragInfo.current.startX;
    const dy = e.clientY - dragInfo.current.startY;

    if (!dragInfo.current.hasMoved && Math.hypot(dx, dy) > 4) {
      dragInfo.current.hasMoved = true;
    }

    if (!dragInfo.current.hasMoved) return;

    let targetX = dragInfo.current.initialOffsetX + dx;
    let targetY = dragInfo.current.initialOffsetY + dy;

    // Viewport bounds clamping
    if (elementRef.current && typeof window !== "undefined") {
      const rect = elementRef.current.getBoundingClientRect();
      const currentLeft = rect.left - offset.x;
      const currentTop = rect.top - offset.y;

      const minX = -currentLeft + boundsPadding;
      const maxX = window.innerWidth - (currentLeft + rect.width) - boundsPadding;
      const minY = -currentTop + boundsPadding;
      const maxY = window.innerHeight - (currentTop + rect.height) - boundsPadding;

      targetX = Math.max(minX, Math.min(maxX, targetX));
      targetY = Math.max(minY, Math.min(maxY, targetY));
    }

    setOffset({ x: targetX, y: targetY });
  }, [offset, boundsPadding]);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    if (dragInfo.current.pointerId === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      dragInfo.current.pointerId = -1;
      setIsDragging(false);
    }
  }, []);

  const onPointerCancel = useCallback((e: React.PointerEvent) => {
    if (dragInfo.current.pointerId === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      dragInfo.current.pointerId = -1;
      setIsDragging(false);
    }
  }, []);

  const handleClickCapture = useCallback((e: React.MouseEvent) => {
    // If the pointer actually dragged/moved, prevent click events (like navigation or toggling)
    if (dragInfo.current.hasMoved) {
      e.preventDefault();
      e.stopPropagation();
      dragInfo.current.hasMoved = false;
    }
  }, []);

  const style: React.CSSProperties = {
    transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
    touchAction: "none",
    userSelect: isDragging ? "none" : undefined,
  };

  const resetPosition = useCallback(() => {
    setOffset({ x: 0, y: 0 });
    if (typeof window !== "undefined" && storageKey) {
      try {
        sessionStorage.removeItem(storageKey);
      } catch {}
    }
  }, [storageKey]);

  return {
    ref: elementRef,
    style,
    isDragging,
    hasMoved: dragInfo.current.hasMoved,
    dragProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onClickCapture: handleClickCapture,
    },
    resetPosition,
  };
}

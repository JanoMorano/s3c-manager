'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

export interface DragState<Item> { item: Item; x: number; y: number; offsetX: number; offsetY: number; width: number;
  /** Pointer inside the closest element with `data-board`. */
  boardX: number; boardY: number; over: string | null }

const START_DISTANCE = 6;
const EDGE = 90;

/**
 * Dragging with pointer events, so it works the same with a mouse, a pen and a finger.
 * Targets are elements with `data-drop`; the page scrolls near its top and bottom edge.
 */
export function usePointerDrag<Item>(onDrop: (item: Item, target: string) => void) {
  const [drag, setDrag] = useState<DragState<Item> | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  const drop = useRef(onDrop);
  useEffect(() => { drop.current = onDrop; }, [onDrop]);
  useEffect(() => () => cleanup.current?.(), []);

  function start(event: ReactPointerEvent<HTMLElement>, item: Item, source: HTMLElement = event.currentTarget) {
    if (event.button !== 0) return;
    cleanup.current?.();
    const { pointerId, clientX: startX, clientY: startY } = event;
    const box = source.getBoundingClientRect();
    let x = startX;
    let y = startY;
    let active = false;
    let frame = 0;
    const target = () => document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]')?.dataset.drop ?? null;
    const show = () => {
      const board = source.closest('[data-board]')?.getBoundingClientRect();
      setDrag({ item, x, y, offsetX: startX - box.left, offsetY: startY - box.top, width: box.width, boardX: x - (board?.left ?? 0), boardY: y - (board?.top ?? 0), over: target() });
    };
    const scroll = () => {
      const step = y < EDGE ? -10 : y > window.innerHeight - EDGE ? 10 : 0;
      if (step) { window.scrollBy(0, step); show(); }
      frame = requestAnimationFrame(scroll);
    };
    const onMove = (moved: PointerEvent) => {
      if (moved.pointerId !== pointerId) return;
      x = moved.clientX;
      y = moved.clientY;
      if (!active) {
        if (Math.hypot(x - startX, y - startY) < START_DISTANCE) return;
        active = true;
        window.getSelection()?.removeAllRanges();
        document.body.style.userSelect = 'none';
        frame = requestAnimationFrame(scroll);
      }
      show();
    };
    // The click that follows a drag would select the item.
    const swallowClick = (click: MouseEvent) => { click.stopPropagation(); click.preventDefault(); };
    const finish = (ended: PointerEvent) => {
      if (ended.pointerId !== pointerId) return;
      const over = active && ended.type === 'pointerup' ? target() : null;
      if (active) {
        window.addEventListener('click', swallowClick, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', swallowClick, { capture: true }), 0);
      }
      stop();
      if (over !== null) drop.current(item, over);
    };
    const onKey = (key: KeyboardEvent) => { if (key.key === 'Escape') stop(); };
    const stop = () => {
      cancelAnimationFrame(frame);
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      window.removeEventListener('keydown', onKey);
      cleanup.current = null;
      setDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    window.addEventListener('keydown', onKey);
    cleanup.current = stop;
  }

  return { drag, start };
}

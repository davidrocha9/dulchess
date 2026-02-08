import { useEffect, useRef, useState } from 'react';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key } from 'chessground/types';

import type { PlayerColor } from '@/types';

interface BoardProps {
  fen: string;
  orientation: PlayerColor;
  lastMoveUci?: string;
  className?: string;
  frameClassName?: string;
  limitWidth?: boolean;
}

function toLastMoveSquares(uci?: string): [Key, Key] | undefined {
  if (!uci || uci.length < 4) {
    return undefined;
  }

  return [uci.slice(0, 2) as Key, uci.slice(2, 4) as Key];
}

export function Board({
  fen,
  orientation,
  lastMoveUci,
  className,
  frameClassName,
  limitWidth = true,
}: BoardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<Api | null>(null);
  const redrawFrameRef = useRef<number | null>(null);
  const [boardSize, setBoardSize] = useState<number | undefined>(undefined);

  const scheduleRedraw = () => {
    if (!apiRef.current || typeof window === 'undefined') {
      return;
    }

    if (redrawFrameRef.current !== null) {
      window.cancelAnimationFrame(redrawFrameRef.current);
    }

    redrawFrameRef.current = window.requestAnimationFrame(() => {
      apiRef.current?.redrawAll();
      redrawFrameRef.current = null;
    });
  };

  useEffect(() => {
    if (!boardRef.current) {
      return;
    }

    if (!apiRef.current) {
      apiRef.current = Chessground(boardRef.current, {
        coordinates: true,
        animation: { enabled: true, duration: 180 },
        movable: { free: false, color: undefined },
        selectable: { enabled: false },
        fen,
        orientation,
        lastMove: toLastMoveSquares(lastMoveUci),
      });
      scheduleRedraw();
      return;
    }

    apiRef.current.set({
      fen,
      orientation,
      lastMove: toLastMoveSquares(lastMoveUci),
    });
    scheduleRedraw();
  }, [fen, orientation, lastMoveUci]);

  useEffect(() => {
    return () => {
      if (redrawFrameRef.current !== null) {
        window.cancelAnimationFrame(redrawFrameRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (limitWidth) {
      setBoardSize(undefined);
      scheduleRedraw();
      return;
    }

    const container = containerRef.current;

    if (!container) {
      return;
    }

    const updateBoardSize = () => {
      const parent = container.parentElement;
      const availableWidth = parent?.clientWidth ?? container.clientWidth;
      const availableHeight = parent?.clientHeight ?? container.clientHeight;
      const next = Math.floor(Math.min(availableWidth, availableHeight));

      if (!Number.isFinite(next) || next <= 0) {
        return;
      }

      setBoardSize((current) => (current === next ? current : next));
      scheduleRedraw();
    };

    updateBoardSize();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateBoardSize);
      return () => window.removeEventListener('resize', updateBoardSize);
    }

    const observer = new ResizeObserver(() => {
      updateBoardSize();
    });
    observer.observe(container);
    if (container.parentElement) {
      observer.observe(container.parentElement);
    }

    return () => observer.disconnect();
  }, [limitWidth]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const onResize = () => {
      scheduleRedraw();
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    scheduleRedraw();
  }, [boardSize]);

  const rootSizeClass = limitWidth ? 'max-w-[560px]' : 'h-full max-w-none min-h-0';
  const frameSizeClass = limitWidth ? 'aspect-square w-full' : 'shrink-0';
  const frameStyle =
    !limitWidth && boardSize
      ? {
          width: `${boardSize}px`,
          height: `${boardSize}px`,
        }
      : undefined;

  return (
    <div
      ref={containerRef}
      className={`relative flex min-h-0 min-w-0 w-full items-center justify-center ${rootSizeClass} ${className ?? ''}`.trim()}
    >
      <div
        style={frameStyle}
        className={`cg-wrap relative rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] ${frameSizeClass} ${
          frameClassName ?? ''
        }`.trim()}
      >
        <div ref={boardRef} className="cg-board" />
      </div>
    </div>
  );
}

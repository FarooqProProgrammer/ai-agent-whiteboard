'use client';

import React, { useRef, useState } from 'react';
import { useViewport } from '@xyflow/react';
import type { FreehandStroke } from '@/types/whiteboard';

interface FreehandLayerProps {
  strokes: FreehandStroke[];
  activeTool: 'select' | 'pan' | 'pen';
  penColor: string;
  onAddStroke: (stroke: FreehandStroke) => void;
}

function pointsToSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y} L ${points[0].x + 0.1} ${points[0].y + 0.1}`;
  }
  return points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
}

export function FreehandLayer({
  strokes,
  activeTool,
  penColor,
  onAddStroke,
}: FreehandLayerProps) {
  const { x: panX, y: panY, zoom } = useViewport();
  const svgRef = useRef<SVGSVGElement>(null);
  const [draftPoints, setDraftPoints] = useState<Array<{ x: number; y: number }>>([]);

  const toFlowCoords = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    const sx = clientX - (rect?.left ?? 0);
    const sy = clientY - (rect?.top ?? 0);
    return {
      x: (sx - panX) / zoom,
      y: (sy - panY) / zoom,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activeTool !== 'pen') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraftPoints([toFlowCoords(e.clientX, e.clientY)]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activeTool !== 'pen' || draftPoints.length === 0) return;
    setDraftPoints((prev) => [...prev, toFlowCoords(e.clientX, e.clientY)]);
  };

  const handlePointerUp = () => {
    if (activeTool !== 'pen' || draftPoints.length === 0) return;
    onAddStroke({
      id: `stroke-${Date.now()}`,
      points: draftPoints,
      color: penColor,
      width: 3,
    });
    setDraftPoints([]);
  };

  return (
    <svg
      ref={svgRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`absolute inset-0 h-full w-full ${
        activeTool === 'pen' ? 'z-20 cursor-crosshair pointer-events-auto' : 'z-10 pointer-events-none'
      }`}
    >
      <g transform={`translate(${panX}, ${panY}) scale(${zoom})`}>
        {strokes.map((s) => (
          <path
            key={s.id}
            d={pointsToSvgPath(s.points)}
            fill="none"
            stroke={s.color}
            strokeWidth={s.width}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {draftPoints.length > 0 && (
          <path
            d={pointsToSvgPath(draftPoints)}
            fill="none"
            stroke={penColor}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </g>
    </svg>
  );
}

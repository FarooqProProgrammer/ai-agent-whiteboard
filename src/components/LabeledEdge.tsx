'use client';

import React, { useState } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  useReactFlow,
  type EdgeProps,
} from '@xyflow/react';

/** Connector with an inline-editable label (double-click the line or its label). */
export function LabeledEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
  label,
  selected,
}: EdgeProps) {
  const { updateEdge } = useReactFlow();
  const [editing, setEditing] = useState(false);
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 8,
  });
  const text = typeof label === 'string' ? label : '';

  return (
    <>
      <g onDoubleClick={() => setEditing(true)}>
        <BaseEdge
          id={id}
          path={path}
          markerEnd={markerEnd}
          style={style}
          interactionWidth={24}
        />
      </g>
      {(editing || text) && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan absolute"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
            onDoubleClick={() => setEditing(true)}
          >
            {editing ? (
              <input
                autoFocus
                value={text}
                onChange={(e) => updateEdge(id, { label: e.target.value })}
                onFocus={(e) => e.currentTarget.select()}
                onBlur={() => setEditing(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') setEditing(false);
                }}
                className="w-28 rounded-md border border-primary bg-card px-2 py-0.5 text-center text-xs outline-none"
              />
            ) : (
              <span
                className={`rounded-md border bg-card px-2 py-0.5 text-xs ${
                  selected ? 'border-primary' : 'border-border'
                }`}
              >
                {text}
              </span>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const whiteboardEdgeTypes = {
  default: LabeledEdge,
  smoothstep: LabeledEdge,
};

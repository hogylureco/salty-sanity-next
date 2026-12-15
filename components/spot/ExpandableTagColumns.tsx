'use client'

import { useId, useState, type CSSProperties, type ReactNode } from 'react'

/**
 * Wraps the Structure / Approaches / Technique columns (server-rendered
 * ThumbTagLists) with one arrow toggle underneath. Collapsed, each column is
 * capped at six rows and scrolls; expanded, the cap is lifted for every column
 * at once by setting `--tag-col-max: none`, which the columns' max-height reads.
 * The toggle only renders when `hiddenCount` > 0 (some column has more than six
 * tags), so short lists get no dead control.
 */
export function ExpandableTagColumns({ children, hiddenCount }: { children: ReactNode; hiddenCount: number }) {
  const [expanded, setExpanded] = useState(false)
  const regionId = useId()

  return (
    <div>
      <div id={regionId} style={expanded ? ({ '--tag-col-max': 'none' } as CSSProperties) : undefined}>
        {children}
      </div>
      {hiddenCount > 0 && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={regionId}
            onClick={() => setExpanded((e) => !e)}
            className="group flex flex-col items-center gap-0.5 rounded-[5px] px-4 py-1 font-mono text-[0.7rem] font-semibold uppercase tracking-wider text-header transition-colors hover:text-red-dark"
          >
            <span>{expanded ? 'Show less' : `Show all (${hiddenCount} more)`}</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              className={`h-6 w-6 transition-transform duration-200 ${expanded ? 'rotate-180' : 'group-hover:translate-y-0.5'}`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}

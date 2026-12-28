import type { GridStyle } from '../types';

interface GridOverlayProps {
  styleType: GridStyle;
}

export function GridOverlay({ styleType }: GridOverlayProps) {
  if (styleType === 'none') return null;

  return (
    <svg
      className="grid-overlay"
      viewBox="0 0 200 200"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="198"
        height="198"
        rx="12"
        fill="none"
        stroke="rgba(185, 28, 28, 0.28)"
        strokeWidth="1.5"
      />
      <line
        x1="100"
        y1="2"
        x2="100"
        y2="198"
        stroke="rgba(185, 28, 28, 0.22)"
        strokeWidth="1.2"
        strokeDasharray="5 5"
      />
      <line
        x1="2"
        y1="100"
        x2="198"
        y2="100"
        stroke="rgba(185, 28, 28, 0.22)"
        strokeWidth="1.2"
        strokeDasharray="5 5"
      />
      {styleType === 'mizige' && (
        <>
          <line
            x1="2"
            y1="2"
            x2="198"
            y2="198"
            stroke="rgba(185, 28, 28, 0.16)"
            strokeWidth="1.1"
            strokeDasharray="4 6"
          />
          <line
            x1="198"
            y1="2"
            x2="2"
            y2="198"
            stroke="rgba(185, 28, 28, 0.16)"
            strokeWidth="1.1"
            strokeDasharray="4 6"
          />
        </>
      )}
    </svg>
  );
}

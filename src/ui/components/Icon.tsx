import type { ReactNode } from 'react';

export type IconName =
  | 'inspect' | 'measure' | 'ruler' | 'box' | 'grid' | 'copy' | 'settings' | 'minimize' | 'expand'
  | 'close' | 'swap' | 'lock' | 'unlock' | 'trash' | 'check' | 'replace' | 'grip' | 'info' | 'warn';

const PATHS: Record<IconName, ReactNode> = {
  inspect: (
    <>
      <path d="M4.5 4.5l14 6.2-6 2-2.2 6z" />
      <path d="M18 18l-3.5-3.5" />
    </>
  ),
  measure: (
    <>
      <rect x="2.5" y="6" width="5" height="12" rx="1.3" />
      <rect x="16.5" y="6" width="5" height="12" rx="1.3" />
      <path d="M9.6 12h4.8M11.2 10.4L9.6 12l1.6 1.6M12.8 10.4l1.6 1.6-1.6 1.6" />
    </>
  ),
  ruler: (
    <>
      <rect x="2.5" y="8" width="19" height="8" rx="1.8" />
      <path d="M6.5 8v3M10 8v2M13.5 8v3M17 8v2" />
    </>
  ),
  box: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2.6" />
      <rect x="7.5" y="7.5" width="9" height="9" rx="1.3" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2.6" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="12" height="12" rx="2.3" />
      <path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9" />
      <circle cx="15.2" cy="7" r="2.2" />
      <circle cx="8.8" cy="17" r="2.2" />
    </>
  ),
  minimize: <path d="M6 12h12" />,
  expand: <rect x="5.5" y="5.5" width="13" height="13" rx="2.2" />,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  swap: <path d="M7 4L3.5 7.5 7 11M3.5 7.5h14M17 13l3.5 3.5L17 20M20.5 16.5h-14" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2.2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2.2" />
      <path d="M8 11V8a4 4 0 0 1 7.4-2.1" />
    </>
  ),
  trash: <path d="M4 7h16M10 11v5.5M14 11v5.5M6.2 7l.9 11.2a2 2 0 0 0 2 1.8h5.8a2 2 0 0 0 2-1.8L17.8 7M9 7V4.5h6V7" />,
  check: <path d="M5 12.6l4.6 4.6L19 7.6" />,
  replace: <path d="M19.5 12a7.5 7.5 0 1 0-2.2 5.3M19.5 5v5.5H14" />,
  grip: (
    <>
      <circle cx="9" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6v.1" />
    </>
  ),
  warn: (
    <>
      <path d="M12 3.5l9.5 16.5h-19z" />
      <path d="M12 10v4.5M12 17.2v.1" />
    </>
  ),
};

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="pt-icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

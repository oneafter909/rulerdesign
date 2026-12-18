/** Marchio originale: due elementi affacciati e la quota che li misura. */
export function Brand({ size = 22 }: { size?: number }) {
  return (
    <svg className="pt-brand" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="pt-g-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="pt-g-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect x="3" y="7" width="9" height="18" rx="2.4" fill="url(#pt-g-a)" />
      <rect x="20" y="7" width="9" height="18" rx="2.4" fill="url(#pt-g-b)" />
      <rect x="13" y="15" width="6" height="2.2" rx="1.1" fill="#a3e635" />
      <rect x="12.2" y="12.6" width="1.8" height="7" rx=".9" fill="#a3e635" />
      <rect x="18" y="12.6" width="1.8" height="7" rx=".9" fill="#a3e635" />
    </svg>
  );
}

export function Pokeball({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <linearGradient id="pb-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff6b6b" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
        <linearGradient id="pb-bottom" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fafafa" />
          <stop offset="100%" stopColor="#c9c9d4" />
        </linearGradient>
      </defs>

      <circle cx="60" cy="60" r="56" fill="url(#pb-bottom)" />
      <path d="M4 60a56 56 0 0 1 112 0Z" fill="url(#pb-top)" />
      <rect x="4" y="53" width="112" height="14" fill="#12121a" />
      <circle cx="60" cy="60" r="20" fill="#12121a" />
      <circle cx="60" cy="60" r="14" fill="#fafafa" />
      <circle cx="60" cy="60" r="8" fill="#e8e8ef" />
      <circle cx="53" cy="52" r="4" fill="#ffffff" opacity="0.9" />
    </svg>
  )
}

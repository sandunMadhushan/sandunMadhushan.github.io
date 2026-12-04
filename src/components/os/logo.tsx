/** Sandun OS mark: a ribbon "S" on an indigo squircle, with a mint spark. Server/client safe. */
export function LogoMark({ size = 24, radius }: { size?: number; radius?: number }) {
  const id = `lg${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <defs>
        <linearGradient id={id} x1="8" y1="0" x2="56" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#b4b9ff" />
          <stop offset="0.55" stopColor="#5b63e6" />
          <stop offset="1" stopColor="#3a2fa8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx={radius ?? 16} fill={`url(#${id})`} />
      <rect x="1" y="1" width="62" height="62" rx={(radius ?? 16) - 1} fill="none" stroke="#fff" strokeOpacity="0.28" />
      <path d="M45 15H27a9 9 0 0 0 0 18h10a9 9 0 0 1 0 18H19" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="47" cy="51" r="3.6" fill="#7ef0c2" />
    </svg>
  );
}

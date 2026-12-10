/** Small shared illustrations: the ladybug mark, a minimal sunflower, a leafy sprig. */

export function Bug({ className = "", title, size }: { className?: string; title?: string; size?: number }) {
  return (
    <svg className={`bug-mark ${className}`} viewBox="0 0 32 32" width={size} height={size} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <ellipse cx="16" cy="8" rx="5.5" ry="4" fill="#27251F" />
      <ellipse cx="16" cy="18.5" rx="11" ry="11.5" fill="#C94C48" />
      <path d="M16 8.5v21.5" stroke="#27251F" strokeWidth="1.1" />
      <g fill="#27251F">
        <circle cx="11" cy="15" r="2.1" /><circle cx="21" cy="15" r="2.1" />
        <circle cx="10.6" cy="22.4" r="1.8" /><circle cx="21.4" cy="22.4" r="1.8" />
      </g>
    </svg>
  );
}

export function SunflowerMark({ className = "", petals = 18 }: { className?: string; petals?: number }) {
  return (
    <svg className={`sf-mark ${className}`} viewBox="-50 -50 100 100" aria-hidden="true">
      {Array.from({ length: petals }, (_, i) => (
        <path key={i} className="sf-petal" style={{ ["--i" as string]: i }} d="M0 -46C7 -36 7 -24 0 -16C-7 -24 -7 -36 0 -46Z"
          fill={i % 2 ? "#E8BE4D" : "#D9A832"} transform={`rotate(${(i * 360) / petals})`} />
      ))}
      <circle r="18" fill="#6b4318" />
      <circle r="12" fill="#3d2412" />
      <circle r="6" fill="#7d7a2e" />
    </svg>
  );
}

export function Sprig({ className = "" }: { className?: string }) {
  return (
    <svg className={`sprig ${className}`} viewBox="0 0 80 120" aria-hidden="true">
      <path d="M40 118C38 90 44 60 36 4" fill="none" stroke="#536348" strokeWidth="1.4" />
      <g fill="#7f9163">
        <ellipse cx="30" cy="92" rx="10" ry="3.8" transform="rotate(-30 30 92)" />
        <ellipse cx="50" cy="76" rx="11" ry="4" transform="rotate(28 50 76)" />
        <ellipse cx="29" cy="58" rx="10" ry="3.6" transform="rotate(-36 29 58)" />
        <ellipse cx="47" cy="40" rx="9" ry="3.4" transform="rotate(30 47 40)" />
      </g>
      <g transform="translate(36 8)">
        {Array.from({ length: 10 }, (_, i) => (
          <ellipse key={i} cx="0" cy="-6" rx="2.4" ry="5.5" fill="#E8BE4D" transform={`rotate(${i * 36})`} />
        ))}
        <circle r="3.4" fill="#5a3a16" />
      </g>
    </svg>
  );
}

export function OrvynMark({ className = 'w-6 h-6', monochrome = false }) {
  const accentColor = monochrome ? 'currentColor' : '#2dd4bf';

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Interlocking chamfered workspace brackets forming an O */}
      <path
        d="M20.5 5H10.2L5 10.2V20.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 27H21.8L27 21.8V11.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Internal workspace panes: editor column + live output node */}
      <rect x="11.2" y="11" width="3.3" height="10" rx="1" fill="currentColor" />
      <rect x="16.7" y="11" width="4.1" height="5.4" rx="1" fill="currentColor" fillOpacity="0.65" />
      <rect x="16.7" y="18" width="4.1" height="3" rx="0.9" fill={accentColor} />
    </svg>
  );
}

export default function OrvynLogo({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  monochrome = false,
  className = '',
}) {
  const sizeMap = {
    sm: { box: 'w-6 h-6', mark: 'w-5 h-5', text: 'text-xs', gap: 'gap-2' },
    md: { box: 'w-7 h-7', mark: 'w-6 h-6', text: 'text-sm', gap: 'gap-2.5' },
    lg: { box: 'w-9 h-9', mark: 'w-7 h-7', text: 'text-base', gap: 'gap-3' },
  };

  const s = sizeMap[size] || sizeMap.md;

  return (
    <div className={`inline-flex items-center ${s.gap} select-none ${className}`}>
      <div
        className={`${s.box} rounded-lg bg-surface-elevated border border-subtle flex items-center justify-center text-text-primary shrink-0`}
      >
        <OrvynMark className={s.mark} monochrome={monochrome} />
      </div>
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className={`font-bold tracking-[0.14em] text-text-primary ${s.text}`}>
            ORVYN
          </span>
          {showTagline && (
            <span className="text-[10px] font-medium text-text-muted tracking-wide mt-0.5">
              Smart AI Workspace
            </span>
          )}
        </div>
      )}
    </div>
  );
}

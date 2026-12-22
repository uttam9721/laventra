export default function LaventraLogoMark({ className = 'w-8 h-8' }) {
  return (
    <svg
      viewBox="0 0 64 60"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left interlocking magenta heart half */}
      <path
        d="M32 14.5C28.5 7.5 18 6 12.5 12C7 18 8.5 29.5 18.5 38.5L32 50"
        stroke="#C2185B"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right interlocking gold heart half */}
      <path
        d="M32 14.5C35.5 7.5 46 6 51.5 12C57 18 55.5 29.5 45.5 38.5L32 50"
        stroke="#E59A09"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Center gold diamond */}
      <path d="M32 21L36.2 26.5L32 32L27.8 26.5L32 21Z" fill="#E59A09" />
    </svg>
  );
}

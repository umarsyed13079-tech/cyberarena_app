interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-6 w-6' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M14 2.5L24 6.5V13.8C24 19.6 19.7 24.4 14 26C8.3 24.4 4 19.6 4 13.8V6.5L14 2.5Z"
        stroke="url(#arena-shield)"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="rgba(34, 211, 238, 0.08)"
      />
      <path
        d="M10.2 14.3L12.8 16.9L18.1 11.4"
        stroke="#22D3EE"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="arena-shield" x1="4" y1="2.5" x2="24" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
      </defs>
    </svg>
  );
}

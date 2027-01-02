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
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="var(--accent-soft)"
      />
      <path
        d="M10.2 14.3L12.8 16.9L18.1 11.4"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

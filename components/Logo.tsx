import { SITE } from '@/lib/site';

export function Logo({ className = 'w-48' }: { className?: string }) {  return (
    <svg
      viewBox="0 0 240 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={SITE.name}
    >
      <rect x="2" y="8" width="26" height="26" rx="8" fill="#0f172a" />
      <path
        d="M11 28.5 19.5 15h-5.2L15 11l-5 8h4.6L9 28.5h6.4l3-5.2H14l-1.4 2.6Z"
        fill="#fbbf24"
      />
      <text
        x="40"
        y="29.5"
        style={{ fontFamily: 'inherit' }}
        fontWeight={700}
        fontSize={22}
        fill="currentColor"
      >
        {SITE.name}
      </text>
    </svg>
  );
}

/** Icon-only mark for places that already show the wordmark nearby. */
export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg
      viewBox="4 8 22 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={SITE.name}
    >
      <rect x="2" y="8" width="26" height="26" rx="8" fill="#0f172a" />
      <path
        d="M11 28.5 19.5 15h-5.2L15 11l-5 8h4.6L9 28.5h6.4l3-5.2H14l-1.4 2.6Z"
        fill="#fbbf24"
      />
    </svg>
  );
}

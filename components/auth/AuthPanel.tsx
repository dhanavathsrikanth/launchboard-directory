import type { ReactNode } from 'react';
import Link from 'next/link';
import { LogoMark } from '@/components/Logo';
import { SITE } from '@/lib/site';

/**
 * Shared frame for sign-in and sign-up. Mirrors the reference layout: a
 * 420px column centred on the page, with dashed guides on the outer edges of
 * the content column at md and up.
 */
export function AuthPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-[calc(100dvh-10rem)] w-full flex-col items-center justify-center px-4 py-10 sm:px-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden select-none md:block"
      >
        <DashedGuide className="left-0" />
        <DashedGuide className="right-0" />
      </div>

      <div className="relative z-10 w-full max-w-[420px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/" aria-label={SITE.name} className="mb-6 block">
            <LogoMark className="h-10 w-10" />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">{title}</h1>
          <p className="mt-2 text-sm text-gray-500">{subtitle}</p>
        </div>

        {children}

        <p className="mt-6 text-center text-xs leading-relaxed text-gray-400">
          By continuing, you agree to our{' '}
          <Link className="text-gray-900 underline underline-offset-2" href="/terms">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link className="text-gray-900 underline underline-offset-2" href="/privacy">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

function DashedGuide({ className }: { className: string }) {
  return (
    <div
      className={`absolute inset-y-0 -my-20 w-px ${className}`}
      style={{
        maskImage:
          'linear-gradient(transparent, white 5rem, white calc(100% - 5rem), transparent)',
        WebkitMaskImage:
          'linear-gradient(transparent, white 5rem, white calc(100% - 5rem), transparent)',
      }}
    >
      <svg className="h-full w-full" preserveAspectRatio="none">
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="100%"
          className="stroke-gray-300"
          strokeWidth="2"
          strokeDasharray="3 3"
        />
      </svg>
    </div>
  );
}

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ReactNode } from 'react';

/** Input with a leading icon, matching the reference field height and shadow. */
export function AuthField({
  id,
  name,
  type,
  label,
  placeholder,
  autoComplete,
  icon,
  minLength,
  hint,
  defaultValue,
}: {
  id: string;
  name: string;
  type: string;
  label: string;
  placeholder: string;
  autoComplete: string;
  icon: ReactNode;
  minLength?: number;
  hint?: string;
  defaultValue?: string;
}) {
  return (
    <div>
      <Label htmlFor={id} className="sr-only">
        {label}
      </Label>
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3 flex items-center text-gray-400">
          {icon}
        </span>
        <Input
          id={id}
          name={name}
          type={type}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          defaultValue={defaultValue}
          className="flex h-12 w-full rounded-xl border border-gray-200 bg-white py-2 pl-10 pr-3 text-sm text-gray-900 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] transition-colors placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>
      {hint ? <p className="mt-1.5 text-xs text-gray-400">{hint}</p> : null}
    </div>
  );
}

/** "or continue with email" rule used between the OAuth and email options. */
export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="relative my-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-dashed border-gray-300" />
      </div>
      <div className="relative flex justify-center text-xs uppercase">
        <span className="bg-gray-50 px-3 text-gray-400">{label}</span>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ScanBarcode,
  ReceiptText,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { BrandMark } from '@/components/brand-mark';
import { login } from './actions';

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const result = await login(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_2fr]">

      {/* ── Left panel: Ink Teal ── */}
      <div className="relative flex flex-col bg-[#0F3D3E] px-6 py-8 lg:px-10 lg:py-12">

        {/* Brand mark — always visible */}
        <div>
          <BrandMark size="sm" onDark />
        </div>

        {/* Feature list — hidden on small screens */}
        <div className="mt-12 hidden flex-1 flex-col lg:flex">
          <h2
            className="font-heading text-3xl font-semibold leading-snug text-[#F5F1E8]"
            style={{ fontFamily: 'var(--font-heading, Georgia, serif)' }}
          >
            Fast checkout.
            <br />
            Honest numbers.
          </h2>

          <ul className="mt-8 space-y-5">
            {[
              { Icon: ScanBarcode, label: 'Scan, tap, done' },
              { Icon: ReceiptText, label: 'Clean invoices, every sale' },
              { Icon: ShieldCheck, label: 'Access by role' },
            ].map(({ Icon, label }) => (
              <li key={label} className="flex items-center gap-3 text-[#F5F1E8]/90">
                <Icon className="h-5 w-5 shrink-0 text-[#F4A62A]" aria-hidden="true" />
                <span className="text-sm font-medium">{label}</span>
              </li>
            ))}
          </ul>

          {/* Decorative sample receipt */}
          <div
            className="mt-auto pt-10"
            aria-hidden="true"
          >
            <div
              className="receipt-edge mx-auto w-[200px] -rotate-3 rounded-xl border border-[#E6DFD3]/40 bg-white px-5 py-4 text-[#211F1C] shadow-none"
            >
              <p
                className="mb-3 text-center text-xs font-semibold uppercase tracking-widest text-[#6B635A]"
                style={{ fontFamily: 'var(--font-heading, Georgia, serif)' }}
              >
                Ahmad Store
              </p>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Basmati Rice 1kg</span>
                  <span className="tabular-nums">250</span>
                </div>
                <div className="flex justify-between">
                  <span>Cooking Oil 1L</span>
                  <span className="tabular-nums">480</span>
                </div>
                <div className="flex justify-between">
                  <span>Tea Bags (50)</span>
                  <span className="tabular-nums">175</span>
                </div>
              </div>
              <div className="my-3 border-t border-dashed border-[#D9D0C1]" />
              <div className="flex justify-between text-xs font-bold">
                <span>TOTAL</span>
                <span className="tabular-nums">PKR 905</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right panel: Login form ── */}
      <div className="flex items-center justify-center bg-[#FAF7F2] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E6DFD3] bg-white p-8">

          {/* Labels */}
          <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-[#6B635A]">
            Staff sign in
          </p>
          <h1
            className="font-heading text-3xl font-semibold text-[#211F1C]"
            style={{ fontFamily: 'var(--font-heading, Georgia, serif)' }}
          >
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-[#6B635A]">
            Sign in to open the register.
          </p>

          {/* Error box */}
          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#B91C1C] bg-[#FEF2F2] px-4 py-3"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[#B91C1C]">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>

            {/* Email */}
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-sm font-medium text-[#211F1C]"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B635A]"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  autoFocus
                  placeholder="staff@store.com"
                  className="h-11 w-full rounded-lg border border-[#D9D0C1] bg-white pl-10 pr-4 text-sm text-[#211F1C] placeholder:text-[#6B635A]/60 outline-none transition-colors duration-150 focus:border-[#0F3D3E] focus:ring-2 focus:ring-[#0F3D3E]/20"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="text-sm font-medium text-[#211F1C]"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B635A]"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  className="h-11 w-full rounded-lg border border-[#D9D0C1] bg-white pl-10 pr-11 text-sm text-[#211F1C] outline-none transition-colors duration-150 focus:border-[#0F3D3E] focus:ring-2 focus:ring-[#0F3D3E]/20"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B635A] transition-colors hover:text-[#211F1C] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/30 rounded"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit — Marigold CTA */}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 h-12 w-full rounded-xl bg-[#F4A62A] text-sm font-semibold text-[#211F1C] transition-colors duration-150 hover:bg-[#E09612] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/40 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {/* Footer */}
          <p className="mt-6 text-center text-xs text-[#6B635A]">
            Need access? Ask your store admin.
          </p>
        </div>
      </div>
    </div>
  );
}

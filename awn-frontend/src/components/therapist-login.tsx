'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, Eye, EyeOff } from 'lucide-react';

type Locale = 'ar' | 'en';
type Dict = {
  title: string;
  subtitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  forgot: string;
  signIn: string;
  noAccount: string;
  create: string;
};

const AR: Dict = {
  title: 'تسجيل دخول الأخصائي',
  subtitle: 'مرحبًا بك! سجّل دخولك لإدارة ملفك المهني.',
  emailLabel: 'البريد الإلكتروني',
  emailPlaceholder: 'example@email.com',
  passwordLabel: 'كلمة المرور',
  forgot: 'نسيت كلمة المرور؟',
  signIn: 'تسجيل الدخول',
  noAccount: 'ليس لديك حساب؟',
  create: 'التسجيل كأخصائي',
};

const EN: Dict = {
  title: 'Therapist Sign In',
  subtitle: 'Welcome back! Sign in to manage your professional profile.',
  emailLabel: 'Email address',
  emailPlaceholder: 'example@email.com',
  passwordLabel: 'Password',
  forgot: 'Forgot your password?',
  signIn: 'Sign in',
  noAccount: "Don't have an account?",
  create: 'Register as Therapist',
};

export default function TherapistLoginPage({
  locale = 'ar',
  dict,
}: {
  locale?: Locale;
  dict?: Partial<Dict>;
}) {
  const t: Dict = { ...(locale === 'ar' ? AR : EN), ...(dict || {}) };
  const isRTL = locale === 'ar';
  const router = useRouter();
  const sp = useSearchParams();

  // Final redirect
  const next = sp.get('next') || `/${locale}/therapist-dashboard`;

  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string>("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    try {
      const form = e.currentTarget as HTMLFormElement;
      const formData = new FormData(form);
      const email = String(formData.get('email') || '').trim();
      const password = String(formData.get('password') || '');

      const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
      // Diagnostic log: show which base URL client is using
      console.log('Therapist login using API base:', base);

      // Helper to post and optionally retry if base is missing '/api'
      async function postLogin(urlBase: string) {
        const url = `${urlBase.replace(/\/$/, '')}/auth/specialists/login`;
        console.log('  POST to', url);
        return fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
      }

      let resp = await postLogin(base);
      // If 404 and base does not include '/api', retry with '/api' inserted
      if (resp.status === 404 && !base.includes('/api')) {
        const alt = `${base.replace(/\/$/, '')}/api`;
        console.warn('Primary login returned 404; retrying with', alt);
        resp = await postLogin(alt);
      }
      // Try to parse JSON, but handle non-JSON responses (HTML/error pages)
      let data: any = {};
      try {
        data = await resp.json();
      } catch (parseErr) {
        const text = await resp.text().catch(() => '<no body>');
        console.error('Login response not JSON:', resp.status, text);
        throw new Error(data?.error || `Login failed (status ${resp.status})`);
      }

      if (!resp.ok) throw new Error(data?.error || `Login failed (status ${resp.status})`);

      // Store Supabase access token under a therapist-specific key
      if (data?.token) {
        localStorage.setItem('therapist_token', data.token);
      }
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('userType', 'therapist');
      if (data?.user) localStorage.setItem('user', JSON.stringify(data.user));

      // Notify other components in this window to update auth state (header, layouts)
      try {
        window.dispatchEvent(new Event('auth-change'));
      } catch (e) {
        /* ignore */
      }

      router.push(next);
    } catch (err: any) {
      setError(err?.message || 'خطأ في تسجيل الدخول');
    }
  }

  return (
    <section
      dir={isRTL ? 'rtl' : 'ltr'}
      className="flex min-h-screen bg-gray-50 px-4 py-8 md:py-16 dark:bg-gray-900"
    >
      <form
        onSubmit={onSubmit}
        className="m-auto w-full max-w-[28rem] md:max-w-[36rem] overflow-hidden rounded-2xl bg-white shadow-lg border border-gray-200 dark:bg-gray-800 dark:border-gray-700"
      >
        {/* Header Section */}
        <div className="bg-primary/65 backdrop-blur-md border-b border-primary/25 dark:bg-primary/70 dark:border-primary/30 px-8 py-6">
          <div className="text-center">
            <Link href={`/${locale}`} aria-label="home" className="mx-auto block w-fit">
              <Logo className="text-white" />
            </Link>
            <h1 className="mb-2 mt-4 text-2xl font-bold text-white">{t.title}</h1>
            <p className="text-sm text-primary-foreground/90">{t.subtitle}</p>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="px-8 pt-6">
            <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          </div>
        )}

        {/* Form Fields */}
        <div className="px-8 py-8">
          <div className="space-y-6">

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                {t.emailLabel}
              </Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder={t.emailPlaceholder}
                  className="h-12 pl-10 rounded-xl border-gray-200 focus:border-primary focus:ring-primary dark:border-gray-600"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                {t.passwordLabel}
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  className="h-12 pr-10 rounded-xl border-gray-200 focus:border-primary focus:ring-primary dark:border-gray-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </div>

              <div className="flex justify-end">
                <Link
                  href={`/${locale}/therapist/forgot-password`}
                  className="text-sm text-primary hover:text-primary/80 transition-colors"
                >
                  {t.forgot}
                </Link>
              </div>
            </div>

            {/* Submit */}
            <Button
              type="submit"
              className="w-full h-12 text-base border-2 border-primary text-primary hover:bg-primary/10 rounded-xl transition-all duration-200"
            >
              {t.signIn}
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 dark:bg-gray-700 px-8 py-6 border-t border-gray-100 dark:border-gray-600">
          <p className="text-center text-sm text-gray-600 dark:text-gray-300">
            {t.noAccount}{' '}
            <Link
              href={`/${locale}/job-listing`}
              className="font-semibold text-primary hover:text-primary/80 transition-colors"
            >
              {t.create}
            </Link>
          </p>
        </div>
      </form>
    </section>
  );
}
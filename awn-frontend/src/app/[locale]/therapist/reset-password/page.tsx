'use client'

import * as React from 'react'
import { use } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { Locale } from '@/lib/i18n'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function TherapistResetPasswordPage({ params }: { params: { locale: Locale } }) {
  const router = useRouter()
  const sp = useSearchParams()
  const resolved = use(params as any) as { locale: Locale }
  const locale = resolved.locale
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [status, setStatus] = React.useState<'idle'|'checking'|'ready'|'updating'|'success'|'error'>('checking')
  const [error, setError] = React.useState<string>('')

  React.useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        // On recovery link, Supabase should create a temporary session
        const { data } = await supabase.auth.getUser()
        if (!mounted) return
        if (data?.user) setStatus('ready')
        else setStatus('error')
      } catch (e) {
        if (!mounted) return
        setStatus('error')
        setError('Invalid or expired recovery link. Please request a new one.')
      }
    })()
    return () => { mounted = false }
  }, [])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 6) {
      setError(locale === 'ar' ? 'الحد الأدنى 6 أحرف' : 'Minimum 6 characters')
      return
    }
    if (password !== confirm) {
      setError(locale === 'ar' ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match')
      return
    }
    setStatus('updating')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setStatus('error')
      setError(error.message)
      return
    }
    setStatus('success')
    setTimeout(() => router.push(`/${locale}/therapist-login`), 1200)
  }

  const isRTL = locale === 'ar'

  return (
    <section dir={isRTL ? 'rtl' : 'ltr'} className="flex min-h-screen bg-gray-50 px-4 py-8 md:py-16 dark:bg-gray-900">
      <div className="m-auto w-full max-w-md md:max-w-xl overflow-hidden rounded-2xl bg-white shadow-lg border border-gray-200 dark:bg-gray-800 dark:border-gray-700 p-8">
        <h1 className="text-2xl font-bold mb-2">{locale === 'ar' ? 'تعيين كلمة مرور جديدة' : 'Set a New Password'}</h1>
        <p className="text-sm text-gray-600 mb-6">{locale === 'ar' ? 'أدخل كلمة مرور جديدة لحسابك.' : 'Enter a new password for your account.'}</p>

        {status === 'checking' && (
          <p className="text-sm text-gray-500">{locale === 'ar' ? 'جارٍ التحقق من الرابط...' : 'Validating link...'}</p>
        )}

        {status !== 'checking' && (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="password">{locale === 'ar' ? 'كلمة المرور الجديدة' : 'New password'}</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1" />
            </div>
            <div>
              <Label htmlFor="confirm">{locale === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm password'}</Label>
              <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required className="mt-1" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={status === 'updating'} className="w-full">
              {status === 'updating' ? (locale === 'ar' ? 'جارٍ التحديث...' : 'Updating...') : (locale === 'ar' ? 'حفظ كلمة المرور' : 'Save password')}
            </Button>
            {status === 'success' && (
              <p className="text-sm text-green-600">{locale === 'ar' ? 'تم تحديث كلمة المرور. سيتم تحويلك...' : 'Password updated. Redirecting...'}</p>
            )}
          </form>
        )}
      </div>
    </section>
  )
}

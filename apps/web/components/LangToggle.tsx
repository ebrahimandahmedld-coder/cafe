'use client';
import type { Lang } from '@/lib/i18n';

/** زر تبديل اللغة. المدخلات: اللغة الحالية. */
export function LangToggle({ lang }: { lang: Lang }) {
  /** يحفظ اللغة في كوكي لمدة سنة ثم يعيد تحميل الصفحة. */
  function toggle(): void {
    document.cookie = `lang=${lang === 'ar' ? 'en' : 'ar'}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  }
  return <button onClick={toggle}>{lang === 'ar' ? 'English' : 'العربية'}</button>;
}

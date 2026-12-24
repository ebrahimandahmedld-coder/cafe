import { cookies } from 'next/headers';
import { dictionary, type Lang } from './i18n';

/** يقرأ لغة الزائر في السيرفر. المخرجات: اللغة وقاموسها. */
export async function getLang() {
  const lang: Lang = (await cookies()).get('lang')?.value === 'en' ? 'en' : 'ar';
  return { lang, t: dictionary(lang) };
}

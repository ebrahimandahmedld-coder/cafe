import { getLang } from '@/lib/lang';

/** صفحة تواصل معنا (ضع بياناتك في lib/i18n.ts). */
export default async function Contact() {
  const { t } = await getLang();
  return <><h1 className="mb-4 text-3xl font-bold text-brand">{t.contact}</h1><p>{t.phone}</p><p>{t.address}</p><p>{t.hours}</p></>;
}

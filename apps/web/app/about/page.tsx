import { getLang } from '@/lib/lang';

/** صفحة من نحن. */
export default async function About() {
  const { t } = await getLang();
  return <><h1 className="mb-4 text-3xl font-bold text-brand">{t.about}</h1><p className="leading-loose">{t.aboutText}</p></>;
}

import { MenuBrowser } from '@/components/MenuBrowser';
import { getLang } from '@/lib/lang';
import { getMenu, type Category } from '@/lib/api';

/** الصفحة الرئيسية: تعرض المنيو القادم من قاعدة البيانات مع حالتي الخطأ والفراغ. */
export default async function Home() {
  const { lang, t } = await getLang();
  let menu: Category[];
  try {
    menu = await getMenu();
  } catch {
    return <p role="alert">{t.error}</p>;
  }
  return (
    <>
      <h1 className="py-12 text-4xl font-extrabold leading-snug text-brand sm:text-6xl">{t.hero}</h1>
      {menu.length === 0 && <p>{t.empty}</p>}
      <MenuBrowser menu={menu} lang={lang} />
    </>
  );
}

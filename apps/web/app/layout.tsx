import type { Metadata } from 'next';
import { Tajawal } from 'next/font/google';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LangToggle } from '@/components/LangToggle';
import { getLang } from '@/lib/lang';
import './globals.css';

const font = Tajawal({ subsets: ['arabic', 'latin'], weight: ['400', '700', '800'] });
export const metadata: Metadata = { title: 'كافيه البن', description: 'منيو القهوة والحلويات' };

// سكربت ثابت يطبق الوضع قبل الرسم لمنع الوميض (لا يحوي أي مدخلات مستخدم)
const themeScript = `(()=>{let t;try{t=localStorage.getItem('theme')}catch{}
document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')})()`;

/** الهيكل العام لكل الصفحات. المدخلات: children محتوى الصفحة. */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getLang();
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className={font.className}>
        <header className="mx-auto flex max-w-3xl items-center justify-between p-5">
          <span className="text-2xl font-extrabold text-brand">{t.brand}</span>
          <nav className="flex flex-wrap items-center gap-4"><a href="/reserve">{t.reserve}</a><a href="/cart">{t.cart}</a><a href="/orders">{t.orders}</a><a href="/account">{t.account}</a><LangToggle lang={lang} /><ThemeToggle /></nav>
        </header>
        <main className="mx-auto max-w-3xl px-5 pb-16">{children}</main>
        <footer className="mx-auto flex max-w-3xl gap-4 p-5"><a href="/about">{t.about}</a><a href="/contact">{t.contact}</a></footer>
      </body>
    </html>
  );
}

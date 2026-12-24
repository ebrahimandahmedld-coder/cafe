'use client';
import { useState } from 'react';
import { dictionary, type Lang } from '@/lib/i18n';
import type { Category } from '@/lib/api';

/** المنيو مع البحث والفلترة حسب التصنيف. المدخلات: التصنيفات واللغة. */
export function MenuBrowser({ menu, lang }: { menu: Category[]; lang: Lang }) {
  const t = dictionary(lang);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const shown = menu
    .filter((c) => !active || c.id === active)
    .map((c) => ({ ...c, products: c.products.filter((p) => `${p.name} ${p.description}`.includes(query.trim())) }))
    .filter((c) => c.products.length);
  return (
    <>
      <input type="search" aria-label={t.search} placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} className="mb-3 w-full rounded-lg border-2 border-muted bg-transparent p-3" />
      <div className="mb-8 flex flex-wrap gap-2">
        {[{ id: 0, name: t.all }, ...menu].map((c) => (
          <button key={c.id} aria-pressed={active === c.id} onClick={() => setActive(c.id)} className="rounded-full border-2 border-accent px-4 py-1 aria-pressed:bg-accent aria-pressed:text-[#1F1712]">{c.name}</button>
        ))}
      </div>
      {!shown.length && <p>{t.none}</p>}
      {shown.map((c) => (
        <section key={c.id} className="mb-12">
          <h2 className="mb-4 text-2xl font-bold text-muted">{c.name}</h2>
          <ul className="space-y-5">
            {c.products.map((p) => (
              <li key={p.id}>
                {p.image && <img src={`${process.env.NEXT_PUBLIC_API_URL}/uploads/${p.image}`} alt={p.name} loading="lazy" className="mb-2 h-40 w-full rounded-xl object-cover" />}
                <div className="flex items-baseline gap-3 text-xl font-bold">
                  <span>{p.name}</span><span aria-hidden className="flex-1 border-b-2 border-dotted border-accent" /><span>{Number(p.price)} {t.currency}</span>
                </div>
                <p className="opacity-80">{p.description}</p>
                <a href={`/product/${p.id}`} className="mt-2 inline-block rounded-lg border-2 border-accent px-3 py-1">{t.choose}</a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';

type Cat = { id: number; name: string; products: { id: number; name: string; options: { id: number; name: string }[] }[] };

/** إدارة التصنيفات والصور والخيارات (للمدير). */
export default function CatalogAdmin() {
  const [list, setList] = useState<Cat[]>([]);
  const [message, setMessage] = useState('');

  /** يجلب الكتالوج. */
  const load = useCallback(async () => {
    const res = await api('/admin/catalog');
    if (res.ok) setList(await res.json()); else setMessage('هذه الصفحة للمدير فقط');
  }, []);
  useEffect(() => { void load(); }, [load]);

  /** ينفذ الطلب ويعرض النتيجة. */
  async function send(path: string, method: string, body?: object) {
    const res = await api(path, method, body);
    setMessage(res.ok ? 'تم الحفظ' : (await res.json()).message);
    await load();
  }

  const field = 'rounded-lg border-2 border-muted bg-bg p-2';
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-brand">إدارة الكتالوج</h1>
      {message && <p role="status">{message}</p>}
      <form onSubmit={(e) => { e.preventDefault(); void send('/admin/categories', 'POST', Object.fromEntries(new FormData(e.currentTarget))); }} className="flex gap-2">
        <input name="name" aria-label="تصنيف جديد" placeholder="تصنيف جديد" required className={field} /><button className={field}>إضافة</button>
      </form>
      {list.flatMap((c) => c.products).map((p) => (
        <div key={p.id} className="space-y-2 border-b border-accent pb-3">
          <h2 className="font-bold">{p.name}</h2>
          <label className="block">صورة المنتج<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const data = new FormData();
            data.append('image', file);
            void send(`/admin/products/${p.id}/image`, 'POST', data);
          }} /></label>
          {p.options.map((o) => <button key={o.id} onClick={() => send(`/admin/options/${o.id}`, 'DELETE')} className={field}>حذف {o.name}</button>)}
          <form onSubmit={(e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            void send(`/admin/products/${p.id}/options`, 'POST', { ...f, priceDelta: Number(f.priceDelta) });
          }} className="flex flex-wrap gap-2">
            <select name="type" aria-label="النوع" className={field}><option value="SIZE">حجم</option><option value="EXTRA">إضافة</option></select>
            <input name="name" aria-label="اسم الخيار" placeholder="اسم الخيار" required className={field} />
            <input name="priceDelta" aria-label="فرق السعر" type="number" min="0" defaultValue={0} className={`${field} w-24`} />
            <button className={field}>حفظ الخيار</button>
          </form>
        </div>
      ))}
    </div>
  );
}

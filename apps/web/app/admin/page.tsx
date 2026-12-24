'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';

type Row = { id: string; status: string; total: string; phone: string; address: string; user: { name: string }; items: { id: number; quantity: number; options: string; product: { name: string } }[] };
type Overview = { count: number; sales: string; orders: Row[]; reservations: { id: string; date: string; hour: number; guests: number; user: { name: string } }[] };
type Category = { id: number; name: string; products: { id: number; name: string; price: string; available: boolean }[] };
type User = { id: string; name: string; email: string; role: string };

const labels: Record<string, string> = { PENDING: 'قيد الانتظار', PREPARING: 'تحضير', DELIVERING: 'توصيل', COMPLETED: 'مكتمل', CANCELLED: 'ملغي' };
const steps: Record<string, string[]> = { PENDING: ['PREPARING', 'CANCELLED'], PREPARING: ['DELIVERING', 'CANCELLED'], DELIVERING: ['COMPLETED'] };
const field = 'rounded-lg border-2 border-muted bg-bg p-2';
const button = 'rounded-lg border-2 border-accent px-3 py-1';

/** لوحة التحكم. الحماية الفعلية في السيرفر، والواجهة تعرض المسموح فقط. */
export default function Admin() {
  const [data, setData] = useState<Overview | null>(null);
  const [catalog, setCatalog] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [message, setMessage] = useState('');

  /** يحمّل البيانات؛ الكتالوج والمستخدمون يظهرون للمدير فقط. */
  const load = useCallback(async () => {
    try {
      const res = await api('/admin/overview');
      if (!res.ok) return setMessage('هذه الصفحة للإدارة، سجّل الدخول بحساب مدير أو موظف');
      setData(await res.json());
      const [c, u] = await Promise.all([api('/admin/catalog'), api('/admin/users')]);
      if (c.ok) setCatalog(await c.json());
      if (u.ok) setUsers(await u.json());
    } catch { setMessage('تعذر الاتصال بالخادم'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  /** ينفذ تعديلاً ثم يعيد التحميل. المخرجات: true عند النجاح. */
  async function send(path: string, method: string, body: object): Promise<boolean> {
    try {
      const res = await api(path, method, body);
      setMessage(res.ok ? 'تم الحفظ' : (await res.json()).message);
      await load();
      return res.ok;
    } catch {
      setMessage('تعذر الاتصال بالخادم');
      return false;
    }
  }

  /** يضيف منتجاً من النموذج. */
  async function addProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    if (await send('/admin/products', 'POST', { ...f, price: Number(f.price), categoryId: Number(f.categoryId) })) form.reset();
  }

  if (!data) return <p>{message || 'جارٍ التحميل…'}</p>;
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-brand">لوحة التحكم</h1>
      <a href="/admin/catalog" className="underline">التصنيفات والصور والخيارات</a>
      <p>عدد الطلبات: {data.count}. مبيعات الطلبات المكتملة: {Number(data.sales)} ج.م</p>
      {message && <p role="status">{message}</p>}

      <section className="space-y-3">
        <h2 className="text-2xl font-bold text-muted">الطلبات</h2>
        {data.orders.map((o) => (
          <div key={o.id} className="border-b border-accent pb-2">
            <p>{o.user.name}، {o.phone}، {o.address}</p>
            <p>{o.items.map((i) => `${i.product.name} ${i.options} × ${i.quantity}`).join('، ')}</p>
            <p>{labels[o.status]}، {Number(o.total)} ج.م</p>
            {steps[o.status]?.map((s) => <button key={s} className={button} onClick={() => send(`/orders/${o.id}/status`, 'PATCH', { status: s })}>{labels[s]}</button>)}
          </div>
        ))}
      </section>

      <section>
        <h2 className="text-2xl font-bold text-muted">الحجوزات</h2>
        {data.reservations.map((r) => <p key={r.id}>{r.date}، {r.hour}:00، {r.user.name}، {r.guests} أشخاص</p>)}
      </section>

      {catalog.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-muted">المنتجات</h2>
          <form onSubmit={addProduct} className="flex flex-wrap gap-2">
            <input name="name" aria-label="اسم المنتج" placeholder="الاسم" required className={field} />
            <input name="description" aria-label="الوصف" placeholder="الوصف" required className={field} />
            <input name="price" aria-label="السعر" placeholder="السعر" type="number" min="1" step="0.01" required className={field} />
            <select name="categoryId" aria-label="التصنيف" className={field}>{catalog.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <button className={button}>إضافة</button>
          </form>
          {catalog.flatMap((c) => c.products).map((p) => (
            <div key={`${p.id}-${p.price}`} className="flex flex-wrap items-center gap-2">
              <span className="flex-1">{p.name}</span>
              <input aria-label={`سعر ${p.name}`} type="number" min="1" step="0.01" defaultValue={Number(p.price)} className={`${field} w-24`}
                onBlur={(e) => Number(e.target.value) !== Number(p.price) && send(`/admin/products/${p.id}`, 'PATCH', { price: Number(e.target.value) })} />
              <button className={button} onClick={() => send(`/admin/products/${p.id}`, 'PATCH', { available: !p.available })}>{p.available ? 'إخفاء' : 'إظهار'}</button>
            </div>
          ))}
        </section>
      )}

      {users.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-2xl font-bold text-muted">المستخدمون</h2>
          {users.map((u) => (
            <label key={u.id} className="flex flex-wrap items-center gap-2">
              <span className="flex-1">{u.name} ({u.email})</span>
              <select className={field} value={u.role} onChange={(e) => send(`/admin/users/${u.id}/role`, 'PATCH', { role: e.target.value })}>
                <option value="CUSTOMER">عميل</option><option value="STAFF">موظف</option><option value="ADMIN">مدير</option>
              </select>
            </label>
          ))}
        </section>
      )}
    </div>
  );
}

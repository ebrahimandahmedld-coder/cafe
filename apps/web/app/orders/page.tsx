'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';

interface Order { id: string; status: string; total: string; createdAt: string; items: { id: number; quantity: number; options: string; product: { name: string } }[] }
const labels: Record<string, string> = { PENDING: 'قيد الانتظار', PREPARING: 'قيد التحضير', DELIVERING: 'في الطريق', COMPLETED: 'مكتمل', CANCELLED: 'ملغي' };

/** سجل طلبات العميل مع حالة كل طلب (تحديث كل 30 ثانية). */
export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState('جارٍ التحميل…');

  useEffect(() => {
    /** يجلب الطلبات ويضبط رسالة الحالة. */
    const load = async () => {
      try {
        const res = await api('/orders/mine');
        if (!res.ok) return setMessage('سجّل الدخول لعرض طلباتك');
        const data: Order[] = await res.json();
        setOrders(data);
        setMessage(data.length ? '' : 'لا توجد طلبات بعد');
      } catch {
        setMessage('تعذر الاتصال بالخادم');
      }
    };
    void load();
    const timer = setInterval(load, 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-brand">طلباتي</h1>
      {message && <p>{message}</p>}
      {orders.map((o) => (
        <article key={o.id} className="border-b-2 border-dotted border-accent pb-3">
          <p className="font-bold">{labels[o.status]} — {Number(o.total)} ج.م</p>
          <p>{o.items.map((i) => `${i.product.name} ${i.options && `(${i.options})`} × ${i.quantity}`).join('، ')}</p>
          <p className="opacity-70">{new Date(o.createdAt).toLocaleString('ar-EG')}</p>
        </article>
      ))}
    </div>
  );
}

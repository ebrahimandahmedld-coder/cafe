'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { CartItem, readCart, saveCart } from '@/lib/cart';

/** صفحة السلة وإتمام الطلب. */
export default function Cart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef('');
  useEffect(() => setItems(readCart()), []);

  /** يغير الكمية (صفر يحذف المنتج) ويجدد مفتاح الطلب. */
  function change(target: CartItem, delta: number): void {
    const list = items
      .map((i) => (i === target ? { ...i, quantity: Math.min(i.quantity + delta, 20) } : i))
      .filter((i) => i.quantity > 0);
    key.current = '';
    setItems(list);
    saveCart(list);
  }

  /** يرسل الطلب؛ إعادة المحاولة تستخدم المفتاح نفسه فلا يتكرر. */
  async function order(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    key.current ||= crypto.randomUUID();
    setBusy(true);
    try {
      const res = await api('/orders', 'POST', {
        ...form, key: key.current, items: items.map(({ productId, quantity, optionIds }) => ({ productId, quantity, optionIds })),
      });
      if (res.ok) { saveCart([]); window.location.assign('/orders'); return; }
      setMessage(res.status === 401 ? 'سجّل الدخول من صفحة حسابي أولاً' : (await res.json()).message);
    } catch {
      setMessage('تعذر الاتصال بالخادم، حاول مرة أخرى');
    }
    setBusy(false);
  }

  if (!items.length) return <p>سلتك فارغة. <a href="/" className="underline">تصفح المنيو</a></p>;
  const input = 'w-full rounded-lg border-2 border-muted bg-transparent p-3';
  return (
    <form onSubmit={order} className="space-y-4">
      <h1 className="text-3xl font-bold text-brand">سلتك</h1>
      {items.map((i) => (
        <div key={i.line ?? i.productId} className="flex items-center gap-3">
          <span className="flex-1">{i.name} — {i.price * i.quantity} ج.م</span>
          <button type="button" aria-label={`إنقاص ${i.name}`} onClick={() => change(i, -1)} className="px-3 text-2xl">−</button>
          <span>{i.quantity}</span>
          <button type="button" aria-label={`زيادة ${i.name}`} onClick={() => change(i, 1)} className="px-3 text-2xl">+</button>
        </div>
      ))}
      <p className="font-bold">الإجمالي التقريبي: {items.reduce((s, i) => s + i.price * i.quantity, 0)} ج.م</p>
      <label className="block">رقم الموبايل<input name="phone" required pattern="01[0125][0-9]{8}" className={input} /></label>
      <label className="block">العنوان<textarea name="address" required minLength={10} maxLength={300} className={input} /></label>
      {message && <p role="alert">{message}</p>}
      <button disabled={busy} className="rounded-lg bg-accent px-6 py-3 font-bold text-[#1F1712] disabled:opacity-50">
        تأكيد الطلب (الدفع عند الاستلام)
      </button>
    </form>
  );
}

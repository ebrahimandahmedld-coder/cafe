'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';

interface Booking { id: string; date: string; hour: number; guests: number }

/** صفحة حجز طاولة وإدارة حجوزاتي. */
export default function Reserve() {
  const [list, setList] = useState<Booking[]>([]);
  const [message, setMessage] = useState('');

  /** يجلب حجوزات المستخدم. */
  const load = useCallback(async () => {
    try {
      const res = await api('/reservations/mine');
      if (res.ok) setList(await res.json());
      else setMessage('سجّل الدخول من صفحة حسابي لتتمكن من الحجز');
    } catch { setMessage('تعذر الاتصال بالخادم'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  /** يرسل طلب الحجز ويعرض النتيجة. */
  async function book(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const res = await api('/reservations', 'POST', { date: f.get('date'), hour: Number(f.get('hour')), guests: Number(f.get('guests')) });
      setMessage(res.ok ? 'تم تأكيد حجزك' : (await res.json()).message);
      await load();
    } catch { setMessage('تعذر الاتصال بالخادم'); }
  }

  /** يلغي حجزاً. */
  async function cancel(id: string) {
    await api(`/reservations/${id}`, 'DELETE');
    await load();
  }

  const input = 'w-full rounded-lg border-2 border-muted bg-bg p-3';
  return (
    <div className="space-y-6">
      <form onSubmit={book} className="space-y-4">
        <h1 className="text-3xl font-bold text-brand">احجز طاولتك</h1>
        <label className="block">التاريخ<input name="date" type="date" required className={input} /></label>
        <label className="block">الساعة
          <select name="hour" className={input}>{Array.from({ length: 13 }, (_, i) => i + 10).map((h) => <option key={h} value={h}>{h}:00</option>)}</select>
        </label>
        <label className="block">عدد الأشخاص<input name="guests" type="number" min={1} max={10} defaultValue={2} required className={input} /></label>
        <button className="rounded-lg bg-accent px-6 py-3 font-bold text-[#1F1712]">تأكيد الحجز</button>
        {message && <p role="status">{message}</p>}
      </form>
      {list.map((b) => (
        <p key={b.id}>{b.date} — {b.hour}:00 — {b.guests} أشخاص <button onClick={() => cancel(b.id)} className="underline">إلغاء الحجز</button></p>
      ))}
    </div>
  );
}

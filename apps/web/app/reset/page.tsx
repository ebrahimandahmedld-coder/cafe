'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';

/** طلب رابط الاستعادة، أو تعيين كلمة مرور جديدة عند فتح الرابط. */
export default function Reset() {
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => setToken(window.location.hash.slice(1)), []);

  /** يرسل النموذج المناسب. */
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await api(token ? '/password/reset' : '/password/forgot', 'POST', token ? { ...data, token } : data);
      if (res.status === 429) return setMessage('محاولات كثيرة، انتظر دقيقة');
      if (!res.ok) return setMessage((await res.json()).message);
      setMessage(token ? 'تم التغيير، يمكنك الدخول الآن' : 'إن كان البريد مسجلاً فسيصلك رابط');
    } catch { setMessage('تعذر الاتصال بالخادم'); }
  }

  const input = 'w-full rounded-lg border-2 border-muted bg-transparent p-3';
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-3xl font-bold text-brand">استعادة كلمة المرور</h1>
      {token
        ? <label className="block">كلمة المرور الجديدة<input name="password" type="password" minLength={10} required className={input} /></label>
        : <label className="block">البريد<input name="email" type="email" required className={input} /></label>}
      <button className="rounded-lg bg-accent px-6 py-3 font-bold text-[#1F1712]">{token ? 'حفظ' : 'أرسل الرابط'}</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}

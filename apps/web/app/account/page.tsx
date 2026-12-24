'use client';
import { useCallback, useEffect, useState } from 'react';
import { credentials, registration } from '@cafe/shared';
import { api } from '@/lib/client';

/** طلبات المصادقة عبر العميل المشترك. */
const call = (path: string, method = 'GET', body?: object) => api(`/auth/${path}`, method, body);

/** صفحة الدخول وإنشاء الحساب وعرض الملف الشخصي. */
export default function Account() {
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');

  /** يحمّل المستخدم الحالي، ويجدد الجلسة مرة واحدة عند انتهائها. */
  const load = useCallback(async () => {
    try {
      const res = await call('me');
      setUser(res.ok ? await res.json() : null);
    } catch {
      setError('تعذر الاتصال بالخادم');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  /** يرسل النموذج ويعرض رسالة مناسبة عند الفشل. */
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (!(isNew ? registration : credentials).safeParse(data).success) return setError('تأكد من البيانات المدخلة');
    try {
      const res = await call(isNew ? 'register' : 'login', 'POST', data);
      if (res.ok) return void load();
      setError(res.status === 429 ? 'محاولات كثيرة، انتظر دقيقة' : (await res.json()).message);
    } catch {
      setError('تعذر الاتصال بالخادم');
    }
  }

  /** ينهي الجلسة. */
  async function logout() {
    await call('logout', 'POST');
    setUser(null);
  }

  const input = 'w-full rounded-lg border-2 border-muted bg-transparent p-3';
  const button = 'rounded-lg bg-accent px-6 py-3 font-bold text-[#1F1712]';
  if (user)
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold text-brand">أهلاً {user.name}</h1>
        <p>{user.email}</p>
        <button className={button} onClick={logout}>تسجيل الخروج</button>
      </div>
    );
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-3xl font-bold text-brand">{isNew ? 'إنشاء حساب' : 'تسجيل الدخول'}</h1>
      {isNew && <label className="block">الاسم<input name="name" required minLength={2} className={input} /></label>}
      <label className="block">البريد<input name="email" type="email" required className={input} /></label>
      <label className="block">كلمة المرور (10 أحرف على الأقل)<input name="password" type="password" required minLength={10} className={input} /></label>
      {error && <p role="alert">{error}</p>}
      <a href="/reset" className="block underline">نسيت كلمة المرور؟</a>
      <button className={button}>{isNew ? 'إنشاء حساب' : 'دخول'}</button>
      <button type="button" className="block underline" onClick={() => setIsNew(!isNew)}>
        {isNew ? 'لدي حساب بالفعل' : 'ليس لدي حساب'}
      </button>
    </form>
  );
}

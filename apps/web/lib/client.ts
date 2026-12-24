const API = process.env.NEXT_PUBLIC_API_URL;
let refreshing: Promise<boolean> | null = null;

/** يجدد الجلسة بطلب واحد مشترك حتى لا يُعتبر التزامن إعادة استخدام للتوكن. */
function refresh(): Promise<boolean> {
  refreshing ??= fetch(`${API}/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then((r) => r.ok)
    .finally(() => { refreshing = null; });
  return refreshing;
}

/**
 * طلب للـ API مع الكوكيز، ويعيد المحاولة بعد تجديد الجلسة عند 401.
 * المدخلات: المسار والطريقة والجسم. المخرجات: Response. الأخطاء: فشل الشبكة.
 */
export async function api(path: string, method = 'GET', body?: object): Promise<Response> {
  const send = () => fetch(`${API}${path}`, {
    method, credentials: 'include',
    headers: body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : undefined,
    body: body instanceof FormData ? body : body && JSON.stringify(body),
  });
  const res = await send();
  if (res.status === 401 && path !== '/auth/login' && (await refresh())) return send();
  return res;
}

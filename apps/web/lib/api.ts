export interface Category {
  id: number;
  name: string;
  products: { id: number; name: string; description: string; price: string; image: string | null }[];
}

/**
 * يجلب المنيو من الباك اند (من السيرفر فقط).
 * المخرجات: قائمة التصنيفات. الأخطاء: يرمي Error عند فشل الطلب أو تأخره 5 ثوانٍ.
 */
export async function getMenu(): Promise<Category[]> {
  const res = await fetch(`${process.env.API_URL}/menu`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Menu request failed: ${res.status}`);
  return res.json();
}

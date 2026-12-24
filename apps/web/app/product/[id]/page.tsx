import { notFound } from 'next/navigation';
import { ProductPicker, type Product } from '@/components/ProductPicker';

/** صفحة تفاصيل المنتج. المدخلات: معرف المنتج من الرابط. الأخطاء: 404. */
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const res = await fetch(`${process.env.API_URL}/menu/${id}`, { cache: 'no-store' });
  if (!res.ok) notFound();
  const product: Product = await res.json();
  return <ProductPicker product={product} />;
}

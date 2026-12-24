'use client';
import { useState } from 'react';
import { readCart, saveCart } from '@/lib/cart';

interface Option { id: number; type: 'SIZE' | 'EXTRA'; name: string; priceDelta: string }
export interface Product { id: number; name: string; description: string; price: string; options: Option[] }

/** اختيار الحجم والإضافات ثم الإضافة للسلة. المدخلات: المنتج. */
export function ProductPicker({ product }: { product: Product }) {
  const sizes = product.options.filter((o) => o.type === 'SIZE');
  const [ids, setIds] = useState<number[]>(sizes[0] ? [sizes[0].id] : []);
  const [added, setAdded] = useState(false);
  const chosen = product.options.filter((o) => ids.includes(o.id));
  const price = chosen.reduce((sum, o) => sum + Number(o.priceDelta), Number(product.price));

  /** يختار حجماً واحداً، أو يضيف ويزيل إضافة. */
  function pick(option: Option): void {
    setAdded(false);
    setIds((old) =>
      option.type === 'SIZE' ? [...old.filter((id) => !sizes.some((s) => s.id === id)), option.id]
      : old.includes(option.id) ? old.filter((id) => id !== option.id) : [...old, option.id]);
  }

  /** يضيف الاختيار للسلة كسطر مستقل (حد أقصى 20). */
  function add(): void {
    const sorted = [...ids].sort((a, b) => a - b);
    const line = `${product.id}:${sorted.join(',')}`;
    const cart = readCart();
    const item = cart.find((i) => i.line === line);
    if (item) item.quantity = Math.min(item.quantity + 1, 20);
    else cart.push({ line, productId: product.id, optionIds: sorted, name: [product.name, ...chosen.map((o) => o.name)].join(' + '), price, quantity: 1 });
    saveCart(cart);
    setAdded(true);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-extrabold text-brand">{product.name}</h1>
      <p>{product.description}</p>
      {product.options.map((o) => (
        <label key={o.id} className="flex items-center gap-3">
          <input type={o.type === 'SIZE' ? 'radio' : 'checkbox'} name={o.type} checked={ids.includes(o.id)} onChange={() => pick(o)} />
          {o.name} {Number(o.priceDelta) > 0 && `(+${Number(o.priceDelta)} ج.م)`}
        </label>
      ))}
      <button onClick={add} className="rounded-lg bg-accent px-6 py-3 font-bold text-[#1F1712]">
        {added ? 'أضيف للسلة' : `أضف للسلة، ${price} ج.م`}
      </button>
    </div>
  );
}

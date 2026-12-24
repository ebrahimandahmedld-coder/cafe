export interface CartItem { line?: string; optionIds?: number[]; productId: number; name: string; price: number; quantity: number }

/** يقرأ السلة من المتصفح؛ يعيد قائمة فارغة عند أي خطأ. */
export function readCart(): CartItem[] {
  try { return JSON.parse(localStorage.getItem('cart') ?? '[]'); } catch { return []; }
}

/** يحفظ السلة. السعر هنا للعرض فقط، والسيرفر يعيد حسابه. */
export function saveCart(items: CartItem[]): void {
  try { localStorage.setItem('cart', JSON.stringify(items)); } catch {}
}

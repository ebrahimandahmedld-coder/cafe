'use client';

/** زر التبديل بين الوضع الليلي والنهاري. المخرجات: عنصر button. */
export function ThemeToggle() {
  /** يعكس الوضع الحالي ويحفظه في المتصفح؛ يتجاهل خطأ التخزين المحظور. */
  function toggle(): void {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch {}
  }
  return (
    <button onClick={toggle} className="rounded-full bg-accent px-4 py-2 font-bold text-[#1F1712]">
      ليلي / نهاري
    </button>
  );
}

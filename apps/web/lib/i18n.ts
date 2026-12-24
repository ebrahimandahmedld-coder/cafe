const ar = {
  brand: 'كافيه البن', reserve: 'احجز', cart: 'السلة', orders: 'طلباتي', account: 'حسابي', about: 'من نحن', contact: 'تواصل معنا',
  hero: 'قهوتك محمّصة على مهل', error: 'تعذر تحميل المنيو. تأكد من تشغيل الخادم ثم حدّث الصفحة.', empty: 'لا توجد منتجات بعد.',
  search: 'ابحث في المنيو', all: 'الكل', none: 'لا توجد نتائج مطابقة.', choose: 'اختر وأضف', currency: 'ج.م',
  aboutText: 'كافيه البن مكان للقهوة المحمصة بعناية والحلويات الطازجة، وقعدة هادئة مع من تحب.',
  phone: 'الهاتف: [رقم الكافيه]', address: 'العنوان: [عنوان الكافيه]', hours: 'المواعيد: [ساعات العمل]',
};
const en: typeof ar = {
  brand: 'Al Bon Café', reserve: 'Reserve', cart: 'Cart', orders: 'My orders', account: 'Account', about: 'About', contact: 'Contact',
  hero: 'Coffee roasted slowly', error: 'Could not load the menu. Check that the server is running, then refresh.', empty: 'No products yet.',
  search: 'Search the menu', all: 'All', none: 'No matching items.', choose: 'Choose and add', currency: 'EGP',
  aboutText: 'Al Bon is a place for carefully roasted coffee, fresh desserts and a quiet table with people you love.',
  phone: 'Phone: [café number]', address: 'Address: [café address]', hours: 'Hours: [opening hours]',
};
export type Lang = 'ar' | 'en';

/** يعيد قاموس اللغة. المدخلات: قيمة الكوكي. المخرجات: العربية افتراضياً. */
export const dictionary = (lang?: string): typeof ar => (lang === 'en' ? en : ar);

/** رؤوس أمان لكل صفحات الموقع. */
const headers = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];
export default { poweredByHeader: false, headers: async () => [{ source: '/:path*', headers }] };

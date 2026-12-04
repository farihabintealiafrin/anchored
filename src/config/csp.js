// Builds the Content-Security-Policy for the built site.
// GitHub Pages can't send security headers, so this goes in a <meta> tag.
export function buildCsp(supabaseUrl) {
  let supabase = '';
  try {
    if (supabaseUrl) {
      const u = new URL(supabaseUrl);
      supabase = `${u.origin} wss://${u.host}`;
    }
  } catch {
    supabase = '';
  }
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://covers.openlibrary.org",
    // Open Library is asked for a book cover only when she taps "Find cover".
    `connect-src 'self' https://openlibrary.org ${supabase}`.trim(),
    "worker-src 'self'",
    "manifest-src 'self'",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

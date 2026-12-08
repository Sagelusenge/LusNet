import DOMPurify from 'dompurify';

export function safePrintDocument(html, purifier = DOMPurify) {
  const clean = purifier.sanitize(html, {
    WHOLE_DOCUMENT: true,
    SANITIZE_NAMED_PROPS: true,
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'link', 'meta', 'base', 'svg', 'math', 'video', 'audio'],
    FORBID_ATTR: ['srcset', 'action', 'formaction', 'background']
  });
  // Keep document styles, but never execute scripts, navigate via forms, or load
  // third-party resources from text supplied by a customer.
  const policy = "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'";
  return clean.replace(/<head>/i, `<head><meta http-equiv="Content-Security-Policy" content="${policy}">`);
}

/**
 * HTML-escape text so it is safe to inject into markup.
 *
 * Replaces & < > " ' with their entities so attacker-controlled text can never
 * open a tag, attribute, or script context when it is written into a document
 * (for example, a print popup built with document.write).
 */
export const escapeHtml = (str: string): string =>
  String(str).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[m] || m));

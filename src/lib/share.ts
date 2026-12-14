import { BRAND_DOMAIN } from '@/brand';
import { toast } from '@/store/store';

/** Displayed URL (brand domain) */
export function publicUrl(path: string) {
  return `https://${BRAND_DOMAIN}${path}`;
}
/** URL that actually works in this demo (current origin) */
export function demoUrl(path: string) {
  return `${window.location.origin}${path}`;
}
export async function copyText(text: string, label = 'Pautan disalin') {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch {
      /* ignore */
    }
    ta.remove();
  }
  toast({ title: label, body: text.length > 80 ? text.slice(0, 80) + '…' : text });
}
export function waShareUrl(text: string, phone?: string) {
  const p = phone ? phone.replace(/\D/g, '').replace(/^0/, '60') : '';
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}
export function openWhatsApp(text: string, phone?: string) {
  window.open(waShareUrl(text, phone), '_blank', 'noopener');
}
export function downloadFile(name: string, content: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob(['﻿' + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function toCsv(rows: (string | number)[][]) {
  return rows
    .map((r) =>
      r
        .map((c) => {
          const s = String(c ?? '');
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(','),
    )
    .join('\n');
}

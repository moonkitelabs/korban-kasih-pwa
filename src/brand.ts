// Satu tempat untuk tukar jenama. Tukar kepada "Korban Kasih" di sini sahaja.
export const BRAND_NAME = 'Qaseh Qurban';
export const BRAND_DOMAIN = 'qasehqurban.com';
export const BRAND_COMPANY = 'Qaseh Qurban Teknologi Sdn. Bhd. (No. Syarikat: 2026XXXXXXXX) — butiran syarikat placeholder';
export const BRAND_ADDRESS = 'Aras 8, Menara Contoh, Jalan Contoh, 50450 Kuala Lumpur';
export const WHATSAPP_NUMBER = '60XXXXXXXXX';
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;
export const SUPPORT_EMAIL = `bantuan@${BRAND_DOMAIN}`;
export const HIJRI_LABEL = 'Aidiladha 1448H / 2027';

export const COLORS = {
  primary: '#1F5135',
  primaryDark: '#14361F',
  primaryHover: '#123622',
  gold: '#C9962E',
  goldInk: '#1C2B22',
  cream: '#FBF8F1',
  line: '#E6E0D2',
  soft: '#F1ECDF',
  ink: '#1C2B22',
  ink2: '#4A5A50',
  ink3: '#5B6B60',
} as const;

export const CHART_COLORS = ['#1F5135', '#C9962E', '#6E8F7A', '#A86B2D', '#3F6E8C'];

export const antiScamText = (brand = BRAND_NAME) =>
  `${brand} TIDAK menerima bayaran ke akaun peribadi ejen. Bayar hanya melalui halaman bayaran rasmi.`;

/** Prefix for booking references, e.g. QQ27-0142 */
export const BOOKING_PREFIX = 'QQ27';
/** Every OTP in the demo */
export const DEMO_OTP = '123456';

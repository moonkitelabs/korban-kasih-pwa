import type { Persona, PersonaKey } from '@/data/types';

export interface PersonaDef {
  id: string;
  label: string;
  sub: string;
  persona: Persona;
  home: string;
}

export const PERSONAS: PersonaDef[] = [
  { id: 'guest', label: 'Orang awam', sub: 'Pelawat laman awam', persona: { key: 'guest' }, home: '/' },
  { id: 'member', label: 'Ahli koperasi', sub: 'Siti Aminah binti Omar · Koperasi Guru Selangor', persona: { key: 'member' }, home: '/saya' },
  { id: 'org_yig', label: 'Penganjur: Yayasan Ihsan Global', sub: 'Luar negara', persona: { key: 'organiser', organiserId: 'org_yig' }, home: '/penganjur' },
  { id: 'org_falah', label: 'Penganjur: Masjid Al-Falah', sub: 'Komuniti, Shah Alam', persona: { key: 'organiser', organiserId: 'org_falah' }, home: '/penganjur' },
  { id: 'angkasa', label: 'Biro Angkasa', sub: 'Program ahli koperasi', persona: { key: 'angkasa' }, home: '/angkasa' },
  { id: 'koperasi', label: 'Koperasi Guru Selangor Berhad', sub: 'Portal koperasi', persona: { key: 'koperasi' }, home: '/koperasi' },
  { id: 'agent', label: 'Ejen: AMIN', sub: 'Amin bin Hassan', persona: { key: 'agent' }, home: '/ejen' },
  { id: 'implementer', label: 'Pelaksana / rakan lapangan', sub: 'Mekong Qurban Partners, Kemboja', persona: { key: 'implementer' }, home: '/pelaksana' },
  { id: 'admin', label: 'Pentadbir platform', sub: 'Pemilik aplikasi', persona: { key: 'admin' }, home: '/admin' },
];

export const PERSONA_LABEL: Record<PersonaKey, string> = {
  guest: 'Orang awam',
  member: 'Ahli koperasi',
  organiser: 'Penganjur',
  angkasa: 'Biro Angkasa',
  koperasi: 'Koperasi',
  agent: 'Ejen',
  implementer: 'Pelaksana',
  admin: 'Pentadbir platform',
};

export const DEMO_MEMBER_ID = 'mem_KGS_23';
export const DEMO_KOPERASI_ID = 'kop_kgs';
export const DEMO_AGENT_CODE = 'AMIN';
export const DEMO_IMPLEMENTER_ID = 'imp_kh';

export function personaId(p: Persona) {
  if (p.key === 'organiser') return PERSONAS.find((x) => x.persona.organiserId === p.organiserId)?.id ?? `org:${p.organiserId}`;
  return p.key;
}

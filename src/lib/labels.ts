import type {
  AnimalStatus,
  BookingSource,
  BookingStatus,
  OrganiserStatus,
  OrganiserType,
  PackageType,
  ProgrammeStatus,
  Stream,
} from '@/data/types';

export type Tone = 'ok' | 'warn' | 'bad' | 'neutral' | 'info' | 'brand' | 'gold';

export const STATUS: Record<string, { label: string; tone: Tone }> = {
  // booking
  menunggu_bayaran: { label: 'Menunggu bayaran', tone: 'warn' },
  dibayar: { label: 'Dibayar', tone: 'ok' },
  ansuran_aktif: { label: 'Ansuran aktif', tone: 'info' },
  tertunggak: { label: 'Tertunggak', tone: 'bad' },
  tamat_tempoh: { label: 'Tamat tempoh', tone: 'neutral' },
  dibatalkan: { label: 'Dibatalkan', tone: 'neutral' },
  dipulangkan: { label: 'Dipulangkan', tone: 'neutral' },
  // organiser
  draft: { label: 'Draf', tone: 'neutral' },
  pending: { label: 'Menunggu kelulusan', tone: 'warn' },
  approved: { label: 'Diluluskan', tone: 'ok' },
  suspended: { label: 'Digantung', tone: 'bad' },
  rejected: { label: 'Ditolak', tone: 'bad' },
  // programme
  submitted: { label: 'Menunggu kelulusan', tone: 'warn' },
  live: { label: 'Aktif', tone: 'ok' },
  closed: { label: 'Ditutup', tone: 'neutral' },
  // animal
  mengisi: { label: 'Mengisi', tone: 'warn' },
  sedia: { label: 'Sedia', tone: 'info' },
  disembelih: { label: 'Disembelih', tone: 'brand' },
  diagihkan: { label: 'Diagihkan', tone: 'ok' },
  // agent
  active: { label: 'Aktif', tone: 'ok' },
  // instalment item
  akan_datang: { label: 'Akan datang', tone: 'neutral' },
  // settlement
  belum: { label: 'Belum diselesaikan', tone: 'warn' },
  diselesaikan: { label: 'Diselesaikan', tone: 'ok' },
  diproses: { label: 'Sedang diproses', tone: 'warn' },
  // docs
  disahkan: { label: 'Disahkan', tone: 'ok' },
  menunggu: { label: 'Menunggu semakan', tone: 'warn' },
  ditolak: { label: 'Ditolak', tone: 'bad' },
  tiada: { label: 'Belum dimuat naik', tone: 'neutral' },
  // complaints
  baru: { label: 'Baru', tone: 'bad' },
  disiasat: { label: 'Sedang disiasat', tone: 'warn' },
  selesai: { label: 'Selesai', tone: 'ok' },
  // implementer
  aktif: { label: 'Aktif', tone: 'ok' },
  dijemput: { label: 'Dijemput', tone: 'warn' },
};

export const STREAM_LABEL: Record<Stream, string> = {
  luar_negara: 'Luar negara',
  angkasa: 'ANGKASA',
  komuniti: 'Komuniti masjid',
};
export const STREAM_LONG: Record<Stream, string> = {
  luar_negara: 'Qurban luar negara',
  angkasa: 'Domestik: ahli koperasi ANGKASA',
  komuniti: 'Domestik: komuniti masjid',
};

export const ORG_TYPE_LABEL: Record<OrganiserType, string> = {
  yayasan: 'Yayasan',
  ngo: 'NGO',
  masjid: 'Qariah Masjid',
  angkasa: 'Biro Angkasa',
  koperasi: 'Koperasi',
};

export const PKG_LABEL: Record<PackageType, string> = {
  bahagian_lembu: '1/7 bahagian lembu',
  seekor_lembu: 'Seekor lembu (7 bahagian)',
  kambing: 'Seekor kambing',
  unta: '1/7 bahagian unta',
};
export const PKG_SHORT: Record<PackageType, string> = {
  bahagian_lembu: 'Bahagian lembu',
  seekor_lembu: 'Seekor lembu',
  kambing: 'Kambing',
  unta: 'Bahagian unta',
};

export const SOURCE_LABEL: Record<BookingSource, string> = {
  direct: 'Terus',
  organiser_link: 'Pautan penganjur',
  koperasi_link: 'Pautan koperasi',
  agent_link: 'Pautan ejen',
};

export const ANIMAL_FLOW: AnimalStatus[] = ['mengisi', 'sedia', 'disembelih', 'diagihkan'];

export const statusLabel = (s: BookingStatus | OrganiserStatus | ProgrammeStatus | AnimalStatus | string) =>
  STATUS[s]?.label ?? s;

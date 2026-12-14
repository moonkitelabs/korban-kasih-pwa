export type Stream = 'luar_negara' | 'angkasa' | 'komuniti';
export type OrganiserType = 'yayasan' | 'ngo' | 'masjid' | 'angkasa' | 'koperasi';
export type OrganiserStatus = 'draft' | 'pending' | 'approved' | 'suspended' | 'rejected';
export type DocStatus = 'disahkan' | 'menunggu' | 'ditolak' | 'tiada';

export interface OrgDocument {
  id: string;
  name: string;
  fileName?: string;
  status: DocStatus;
}

export interface Organiser {
  id: string;
  name: string;
  shortName: string;
  type: OrganiserType;
  streams: Stream[];
  regNo: string;
  licenceNo?: string;
  address: string;
  state: string;
  district?: string;
  description: string;
  bank: { bankName: string; accountMasked: string; holder: string; pendingChange?: boolean };
  status: OrganiserStatus;
  documents: OrgDocument[];
  contact: { person: string; phone: string; email: string };
  slug: string;
  feeOverride?: FeeAmount | null;
  createdAt: string;
  submittedAt?: string;
  rejectReason?: string;
  pastStats: { animals: number; villages: number; families: number };
  users: { name: string; role: string; email: string }[];
}

export interface Koperasi {
  id: string;
  name: string;
  shortName: string;
  angkasaRegNo: string;
  state: string;
  memberCount: number;
  slug: string;
  status: 'pending' | 'approved';
}

export interface Member {
  id: string;
  name: string;
  ic: string;
  memberNo: string;
  koperasiId: string;
  email: string;
  phone: string;
  verified: boolean;
}

export type PackageType = 'bahagian_lembu' | 'seekor_lembu' | 'kambing' | 'unta';

export interface Package {
  id: string;
  type: PackageType;
  price: number;
  quota: number; // in units of shares (lembu share) or animals (kambing / seekor)
  localCost?: number; // per animal, local currency
}

export type ProgrammeStatus = 'draft' | 'submitted' | 'approved' | 'live' | 'closed' | 'rejected';

export interface Programme {
  id: string;
  organiserId: string;
  stream: Stream;
  title: string;
  slug: string;
  country?: string;
  region?: string;
  mosque?: string;
  district?: string;
  state?: string;
  locationLabel: string;
  description: string;
  packages: Package[];
  openDate: string;
  closeDate: string;
  slaughterDates: string[];
  slaughterTime?: string;
  pickupInfo?: string;
  pickupSlots?: string[];
  distributionPlan: string;
  paymentOptions: { full: boolean; instalment: boolean; months: number[]; bpa?: boolean };
  meatOption: boolean;
  audience: 'public' | 'members_only';
  status: ProgrammeStatus;
  coverLabel: string;
  implementerIds: string[];
  currency?: { code: string; perRM: number };
  geo?: { lat: number; lng: number };
  createdAt: string;
  submittedAt?: string;
  rejectReason?: string;
  changes?: string[];
}

export type AnimalStatus = 'mengisi' | 'sedia' | 'disembelih' | 'diagihkan';
export type AnimalType = 'lembu' | 'kambing' | 'unta';

export interface MediaItem {
  id: string;
  kind: 'video' | 'photo';
  label: string;
  uploaded: boolean;
  createdAt: string;
}

export interface StatusEvent {
  status: string;
  label: string;
  at: string;
  by: string;
}

export interface Animal {
  tag: string;
  type: AnimalType;
  programmeId: string;
  capacity: number;
  localCost?: number;
  status: AnimalStatus;
  media: MediaItem[];
  implementerId?: string;
  wholeBookingRef?: string; // seekor lembu: reserved for one booking
  history: StatusEvent[];
  slaughteredAt?: string;
}

export type AgentStatus = 'pending' | 'active' | 'suspended';

export interface Agent {
  code: string;
  name: string;
  phone: string;
  ic: string;
  bank: { bankName: string; accountMasked: string };
  platformLevel: boolean;
  organiserLinks: { organiserId: string; status: 'pending' | 'approved' | 'rejected' }[];
  status: AgentStatus;
  createdAt: string;
  commissionPaid: number;
}

export type ShareOwnerType = 'organiser' | 'programme' | 'koperasi' | 'agent';

export interface ShareLink {
  id: string;
  ownerType: ShareOwnerType;
  ownerId: string;
  organiserId?: string;
  programmeId?: string;
  label: string;
  path: string;
  clicks: number;
  createdAt: string;
}

export type BookingSource = 'direct' | 'organiser_link' | 'koperasi_link' | 'agent_link';
export type BookingStatus =
  | 'menunggu_bayaran'
  | 'dibayar'
  | 'ansuran_aktif'
  | 'tertunggak'
  | 'tamat_tempoh'
  | 'dibatalkan'
  | 'dipulangkan';

export interface InstalmentItem {
  no: number;
  due: string;
  amount: number;
  paidAt?: string;
}

export interface InstalmentPlan {
  months: number;
  monthly: number;
  method: 'DuitNow AutoDebit' | 'Potongan gaji (BPA)';
  schedule: InstalmentItem[];
  finalDue: string;
}

export interface Allocation {
  tag: string;
  shareNo: number;
}

export interface Booking {
  ref: string;
  token: string;
  programmeId: string;
  packageId: string;
  units: number;
  names: string[];
  payer: { name: string; phone: string; email: string };
  memberId?: string;
  koperasiId?: string;
  source: BookingSource;
  agentCode?: string;
  linkId?: string;
  cameVia?: string;
  marketingConsent?: boolean;
  plan: 'full' | 'instalment';
  instalment?: InstalmentPlan;
  meatOption?: 'agih_semua' | 'ambil_1_3';
  pickupSlot?: string;
  status: BookingStatus;
  allocations: Allocation[];
  createdAt: string;
  paidAt?: string;
  expiresAt: string;
  createdBy?: string; // agent code when made by agent for customer
  history: StatusEvent[];
  total: number;
}

export interface Transaction {
  id: string;
  bookingRef: string;
  instalmentNo?: number;
  gross: number;
  method: 'fpx' | 'card' | 'duitnow' | 'bpa';
  bank?: string;
  paidAt: string;
  settlement: 'belum' | 'diselesaikan';
  batchId?: string;
  refunded?: boolean;
}

export interface FeeAmount {
  mode: 'pct' | 'fixed';
  value: number; // pct as percent number (3 = 3%), fixed as RM per share
}

export interface FeeSettings {
  platform: Record<Stream, FeeAmount>;
  agent: FeeAmount & { payer: 'organiser' | 'platform' };
  gateway: { fpxFixed: number; cardPct: number };
}

export interface Settlement {
  id: string;
  organiserId: string;
  period: string;
  from: string;
  to: string;
  status: 'diproses' | 'dibayar';
  paidAt?: string;
}

export interface DistributionReport {
  id: string;
  programmeId: string;
  location: string;
  date: string;
  families: number;
  packs: number;
  animalTags: string[];
  photos: number;
  submittedBy: string;
  queued: boolean;
  createdAt: string;
  notes?: string;
}

export interface Implementer {
  id: string;
  name: string;
  organisation: string;
  country: string;
  organiserIds: string[];
  email: string;
  phone: string;
  status: 'aktif' | 'dijemput';
}

export interface Complaint {
  id: string;
  type: 'ejen_palsu' | 'bayaran' | 'lain';
  subject: string;
  detail: string;
  agentCode?: string;
  reporterPhone?: string;
  status: 'baru' | 'disiasat' | 'selesai';
  createdAt: string;
}

export interface UploadItem {
  id: string;
  kind: 'video' | 'photo' | 'report';
  label: string;
  tag?: string;
  reportId?: string;
  mediaId?: string;
  progress: number;
  state: 'waiting' | 'uploading' | 'done';
  createdAt: string;
}

export interface PlatformSettings {
  brandName: string;
  whatsapp: string;
  antiScam: string;
  paymentLinkHours: number;
  otpLength: number;
  otpValidityMin: number;
}

export type PersonaKey =
  | 'guest'
  | 'member'
  | 'organiser'
  | 'angkasa'
  | 'koperasi'
  | 'agent'
  | 'implementer'
  | 'admin';

export interface Persona {
  key: PersonaKey;
  organiserId?: string;
}

export interface Attribution {
  agentCode?: string;
  linkId?: string;
  koperasiId?: string;
  at: string;
}

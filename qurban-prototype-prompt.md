# Build: clickable UI prototype for a multi-organiser qurban platform (frontend only, sample data)

You are building a **clickable, front-end-only prototype** that I will demo to a client **tomorrow**. There is **no backend**: all data is sample data held in the browser. It must look like a real product, run reliably on a laptop and a phone, and let me walk through every main flow end to end without anything breaking.

Work autonomously. Do not stop to ask me questions; where something is undecided, use the placeholder or the sensible default given here and keep going. Build in the priority order in section 11 so that if time runs out, the most important flows are finished and polished rather than everything half-done.

---

## 1. The product in one paragraph

A web platform (with installable PWA modes) where **registered organisers** run qurban (Eid al-Adha sacrifice) programmes and the **public or members** book and pay for shares online. There are **three streams**:

1. **Luar negara (foreign)** — run by registered **Yayasan / NGOs**; animals slaughtered overseas by field partners; open to the public.
2. **Domestik: ANGKASA** — run by **Biro Angkasa** through the **koperasi (co-operatives)** registered under it; **only verified koperasi members** can book; members can pay **in full or by monthly instalment**.
3. **Domestik: komuniti** — run by **Qariah Masjid (mosque committees) or NGOs**; open to the public and aimed at people living near the mosque; slaughter happens at the mosque.

Every organiser and agent can **share their own link**. Every payment goes through the **platform's own payment page**, so the **platform owner (app provider)** sees all payments and the platform fee it earns, and each organiser and agent sees their own share.

Organisers must **register and be approved** by the platform before their programmes are published. Programmes also need approval before they go live.

---

## 2. Tech stack and project setup

- **Vite + React + TypeScript**
- **Tailwind CSS** for styling (configure the brand tokens in section 3)
- **React Router** for routes
- **Zustand** (with `persist` to `localStorage`) for one shared demo store, so an action in one portal shows up in another (e.g. a booking made on the public site appears in the organiser's dashboard; a programme approved by the platform admin appears on the marketplace)
- **lucide-react** for icons (no emoji anywhere in the UI)
- **Recharts** for the few charts
- `vite-plugin-pwa` for a basic manifest so the agent and implementer modes can be "added to home screen" (nice to have, not required)
- No UI kit is required; build clean components yourself with Tailwind. If you prefer, shadcn/ui is acceptable.
- Must build to a **static site** (`npm run build`) that I can host on Vercel or Netlify, and run with `npm run dev`.

Folder outline:

```
src/
  app/               router, layouts, providers
  brand.ts           brand name, colours, contact constants (one place to change the name)
  data/              seed data (typed), split by entity
  store/             zustand store + actions + selectors
  lib/               money, dates, id/token generators, fee-split calculator
  components/        shared UI (buttons, cards, tables, badges, stepper, timeline, modals, toasts)
  portals/
    public/          marketplace + booking + tracking + participant area
    organiser/
    angkasa/
    koperasi/
    agent/
    implementer/
    admin/           platform admin
  demo/              persona switcher, demo guide page, reset button
```

---

## 3. Brand, look and language

- **Brand name is not final.** Put it in `brand.ts` as `BRAND_NAME = "Qaseh Qurban"` and use the constant everywhere, so I can switch to "Korban Kasih" in one line. Domain shown in links: `qasehqurban.com` (also a constant).
- **Colours:**
  - Primary deep green `#1F5135` (dark variant `#14361F`, hover `#123622`)
  - Accent gold `#C9962E` (text on gold uses `#1C2B22`)
  - Page background cream `#FBF8F1`; cards white `#FFFFFF`; borders `#E6E0D2`; soft fill `#F1ECDF`
  - Body text `#1C2B22`; secondary text `#4A5A50` / `#5B6B60`
  - Success tint `#E3EFE6` / text `#1F5135`; warning tint `#F6EBD3` / text `#7A5410`; danger tint `#FBE9E7` / border `#F2B8B5` / text `#8A1C14`
- **Fonts (Google Fonts):** headings in **Fraunces** (600/700), everything else in **Plus Jakarta Sans** (400–700).
- **Style:** calm, trustworthy, generous whitespace, rounded cards (16–20px), pill buttons (min height 44–48px), no gradients, no stock-photo clutter. Image areas are tinted placeholder boxes labelled with what goes there (e.g. "Video sembelihan").
- **Language:** all public, participant, organiser, ANGKASA, koperasi, agent and admin screens in **Bahasa Melayu**. The **implementer (field partner) app** is in **English** with a visible "EN · BM" switch (overseas partners). Write natural Malay UI copy (e.g. "Tempah Sekarang", "Semak status", "Bayar melalui FPX", "Menunggu kelulusan").
- **Money:** `RM 1,250.00` format (`Intl.NumberFormat('ms-MY', { style: 'currency', currency: 'MYR' })`). Dates in Malay (`14 Dis 2026`). Use Hijri year labels where natural (`Aidiladha 1448H / 2027`).
- **Accessibility:** real `<button>`/`<a>`/`<label>`, visible focus states, 4.5:1 contrast, touch targets ≥ 44px, works at 375px wide.
- **Trust elements everywhere money is involved:**
  - A red-tinted anti-scam notice: **"[BRAND] TIDAK menerima bayaran ke akaun peribadi ejen. Bayar hanya melalui halaman bayaran rasmi."**
  - A **"Penganjur disahkan"** (verified organiser) badge on organiser and programme pages.
  - The organiser's registration number and collection licence (if any) on programme pages, the payment page and receipts.
- A floating **"WhatsApp"** button on public pages that opens a `https://wa.me/60XXXXXXXXX` link (manual WhatsApp, no API).

---

## 4. Demo controls (important for the presentation)

- A small, collapsible **persona switcher** fixed at the bottom-left of every page (clearly styled as a demo tool, e.g. dark pill "Mod demo"). Personas:
  - Orang awam (guest)
  - Ahli koperasi (ANGKASA member: Siti Aminah binti Omar, Koperasi Guru Selangor)
  - Penganjur: Yayasan Ihsan Global (foreign)
  - Penganjur: Masjid Al-Falah, Shah Alam (community)
  - Biro Angkasa
  - Koperasi Guru Selangor Berhad
  - Ejen: AMIN
  - Pelaksana / rakan lapangan (field partner)
  - Pentadbir platform (platform admin)
  Switching persona routes to that persona's home.
- A **"Reset data demo"** button (restores seed data).
- A **Demo guide** page at `/demo` listing the scripted walkthroughs in section 10, each with a "Mulakan" button that sets the right persona and deep-links to the starting screen.
- Mock rules to state on the guide page:
  - Every OTP code is **123456**.
  - The mock payment page has **Berjaya / Gagal / Tertunda** buttons.
  - The implementer app has an **Online / Offline** toggle.

---

## 5. Data model (TypeScript types) and seed data

Create typed seed data that looks realistic but is clearly fictional. Label anything that is a business assumption (prices, fees, countries) as sample data on the Demo guide page.

**Entities:**

- `Organiser` — id, name, type (`yayasan` | `ngo` | `masjid` | `angkasa` | `koperasi`), stream(s), registration number, collection licence number (yayasan), address, state, logo placeholder, bank/settlement account (masked), status (`draft` | `pending` | `approved` | `suspended`), documents (list with status), contact, slug (for links), platform fee rule id, createdAt.
- `Koperasi` — id, name, ANGKASA registration no., state, member count, slug, status; belongs to ANGKASA.
- `Member` — koperasi member: name, IC (masked), member no., koperasi id, email, phone, verified flag.
- `Programme` — id, organiserId, stream (`luar_negara` | `angkasa` | `komuniti`), title, slug, location (country for foreign; mosque + district + state for community; "Seluruh Malaysia, pelaksana [X]" for ANGKASA), description, packages, quotas, open/close dates, slaughter date(s), distribution plan, payment options (`full` and/or `instalment` with months allowed), meat option for community (`agih semua` / `ambil 1/3`), audience (`public` | `members_only`), status (`draft` | `submitted` | `approved` | `live` | `closed` | `rejected`), cover image placeholder.
- `Package` — id, programmeId, type (`bahagian_lembu` | `seekor_lembu` | `kambing` | `unta` optional), price (RM), quota, sold count, local-currency cost (for foreign).
- `Animal` — tag number (e.g. `L-012`, `K-104`), type, programmeId, local cost, shares filled (n/7 for cattle), status (`mengisi` | `sedia` | `disembelih` | `diagihkan`), media (placeholder list), implementerId.
- `Agent` — code (e.g. `AMIN`), name, phone, IC (masked), bank (masked), linked organiser ids (an agent can be approved by the platform or by specific organisers), status (`pending` | `active` | `suspended`), commission rule id.
- `ShareLink` — id, owner type (`organiser` | `programme` | `koperasi` | `agent`), owner id, URL path, clicks, bookings, sales.
- `Booking` — reference (e.g. `QQ27-0142`), **tracking token** (random, e.g. `k7f3x9`, so the tracking URL is `/t/QQ27-0142-k7f3x9`), programmeId, packageId, quantity, participant names (one per share, with `(arwah)` support), payer (name, phone, email), memberId (ANGKASA), source (`direct` | `organiser_link` | `koperasi_link` | `agent_link`), agentCode, koperasiId, payment plan (`full` | `instalment`), status (`menunggu_bayaran` | `dibayar` | `ansuran_aktif` | `tertunggak` | `tamat_tempoh` | `dibatalkan`), animal allocation (tag + share no.), createdAt, payment link expiry (createdAt + 48h).
- `InstalmentPlan` — bookingId, months, monthly amount, method (`DuitNow AutoDebit` | `Potongan gaji (BPA)` — show both as options, mark BPA as "tertakluk kepada persetujuan Biro Angkasa"), schedule (due date, amount, status `dibayar` | `akan datang` | `tertunggak`), final due date (must be before slaughter date).
- `Transaction` — id, bookingId, (instalment no.), gross amount, gateway fee, **platform fee**, **agent commission**, **organiser net**, paid date, settlement status (`belum` | `diselesaikan`), settlement batch id.
- `FeeRule` — platform fee as percentage or fixed RM per share, optionally per stream; agent commission rule (percentage or fixed, payer = organiser or platform, tiers).
- `Settlement` — organiserId, period, gross, fees, commissions, net paid, status, statement PDF placeholder.
- `DistributionReport` — programmeId, village/location, date, estimated families, packs, animals involved, 3–5 photo placeholders, submitted by implementer, offline-queued flag.
- `StatusEvent` — bookingId or animal tag, status, timestamp, by whom (admin/implementer).

**Seed volume (enough to make dashboards look alive):**

- Platform: 1 admin.
- Organisers:
  - 2 yayasan (foreign), e.g. "Yayasan Ihsan Global" and "Yayasan Amal Ummah"
  - 1 NGO (foreign + community), e.g. "Pertubuhan Kebajikan Insan Prihatin"
  - 2 masjid (community), e.g. "Masjid Al-Falah, Shah Alam" and "Masjid Ar-Rahman, Bangi"
  - ANGKASA (Biro Angkasa)
  - 1 organiser in `pending` state with documents to review (to demo approval)
- Koperasi under ANGKASA: 4 (e.g. "Koperasi Guru Selangor Berhad", "Koperasi Kakitangan Kerajaan Johor", "Koperasi Jururawat Malaysia", "Koperasi Peneroka Pahang"), each with 50–200 sample members (generate programmatically).
- Programmes: ~8 live:
  - foreign: 3 countries — use **Kemboja, Bangladesh, Tanzania** as sample countries
  - community: 2 mosques
  - ANGKASA: 1 national programme
  - plus 1 programme `submitted` awaiting approval and 1 `draft`
- Sample prices:
  - foreign: 1/7 lembu RM 350–450, seekor lembu = 7× share, kambing RM 650–850
  - community: 1/7 lembu RM 700–850, kambing RM 1,100–1,400
  - ANGKASA: 1/7 lembu RM 750, instalment 3, 6 or 10 months
- Animals: 30–60 across programmes with mixed statuses.
- Agents: 6 (one pending, one suspended).
- Bookings: ~150 generated with a realistic mix of sources, statuses and plans; ~40 ANGKASA bookings on instalment, including a few `tertunggak` (in arrears).
- Transactions generated from paid bookings/instalments using the fee-split calculator.
- Settlements: 2 periods per organiser.
- Distribution reports: 4.

**Fee split calculator** (`lib/fees.ts`), used by every screen that shows money:

```
gross
- gateway fee   (sample: RM 1.00 per FPX transaction, 1.5% for card)
- platform fee  (sample: 3% of gross; ANGKASA stream 2%)
- agent commission (sample: 5% of gross when the booking came through an agent link; paid by organiser)
= organiser net
```

All rates are editable in the platform admin fee settings, and the change should recalculate the demo figures.

---

## 6. Routes and screens

Every screen must be responsive. Phone-first for public, participant, agent and implementer screens; desktop-first (but usable on tablet) for organiser, ANGKASA, koperasi and admin portals.

### 6.1 Public marketplace (`/`)

- **Home `/`:**
  - Header: logo, nav (Program, Cara ia berfungsi, Penganjur, Semak ejen, Soalan lazim), "Tempahan saya", "Tempah sekarang".
  - Hero: "Qurban dengan amanah, dengan bukti", with the main call to action.
  - **Three stream cards:** Luar negara, Ahli koperasi ANGKASA, Komuniti masjid. Each card has a short line and a button.
  - Featured programmes; how it works (Pilih program → Bayar → Sembelihan → Terima bukti).
  - "Qurban tahun lepas" gallery with stat counters (animals, villages, families: sample numbers).
  - Verified organisers strip; anti-scam notice; FAQ; footer with platform company details placeholder.
- **Programme listing `/program?aliran=…`:**
  - Filters: stream, country (foreign), state/district (community), animal type, price range.
  - "Berhampiran saya" (near me) sort for community that uses mock location.
  - Cards show organiser + verified badge, location, price from, % quota filled, closing date.
- **Programme page `/p/:slug`:**
  - Cover, organiser block (name, registration no., licence, verified badge, link to organiser page), location, slaughter date, distribution plan.
  - Packages with price and remaining quota.
  - What you get: video by tag, distribution report, digital certificate, tracking link.
  - Community-only: meat option and pickup information.
  - FAQ; sticky "Tempah" panel; anti-scam notice.
  - If `?ref=AGENTCODE` is present, show a subtle "Anda dirujuk oleh ejen AMIN" chip and store attribution in the store for 30 days.
  - **ANGKASA programme page** shows "Untuk ahli koperasi berdaftar sahaja" and routes to member verification.
- **Organiser page `/o/:slug`:** profile, documents verified (list with ticks), all programmes by this organiser, past-year stats.
- **Co-op landing `/k/:slug`:** koperasi-branded entry to the ANGKASA programme ("Program qurban ahli Koperasi Guru Selangor"), starts member verification.
- **Agent check `/semak-ejen`:** enter agent code or phone. Results:
  - "Berdaftar & aktif": name, code, which organisers, masked phone.
  - "Tidak sah / digantung": warning, "Laporkan di WhatsApp".
- **Static pages:** Soalan lazim, Polisi (privacy PDPA, terms, refund: template text with a "templat, perlu semakan peguam" note), Tentang platform.

### 6.2 Booking flow (`/tempah/:programmeSlug`)

A stepper (5 steps) that works beautifully on a phone. Show a progress bar and keep an order summary visible (sticky sidebar on desktop, collapsible on mobile).

1. **Pakej:** choose package and quantity (cattle shares 1–7; "seekor lembu" auto-sets 7 names).
2. **Nama peserta:**
   - One input per share, with format help: "Nama bin/binti Nama Bapa; tambah (arwah) jika telah meninggal dunia".
   - A gentle spelling hint demo (e.g. typing "bnti" suggests "binti").
   - "Isi semula nama lama" link (uses the participant OTP flow).
3. **Maklumat pembayar:**
   - Name, phone, email and **email typed twice**, with a mismatch error.
   - Agent code field: prefilled and locked when it came from a link, otherwise optional.
   - **"Anda datang melalui"** (Orang awam / Masjid / Koperasi / Ejen / Lain-lain).
   - Optional marketing consent checkbox.
3a. **ANGKASA only: Pengesahan ahli.** Insert this before Nama peserta:
   - Enter IC or member number and choose koperasi.
   - Mock lookup.
   - OTP sent to the member's email (code 123456).
   - Then "Ahli disahkan: Siti Aminah binti Omar · Koperasi Guru Selangor".
4. **Semak & bayar:**
   - Summary.
   - **Payment plan** (ANGKASA only): Bayar penuh vs Ansuran 3/6/10 bulan, with a live schedule table (dates, amounts, final payment before slaughter date) and method (DuitNow AutoDebit / Potongan gaji BPA).
   - Official recipient block: organiser name + registration + licence.
   - Wakalah consent checkbox: "Saya mewakilkan [penganjur] untuk melaksanakan qurban ini bagi pihak nama-nama di atas".
   - Anti-scam notice; "Bayar sekarang".
5. **Mock payment gateway page `/bayar/:ref`:**
   - Styled as a neutral third-party page ("Gerbang Pembayaran (demo)").
   - Shows recipient, amount, FPX bank list, and three buttons: Berjaya / Gagal / Tertunda.
   - Results:
     - **Berjaya** → success page with reference, the tracking link (copy + "Kongsi ke WhatsApp"), "resit dihantar ke e-mel". This creates the booking + transaction(s) in the store, allocates the share to an animal (auto-fill cattle in groups of 7) and credits the agent/koperasi link.
     - **Gagal** → failure page (no money deducted, try again, change method).
     - **Tertunda** → pending page (do not pay twice, 48-hour link).
   - **Expired payment link page:** "Pautan bayaran tamat tempoh (48 jam)".

### 6.3 Participant area

- **Tracking `/t/:refToken`:** no login.
  - Header with reference and programme.
  - Names on the booking.
  - Vertical timeline: Dibayar → Diagih ke haiwan (e.g. "Lembu L-012 · 5/7 penuh") → Disembelih (video placeholder + 3 photos) → Diagihkan (distribution report: village, date, estimated families).
  - Certificate card ("Muat turun sijil (PDF)" opens the certificate view); "Kongsi ke WhatsApp".
  - Instalment bookings also show the schedule with paid/upcoming/overdue and a "Bayar ansuran" button (mock).
  - Domestic shows slaughter venue, time and meat pickup slot.
- **Tempahan saya `/saya`:**
  - Email → OTP (123456) → list of all bookings grouped by year.
  - For ANGKASA members: instalment summary and next due date.
  - "Tempah semula dengan nama yang sama".
- **Certificate view `/sijil/:ref/:n`:** A4 landscape, print-friendly (`window.print()`). Shows:
  - Bismillah, title "Sijil Qurban", participant name, animal tag + share, programme + country/venue, slaughter date, reference
  - mock QR code (draw a simple SVG grid)
  - two signature lines: organiser representative and platform
- **Email preview `/demo/emel/:type`:** rendered sample emails for receipt, status update, OTP, instalment reminder and instalment overdue, so I can show the notification design.

### 6.4 Organiser portal (`/penganjur`)

Left sidebar layout. The organiser's name and type are at the top, with a status chip.

- **Daftar penganjur `/penganjur/daftar`** — a multi-step registration wizard:
  1. Organiser type (Yayasan/NGO, Masjid, Koperasi via ANGKASA is not self-serve)
  2. Organisation details
  3. Documents upload, with the required list depending on type:
     - Yayasan: SSM/ROS certificate, collection licence, bank letter, overseas partner agreement
     - Masjid: letter from the state religious council (Majlis Agama Islam Negeri) or JAIS appointment letter, committee list, bank letter
     - NGO: ROS certificate, bank letter
  4. Settlement bank account
  5. Agreement to platform terms and fee
  6. Submitted → "Menunggu kelulusan platform" screen
- **Papan pemuka (dashboard):**
  - KPIs: gross sales, net to organiser, shares sold, animals filled, pending payments.
  - Sales by source chart (direct / organiser link / agent).
  - Programmes list with status chips; recent bookings.
- **Program:**
  - List.
  - **Create programme wizard:** stream, location, packages + quotas + prices (+ local cost for foreign), dates, payment options (instalment only for ANGKASA), meat option (community), distribution plan, media placeholders.
  - Programme detail with an edit lock once live; "Hantar untuk kelulusan".
- **Haiwan:**
  - Table by tag with fill level, status **dropdown (manual status update)** and media count.
  - "Agih automatik" button.
  - Assign implementer.
- **Tempahan & bayaran:** searchable/filterable table (status, package, source, agent, date) with a booking detail drawer (names, payer, payments, status history, resend email, mark refund).
- **Senarai lafaz:** pick an animal → print-ready name sheet (numbered 1–7 names, tag, venue/country, signature line). Print button.
- **Pautan & promosi:**
  - The organiser's own links (organiser page, each programme) with copy, QR code (simple SVG), "Kongsi ke WhatsApp" and click/booking/sales counts.
  - Downloadable promo kit placeholders (poster, short video, ready-made text).
- **Ejen:**
  - Approve or reject agent applications for this organiser.
  - Agent table (code, sales, commission due/paid), "Nyahaktif serta-merta" (suspend now).
  - Commission rule shown read-only if set by the platform, editable if the organiser pays.
- **Pelaksana:** invite/manage implementers (overseas partner or mosque committee), linked to animals.
- **Kewangan:**
  - Transaction ledger with the split columns (gross, gateway fee, platform fee, agent commission, net).
  - Settlements by period with "Muat turun penyata" (statement preview).
  - Foreign programmes also show cost in local currency and margin.
- **Laporan agihan:** distribution reports received from implementers.
- **Tetapan:** profile, documents, bank account (masked; change needs platform re-approval), users.

### 6.5 ANGKASA portal (`/angkasa`)

- **Dashboard:**
  - KPIs: members booked, shares, gross collected, instalments active, members in arrears, collection rate.
  - A chart of collections by month.
  - A table by koperasi.
- **Koperasi:**
  - List of koperasi under ANGKASA with member counts, bookings and arrears.
  - Add/approve koperasi.
  - Per-koperasi link and QR.
- **Ahli:** member list import (mock CSV upload with preview and "import 1,240 ahli" confirmation) and verification status.
- **Program ANGKASA:** the national programme setup (same wizard as organiser, with instalment options 3/6/10 months and BPA salary deduction toggle).
- **Ansuran:**
  - Instalment plans with status filters (aktif / tertunggak / selesai).
  - An arrears list with "Hantar peringatan e-mel".
  - A **policy banner**: "Qurban hanya dilaksanakan selepas bayaran penuh diterima sebelum [tarikh]" (placeholder; business rule undecided).
- **Kewangan:** ledger and settlement like the organiser.

### 6.6 Koperasi portal (`/koperasi`)

Read-mostly:
- its own members' bookings and instalment status
- its share link + QR + WhatsApp share
- sales and member participation rate
- downloadable member report

### 6.7 Agent app (`/ejen`, phone layout with bottom tab bar)

- **Daftar ejen:**
  - Form: name, phone, IC, bank, account.
  - Choose organisers to represent, or the platform.
  - Must tick "Saya tidak akan menerima tunai atau pindahan wang".
  - Leads to a pending screen.
- **Utama:**
  - Sales, shares, commission due, commission paid.
  - **My links**: one per approved programme, each with copy, WhatsApp share and QR.
  - Leaderboard (top 5, "anda" highlighted, campaign prize placeholder).
- **Tempah untuk pelanggan:**
  - Choose programme/package, enter participant names and the customer's payer details.
  - **Generate payment link** valid 48 hours, showing the link, the WhatsApp message text, "Hantar melalui WhatsApp" (opens wa.me with the prefilled text) and "Salin pautan".
  - Warning: never accept cash or transfers.
- **Pelanggan:** customers with status (menunggu bayaran / dibayar / tamat tempoh).
- **Komisen:** ledger of commission per booking (only after payment received) and payouts.
- **Bahan:** marketing materials to download (placeholders).

### 6.8 Implementer app (`/pelaksana`, phone layout, English UI with EN·BM switch)

- **Sign in:** email/phone + password (any value works).
- **My animals:** list by tag (scan-tag button shows a mock camera modal).
- **Animal detail:**
  - "View names for lafaz".
  - Status buttons: Ready → Slaughtered → Distributed.
  - "Record video" / "Take photo" add placeholder files.
  - **Upload queue** with per-file progress.
- **Online/Offline toggle:** when offline, a banner reads "Offline · saved on phone, will upload automatically", and queued items show "Waiting for internet". Switching back online animates the queue uploading and updates the participant tracking pages.
- **Distribution report form:** location/village, date, estimated families, packs, animals involved (chips), 3–5 photos (counter), photo guide ("avoid close-up faces, especially children"), submit (queued when offline).

### 6.9 Platform admin (`/admin`)

Desktop sidebar layout.

- **Dashboard:**
  - KPIs: total gross (all organisers), **platform fee earned**, transactions, active organisers, live programmes, pending approvals.
  - Revenue by stream and by month (charts).
  - A top organisers table.
- **Kelulusan (approvals):**
  - Organiser applications with a document checklist viewer (placeholder documents), approve/reject with reason.
  - Programme submissions with a diff-style summary, approve/reject.
  - Agent applications that are platform-level.
  - Approving changes status immediately across the demo (the programme appears on the marketplace).
- **Penganjur:** all organisers, status, stream, GMV, fee rule, "Gantung" (suspend) action.
- **Program:** all programmes across organisers with filters.
- **Transaksi:**
  - Full ledger across organisers with filters (organiser, stream, source, agent, date, settlement status).
  - Split columns; totals row; CSV export (generate a real CSV download from store data).
- **Penyelesaian (settlements):** settlement batches per organiser and period, mark as paid, statement preview.
- **Hasil platform (revenue):** fee earned by organiser/stream/period, chart and table.
- **Pautan & atribusi:** top links by sales; bookings by source.
- **Ejen:** all agents, status, organisers linked, sales, commission.
- **Tetapan yuran (fee settings):**
  - Platform fee per stream (percentage or fixed RM per share), per-organiser override, agent commission default and payer, gateway fee assumption.
  - Changing values recalculates demo transactions; show a preview of the split on a RM 1,000 example.
- **Tetapan platform:** brand name, contact WhatsApp number, anti-scam text, payment-link validity (48h), OTP settings (display only).
- **Aduan (complaints):** list of reports (e.g. a fake agent reported) with status.

---

## 7. Shared components to build first

- Layouts: PublicLayout, PortalLayout (sidebar + topbar), PhoneAppLayout (top bar + bottom tabs)
- Button variants (primary green, accent gold, outline, ghost, danger), Badge/Chip (status colours), Card, Stat tile, DataTable (sort, filter, search, pagination, row click → drawer), Drawer, Modal, Toast, Stepper, Timeline, Tabs, EmptyState, Skeleton
- MoneyText, DateText, StatusChip (central mapping status → label + colour), VerifiedBadge, AntiScamNotice, ShareLinkCard (copy + QR + WhatsApp), OtpInput, ImagePlaceholder, FileUploadMock, CertificateView, EmailPreview frame
- Charts: simple bar/line with Recharts in brand colours

---

## 8. Behaviour rules the demo must respect

- A **programme only appears on the marketplace** when its organiser is `approved` and the programme is `approved`/`live`.
- A **suspended agent's link** shows an "Ejen ini tidak lagi aktif" notice on the programme page, and the booking is not credited to them.
- **ANGKASA programme** cannot be booked without member verification; a non-member IC shows "Tiada dalam senarai ahli. Hubungi koperasi anda."
- **Instalment schedule** must end before the slaughter date; months that do not fit are disabled with a tooltip.
- **Cattle allocation:** shares fill an animal up to 7 before opening the next tag; a 7-share booking takes a fresh animal.
- **Commission** is only counted on paid transactions; refunded bookings reverse commission and fee.
- **Tracking URLs** use the random token; a wrong token shows a friendly "Pautan tidak sah" page.
- Every money screen uses the same fee-split calculator, so numbers agree across portals.

---

## 9. Out of scope

Leave these out:
- any real backend, database or auth
- real payment gateway, email, WhatsApp API, file storage or maps
- real PDF generation (use the print view)
- real offline sync (simulate it)

Do not add analytics or third-party scripts beyond Google Fonts.

---

## 10. Demo scripts (put these on `/demo`; each must work end to end)

1. **Foreign qurban via an agent link (public):**
   1. Open `/p/kemboja-2027?ref=AMIN`.
   2. Book 2 shares with one "(arwah)" name.
   3. Pay → Berjaya → success.
   4. Open the tracking link.
   5. Switch to **Pelaksana**: mark the animal Slaughtered and upload media; go Offline, submit a distribution report, go Online.
   6. Reopen tracking: video, report and certificate are there.
   7. Switch to **Ejen AMIN**: the new commission shows.
   8. Switch to **Admin**: the transaction shows with the platform fee.
2. **ANGKASA member with instalments:**
   1. Open `/k/koperasi-guru-selangor`.
   2. Verify member (OTP 123456).
   3. Book 1 share on 6-month instalment and see the schedule.
   4. Pay the first instalment.
   5. Switch to **Biro Angkasa**: the member shows under that koperasi, and the arrears list exists.
   6. Switch to **Koperasi**: the booking appears.
3. **Community mosque:**
   1. Browse "Komuniti", sort "Berhampiran saya", open Masjid Al-Falah.
   2. Book 1 kambing choosing "ambil 1/3".
   3. Tracking shows venue, time and pickup slot.
4. **New organiser onboarding:**
   1. As a new masjid, register and upload documents → pending.
   2. Switch to **Admin**: review and approve the organiser, then approve its submitted programme.
   3. Back on the marketplace, the programme is now listed.
5. **Organiser operations:**
   1. As **Yayasan Ihsan Global**: dashboard.
   2. Create a share link and copy it.
   3. Approve a pending agent.
   4. Update an animal status manually.
   5. Print the lafaz sheet.
   6. View the ledger and a settlement statement.
6. **Agent books for a customer:**
   1. As **AMIN**: Tempah untuk pelanggan → generate the 48-hour payment link → "Hantar melalui WhatsApp".
   2. Open the link as the customer and pay.
   3. Show the expired-link version too.
7. **Platform revenue:**
   1. As **Admin**: revenue dashboard by stream.
   2. Change the ANGKASA fee from 2% to 2.5% in fee settings and see the figures update.
   3. Export the transactions CSV.
8. **Anti-scam:**
   1. Use `/semak-ejen` to check `AMIN` (active), then `FAIZ` (suspended).
   2. "Laporkan" creates a complaint visible in admin.

---

## 11. Build order (do it in this order; commit after each step)

1. **Foundation:** project setup, brand tokens, fonts, layouts, shared components, store + seed data + fee calculator, persona switcher, reset, `/demo` page skeleton.
2. **P0 public + booking:** home, programme listing, programme page, booking stepper (incl. ANGKASA verification + instalment plan), mock payment, success/fail/pending, tracking page, certificate view.
3. **P0 portals for the demo:** platform admin (dashboard, approvals, transactions, fee settings, revenue), organiser portal (dashboard, programmes + create wizard, animals with manual status, bookings, links, ledger), ANGKASA portal (dashboard, koperasi, instalments).
4. **P1:** agent app (home, links, book for customer + payment link, commission), implementer app (animals, status, media queue, offline toggle, distribution form), organiser registration wizard, koperasi portal, Tempahan saya (OTP).
5. **P2:**
   - agent check page, organiser public page, co-op landing, email previews, settlements, complaints, lafaz print, promo kit, PWA manifest
   - polish pass: empty states, loading skeletons, mobile checks at 375px, copy review
6. **Final check:** run every script in section 10 yourself in the browser, fix anything that breaks, and confirm `npm run build` succeeds with no TypeScript errors. Write a short `README.md` with how to run, how to deploy to Vercel, and the demo scripts.

---

## 12. Definition of done

- `npm run dev` and `npm run build` both work with zero TypeScript errors.
- All 8 demo scripts in section 10 run end to end without dead links or console errors.
- Every route renders correctly at 375px and 1440px wide.
- Data changes made in one portal are visible in the others, persist across reloads, and "Reset data demo" restores the seed.
- No lorem ipsum. All copy is in natural Malay (English in the implementer app), and every undecided business value appears as a clearly marked sample.

# Qaseh Qurban — clickable prototype

A front-end-only prototype of a multi-organiser qurban (Aidiladha 1448H / 2027) platform: a public marketplace, organiser, ANGKASA and koperasi portals, an agent phone app, a field implementer phone app and a platform admin.

**Everything is mock.** There is no backend. All data lives in the browser (localStorage) and is shared across every portal, so an action in one portal appears in the others. Payments, OTP, uploads, e-mail and WhatsApp are simulated. All names, IC numbers, amounts and organisations are sample data.

## Run it

Requires Node 20+ (tested on Node 22).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + static build into dist/
npm run preview    # serve the built dist/ locally
```

## Deploy

The build is a static SPA in `dist/`.

- **Vercel:** import the repository. The framework preset is detected as Vite, with build command `npm run build` and output `dist`. `vercel.json` already rewrites all routes to `index.html`. From the CLI: `npx vercel` (preview) or `npx vercel --prod`.
- **Netlify / Cloudflare Pages:** build `npm run build`, publish `dist`. `public/_redirects` handles SPA routing.

## Demo controls

- **Mod demo** pill (bottom-left on every page): switch persona (Orang awam, Ahli koperasi, Penganjur YIG / Al-Falah, Biro Angkasa, Koperasi, Ejen AMIN, Pelaksana, Admin). It also has a link to the demo guide and **Reset data demo**.
- **`/demo`**: the presenter guide with all 8 scripts, each with a **Mulakan** button that sets the right persona and opens the start page. It also links to e-mail previews and the expired-link example.
- **OTP** is always `123456`.
- **Payment page:** choose **Berjaya**, **Gagal** or **Tertunda**.
- **Implementer app:** the **Online/Offline** toggle in the header. While offline, media and reports queue on the "phone"; going online uploads them with progress.
- Demo "today" is fixed at **14 Dis 2026**. Slaughter is **27 Mei 2027**, and instalments must finish by **20 Mei 2027**, so the 10-month option is correctly unavailable.

Change the brand name, domain, WhatsApp number and colours in `src/brand.ts` (for example `BRAND_NAME = "Korban Kasih"`).

## Demo scripts

| # | Script | Start |
|---|--------|-------|
| 1 | **Foreign qurban via agent link:** book 2 shares (one "(arwah)") → pay → tracking. Then, as **Pelaksana**: mark Slaughtered, record video, go Offline, submit the distribution report, go Online. Reopen tracking to see the video, report and certificate. **Ejen AMIN** sees the commission; **Admin** sees the transaction with the platform fee. | `/p/kemboja-2027?ref=AMIN` |
| 2 | **ANGKASA member with instalments:** verify member (IC `850312-10-5524` or `KGS-00123`, OTP `123456`), book 1 share on 6 months, see the schedule, pay the first instalment. **Biro Angkasa** sees it under Ansuran (with the arrears list); **Koperasi** sees the booking. | `/k/koperasi-guru-selangor` |
| 3 | **Community mosque:** Komuniti → *Berhampiran saya* → Masjid Al-Falah, book 1 kambing with *Ambil 1/3* and a pickup slot. Tracking shows the venue, time and slot. | `/program?aliran=komuniti` |
| 4 | **New organiser onboarding:** register a masjid (*Isi data contoh*), upload documents → pending, create the first programme and submit it. **Admin** approves the organiser and then the programme, and it appears on the marketplace. | `/penganjur/daftar` |
| 5 | **Organiser operations (Yayasan Ihsan Global):** dashboard, create and copy a share link, approve the pending agent HANA, change an animal's status, print the lafaz sheet, and view the ledger and a settlement statement. | `/penganjur` |
| 6 | **Agent books for a customer:** as AMIN, *Tempah untuk pelanggan* → 48-hour payment link → *Hantar melalui WhatsApp*. Open the link as the customer and pay. Also show the expired-link version (from `/demo`). | `/ejen/tempah` |
| 7 | **Platform revenue:** revenue by stream, change the ANGKASA fee 2% → 2.5% (*Simpan & kira semula*) and the figures update. Export the transactions CSV. | `/admin/hasil` |
| 8 | **Anti-scam:** `/semak-ejen` with `AMIN` (active) and `FAIZ` (suspended), then *Laporkan* → the complaint appears in Admin → Aduan. | `/semak-ejen` |

## Structure

```
src/
  brand.ts              brand name, domain, colours, anti-scam text
  data/                 types + deterministic seed (organisers, programmes, ~150 bookings, 510 members…)
  lib/                  money/dates/ids, fee split calculator (fees.ts), booking rules (booking.ts)
  store/                Zustand store (persisted) + selectors (ledger rows, totals, agent stats)
  components/           UI kit, DataTable, charts, overlays, widgets
  app/                  router + layouts (public, portal, phone app, persona gate)
  demo/                 persona switcher, /demo guide, e-mail previews
  portals/
    public/             marketplace, booking stepper, mock gateway, tracking, certificate, /saya
    organiser/          /penganjur portal + registration wizard
    angkasa/            /angkasa portal
    koperasi/           /koperasi portal
    agent/              /ejen phone app
    implementer/        /pelaksana phone app (EN · BM)
    admin/              /admin platform admin
    shared/             finance tables, booking drawer, programme wizard
```

## Fee split

Calculated on the fly from the settings in Admin → Yuran, so any change recalculates every figure. The defaults are:

- Gateway: RM 1.00 per FPX, 1.5% card
- Platform fee: 3% (foreign and community), 2% (ANGKASA)
- Agent commission: 5%, paid by the organiser

Per-organiser overrides are supported. Refunds reverse the platform fee and the commission.

## Known prototype assumptions

- Policy and legal pages are templates and need legal review.
- Exchange rates, local animal costs and company details are placeholders.
- The instalment policy text is a placeholder pending a business decision.
- The "Berhampiran saya" location is mocked as Seksyen 13, Shah Alam.

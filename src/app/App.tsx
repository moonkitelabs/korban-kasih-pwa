import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PublicLayout, ScrollToTop } from './layouts';
import { Toaster } from '@/components/overlays';
import { PersonaSwitcher, UploadTicker } from '@/demo/PersonaSwitcher';
import Home from '@/portals/public/Home';
import Listing from '@/portals/public/Listing';
import ProgrammePage from '@/portals/public/ProgrammePage';
import BookingFlow from '@/portals/public/booking/BookingFlow';
import { ExpiredPage, Gateway, PaymentFailed, PaymentPending, PaymentSuccess } from '@/portals/public/booking/Payment';
import Tracking from '@/portals/public/Tracking';
import Certificate from '@/portals/public/Certificate';
import MyBookings from '@/portals/public/MyBookings';
import { AboutPage, AgentCheck, FaqPage, KoperasiLanding, OrganiserPage, OrganisersList, PolicyPage } from '@/portals/public/OtherPages';
import DemoGuide from '@/demo/DemoGuide';
import EmailPreview from '@/demo/EmailPreview';
import OrganiserPortal from '@/portals/organiser';
import OrganiserRegister from '@/portals/organiser/Register';
import AngkasaPortal from '@/portals/angkasa';
import KoperasiPortal from '@/portals/koperasi';
import AgentApp from '@/portals/agent';
import ImplementerApp from '@/portals/implementer';
import AdminPortal from '@/portals/admin';
import { EmptyState, LinkButton } from '@/components/ui';

function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <EmptyState title="Halaman tidak dijumpai" sub="Pautan mungkin salah atau telah dipindahkan." action={<LinkButton to="/">Ke laman utama</LinkButton>} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="program" element={<Listing />} />
          <Route path="p/:slug" element={<ProgrammePage />} />
          <Route path="o/:slug" element={<OrganiserPage />} />
          <Route path="k/:slug" element={<KoperasiLanding />} />
          <Route path="senarai-penganjur" element={<OrganisersList />} />
          <Route path="semak-ejen" element={<AgentCheck />} />
          <Route path="soalan-lazim" element={<FaqPage />} />
          <Route path="polisi" element={<PolicyPage />} />
          <Route path="polisi/:doc" element={<PolicyPage />} />
          <Route path="tentang" element={<AboutPage />} />
          <Route path="saya" element={<MyBookings />} />
          <Route path="t/:refToken" element={<Tracking />} />
          <Route path="bayar/:ref/berjaya" element={<PaymentSuccess />} />
          <Route path="bayar/:ref/gagal" element={<PaymentFailed />} />
          <Route path="bayar/:ref/tertunda" element={<PaymentPending />} />
          <Route path="demo" element={<DemoGuide />} />
          <Route path="penganjur/daftar" element={<OrganiserRegister />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route element={<PublicLayout bare />}>
          <Route path="tempah/:slug" element={<BookingFlow />} />
        </Route>
        <Route path="bayar/:ref" element={<Gateway />} />
        <Route path="bayar-tamat/:ref" element={<ExpiredPage />} />
        <Route path="sijil/:ref/:n" element={<Certificate />} />
        <Route path="demo/emel/:type" element={<EmailPreview />} />
        <Route path="penganjur/*" element={<OrganiserPortal />} />
        <Route path="angkasa/*" element={<AngkasaPortal />} />
        <Route path="koperasi/*" element={<KoperasiPortal />} />
        <Route path="ejen/*" element={<AgentApp />} />
        <Route path="pelaksana/*" element={<ImplementerApp />} />
        <Route path="admin/*" element={<AdminPortal />} />
      </Routes>
      <PersonaSwitcher />
      <UploadTicker />
      <Toaster />
    </BrowserRouter>
  );
}

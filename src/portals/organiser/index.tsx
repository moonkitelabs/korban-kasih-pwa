import { Route, Routes } from 'react-router-dom';
import { Beef, ClipboardList, Gauge, HandCoins, Layers, Link2, ListOrdered, Settings, Truck, UserCog, Users } from 'lucide-react';
import { useStore } from '@/store/store';
import { PersonaGate, PortalLayout, type NavItem } from '@/app/layouts';
import { ORG_TYPE_LABEL } from '@/lib/labels';
import { useOrg } from './useOrg';
import { Dashboard } from './Dashboard';
import { ProgrammeDetail, ProgrammeList, ProgrammeNew } from './Programmes';
import { Animals, Lafaz } from './Animals';
import { Bookings, Finance, Reports } from './Bookings';
import { Agents, Implementers, LinksPage, SettingsPage } from './Manage';


export default function OrganiserPortal() {
  return (
    <PersonaGate want={['organiser']} organiser>
      <Inner />
    </PersonaGate>
  );
}

function Inner() {
  const org = useOrg();
  const pendingAgents = useStore((s) => s.agents.filter((a) => a.organiserLinks.some((l) => l.organiserId === org?.id && l.status === 'pending')).length);
  if (!org) return null;
  const nav: NavItem[] = [
    { to: '/penganjur', label: 'Papan pemuka', icon: <Gauge />, end: true },
    { to: '/penganjur/program', label: 'Program', icon: <Layers /> },
    { to: '/penganjur/haiwan', label: 'Haiwan', icon: <Beef /> },
    { to: '/penganjur/tempahan', label: 'Tempahan & bayaran', icon: <ClipboardList /> },
    { to: '/penganjur/lafaz', label: 'Senarai lafaz', icon: <ListOrdered /> },
    { to: '/penganjur/pautan', label: 'Pautan & promosi', icon: <Link2 /> },
    { to: '/penganjur/ejen', label: 'Ejen', icon: <Users />, badge: pendingAgents },
    { to: '/penganjur/pelaksana', label: 'Pelaksana', icon: <UserCog /> },
    { to: '/penganjur/kewangan', label: 'Kewangan', icon: <HandCoins /> },
    { to: '/penganjur/laporan', label: 'Laporan agihan', icon: <Truck /> },
    { to: '/penganjur/tetapan', label: 'Tetapan', icon: <Settings /> },
  ];
  return (
    <Routes>
      <Route element={<PortalLayout nav={nav} title={org.name} subtitle={ORG_TYPE_LABEL[org.type]} status={org.status} accent="Portal penganjur" />}>
        <Route index element={<Dashboard />} />
        <Route path="program" element={<ProgrammeList />} />
        <Route path="program/baru" element={<ProgrammeNew />} />
        <Route path="program/:id" element={<ProgrammeDetail />} />
        <Route path="haiwan" element={<Animals />} />
        <Route path="tempahan" element={<Bookings />} />
        <Route path="lafaz" element={<Lafaz />} />
        <Route path="pautan" element={<LinksPage />} />
        <Route path="ejen" element={<Agents />} />
        <Route path="pelaksana" element={<Implementers />} />
        <Route path="kewangan" element={<Finance />} />
        <Route path="laporan" element={<Reports />} />
        <Route path="tetapan" element={<SettingsPage />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  );
}


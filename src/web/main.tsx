import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource-variable/dm-sans/index.css';
import './styles/tokens.css';
import { AppShell, ToastHost } from './ui';
import { actions, useStore } from './demo/store';
import { Login } from './features/Login';
import { HomePage } from './features/Home';
import { SendMessage } from './features/SendMessage';
import { AppointmentFlow } from './features/Appointment';
import { ParentPage } from './features/Parent';
import { ContactsPage } from './features/Contacts';
import { AgendaPage } from './features/Agenda';
import { HistoryPage } from './features/History';
import { SettingsPage } from './features/Settings';

function Private() {
  const { user } = useStore();
  useEffect(() => { actions.tick(); const t = setInterval(actions.tick, 20000); return () => clearInterval(t); }, []);
  return user ? <Outlet /> : <Login />;
}
function Shell() { return <AppShell><Outlet /></AppShell>; }
function ScrollTop() { const { pathname } = useLocation(); useEffect(() => { window.scrollTo(0, 0); }, [pathname]); return null; }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollTop />
      <Routes>
        <Route path="/r" element={<ParentPage />} />
        <Route element={<Private />}>
          <Route element={<Shell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="/agenda" element={<AgendaPage />} />
            <Route path="/historique" element={<HistoryPage />} />
            <Route path="/reglages" element={<SettingsPage />} />
          </Route>
          <Route path="/message" element={<SendMessage />} />
          <Route path="/rendez-vous" element={<AppointmentFlow />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastHost />
    </BrowserRouter>
  </StrictMode>,
);

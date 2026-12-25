import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Analytics } from '@vercel/analytics/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import RoomEndedModal from './components/RoomEndedModal.tsx'
import RoomLayout from './components/RoomLayout.tsx'
import Snow from './components/Snow.tsx'
import './index.css'
import './lib/install.ts'
import './lib/theme.ts'
import DisplayPage from './pages/DisplayPage.tsx'
import HomePage from './pages/HomePage.tsx'
import JoinPage from './pages/JoinPage.tsx'
import PairPage from './pages/PairPage.tsx'
import { PrivacyPage, TermsPage } from './pages/LegalPages.tsx'
import ScanPage from './pages/ScanPage.tsx'
import SupportPage from './pages/SupportPage.tsx'
import ClosePage from './pages/host/ClosePage.tsx'
import GuestsPage from './pages/host/GuestsPage.tsx'
import BecomeScreenPage from './pages/host/BecomeScreenPage.tsx'
import InvitePage from './pages/host/InvitePage.tsx'
import MakeHostPage from './pages/host/MakeHostPage.tsx'
import RemoveGuestPage from './pages/host/RemoveGuestPage.tsx'
import SettingsPage from './pages/host/SettingsPage.tsx'
import TvInvitePage from './pages/host/TvInvitePage.tsx'
import LivePage from './pages/room/LivePage.tsx'
import QueuePage from './pages/room/QueuePage.tsx'
import SearchPage from './pages/room/SearchPage.tsx'

const queryClient = new QueryClient()

// The Support page is switched off for now: /support goes back to the home page. Set to true to bring it back
// (the home page card and the room-ended button are commented out separately).
const SHOW_SUPPORT = false

// Screens every phone shares. The host sings like any guest, so Live, Queue
// and Search are the same pages; host-only controls check the role inside.
const songRoutes = (
  <>
    <Route index element={<LivePage />} />
    <Route path="queue" element={<QueuePage />} />
    <Route path="search" element={<SearchPage />} />
  </>
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/join/:code" element={<JoinPage />} />
          <Route path="/pair/:token" element={<PairPage />} />
          <Route path="/host/:roomId" element={<RoomLayout role="host" />}>
            {songRoutes}
            <Route path="invite" element={<InvitePage />} />
            <Route path="invite/tv" element={<TvInvitePage />} />
            <Route path="invite/tv/this-device" element={<BecomeScreenPage />} />
            <Route path="guests" element={<GuestsPage />} />
            <Route path="guests/:participantId/remove" element={<RemoveGuestPage />} />
            <Route path="guests/:participantId/make-host" element={<MakeHostPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="close" element={<ClosePage />} />
          </Route>
          <Route path="/room/:roomId" element={<RoomLayout role="guest" />}>
            {songRoutes}
            <Route path="room" element={<Navigate to=".." replace />} />
          </Route>
          <Route path="/display" element={<DisplayPage />} />
          {SHOW_SUPPORT && <Route path="/support" element={<SupportPage />} />}
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Snow />
        <RoomEndedModal />
        <Analytics />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Analytics } from '@vercel/analytics/react'
import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RouteGuard } from './components/ChunkErrorBoundary.tsx'
import RoomEndedModal from './components/RoomEndedModal.tsx'
import ScrollToTop from './components/ScrollToTop.tsx'
import Snow from './components/Snow.tsx'
import UpdateBanner from './components/UpdateBanner.tsx'
import { Loading } from './components/ui.tsx'
import './index.css'
import './lib/install.ts'
import './lib/lite.ts'
import './lib/theme.ts'
import HomePage from './pages/HomePage.tsx'
import {
  BecomeScreenPage,
  ClosePage,
  DisplayPage,
  FestivePreviewPage,
  GuestsPage,
  InvitePage,
  JoinPage,
  LivePage,
  MakeHostPage,
  PairPage,
  PrivacyPage,
  QueuePage,
  RemoveGuestPage,
  RoomLayout,
  ScanPage,
  SearchPage,
  SettingsPage,
  SupportPage,
  TermsPage,
  TvInvitePage,
  WhatsNewPage,
} from './lazyPages.ts'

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
        <ScrollToTop />
        <UpdateBanner />
        <Suspense fallback={<Loading>Loading…</Loading>}>
        <RouteGuard>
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
          {/* The same page under the word people use: the address typed on a TV reads /screen. */}
          <Route path="/screen" element={<DisplayPage />} />
          {/* Development only: the idle screen with the Christmas clock set just before New Year. */}
          {import.meta.env.DEV && <Route path="/festive-preview" element={<FestivePreviewPage />} />}
          {SHOW_SUPPORT && <Route path="/support" element={<SupportPage />} />}
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/whats-new" element={<WhatsNewPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </RouteGuard>
        </Suspense>
        <Snow />
        <RoomEndedModal />
        <Analytics />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)

import { lazy } from 'react'

// Everything but the home page loads when its screen is first opened. A low-end TV that only shows /display then
// never has to download or run the host pages, the scanner or the rest, which is most of the app.
export const RoomLayout = lazy(() => import('./components/RoomLayout.tsx'))
export const DisplayPage = lazy(() => import('./pages/DisplayPage.tsx'))
export const FestivePreviewPage = lazy(() => import('./pages/FestivePreviewPage.tsx'))
export const JoinPage = lazy(() => import('./pages/JoinPage.tsx'))
export const PairPage = lazy(() => import('./pages/PairPage.tsx'))
export const PrivacyPage = lazy(() => import('./pages/LegalPages.tsx').then((m) => ({ default: m.PrivacyPage })))
export const TermsPage = lazy(() => import('./pages/LegalPages.tsx').then((m) => ({ default: m.TermsPage })))
export const ScanPage = lazy(() => import('./pages/ScanPage.tsx'))
export const SupportPage = lazy(() => import('./pages/SupportPage.tsx'))
export const ClosePage = lazy(() => import('./pages/host/ClosePage.tsx'))
export const GuestsPage = lazy(() => import('./pages/host/GuestsPage.tsx'))
export const BecomeScreenPage = lazy(() => import('./pages/host/BecomeScreenPage.tsx'))
export const InvitePage = lazy(() => import('./pages/host/InvitePage.tsx'))
export const MakeHostPage = lazy(() => import('./pages/host/MakeHostPage.tsx'))
export const RemoveGuestPage = lazy(() => import('./pages/host/RemoveGuestPage.tsx'))
export const SettingsPage = lazy(() => import('./pages/host/SettingsPage.tsx'))
export const TvInvitePage = lazy(() => import('./pages/host/TvInvitePage.tsx'))
export const LivePage = lazy(() => import('./pages/room/LivePage.tsx'))
export const QueuePage = lazy(() => import('./pages/room/QueuePage.tsx'))
export const SearchPage = lazy(() => import('./pages/room/SearchPage.tsx'))

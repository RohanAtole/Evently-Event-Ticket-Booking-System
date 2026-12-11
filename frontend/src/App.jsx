import { useEffect, useState } from 'react';
import AuthModal from './components/AuthModal';
import Navbar from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import AdminDashboardPage from './pages/AdminDashboardPage';
import EventDetailsPage from './pages/EventDetailsPage';
import ExploreEventsPage from './pages/ExploreEventsPage';
import LandingPage from './pages/LandingPage';
import MyBookingsPage from './pages/MyBookingsPage';
import ProfilePage from './pages/ProfilePage';

function AppShell() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState('explore');
  const [detailEvent, setDetailEvent] = useState(null);
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Reset non-admin users away from admin page on logout/switch
  useEffect(() => {
    if (!user) {
      setPage('explore');
      setDetailEvent(null);
    } else if (page === 'admin' && !user.is_admin) {
      setPage('explore');
    }
  }, [user, page]);

  const openAuth = (mode = 'login') => setAuthModal({ open: true, mode });

  const handleDetailBooked = (eventId, ticketsBooked, booking) => {
    setDetailEvent((prev) =>
      prev && prev.id === eventId
        ? { ...prev, seats_available: Math.max(0, prev.seats_available - ticketsBooked) }
        : prev
    );
    setToast(`Booked ${ticketsBooked} ticket(s) — Ref ${booking.booking_reference}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-warm-ivory text-primary-text">
      <Navbar activePage={page} onNavigate={setPage} onOpenAuth={openAuth} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm rounded-full shadow-lg font-label text-label-md flex items-center gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-vibrant-lime text-title-md" aria-hidden="true">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}

      <div className="flex-1 flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-gutter-xl">
            <span className="font-label text-label-lg text-secondary-text">Loading Evently...</span>
          </div>
        ) : !user ? (
          <LandingPage onOpenAuth={openAuth} />
        ) : page === 'bookings' ? (
          <MyBookingsPage
            onExploreEvents={() => setPage('explore')}
            onToast={(msg) => setToast(msg)}
          />
        ) : page === 'profile' ? (
          <ProfilePage onToast={(msg) => setToast(msg)} />
        ) : page === 'details' && detailEvent ? (
          <EventDetailsPage
            event={detailEvent}
            onBack={() => setPage('explore')}
            onBooked={handleDetailBooked}
            onNavigateBookings={() => setPage('bookings')}
            onToast={(msg) => setToast(msg)}
          />
        ) : page === 'admin' && user.is_admin ? (
          <AdminDashboardPage onToast={(msg) => setToast(msg)} />
        ) : (
          <ExploreEventsPage
            onNavigateBookings={() => setPage('bookings')}
            onOpenDetails={(ev) => {
              setDetailEvent(ev);
              setPage('details');
            }}
            onToast={(msg) => setToast(msg)}
          />
        )}
      </div>

      <footer className="relative overflow-hidden border-t border-subtle-green-grey bg-pure-white py-gutter-lg px-gutter-md sm:px-gutter-lg mt-auto">
        <svg
          viewBox="0 0 60 72"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none select-none hidden sm:block absolute -bottom-3 right-6 w-[44px] h-[52px] z-0"
        >
          <path
            d="M54 4C26 6 8 26 4 54C3 62 9 68 18 68C44 68 58 46 58 16C58 9 56 5 54 4Z"
            fill="#C9F5D8"
          />
        </svg>
        <div className="relative z-10 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-gutter-sm text-body-sm text-secondary-text">
          <span className="inline-flex items-center">
            <span className="font-headline text-title-md text-primary-text">evently.</span>
            <svg
              viewBox="0 0 20 24"
              fill="none"
              aria-hidden="true"
              className="w-3 h-3.5 ml-0.5 -mt-2 shrink-0 pointer-events-none"
            >
              <path
                d="M18 2C9 3 3 10 2 18C2 20 4 22 7 22C14 22 19 15 19 6C19 4 19 3 18 2Z"
                fill="#45A77A"
              />
            </svg>
          </span>
          <span>© 2026 evently. All rights reserved.</span>
        </div>
      </footer>

      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

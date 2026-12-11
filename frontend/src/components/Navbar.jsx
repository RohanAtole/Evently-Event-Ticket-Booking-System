import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ activePage, onNavigate, onOpenAuth }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = user
    ? [
        { id: 'explore', label: 'Explore Events', icon: 'explore' },
        { id: 'bookings', label: 'My Bookings', icon: 'confirmation_number' },
        { id: 'profile', label: 'Profile', icon: 'person' },
        ...(user.is_admin ? [{ id: 'admin', label: 'Admin Portal', icon: 'admin_panel_settings' }] : []),
      ]
    : [{ id: 'explore', label: 'Discover', icon: 'explore' }];

  const handleNav = (pageId) => {
    setMobileOpen(false);
    onNavigate(pageId);
  };

  return (
    <header className="sticky top-0 z-40 bg-pure-white/95 backdrop-blur border-b border-subtle-green-grey">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-xl">
          <button
            type="button"
            onClick={() => handleNav('explore')}
            className="inline-flex items-center gap-gutter-sm rounded-full pr-gutter-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-forest-green"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-deep-forest-green text-on-deep-forest-green">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 7C4 5.89543 4.89543 5 6 5H18C19.1046 5 20 5.89543 20 7V9.5C18.6193 9.5 17.5 10.6193 17.5 12C17.5 13.3807 18.6193 14.5 20 14.5V17C20 18.1046 19.1046 19 18 19H6C4.89543 19 4 18.1046 4 17V14.5C5.38071 14.5 6.5 13.3807 6.5 12C6.5 10.6193 5.38071 9.5 4 9.5V7Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="12" r="2" fill="#B9F75B" />
              </svg>
            </span>
            <span className="inline-flex items-center">
              <span className="font-headline text-title-lg font-semibold tracking-tight text-primary-text">
                evently.
              </span>
              <svg
                viewBox="0 0 20 24"
                fill="none"
                aria-hidden="true"
                className="w-3.5 h-4 ml-0.5 -mt-2.5 shrink-0 pointer-events-none"
              >
                <path
                  d="M18 2C9 3 3 10 2 18C2 20 4 22 7 22C14 22 19 15 19 6C19 4 19 3 18 2Z"
                  fill="#45A77A"
                />
              </svg>
            </span>
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-lg">
            {navItems.map((item) => {
              const isActive = activePage === item.id || (activePage === 'details' && item.id === 'explore');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`font-label text-label-lg py-gutter-md border-b-2 transition-colors ${
                    isActive
                      ? 'text-deep-forest-green border-deep-forest-green'
                      : 'text-secondary-text border-transparent hover:text-deep-forest-green'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-gutter-sm">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => handleNav('profile')}
                className="hidden sm:inline-flex items-center gap-gutter-sm rounded-full border border-subtle-green-grey bg-soft-mint px-gutter-md py-gutter-xs hover:bg-vibrant-lime/30 transition-colors"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-deep-forest-green text-on-deep-forest-green font-label text-label-sm">
                  {(user.full_name || user.username).charAt(0).toUpperCase()}
                </span>
                <span className="font-label text-label-md text-primary-text">
                  {user.full_name || user.username}
                </span>
                {user.is_admin && (
                  <span className="px-gutter-sm py-0.5 rounded-full bg-vibrant-lime text-on-vibrant-lime font-label text-label-sm">
                    Admin
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={logout}
                className="hidden sm:inline-flex items-center gap-gutter-xs rounded-full border border-subtle-green-grey bg-pure-white px-gutter-md py-gutter-sm font-label text-label-md text-primary-text hover:bg-warm-ivory transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  logout
                </span>
                <span>Log Out</span>
              </button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center justify-center rounded-full border border-subtle-green-grey bg-pure-white px-gutter-lg py-gutter-sm font-label text-label-md text-primary-text hover:bg-soft-mint transition-colors"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex items-center justify-center rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-dark-green transition-colors"
              >
                Create Account
              </button>
            </div>
          )}

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-subtle-green-grey text-primary-text hover:bg-soft-mint"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-pure-white border-t border-subtle-green-grey px-gutter-md py-gutter-md flex flex-col gap-gutter-sm">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`text-left font-label text-label-lg py-gutter-xs ${
                activePage === item.id ? 'text-deep-forest-green' : 'text-secondary-text'
              }`}
            >
              {item.label}
            </button>
          ))}
          {user ? (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                logout();
              }}
              className="text-left font-label text-label-lg text-light-error py-gutter-xs"
            >
              Log Out ({user.username})
            </button>
          ) : (
            <div className="flex gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('login');
                }}
                className="flex-1 rounded-full border border-subtle-green-grey py-gutter-sm font-label text-label-md"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('register');
                }}
                className="flex-1 rounded-full bg-deep-forest-green text-on-deep-forest-green py-gutter-sm font-label text-label-md"
              >
                Register
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

import { LogOut, Search, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  searchQuery?: string;
  onSearchQueryChange?: (value: string) => void;
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'TF';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar({ searchQuery = '', onSearchQueryChange }: NavbarProps) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-4 z-40 px-4 sm:px-6 lg:px-8">
      <nav
        aria-label="Primary navigation"
        className="glass-navbar mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-[22px] px-4 py-2.5 sm:px-6"
      >
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-sm">
            <Sparkles className="h-4 w-4 fill-current" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-extrabold tracking-tight text-zinc-900">
              TICKETFLOW
            </span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              LIVE EVENT TICKETING
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-5 text-[13px] font-medium text-zinc-700 lg:flex">
          {user ? (
            <Link to="/events" className="transition hover:text-zinc-950">
              Explore Events
            </Link>
          ) : (
            <a href="#trending-events" className="transition hover:text-zinc-950">
              Explore Events
            </a>
          )}
          <a href="#how-it-works" className="transition hover:text-zinc-950">
            How It Works
          </a>
          <a href="#trending-events" className="transition hover:text-zinc-950">
            Venues
          </a>
          <a href="#host-event" className="transition hover:text-zinc-950">
            Host an Event
          </a>
          <a href="#about-us" className="transition hover:text-zinc-950">
            About Us
          </a>
          {user && (
            <Link
              to="/bookings"
              className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-zinc-800 transition hover:bg-white"
            >
              My Bookings
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="rounded-full border border-[#FFCB77]/70 bg-[#FFCB77]/35 px-3 py-1 text-xs font-semibold text-zinc-900 transition hover:bg-[#FFCB77]/55"
            >
              Admin Dashboard
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange?.(event.target.value)}
              placeholder="Search artists, cities..."
              aria-label="Search artists and cities"
              className="w-44 rounded-full border border-white/80 bg-white/60 py-1.5 pl-8 pr-3 text-xs text-zinc-800 placeholder:text-zinc-400 backdrop-blur-md focus:border-[#FE6D73] focus:outline-none lg:w-48"
            />
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="glass-pill flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#227C9D] to-[#17C3B2] text-[11px] font-bold text-white">
                  {getUserInitials(user.name)}
                </span>
                <div className="hidden text-left leading-tight sm:block">
                  <div className="text-xs font-semibold text-zinc-900">{user.name}</div>
                  <div className="text-[10px] font-medium text-[#227C9D]">
                    {user.role === 'admin' ? 'Admin' : 'Member'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                aria-label="Log Out"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/75 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-white hover:text-[#FE6D73]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Log Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-800 transition hover:bg-white/60"
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-[#FE6D73] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(254,109,115,0.32)] transition hover:brightness-95"
              >
                Create Account
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}

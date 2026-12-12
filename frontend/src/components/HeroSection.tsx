import {
  ArrowDown,
  ArrowUpRight,
  Calendar,
  MapPin,
  Search,
  Sparkles,
  Star,
  Tag,
  Ticket
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface HeroSectionProps {
  isScrolled: boolean;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onSearchSubmit: () => void;
  onExploreScroll: () => void;
}

export function HeroSection({
  isScrolled,
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  onExploreScroll
}: HeroSectionProps) {
  const { user } = useAuth();

  return (
    <section
      data-testid="hero-section"
      data-scrolled={isScrolled ? 'true' : 'false'}
      className={`relative mx-auto flex max-w-6xl flex-col px-4 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-6 lg:px-8 ${
        isScrolled
          ? 'min-h-[34rem] justify-center py-12 lg:py-16'
          : 'min-h-[calc(100vh-6.25rem)] justify-between pb-8 pt-16 sm:pt-20'
      }`}
    >
      <div
        className={`grid w-full items-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled ? 'grid-cols-1 gap-10 lg:grid-cols-12' : 'my-auto grid-cols-1 gap-0'
        }`}
      >
        <div
          className={`flex flex-col transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isScrolled
              ? 'items-start text-left lg:col-span-6'
              : 'mx-auto max-w-3xl items-center text-center'
          }`}
        >
          <h1
            className={`font-extrabold tracking-tight text-zinc-950 transition-all duration-700 ${
              isScrolled ? 'text-4xl sm:text-5xl' : 'text-4xl sm:text-5xl md:text-6xl'
            }`}
          >
            <span className="inline-flex items-center gap-3">
              <Sparkles className="h-8 w-8 shrink-0 fill-zinc-900 text-zinc-900 sm:h-10 sm:w-10" />
              <span>Where moments turn</span>
            </span>
            <span className="mt-1 block">into memories.</span>
          </h1>

          <p
            className={`mt-4 max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base ${
              isScrolled ? 'text-left' : 'text-center'
            }`}
          >
            Discover and book tickets to the most anticipated concerts, festivals, conferences,
            theatre, and sporting events near you.
          </p>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSearchSubmit();
            }}
            className={`glass-panel mt-7 flex w-full flex-col gap-2 rounded-3xl p-2 sm:flex-row sm:items-center sm:rounded-full ${
              isScrolled ? 'max-w-xl' : 'max-w-2xl'
            }`}
          >
            <div className="flex flex-1 items-center gap-2 px-3 py-1.5">
              <Search className="h-4 w-4 shrink-0 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => onSearchQueryChange(event.target.value)}
                placeholder="Event, artist, venue..."
                aria-label="Search event, artist, or venue"
                className="w-full bg-transparent text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="hidden h-5 w-px bg-zinc-200/80 sm:block" />

            <div className="flex flex-wrap items-center gap-3 px-3 py-1 text-xs font-medium text-zinc-700 sm:flex-nowrap">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                <span>Anywhere</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                <span>All Dates</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-zinc-500" />
                <span>Category</span>
              </span>
            </div>

            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#FE6D73] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(254,109,115,0.34)] transition hover:brightness-95"
            >
              <span>Search Events</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <div
            className={`mt-4 flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-600 ${
              isScrolled ? 'justify-start' : 'justify-center'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 fill-zinc-700 text-zinc-700" />
            <span>Over 1.2M+ tickets booked</span>
            <span aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1">
              <span>4.9</span>
              <Star className="h-3 w-3 fill-zinc-800 text-zinc-800" />
              <span>Customer Rating</span>
            </span>
          </div>
        </div>

        <div
          data-testid="hero-showcase"
          aria-hidden={!isScrolled}
          className={`relative transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isScrolled
              ? 'pointer-events-auto translate-y-0 scale-100 opacity-100 lg:col-span-6'
              : 'pointer-events-none h-0 translate-y-8 scale-95 overflow-hidden opacity-0'
          }`}
        >
          <div className="relative mx-auto max-w-md lg:ml-auto lg:mr-6">
            <div className="absolute -inset-2 -rotate-3 rounded-[28px] border border-white/70 bg-gradient-to-br from-[#FFCB77]/45 via-[#FE6D73]/25 to-[#17C3B2]/20 blur-[1px]" />

            <div className="relative overflow-hidden rounded-[26px] border border-white/80 bg-zinc-950 shadow-[0_24px_60px_rgba(24,24,27,0.22)]">
              <div className="relative h-56 overflow-hidden bg-gradient-to-br from-[#227C9D] via-[#4a1d6e] to-[#FE6D73] p-5">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,203,119,0.55),transparent_48%),radial-gradient(circle_at_75%_30%,rgba(23,195,178,0.45),transparent_45%),linear-gradient(to_top,rgba(9,9,11,0.92),transparent_65%)]" />
                <div className="relative flex h-full flex-col justify-end">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFCB77]">
                    Featured Live Experience
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold tracking-tight text-white">
                    NEON WAVES MUSIC FESTIVAL 2026
                  </h2>
                  <p className="text-xs font-medium text-zinc-300">
                    Dec 20 • Metropolis Arena
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between bg-zinc-950/95 px-5 py-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Starting From
                  </p>
                  <p className="text-xl font-extrabold text-white">$65.00</p>
                </div>

                {user ? (
                  <a
                    href="#trending-events"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FE6D73] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(254,109,115,0.4)] transition hover:brightness-95"
                  >
                    <span>Book Tickets</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <Link
                    to="/login"
                    role="button"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FE6D73] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(254,109,115,0.4)] transition hover:brightness-95"
                  >
                    <span>Book Tickets</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>

            <div className="glass-pill mt-3 flex flex-col gap-2.5 rounded-2xl p-3 sm:mt-0 sm:bg-transparent sm:p-0 sm:border-0 sm:shadow-none sm:backdrop-blur-none">
              <div className="glass-pill flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 sm:absolute sm:-right-8 sm:-top-5 sm:w-60">
                <div>
                  <p className="text-[11px] font-bold text-zinc-900">
                    Trending: Indie Rock Gala
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <div className="flex -space-x-1.5">
                      <span className="h-5 w-5 rounded-full border border-white bg-[#227C9D]" />
                      <span className="h-5 w-5 rounded-full border border-white bg-[#17C3B2]" />
                      <span className="h-5 w-5 rounded-full border border-white bg-[#FFCB77]" />
                    </div>
                    <span className="text-[10px] font-bold text-zinc-600">+12</span>
                  </div>
                </div>
                <span className="rounded-full bg-[#FE6D73] px-2 py-0.5 text-[10px] font-semibold text-white">
                  Selling Fast
                </span>
              </div>

              <div className="glass-pill flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:absolute sm:-right-10 sm:top-24 sm:w-56">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FE6D73]/15 text-[#FE6D73]">
                  <Ticket className="h-3.5 w-3.5" />
                </span>
                <p className="text-[11px] font-semibold leading-snug text-zinc-800">
                  2 Tickets reserved for Metropolis Symphony
                </p>
              </div>

              <div className="glass-pill flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:absolute sm:-right-6 sm:bottom-12 sm:w-52">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FFCB77]/45 text-zinc-900">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <p className="text-[11px] font-semibold leading-snug text-zinc-800">
                  42 New Events Added Today
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {!isScrolled && (
        <div className="flex justify-center pt-6">
          <button
            type="button"
            onClick={onExploreScroll}
            className="group inline-flex flex-col items-center gap-1.5 text-xs font-medium text-zinc-600 transition hover:text-zinc-950"
          >
            <span>Scroll to explore events</span>
            <ArrowDown className="h-4 w-4 text-[#FE6D73] transition-transform group-hover:translate-y-1" />
          </button>
        </div>
      )}
    </section>
  );
}

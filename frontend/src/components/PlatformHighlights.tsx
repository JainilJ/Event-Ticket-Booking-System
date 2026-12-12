import { ArrowUpRight, CalendarCheck, CreditCard, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const VALUE_PROPS = [
  {
    title: 'Instant Secure Booking',
    description: 'Secure encrypted digital tickets delivered straight to your wallet.',
    icon: CreditCard,
    accent: 'bg-[#227C9D]/15 text-[#227C9D]'
  },
  {
    title: 'Flexible Cancellations',
    description: 'Easy cancellations and instant seat restoration up until showtime.',
    icon: CalendarCheck,
    accent: 'bg-[#17C3B2]/15 text-[#227C9D]'
  },
  {
    title: 'Verified Organizers',
    description: '100% authentic tickets direct from official event hosts.',
    icon: ShieldCheck,
    accent: 'bg-[#FFCB77]/35 text-zinc-900'
  }
];

const PLATFORM_METRICS = [
  '34k+ Confirmed Bookings',
  '120+ Live Events',
  '400+ Venues Connected',
  'Atomic Seat Protection'
];

export function PlatformHighlights() {
  const { user } = useAuth();

  return (
    <>
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {VALUE_PROPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="glass-card flex items-start gap-3.5 rounded-[20px] p-5"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-zinc-950">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section id="host-event" className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-[24px] px-6 py-6 sm:flex-row sm:items-center sm:px-8">
          <div>
            <h2 className="text-base font-extrabold text-zinc-950 sm:text-lg">
              Planning an event? Sell tickets on TicketFlow.
            </h2>
            <p className="mt-1 text-xs text-zinc-600 sm:text-sm">
              Create an event, manage seat allocations, and track bookings with our admin control
              hub.
            </p>
          </div>
          <Link
            to={user ? '/login' : '/register'}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FE6D73] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_22px_rgba(254,109,115,0.32)] transition hover:brightness-95"
          >
            <span>Host an Event</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      <section id="about-us" className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="glass-card grid grid-cols-2 divide-y divide-white/70 rounded-2xl md:grid-cols-4 md:divide-x md:divide-y-0">
          {PLATFORM_METRICS.map((metric) => (
            <div
              key={metric}
              className="px-4 py-3.5 text-center text-xs font-bold tracking-tight text-zinc-800"
            >
              {metric}
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-10 border-t border-white/80 bg-white/40 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 fill-zinc-900 text-zinc-900" />
                <span className="text-sm font-extrabold tracking-tight text-zinc-900">
                  TICKETFLOW
                </span>
              </div>
              <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-zinc-600">
                Discover the world&apos;s finest live experiences with transparent pricing and
                instant seat confirmation.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">Explore</h3>
              <ul className="mt-3 space-y-1.5 text-xs text-zinc-600">
                <li>Music</li>
                <li>Conferences</li>
                <li>Sports</li>
                <li>Theatre</li>
                <li>Festivals</li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
                For Organizers
              </h3>
              <ul className="mt-3 space-y-1.5 text-xs text-zinc-600">
                <li>Host an Event</li>
                <li>Pricing</li>
                <li>Box Office</li>
                <li>Admin Hub</li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">Support</h3>
              <ul className="mt-3 space-y-1.5 text-xs text-zinc-600">
                <li>Help Center</li>
                <li>Ticket Refunds</li>
                <li>Contact</li>
                <li>Terms &amp; Privacy</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 border-t border-zinc-200/60 pt-5 text-[11px] text-zinc-500">
            © 2026 TicketFlow, Inc. All rights reserved. Built for live experiences.
          </div>
        </div>
      </footer>
    </>
  );
}

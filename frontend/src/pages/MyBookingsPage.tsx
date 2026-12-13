import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { BookingWithEventItem, cancelBooking, fetchMyBookings } from '../api/bookings.api';
import { AmbientBackground } from '../components/AmbientBackground';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { formatEventDateUtc, formatTicketPrice } from '../utils/eventFormatting';

export function MyBookingsPage() {
  const { user, token, isLoading: authLoading } = useAuth();

  const [bookingsList, setBookingsList] = useState<BookingWithEventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) {
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const results = await fetchMyBookings(token);
      setBookingsList(results);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load your bookings');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (user && token) {
      void loadBookings();
    }
  }, [user, token, loadBookings]);

  if (!authLoading && !user) {
    return <Navigate to="/login" replace />;
  }

  const handleConfirmCancel = async (bookingId: string) => {
    if (!token || cancellingId) {
      return;
    }

    setErrorMessage(null);
    setCancellingId(bookingId);
    try {
      const updated = await cancelBooking(token, bookingId);
      setBookingsList((current) =>
        current.map((item) => (item.id === bookingId ? { ...item, status: updated.status } : item))
      );
      setConfirmCancelId(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden pb-16">
      <AmbientBackground />
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#227C9D]">
              <Ticket className="h-4 w-4" />
              <span>Your Ticket Passbook</span>
            </div>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              View confirmed reservations, locked-in ticket prices, and manage upcoming cancellations.
            </p>
          </div>
          <Link
            to="/events"
            className="glass-pill inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-white"
          >
            Browse Upcoming Events
          </Link>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-[#FE6D73]/40 bg-[#FE6D73]/15 px-4 py-3 text-xs font-semibold text-rose-900 backdrop-blur-md"
          >
            {errorMessage}
          </div>
        )}

        <section className="mt-7">
          {isLoading ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm font-medium text-zinc-600">
              Loading your bookings...
            </div>
          ) : bookingsList.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center">
              <p className="text-sm font-medium text-zinc-700">
                You have not booked any event tickets yet.
              </p>
              <Link
                to="/events"
                className="mt-4 inline-flex items-center rounded-full bg-[#FE6D73] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(254,109,115,0.34)] transition hover:brightness-95"
              >
                Explore Events
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {bookingsList.map((item) => {
                const isUpcoming = new Date(item.event.dateTime).getTime() > Date.now();
                const canCancel =
                  item.status === 'confirmed' && !item.event.deletedAt && isUpcoming;

                return (
                  <article
                    key={item.id}
                    className="glass-card flex flex-col justify-between gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={
                            item.status === 'confirmed'
                              ? 'rounded-full bg-[#17C3B2]/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-900'
                              : 'rounded-full bg-zinc-200/80 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-700'
                          }
                        >
                          {item.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                        </span>
                        <span className="rounded-full border border-white/80 bg-white/75 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-600">
                          {item.event.eventCode}
                        </span>
                        {item.event.deletedAt && (
                          <span className="rounded-full border border-[#FE6D73]/30 bg-[#FE6D73]/15 px-2.5 py-0.5 text-[10px] font-semibold text-rose-900">
                            Event removed by organizer
                          </span>
                        )}
                      </div>

                      <h2 className="text-lg font-extrabold tracking-tight text-zinc-950">
                        {item.event.name}
                      </h2>

                      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-zinc-600">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#FE6D73]" />
                          {item.event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#227C9D]" />
                          {formatEventDateUtc(item.event.dateTime)} UTC
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Ticket className="h-3.5 w-3.5 text-[#17C3B2]" />
                          {item.tickets} {item.tickets === 1 ? 'ticket' : 'tickets'}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                      <div className="text-left sm:text-right">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Total Paid
                        </p>
                        <p className="text-xl font-extrabold text-zinc-950">
                          {formatTicketPrice(item.totalPrice)}
                        </p>
                      </div>

                      {canCancel &&
                        (confirmCancelId === item.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={cancellingId === item.id}
                              onClick={() => void handleConfirmCancel(item.id)}
                              className="rounded-full bg-[#FE6D73] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:brightness-95 disabled:opacity-60"
                            >
                              {cancellingId === item.id ? 'Cancelling...' : 'Confirm Cancel'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="glass-pill rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-700"
                            >
                              Keep Booking
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(item.id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#FE6D73]/35 bg-[#FE6D73]/10 px-3.5 py-1.5 text-xs font-semibold text-rose-900 transition hover:bg-[#FE6D73]/20"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Cancel Booking</span>
                          </button>
                        ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

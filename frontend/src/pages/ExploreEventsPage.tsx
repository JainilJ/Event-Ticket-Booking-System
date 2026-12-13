import { ArrowUpRight, Calendar, CheckCircle2, MapPin, RotateCcw, Search, Sparkles, Users } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { BookingItem } from '../api/bookings.api';
import { EventItem, fetchUpcomingEvents, searchEvents } from '../api/events.api';
import { AmbientBackground } from '../components/AmbientBackground';
import { BookingModal } from '../components/BookingModal';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import {
  EVENT_CATEGORIES,
  formatEventDateUtc,
  formatTicketPrice
} from '../utils/eventFormatting';

export function ExploreEventsPage() {
  const { user, token, isLoading: authLoading } = useAuth();

  const [eventsList, setEventsList] = useState<EventItem[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [bookingSuccessMessage, setBookingSuccessMessage] = useState<string | null>(null);

  const [nameFilter, setNameFilter] = useState('');
  const [venueFilter, setVenueFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [minPriceFilter, setMinPriceFilter] = useState('');
  const [maxPriceFilter, setMaxPriceFilter] = useState('');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');

  const loadAllUpcoming = useCallback(async () => {
    if (!token) {
      return;
    }

    setIsLoadingEvents(true);
    setErrorMessage(null);
    try {
      const results = await fetchUpcomingEvents(token);
      setEventsList(results);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load upcoming events');
    } finally {
      setIsLoadingEvents(false);
    }
  }, [token]);

  useEffect(() => {
    if (user && token) {
      void loadAllUpcoming();
    }
  }, [user, token, loadAllUpcoming]);

  if (!authLoading && !user) {
    return <Navigate to="/login" replace />;
  }

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      return;
    }

    if (
      minPriceFilter.trim() !== '' &&
      maxPriceFilter.trim() !== '' &&
      Number(minPriceFilter) > Number(maxPriceFilter)
    ) {
      setErrorMessage('Minimum price cannot exceed maximum price');
      return;
    }

    if (
      startDateFilter !== '' &&
      endDateFilter !== '' &&
      new Date(startDateFilter).getTime() > new Date(endDateFilter).getTime()
    ) {
      setErrorMessage('Start date cannot be after end date');
      return;
    }

    setIsLoadingEvents(true);
    setErrorMessage(null);
    try {
      const results = await searchEvents(token, {
        name: nameFilter,
        venue: venueFilter,
        category: categoryFilter,
        minPrice: minPriceFilter,
        maxPrice: maxPriceFilter,
        startDate: startDateFilter ? new Date(startDateFilter).toISOString() : undefined,
        endDate: endDateFilter ? new Date(endDateFilter).toISOString() : undefined
      });
      setEventsList(results);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to search events');
    } finally {
      setIsLoadingEvents(false);
    }
  };

  const handleReset = () => {
    setNameFilter('');
    setVenueFilter('');
    setCategoryFilter('');
    setMinPriceFilter('');
    setMaxPriceFilter('');
    setStartDateFilter('');
    setEndDateFilter('');
    void loadAllUpcoming();
  };

  const handleBookingSuccess = (booking: BookingItem) => {
    setEventsList((current) =>
      current.map((item) =>
        item.id === booking.eventId
          ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - booking.tickets) }
          : item
      )
    );
    const bookedEventName = selectedEvent?.name ?? 'event';
    setSelectedEvent(null);
    setBookingSuccessMessage(
      `Confirmed ${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'} for ${bookedEventName}.`
    );
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden pb-16">
      <AmbientBackground />
      <Navbar searchQuery={nameFilter} onSearchQueryChange={setNameFilter} />

      <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#227C9D]">
            <Sparkles className="h-4 w-4" />
            <span>Upcoming Live Catalogue</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
            Live experiences, booked in moments.
          </h1>
          <p className="max-w-2xl text-sm text-zinc-600">
            Browse and filter upcoming concerts, tech conferences, sports, and theatre shows across
            verified venues.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="glass-panel mt-7 grid grid-cols-1 gap-3 rounded-[26px] p-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label htmlFor="filter-name" className="block text-[11px] font-semibold text-zinc-700">
              Event Name
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                id="filter-name"
                type="text"
                value={nameFilter}
                onChange={(event) => setNameFilter(event.target.value)}
                placeholder="Search event..."
                className="glass-input w-full rounded-xl py-2 pl-8 pr-3 text-xs text-zinc-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-venue" className="block text-[11px] font-semibold text-zinc-700">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={venueFilter}
              onChange={(event) => setVenueFilter(event.target.value)}
              placeholder="City or arena..."
              className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-xs text-zinc-900"
            />
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="block text-[11px] font-semibold text-zinc-700"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-xs text-zinc-900"
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="block text-[11px] font-semibold text-zinc-700"
              >
                Min Price
              </label>
              <input
                id="filter-min-price"
                type="number"
                min="0"
                step="0.01"
                value={minPriceFilter}
                onChange={(event) => setMinPriceFilter(event.target.value)}
                placeholder="0"
                className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-xs text-zinc-900"
              />
            </div>
            <div>
              <label
                htmlFor="filter-max-price"
                className="block text-[11px] font-semibold text-zinc-700"
              >
                Max Price
              </label>
              <input
                id="filter-max-price"
                type="number"
                min="0"
                step="0.01"
                value={maxPriceFilter}
                onChange={(event) => setMaxPriceFilter(event.target.value)}
                placeholder="500"
                className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-xs text-zinc-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-start-date"
              className="block text-[11px] font-semibold text-zinc-700"
            >
              Start Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={startDateFilter}
              onChange={(event) => setStartDateFilter(event.target.value)}
              className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-xs text-zinc-900"
            />
          </div>

          <div>
            <label
              htmlFor="filter-end-date"
              className="block text-[11px] font-semibold text-zinc-700"
            >
              End Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={endDateFilter}
              onChange={(event) => setEndDateFilter(event.target.value)}
              className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-xs text-zinc-900"
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#FE6D73] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(254,109,115,0.34)] transition hover:brightness-95"
            >
              <span>Find Events</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </form>

        {bookingSuccessMessage && (
          <div
            role="status"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#17C3B2]/40 bg-[#17C3B2]/15 px-4 py-3 text-xs font-semibold text-teal-950 backdrop-blur-md"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#17C3B2]" />
              <span>{bookingSuccessMessage}</span>
            </span>
            <Link
              to="/bookings"
              className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-[#227C9D] transition hover:bg-white"
            >
              View My Bookings
            </Link>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-[#FE6D73]/40 bg-[#FE6D73]/15 px-4 py-3 text-xs font-semibold text-rose-900 backdrop-blur-md"
          >
            {errorMessage}
          </div>
        )}

        <section className="mt-8">
          {isLoadingEvents ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm font-medium text-zinc-600">
              Loading upcoming events...
            </div>
          ) : eventsList.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm font-medium text-zinc-600">
              No upcoming events matched your filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {eventsList.map((item) => {
                const isSoldOut = item.seatsAvailable <= 0;
                const handleBookingSuccess = (booking: BookingItem) => {
    setEventsList((current) =>
      current.map((item) =>
        item.id === booking.eventId
          ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - booking.tickets) }
          : item
      )
    );
    const bookedEventName = selectedEvent?.name ?? 'event';
    setSelectedEvent(null);
    setBookingSuccessMessage(
      `Confirmed ${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'} for ${bookedEventName}.`
    );
  };

  return (
                  <article
                    key={item.id}
                    className="glass-card flex flex-col justify-between rounded-[24px] p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(24,24,27,0.09)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#17C3B2]/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-900">
                          {item.category}
                        </span>
                        <span className="rounded-full border border-white/80 bg-white/75 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-600">
                          {item.eventCode}
                        </span>
                      </div>

                      <h2 className="mt-3 text-lg font-extrabold tracking-tight text-zinc-950">
                        {item.name}
                      </h2>

                      <div className="mt-2.5 space-y-1.5 text-xs font-medium text-zinc-600">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#FE6D73]" />
                          <span>{item.venue}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#227C9D]" />
                          <span>{formatEventDateUtc(item.dateTime)} UTC</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-[#17C3B2]" />
                          <span>
                            {isSoldOut ? '0 seats left' : `${item.seatsAvailable} seats available`}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/75 pt-4">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Ticket Price
                        </p>
                        <p className="text-lg font-extrabold text-zinc-950">
                          {formatTicketPrice(item.ticketPrice)}
                        </p>
                      </div>

                      {isSoldOut ? (
                        <button
                          type="button"
                          disabled
                          className="cursor-not-allowed rounded-full bg-zinc-200/80 px-4 py-2 text-xs font-semibold text-zinc-500"
                        >
                          Sold Out
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEvent(item);
                            setBookingSuccessMessage(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FE6D73] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(254,109,115,0.3)] transition hover:brightness-95"
                        >
                          <span>Book Ticket</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {selectedEvent && token && (
        <BookingModal
          event={selectedEvent}
          token={token}
          onClose={() => setSelectedEvent(null)}
          onSuccess={handleBookingSuccess}
        />
      )}
    </div>
  );
}

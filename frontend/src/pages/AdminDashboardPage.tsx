import { Calendar, Edit3, MapPin, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  EventItem,
  fetchUpcomingEvents,
  updateEvent
} from '../api/events.api';
import { AmbientBackground } from '../components/AmbientBackground';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import {
  EVENT_CATEGORIES,
  formatEventDateUtc,
  formatTicketPrice,
  toDateTimeLocalUtc
} from '../utils/eventFormatting';

export function AdminDashboardPage() {
  const { user, token, isLoading: authLoading } = useAuth();

  const [eventsList, setEventsList] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [addSeatsEventId, setAddSeatsEventId] = useState<string | null>(null);
  const [seatsToAddInput, setSeatsToAddInput] = useState('10');

  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<string>(EVENT_CATEGORIES[0]);
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('');
  const [seatsAvailable, setSeatsAvailable] = useState('');

  const loadEvents = useCallback(async () => {
    if (!token) {
      return;
    }

    setIsLoading(true);
    try {
      const results = await fetchUpcomingEvents(token);
      setEventsList(results);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load events');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (user?.role === 'admin' && token) {
      void loadEvents();
    }
  }, [user, token, loadEvents]);

  if (!authLoading && !user) {
    return <Navigate to="/login" replace />;
  }

  if (!authLoading && user && user.role !== 'admin') {
    return <Navigate to="/events" replace />;
  }

  const resetForm = () => {
    setEditingEventId(null);
    setEventCode('');
    setName('');
    setVenue('');
    setCategory(EVENT_CATEGORIES[0]);
    setDateTime('');
    setTicketPrice('');
    setSeatsAvailable('');
  };

  const startEditing = (item: EventItem) => {
    setEditingEventId(item.id);
    setConfirmDeleteId(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setEventCode(item.eventCode);
    setName(item.name);
    setVenue(item.venue);
    setCategory(
      (EVENT_CATEGORIES as readonly string[]).includes(item.category)
        ? item.category
        : EVENT_CATEGORIES[0]
    );
    setDateTime(toDateTimeLocalUtc(item.dateTime));
    setTicketPrice(String(item.ticketPrice));
    setSeatsAvailable(String(item.seatsAvailable));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || isSubmitting) {
      return;
    }

    const parsedPrice = Number(ticketPrice);
    const parsedSeats = Number(seatsAvailable);
    if (!eventCode.trim() || !name.trim() || !venue.trim() || !dateTime) {
      setErrorMessage('Please fill in all required event fields');
      return;
    }

    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setErrorMessage('Ticket price cannot be negative');
      return;
    }

    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setErrorMessage('Seats available must be a non-negative whole number');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const payload = {
        eventCode: eventCode.trim().toUpperCase(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        dateTime: new Date(`${dateTime}:00.000Z`).toISOString(),
        ticketPrice: parsedPrice,
        seatsAvailable: parsedSeats
      };

      if (editingEventId) {
        const updated = await updateEvent(token, editingEventId, payload);
        setEventsList((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
        setSuccessMessage(`Updated ${updated.name}`);
      } else {
        const created = await createEvent(token, payload);
        setEventsList((current) => [created, ...current]);
        setSuccessMessage(`Created ${created.name}`);
      }

      resetForm();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save event');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (eventId: string) => {
    if (!token) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await deleteEvent(token, eventId);
      setEventsList((current) => current.filter((item) => item.id !== eventId));
      setConfirmDeleteId(null);
      if (editingEventId === eventId) {
        resetForm();
      }
      setSuccessMessage('Event deleted successfully');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to delete event');
    }
  };

  const handleAddSeats = async (eventId: string) => {
    if (!token) {
      return;
    }

    const parsedSeatsToAdd = Number(seatsToAddInput);
    if (!Number.isInteger(parsedSeatsToAdd) || parsedSeatsToAdd < 1) {
      setErrorMessage('Seats to add must be at least 1');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await addEventSeats(token, eventId, parsedSeatsToAdd);
      setEventsList((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setAddSeatsEventId(null);
      setSeatsToAddInput('10');
      setSuccessMessage(`Added ${parsedSeatsToAdd} seats to ${updated.name}`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to add seats');
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden pb-16">
      <AmbientBackground />
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FFCB77]/70 bg-[#FFCB77]/35 px-3 py-1 text-[11px] font-bold text-zinc-900">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin Mode: Active</span>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-zinc-950">
              Admin Control Hub
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              Create, update, and manage upcoming TicketFlow events with instant catalogue updates.
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="glass-panel rounded-[26px] p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-zinc-950">
                {editingEventId ? 'Edit Event' : 'Add New Event'}
              </h2>
              {editingEventId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-[#227C9D] hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="admin-event-code"
                  className="block text-xs font-semibold text-zinc-800"
                >
                  Event Code
                </label>
                <input
                  id="admin-event-code"
                  type="text"
                  value={eventCode}
                  onChange={(event) => setEventCode(event.target.value)}
                  placeholder="NEON-2026"
                  className="glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-zinc-900"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-event-name"
                  className="block text-xs font-semibold text-zinc-800"
                >
                  Event Name
                </label>
                <input
                  id="admin-event-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Neon Waves Music Festival"
                  className="glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-zinc-900"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-event-venue"
                    className="block text-xs font-semibold text-zinc-800"
                  >
                    Venue
                  </label>
                  <input
                    id="admin-event-venue"
                    type="text"
                    value={venue}
                    onChange={(event) => setVenue(event.target.value)}
                    placeholder="Metropolis Arena"
                    className="glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-zinc-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-event-category"
                    className="block text-xs font-semibold text-zinc-800"
                  >
                    Category
                  </label>
                  <select
                    id="admin-event-category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-zinc-900"
                  >
                    {EVENT_CATEGORIES.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-event-datetime"
                  className="block text-xs font-semibold text-zinc-800"
                >
                  Date and Time (UTC)
                </label>
                <input
                  id="admin-event-datetime"
                  type="datetime-local"
                  value={dateTime}
                  onChange={(event) => setDateTime(event.target.value)}
                  className="glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-event-price"
                    className="block text-xs font-semibold text-zinc-800"
                  >
                    Ticket Price ($)
                  </label>
                  <input
                    id="admin-event-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={ticketPrice}
                    onChange={(event) => setTicketPrice(event.target.value)}
                    placeholder="65.00"
                    className="glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-zinc-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-event-seats"
                    className="block text-xs font-semibold text-zinc-800"
                  >
                    Seats Available
                  </label>
                  <input
                    id="admin-event-seats"
                    type="number"
                    min="0"
                    step="1"
                    value={seatsAvailable}
                    onChange={(event) => setSeatsAvailable(event.target.value)}
                    placeholder="200"
                    className="glass-input mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-zinc-900"
                  />
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#FE6D73]/40 bg-[#FE6D73]/15 px-3.5 py-2.5 text-xs font-medium text-rose-900"
                >
                  {errorMessage}
                </div>
              )}

              {successMessage && (
                <div className="rounded-xl border border-[#17C3B2]/40 bg-[#17C3B2]/15 px-3.5 py-2.5 text-xs font-medium text-teal-900">
                  {successMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#FE6D73] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(254,109,115,0.34)] transition hover:brightness-95 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {isSubmitting
                    ? 'Saving...'
                    : editingEventId
                      ? 'Save Changes'
                      : 'Create Event'}
                </span>
              </button>
            </form>
          </section>

          <section className="glass-panel rounded-[26px] p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-zinc-950">Upcoming Events</h2>
              <span className="glass-pill rounded-full px-3 py-1 text-xs font-bold text-zinc-700">
                {eventsList.length} active
              </span>
            </div>

            {isLoading ? (
              <p className="mt-6 text-center text-sm text-zinc-600">Loading events...</p>
            ) : eventsList.length === 0 ? (
              <p className="mt-6 rounded-2xl border border-white/75 bg-white/45 p-8 text-center text-sm text-zinc-600">
                No upcoming events yet. Use the form to create your first event.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {eventsList.map((item) => (
                  <article
                    key={item.id}
                    className="glass-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#227C9D]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#227C9D]">
                          {item.eventCode}
                        </span>
                        <span className="rounded-full bg-[#17C3B2]/15 px-2.5 py-0.5 text-[10px] font-semibold text-teal-900">
                          {item.category}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-zinc-950">{item.name}</h3>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-zinc-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#FE6D73]" />
                          {item.venue}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-[#227C9D]" />
                          {formatEventDateUtc(item.dateTime)} UTC
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3 text-[#17C3B2]" />
                          {item.seatsAvailable} seats
                        </span>
                        <span className="font-bold text-zinc-900">
                          {formatTicketPrice(item.ticketPrice)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {addSeatsEventId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            step={1}
                            aria-label="Seats to add"
                            value={seatsToAddInput}
                            onChange={(e) => setSeatsToAddInput(e.target.value)}
                            className="glass-input w-20 rounded-xl px-2.5 py-1 text-xs font-semibold text-zinc-900"
                          />
                          <button
                            type="button"
                            onClick={() => void handleAddSeats(item.id)}
                            className="rounded-full bg-[#17C3B2] px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-95"
                          >
                            Confirm Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddSeatsEventId(null)}
                            className="glass-pill rounded-full px-2.5 py-1.5 text-xs font-semibold text-zinc-700"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : confirmDeleteId === item.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleConfirmDelete(item.id)}
                            className="rounded-full bg-[#FE6D73] px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-95"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="glass-pill rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-700"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setAddSeatsEventId(item.id);
                              setConfirmDeleteId(null);
                              setSeatsToAddInput('10');
                            }}
                            className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-white"
                          >
                            <span>+ Seats</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditing(item)}
                            className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-800 transition hover:bg-white"
                          >
                            <Edit3 className="h-3.5 w-3.5 text-[#227C9D]" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(item.id);
                              setAddSeatsEventId(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[#FE6D73]/35 bg-[#FE6D73]/10 px-3 py-1.5 text-xs font-semibold text-rose-900 transition hover:bg-[#FE6D73]/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

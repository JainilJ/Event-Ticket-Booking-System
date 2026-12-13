import { Calendar, MapPin, Ticket, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { bookEventTickets, BookingItem } from '../api/bookings.api';
import { EventItem } from '../api/events.api';
import { formatEventDateUtc, formatTicketPrice } from '../utils/eventFormatting';

interface BookingModalProps {
  event: EventItem;
  token: string;
  onClose: () => void;
  onSuccess: (booking: BookingItem) => void;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function BookingModal({ event, token, onClose, onSuccess }: BookingModalProps) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [idempotencyKey] = useState<string>(() => createIdempotencyKey());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const parsedTickets = Number(ticketsInput);
  const validTicketCount =
    Number.isInteger(parsedTickets) && parsedTickets >= 1 ? parsedTickets : 0;
  const totalAmount =
    (Math.round(event.ticketPrice * 100) * validTicketCount) / 100;

  const handleSubmit = async (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    if (isSubmitting) {
      return;
    }

    if (!Number.isInteger(parsedTickets) || parsedTickets < 1) {
      setErrorMessage('Please enter a whole number of tickets (at least 1)');
      return;
    }

    if (parsedTickets > event.seatsAvailable) {
      setErrorMessage(`Only ${event.seatsAvailable} seats are currently available`);
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const booking = await bookEventTickets(token, event.id, parsedTickets, idempotencyKey);
      onSuccess(booking);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to complete booking');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="glass-panel w-full max-w-md rounded-[28px] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="rounded-full bg-[#17C3B2]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-teal-900">
              {event.eventCode}
            </span>
            <h2 id="booking-modal-title" className="mt-2 text-xl font-extrabold text-zinc-950">
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-full p-1.5 text-zinc-500 transition hover:bg-white/70 hover:text-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 space-y-1 text-xs font-medium text-zinc-600">
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#FE6D73]" />
            <span>{event.venue}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#227C9D]" />
            <span>{formatEventDateUtc(event.dateTime)} UTC</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="booking-tickets-input"
              className="block text-xs font-semibold text-zinc-800"
            >
              Number of Tickets
            </label>
            <div className="mt-1 flex items-center gap-3">
              <input
                id="booking-tickets-input"
                type="number"
                min={1}
                max={event.seatsAvailable}
                step={1}
                value={ticketsInput}
                onChange={(changeEvent) => setTicketsInput(changeEvent.target.value)}
                className="glass-input w-28 rounded-xl px-3.5 py-2 text-sm font-bold text-zinc-900"
              />
              <span className="text-xs font-medium text-zinc-600">
                {event.seatsAvailable} seats available &middot; {formatTicketPrice(event.ticketPrice)}{' '}
                each
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/80 bg-white/60 px-4 py-3">
            <span className="text-xs font-semibold text-zinc-700">Total Price</span>
            <span className="text-lg font-extrabold text-zinc-950">
              {formatTicketPrice(totalAmount)}
            </span>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[#FE6D73]/40 bg-[#FE6D73]/15 px-3.5 py-2.5 text-xs font-semibold text-rose-900"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="glass-pill rounded-full px-4 py-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#FE6D73] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(254,109,115,0.34)] transition hover:brightness-95 disabled:opacity-60"
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>{isSubmitting ? 'Booking...' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

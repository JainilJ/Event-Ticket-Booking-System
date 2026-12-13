export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEventItem extends BookingItem {
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    deletedAt: string | null;
  };
}

export class BookingApiError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'BookingApiError';
    this.statusCode = statusCode;
  }
}

async function parseBookingResponse<TData>(response: Response): Promise<TData> {
  const payload = (await response.json().catch(() => ({}))) as { error?: string } & TData;
  if (!response.ok) {
    throw new BookingApiError(payload.error ?? 'Booking request failed', response.status);
  }
  return payload;
}

export async function bookEventTickets(
  token: string,
  eventId: string,
  tickets: number,
  idempotencyKey: string
): Promise<BookingItem> {
  const response = await fetch(`/api/events/${eventId}/book`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'Idempotency-Key': idempotencyKey
    },
    body: JSON.stringify({ tickets })
  });

  const result = await parseBookingResponse<{ booking: BookingItem }>(response);
  return result.booking;
}

export async function fetchMyBookings(token: string): Promise<BookingWithEventItem[]> {
  const response = await fetch('/api/bookings/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const result = await parseBookingResponse<{ bookings: BookingWithEventItem[] }>(response);
  return result.bookings;
}

export async function cancelBooking(token: string, bookingId: string): Promise<BookingItem> {
  const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const result = await parseBookingResponse<{ booking: BookingItem }>(response);
  return result.booking;
}

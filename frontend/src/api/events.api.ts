export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export class EventApiError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'EventApiError';
    this.statusCode = statusCode;
  }
}

async function parseEventResponse<TData>(response: Response): Promise<TData> {
  const payload = (await response.json().catch(() => ({}))) as { error?: string } & TData;
  if (!response.ok) {
    throw new EventApiError(payload.error ?? 'Event request failed', response.status);
  }
  return payload;
}

export async function fetchUpcomingEvents(token: string): Promise<EventItem[]> {
  const response = await fetch('/api/events', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const payload = await parseEventResponse<{ events: EventItem[] }>(response);
  return payload.events;
}

export async function searchEvents(
  token: string,
  params: EventSearchParams
): Promise<EventItem[]> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value && value.trim().length > 0) {
      query.set(key, value.trim());
    }
  });

  const queryString = query.toString();
  const url = queryString ? `/api/events/search?${queryString}` : '/api/events/search';
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const payload = await parseEventResponse<{ events: EventItem[] }>(response);
  return payload.events;
}

export async function createEvent(
  token: string,
  payload: CreateEventPayload
): Promise<EventItem> {
  const response = await fetch('/api/events', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });

  const result = await parseEventResponse<{ event: EventItem }>(response);
  return result.event;
}

export async function updateEvent(
  token: string,
  eventId: string,
  payload: UpdateEventPayload
): Promise<EventItem> {
  const response = await fetch(`/api/events/${eventId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });

  const result = await parseEventResponse<{ event: EventItem }>(response);
  return result.event;
}

export async function deleteEvent(token: string, eventId: string): Promise<void> {
  const response = await fetch(`/api/events/${eventId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  await parseEventResponse<{ message: string; eventId: string }>(response);
}

export async function addEventSeats(
  token: string,
  eventId: string,
  seats: number
): Promise<EventItem> {
  const response = await fetch(`/api/events/${eventId}/add-seats`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ seats })
  });

  const result = await parseEventResponse<{ event: EventItem }>(response);
  return result.event;
}

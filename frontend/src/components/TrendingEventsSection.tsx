import { ArrowUpRight, Calendar, MapPin, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EventItem, fetchUpcomingEvents } from '../api/events.api';
import { useAuth } from '../context/AuthContext';

export type ShowcaseCategory =
  | 'All Events'
  | 'Music & Festivals'
  | 'Conferences'
  | 'Sports'
  | 'Theatre & Arts';

interface ShowcaseEvent {
  id: string;
  title: string;
  categoryLabel: string;
  filterCategory: Exclude<ShowcaseCategory, 'All Events'>;
  dateLabel: string;
  venue: string;
  priceLabel: string;
  seatsRemaining: number;
  bannerGradient: string;
  badgeClasses: string;
}

const SHOWCASE_CATEGORIES: ShowcaseCategory[] = [
  'All Events',
  'Music & Festivals',
  'Conferences',
  'Sports',
  'Theatre & Arts'
];

const SHOWCASE_EVENTS: ShowcaseEvent[] = [
  {
    id: 'tech-summit-2026',
    title: 'Global Tech Summit 2026',
    categoryLabel: 'Conference',
    filterCategory: 'Conferences',
    dateLabel: 'Dec 28',
    venue: 'Austin Center',
    priceLabel: 'From $120',
    seatsRemaining: 142,
    bannerGradient: 'from-[#227C9D] via-[#1b5678] to-[#17C3B2]',
    badgeClasses: 'bg-[#227C9D]/15 text-[#227C9D]'
  },
  {
    id: 'symphony-gala',
    title: 'Metropolitan Symphony Gala',
    categoryLabel: 'Classical',
    filterCategory: 'Music & Festivals',
    dateLabel: 'Jan 04',
    venue: 'Symphony Hall',
    priceLabel: 'From $85',
    seatsRemaining: 32,
    bannerGradient: 'from-[#6b4423] via-[#9c6738] to-[#FFCB77]',
    badgeClasses: 'bg-[#FFCB77]/45 text-zinc-900'
  },
  {
    id: 'basketball-finals',
    title: 'Championship Basketball Finals',
    categoryLabel: 'Sports',
    filterCategory: 'Sports',
    dateLabel: 'Jan 10',
    venue: 'Arena One',
    priceLabel: 'From $95',
    seatsRemaining: 14,
    bannerGradient: 'from-[#182848] via-[#227C9D] to-[#FE6D73]',
    badgeClasses: 'bg-[#17C3B2]/20 text-teal-900'
  },
  {
    id: 'broadway-hamilton',
    title: 'Broadway Night: Hamilton',
    categoryLabel: 'Theatre',
    filterCategory: 'Theatre & Arts',
    dateLabel: 'Jan 15',
    venue: 'Majestic Theatre',
    priceLabel: 'From $110',
    seatsRemaining: 86,
    bannerGradient: 'from-[#3a1c1a] via-[#8c3d35] to-[#FFCB77]',
    badgeClasses: 'bg-[#FE6D73]/20 text-rose-900'
  }
];

interface TrendingEventsSectionProps {
  selectedCategory: ShowcaseCategory;
  onSelectCategory: (category: ShowcaseCategory) => void;
  searchQuery: string;
}

function mapLiveEventToShowcase(item: EventItem, index: number): ShowcaseEvent {
  const paletteGradients = [
    'from-[#227C9D] via-[#1b5678] to-[#17C3B2]',
    'from-[#6b4423] via-[#9c6738] to-[#FFCB77]',
    'from-[#182848] via-[#227C9D] to-[#FE6D73]',
    'from-[#3a1c1a] via-[#8c3d35] to-[#FFCB77]'
  ];
  const dateObj = new Date(item.dateTime);
  const dateLabel = Number.isNaN(dateObj.getTime())
    ? item.dateTime
    : dateObj.toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' });

  const matchedCategory = SHOWCASE_CATEGORIES.find(
    (category) =>
      category !== 'All Events' && category.toLowerCase() === item.category.toLowerCase()
  ) as Exclude<ShowcaseCategory, 'All Events'> | undefined;

  return {
    id: item.id,
    title: item.name,
    categoryLabel: item.category,
    filterCategory: matchedCategory ?? 'Music & Festivals',
    dateLabel,
    venue: item.venue,
    priceLabel: `From $${item.ticketPrice.toFixed(0)}`,
    seatsRemaining: item.seatsAvailable,
    bannerGradient: paletteGradients[index % paletteGradients.length],
    badgeClasses: 'bg-[#227C9D]/15 text-[#227C9D]'
  };
}

export function TrendingEventsSection({
  selectedCategory,
  onSelectCategory,
  searchQuery
}: TrendingEventsSectionProps) {
  const { user, token } = useAuth();
  const [liveEvents, setLiveEvents] = useState<ShowcaseEvent[] | null>(null);

  useEffect(() => {
    if (!user || !token) {
      setLiveEvents(null);
      return;
    }

    let isActive = true;
    fetchUpcomingEvents(token)
      .then((items) => {
        if (isActive && items.length > 0) {
          setLiveEvents(items.slice(0, 4).map(mapLiveEventToShowcase));
        }
      })
      .catch(() => {
        // Keep showcase cards if live fetch fails or API is offline.
      });

    return () => {
      isActive = false;
    };
  }, [user, token]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const sourceEvents = liveEvents ?? SHOWCASE_EVENTS;

  const filteredEvents = sourceEvents.filter((event) => {
    const matchesCategory =
      selectedCategory === 'All Events' || event.filterCategory === selectedCategory;
    const matchesQuery =
      normalizedQuery.length === 0 ||
      event.title.toLowerCase().includes(normalizedQuery) ||
      event.venue.toLowerCase().includes(normalizedQuery) ||
      event.categoryLabel.toLowerCase().includes(normalizedQuery);

    return matchesCategory && matchesQuery;
  });

  return (
    <section id="trending-events" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-zinc-950">
            Trending Live Events
          </h2>
          <p className="mt-1 text-xs text-zinc-600 sm:text-sm">
            Curated experiences across music, tech conferences, championship sports, and theatre.
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {SHOWCASE_CATEGORIES.map((category) => {
          const isActive = category === selectedCategory;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? 'border border-[#FE6D73]/50 bg-[#FE6D73]/15 text-[#FE6D73] shadow-sm backdrop-blur-md'
                  : 'glass-pill text-zinc-700 hover:bg-white'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {filteredEvents.length === 0 ? (
        <div className="glass-panel mt-6 rounded-3xl p-8 text-center text-sm text-zinc-600">
          No showcase events matched your current filter. Clear your search to view all trending
          events.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredEvents.map((event) => (
            <article
              key={event.id}
              className="glass-card group flex flex-col overflow-hidden rounded-[22px] p-3 transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(24,24,27,0.1)]"
            >
              <div
                className={`relative h-32 overflow-hidden rounded-2xl bg-gradient-to-br ${event.bannerGradient} p-3`}
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(255,255,255,0.28),transparent_55%)]" />
                <div className="relative flex h-full items-start justify-between">
                  <span
                    className={`rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md ${event.badgeClasses}`}
                  >
                    {event.categoryLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950/55 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                    <Users className="h-3 w-3" />
                    <span>{event.seatsRemaining} seats</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between px-1 pb-1 pt-3.5">
                <div>
                  <h3 className="text-sm font-bold leading-snug text-zinc-950">
                    {event.title}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-zinc-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-[#227C9D]" />
                      <span>{event.dateLabel}</span>
                    </span>
                    <span aria-hidden="true">•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#FE6D73]" />
                      <span>{event.venue}</span>
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between pt-2">
                  <span className="text-xs font-extrabold text-zinc-900">{event.priceLabel}</span>
                  <Link
                    to={user ? '/events' : '/login'}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FE6D73] px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-[0_6px_16px_rgba(254,109,115,0.28)] transition hover:brightness-95"
                  >
                    <span>Get Tickets</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

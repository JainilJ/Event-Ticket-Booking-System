import { useEffect, useState } from 'react';
import { AmbientBackground } from '../components/AmbientBackground';
import { HeroSection } from '../components/HeroSection';
import { Navbar } from '../components/Navbar';
import { PlatformHighlights } from '../components/PlatformHighlights';
import { ShowcaseCategory, TrendingEventsSection } from '../components/TrendingEventsSection';

const SCROLL_THRESHOLD_PX = 48;

export function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ShowcaseCategory>('All Events');

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > SCROLL_THRESHOLD_PX) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const triggerExploreTransition = () => {
    setIsScrolled(true);
    const targetSection = document.getElementById('trending-events');
    if (targetSection && typeof targetSection.scrollIntoView === 'function') {
      targetSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <AmbientBackground />
      <Navbar searchQuery={searchQuery} onSearchQueryChange={setSearchQuery} />
      <main>
        <HeroSection
          isScrolled={isScrolled}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          onSearchSubmit={triggerExploreTransition}
          onExploreScroll={triggerExploreTransition}
        />
        <TrendingEventsSection
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          searchQuery={searchQuery}
        />
        <PlatformHighlights />
      </main>
    </div>
  );
}

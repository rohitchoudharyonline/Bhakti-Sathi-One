import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Search, X, MapPin, ChevronRight, Globe } from 'lucide-react';
import { useTours } from '../../context/TourContext';
import { updatePageSeo } from '../../utils/seo';
import { Navbar } from '../common/Navbar';
import { GlobalFooter } from './GlobalFooter';
import { DESTINATIONS_REGISTRY, DestinationMeta } from '../../data/destinationsData';
import { resolveDisplayImage, handleImageError } from '../../utils/imageResolver';
import { motion } from 'motion/react';

export const AllDestinationsExplorer: React.FC = () => {
  const {
    destinations,
    cityPages,
    mediaAssets,
    navigateToHome,
    navigateToDestination,
    navigateToCityPage,
    pageSeoConfigs,
  } = useTours();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>('all');

  const destinationsList: DestinationMeta[] = useMemo(() => {
    const list = Object.values(destinations || {}) as DestinationMeta[];
    return list;
  }, [destinations]);

  const publishedCityPages = useMemo(
    () => (cityPages || []).filter((cp) => String(cp.status || '').toLowerCase() === 'published'),
    [cityPages]
  );

  // SEO Update on mount
  useEffect(() => {
    const destinationsSeo = pageSeoConfigs?.['destinations'];
    updatePageSeo({
      title: destinationsSeo?.metaTitle || "Jammu & Kashmir Holiday Destinations | Holidays Hunt",
      description: destinationsSeo?.metaDescription || "Explore scenic mountain destinations across Jammu & Kashmir.",
      canonicalUrl: destinationsSeo?.canonicalUrl || "https://holidayshunt.com/destinations",
      canonicalPath: "/destinations",
      noIndex: destinationsSeo?.noIndex,
      noFollow: destinationsSeo?.noFollow,
      schemaData: {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "Holiday Destinations",
        "description": "Jammu & Kashmir travel packages and destinations available on Holidays Hunt.",
        "itemListElement": destinationsList.map((dest, index) => ({
          "@type": "ListItem",
          "position": index + 1,
          "name": dest.name,
          "url": `${window.location.origin}/holidays/${dest.slug}`,
          "image": dest.heroImage,
        })),
      },
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [destinationsList, pageSeoConfigs]);

  const filteredDestinations = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return destinationsList.filter((dest) => {
      const matchesSearch =
        !q ||
        dest.name.toLowerCase().includes(q) ||
        dest.displayName?.toLowerCase().includes(q) ||
        dest.state?.toLowerCase().includes(q) ||
        dest.tagline?.toLowerCase().includes(q);

      const matchesFilter =
        selectedFilter === 'all' ||
        (selectedFilter === 'domestic' && !dest.isInternational) ||
        (selectedFilter === 'international' && Boolean(dest.isInternational)) ||
        selectedFilter === dest.slug ||
        selectedFilter === dest.id;

      return matchesSearch && matchesFilter;
    });
  }, [destinationsList, searchQuery, selectedFilter]);

  const hasInternationalDestinations = useMemo(
    () => destinationsList.some((d) => Boolean(d.isInternational)),
    [destinationsList]
  );

  const domesticFiltered = useMemo(
    () => filteredDestinations.filter((d) => !d.isInternational),
    [filteredDestinations]
  );

  const internationalFiltered = useMemo(
    () => filteredDestinations.filter((d) => Boolean(d.isInternational)),
    [filteredDestinations]
  );

  const handleSelect = (slug: string) => {
    navigateToDestination(slug);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col justify-between font-sans selection:bg-stone-900 selection:text-white pb-20 lg:pb-0">
      <div>
        {/* Unified Top Navbar */}
        <Navbar />

        {/* Breadcrumb Bar */}
        <div className="bg-white border-b border-stone-200 py-3 px-4 sm:px-8">
          <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-stone-500">
            <button
              onClick={navigateToHome}
              className="hover:text-black font-semibold transition cursor-pointer"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
            <span className="text-stone-900 font-bold">Destinations</span>
          </div>
        </div>

        {/* Main Grid Container */}
        <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
          {/* Lightweight Elegant Header with Integrated Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-100 pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#1D1C1C] tracking-tight">
                Jammu & Kashmir Tour Packages
              </h1>
              <p className="text-stone-600 text-xs sm:text-sm font-medium mt-1.5 leading-relaxed max-w-3xl">
                Plan your perfect holiday with our customized Jammu & Kashmir tour packages, backed by premium stays, private chauffeur cars, and 24/7 local travel desk support.
              </p>
            </div>

            {/* Clean Light Search Box */}
            <div className="relative w-full md:max-w-xs">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search state or circuit..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-stone-50 text-stone-900 placeholder-stone-400 text-xs sm:text-sm border border-stone-200 focus:outline-none focus:ring-4 focus:ring-[#9b0000]/10 focus:border-[#9b0000] transition shadow-2xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center justify-between gap-3 mb-6 pb-2 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedFilter('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  selectedFilter === 'all'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
                }`}
              >
                All Places ({destinationsList.length})
              </button>
              {hasInternationalDestinations && (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedFilter('domestic')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                      selectedFilter === 'domestic'
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
                    }`}
                  >
                    Domestic ({destinationsList.filter((d) => !d.isInternational).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedFilter('international')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                      selectedFilter === 'international'
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
                    }`}
                  >
                    International ({destinationsList.filter((d) => Boolean(d.isInternational)).length})
                  </button>
                </>
              )}
              {destinationsList.map((d) => (
                <button
                  key={d.slug || d.id}
                  type="button"
                  onClick={() => setSelectedFilter(d.slug || d.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    selectedFilter === (d.slug || d.id)
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>

            <span className="text-xs font-bold text-stone-500 hidden sm:inline whitespace-nowrap">
              Showing {filteredDestinations.length} Destinations
            </span>
          </div>

          {/* Grid of Destination Photo Cards */}
          {filteredDestinations.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-stone-300 p-8">
              <MapPin className="w-10 h-10 text-stone-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-stone-800">No destinations match "{searchQuery}"</h3>
              <p className="text-xs text-stone-500 mt-1">Try searching for Jammu & Kashmir</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedFilter('all');
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-black hover:bg-black transition cursor-pointer"
              >
                Show All Destinations
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              {domesticFiltered.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                  {domesticFiltered.map((dest, index) => (
                    <motion.div
                      key={dest.id || dest.slug}
                      initial={{ opacity: 0, y: 15 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: index * 0.05 }}
                    >
                      <div
                        onClick={() => handleSelect(dest.slug || dest.id)}
                        className="group relative aspect-[4/3] rounded-2xl overflow-hidden cursor-pointer border border-stone-200 hover:border-[#9b0000] transition-all duration-300 ease-out shadow-[0_6px_20px_-6px_rgba(0,0,0,0.14)] hover:shadow-[0_22px_40px_-10px_rgba(0,0,0,0.25)] hover:scale-[1.025] hover:-translate-y-1 flex flex-col justify-between p-4 will-change-transform"
                      >
                        <img
                          src={resolveDisplayImage(dest.heroImage, mediaAssets)}
                          alt={dest.displayName || dest.name}
                          onError={(e) => handleImageError(e, dest.heroImage, mediaAssets)}
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent group-hover:from-stone-950/95 group-hover:via-stone-950/70 transition-all duration-300 pointer-events-none z-10" />
                        <div className="absolute inset-0 bg-[#9b0000]/0 group-hover:bg-[#9b0000]/10 transition-colors duration-500 pointer-events-none z-10 mix-blend-overlay" />
                        <div className="relative z-10 text-white pointer-events-none mt-auto">
                          <div className="flex items-center justify-between gap-3 pt-2">
                            <h3 className="text-lg sm:text-xl font-black text-white group-hover:text-[#F5C2C2] transition-colors drop-shadow-md leading-tight tracking-tight">
                              {dest.displayName || dest.name}
                            </h3>
                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#9b0000] group-hover:bg-[#9b0000] group-hover:text-white group-hover:scale-110 transition-all duration-300 shadow-md shrink-0">
                              <ArrowRight className="w-4 h-4" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {internationalFiltered.length > 0 && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-3">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-[#1D1C1C] tracking-tight flex items-center gap-2">
                        <Globe className="w-5 h-5 text-[#9b0000]" />
                        <span>International Destinations</span>
                      </h2>
                      <p className="text-xs sm:text-sm text-stone-600 font-medium mt-0.5">
                        Explore curated international holiday packages and global getaway circuits.
                      </p>
                    </div>
                    <span className="text-xs font-bold text-stone-500 tabular-nums">
                      {internationalFiltered.length} {internationalFiltered.length === 1 ? 'Destination' : 'Destinations'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                    {internationalFiltered.map((dest, index) => (
                      <motion.div
                        key={dest.id || dest.slug}
                        initial={{ opacity: 0, y: 15 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: index * 0.05 }}
                      >
                        <div
                          onClick={() => handleSelect(dest.slug || dest.id)}
                          className="group relative aspect-[4/3] rounded-2xl overflow-hidden cursor-pointer border border-stone-200 hover:border-[#9b0000] transition-all duration-300 ease-out shadow-[0_6px_20px_-6px_rgba(0,0,0,0.14)] hover:shadow-[0_22px_40px_-10px_rgba(0,0,0,0.25)] hover:scale-[1.025] hover:-translate-y-1 flex flex-col justify-between p-4 will-change-transform"
                        >
                          <img
                            src={resolveDisplayImage(dest.heroImage, mediaAssets)}
                            alt={dest.displayName || dest.name}
                            onError={(e) => handleImageError(e, dest.heroImage, mediaAssets)}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent group-hover:from-stone-950/95 group-hover:via-stone-950/70 transition-all duration-300 pointer-events-none z-10" />
                          <div className="absolute inset-0 bg-[#9b0000]/0 group-hover:bg-[#9b0000]/10 transition-colors duration-500 pointer-events-none z-10 mix-blend-overlay" />
                          <div className="relative z-10 text-white pointer-events-none mt-auto">
                            <div className="flex items-center justify-between gap-3 pt-2">
                              <h3 className="text-lg sm:text-xl font-black text-white group-hover:text-[#F5C2C2] transition-colors drop-shadow-md leading-tight tracking-tight">
                                {dest.displayName || dest.name}
                              </h3>
                              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#9b0000] group-hover:bg-[#9b0000] group-hover:text-white group-hover:scale-110 transition-all duration-300 shadow-md shrink-0">
                                <ArrowRight className="w-4 h-4" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {publishedCityPages.length > 0 && (
            <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-6 space-y-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-stone-900 tracking-tight">
                    Tour Packages by Indian Departure City
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Select your departure city for flight routes, train timings &amp; customized tour packages
                  </p>
                </div>
                <span className="text-xs font-bold text-stone-500 tabular-nums">
                  {publishedCityPages.length} City Pages
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {publishedCityPages.map((cp) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => navigateToCityPage(cp.slug)}
                    className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-white hover:border-[#9b0000]/60 text-left transition cursor-pointer flex items-center justify-between gap-2 min-h-[44px]"
                  >
                    <span className="min-w-0">
                      <span className="text-xs font-bold text-stone-900 leading-snug block">
                        {cp.destinationName ? `${cp.destinationName} · From ${cp.cityName}` : `From ${cp.cityName}`}
                      </span>
                      {cp.cityState && (
                        <span className="text-[10px] font-medium text-stone-500 leading-tight block mt-0.5">
                          {cp.cityState}
                        </span>
                      )}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Global High-Trust Footer */}
      <GlobalFooter onSelectDestination={(slug) => navigateToDestination(slug)} />
    </div>
  );
};

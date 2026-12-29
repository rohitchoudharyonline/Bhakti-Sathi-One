import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Hotel,
  MapPin,
  MessageCircle,
  Phone,
  Plane,
  ShieldCheck,
  Sparkles,
  Star,
  Train,
  Utensils,
  X,
} from 'lucide-react';
import { useTours } from '../../context/TourContext';
import { CityLandingPage } from '../../types/cms';
import { TourPackage } from '../../types/tour';
import {
  DESTINATIONS_REGISTRY,
  DestinationMeta,
  matchPackageToDestination,
} from '../../data/destinationsData';
import {
  INDIAN_MAJOR_CITIES,
  buildCityLandingPageSlug,
  generateCityLandingPageDraft,
  slugifyCitySegment,
  stripRatesFromText,
} from '../../data/indianCitiesData';
import { Navbar } from '../common/Navbar';
import { Footer } from './Footer';
import { InquiryModal } from './InquiryModal';
import { EmailVerificationInput } from '../common/EmailVerificationInput';
import { HoneypotField } from '../common/HoneypotField';
import { resolveDisplayImage, handleImageError } from '../../utils/imageResolver';
import { formatPackagePrice } from '../../utils/priceHelper';
import { toPublicSeoImageUrl, updatePageSeo } from '../../utils/seo';
import { isValidEmail } from '../../utils/validation';

interface CityLandingPageViewProps {
  slug: string;
}

const DESTINATION_ALIAS_MAP: Record<string, string> = {
  kashmir: 'jammu-kashmir',
  'jammu-and-kashmir': 'jammu-kashmir',
  'vaishno-devi': 'jammu-kashmir',
  katra: 'jammu-kashmir',
  himachal: 'himachal-pradesh',
  manali: 'himachal-pradesh',
  shimla: 'himachal-pradesh',
  leh: 'ladakh',
  'leh-ladakh': 'ladakh',
};

export const CityLandingPageView: React.FC<CityLandingPageViewProps> = ({ slug }) => {
  const {
    cityPages,
    destinations,
    packages,
    mediaAssets,
    agencySettings,
    navigateToHome,
    navigateToPackage,
    navigateToDestination,
    navigateToCityPage,
    submitInquiry,
  } = useTours();

  const normalizedSlug = String(slug || '').replace(/^\/+|\/+$/g, '').toLowerCase();
  const destinationList = useMemo(
    () => Object.values(destinations || DESTINATIONS_REGISTRY) as DestinationMeta[],
    [destinations]
  );

  // 1. Resolve matching saved page or fallback dynamically if URL matches pattern + known Indian city
  const page: CityLandingPage | null = useMemo(() => {
    const saved = cityPages.find(
      (cp) => cp.slug.toLowerCase() === normalizedSlug
    );
    if (saved) return saved;

    // Fallback: match city hub "tour-packages-from-<city>"
    if (normalizedSlug.startsWith('tour-packages-from-')) {
      const citySeg = normalizedSlug.slice('tour-packages-from-'.length);
      const city = INDIAN_MAJOR_CITIES.find((c) => c.slug === citySeg);
      if (city) {
        return generateCityLandingPageDraft(city, null, packages, {
          agencyName: agencySettings.agencyName,
        });
      }
    }

    // Fallback: match "<dest>-tour-packages-from-<city>" or "<dest>-tour-from-<city>"
    const destMatch = normalizedSlug.match(/^(.+?)-tour-(?:packages-)?from-([a-z0-9-]+)$/);
    if (destMatch) {
      const rawDestSeg = destMatch[1];
      const citySeg = destMatch[2];
      const city = INDIAN_MAJOR_CITIES.find((c) => c.slug === citySeg);
      if (city) {
        const mappedSlug = DESTINATION_ALIAS_MAP[rawDestSeg] || rawDestSeg;
        const matchedDest =
          destinationList.find(
            (d) =>
              d.slug.toLowerCase() === mappedSlug ||
              slugifyCitySegment(d.name) === rawDestSeg ||
              d.slug.toLowerCase() === rawDestSeg
          ) || null;
        if (matchedDest) {
          return generateCityLandingPageDraft(city, matchedDest, packages, {
            agencyName: agencySettings.agencyName,
          });
        }
      }
    }

    return null;
  }, [cityPages, normalizedSlug, destinationList, packages, agencySettings.agencyName]);

  const resolvedDestination: DestinationMeta | null = useMemo(() => {
    if (!page?.destinationSlug) return null;
    const targetSlug = DESTINATION_ALIAS_MAP[page.destinationSlug.toLowerCase()] || page.destinationSlug.toLowerCase();
    return (
      destinations?.[page.destinationSlug] ||
      destinationList.find(
        (d) =>
          d.slug.toLowerCase() === targetSlug ||
          slugifyCitySegment(d.name) === slugifyCitySegment(page.destinationName || '')
      ) ||
      null
    );
  }, [page, destinations, destinationList]);

  // Resolve specific featured tour for tour-city pages
  const featuredTour: TourPackage | null = useMemo(() => {
    if (!page || page.pageType !== 'tour-city') return null;
    return (
      packages.find(
        (pkg) =>
          (page.tourId && pkg.id === page.tourId) ||
          (page.tourSlug && pkg.slug.toLowerCase() === page.tourSlug.toLowerCase())
      ) || null
    );
  }, [page, packages]);

  // Matching published tour packages
  const matchingPackages = useMemo(() => {
    const published = packages.filter((pkg) => !pkg.status || pkg.status === 'published');
    if (page?.pageType === 'tour-city') {
      const others = published.filter((pkg) => !featuredTour || pkg.id !== featuredTour.id);
      if (resolvedDestination) {
        const destMatched = others.filter((pkg) =>
          matchPackageToDestination(pkg, resolvedDestination.slug, resolvedDestination)
        );
        if (destMatched.length > 0) {
          return featuredTour ? [featuredTour, ...destMatched] : destMatched;
        }
      }
      return featuredTour ? [featuredTour, ...others] : others;
    }
    if (page?.pageType === 'destination-city' && resolvedDestination) {
      const matched = published.filter((pkg) =>
        matchPackageToDestination(pkg, resolvedDestination.slug, resolvedDestination)
      );
      if (matched.length > 0) return matched;
    }
    // For city-hub or when a destination currently has no tagged matches, feature top published tours
    return [...published].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [packages, page, resolvedDestination, featuredTour]);

  const [selectedDuration, setSelectedDuration] = useState<'all' | 'short' | 'medium' | 'long'>('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_low' | 'price_high'>('recommended');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [inquiryPackage, setInquiryPackage] = useState<TourPackage | null>(null);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  // City-specific lead modal
  const [isCustomLeadOpen, setIsCustomLeadOpen] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadTravelDate, setLeadTravelDate] = useState('');
  const [leadSuccess, setLeadSuccess] = useState(false);
  const [leadHoneypot, setLeadHoneypot] = useState('');

  const filteredPackages = useMemo(() => {
    const baseList = featuredTour
      ? matchingPackages.filter((pkg) => pkg.id !== featuredTour.id)
      : matchingPackages;
    const filtered = baseList.filter((pkg) => {
      const days = Number(pkg.durationDays || 0);
      if (selectedDuration === 'short') return days > 0 && days <= 4;
      if (selectedDuration === 'medium') return days >= 5 && days <= 7;
      if (selectedDuration === 'long') return days >= 8;
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      const pa = Number(a.discountedPrice || a.price || 0);
      const pb = Number(b.discountedPrice || b.price || 0);
      if (sortBy === 'price_low') return pa - pb;
      if (sortBy === 'price_high') return pb - pa;
      return 0;
    });
    return sorted;
  }, [matchingPackages, featuredTour, selectedDuration, sortBy]);

  // Starting price
  const startingPrice = useMemo(() => {
    const priced = matchingPackages
      .filter((p) => !p.priceOnRequest)
      .map((p) => Number(p.discountedPrice || p.price || 0))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (priced.length > 0) return Math.min(...priced);
    if (resolvedDestination?.startingPrice) return resolvedDestination.startingPrice;
    return 6499;
  }, [matchingPackages, resolvedDestination]);

  // Internal linking: all published sibling city pages for same destination + other cities
  const siblingCityLinks = useMemo(() => {
    if (!page) return [];
    const publishedPages = cityPages.filter(
      (cp) => String(cp.status || '').toLowerCase() === 'published' && cp.slug.toLowerCase() !== page.slug.toLowerCase()
    );
    if (page.destinationSlug) {
      const sameDest = publishedPages.filter(
        (cp) =>
          (cp.destinationSlug || '').toLowerCase() === page.destinationSlug!.toLowerCase() ||
          (page.destinationName &&
            cp.destinationName &&
            cp.destinationName.toLowerCase() === page.destinationName.toLowerCase())
      );
      if (sameDest.length > 0) return sameDest;
    }
    return publishedPages;
  }, [cityPages, page]);

  // SEO updates
  useEffect(() => {
    if (!page) return;
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://holidayshunt.com';
    const canonical = page.seo?.canonicalUrl || `${origin}/${page.slug}`;
    const rawImage =
      page.seo?.ogImage ||
      page.heroImage ||
      (page.pageType === 'tour-city' ? featuredTour?.coverImage : '') ||
      resolvedDestination?.heroImage ||
      '';
    const ogImg = toPublicSeoImageUrl(rawImage, origin);

    const breadcrumbItems = [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
      ...(resolvedDestination
        ? [
            {
              '@type': 'ListItem',
              position: 2,
              name: `${resolvedDestination.name} Tour Packages`,
              item: `${origin}/destination/${resolvedDestination.slug}`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: page.title,
              item: canonical,
            },
          ]
        : [
            {
              '@type': 'ListItem',
              position: 2,
              name: page.title,
              item: canonical,
            },
          ]),
    ];

    const catalogItems = matchingPackages.slice(0, 10).map((pkg) => {
      const priceVal = pkg.priceOnRequest
        ? undefined
        : Number(pkg.discountedPrice || pkg.price || 0) || undefined;
      return {
        '@type': 'Offer',
        name: pkg.title,
        url: `${origin}/tours/${encodeURIComponent(pkg.slug)}`,
        description: String(pkg.overview || pkg.title).slice(0, 180),
        ...(priceVal ? { priceCurrency: 'INR', price: priceVal } : {}),
        availability: 'https://schema.org/InStock',
      };
    });

    const cleanTitle = stripRatesFromText(page.seo?.metaTitle || `${page.title} | ${agencySettings.agencyName || 'Holidays Hunt'}`);
    const cleanDesc = stripRatesFromText(page.seo?.metaDescription || page.subtitle || page.introContent.slice(0, 155));
    const cleanFaqs = (page.faqs || []).filter(
      (faq) => !/starting\s+(cost|price)|how\s+much\s+does/i.test(faq.question || '')
    );

    const graphNodes: Array<Record<string, unknown>> = [
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      },
      {
        '@type': 'TouristTrip',
        name: page.title,
        description: cleanDesc,
        touristType: ['Family Travelers', 'Couples', 'Pilgrims', `Travelers from ${page.cityName}`],
        provider: {
          '@type': 'TravelAgency',
          name: 'Holidays Hunt Travel and Hospitality Pvt Ltd',
          alternateName: agencySettings.agencyName || 'Holidays Hunt',
          url: origin,
          areaServed: 'IN',
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Jammu',
            addressRegion: 'Jammu & Kashmir',
            addressCountry: 'IN',
          },
        },
      },
      {
        '@type': 'Service',
        name: page.title,
        serviceType: 'Tour Package & Travel Planning',
        description: cleanDesc,
        url: canonical,
        provider: {
          '@type': 'TravelAgency',
          name: 'Holidays Hunt Travel and Hospitality Pvt Ltd',
          alternateName: agencySettings.agencyName || 'Holidays Hunt',
          url: origin,
          areaServed: 'IN',
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Jammu',
            addressRegion: 'Jammu & Kashmir',
            addressCountry: 'IN',
          },
        },
        areaServed: [
          {
            '@type': 'City',
            name: page.cityName,
          },
          ...(page.cityState
            ? [
                {
                  '@type': 'State',
                  name: page.cityState,
                },
              ]
            : []),
        ],
        ...(catalogItems.length > 0
          ? {
              hasOfferCatalog: {
                '@type': 'OfferCatalog',
                name: `${page.title} — Featured Packages`,
                itemListElement: catalogItems,
              },
            }
          : {}),
      },
    ];

    if (cleanFaqs.length > 0) {
      graphNodes.push({
        '@type': 'FAQPage',
        mainEntity: cleanFaqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: stripRatesFromText(faq.answer),
          },
        })),
      });
    }

    updatePageSeo({
      title: cleanTitle,
      description: cleanDesc,
      keywords: [page.seo?.focusKeyword, page.seo?.secondaryKeywords].filter(Boolean).join(', '),
      ogTitle: stripRatesFromText(page.seo?.ogTitle || cleanTitle),
      ogDescription: stripRatesFromText(page.seo?.ogDescription || cleanDesc),
      ogImage: ogImg,
      canonicalUrl: canonical,
      noIndex: Boolean(page.seo?.noIndex) || page.status === 'draft',
      schemaData: {
        '@context': 'https://schema.org',
        '@graph': graphNodes,
      },
    });
  }, [page, resolvedDestination, agencySettings.agencyName, matchingPackages]);

  const rawHero =
    page?.pageType === 'tour-city'
      ? page.heroImage || featuredTour?.coverImage || resolvedDestination?.heroImage || matchingPackages[0]?.coverImage || ''
      : page?.heroImage || resolvedDestination?.heroImage || matchingPackages[0]?.coverImage || '';
  const displayHero = rawHero ? resolveDisplayImage(rawHero, mediaAssets) : '';

  useEffect(() => {
    setHeroImageFailed(false);
  }, [normalizedSlug, displayHero]);

  useEffect(() => {
    setSelectedDuration('all');
  }, [normalizedSlug]);

  if (!page) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-8 max-w-md w-full text-center space-y-4">
            <Compass className="w-10 h-10 text-[#9b0000] mx-auto" />
            <h1 className="text-xl font-black text-stone-900">City Tour Page Not Found</h1>
            <p className="text-xs text-stone-600 leading-relaxed">
              This departure-city landing URL is not published yet. Explore all curated destinations or return to the homepage.
            </p>
            <button
              type="button"
              onClick={navigateToHome}
              className="px-5 py-2.5 rounded-xl bg-[#9b0000] hover:bg-[#7D0000] text-white text-xs font-black transition cursor-pointer"
            >
              Back to Homepage
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const handleWhatsApp = (customPackageTitle?: string) => {
    const rawPhone = agencySettings.whatsapp || agencySettings.phone || '+919419915255';
    const cleanPhone = rawPhone.replace(/[^0-9]/g, '');
    const subject = customPackageTitle
      ? `"${customPackageTitle}" departing from ${page.cityName}`
      : `${page.title}`;
    const text = `Hello ${agencySettings.agencyName || 'Holidays Hunt'}! I am planning a trip from ${page.cityName} and would like details & custom quote for ${subject}.`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const isLeadFormValid = Boolean(leadName.trim() && leadPhone.trim() && isValidEmail(leadEmail));

  const handleCityLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (leadHoneypot.trim()) return;
    if (!isLeadFormValid) return;

    submitInquiry({
      packageId: `city-lead-${page.slug}`,
      packageTitle: page.title,
      travelerName: leadName.trim(),
      phone: leadPhone.trim(),
      email: leadEmail.trim().toLowerCase(),
      travelDate: leadTravelDate || 'Flexible',
      adults: 2,
      children: 0,
      specialRequests: `Departure City: ${page.cityName} (${page.cityState}). Landing Page: /${page.slug}. Tentative Date: ${leadTravelDate || 'Flexible'}.`,
      estimatedTotal: startingPrice * 2,
    });

    setLeadSuccess(true);
    setTimeout(() => {
      setLeadSuccess(false);
      setIsCustomLeadOpen(false);
      setLeadName('');
      setLeadEmail('');
      setLeadPhone('');
      setLeadTravelDate('');
    }, 1800);
  };

  const currency = agencySettings.currencySymbol || '₹';

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col font-sans">
      <Navbar />

      {/* Sub-Header Bar */}
      <div className="bg-white border-b border-stone-200">
        <div className="h-[2px] w-full bg-[#9b0000]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() =>
                resolvedDestination
                  ? navigateToDestination(resolvedDestination.slug)
                  : navigateToHome()
              }
              className="flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-stone-950 bg-stone-100 hover:bg-stone-200/80 px-3 py-1.5 rounded-lg transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{resolvedDestination ? resolvedDestination.name : 'Home'}</span>
            </button>

            <span className="text-xs sm:text-sm font-black text-stone-900 truncate tracking-tight">
              {page.title}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleWhatsApp()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>
            <a
              href={`tel:${agencySettings.phone || '+919419915255'}`}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Specialist</span>
            </a>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="bg-white border-b border-stone-200 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-stone-500 mb-3 font-medium flex-wrap">
            <button type="button" onClick={navigateToHome} className="hover:text-stone-900 transition cursor-pointer">
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
            {resolvedDestination ? (
              <>
                <button
                  type="button"
                  onClick={() => navigateToDestination(resolvedDestination.slug)}
                  className="hover:text-stone-900 transition cursor-pointer"
                >
                  {resolvedDestination.name}
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              </>
            ) : null}
            <span className="text-stone-900 font-bold">{page.title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Left Copy & Conversion */}
            <div className="lg:col-span-7 space-y-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#9b0000] flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  Departing from {page.cityName}, {page.cityState}
                </span>
                <span className="text-stone-300">·</span>
                <span className="text-stone-600 font-semibold normal-case tracking-normal tabular-nums">
                  {matchingPackages.length} Verified Packages
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-stone-900 tracking-tight leading-tight">
                {page.title}
              </h1>

              {page.subtitle && (
                <p className="text-sm text-stone-600 font-medium leading-relaxed max-w-2xl">
                  {stripRatesFromText(page.subtitle)}
                </p>
              )}

              {/* Key Trust Strip - Unboxed typographic metadata (no generic starting rates) */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-semibold text-stone-700 border-y border-stone-100 py-2.5">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Verified Stays &amp; Private Cabs</span>
                </div>
                {page.bestTimeTip && (
                  <>
                    <span className="text-stone-300 hidden sm:inline">·</span>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-500" />
                      <span>{page.bestTimeTip}</span>
                    </div>
                  </>
                )}
              </div>

              {/* Primary + Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCustomLeadOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#9b0000] hover:bg-[#7D0000] text-white text-xs sm:text-sm font-black transition cursor-pointer flex items-center gap-2 shadow-xs"
                >
                  <span>Get Custom Quote from {page.cityName}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleWhatsApp()}
                  className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-200 text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>WhatsApp Trip Expert</span>
                </button>
              </div>
            </div>

            {/* Right Visual Showcase */}
            <div className="lg:col-span-5">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 relative">
                {displayHero && !heroImageFailed ? (
                  <img
                    src={displayHero}
                    alt={page.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      handleImageError(e, rawHero, mediaAssets);
                      if (e.currentTarget.dataset.triedFallback === 'true') {
                        setHeroImageFailed(true);
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-stone-900 via-[#5a0707] to-stone-900 flex flex-col justify-end p-5 text-white">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                      {page.cityName} Departure Special
                    </span>
                    <p className="text-lg font-black mt-1 leading-snug">{page.title}</p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white text-xs">
                  <span className="font-bold">
                    {resolvedDestination?.name || page.destinationName || featuredTour?.destination || 'India & International'} · From {page.cityName}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* City Specific SEO Intro */}
          {page.introContent && (
            <div className="mt-6 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 sm:px-5">
              <p className="text-xs sm:text-sm text-stone-700 font-medium leading-relaxed">
                {stripRatesFromText(page.introContent)}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full space-y-8">
        {/* City Hub Destination Directory (shown for city-hub pages) */}
        {page.pageType === 'city-hub' && destinationList.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight">
                  Popular Destinations from {page.cityName}
                </h2>
                <p className="text-xs text-stone-500">
                  Click any circuit to explore curated itineraries departing from {page.cityName}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {destinationList.slice(0, 8).map((dest) => {
                const candidateCityDestSlug = buildCityLandingPageSlug(page.citySlug, dest.slug);
                const matchingCityDestPage = cityPages.find(
                  (cp) => cp.status === 'published' && cp.slug.toLowerCase() === candidateCityDestSlug
                );
                return (
                  <button
                    key={dest.slug}
                    type="button"
                    onClick={() =>
                      matchingCityDestPage
                        ? navigateToCityPage(matchingCityDestPage.slug)
                        : navigateToDestination(dest.slug)
                    }
                    className="group text-left bg-white rounded-xl border border-stone-200 hover:border-[#9b0000]/60 overflow-hidden transition cursor-pointer flex flex-col"
                  >
                    <div className="aspect-[16/9] bg-stone-200 overflow-hidden relative">
                      <img
                        src={resolveDisplayImage(dest.heroImage, mediaAssets)}
                        alt={dest.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => handleImageError(e, dest.heroImage, mediaAssets)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                      <span className="absolute bottom-2 left-2.5 text-xs font-black text-white">
                        {dest.name}
                      </span>
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-stone-700 group-hover:text-[#9b0000] transition truncate">
                        {matchingCityDestPage ? `From ${page.cityName}` : `Explore ${dest.name}`}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Specific Tour Spotlight Card (shown for tour-city SEO pages) */}
        {featuredTour && (
          <section className="rounded-3xl border border-[#9b0000]/25 bg-white overflow-hidden shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto bg-stone-200">
                <img
                  src={resolveDisplayImage(featuredTour.coverImage, mediaAssets)}
                  alt={featuredTour.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageError(e, featuredTour.coverImage, mediaAssets)}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#9b0000] text-white text-[10px] font-black uppercase tracking-wider shadow">
                  Featured Itinerary
                </span>
              </div>
              <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-stone-600">
                    {featuredTour.durationDays > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#9b0000]" />
                        {`${featuredTour.durationNights || Math.max(0, Number(featuredTour.durationDays) - 1)}N / ${featuredTour.durationDays}D`}
                      </span>
                    )}
                    {featuredTour.destination && (
                      <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#9b0000]" />
                        {featuredTour.destination}
                      </span>
                    )}
                    {featuredTour.tourType && (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800">
                        {featuredTour.tourType}
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-stone-900 leading-snug">
                    {featuredTour.title}
                  </h2>
                  {featuredTour.overview && (
                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed line-clamp-3">
                      {featuredTour.overview}
                    </p>
                  )}
                  {(() => {
                    const hlItems =
                      Array.isArray(featuredTour.inclusions) && featuredTour.inclusions.length > 0
                        ? featuredTour.inclusions.slice(0, 4)
                        : Array.isArray(featuredTour.itinerary)
                          ? featuredTour.itinerary.map((d) => d.title).filter(Boolean).slice(0, 4)
                          : [];
                    return hlItems.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                        {hlItems.map((hl, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-xs text-stone-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{hl}</span>
                          </div>
                        ))}
                      </div>
                    ) : null;
                  })()}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-100">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                      Package Pricing
                    </span>
                    {(() => {
                      const fp = formatPackagePrice(
                        featuredTour.price,
                        featuredTour.discountedPrice,
                        currency,
                        featuredTour.priceOnRequest
                      );
                      return (
                        <span className="text-lg font-black text-stone-900">
                          {fp.isPriceOnRequest ? 'Price on Request' : fp.displayPrice}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateToPackage(featuredTour.id)}
                      className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-black transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>View Full Itinerary</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setInquiryPackage(featuredTour)}
                      className="px-4 py-2.5 rounded-xl bg-[#9b0000] hover:bg-[#7D0000] text-white text-xs font-black transition cursor-pointer"
                    >
                      Get Quote from {page.cityName}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Tour Packages Listing */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight">
                {featuredTour
                  ? `More ${resolvedDestination?.name || 'Recommended'} Packages from ${page.cityName}`
                  : resolvedDestination
                    ? `${resolvedDestination.name} Tour Packages from ${page.cityName}`
                    : `Featured Holiday & Pilgrimage Packages from ${page.cityName}`}
              </h2>
              <p className="text-xs text-stone-500">
                Click any itinerary card to view day-wise plan, hotel categories &amp; instant customization
              </p>
            </div>

            {resolvedDestination && (
              <button
                type="button"
                onClick={() => navigateToDestination(resolvedDestination.slug)}
                className="text-xs font-bold text-[#9b0000] hover:underline flex items-center gap-1 cursor-pointer self-start sm:self-auto"
              >
                <span>View Full {resolvedDestination.name} Guide</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter & Sort Controls */}
          <div className="bg-white rounded-xl border border-stone-200 p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-stone-500 mr-1">Duration:</span>
              {[
                { id: 'all', label: 'All' },
                { id: 'short', label: '3–4 Days' },
                { id: 'medium', label: '5–7 Days' },
                { id: 'long', label: '8+ Days' },
              ].map((dur) => (
                <button
                  key={dur.id}
                  type="button"
                  onClick={() => setSelectedDuration(dur.id as any)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    selectedDuration === dur.id
                      ? 'bg-[#9b0000] text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {dur.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-stone-500">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort packages by"
                className="text-xs font-bold text-stone-900 bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-stone-900 cursor-pointer"
              >
                <option value="recommended">Recommended</option>
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {filteredPackages.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-3">
              <Compass className="w-9 h-9 text-stone-300 mx-auto" />
              <h3 className="text-base font-black text-stone-900">No packages match this duration</h3>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Reset filters or request a custom itinerary departing from {page.cityName}.
              </p>
              <button
                type="button"
                onClick={() => setSelectedDuration('all')}
                className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold cursor-pointer"
              >
                Show All Packages
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPackages.map((pkg) => {
                const priceResult = formatPackagePrice(
                  pkg.price,
                  pkg.discountedPrice,
                  currency,
                  pkg.priceOnRequest
                );

                return (
                  <article
                    key={pkg.id}
                    className="bg-white rounded-2xl border border-stone-200 hover:border-stone-300 overflow-hidden transition-all duration-200 flex flex-col md:flex-row"
                  >
                    {/* Package Image */}
                    <div
                      className="md:w-64 lg:w-72 h-44 sm:h-48 md:h-auto shrink-0 relative overflow-hidden bg-stone-100 cursor-pointer"
                      onClick={() => navigateToPackage(pkg.id)}
                    >
                      <img
                        src={resolveDisplayImage(pkg.coverImage || (pkg as any).image, mediaAssets)}
                        alt={pkg.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => handleImageError(e, pkg.coverImage || (pkg as any).image, mediaAssets)}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-stone-950/15 to-transparent pointer-events-none" />

                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-[11px] font-bold">
                        <span className="flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-stone-200" />
                          {pkg.durationDays}D / {pkg.durationNights}N
                        </span>
                        <span className="flex items-center gap-1 bg-amber-400 text-stone-950 px-1.5 py-0.5 rounded font-black tabular-nums">
                          <Star className="w-3 h-3 fill-stone-950 text-stone-950" />
                          {pkg.rating?.toFixed(1) || '4.9'}
                        </span>
                      </div>
                    </div>

                    {/* Details */}
                    <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                          {pkg.destinationTag || pkg.destination} · {pkg.category} · From {page.cityName}
                        </div>

                        <h3
                          onClick={() => navigateToPackage(pkg.id)}
                          className="text-base sm:text-lg font-black text-stone-900 hover:text-[#9b0000] transition cursor-pointer leading-snug"
                        >
                          {pkg.title}
                        </h3>

                        <p className="text-xs text-stone-600 mt-1.5 line-clamp-2 leading-relaxed">
                          {pkg.tagline || pkg.overview}
                        </p>

                        <div className="mt-3 pt-3 border-t border-stone-100 flex items-center flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-stone-700">
                          <span className="flex items-center gap-1.5">
                            <Hotel className="w-3.5 h-3.5 text-stone-600" />
                            {pkg.hotels && pkg.hotels.length > 0
                              ? `${pkg.hotels.length} Verified ${pkg.hotels.length === 1 ? 'Property' : 'Properties'}`
                              : 'Verified Hotels & Houseboat'}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Car className="w-3.5 h-3.5 text-stone-600" />
                            Private Cab
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Utensils className="w-3.5 h-3.5 text-emerald-600" />
                            Meals
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            Sightseeing
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Pricing & Actions */}
                    <div className="md:w-56 lg:w-60 p-4 sm:p-5 bg-stone-50 border-t md:border-t-0 md:border-l border-stone-200 flex flex-col justify-between shrink-0">
                      <div>
                        <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                          {priceResult.isPriceOnRequest ? 'Quotation' : 'Land Package From'}
                        </span>

                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          {priceResult.isPriceOnRequest ? (
                            <span className="text-base font-black text-stone-900">
                              Price on Request
                            </span>
                          ) : (
                            <>
                              <span className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight tabular-nums">
                                {priceResult.displayPrice}
                              </span>
                              {priceResult.originalPrice && (
                                <span className="text-xs text-stone-400 line-through font-semibold tabular-nums">
                                  {priceResult.originalPrice}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                        <span className="text-[11px] text-stone-500 font-medium block mt-0.5">
                          {priceResult.isPriceOnRequest ? 'Tailored itinerary' : 'per person · land only'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mt-4">
                        <button
                          type="button"
                          onClick={() => navigateToPackage(pkg.id)}
                          className="py-2.5 px-2.5 rounded-xl bg-[#9b0000] hover:bg-[#7D0000] text-white text-xs font-black transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <span>View Plan</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setInquiryPackage(pkg)}
                          className="py-2.5 px-2.5 rounded-xl bg-white hover:bg-stone-100 text-stone-900 border border-stone-300 text-xs font-bold transition cursor-pointer"
                        >
                          Quick Quote
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* How to Reach from City */}
        <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight">
              How to Travel from {page.cityName}
              {page.destinationName ? ` to ${page.destinationName}` : ''}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Flexible flight, train, and arrival transfer coordination from {page.cityName} ({page.cityState})
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-stone-900 uppercase tracking-wider">
                <Plane className="w-4 h-4 text-[#9b0000]" />
                <span>By Air (Flights)</span>
              </div>
              <p className="text-xs text-stone-700 leading-relaxed">{page.howToReachByAir}</p>
            </div>

            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-stone-900 uppercase tracking-wider">
                <Train className="w-4 h-4 text-[#9b0000]" />
                <span>By Train (Rail)</span>
              </div>
              <p className="text-xs text-stone-700 leading-relaxed">{page.howToReachByTrain}</p>
            </div>

            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-stone-900 uppercase tracking-wider">
                <Car className="w-4 h-4 text-[#9b0000]" />
                <span>By Road &amp; Local Transfers</span>
              </div>
              <p className="text-xs text-stone-700 leading-relaxed">
                {page.howToReachByRoad ||
                  'Private chauffeur-driven Sedan, Innova Crysta, or Tempo Traveller transfers arranged seamlessly at arrival.'}
              </p>
            </div>
          </div>
        </section>

        {/* FAQs Section */}
        {page.faqs && page.faqs.length > 0 && (
          <section className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100">
              <h2 className="text-base sm:text-lg font-black text-stone-900">
                {page.title} – Frequently Asked Questions
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Common questions for travelers booking from {page.cityName}
              </p>
            </div>
            <div className="divide-y divide-stone-100">
              {page.faqs
                .filter((faq) => !/starting\s+(cost|price)|how\s+much\s+does/i.test(faq.question || ''))
                .map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-stone-50 transition cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <span className="text-xs sm:text-sm font-bold text-stone-900">
                        {faq.question}
                      </span>
                      <ChevronRight
                        className={`w-4 h-4 text-[#9b0000] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs text-stone-600 leading-relaxed">
                        {stripRatesFromText(faq.answer)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Departure City Internal Links Switcher */}
        {siblingCityLinks.length > 0 && (
          <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-6 space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-black text-stone-900">
                  Explore {page.destinationName || 'Tour Packages'} from Other Indian Cities
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Switch departure city for tailored flight, railway &amp; itinerary guidance
                </p>
              </div>
              <span className="text-xs font-bold text-stone-500 tabular-nums">
                {siblingCityLinks.length} Indian Cities
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {siblingCityLinks.map((cp) => (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => navigateToCityPage(cp.slug)}
                  aria-label={
                    cp.destinationName
                      ? `${cp.destinationName} tour packages from ${cp.cityName}`
                      : `Tour packages from ${cp.cityName}`
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-white hover:border-[#9b0000]/50 text-left transition cursor-pointer flex items-center justify-between gap-2 min-h-[44px]"
                >
                  <span className="min-w-0">
                    <span className="text-xs font-bold text-stone-900 leading-snug block">
                      From {cp.cityName}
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

      {/* Package Specific Inquiry Modal */}
      {inquiryPackage && (
        <InquiryModal
          pkg={inquiryPackage}
          isOpen={Boolean(inquiryPackage)}
          onClose={() => setInquiryPackage(null)}
        />
      )}

      {/* City-Specific Custom Quote Modal */}
      {isCustomLeadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-xl relative">
            <button
              type="button"
              onClick={() => setIsCustomLeadOpen(false)}
              className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100 transition cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {leadSuccess ? (
              <div className="text-center py-6 space-y-2">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 grid place-items-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-stone-900">Quote Request Received!</h3>
                <p className="text-xs text-stone-500">
                  Our specialist will send your {page.cityName} departure itinerary shortly.
                </p>
              </div>
            ) : (
              <div>
                <span className="text-[10px] font-black uppercase text-[#9b0000] tracking-wider block mb-1">
                  Departing from {page.cityName}
                </span>
                <h3 className="text-lg font-black text-stone-900">
                  Custom Quote: {page.title}
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  Get a personalized package quote aligned with your flight/train schedule from {page.cityName}.
                </p>

                <form onSubmit={handleCityLeadSubmit} className="mt-4 space-y-3">
                  <HoneypotField id="city-lead-website" value={leadHoneypot} onChange={setLeadHoneypot} />
                  <div>
                    <label className="text-[11px] font-bold text-stone-700 block mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Subhankar Sen"
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-stone-200 outline-none focus:border-[#9b0000]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-stone-700 block mb-1">
                      Phone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-stone-200 outline-none focus:border-[#9b0000]"
                    />
                  </div>

                  <EmailVerificationInput
                    id="city-lead-email"
                    value={leadEmail}
                    onChange={(val) => setLeadEmail(val)}
                    label="Email Address *"
                    placeholder="name@example.com"
                    required
                    helperText="Used to verify and send your downloadable PDF itinerary."
                    inputClassName="px-3 py-2.5 rounded-xl border border-stone-200"
                  />

                  <div>
                    <label className="text-[11px] font-bold text-stone-700 block mb-1">
                      Tentative Departure Date
                    </label>
                    <input
                      type="date"
                      value={leadTravelDate}
                      onChange={(e) => setLeadTravelDate(e.target.value)}
                      className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-stone-200 outline-none focus:border-[#9b0000]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!isLeadFormValid}
                    className="w-full py-3 rounded-xl bg-[#9b0000] hover:bg-[#7D0000] disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-xs font-black transition cursor-pointer mt-2"
                  >
                    Request Custom Quote from {page.cityName}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

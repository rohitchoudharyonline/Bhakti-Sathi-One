import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useTours } from '../../context/TourContext';
import { CityLandingPage } from '../../types/cms';
import { DestinationMeta } from '../../data/destinationsData';
import {
  INDIAN_MAJOR_CITIES,
  IndianMajorCity,
  applyCitySeoTemplate,
  buildCityLandingPageSlug,
  clampSeoLength,
  computeStartingPriceForCityPage,
  createCustomIndianCity,
  generateCityLandingPageDraft,
  slugifyCitySegment,
} from '../../data/indianCitiesData';
import { UniversalImageUploader } from './UniversalImageUploader';

type GeneratorMode = 'destination-city' | 'city-hub' | 'both';
type CityFilterRegion = 'all' | 'metros' | 'North' | 'East' | 'West' | 'South' | 'Central' | 'North-East';

const TEMPLATE_TOKENS = [
  '{destination}',
  '{city}',
  '{state}',
  '{airport}',
  '{airportCode}',
  '{railway}',
  '{price}',
  '{agency}',
];

export const CitySeoPagesManager: React.FC = () => {
  const {
    cityPages,
    destinations,
    packages,
    agencySettings,
    upsertCityPagesBulk,
    updateCityPage,
    updateCityPagesBulk,
    deleteCityPage,
    deleteCityPagesBulk,
    navigateToCityPage,
    navigateToInfoPage,
  } = useTours();

  const [subTab, setSubTab] = useState<'generator' | 'manage'>('generator');
  const [notice, setNotice] = useState<string | null>(null);

  const destinationList = useMemo(
    () => Object.values(destinations || {}) as DestinationMeta[],
    [destinations]
  );

  // Bulk Generator State
  const [generatorMode, setGeneratorMode] = useState<GeneratorMode>('destination-city');
  const [selectedDestSlugs, setSelectedDestSlugs] = useState<string[]>(() => {
    const first = Object.keys(destinations || {})[0];
    return first ? [first] : ['jammu-kashmir'];
  });
  const [destKeywordOverrides, setDestKeywordOverrides] = useState<
    Record<string, { label: string; slugPrefix: string }>
  >({
    'jammu-kashmir': { label: 'Kashmir', slugPrefix: 'kashmir' },
  });

  const [customCities, setCustomCities] = useState<IndianMajorCity[]>([]);
  const allCities = useMemo(
    () => [...INDIAN_MAJOR_CITIES, ...customCities],
    [customCities]
  );

  const [cityRegionFilter, setCityRegionFilter] = useState<CityFilterRegion>('all');
  const [citySearch, setCitySearch] = useState('');
  const [selectedCitySlugs, setSelectedCitySlugs] = useState<string[]>(() =>
    INDIAN_MAJOR_CITIES.map((c) => c.slug)
  );

  // Add custom city inline form
  const [showCustomCityForm, setShowCustomCityForm] = useState(false);
  const [newCityName, setNewCityName] = useState('');
  const [newCityState, setNewCityState] = useState('');
  const [newCityAirportCode, setNewCityAirportCode] = useState('');
  const [newCityRail, setNewCityRail] = useState('');

  // Templates & Bulk SEO configuration
  const [titleTemplate, setTitleTemplate] = useState('{destination} Tour Packages from {city}');
  const [metaTitleTemplate, setMetaTitleTemplate] = useState('{destination} Tour Packages from {city} | {agency}');
  const [metaDescriptionTemplate, setMetaDescriptionTemplate] = useState(
    'Book {destination} tour packages from {city} starting {price}. Flights from {airportCode}, trains, verified hotels & private cab with {agency}.'
  );
  const [focusKeywordTemplate, setFocusKeywordTemplate] = useState('{destination} tour from {city}');
  const [bulkOgImageOverride, setBulkOgImageOverride] = useState('');
  const [bulkStatus, setBulkStatus] = useState<'published' | 'draft'>('published');
  const [overwriteExisting, setOverwriteExisting] = useState(false);

  // Manage & Bulk SEO tab filters
  const [manageSearch, setManageSearch] = useState('');
  const [manageDestFilter, setManageDestFilter] = useState<string>('all');
  const [manageStatusFilter, setManageStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [selectedPageIds, setSelectedPageIds] = useState<string[]>([]);
  const [editingPage, setEditingPage] = useState<CityLandingPage | null>(null);
  const [bulkModalImage, setBulkModalImage] = useState('');
  const [showBulkImageBox, setShowBulkImageBox] = useState(false);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 5000);
  };

  const filteredCityPicker = useMemo(() => {
    return allCities.filter((c) => {
      if (cityRegionFilter === 'metros' && c.tier !== 'metro') return false;
      if (
        cityRegionFilter !== 'all' &&
        cityRegionFilter !== 'metros' &&
        c.region !== cityRegionFilter
      ) {
        return false;
      }
      if (citySearch.trim()) {
        const q = citySearch.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.state.toLowerCase().includes(q) ||
          c.airportCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allCities, cityRegionFilter, citySearch]);

  const toggleDest = (slug: string) => {
    setSelectedDestSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const toggleCity = (slug: string) => {
    setSelectedCitySlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleSelectFilteredCities = () => {
    const filteredSlugs = filteredCityPicker.map((c) => c.slug);
    setSelectedCitySlugs((prev) => Array.from(new Set([...prev, ...filteredSlugs])));
  };

  const handleAddCustomCity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCityName.trim()) return;
    const city = createCustomIndianCity(
      newCityName,
      newCityState,
      newCityAirportCode,
      newCityRail
    );
    if (!allCities.some((c) => c.slug === city.slug)) {
      setCustomCities((prev) => [...prev, city]);
    }
    setSelectedCitySlugs((prev) => Array.from(new Set([...prev, city.slug])));
    setNewCityName('');
    setNewCityState('');
    setNewCityAirportCode('');
    setNewCityRail('');
    setShowCustomCityForm(false);
    showToast(`Added custom departure city "${city.name}" (${city.airportCode})`);
  };

  // Resolve effective DestinationMeta with optional short label & slug override
  const getEffectiveDestination = (dest: DestinationMeta): DestinationMeta => {
    const ov = destKeywordOverrides[dest.slug];
    if (!ov) return dest;
    return {
      ...dest,
      name: ov.label.trim() || dest.name,
      slug: slugifyCitySegment(ov.slugPrefix.trim()) || dest.slug,
    };
  };

  const plannedPagesCount = useMemo(() => {
    const cityCount = selectedCitySlugs.length;
    if (cityCount === 0) return 0;
    const destCount =
      generatorMode === 'city-hub' ? 0 : selectedDestSlugs.length;
    const hubCount =
      generatorMode === 'city-hub' || generatorMode === 'both' ? cityCount : 0;
    return destCount * cityCount + hubCount;
  }, [generatorMode, selectedDestSlugs.length, selectedCitySlugs.length]);

  // Live preview sample
  const previewDraft = useMemo(() => {
    const sampleCity =
      allCities.find((c) => selectedCitySlugs.includes(c.slug)) || allCities[0];
    const rawDest =
      generatorMode === 'city-hub'
        ? null
        : destinationList.find((d) => selectedDestSlugs.includes(d.slug)) || null;
    const sampleDest = rawDest ? getEffectiveDestination(rawDest) : null;

    const draft = generateCityLandingPageDraft(sampleCity, sampleDest, packages, {
      titleTemplate: sampleDest ? titleTemplate : 'Holiday & Tour Packages from {city}',
      metaTitleTemplate: sampleDest ? metaTitleTemplate : 'Tour Packages from {city} | {agency}',
      metaDescriptionTemplate,
      focusKeywordTemplate: sampleDest ? focusKeywordTemplate : 'tour packages from {city}',
      ogImageOverride: bulkOgImageOverride,
      status: bulkStatus,
      agencyName: agencySettings.agencyName,
    });

    if (rawDest && sampleDest && rawDest.slug !== sampleDest.slug) {
      draft.destinationSlug = rawDest.slug;
    }
    return draft;
  }, [
    allCities,
    selectedCitySlugs,
    generatorMode,
    destinationList,
    selectedDestSlugs,
    destKeywordOverrides,
    packages,
    titleTemplate,
    metaTitleTemplate,
    metaDescriptionTemplate,
    focusKeywordTemplate,
    bulkOgImageOverride,
    bulkStatus,
    agencySettings.agencyName,
  ]);

  const handleBulkGenerate = () => {
    if (selectedCitySlugs.length === 0) {
      showToast('Select at least 1 departure city to generate landing pages.');
      return;
    }
    if (generatorMode !== 'city-hub' && selectedDestSlugs.length === 0) {
      showToast('Select at least 1 destination or switch to City Hub mode.');
      return;
    }

    const selectedCities = allCities.filter((c) => selectedCitySlugs.includes(c.slug));
    const selectedDests = destinationList.filter((d) => selectedDestSlugs.includes(d.slug));
    const drafts: CityLandingPage[] = [];

    if (generatorMode === 'destination-city' || generatorMode === 'both') {
      selectedDests.forEach((rawDest) => {
        const effDest = getEffectiveDestination(rawDest);
        selectedCities.forEach((city) => {
          const draft = generateCityLandingPageDraft(city, effDest, packages, {
            titleTemplate,
            metaTitleTemplate,
            metaDescriptionTemplate,
            focusKeywordTemplate,
            ogImageOverride: bulkOgImageOverride,
            status: bulkStatus,
            agencyName: agencySettings.agencyName,
          });
          // Store canonical destination registry slug for exact package matching while preserving URL slug prefix
          draft.destinationSlug = rawDest.slug;
          draft.slug = buildCityLandingPageSlug(city.slug, effDest.slug);
          draft.id = `city-page-${draft.slug}`;
          if (draft.seo) {
            draft.seo.canonicalUrl = `https://holidayshunt.com/${draft.slug}`;
          }
          drafts.push(draft);
        });
      });
    }

    if (generatorMode === 'city-hub' || generatorMode === 'both') {
      selectedCities.forEach((city) => {
        const draft = generateCityLandingPageDraft(city, null, packages, {
          titleTemplate: 'Holiday & Tour Packages from {city}',
          metaTitleTemplate: 'Tour Packages from {city} | {agency}',
          metaDescriptionTemplate:
            'Book customized India tour packages from {city} starting {price}. Verified hotels, private cab transfers & 24/7 support by {agency}.',
          focusKeywordTemplate: 'tour packages from {city}',
          ogImageOverride: bulkOgImageOverride,
          status: bulkStatus,
          agencyName: agencySettings.agencyName,
        });
        drafts.push(draft);
      });
    }

    const res = upsertCityPagesBulk(drafts, { overwriteExisting });
    showToast(
      `Generated batch complete: ${res.added} created, ${res.updated} updated, ${res.skipped} kept unchanged. Saving to live site & sitemap...`
    );
    void res.syncPromise.then((ok) => {
      if (ok) {
        showToast(
          `Saved & published: ${res.added} created, ${res.updated} updated. Now live for users & included in /sitemap.xml.`
        );
      } else {
        showToast(
          `Saved in browser (${res.added} created, ${res.updated} updated), but server database sync could not be confirmed. Refresh admin session if public users or /sitemap.xml need syncing.`
        );
      }
    });
    setSubTab('manage');
  };

  const handlePublishAllDrafts = () => {
    const draftIds = cityPages.filter((p) => p.status !== 'published').map((p) => p.id);
    if (draftIds.length === 0) {
      showToast('All created city pages are already published and live in /sitemap.xml.');
      return;
    }
    updateCityPagesBulk(draftIds, (p) => ({
      ...p,
      status: 'published',
      seo: {
        ...p.seo,
        noIndex: false,
        canonicalUrl: `https://holidayshunt.com/${p.slug}`,
      },
      updatedAt: new Date().toISOString(),
    }));
    showToast(`Published ${draftIds.length} city pages — now live for users & included in /sitemap.xml.`);
  };

  // Manage & Bulk SEO logic
  const filteredPages = useMemo(() => {
    return cityPages.filter((p) => {
      if (manageStatusFilter !== 'all' && p.status !== manageStatusFilter) return false;
      if (manageDestFilter === 'hub' && p.pageType !== 'city-hub') return false;
      if (
        manageDestFilter !== 'all' &&
        manageDestFilter !== 'hub' &&
        p.destinationSlug !== manageDestFilter
      ) {
        return false;
      }
      if (manageSearch.trim()) {
        const q = manageSearch.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.cityName.toLowerCase().includes(q) ||
          (p.destinationName || '').toLowerCase().includes(q) ||
          (p.seo?.focusKeyword || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cityPages, manageStatusFilter, manageDestFilter, manageSearch]);

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredPages.map((p) => p.id);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedPageIds.includes(id));
    if (allSelected) {
      setSelectedPageIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedPageIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleBulkApplySeoTemplates = () => {
    if (selectedPageIds.length === 0) return;
    const agency = agencySettings.agencyName || 'Holidays Hunt';

    updateCityPagesBulk(selectedPageIds, (page) => {
      const city =
        allCities.find((c) => c.slug === page.citySlug) ||
        createCustomIndianCity(page.cityName, page.cityState);
      const dest = page.destinationSlug ? destinations?.[page.destinationSlug] || null : null;
      const destLabel = page.destinationName || dest?.name || 'India & Pilgrimage';
      const priceVal = computeStartingPriceForCityPage(dest, packages);
      const vars = {
        destination: destLabel,
        city: city.name,
        state: city.state,
        airport: city.airportName,
        airportCode: city.airportCode,
        railway: city.railwayStations,
        price: `Rs. ${priceVal.toLocaleString('en-IN')}`,
        agency,
      };

      const metaTitleTpl =
        page.pageType === 'city-hub'
          ? 'Tour Packages from {city} | {agency}'
          : metaTitleTemplate;
      const focusKwTpl =
        page.pageType === 'city-hub'
          ? 'tour packages from {city}'
          : focusKeywordTemplate;

      const metaTitle = clampSeoLength(
        applyCitySeoTemplate(metaTitleTpl, vars),
        60,
        ` | ${agency}`
      );
      const metaDescription = clampSeoLength(
        applyCitySeoTemplate(metaDescriptionTemplate, vars),
        155
      );
      const focusKeyword = applyCitySeoTemplate(focusKwTpl, vars);

      return {
        ...page,
        seo: {
          ...page.seo,
          metaTitle,
          metaDescription,
          ogTitle: metaTitle,
          ogDescription: metaDescription,
          focusKeyword,
          ogImage: bulkOgImageOverride.trim() || page.seo?.ogImage || page.heroImage,
          canonicalUrl: `https://holidayshunt.com/${page.slug}`,
        },
        updatedAt: new Date().toISOString(),
      };
    });

    showToast(`Applied bulk SEO templates to ${selectedPageIds.length} city landing pages.`);
  };

  const handleBulkPublishStatus = (status: 'published' | 'draft') => {
    if (selectedPageIds.length === 0) return;
    updateCityPagesBulk(selectedPageIds, (p) => ({
      ...p,
      status,
      seo: {
        ...p.seo,
        noIndex: status === 'draft',
      },
      updatedAt: new Date().toISOString(),
    }));
    showToast(`Updated ${selectedPageIds.length} pages to ${status.toUpperCase()}.`);
  };

  const handleBulkDelete = () => {
    if (selectedPageIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedPageIds.length} selected city landing pages?`)) return;
    deleteCityPagesBulk(selectedPageIds);
    showToast(`Deleted ${selectedPageIds.length} city landing pages.`);
    setSelectedPageIds([]);
  };

  const handleApplyBulkImageToSelected = () => {
    if (!bulkModalImage.trim() || selectedPageIds.length === 0) return;
    updateCityPagesBulk(selectedPageIds, (p) => ({
      ...p,
      heroImage: bulkModalImage.trim(),
      seo: {
        ...p.seo,
        ogImage: bulkModalImage.trim(),
      },
      updatedAt: new Date().toISOString(),
    }));
    setShowBulkImageBox(false);
    setBulkModalImage('');
    showToast(`Updated hero & OG image on ${selectedPageIds.length} pages.`);
  };

  const publishedCount = cityPages.filter((p) => p.status === 'published').length;
  const draftCount = cityPages.length - publishedCount;
  const uniqueCitiesCount = new Set(cityPages.map((p) => p.citySlug)).size;

  return (
    <div className="space-y-6">
      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Studio Header */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#9b0000] block">
              Programmatic City SEO Engine
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
              Bulk City Landing Pages &amp; City SEO Studio
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
              Target {allCities.length}+ India main cities (Kolkata, Delhi, Mumbai, Bengaluru, Chennai, Hyderabad, Pune, Ahmedabad, Jaipur &amp; tier-2 hubs) in bulk with unique travel logistics, live packages, XML sitemap URLs, and schema markup.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="text-[10px] font-bold text-stone-500 uppercase block">Published</span>
              <span className="text-lg font-black text-emerald-700 tabular-nums">{publishedCount}</span>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="text-[10px] font-bold text-stone-500 uppercase block">Drafts</span>
              <span className="text-lg font-black text-stone-800 tabular-nums">{draftCount}</span>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="text-[10px] font-bold text-stone-500 uppercase block">Cities Active</span>
              <span className="text-lg font-black text-[#9b0000] tabular-nums">{uniqueCitiesCount}</span>
            </div>
          </div>
        </div>

        {/* Sub-tab Switcher & Quick Publish/Sitemap Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSubTab('generator')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-2 ${
                subTab === 'generator'
                  ? 'bg-[#9b0000] text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bulk Generator Studio</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('manage')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-2 ${
                subTab === 'manage'
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Manage &amp; Bulk SEO ({cityPages.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {draftCount > 0 && (
              <button
                type="button"
                onClick={handlePublishAllDrafts}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
              >
                Publish All Drafts ({draftCount})
              </button>
            )}
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition inline-flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-700" />
              <span>/sitemap.xml</span>
              <ExternalLink className="w-3 h-3 text-stone-500" />
            </a>
            <button
              type="button"
              onClick={() => navigateToInfoPage('sitemap')}
              className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-[#9b0000]" />
              <span>View Site Directory</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= TAB 1: BULK GENERATOR STUDIO ================= */}
      {subTab === 'generator' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Column */}
          <div className="xl:col-span-7 space-y-5">
            {/* Step 1: Page Mode */}
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-black text-stone-900">1. Choose Page Structure</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    id: 'destination-city',
                    title: 'Destination + City',
                    example: '/kashmir-tour-packages-from-kolkata',
                  },
                  {
                    id: 'city-hub',
                    title: 'City Hub (All Tours)',
                    example: '/tour-packages-from-kolkata',
                  },
                  {
                    id: 'both',
                    title: 'Generate Both',
                    example: 'Dest+City & City Hubs',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGeneratorMode(opt.id as GeneratorMode)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      generatorMode === opt.id
                        ? 'border-[#9b0000] bg-[#FDF2F2] text-stone-900'
                        : 'border-stone-200 bg-stone-50 hover:bg-white text-stone-700'
                    }`}
                  >
                    <span className="text-xs font-black block">{opt.title}</span>
                    <span className="text-[10px] font-mono text-stone-500 truncate block mt-0.5">
                      {opt.example}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Destinations Selection */}
            {generatorMode !== 'city-hub' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-stone-900">
                      2. Select Destinations &amp; Optional Short Keyword
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      Customize how destination appears in URL/Title (e.g. "kashmir" for Jammu &amp; Kashmir)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDestSlugs(
                        selectedDestSlugs.length === destinationList.length
                          ? []
                          : destinationList.map((d) => d.slug)
                      )
                    }
                    className="text-xs font-bold text-[#9b0000] hover:underline cursor-pointer shrink-0"
                  >
                    {selectedDestSlugs.length === destinationList.length
                      ? 'Deselect All'
                      : 'Select All Destinations'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {destinationList.map((dest) => {
                    const checked = selectedDestSlugs.includes(dest.slug);
                    const ov = destKeywordOverrides[dest.slug] || {
                      label: dest.name,
                      slugPrefix: dest.slug,
                    };
                    return (
                      <div
                        key={dest.slug}
                        className={`p-3 rounded-xl border transition space-y-2 ${
                          checked
                            ? 'border-[#9b0000] bg-[#FDF2F2]/60'
                            : 'border-stone-200 bg-stone-50/70'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDest(dest.slug)}
                            className="w-4 h-4 accent-[#9b0000] cursor-pointer"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-black text-stone-900 block truncate">
                              {dest.name}
                            </span>
                            <span className="text-[10px] text-stone-500 font-mono">
                              Registry: {dest.slug}
                            </span>
                          </div>
                        </label>

                        {checked && (
                          <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-stone-200/70">
                            <div>
                              <span className="text-[10px] font-bold text-stone-500 block">
                                Title Label
                              </span>
                              <input
                                type="text"
                                value={ov.label}
                                onChange={(e) =>
                                  setDestKeywordOverrides((prev) => ({
                                    ...prev,
                                    [dest.slug]: { ...ov, label: e.target.value },
                                  }))
                                }
                                className="w-full mt-0.5 px-2 py-1 text-[11px] font-semibold bg-white border border-stone-200 rounded-lg outline-none focus:border-[#9b0000]"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-stone-500 block">
                                URL Prefix
                              </span>
                              <input
                                type="text"
                                value={ov.slugPrefix}
                                onChange={(e) =>
                                  setDestKeywordOverrides((prev) => ({
                                    ...prev,
                                    [dest.slug]: {
                                      ...ov,
                                      slugPrefix: slugifyCitySegment(e.target.value),
                                    },
                                  }))
                                }
                                className="w-full mt-0.5 px-2 py-1 text-[11px] font-mono bg-white border border-stone-200 rounded-lg outline-none focus:border-[#9b0000]"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 3: Multi-Select Major Indian Cities */}
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-stone-900">
                    {generatorMode === 'city-hub' ? '2.' : '3.'} Select Indian Departure Cities (
                    <span className="tabular-nums">{selectedCitySlugs.length}</span> selected)
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    Each city comes preloaded with its Airport IATA code, major railway terminals &amp; highway corridor
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCitySlugs(allCities.map((c) => c.slug))}
                    className="px-2.5 py-1.5 rounded-lg bg-[#9b0000] hover:bg-[#7D0000] text-white text-[11px] font-bold cursor-pointer"
                  >
                    All India Main Cities ({allCities.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleSelectFilteredCities}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-black text-white text-[11px] font-bold cursor-pointer"
                  >
                    Select Filtered ({filteredCityPicker.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCitySlugs([])}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCustomCityForm(!showCustomCityForm)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FDF2F2] hover:bg-[#FCE5E5] text-[#9b0000] border border-[#F5C2C2] text-[11px] font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Custom City
                  </button>
                </div>
              </div>

              {/* Add Custom City Inline Form */}
              {showCustomCityForm && (
                <form
                  onSubmit={handleAddCustomCity}
                  className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 grid grid-cols-1 sm:grid-cols-4 gap-2"
                >
                  <input
                    type="text"
                    required
                    placeholder="City Name (e.g. Silchar)"
                    value={newCityName}
                    onChange={(e) => setNewCityName(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-lg outline-none focus:border-[#9b0000]"
                  />
                  <input
                    type="text"
                    placeholder="State (e.g. Assam)"
                    value={newCityState}
                    onChange={(e) => setNewCityState(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-lg outline-none focus:border-[#9b0000]"
                  />
                  <input
                    type="text"
                    placeholder="Airport Code (IXS)"
                    value={newCityAirportCode}
                    onChange={(e) => setNewCityAirportCode(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-lg outline-none focus:border-[#9b0000]"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="Railway Junction"
                      value={newCityRail}
                      onChange={(e) => setNewCityRail(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-lg outline-none focus:border-[#9b0000]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-[#9b0000] text-white text-xs font-bold rounded-lg cursor-pointer shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </form>
              )}

              {/* City Region Filters & Search */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: `All (${allCities.length})` },
                  { id: 'metros', label: 'Top 10 Metros' },
                  { id: 'North', label: 'North' },
                  { id: 'East', label: 'East' },
                  { id: 'West', label: 'West' },
                  { id: 'South', label: 'South' },
                  { id: 'Central', label: 'Central' },
                  { id: 'North-East', label: 'North-East' },
                ].map((rf) => (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => setCityRegionFilter(rf.id as CityFilterRegion)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      cityRegionFilter === rf.id
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {rf.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  placeholder="Filter cities by name, state or IATA code (e.g. Kolkata, CCU)..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
                {filteredCityPicker.map((city) => {
                  const checked = selectedCitySlugs.includes(city.slug);
                  return (
                    <label
                      key={city.slug}
                      className={`p-2.5 rounded-xl border cursor-pointer transition flex items-start gap-2 ${
                        checked
                          ? 'border-[#9b0000] bg-[#FDF2F2]/70'
                          : 'border-stone-200 bg-white hover:bg-stone-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCity(city.slug)}
                        className="w-3.5 h-3.5 mt-0.5 accent-[#9b0000] cursor-pointer"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-black text-stone-900 block truncate">
                          {city.name}
                        </span>
                        <span className="text-[10px] text-stone-500 block truncate">
                          {city.airportCode} · {city.state}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Bulk SEO Template & Live Preview */}
          <div className="xl:col-span-5 space-y-5">
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-black text-stone-900">
                  Bulk SEO Template &amp; Publishing
                </h3>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Click any variable token to copy, then customize how all generated pages rank on Google.
                </p>
              </div>

              {/* Token Chips */}
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATE_TOKENS.map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(tok);
                      showToast(`Copied template variable ${tok}`);
                    }}
                    className="px-2 py-1 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-800 font-mono text-[10px] font-bold transition cursor-pointer flex items-center gap-1"
                    title="Click to copy token"
                  >
                    <span>{tok}</span>
                    <Copy className="w-2.5 h-2.5 text-stone-400" />
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-stone-700 block mb-1">
                    Page H1 Headline Template
                  </label>
                  <input
                    type="text"
                    value={titleTemplate}
                    onChange={(e) => setTitleTemplate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-stone-700">
                      SEO Meta Title Template
                    </label>
                    <span className="text-[10px] font-bold text-stone-500 tabular-nums">
                      Preview: {previewDraft.seo.metaTitle.length}/60 chars
                    </span>
                  </div>
                  <input
                    type="text"
                    value={metaTitleTemplate}
                    onChange={(e) => setMetaTitleTemplate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-stone-700">
                      SEO Meta Description Template
                    </label>
                    <span className="text-[10px] font-bold text-stone-500 tabular-nums">
                      Preview: {previewDraft.seo.metaDescription.length}/155 chars
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={metaDescriptionTemplate}
                    onChange={(e) => setMetaDescriptionTemplate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-stone-700 block mb-1">
                    Focus Keyword Template
                  </label>
                  <input
                    type="text"
                    value={focusKeywordTemplate}
                    onChange={(e) => setFocusKeywordTemplate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                  />
                </div>

                <UniversalImageUploader
                  variant="compact"
                  folder="city-pages"
                  label="Optional Shared Social / Hero Image Override"
                  currentUrl={bulkOgImageOverride}
                  onImageSelected={(url) => setBulkOgImageOverride(url)}
                  buttonLabel="Upload OG Image"
                />

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-[11px] font-bold text-stone-700 block mb-1">
                      Initial Status
                    </label>
                    <select
                      value={bulkStatus}
                      onChange={(e) => setBulkStatus(e.target.value as 'published' | 'draft')}
                      className="w-full px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                    >
                      <option value="published">Published (Live + Sitemap)</option>
                      <option value="draft">Draft (Save for Review)</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2 pt-5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={overwriteExisting}
                      onChange={(e) => setOverwriteExisting(e.target.checked)}
                      className="w-4 h-4 accent-[#9b0000] cursor-pointer"
                    />
                    <span className="text-xs font-bold text-stone-700">
                      Overwrite existing slugs
                    </span>
                  </label>
                </div>
              </div>

              {/* Google SERP Preview */}
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-stone-500 block mb-1.5">
                  Live Google Search Preview ({previewDraft.cityName})
                </span>
                <div className="text-[11px] text-emerald-700 font-mono truncate">
                  https://holidayshunt.com/{previewDraft.slug}
                </div>
                <div className="text-sm font-bold text-blue-700 leading-snug">
                  {previewDraft.seo.metaTitle}
                </div>
                <div className="text-xs text-stone-600 leading-relaxed">
                  {previewDraft.seo.metaDescription}
                </div>
              </div>

              <button
                type="button"
                onClick={handleBulkGenerate}
                disabled={plannedPagesCount === 0}
                className="w-full py-3.5 px-4 rounded-xl bg-[#9b0000] hover:bg-[#7D0000] disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-black transition cursor-pointer flex items-center justify-center gap-2 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  Generate &amp; Save{' '}
                  <span className="tabular-nums">{plannedPagesCount}</span> City Landing Pages
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: MANAGE & BULK SEO ================= */}
      {subTab === 'manage' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manageSearch}
                onChange={(e) => setManageSearch(e.target.value)}
                placeholder="Search city, destination, URL slug, or keyword..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
              />
            </div>

            <select
              value={manageDestFilter}
              onChange={(e) => setManageDestFilter(e.target.value)}
              className="px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none"
            >
              <option value="all">All Destinations &amp; Hubs</option>
              <option value="hub">City Hub Pages Only</option>
              {destinationList.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={manageStatusFilter}
              onChange={(e) => setManageStatusFilter(e.target.value as any)}
              className="px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published Only</option>
              <option value="draft">Drafts Only</option>
            </select>
          </div>

          {/* Bulk Actions Toolbar */}
          {selectedPageIds.length > 0 && (
            <div className="bg-stone-900 text-white rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-bold">
                  <span className="tabular-nums font-black text-amber-400">
                    {selectedPageIds.length}
                  </span>{' '}
                  city pages selected for bulk actions
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleBulkApplySeoTemplates}
                    className="px-3 py-1.5 rounded-lg bg-[#9b0000] hover:bg-[#7D0000] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Bulk Apply SEO Templates</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowBulkImageBox(!showBulkImageBox)}
                    className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Bulk Set OG Image
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBulkPublishStatus('published')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Publish All
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBulkPublishStatus('draft')}
                    className="px-3 py-1.5 rounded-lg bg-stone-700 hover:bg-stone-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Set Draft
                  </button>

                  <button
                    type="button"
                    onClick={handleBulkDelete}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Delete Selected
                  </button>
                </div>
              </div>

              {showBulkImageBox && (
                <div className="bg-white text-stone-900 rounded-xl p-3 space-y-2">
                  <UniversalImageUploader
                    variant="compact"
                    folder="city-pages"
                    label="Select OG / Hero Image for Selected City Pages"
                    currentUrl={bulkModalImage}
                    onImageSelected={(url) => setBulkModalImage(url)}
                    buttonLabel="Upload / Pick R2"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBulkImageBox(false)}
                      className="px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyBulkImageToSelected}
                      disabled={!bulkModalImage.trim()}
                      className="px-3 py-1.5 rounded-lg bg-[#9b0000] disabled:bg-stone-300 text-white text-xs font-bold cursor-pointer"
                    >
                      Apply to {selectedPageIds.length} Pages
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Table */}
          {filteredPages.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
              <Globe className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="text-base font-black text-stone-900">No city landing pages found</h3>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Use the Bulk Generator Studio tab to create city landing pages across Kolkata, Delhi, Mumbai, and 30+ major Indian cities in one click.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('generator')}
                className="px-4 py-2 rounded-xl bg-[#9b0000] text-white text-xs font-bold cursor-pointer"
              >
                Open Bulk Generator Studio
              </button>
            </div>
          ) : (
            <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 text-[11px] font-black uppercase tracking-wider text-stone-500">
                      <th className="p-3.5 w-10">
                        <input
                          type="checkbox"
                          checked={
                            filteredPages.length > 0 &&
                            filteredPages.every((p) => selectedPageIds.includes(p.id))
                          }
                          onChange={toggleSelectAllFiltered}
                          aria-label="Select all filtered pages"
                          className="w-4 h-4 accent-[#9b0000] cursor-pointer"
                        />
                      </th>
                      <th className="p-3.5">Page Title &amp; Live URL</th>
                      <th className="p-3.5">City</th>
                      <th className="p-3.5">SEO Snippet Health</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-xs">
                    {filteredPages.map((page) => {
                      const isSelected = selectedPageIds.includes(page.id);
                      const titleLen = (page.seo?.metaTitle || '').length;
                      const descLen = (page.seo?.metaDescription || '').length;
                      return (
                        <tr key={page.id} className="hover:bg-stone-50/70 transition">
                          <td className="p-3.5 align-top">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() =>
                                setSelectedPageIds((prev) =>
                                  prev.includes(page.id)
                                    ? prev.filter((id) => id !== page.id)
                                    : [...prev, page.id]
                                )
                              }
                              aria-label={`Select ${page.title}`}
                              className="w-4 h-4 accent-[#9b0000] cursor-pointer"
                            />
                          </td>

                          <td className="p-3.5 align-top max-w-sm">
                            <div className="font-black text-stone-900">{page.title}</div>
                            <button
                              type="button"
                              onClick={() => navigateToCityPage(page.slug)}
                              className="text-[11px] font-mono text-[#9b0000] hover:underline flex items-center gap-1 mt-0.5 cursor-pointer text-left"
                            >
                              <span>/{page.slug}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </button>
                          </td>

                          <td className="p-3.5 align-top">
                            <div className="font-bold text-stone-800">{page.cityName}</div>
                            <div className="text-[11px] text-stone-500">
                              {page.destinationName || 'All Tours Hub'}
                            </div>
                          </td>

                          <td className="p-3.5 align-top space-y-1">
                            <div className="flex items-center gap-2 text-[11px] font-semibold tabular-nums">
                              <span
                                className={
                                  titleLen >= 35 && titleLen <= 65
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }
                              >
                                Title: {titleLen}ch
                              </span>
                              <span className="text-stone-300">·</span>
                              <span
                                className={
                                  descLen >= 100 && descLen <= 165
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }
                              >
                                Desc: {descLen}ch
                              </span>
                            </div>
                            <div className="text-[11px] text-stone-500 truncate max-w-xs">
                              KW: {page.seo?.focusKeyword || '—'}
                            </div>
                          </td>

                          <td className="p-3.5 align-top">
                            <button
                              type="button"
                              onClick={() =>
                                updateCityPage({
                                  ...page,
                                  status: page.status === 'published' ? 'draft' : 'published',
                                  seo: {
                                    ...page.seo,
                                    noIndex: page.status === 'published',
                                  },
                                  updatedAt: new Date().toISOString(),
                                })
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition cursor-pointer ${
                                page.status === 'published'
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                              }`}
                            >
                              {page.status === 'published' ? 'Published' : 'Draft'}
                            </button>
                          </td>

                          <td className="p-3.5 align-top text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => navigateToCityPage(page.slug)}
                                className="p-1.5 rounded-lg text-stone-600 hover:text-[#9b0000] hover:bg-stone-100 cursor-pointer"
                                title="Preview Live Page"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPage(page)}
                                className="p-1.5 rounded-lg text-stone-600 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                                title="Edit Content & SEO"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Delete "/${page.slug}"?`)) {
                                    deleteCityPage(page.id);
                                    setSelectedPageIds((prev) => prev.filter((id) => id !== page.id));
                                  }
                                }}
                                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Delete Page"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= EDIT SINGLE CITY PAGE & SEO MODAL ================= */}
      {editingPage && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-stone-200">
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#9b0000]">
                  /{editingPage.slug}
                </span>
                <h3 className="text-base font-black text-stone-900">
                  Edit City Page Content &amp; SEO
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingPage(null)}
                className="p-2 rounded-full hover:bg-stone-100 text-stone-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={editingPage.slug}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        slug: slugifyCitySegment(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 font-mono bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Status</label>
                  <select
                    value={editingPage.status}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        status: e.target.value as 'published' | 'draft',
                      })
                    }
                    className="w-full px-3 py-2 font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Page Headline (H1)</label>
                <input
                  type="text"
                  value={editingPage.title}
                  onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                  className="w-full px-3 py-2 font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Subtitle</label>
                <input
                  type="text"
                  value={editingPage.subtitle || ''}
                  onChange={(e) => setEditingPage({ ...editingPage, subtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">City Intro Content</label>
                <textarea
                  rows={3}
                  value={editingPage.introContent}
                  onChange={(e) => setEditingPage({ ...editingPage, introContent: e.target.value })}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">By Air Guidance</label>
                  <textarea
                    rows={3}
                    value={editingPage.howToReachByAir}
                    onChange={(e) =>
                      setEditingPage({ ...editingPage, howToReachByAir: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">By Train Guidance</label>
                  <textarea
                    rows={3}
                    value={editingPage.howToReachByTrain}
                    onChange={(e) =>
                      setEditingPage({ ...editingPage, howToReachByTrain: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                  />
                </div>
              </div>

              {/* SEO Fields */}
              <div className="pt-3 border-t border-stone-200 space-y-3">
                <h4 className="font-black text-stone-900 text-xs uppercase tracking-wider">
                  Search Engine &amp; Social SEO
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-stone-700 block mb-1">
                      Meta Title ({editingPage.seo.metaTitle.length}/60)
                    </label>
                    <input
                      type="text"
                      value={editingPage.seo.metaTitle}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          seo: { ...editingPage.seo, metaTitle: e.target.value, ogTitle: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-stone-700 block mb-1">Focus Keyword</label>
                    <input
                      type="text"
                      value={editingPage.seo.focusKeyword}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          seo: { ...editingPage.seo, focusKeyword: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">
                    Meta Description ({editingPage.seo.metaDescription.length}/155)
                  </label>
                  <textarea
                    rows={2}
                    value={editingPage.seo.metaDescription}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        seo: {
                          ...editingPage.seo,
                          metaDescription: e.target.value,
                          ogDescription: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                  />
                </div>

                <UniversalImageUploader
                  variant="compact"
                  folder="city-pages"
                  label="Hero & Social Share (OG) Image"
                  currentUrl={editingPage.seo.ogImage || editingPage.heroImage || ''}
                  onImageSelected={(url) =>
                    setEditingPage({
                      ...editingPage,
                      heroImage: url,
                      seo: { ...editingPage.seo, ogImage: url },
                    })
                  }
                  buttonLabel="Upload / Pick R2"
                />
              </div>

              {/* FAQs Editor */}
              <div className="pt-3 border-t border-stone-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-stone-900 text-xs uppercase tracking-wider">
                    City Page FAQs
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingPage({
                        ...editingPage,
                        faqs: [...(editingPage.faqs || []), { question: '', answer: '' }],
                      })
                    }
                    className="text-xs font-bold text-[#9b0000] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add FAQ
                  </button>
                </div>

                {(editingPage.faqs || []).map((faq, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Question"
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...editingPage.faqs];
                          next[idx] = { ...faq, question: e.target.value };
                          setEditingPage({ ...editingPage, faqs: next });
                        }}
                        className="flex-1 px-2.5 py-1.5 font-bold bg-white border border-stone-200 rounded-lg outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPage({
                            ...editingPage,
                            faqs: editingPage.faqs.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Answer"
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...editingPage.faqs];
                        next[idx] = { ...faq, answer: e.target.value };
                        setEditingPage({ ...editingPage, faqs: next });
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-stone-200 flex items-center justify-end gap-2.5 bg-stone-50">
              <button
                type="button"
                onClick={() => setEditingPage(null)}
                className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const updated: CityLandingPage = {
                    ...editingPage,
                    seo: {
                      ...editingPage.seo,
                      canonicalUrl: `https://holidayshunt.com/${editingPage.slug}`,
                      noIndex: editingPage.status === 'draft',
                    },
                    updatedAt: new Date().toISOString(),
                  };
                  updateCityPage(updated);
                  setEditingPage(null);
                  showToast(`Saved updates for /${updated.slug}`);
                }}
                className="px-5 py-2 rounded-xl bg-[#9b0000] hover:bg-[#7D0000] text-white text-xs font-black cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

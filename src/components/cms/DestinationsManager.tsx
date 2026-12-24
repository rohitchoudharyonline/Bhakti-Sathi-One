import React, { useEffect, useState } from 'react';
import { useTours } from '../../context/TourContext';
import { DestinationMeta, DestinationGuide, generateDestinationSeoIntroduction } from '../../data/destinationsData';
import { generateTouristDestinationSchema } from '../../utils/seoEngine';
import { resolveDisplayImage, handleImageError } from '../../utils/imageResolver';
import { MediaR2StorageManager } from './MediaR2StorageManager';
import { UniversalImageUploader } from './UniversalImageUploader';
import { CMSSEOEditor } from './CMSSEOEditor';
import { ImageDiagnosticModal } from './ImageDiagnosticModal';
import {
  MapPin,
  Plus,
  Search,
  Eye,
  Edit,
  Copy,
  Trash2,
  Image as ImageIcon,
  Sparkles,
  Globe,
  Compass,
  ArrowLeft,
  Check,
  Building,
  HelpCircle,
  ExternalLink,
  Activity,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';

export const DestinationsManager: React.FC = () => {
  const {
    destinations,
    mediaAssets,
    addDestination,
    updateDestination,
    deleteDestination,
    duplicateDestination,
    navigateToDestination,
    agencySettings,
  } = useTours();

  const [activeTab, setActiveTab] = useState<'list' | 'editor'>('list');
  const [editingDest, setEditingDest] = useState<DestinationMeta | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | 'domestic' | 'international'>('all');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [editorSubTab, setEditorSubTab] = useState<'basic' | 'seo' | 'schema'>('basic');
  const [diagnosticTarget, setDiagnosticTarget] = useState<{ url: string; title: string } | null>(null);
  const [syncNotice, setSyncNotice] = useState<{ kind: 'ok' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const onOk = (e: Event) => {
      const detail = (e as CustomEvent<{ area?: string; name?: string }>).detail;
      if (detail?.area !== 'destinations') return;
      setSyncNotice({
        kind: 'ok',
        message: `Saved "${detail.name || 'Destination'}" to the live website.`,
      });
    };
    const onErr = (e: Event) => {
      const detail = (e as CustomEvent<{ area?: string; name?: string; message?: string }>).detail;
      if (detail?.area !== 'destinations') return;
      setSyncNotice({
        kind: 'error',
        message: detail.message || 'Could not save destination to the server. Please retry before refreshing.',
      });
    };
    window.addEventListener('holidayshunt_sync_ok', onOk);
    window.addEventListener('holidayshunt_sync_error', onErr);
    return () => {
      window.removeEventListener('holidayshunt_sync_ok', onOk);
      window.removeEventListener('holidayshunt_sync_error', onErr);
    };
  }, []);

  // Form State
  const [formData, setFormData] = useState<DestinationMeta>({
    id: '',
    slug: '',
    name: '',
    displayName: '',
    state: 'India',
    isInternational: false,
    tagline: '',
    heroImage: '',
    guideTitle: '',
    weatherInfo: '15°C - 25°C',
    bestSeason: 'Year-Round',
    startingPrice: 12999,
    popularCities: ['City Center', 'Old Town', 'Valley Point'],
    tourPackagesDescription: '',
    tourPackageFaqs: [],
    categoryFilters: [
      { id: 'all', label: 'All Packages', iconName: 'Compass' },
      { id: 'family', label: 'Family & Hills', iconName: 'Hotel' },
      { id: 'honeymoon', label: 'Honeymoon Special', iconName: 'Sparkles' },
    ],
    guide: {
      overview: 'Comprehensive travel overview describing this breathtaking mountain destination...',
      bestTimeToVisit: 'September to May for pleasant climate and scenic vistas.',
      idealDuration: '4 to 6 Days',
      nearestAirport: 'Domestic Airport (30 KM)',
      nearestRailway: 'Central Railway Junction (45 KM)',
      topAttractions: [
        {
          name: 'Scenic Valley Viewpoint',
          description: 'Panoramic mountain vistas and pine-covered ridges.',
          image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
          badge: 'Must Visit',
        },
      ],
      thingsToDo: [
        'Scenic nature walks and pine trail trekking',
        'Traditional handicraft and souvenir shopping',
        'Local tea tasting and authentic culinary experience',
      ],
      localCuisine: [
        { dish: 'Traditional Thali', description: 'Authentic regional feast with fragrant spices.' },
      ],
      travelTips: [
        'Carry warm layer jackets even in summer months.',
        'Book verified cabs and certified hotels in advance.',
      ],
      faqs: [
        {
          question: 'What is the best time to visit?',
          answer: 'The weather remains pleasant from March to October, while winter brings heavy snow.',
        },
      ],
    },
  });

  const handleStartCreate = () => {
    setEditingDest(null);
    setFormData({
      id: '',
      slug: '',
      name: '',
      displayName: '',
      state: 'India',
      destinationType: 'regular',
      isInternational: false,
      tagline: '',
      heroImage: '',
      guideTitle: '',
      weatherInfo: '18°C - 28°C',
      bestSeason: 'Year-Round',
      startingPrice: 14999,
      popularCities: ['City Center', 'Valley Point', 'Snow Peak'],
      tourPackagesDescription: '',
      tourPackageFaqs: [],
      categoryFilters: [
        { id: 'all', label: 'All Packages', iconName: 'Compass' },
        { id: 'family', label: 'Family & Hills', iconName: 'Hotel' },
      ],
      guide: {
        overview: 'Comprehensive travel overview describing this mountain destination...',
        bestTimeToVisit: 'September to May for pleasant climate.',
        idealDuration: '5 to 7 Days',
        nearestAirport: 'Nearest Domestic Airport',
        nearestRailway: 'Nearest Major Railway Station',
        topAttractions: [
          {
            name: 'Scenic Mountain Pass',
            description: 'Stunning alpine meadows and glacier points.',
            image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
            badge: 'Top Rated',
          },
        ],
        thingsToDo: ['Nature trails', 'Local shopping', 'Scenic driving'],
        localCuisine: [{ dish: 'Local Specialties', description: 'Freshly prepared traditional delights.' }],
        travelTips: ['Carry photo IDs', 'Pre-book verified chauffeurs'],
        faqs: [
          {
            question: 'Is it safe for families and children?',
            answer: 'Yes, fully secure with dedicated chauffeur services and inspected hotel properties.',
          },
        ],
      },
    });
    setActiveTab('editor');
    setEditorSubTab('basic');
  };

  const handleStartEdit = (dest: DestinationMeta) => {
    setEditingDest(dest);
    const cloned = JSON.parse(JSON.stringify(dest)) as DestinationMeta;
    cloned.isInternational = Boolean(cloned.isInternational);
    cloned.tourPackageFaqs = cloned.tourPackageFaqs || cloned.guide?.faqs || [];
    setFormData(cloned);
    setActiveTab('editor');
    setEditorSubTab('basic');
  };

  const handleSaveDestination = () => {
    const cleanSlug =
      formData.slug.trim() ||
      formData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');

    const finalDest: DestinationMeta = {
      ...formData,
      isInternational: Boolean(formData.isInternational),
      slug: cleanSlug,
      id: cleanSlug,
      displayName: formData.name,
      guideTitle: formData.guideTitle || `${formData.name} Travel Guide`,
      tourPackagesDescription: formData.tourPackagesDescription?.trim() || generateDestinationSeoIntroduction(formData),
    };

    if (editingDest) {
      updateDestination(finalDest);
    } else {
      addDestination(finalDest);
    }

    setActiveTab('list');
  };

  const destinationList: DestinationMeta[] = Object.values(destinations) as DestinationMeta[];
  const domesticCount = destinationList.filter((d) => !d.isInternational).length;
  const internationalCount = destinationList.filter((d) => Boolean(d.isInternational)).length;
  const filteredDestinations = destinationList.filter((d) => {
    if (regionFilter === 'domestic' && d.isInternational) return false;
    if (regionFilter === 'international' && !d.isInternational) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        d.name.toLowerCase().includes(q) ||
        d.state.toLowerCase().includes(q) ||
        d.tagline.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const liveSchema = generateTouristDestinationSchema(formData, agencySettings);

  const handleToggleSelectAll = () => {
    if (selectedSlugs.length === filteredDestinations.length && filteredDestinations.length > 0) {
      setSelectedSlugs([]);
    } else {
      setSelectedSlugs(filteredDestinations.map((d) => d.slug));
    }
  };

  const handleToggleSelect = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const handleBulkDelete = () => {
    if (selectedSlugs.length === 0) return;
    if (
      window.confirm(
        `Are you sure you want to delete ${selectedSlugs.length} selected destination(s)? This action cannot be undone.`
      )
    ) {
      selectedSlugs.forEach((slug) => deleteDestination(slug));
      setSelectedSlugs([]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-black flex items-center gap-2">
            <Compass className="w-5 h-5 text-amber-500" />
            Destinations Manager
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Create and edit destination portals, sightseeing guides, FAQs, and Google Schema.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.open('/destinations', '_blank')}
            className="flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 rounded-xl text-xs font-semibold text-stone-800 transition cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>View Live Destinations Hub</span>
            <ExternalLink className="w-3 h-3 text-stone-400" />
          </button>

          <button
            onClick={handleStartCreate}
            className="flex items-center gap-1.5 px-4 py-2 bg-black hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Destination</span>
          </button>
        </div>
      </div>

      {syncNotice && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
            syncNotice.kind === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {syncNotice.kind === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{syncNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* VIEW 1: DESTINATIONS LIST */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search destinations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { key: 'all', label: 'All', count: destinationList.length },
                    { key: 'domestic', label: 'Domestic', count: domesticCount },
                    { key: 'international', label: 'International', count: internationalCount },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setRegionFilter(item.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer tabular-nums ${
                      regionFilter === item.key
                        ? 'bg-black text-white'
                        : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                    }`}
                  >
                    {item.label} ({item.count})
                  </button>
                ))}
              </div>
            </div>

            {filteredDestinations.length > 0 && (
              <div className="flex items-center gap-3 text-xs">
                <label className="flex items-center gap-2 font-bold text-stone-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={
                      selectedSlugs.length === filteredDestinations.length &&
                      filteredDestinations.length > 0
                    }
                    onChange={handleToggleSelectAll}
                    className="w-4 h-4 rounded border-stone-300 text-black focus:ring-black cursor-pointer"
                  />
                  <span>Select All ({filteredDestinations.length})</span>
                </label>

                {selectedSlugs.length > 0 && (
                  <div className="flex items-center gap-2 animate-fade-in">
                    <span className="font-extrabold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                      {selectedSlugs.length} Selected
                    </span>
                    <button
                      type="button"
                      onClick={handleBulkDelete}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Selected ({selectedSlugs.length})</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDestinations.map((dest) => (
              <div
                key={dest.slug}
                className={`bg-white border rounded-2xl overflow-hidden shadow-xs hover:border-black transition flex flex-col justify-between group relative ${
                  selectedSlugs.includes(dest.slug)
                    ? 'border-black ring-2 ring-black/20 bg-stone-50'
                    : 'border-stone-200'
                }`}
              >
                <div>
                  <div className="aspect-16/9 relative overflow-hidden bg-stone-100">
                    {/* Checkbox overlay */}
                    <div className="absolute top-2 left-2 z-20">
                      <input
                        type="checkbox"
                        checked={selectedSlugs.includes(dest.slug)}
                        onChange={() => handleToggleSelect(dest.slug)}
                        className="w-5 h-5 rounded border-2 border-white shadow-md text-black focus:ring-black cursor-pointer bg-black/40"
                      />
                    </div>

                    <img
                      src={resolveDisplayImage(dest.heroImage, mediaAssets)}
                      alt={dest.name}
                      onError={(e) => handleImageError(e, dest.heroImage, mediaAssets)}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-2 right-2 px-2.5 py-1 bg-black/75 text-white text-[10px] font-bold rounded-lg uppercase tracking-wider backdrop-blur-xs">
                      {dest.state}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-bold text-black leading-snug">{dest.name}</h3>
                      <span className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${dest.isInternational ? 'text-[#9b0000]' : 'text-stone-400'}`}>
                        {dest.isInternational ? 'International' : 'Domestic'}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">{dest.tagline}</p>
                    
                    <div className="pt-2 flex flex-wrap gap-1">
                      {dest.popularCities?.slice(0, 4).map((city, idx) => (
                        <span key={idx} className="px-2 py-0.5 bg-stone-100 rounded text-[10px] text-stone-600 font-medium">
                          {city}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-1">
                  <button
                    onClick={() => navigateToDestination(dest.slug)}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-white border border-stone-200 hover:border-black rounded-lg text-xs font-bold text-stone-800 transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Live Page</span>
                  </button>

                  <button
                    onClick={() => handleStartEdit(dest)}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-black hover:bg-stone-800 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit Guide</span>
                  </button>

                  <button
                    onClick={() => setDiagnosticTarget({ url: dest.heroImage || '', title: `Image Diagnostics: ${dest.name}` })}
                    className="p-1.5 hover:bg-[#FDF2F2] text-[#9b0000] rounded-lg transition cursor-pointer"
                    title="Inspect Image Diagnostics"
                  >
                    <Activity className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => duplicateDestination(dest.slug)}
                    className="p-1.5 hover:bg-stone-200 rounded-lg text-stone-600 transition cursor-pointer"
                    title="Duplicate Destination"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => deleteDestination(dest.slug)}
                    className="p-1.5 hover:bg-rose-50 text-stone-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                    title="Delete Destination"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 2: DESTINATION EDITOR */}
      {activeTab === 'editor' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-stone-50 p-4 rounded-2xl border border-stone-200">
            <button
              onClick={() => setActiveTab('list')}
              className="flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-black transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Destinations</span>
            </button>

            <button
              onClick={handleSaveDestination}
              className="px-5 py-2 bg-black hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
            >
              {editingDest ? 'Update Destination' : 'Save Destination'}
            </button>
          </div>

          {/* Subtabs */}
          <div className="flex items-center gap-2 border-b border-stone-200 pb-2">
            <button
              onClick={() => setEditorSubTab('basic')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                editorSubTab === 'basic' ? 'bg-black text-white' : 'bg-stone-100 text-stone-700'
              }`}
            >
              Basic Info & Hero
            </button>
            <button
              onClick={() => setEditorSubTab('seo')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                editorSubTab === 'seo' ? 'bg-black text-white' : 'bg-stone-100 text-stone-700'
              }`}
            >
              SEO Meta Tags
            </button>
            <button
              onClick={() => setEditorSubTab('schema')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                editorSubTab === 'schema' ? 'bg-black text-white' : 'bg-stone-100 text-stone-700'
              }`}
            >
              Google Schema (JSON-LD)
            </button>
          </div>

          {/* SUB-TAB 1: BASIC INFO */}
          {editorSubTab === 'basic' && (
            <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Destination Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Kashmir"
                    value={formData.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({
                        ...formData,
                        name: val,
                        slug: formData.slug || val.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                        displayName: val,
                      });
                    }}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">URL Slug (e.g. jammu-and-kashmir)</label>
                  <input
                    type="text"
                    placeholder="kashmir"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none font-mono"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block font-bold text-stone-700 mb-1">Destination Section</label>
                  <select
                    value={formData.isInternational ? 'international' : 'domestic'}
                    onChange={(e) => {
                      const nextIsInternational = e.target.value === 'international';
                      setFormData({
                        ...formData,
                        isInternational: nextIsInternational,
                        state:
                          nextIsInternational && formData.state === 'India'
                            ? ''
                            : !nextIsInternational && !formData.state
                            ? 'India'
                            : formData.state,
                      });
                    }}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  >
                    <option value="domestic">Domestic (India)</option>
                    <option value="international">International</option>
                  </select>
                </div>

                <div className="md:col-span-1">
                  <label className="block font-bold text-stone-700 mb-1">
                    {formData.isInternational ? 'Country / Region' : 'State / Union Territory'}
                  </label>
                  <input
                    type="text"
                    placeholder={formData.isInternational ? 'e.g. UAE, Thailand, Bali, Singapore' : 'Jammu & Kashmir / Himachal Pradesh'}
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-stone-700 mb-1">Destination Type</label>
                  <select
                    value={formData.destinationType || 'regular'}
                    onChange={(e) => setFormData({ ...formData, destinationType: e.target.value as 'regular' | 'temple' })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none"
                  >
                    <option value="regular">Regular Destination</option>
                    <option value="temple">Temple Destination</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1 text-xs">Tagline / Catchphrase</label>
                <input
                  type="text"
                  placeholder="Snow-capped peaks, shikara cruise on Dal Lake, and pine valleys..."
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1 text-xs">Short Destination Introduction</label>
                <textarea
                  rows={3}
                  placeholder="Leave blank to auto-generate a destination-specific SEO introduction from the destination name, cities and highlights."
                  value={formData.tourPackagesDescription || ''}
                  onChange={(e) => setFormData({ ...formData, tourPackagesDescription: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:bg-white focus:outline-none leading-relaxed"
                />
                <p className="text-[10px] text-stone-500 mt-1.5">If left blank, a unique introduction is generated automatically for this destination and saved with it. You can edit the generated copy anytime.</p>
              </div>

              {/* Hero Image */}
              <div className="space-y-2">
                <UniversalImageUploader
                  label="Hero Banner Photo (Auto-compressed to R2)"
                  description="Upload destination hero banner. Choose width (700, 800, 1000, 1200, 1600px) & format (WebP, PNG, JPG, GIF). Shows exact compression reduction."
                  folder="destinations"
                  defaultWidth={1600}
                  defaultFormat="webp"
                  currentUrl={formData.heroImage}
                  onImageSelected={(url) => setFormData({ ...formData, heroImage: url })}
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-stone-500 font-medium">Or pick from existing cloud assets:</span>
                  <button
                    type="button"
                    onClick={() => setShowMediaModal(true)}
                    className="text-xs text-black font-bold hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Open R2 Media Library</span>
                  </button>
                </div>
              </div>

              {/* Popular Cities */}
              <div>
                <label className="block font-bold text-stone-700 mb-1 text-xs">
                  Popular Hubs & Cities (Comma Separated)
                </label>
                <input
                  type="text"
                  value={formData.popularCities?.join(', ')}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      popularCities: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Srinagar, Gulmarg, Pahalgam, Sonmarg"
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* SUB-TAB: SEO META TAGS */}
          {editorSubTab === 'seo' && (
            <CMSSEOEditor
              type="destination"
              itemName={formData.name}
              extraData={{
                state: formData.state,
                tagline: formData.tagline,
              }}
              seoMetaTitle={formData.seoMetaTitle}
              seoMetaDescription={formData.seoMetaDescription}
              seoKeywords={formData.seoKeywords}
              canonicalUrl={formData.canonicalUrl}
              ogTitle={formData.ogTitle}
              ogDescription={formData.ogDescription}
              ogImage={formData.ogImage}
              defaultFallbackImage={formData.heroImage}
              onChange={(field, val) => setFormData({ ...formData, [field]: val })}
              onApplyAll={(data) => setFormData({ ...formData, ...data })}
            />
          )}

          {/* SUB-TAB 5: SCHEMA */}
          {editorSubTab === 'schema' && (
            <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
              <h4 className="text-sm font-bold text-black">TouristDestination Schema (JSON-LD)</h4>
              <pre className="p-4 bg-stone-900 text-stone-100 rounded-xl text-[11px] font-mono overflow-x-auto max-h-96">
                {JSON.stringify(liveSchema, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* R2 Media Selector Modal */}
      {showMediaModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="text-base font-bold text-black flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-500" />
                Select Photo from Cloudflare R2 Library
              </h3>
              <button
                onClick={() => setShowMediaModal(false)}
                className="text-stone-400 hover:text-black font-bold"
              >
                ✕
              </button>
            </div>

            <MediaR2StorageManager
              onSelectMedia={(url) => {
                setFormData({
                  ...formData,
                  heroImage: url,
                });
                setShowMediaModal(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Image Diagnostic Telemetry Inspector Modal */}
      <ImageDiagnosticModal
        isOpen={Boolean(diagnosticTarget)}
        onClose={() => setDiagnosticTarget(null)}
        imageUrl={diagnosticTarget?.url}
        title={diagnosticTarget?.title || 'Destination Image Diagnostics'}
      />
    </div>
  );
};

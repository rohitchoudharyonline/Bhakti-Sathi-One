import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useTours } from '../../context/TourContext';
import { syncCityPagesToServer } from '../../services/contentSyncService';
import { CityLandingPage } from '../../types/cms';
import { DestinationMeta } from '../../data/destinationsData';
import {
  ALL_INDIAN_STATES,
  INDIAN_CITIES_ONLY,
  INDIAN_LOCALITIES_ONLY,
  INDIAN_MAJOR_CITIES,
  KOLKATA_LOCAL_AREAS,
  IndianMajorCity,
  applyCitySeoTemplate,
  buildCityLandingPageSlug,
  buildTourDisplayLabel,
  clampSeoLength,
  computeStartingPriceForCityPage,
  createCustomIndianCity,
  generateCityLandingPageDraft,
  generateTourCityLandingPageDraft,
  generateUniqueSeoSnippetForCity,
  generateUniqueTourSeoSnippetForCity,
  isRateFaqQuestion,
  normalizeIndianStateName,
  slugifyCitySegment,
  stripRatesFromText,
  textContainsRate,
} from '../../data/indianCitiesData';
import { UniversalImageUploader } from './UniversalImageUploader';
import { resolveDisplayImage, handleImageError } from '../../utils/imageResolver';

const MANAGE_PAGE_SIZE = 50;

type GeneratorMode = 'destination-city' | 'tour-city' | 'city-hub' | 'both';
type CityFilterRegion =
  | 'all'
  | 'metros'
  | 'cities-only'
  | 'localities-only'
  | 'kolkata-areas'
  | 'North'
  | 'East'
  | 'West'
  | 'South'
  | 'Central'
  | 'North-East';

const TEMPLATE_TOKENS = [
  '{tour}',
  '{duration}',
  '{destination}',
  '{city}',
  '{state}',
  '{region}',
  '{bestSeason}',
  '{airport}',
  '{airportCode}',
  '{railway}',
  '{agency}',
];

export const CitySeoPagesManager: React.FC = () => {
  const {
    cityPages,
    destinations,
    addDestination,
    packages,
    mediaAssets,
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
  const [citySyncStatus, setCitySyncStatus] = useState<{
    state: 'idle' | 'uploading' | 'done' | 'error';
    uploaded?: number;
    total?: number;
    error?: string;
  }>({ state: 'idle' });

  useEffect(() => {
    const onCitySync = (e: Event) => {
      const detail = (e as CustomEvent<{
        state: 'uploading' | 'done' | 'error';
        uploaded?: number;
        total?: number;
        error?: string;
      }>).detail;
      if (!detail?.state) return;
      setCitySyncStatus(detail);
      if (detail.state === 'done') {
        setTimeout(() => {
          setCitySyncStatus((prev) => (prev.state === 'done' ? { state: 'idle' } : prev));
        }, 5000);
      }
    };
    window.addEventListener('holidayshunt_city_sync_status', onCitySync);
    return () => window.removeEventListener('holidayshunt_city_sync_status', onCitySync);
  }, []);

  const destinationList = useMemo(
    () => Object.values(destinations || {}) as DestinationMeta[],
    [destinations]
  );

  // Surface ONLY main destinations (never sub-cities) used in Tour Packages that haven't been created in Destinations Manager yet.
  // For example: "Bangkok" / "Pattaya" / "Phuket" -> "Thailand"; "Srinagar" / "Katra" -> "Jammu & Kashmir"; "Dalhousie" -> "Himachal Pradesh".
  const missingTourDestinations = useMemo(() => {
    const existingKeys = new Set<string>();
    const existingMainSlugs = new Set<string>();
    destinationList.forEach((d) => {
      const dSlug = d.slug.toLowerCase();
      existingKeys.add(dSlug);
      existingKeys.add(d.name.toLowerCase());
      existingKeys.add(slugifyCitySegment(d.name));
      if (dSlug.includes('kashmir')) existingMainSlugs.add('jammu-kashmir');
      if (dSlug.includes('himachal')) existingMainSlugs.add('himachal-pradesh');
      if (dSlug.includes('uttarakhand') || dSlug.includes('uttaranchal')) existingMainSlugs.add('uttarakhand');
      if (dSlug.includes('andaman')) existingMainSlugs.add('andaman');
      if (dSlug.includes('dubai') || dSlug.includes('uae') || dSlug.includes('united-arab-emirates')) existingMainSlugs.add('dubai');
      if (dSlug.includes('thailand')) existingMainSlugs.add('thailand');
      if (dSlug.includes('bali')) existingMainSlugs.add('bali');
      if (dSlug.includes('sri-lanka') || dSlug.includes('srilanka')) existingMainSlugs.add('sri-lanka');
      if (dSlug.includes('nepal')) existingMainSlugs.add('nepal');
      if (dSlug.includes('bhutan')) existingMainSlugs.add('bhutan');
      if (dSlug.includes('vietnam')) existingMainSlugs.add('vietnam');
      if (dSlug.includes('malaysia')) existingMainSlugs.add('malaysia');
      if (dSlug.includes('singapore')) existingMainSlugs.add('singapore');
      if (dSlug.includes('maldives')) existingMainSlugs.add('maldives');
      if (dSlug.includes('ladakh') || dSlug.includes('leh')) existingMainSlugs.add('ladakh');
      if (dSlug.includes('rajasthan')) existingMainSlugs.add('rajasthan');
      if (dSlug.includes('kerala')) existingMainSlugs.add('kerala');
      if (dSlug.includes('goa')) existingMainSlugs.add('goa');
      if (dSlug.includes('sikkim')) existingMainSlugs.add('sikkim');
      if (dSlug.includes('darjeeling')) existingMainSlugs.add('darjeeling');
    });

    type MainDestDef = { name: string; slug: string; isInternational: boolean; aliases: string[] };
    const MAIN_DESTINATIONS: MainDestDef[] = [
      // International Main Destinations
      { name: 'Thailand', slug: 'thailand', isInternational: true, aliases: ['thailand', 'bangkok', 'pattaya', 'phuket', 'krabi', 'koh samui', 'koh-samui', 'chiang mai', 'chiang-mai', 'ayutthaya', 'hua hin', 'phi phi', 'coral island'] },
      { name: 'Dubai', slug: 'dubai', isInternational: true, aliases: ['dubai', 'uae', 'united arab emirates', 'abu dhabi', 'abu-dhabi', 'sharjah', 'ras al khaimah', 'ajman', 'fujairah'] },
      { name: 'Bali', slug: 'bali', isInternational: true, aliases: ['bali', 'indonesia', 'ubud', 'seminyak', 'kuta', 'canggu', 'nusa dua', 'nusa penida', 'gili', 'uluwatu'] },
      { name: 'Singapore', slug: 'singapore', isInternational: true, aliases: ['singapore', 'sentosa'] },
      { name: 'Malaysia', slug: 'malaysia', isInternational: true, aliases: ['malaysia', 'kuala lumpur', 'kuala-lumpur', 'langkawi', 'penang', 'genting', 'cameron highlands'] },
      { name: 'Maldives', slug: 'maldives', isInternational: true, aliases: ['maldives', 'male', 'maafushi', 'hulhumale'] },
      { name: 'Vietnam', slug: 'vietnam', isInternational: true, aliases: ['vietnam', 'hanoi', 'ho chi minh', 'da nang', 'ha long', 'halong', 'phu quoc', 'nha trang', 'sapa', 'hoi an'] },
      { name: 'Sri Lanka', slug: 'sri-lanka', isInternational: true, aliases: ['sri lanka', 'sri-lanka', 'srilanka', 'colombo', 'kandy', 'bentota', 'nuwara eliya', 'galle', 'ella', 'mirissa', 'sigiriya'] },
      { name: 'Nepal', slug: 'nepal', isInternational: true, aliases: ['nepal', 'kathmandu', 'pokhara', 'chitwan', 'nagarkot', 'lumbini', 'janakpur', 'muktinath'] },
      { name: 'Bhutan', slug: 'bhutan', isInternational: true, aliases: ['bhutan', 'thimphu', 'paro', 'punakha', 'phuentsholing'] },
      { name: 'Azerbaijan', slug: 'azerbaijan', isInternational: true, aliases: ['azerbaijan', 'baku', 'gabala', 'shahdag'] },
      { name: 'Georgia', slug: 'georgia', isInternational: true, aliases: ['georgia', 'tbilisi', 'batumi', 'kazbegi'] },
      { name: 'Kazakhstan', slug: 'kazakhstan', isInternational: true, aliases: ['kazakhstan', 'almaty', 'astana'] },
      { name: 'Uzbekistan', slug: 'uzbekistan', isInternational: true, aliases: ['uzbekistan', 'tashkent', 'samarkand', 'bukhara'] },
      { name: 'Turkey', slug: 'turkey', isInternational: true, aliases: ['turkey', 'turkiye', 'istanbul', 'cappadocia', 'antalya', 'pamukkale'] },
      { name: 'Switzerland', slug: 'switzerland', isInternational: true, aliases: ['switzerland', 'zurich', 'lucerne', 'interlaken', 'geneva', 'zermatt'] },
      { name: 'France', slug: 'france', isInternational: true, aliases: ['france', 'paris', 'nice', 'lyon'] },
      { name: 'Italy', slug: 'italy', isInternational: true, aliases: ['italy', 'rome', 'venice', 'milan', 'florence'] },
      { name: 'Europe', slug: 'europe', isInternational: true, aliases: ['europe'] },
      { name: 'Japan', slug: 'japan', isInternational: true, aliases: ['japan', 'tokyo', 'osaka', 'kyoto'] },
      { name: 'South Korea', slug: 'south-korea', isInternational: true, aliases: ['south korea', 'korea', 'seoul', 'busan', 'jeju'] },
      { name: 'Australia', slug: 'australia', isInternational: true, aliases: ['australia', 'sydney', 'melbourne', 'gold coast'] },
      { name: 'Egypt', slug: 'egypt', isInternational: true, aliases: ['egypt', 'cairo', 'sharm el sheikh', 'luxor', 'hurghada'] },
      { name: 'Mauritius', slug: 'mauritius', isInternational: true, aliases: ['mauritius', 'port louis'] },
      { name: 'Oman', slug: 'oman', isInternational: true, aliases: ['oman', 'muscat', 'salalah'] },

      // Domestic Indian Main Destinations
      { name: 'Jammu & Kashmir', slug: 'jammu-kashmir', isInternational: false, aliases: ['jammu & kashmir', 'jammu and kashmir', 'jammu-kashmir', 'kashmir', 'srinagar', 'katra', 'gulmarg', 'pahalgam', 'sonamarg', 'jammu', 'patnitop', 'vaishno devi', 'vaishno-devi', 'shiv khori', 'yusmarg', 'doodhpathri', 'gurez', 'bhaderwah'] },
      { name: 'Himachal Pradesh', slug: 'himachal-pradesh', isInternational: false, aliases: ['himachal pradesh', 'himachal-pradesh', 'himachal', 'shimla', 'manali', 'dharamshala', 'dalhousie', 'kasol', 'kullu', 'spiti', 'kaza', 'mcleodganj', 'mcleod ganj', 'chamba', 'khajjiar', 'kinnaur', 'kufri', 'rohtang', 'bir billing', 'tirthan'] },
      { name: 'Ladakh', slug: 'ladakh', isInternational: false, aliases: ['ladakh', 'leh', 'leh ladakh', 'nubra', 'pangong', 'kargil', 'zanskar', 'tso moriri', 'drass'] },
      { name: 'Uttarakhand', slug: 'uttarakhand', isInternational: false, aliases: ['uttarakhand', 'uttaranchal', 'nainital', 'mussoorie', 'rishikesh', 'haridwar', 'dehradun', 'jim corbett', 'corbett', 'kedarnath', 'badrinath', 'gangotri', 'yamunotri', 'auli', 'chopta', 'ranikhet', 'almora', 'binsar', 'kausani', 'char dham', 'chardham', 'do dham'] },
      { name: 'Rajasthan', slug: 'rajasthan', isInternational: false, aliases: ['rajasthan', 'jaipur', 'udaipur', 'jodhpur', 'jaisalmer', 'pushkar', 'ajmer', 'mount abu', 'ranthambore', 'bikaner', 'chittorgarh'] },
      { name: 'Kerala', slug: 'kerala', isInternational: false, aliases: ['kerala', 'munnar', 'alleppey', 'alappuzha', 'kochi', 'cochin', 'thekkady', 'kovalam', 'wayanad', 'kumarakom', 'varkala', 'trivandrum', 'thiruvananthapuram'] },
      { name: 'Goa', slug: 'goa', isInternational: false, aliases: ['goa', 'north goa', 'south goa', 'panaji', 'calangute', 'baga', 'candolim', 'anjuna'] },
      { name: 'Sikkim', slug: 'sikkim', isInternational: false, aliases: ['sikkim', 'gangtok', 'lachung', 'lachen', 'pelling', 'ravangla', 'namchi', 'zuluk'] },
      { name: 'Darjeeling', slug: 'darjeeling', isInternational: false, aliases: ['darjeeling', 'kalimpong', 'kurseong', 'mirik'] },
      { name: 'Meghalaya', slug: 'meghalaya', isInternational: false, aliases: ['meghalaya', 'shillong', 'cherrapunji', 'sohra', 'dawki', 'mawlynnong'] },
      { name: 'Assam', slug: 'assam', isInternational: false, aliases: ['assam', 'guwahati', 'kaziranga', 'majuli', 'kamakhya'] },
      { name: 'Arunachal Pradesh', slug: 'arunachal-pradesh', isInternational: false, aliases: ['arunachal pradesh', 'arunachal', 'tawang', 'dirang', 'bomdila'] },
      { name: 'Andaman', slug: 'andaman', isInternational: false, aliases: ['andaman', 'andaman & nicobar', 'port blair', 'havelock', 'neil island', 'swaraj dweep', 'shaheed dweep', 'baratang', 'diglipur'] },
      { name: 'Tamil Nadu', slug: 'tamil-nadu', isInternational: false, aliases: ['tamil nadu', 'ooty', 'kodaikanal', 'coonoor', 'rameswaram', 'kanyakumari', 'madurai', 'chennai', 'mahabalipuram'] },
      { name: 'Karnataka', slug: 'karnataka', isInternational: false, aliases: ['karnataka', 'coorg', 'mysore', 'mysuru', 'hampi', 'chikmagalur', 'gokarna', 'kabini', 'bengaluru', 'bangalore'] },
      { name: 'Maharashtra', slug: 'maharashtra', isInternational: false, aliases: ['maharashtra', 'shirdi', 'mahabaleshwar', 'lonavala', 'khandala', 'alibaug', 'mumbai', 'pune', 'aurangabad', 'ajanta', 'ellora', 'nashik'] },
      { name: 'Uttar Pradesh', slug: 'uttar-pradesh', isInternational: false, aliases: ['uttar pradesh', 'varanasi', 'ayodhya', 'prayagraj', 'agra', 'mathura', 'vrindavan', 'lucknow', 'kashi'] },
      { name: 'Gujarat', slug: 'gujarat', isInternational: false, aliases: ['gujarat', 'dwarka', 'somnath', 'gir', 'sasan gir', 'rann of kutch', 'kutch', 'bhuj', 'ahmedabad', 'statue of unity', 'kevadia'] },
      { name: 'Madhya Pradesh', slug: 'madhya-pradesh', isInternational: false, aliases: ['madhya pradesh', 'ujjain', 'omkareshwar', 'indore', 'bhopal', 'khajuraho', 'pachmarhi', 'kanha', 'bandhavgarh', 'pench'] },
      { name: 'Odisha', slug: 'odisha', isInternational: false, aliases: ['odisha', 'orissa', 'puri', 'konark', 'bhubaneswar', 'chilika', 'daringbadi'] },
      { name: 'Andhra Pradesh', slug: 'andhra-pradesh', isInternational: false, aliases: ['andhra pradesh', 'tirupati', 'araku', 'visakhapatnam', 'vizag', 'srisailam'] },
      { name: 'Telangana', slug: 'telangana', isInternational: false, aliases: ['telangana', 'hyderabad', 'ramoji', 'warangal'] },
      { name: 'West Bengal', slug: 'west-bengal', isInternational: false, aliases: ['west bengal', 'sundarbans', 'digha', 'mandarmani', 'shantiniketan', 'dooars', 'kolkata', 'bishnupur', 'purulia'] },
      { name: 'Lakshadweep', slug: 'lakshadweep', isInternational: false, aliases: ['lakshadweep', 'agatti', 'bangaram', 'kavaratti'] },
    ];

    const aliasToMain = new Map<string, MainDestDef>();
    for (const def of MAIN_DESTINATIONS) {
      aliasToMain.set(def.slug, def);
      aliasToMain.set(def.name.toLowerCase(), def);
      for (const alias of def.aliases) {
        aliasToMain.set(alias.toLowerCase(), def);
        aliasToMain.set(slugifyCitySegment(alias), def);
      }
    }

    const resolveMainDest = (raw: string): MainDestDef | null => {
      const lower = raw.toLowerCase().trim();
      const slug = slugifyCitySegment(raw);
      return aliasToMain.get(lower) || aliasToMain.get(slug) || null;
    };

    const found = new Map<string, { name: string; slug: string; count: number; coverImage: string; isInternational: boolean }>();
    for (const pkg of packages) {
      const rawDest = String(pkg.destination || '').trim();
      if (!rawDest || rawDest.length < 2) continue;

      // Split on commas or slashes so "Dharamshala/Dalhousie" or "Bangkok, Pattaya" map cleanly to their main destination(s)
      const tokens = rawDest.split(/[,/]+/).map((t) => t.trim()).filter((t) => t.length >= 2);
      const seenForPkg = new Set<string>();

      for (const token of tokens) {
        const mainDef = resolveMainDest(token);
        if (!mainDef) continue; // Only surface known MAIN destinations — never sub-cities!
        if (
          existingMainSlugs.has(mainDef.slug) ||
          existingKeys.has(mainDef.slug) ||
          existingKeys.has(mainDef.name.toLowerCase()) ||
          seenForPkg.has(mainDef.slug)
        ) {
          continue;
        }
        seenForPkg.add(mainDef.slug);
        const existing = found.get(mainDef.slug);
        if (existing) {
          existing.count += 1;
          if (!existing.coverImage && pkg.coverImage) existing.coverImage = pkg.coverImage;
        } else {
          found.set(mainDef.slug, {
            name: mainDef.name,
            slug: mainDef.slug,
            count: 1,
            coverImage: pkg.coverImage || '',
            isInternational: mainDef.isInternational,
          });
        }
      }
    }
    return Array.from(found.values()).sort((a, b) => b.count - a.count);
  }, [packages, destinationList]);

  const handleQuickAddTourDestination = (item: {
    name: string;
    slug: string;
    coverImage: string;
    isInternational: boolean;
  }) => {
    const newSlug = addDestination({
      slug: item.slug,
      name: item.name,
      displayName: item.name,
      state: item.isInternational ? item.name : 'India',
      destinationType: 'regular',
      isInternational: item.isInternational,
      tagline: `Customized ${item.name} holiday packages with verified stays & private transfers`,
      heroImage: item.coverImage || '',
      guideTitle: `${item.name} Travel Guide`,
      weatherInfo: 'Pleasant seasonal climate',
      bestSeason: 'Year-round',
      startingPrice: 14999,
      popularCities: [],
      categoryFilters: [
        { id: 'all', label: 'All Packages', iconName: 'Compass' },
        { id: 'family', label: 'Family', iconName: 'Hotel' },
        { id: 'honeymoon', label: 'Honeymoon', iconName: 'Heart' },
      ],
      guide: {
        overview: `Explore curated ${item.name} tour packages by Holidays Hunt with verified hotels, private transfers, and 24/7 support.`,
        bestTimeToVisit: 'Year-round customizable departures',
        idealDuration: '4 to 7 Days',
        nearestAirport: `${item.name} International Airport`,
        nearestRailway: 'Local Transfer Hub',
        topAttractions: [],
        thingsToDo: ['Sightseeing', 'Local culture', 'Leisure'],
        localCuisine: [],
        travelTips: ['Carry valid ID / passport if international', 'Book early for peak season'],
        faqs: [],
      },
    });
    setSelectedDestSlugs((prev) => Array.from(new Set([...prev, newSlug])));
    showToast(`Added "${item.name}" destination and selected it for City SEO generation.`);
  };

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

  // Specific Tour + City/Area Selection State
  const publishedPackages = useMemo(
    () => packages.filter((p) => !p.status || p.status === 'published'),
    [packages]
  );
  const [tourSearch, setTourSearch] = useState('');
  const [selectedTourIds, setSelectedTourIds] = useState<string[]>(() => {
    const first = packages.find((p) => !p.status || p.status === 'published') || packages[0];
    return first ? [first.id] : [];
  });
  const [tourKeywordOverrides, setTourKeywordOverrides] = useState<
    Record<string, { label: string; slugPrefix: string }>
  >({});

  const [customCities, setCustomCities] = useState<IndianMajorCity[]>([]);
  const allCities = useMemo(
    () => [...INDIAN_MAJOR_CITIES, ...customCities],
    [customCities]
  );

  const [cityRegionFilter, setCityRegionFilter] = useState<CityFilterRegion>('all');
  const [cityStateFilter, setCityStateFilter] = useState<string>('all');
  const [cityParentFilter, setCityParentFilter] = useState<string>('all');
  const [cityCreationFilter, setCityCreationFilter] = useState<'all' | 'missing' | 'created'>('all');
  const [cityPickerVisibleCount, setCityPickerVisibleCount] = useState<number>(120);
  const [citySearch, setCitySearch] = useState('');
  const [selectedCitySlugs, setSelectedCitySlugs] = useState<string[]>([]);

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
    'Book {destination} tour packages from {city}. Flights from {airportCode}, trains, verified hotels & private cab with {agency}.'
  );
  const [focusKeywordTemplate, setFocusKeywordTemplate] = useState('{destination} tour from {city}');
  const [bulkOgImageOverride, setBulkOgImageOverride] = useState('');
  const [bulkStatus, setBulkStatus] = useState<'published' | 'draft'>('published');
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [useUniqueVariations, setUseUniqueVariations] = useState(true);
  const [isPingingIndexNow, setIsPingingIndexNow] = useState(false);

  // Manage & Bulk SEO tab filters
  const [manageSearch, setManageSearch] = useState('');
  const [manageDestFilter, setManageDestFilter] = useState<string>('all');
  const [manageTourFilter, setManageTourFilter] = useState<string>('all');
  const [manageStateFilter, setManageStateFilter] = useState<string>('all');
  const [manageScopeFilter, setManageScopeFilter] = useState<string>('all');
  const [manageStatusFilter, setManageStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [managePage, setManagePage] = useState<number>(1);
  const [selectedPageIds, setSelectedPageIds] = useState<string[]>([]);
  const [editingPage, setEditingPage] = useState<CityLandingPage | null>(null);
  const [editingOriginalId, setEditingOriginalId] = useState<string | null>(null);
  const [applyImageToSiblings, setApplyImageToSiblings] = useState(false);
  const [bulkModalImage, setBulkModalImage] = useState('');
  const [showBulkImageBox, setShowBulkImageBox] = useState(false);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 6500);
  };

  const pingIndexNow = async (urls?: string[], label?: string) => {
    setIsPingingIndexNow(true);
    try {
      const resp = await fetch('/api/indexnow/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(urls && urls.length > 0 ? { urls } : {}),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.ok) {
        showToast(
          label
            ? `${label} — IndexNow notified ${data.submittedCount} live URLs (HTTP ${data.status}).`
            : `IndexNow submitted ${data.submittedCount} live URLs to Bing, Copilot, Yandex & AI search indexes (HTTP ${data.status}).`
        );
      } else {
        showToast(
          label
            ? `${label} — IndexNow ping did not complete: ${data?.error || `HTTP ${resp.status}`}`
            : `IndexNow submission failed: ${data?.error || `HTTP ${resp.status}`}`
        );
      }
    } catch (err: any) {
      showToast(`IndexNow network error: ${err?.message || 'Unable to reach /api/indexnow/submit'}`);
    } finally {
      setIsPingingIndexNow(false);
    }
  };

  // Reset picker pagination whenever any filter changes
  useEffect(() => {
    setCityPickerVisibleCount(120);
  }, [cityRegionFilter, cityStateFilter, cityParentFilter, cityCreationFilter, citySearch]);

  // Build canonical group keys that match TourContext.upsertCityPagesBulk so duplicate detection is 100% accurate
  const existingPageKeysByCity = useMemo(() => {
    const normalizeDestKey = (val?: string) => {
      const raw = slugifyCitySegment(val || '');
      if (!raw) return 'city-hub';
      if (raw.includes('kashmir')) return 'jammu-kashmir';
      if (raw.includes('himachal')) return 'himachal-pradesh';
      return raw;
    };
    const map = new Map<string, Set<string>>();
    for (const p of cityPages) {
      const cityKey = slugifyCitySegment(p.citySlug || p.cityName);
      if (!cityKey) continue;
      let groupKey = 'city-hub';
      if (p.pageType === 'tour-city' && (p.tourSlug || p.tourId || p.tourTitle)) {
        groupKey = `tour::${slugifyCitySegment(p.tourSlug || p.tourId || p.tourTitle)}`;
      } else if (p.pageType !== 'city-hub' && (p.destinationSlug || p.destinationName)) {
        groupKey = normalizeDestKey(p.destinationSlug || p.destinationName);
      }
      let set = map.get(groupKey);
      if (!set) {
        set = new Set<string>();
        map.set(groupKey, set);
      }
      set.add(cityKey);
    }
    return map;
  }, [cityPages]);

  const activeTargetGroupKeys = useMemo(() => {
    const normalizeDestKey = (val?: string) => {
      const raw = slugifyCitySegment(val || '');
      if (!raw) return 'city-hub';
      if (raw.includes('kashmir')) return 'jammu-kashmir';
      if (raw.includes('himachal')) return 'himachal-pradesh';
      return raw;
    };
    const keys: string[] = [];
    if (generatorMode === 'tour-city') {
      const tours = publishedPackages.filter((p) => selectedTourIds.includes(p.id));
      for (const tour of tours) {
        const ov = tourKeywordOverrides[tour.id];
        const prefix = slugifyCitySegment(ov?.slugPrefix || tour.slug || tour.id || tour.title);
        if (prefix) keys.push(`tour::${prefix}`);
        const origSlug = slugifyCitySegment(tour.slug || tour.id || tour.title);
        if (origSlug && origSlug !== prefix) keys.push(`tour::${origSlug}`);
      }
    } else {
      if (generatorMode === 'destination-city' || generatorMode === 'both') {
        for (const dSlug of selectedDestSlugs) {
          keys.push(normalizeDestKey(dSlug));
        }
      }
      if (generatorMode === 'city-hub' || generatorMode === 'both') {
        keys.push('city-hub');
      }
    }
    return Array.from(new Set(keys));
  }, [generatorMode, selectedDestSlugs, selectedTourIds, publishedPackages, tourKeywordOverrides]);

  const isCityFullyCreated = (citySlug: string): boolean => {
    if (activeTargetGroupKeys.length === 0) return false;
    const norm = slugifyCitySegment(citySlug);
    return activeTargetGroupKeys.every((gk) => existingPageKeysByCity.get(gk)?.has(norm));
  };

  const statePickerOptions = useMemo(() => {
    const stats = new Map<string, { state: string; total: number; cities: number; areas: number; created: number }>();
    for (const c of allCities) {
      const s = normalizeIndianStateName(c.state);
      const cur = stats.get(s) || { state: s, total: 0, cities: 0, areas: 0, created: 0 };
      cur.total += 1;
      if (c.isLocality) cur.areas += 1;
      else cur.cities += 1;
      if (isCityFullyCreated(c.slug)) cur.created += 1;
      stats.set(s, cur);
    }
    return Array.from(stats.values()).sort((a, b) => a.state.localeCompare(b.state));
  }, [allCities, activeTargetGroupKeys, existingPageKeysByCity]);

  const availableParentCityOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of allCities) {
      if (!c.isLocality || !c.parentCity) continue;
      if (cityStateFilter !== 'all' && normalizeIndianStateName(c.state) !== cityStateFilter) continue;
      counts.set(c.parentCity, (counts.get(c.parentCity) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [allCities, cityStateFilter]);

  const allLocalitiesCount = useMemo(
    () => allCities.filter((c) => Boolean(c.isLocality)).length,
    [allCities]
  );

  const filteredCityPicker = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    return allCities.filter((c) => {
      if (cityRegionFilter === 'metros' && c.tier !== 'metro') return false;
      if (cityRegionFilter === 'cities-only' && c.isLocality) return false;
      if (cityRegionFilter === 'localities-only' && !c.isLocality) return false;
      if (cityRegionFilter === 'kolkata-areas' && !(c.isLocality && c.parentCity === 'Kolkata')) return false;
      if (
        cityRegionFilter !== 'all' &&
        cityRegionFilter !== 'metros' &&
        cityRegionFilter !== 'cities-only' &&
        cityRegionFilter !== 'localities-only' &&
        cityRegionFilter !== 'kolkata-areas' &&
        c.region !== cityRegionFilter
      ) {
        return false;
      }
      if (cityStateFilter !== 'all' && normalizeIndianStateName(c.state) !== cityStateFilter) return false;
      if (cityParentFilter !== 'all' && (!c.isLocality || c.parentCity !== cityParentFilter)) return false;
      if (cityCreationFilter !== 'all') {
        const created = isCityFullyCreated(c.slug);
        if (cityCreationFilter === 'missing' && created) return false;
        if (cityCreationFilter === 'created' && !created) return false;
      }
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.state.toLowerCase().includes(q) ||
          (c.parentCity || '').toLowerCase().includes(q) ||
          c.airportCode.toLowerCase().includes(q) ||
          c.railwayStations.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [
    allCities,
    cityRegionFilter,
    cityStateFilter,
    cityParentFilter,
    cityCreationFilter,
    citySearch,
    activeTargetGroupKeys,
    existingPageKeysByCity,
  ]);

  const filteredNewCitySlugs = useMemo(
    () => filteredCityPicker.filter((c) => !isCityFullyCreated(c.slug)).map((c) => c.slug),
    [filteredCityPicker, activeTargetGroupKeys, existingPageKeysByCity]
  );

  const visibleCityPicker = useMemo(
    () => filteredCityPicker.slice(0, cityPickerVisibleCount),
    [filteredCityPicker, cityPickerVisibleCount]
  );

  const filteredToursPicker = useMemo(() => {
    if (!tourSearch.trim()) return publishedPackages;
    const q = tourSearch.toLowerCase();
    return publishedPackages.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        (p.destination || '').toLowerCase().includes(q) ||
        (p.slug || '').toLowerCase().includes(q) ||
        (p.durationDays ? `${p.durationNights || 0}n/${p.durationDays}d` : '').includes(q)
    );
  }, [publishedPackages, tourSearch]);

  const toggleTour = (id: string) => {
    setSelectedTourIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const resolveTourDestination = (tour: typeof publishedPackages[number]): DestinationMeta | null => {
    const destText = `${tour.destination || ''} ${tour.destinationTag || ''}`.toLowerCase();
    const matched = destinationList.find((d) => {
      const slug = d.slug.toLowerCase();
      const name = d.name.toLowerCase();
      return (
        destText.includes(name) ||
        destText.includes(slug.replace(/-/g, ' ')) ||
        (slug.includes('kashmir') && destText.includes('kashmir')) ||
        (slug.includes('himachal') && destText.includes('himachal'))
      );
    });
    return matched || null;
  };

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

  const handleSelectNewFilteredCities = () => {
    setSelectedCitySlugs((prev) => Array.from(new Set([...prev, ...filteredNewCitySlugs])));
    showToast(
      filteredNewCitySlugs.length > 0
        ? `Selected ${filteredNewCitySlugs.length} new locations (skipped already-created duplicates).`
        : 'All filtered locations already have pages created for this selection.'
    );
  };

  const handleClearFilteredCities = () => {
    const filteredSet = new Set(filteredCityPicker.map((c) => c.slug));
    setSelectedCitySlugs((prev) => prev.filter((slug) => !filteredSet.has(slug)));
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
    if (generatorMode === 'tour-city') {
      return selectedTourIds.length * cityCount;
    }
    const destCount =
      generatorMode === 'city-hub' ? 0 : selectedDestSlugs.length;
    const hubCount =
      generatorMode === 'city-hub' || generatorMode === 'both' ? cityCount : 0;
    return destCount * cityCount + hubCount;
  }, [generatorMode, selectedDestSlugs.length, selectedTourIds.length, selectedCitySlugs.length]);

  // Live preview sample
  const previewDraft = useMemo(() => {
    const sampleCity =
      allCities.find((c) => selectedCitySlugs.includes(c.slug)) || allCities[0];

    if (generatorMode === 'tour-city') {
      const sampleTour =
        publishedPackages.find((p) => selectedTourIds.includes(p.id)) || publishedPackages[0];
      if (sampleTour) {
        const ov = tourKeywordOverrides[sampleTour.id];
        const rawDest = resolveTourDestination(sampleTour);
        return generateTourCityLandingPageDraft(sampleCity, sampleTour, rawDest, {
          titleTemplate: titleTemplate.includes('{tour}') ? titleTemplate : '{tour} Package from {city}',
          metaTitleTemplate: metaTitleTemplate.includes('{tour}') ? metaTitleTemplate : '{tour} Package from {city} | {agency}',
          metaDescriptionTemplate: metaDescriptionTemplate.includes('{tour}')
            ? metaDescriptionTemplate
            : 'Book the {tour} package from {city}. Departures via {airportCode}, verified hotels, private cab transfers & custom quote from {agency}.',
          focusKeywordTemplate: focusKeywordTemplate.includes('{tour}') ? focusKeywordTemplate : '{tour} from {city}',
          ogImageOverride: bulkOgImageOverride,
          status: bulkStatus,
          agencyName: agencySettings.agencyName,
          useUniqueVariations,
          customTourLabel: ov?.label,
          customTourSlugPrefix: ov?.slugPrefix,
        });
      }
    }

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
      useUniqueVariations,
    });

    if (rawDest && sampleDest && rawDest.slug !== sampleDest.slug) {
      draft.destinationSlug = rawDest.slug;
    }
    return draft;
  }, [
    allCities,
    selectedCitySlugs,
    generatorMode,
    publishedPackages,
    selectedTourIds,
    tourKeywordOverrides,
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
    useUniqueVariations,
    agencySettings.agencyName,
  ]);

  const handleBulkGenerate = () => {
    if (selectedCitySlugs.length === 0) {
      showToast('Select at least 1 departure city or Kolkata local area to generate landing pages.');
      return;
    }
    if (generatorMode === 'tour-city' && selectedTourIds.length === 0) {
      showToast('Select at least 1 tour package to generate Tour + City SEO pages.');
      return;
    }
    if (
      (generatorMode === 'destination-city' || generatorMode === 'both') &&
      selectedDestSlugs.length === 0
    ) {
      showToast('Select at least 1 destination or switch to Specific Tour / City Hub mode.');
      return;
    }

    const selectedCities = allCities.filter((c) => selectedCitySlugs.includes(c.slug));
    const selectedDests = destinationList.filter((d) => selectedDestSlugs.includes(d.slug));
    const drafts: CityLandingPage[] = [];

    if (generatorMode === 'tour-city') {
      const selectedTours = publishedPackages.filter((p) => selectedTourIds.includes(p.id));
      selectedTours.forEach((tour) => {
        const ov = tourKeywordOverrides[tour.id];
        const rawDest = resolveTourDestination(tour);
        selectedCities.forEach((city) => {
          const draft = generateTourCityLandingPageDraft(city, tour, rawDest, {
            titleTemplate: titleTemplate.includes('{tour}') ? titleTemplate : '{tour} Package from {city}',
            metaTitleTemplate: metaTitleTemplate.includes('{tour}') ? metaTitleTemplate : '{tour} Package from {city} | {agency}',
            metaDescriptionTemplate: metaDescriptionTemplate.includes('{tour}')
              ? metaDescriptionTemplate
              : 'Book the {tour} package from {city}. Departures via {airportCode}, verified hotels, private cab transfers & custom quote from {agency}.',
            focusKeywordTemplate: focusKeywordTemplate.includes('{tour}') ? focusKeywordTemplate : '{tour} from {city}',
            ogImageOverride: bulkOgImageOverride,
            status: bulkStatus,
            agencyName: agencySettings.agencyName,
            useUniqueVariations,
            customTourLabel: ov?.label,
            customTourSlugPrefix: ov?.slugPrefix,
          });
          drafts.push(draft);
        });
      });
    } else {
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
              useUniqueVariations,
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
              'Book customized India & international tour packages from {city}. Verified hotels, private cab transfers & 24/7 support by {agency}.',
            focusKeywordTemplate: 'tour packages from {city}',
            ogImageOverride: bulkOgImageOverride,
            status: bulkStatus,
            agencyName: agencySettings.agencyName,
            useUniqueVariations,
          });
          drafts.push(draft);
        });
      }
    }

    const res = upsertCityPagesBulk(drafts, { overwriteExisting });
    showToast(
      `Generated batch complete: ${res.added} created, ${res.updated} updated, ${res.skipped} already existed (skipped, no duplicates). Saving to live site & sitemap...`
    );
    void res.syncPromise.then((syncRes) => {
      if (syncRes.ok) {
        const chunkNote = syncRes.chunks > 1 ? ` in ${syncRes.chunks} chunks` : '';
        const summary = `Saved to server${chunkNote}: ${res.added} created, ${res.updated} updated, ${res.skipped} skipped`;
        if (bulkStatus === 'published' && (res.added > 0 || res.updated > 0)) {
          const liveUrls = drafts.map((d) => `https://holidayshunt.com/${d.slug}`);
          void pingIndexNow(liveUrls, summary);
        } else {
          showToast(`${summary}. Live in /sitemap.xml & /llms.txt.`);
        }
      } else {
        showToast(
          `Saved locally (${res.added} created, ${res.updated} updated), but server save failed: ${syncRes.error || 'Unknown error'}. Please retry or refresh your admin login.`
        );
      }
    });
    setSubTab('manage');
  };

  const handlePublishAllDrafts = () => {
    const draftPages = cityPages.filter((p) => p.status !== 'published');
    const draftIds = draftPages.map((p) => p.id);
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
    void pingIndexNow(
      draftPages.map((p) => `https://holidayshunt.com/${p.slug}`),
      `Published ${draftIds.length} city pages`
    );
  };

  // Manage & Bulk SEO logic
  const getLinkedTourForPage = (p: CityLandingPage) => {
    if (p.pageType !== 'tour-city') return null;
    return (
      packages.find(
        (t) =>
          (p.tourId && t.id === p.tourId) ||
          (p.tourSlug && t.slug.toLowerCase() === p.tourSlug.toLowerCase())
      ) || null
    );
  };

  const getFallbackCoverForPage = (p: CityLandingPage): string => {
    const linkedTour = getLinkedTourForPage(p);
    if (linkedTour?.coverImage) return linkedTour.coverImage;
    if (p.destinationSlug && destinations?.[p.destinationSlug]) {
      const dest = destinations[p.destinationSlug];
      if (dest.heroImage || dest.ogImage) return dest.heroImage || dest.ogImage || '';
    }
    return '';
  };

  const tourFilterOptions = useMemo(() => {
    const map = new Map<string, { key: string; label: string; count: number; coverImage: string }>();
    for (const p of cityPages) {
      if (p.pageType !== 'tour-city') continue;
      const key = p.tourId || p.tourSlug || p.tourTitle || '';
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        const linked = packages.find(
          (t) =>
            (p.tourId && t.id === p.tourId) ||
            (p.tourSlug && t.slug.toLowerCase() === p.tourSlug.toLowerCase())
        );
        map.set(key, {
          key,
          label: p.tourTitle || linked?.title || p.tourSlug || 'Specific Tour',
          count: 1,
          coverImage: linked?.coverImage || '',
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [cityPages, packages]);

  const manageStateOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of cityPages) {
      const st = normalizeIndianStateName(p.cityState || '');
      if (!st) continue;
      counts.set(st, (counts.get(st) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([state, count]) => ({ state, count }));
  }, [cityPages]);

  const manageParentCityOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of cityPages) {
      if (!p.isLocality || !p.parentCity) continue;
      if (manageStateFilter !== 'all' && normalizeIndianStateName(p.cityState || '') !== manageStateFilter) continue;
      counts.set(p.parentCity, (counts.get(p.parentCity) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [cityPages, manageStateFilter]);

  const filteredPages = useMemo(() => {
    return cityPages.filter((p) => {
      if (manageStatusFilter !== 'all' && p.status !== manageStatusFilter) return false;
      if (manageDestFilter === 'hub' && p.pageType !== 'city-hub') return false;
      if (manageDestFilter === 'tour-city' && p.pageType !== 'tour-city') return false;
      if (
        manageDestFilter !== 'all' &&
        manageDestFilter !== 'hub' &&
        manageDestFilter !== 'tour-city' &&
        p.destinationSlug !== manageDestFilter
      ) {
        return false;
      }
      if (manageTourFilter !== 'all') {
        const tourKey = p.tourId || p.tourSlug || p.tourTitle || '';
        if (p.pageType !== 'tour-city' || tourKey !== manageTourFilter) return false;
      }
      if (manageStateFilter !== 'all' && normalizeIndianStateName(p.cityState || '') !== manageStateFilter) {
        return false;
      }
      if (manageScopeFilter === 'cities-only' && p.isLocality) return false;
      if (manageScopeFilter === 'localities-only' && !p.isLocality) return false;
      if (manageScopeFilter.startsWith('parent:')) {
        const targetParent = manageScopeFilter.slice('parent:'.length);
        if (!p.isLocality || p.parentCity !== targetParent) return false;
      }
      if (manageSearch.trim()) {
        const q = manageSearch.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.cityName.toLowerCase().includes(q) ||
          (p.cityState || '').toLowerCase().includes(q) ||
          (p.parentCity || '').toLowerCase().includes(q) ||
          (p.tourTitle || '').toLowerCase().includes(q) ||
          (p.destinationName || '').toLowerCase().includes(q) ||
          (p.seo?.focusKeyword || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [
    cityPages,
    manageStatusFilter,
    manageDestFilter,
    manageTourFilter,
    manageStateFilter,
    manageScopeFilter,
    manageSearch,
  ]);

  const totalManagePages = Math.max(1, Math.ceil(filteredPages.length / MANAGE_PAGE_SIZE));
  const safeManagePage = Math.min(managePage, totalManagePages);
  const paginatedPages = useMemo(() => {
    const start = (safeManagePage - 1) * MANAGE_PAGE_SIZE;
    return filteredPages.slice(start, start + MANAGE_PAGE_SIZE);
  }, [filteredPages, safeManagePage]);

  const filteredSyncableCount = useMemo(() => {
    return filteredPages.filter((p) => Boolean(getFallbackCoverForPage(p))).length;
  }, [filteredPages, packages, destinations]);

  const openEditModal = (page: CityLandingPage) => {
    setEditingPage(page);
    setEditingOriginalId(page.id);
    setApplyImageToSiblings(false);
  };

  const editingLinkedTour = useMemo(
    () => (editingPage ? getLinkedTourForPage(editingPage) : null),
    [editingPage, packages]
  );

  const editingSiblingPages = useMemo(() => {
    if (!editingPage) return [];
    const curId = editingOriginalId || editingPage.id;
    return cityPages.filter((p) => {
      if (p.id === curId) return false;
      if (editingPage.pageType === 'tour-city') {
        if (p.pageType !== 'tour-city') return false;
        if (editingPage.tourId && p.tourId === editingPage.tourId) return true;
        if (editingPage.tourSlug && p.tourSlug === editingPage.tourSlug) return true;
        return false;
      }
      if (editingPage.pageType === 'destination-city' && editingPage.destinationSlug) {
        return p.pageType === 'destination-city' && p.destinationSlug === editingPage.destinationSlug;
      }
      return false;
    });
  }, [editingPage, editingOriginalId, cityPages]);

  const selectedTourCoverCandidates = useMemo(() => {
    const selected = cityPages.filter((p) => selectedPageIds.includes(p.id));
    const seen = new Set<string>();
    const list: Array<{ label: string; url: string }> = [];
    for (const p of selected) {
      const tour = getLinkedTourForPage(p);
      if (tour?.coverImage && !seen.has(tour.coverImage)) {
        seen.add(tour.coverImage);
        list.push({ label: tour.title, url: tour.coverImage });
      } else if (p.destinationSlug && destinations?.[p.destinationSlug]?.heroImage) {
        const dest = destinations[p.destinationSlug];
        const url = dest.heroImage || '';
        if (url && !seen.has(url)) {
          seen.add(url);
          list.push({ label: `${dest.name} Cover`, url });
        }
      }
      if (list.length >= 4) break;
    }
    return list;
  }, [selectedPageIds, cityPages, packages, destinations]);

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

    if (useUniqueVariations) {
      const usedDescs = new Set<string>();
      const usedTitles = new Set<string>();
      for (const p of cityPages) {
        if (!selectedPageIds.includes(p.id)) {
          const d = (p.seo?.metaDescription || '').trim().toLowerCase();
          const t = (p.seo?.metaTitle || '').trim().toLowerCase();
          if (d) usedDescs.add(d);
          if (t) usedTitles.add(t);
        }
      }

      const patchById = new Map<string, CityLandingPage>();
      for (const page of cityPages) {
        if (!selectedPageIds.includes(page.id)) continue;
        const city =
          allCities.find((c) => c.slug === page.citySlug) ||
          createCustomIndianCity(page.cityName, page.cityState);
        const dest =
          page.pageType === 'city-hub'
            ? null
            : (page.destinationSlug ? destinations?.[page.destinationSlug] || null : null);

        const matchedTour =
          page.pageType === 'tour-city'
            ? packages.find((t) => t.id === page.tourId || t.slug === page.tourSlug) || null
            : null;
        let snippet =
          page.pageType === 'tour-city' && matchedTour
            ? generateUniqueTourSeoSnippetForCity(city, matchedTour, dest, agency, 0, page.tourTitle)
            : generateUniqueSeoSnippetForCity(city, dest, packages, agency, 0);
        for (let offset = 1; offset <= 36; offset++) {
          if (
            !usedDescs.has(snippet.metaDescription.trim().toLowerCase()) &&
            !usedTitles.has(snippet.metaTitle.trim().toLowerCase())
          ) {
            break;
          }
          snippet =
            page.pageType === 'tour-city' && matchedTour
              ? generateUniqueTourSeoSnippetForCity(city, matchedTour, dest, agency, offset, page.tourTitle)
              : generateUniqueSeoSnippetForCity(city, dest, packages, agency, offset);
        }
        if (usedDescs.has(snippet.metaDescription.trim().toLowerCase())) {
          snippet = {
            ...snippet,
            metaDescription: clampSeoLength(
              `${snippet.metaDescription.replace(/\.$/, '')} (${city.name}, ${city.state}).`,
              158
            ),
          };
        }
        usedDescs.add(snippet.metaDescription.trim().toLowerCase());
        usedTitles.add(snippet.metaTitle.trim().toLowerCase());

        patchById.set(page.id, {
          ...page,
          subtitle: snippet.subtitle,
          introContent: snippet.introContent,
          seo: {
            ...page.seo,
            metaTitle: snippet.metaTitle,
            metaDescription: snippet.metaDescription,
            ogTitle: snippet.metaTitle,
            ogDescription: snippet.metaDescription,
            focusKeyword: snippet.focusKeyword,
            secondaryKeywords: snippet.secondaryKeywords,
            ogImage: bulkOgImageOverride.trim() || page.seo?.ogImage || page.heroImage,
            canonicalUrl: `https://holidayshunt.com/${page.slug}`,
          },
          updatedAt: new Date().toISOString(),
        });
      }

      updateCityPagesBulk(selectedPageIds, (p) => patchById.get(p.id) || p);
      showToast(`Generated unique anti-duplicate SEO copy for ${selectedPageIds.length} selected pages.`);
      return;
    }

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
        region: city.region,
        bestSeason: dest?.bestSeason || 'year-round',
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
        158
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

    showToast(`Applied custom SEO template to ${selectedPageIds.length} city landing pages.`);
  };

  const handleFixDuplicateSeo = () => {
    if (cityPages.length === 0) return;
    const agency = agencySettings.agencyName || 'Holidays Hunt';
    const descCounts = new Map<string, number>();
    const titleCounts = new Map<string, number>();
    for (const p of cityPages) {
      const d = (p.seo?.metaDescription || '').trim().toLowerCase();
      const t = (p.seo?.metaTitle || '').trim().toLowerCase();
      if (d) descCounts.set(d, (descCounts.get(d) || 0) + 1);
      if (t) titleCounts.set(t, (titleCounts.get(t) || 0) + 1);
    }

    const usedDescs = new Set<string>();
    const usedTitles = new Set<string>();
    const patches = new Map<string, CityLandingPage>();
    const targetIds: string[] = [];

    for (const p of cityPages) {
      const d = (p.seo?.metaDescription || '').trim().toLowerCase();
      const t = (p.seo?.metaTitle || '').trim().toLowerCase();
      const isDupDesc = !d || (descCounts.get(d) || 0) > 1 || usedDescs.has(d);
      const isDupTitle = !t || (titleCounts.get(t) || 0) > 1 || usedTitles.has(t);

      if (!isDupDesc && !isDupTitle) {
        usedDescs.add(d);
        usedTitles.add(t);
        continue;
      }

      const city =
        allCities.find((c) => c.slug === p.citySlug) ||
        createCustomIndianCity(p.cityName, p.cityState);
      const dest =
        p.pageType === 'city-hub'
          ? null
          : (p.destinationSlug ? destinations?.[p.destinationSlug] || null : null);

      const matchedTour =
        p.pageType === 'tour-city'
          ? packages.find((t) => t.id === p.tourId || t.slug === p.tourSlug) || null
          : null;
      let snippet =
        p.pageType === 'tour-city' && matchedTour
          ? generateUniqueTourSeoSnippetForCity(city, matchedTour, dest, agency, 0, p.tourTitle)
          : generateUniqueSeoSnippetForCity(city, dest, packages, agency, 0);
      for (let offset = 1; offset <= 40; offset++) {
        const candD = snippet.metaDescription.trim().toLowerCase();
        const candT = snippet.metaTitle.trim().toLowerCase();
        if (!usedDescs.has(candD) && !usedTitles.has(candT)) break;
        snippet =
          p.pageType === 'tour-city' && matchedTour
            ? generateUniqueTourSeoSnippetForCity(city, matchedTour, dest, agency, offset, p.tourTitle)
            : generateUniqueSeoSnippetForCity(city, dest, packages, agency, offset);
      }
      if (usedDescs.has(snippet.metaDescription.trim().toLowerCase())) {
        snippet = {
          ...snippet,
          metaDescription: clampSeoLength(
            `${snippet.metaDescription.replace(/\.$/, '')} — ${city.name}, ${city.state}.`,
            158
          ),
        };
      }
      usedDescs.add(snippet.metaDescription.trim().toLowerCase());
      usedTitles.add(snippet.metaTitle.trim().toLowerCase());

      targetIds.push(p.id);
      patches.set(p.id, {
        ...p,
        subtitle: snippet.subtitle,
        introContent: snippet.introContent,
        seo: {
          ...p.seo,
          metaTitle: snippet.metaTitle,
          metaDescription: snippet.metaDescription,
          ogTitle: snippet.metaTitle,
          ogDescription: snippet.metaDescription,
          focusKeyword: snippet.focusKeyword,
          secondaryKeywords: snippet.secondaryKeywords,
          canonicalUrl: `https://holidayshunt.com/${p.slug}`,
        },
        updatedAt: new Date().toISOString(),
      });
    }

    if (targetIds.length === 0) {
      showToast('All city pages already have 100% unique meta titles & descriptions.');
      return;
    }

    updateCityPagesBulk(targetIds, (p) => patches.get(p.id) || p);
    showToast(`Fixed ${targetIds.length} duplicate/empty city pages with unique anti-duplicate SEO & AI-friendly intro copy.`);
  };

  const pagesWithRatesIds = useMemo(() => {
    const ids: string[] = [];
    for (const p of cityPages) {
      const hasRateInText =
        textContainsRate(p.subtitle) ||
        textContainsRate(p.introContent) ||
        textContainsRate(p.seo?.metaTitle) ||
        textContainsRate(p.seo?.metaDescription) ||
        textContainsRate(p.seo?.ogTitle) ||
        textContainsRate(p.seo?.ogDescription);
      const hasRateInFaq = (p.faqs || []).some(
        (f) => isRateFaqQuestion(f.question) || textContainsRate(f.answer)
      );
      if (hasRateInText || hasRateInFaq) {
        ids.push(p.id);
      }
    }
    return ids;
  }, [cityPages]);

  const handleRemoveRatesFromSavedPages = () => {
    if (pagesWithRatesIds.length === 0) {
      showToast('All saved city pages are already free of generic rates.');
      return;
    }
    updateCityPagesBulk(pagesWithRatesIds, (p) => ({
      ...p,
      subtitle: stripRatesFromText(p.subtitle),
      introContent: stripRatesFromText(p.introContent),
      seo: {
        ...p.seo,
        metaTitle: stripRatesFromText(p.seo?.metaTitle),
        metaDescription: stripRatesFromText(p.seo?.metaDescription),
        ogTitle: stripRatesFromText(p.seo?.ogTitle),
        ogDescription: stripRatesFromText(p.seo?.ogDescription),
      },
      faqs: (p.faqs || [])
        .filter((f) => !isRateFaqQuestion(f.question))
        .map((f) => ({
          ...f,
          question: stripRatesFromText(f.question),
          answer: stripRatesFromText(f.answer),
        })),
      updatedAt: new Date().toISOString(),
    }));
    showToast(`Removed generic rates from ${pagesWithRatesIds.length} saved city pages.`);
  };

  const handleBulkPublishStatus = (status: 'published' | 'draft') => {
    if (selectedPageIds.length === 0) return;
    const selectedPages = cityPages.filter((p) => selectedPageIds.includes(p.id));
    updateCityPagesBulk(selectedPageIds, (p) => ({
      ...p,
      status,
      seo: {
        ...p.seo,
        noIndex: status === 'draft',
      },
      updatedAt: new Date().toISOString(),
    }));
    if (status === 'published') {
      void pingIndexNow(
        selectedPages.map((p) => `https://holidayshunt.com/${p.slug}`),
        `Published ${selectedPageIds.length} pages`
      );
    } else {
      showToast(`Updated ${selectedPageIds.length} pages to DRAFT.`);
    }
  };

  const handleBulkDelete = () => {
    if (selectedPageIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedPageIds.length} selected city landing pages?`)) return;
    deleteCityPagesBulk(selectedPageIds);
    showToast(`Deleted ${selectedPageIds.length} city landing pages.`);
    setSelectedPageIds([]);
    setManagePage(1);
  };

  const handleDeleteAllFiltered = () => {
    if (filteredPages.length === 0) return;
    const label =
      manageTourFilter !== 'all'
        ? tourFilterOptions.find((t) => t.key === manageTourFilter)?.label || 'this tour'
        : `${filteredPages.length} matching pages`;
    if (
      !window.confirm(
        `Permanently delete ALL ${filteredPages.length} pages for "${label}"? This cannot be undone.`
      )
    ) {
      return;
    }
    const ids = filteredPages.map((p) => p.id);
    deleteCityPagesBulk(ids);
    setSelectedPageIds((prev) => prev.filter((id) => !ids.includes(id)));
    setManagePage(1);
    showToast(`Deleted ${ids.length} city landing pages.`);
  };

  const handleSyncImagesFromLinkedTours = (targetIds: string[]) => {
    const targetSet = new Set(targetIds);
    const patches = new Map<string, string>();
    for (const p of cityPages) {
      if (!targetSet.has(p.id)) continue;
      const cover = getFallbackCoverForPage(p);
      if (cover) patches.set(p.id, cover);
    }
    const matchedIds = Array.from(patches.keys());
    if (matchedIds.length === 0) {
      showToast('No linked tour or destination cover images were found for these pages.');
      return;
    }
    updateCityPagesBulk(matchedIds, (p) => {
      const nextImg = patches.get(p.id) || p.heroImage;
      return {
        ...p,
        heroImage: nextImg,
        seo: {
          ...p.seo,
          ogImage: nextImg,
        },
        updatedAt: new Date().toISOString(),
      };
    });
    showToast(`Synced real cover images from linked tours/destinations onto ${matchedIds.length} pages.`);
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

  const uniquenessStats = useMemo(() => {
    const descCounts = new Map<string, number>();
    const titleCounts = new Map<string, number>();
    for (const p of cityPages) {
      const d = (p.seo?.metaDescription || '').trim().toLowerCase();
      const t = (p.seo?.metaTitle || '').trim().toLowerCase();
      if (d) descCounts.set(d, (descCounts.get(d) || 0) + 1);
      if (t) titleCounts.set(t, (titleCounts.get(t) || 0) + 1);
    }
    const duplicateDescSet = new Set<string>();
    for (const [k, count] of descCounts.entries()) {
      if (count > 1) duplicateDescSet.add(k);
    }
    let duplicatePageCount = 0;
    for (const p of cityPages) {
      const d = (p.seo?.metaDescription || '').trim().toLowerCase();
      const t = (p.seo?.metaTitle || '').trim().toLowerCase();
      if (!d || duplicateDescSet.has(d) || (t && (titleCounts.get(t) || 0) > 1)) {
        duplicatePageCount += 1;
      }
    }
    const uniquePct =
      cityPages.length > 0
        ? Math.round(((cityPages.length - duplicatePageCount) / cityPages.length) * 100)
        : 100;
    return {
      uniqueMetaDescCount: descCounts.size,
      duplicatePageCount,
      duplicateDescSet,
      uniquePct,
    };
  }, [cityPages]);

  return (
    <div className="space-y-6">
      {citySyncStatus.state === 'uploading' && (
        <div className="bg-amber-50 border border-amber-200 text-amber-950 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-amber-600 animate-spin shrink-0" />
            <span>
              Saving {cityPages.length} SEO pages to live server ({citySyncStatus.uploaded || 0}/{citySyncStatus.total || '?'} parts). Please keep this tab open until complete.
            </span>
          </div>
        </div>
      )}

      {citySyncStatus.state === 'error' && (
        <div className="bg-red-50 border border-red-200 text-red-900 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>
              Server save did not finish: {citySyncStatus.error || 'Network interrupted'}. Your pages are safe in this browser.
            </span>
          </div>
          <button
            type="button"
            onClick={() => { void syncCityPagesToServer(cityPages); }}
            className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold cursor-pointer"
          >
            Retry Save
          </button>
        </div>
      )}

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
              Target {INDIAN_CITIES_ONLY.length.toLocaleString('en-IN')}+ Indian cities &amp; towns and {INDIAN_LOCALITIES_ONLY.length.toLocaleString('en-IN')}+ metro local areas across all {ALL_INDIAN_STATES.length} States &amp; UTs — with strict duplicate protection, unique anti-duplicate SEO, /llms.txt, and IndexNow pinging.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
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
            <div className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="text-[10px] font-bold text-stone-500 uppercase block">Unique SEO</span>
              <span
                className={`text-lg font-black tabular-nums ${
                  uniquenessStats.duplicatePageCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {uniquenessStats.uniquePct}%
              </span>
            </div>
          </div>
        </div>

        {/* Sub-tab Switcher & Quick Publish / Real-Time Indexing Actions */}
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
            <button
              type="button"
              onClick={() => void pingIndexNow()}
              disabled={isPingingIndexNow}
              className="px-3 py-2 rounded-xl bg-stone-900 hover:bg-black disabled:bg-stone-400 text-white text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5"
              title="Submit all live URLs to Bing, Copilot, Yandex, Seznam & AI search indexes via IndexNow"
            >
              <Send className={`w-3.5 h-3.5 ${isPingingIndexNow ? 'animate-pulse' : ''}`} />
              <span>{isPingingIndexNow ? 'Pinging...' : 'Ping Search & AI'}</span>
            </button>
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
            <a
              href="/llms.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition inline-flex items-center gap-1.5"
              title="AI assistant catalog (ChatGPT, Claude, Perplexity)"
            >
              <span>/llms.txt</span>
              <ExternalLink className="w-3 h-3 text-stone-500" />
            </a>
            <a
              href="/llms-full.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition inline-flex items-center gap-1.5"
              title="Complete AI catalog with package descriptions & FAQs"
            >
              <span>/llms-full.txt</span>
              <ExternalLink className="w-3 h-3 text-stone-500" />
            </a>
            <button
              type="button"
              onClick={() => navigateToInfoPage('sitemap')}
              className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-[#9b0000]" />
              <span>Directory</span>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {[
                  {
                    id: 'tour-city',
                    title: 'Specific Tour + City/Area',
                    example: '/6-days-kashmir-tour-package-from-kolkata',
                  },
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
                    title: 'Dest + Hubs',
                    example: 'Dest+City & City Hubs',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const mode = opt.id as GeneratorMode;
                      setGeneratorMode(mode);
                      setBulkOgImageOverride('');
                      if (mode === 'tour-city') {
                        setTitleTemplate('{tour} Package from {city}');
                        setMetaTitleTemplate('{tour} Package from {city} | {agency}');
                        setMetaDescriptionTemplate(
                          'Book the {tour} package from {city}. Departures via {airportCode}, verified hotels, private cab transfers & custom quote from {agency}.'
                        );
                        setFocusKeywordTemplate('{tour} from {city}');
                      } else {
                        setTitleTemplate('{destination} Tour Packages from {city}');
                        setMetaTitleTemplate('{destination} Tour Packages from {city} | {agency}');
                        setMetaDescriptionTemplate(
                          'Book {destination} tour packages from {city}. Flights from {airportCode}, trains, verified hotels & private cab with {agency}.'
                        );
                        setFocusKeywordTemplate('{destination} tour from {city}');
                      }
                    }}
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

            {/* Step 2A: Specific Tour Multi-Select (when generatorMode === 'tour-city') */}
            {generatorMode === 'tour-city' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-stone-900">
                      2. Select Specific Tours (
                      <span className="tabular-nums">{selectedTourIds.length}</span> selected)
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      Pick 1 or more tours and customize the SEO title label (e.g. &quot;6 Days Kashmir Tour&quot; &rarr; &quot;6 Days Kashmir Tour Package from Kolkata&quot;).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTourIds(filteredToursPicker.map((t) => t.id))}
                      className="text-xs font-bold text-[#9b0000] hover:underline cursor-pointer shrink-0"
                    >
                      Select All ({filteredToursPicker.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTourIds([])}
                      className="text-xs font-bold text-stone-500 hover:underline cursor-pointer shrink-0"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={tourSearch}
                    onChange={(e) => setTourSearch(e.target.value)}
                    placeholder="Search tours by title, destination, or duration..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                  />
                </div>

                {filteredToursPicker.length === 0 ? (
                  <p className="text-xs text-stone-500 py-4 text-center">
                    No matching published tours found.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {filteredToursPicker.map((tour) => {
                      const checked = selectedTourIds.includes(tour.id);
                      const defaultLabel = buildTourDisplayLabel(tour);
                      const ov = tourKeywordOverrides[tour.id] || {
                        label: defaultLabel,
                        slugPrefix: slugifyCitySegment(`${defaultLabel} package`),
                      };
                      const dur = tour.durationDays
                        ? `${tour.durationNights || Math.max(0, Number(tour.durationDays) - 1)}N/${tour.durationDays}D`
                        : '';
                      return (
                        <div
                          key={tour.id}
                          className={`p-3 rounded-xl border transition space-y-2 ${
                            checked
                              ? 'border-[#9b0000] bg-[#FDF2F2]/60'
                              : 'border-stone-200 bg-stone-50/70'
                          }`}
                        >
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleTour(tour.id)}
                              className="w-4 h-4 mt-0.5 accent-[#9b0000] cursor-pointer shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <span className="text-xs font-black text-stone-900 block">
                                {tour.title}
                              </span>
                              <span className="text-[10px] text-stone-500 font-medium block mt-0.5">
                                {[dur, tour.destination, tour.tourType].filter(Boolean).join(' · ')}
                              </span>
                            </div>
                          </label>

                          {checked && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-stone-200/70">
                              <div>
                                <span className="text-[10px] font-bold text-stone-500 block">
                                  SEO Tour Name (H1 &amp; Meta)
                                </span>
                                <input
                                  type="text"
                                  value={ov.label}
                                  onChange={(e) =>
                                    setTourKeywordOverrides((prev) => ({
                                      ...prev,
                                      [tour.id]: { ...ov, label: e.target.value },
                                    }))
                                  }
                                  className="w-full mt-0.5 px-2 py-1 text-[11px] font-semibold bg-white border border-stone-200 rounded-lg outline-none focus:border-[#9b0000]"
                                />
                              </div>
                              <div>
                                <span className="text-[10px] font-bold text-stone-500 block">
                                  URL Prefix (before &quot;-from-city&quot;)
                                </span>
                                <input
                                  type="text"
                                  value={ov.slugPrefix}
                                  onChange={(e) =>
                                    setTourKeywordOverrides((prev) => ({
                                      ...prev,
                                      [tour.id]: {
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
                )}
              </div>
            )}

            {/* Step 2B: Destinations Selection */}
            {generatorMode !== 'city-hub' && generatorMode !== 'tour-city' && (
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
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-black text-stone-900 truncate">
                                {dest.name}
                              </span>
                              <span
                                className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                  dest.isInternational
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-stone-200 text-stone-700'
                                }`}
                              >
                                {dest.isInternational ? 'Intl' : 'Domestic'}
                              </span>
                            </div>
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

                {missingTourDestinations.length > 0 && (
                  <div className="pt-3 border-t border-stone-100 space-y-2">
                    <div className="text-[11px] font-bold text-amber-900">
                      Found in your Tour Packages (not yet in Destinations list):
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {missingTourDestinations.map((item) => (
                        <div
                          key={item.slug}
                          className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                              <span className="truncate">{item.name}</span>
                              {item.isInternational && (
                                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 shrink-0">
                                  Intl
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-amber-900/80 block">
                              {item.count} {item.count === 1 ? 'tour package' : 'tour packages'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickAddTourDestination(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#9b0000] hover:bg-[#7D0000] text-white text-[10px] font-black cursor-pointer shrink-0 inline-flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add &amp; Select</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Multi-Select Indian States, Cities, Towns & Local Areas */}
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-stone-900">
                    {generatorMode === 'city-hub' ? '2.' : '3.'} Select States, Cities, Towns &amp; Areas (
                    <span className="tabular-nums">{selectedCitySlugs.length}</span> selected)
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    All {ALL_INDIAN_STATES.length} States &amp; UTs · {INDIAN_CITIES_ONLY.length.toLocaleString('en-IN')} cities/towns · {allLocalitiesCount.toLocaleString('en-IN')} metro local areas (zero duplicates)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSelectNewFilteredCities}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black cursor-pointer"
                    title="Select only filtered locations that do not already have a page created"
                  >
                    + New Only ({filteredNewCitySlugs.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleSelectFilteredCities}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-black text-white text-[11px] font-bold cursor-pointer"
                  >
                    + Filtered ({filteredCityPicker.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleClearFilteredCities}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold cursor-pointer"
                  >
                    − Filtered
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCityStateFilter('West Bengal');
                      setCityParentFilter('Kolkata');
                      setCityRegionFilter('kolkata-areas');
                      setSelectedCitySlugs(KOLKATA_LOCAL_AREAS.map((c) => c.slug));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Kolkata Areas ({KOLKATA_LOCAL_AREAS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCitySlugs(INDIAN_CITIES_ONLY.map((c) => c.slug))}
                    className="px-2.5 py-1.5 rounded-lg bg-[#9b0000] hover:bg-[#7D0000] text-white text-[11px] font-bold cursor-pointer"
                  >
                    All Cities ({INDIAN_CITIES_ONLY.length})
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
                    Custom City / Area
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

              {/* State / UT, Metro Areas & Duplicate-Status Filter Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block mb-1">
                    Filter by State / UT ({ALL_INDIAN_STATES.length})
                  </label>
                  <select
                    value={cityStateFilter}
                    onChange={(e) => {
                      setCityStateFilter(e.target.value);
                      setCityParentFilter('all');
                    }}
                    aria-label="Filter locations by State or Union Territory"
                    className="w-full px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                  >
                    <option value="all">All 36 States &amp; UTs ({allCities.length.toLocaleString('en-IN')})</option>
                    {statePickerOptions.map((opt) => (
                      <option key={opt.state} value={opt.state}>
                        {opt.state} — {opt.total} ({opt.created} created)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block mb-1">
                    Metro Local Areas (City Wise)
                  </label>
                  <select
                    value={cityParentFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCityParentFilter(val);
                      if (val !== 'all') {
                        setCityRegionFilter('localities-only');
                      } else if (cityRegionFilter === 'localities-only' || cityRegionFilter === 'kolkata-areas') {
                        setCityRegionFilter('all');
                      }
                    }}
                    aria-label="Filter metro local areas by parent city"
                    className="w-full px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                  >
                    <option value="all">All Cities &amp; Local Areas</option>
                    {availableParentCityOptions.map((opt) => (
                      <option key={opt.name} value={opt.name}>
                        {opt.name} Areas ({opt.count})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block mb-1">
                    Duplicate / Creation Status
                  </label>
                  <select
                    value={cityCreationFilter}
                    onChange={(e) => setCityCreationFilter(e.target.value as 'all' | 'missing' | 'created')}
                    aria-label="Filter locations by creation status"
                    className="w-full px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                  >
                    <option value="all">Show All (Created + New)</option>
                    <option value="missing">Not Created Yet (Hide Duplicates)</option>
                    <option value="created">Already Created Only</option>
                  </select>
                </div>
              </div>

              {/* Scope & Region Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: `All (${allCities.length.toLocaleString('en-IN')})` },
                  { id: 'cities-only', label: `Cities & Towns (${INDIAN_CITIES_ONLY.length.toLocaleString('en-IN')})` },
                  { id: 'localities-only', label: `Local Areas (${allLocalitiesCount.toLocaleString('en-IN')})` },
                  { id: 'kolkata-areas', label: `Kolkata Areas (${KOLKATA_LOCAL_AREAS.length})` },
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
                    onClick={() => {
                      setCityRegionFilter(rf.id as CityFilterRegion);
                      if (rf.id === 'kolkata-areas') {
                        setCityParentFilter('Kolkata');
                      } else if (rf.id !== 'localities-only') {
                        setCityParentFilter('all');
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      cityRegionFilter === rf.id
                        ? rf.id === 'kolkata-areas'
                          ? 'bg-amber-600 text-white'
                          : 'bg-stone-900 text-white'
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
                  placeholder="Search any state, city, town or local area (e.g. Assam, Siliguri, Bandra, Whitefield, Dwarka, Park Street)..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600">
                <span className="font-bold tabular-nums">
                  Showing {visibleCityPicker.length} of {filteredCityPicker.length.toLocaleString('en-IN')} matching locations
                  {cityStateFilter !== 'all' ? ` in ${cityStateFilter}` : ''}
                </span>
                {filteredNewCitySlugs.length < filteredCityPicker.length && (
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {filteredCityPicker.length - filteredNewCitySlugs.length} already created · {filteredNewCitySlugs.length} new available
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-1">
                {visibleCityPicker.map((city) => {
                  const checked = selectedCitySlugs.includes(city.slug);
                  const created = isCityFullyCreated(city.slug);
                  return (
                    <label
                      key={city.slug}
                      className={`p-2.5 rounded-xl border cursor-pointer transition flex items-start gap-2 ${
                        checked
                          ? 'border-[#9b0000] bg-[#FDF2F2]/70'
                          : created
                          ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50'
                          : 'border-stone-200 bg-white hover:bg-stone-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCity(city.slug)}
                        className="w-3.5 h-3.5 mt-0.5 accent-[#9b0000] cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1">
                          <span className="text-xs font-black text-stone-900 block truncate">
                            {city.name}
                          </span>
                          {created && (
                            <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700 shrink-0">
                              Created
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-stone-500 block truncate">
                          {city.isLocality ? `${city.parentCity || 'Local'} Area` : city.airportCode} · {normalizeIndianStateName(city.state)}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>

              {filteredCityPicker.length > cityPickerVisibleCount && (
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setCityPickerVisibleCount((prev) => prev + 120)}
                    className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-black cursor-pointer"
                  >
                    Show More (+{Math.min(120, filteredCityPicker.length - cityPickerVisibleCount)} of {(filteredCityPicker.length - cityPickerVisibleCount).toLocaleString('en-IN')} remaining)
                  </button>
                </div>
              )}

              {filteredCityPicker.length === 0 && (
                <div className="p-6 text-center text-xs text-stone-500 bg-stone-50 rounded-xl border border-stone-200">
                  No locations match these filters. Try resetting State, Metro Area, or Duplicate Status.
                </div>
              )}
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

              {/* Anti-Duplicate Unique SEO Switch */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useUniqueVariations}
                  onChange={(e) => setUseUniqueVariations(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-emerald-700 cursor-pointer shrink-0"
                />
                <span className="text-[11px] leading-snug text-emerald-950">
                  <span className="font-black block">Auto-Unique SEO Content (Anti-Duplicate — Recommended)</span>
                  <span className="text-emerald-800">
                    Generates distinct meta titles, descriptions, intros &amp; concise AI-friendly FAQs per city so Google &amp; AI apps do not treat pages as duplicates.
                  </span>
                </span>
              </label>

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
                      SEO Meta Title {useUniqueVariations ? '(Custom Fallback)' : 'Template'}
                    </label>
                    <span className="text-[10px] font-bold text-stone-500 tabular-nums">
                      Preview: {previewDraft.seo.metaTitle.length}/60 chars
                    </span>
                  </div>
                  <input
                    type="text"
                    value={metaTitleTemplate}
                    onChange={(e) => setMetaTitleTemplate(e.target.value)}
                    disabled={useUniqueVariations}
                    className="w-full px-3 py-2 text-xs font-semibold bg-stone-50 disabled:opacity-60 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-stone-700">
                      SEO Meta Description {useUniqueVariations ? '(Custom Fallback)' : 'Template'}
                    </label>
                    <span className="text-[10px] font-bold text-stone-500 tabular-nums">
                      Preview: {previewDraft.seo.metaDescription.length}/158 chars
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={metaDescriptionTemplate}
                    onChange={(e) => setMetaDescriptionTemplate(e.target.value)}
                    disabled={useUniqueVariations}
                    className="w-full px-3 py-2 text-xs bg-stone-50 disabled:opacity-60 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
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

                <div className="space-y-2">
                  <UniversalImageUploader
                    variant="compact"
                    folder="city-pages"
                    label="Optional Shared Social / Hero Image Override (Leave empty to use each tour's own cover photo)"
                    currentUrl={bulkOgImageOverride}
                    onImageSelected={(url) => setBulkOgImageOverride(url)}
                    buttonLabel="Upload OG Image"
                  />
                  {bulkOgImageOverride.trim() && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                      <span className="font-semibold">
                        This image will override every selected tour&apos;s own cover photo.
                      </span>
                      <button
                        type="button"
                        onClick={() => setBulkOgImageOverride('')}
                        className="font-black text-[#9b0000] hover:underline cursor-pointer shrink-0"
                      >
                        Clear Override
                      </button>
                    </div>
                  )}
                </div>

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
                      <option value="published">Published (Live + Sitemap + IndexNow)</option>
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
                      Update existing cities (never duplicates)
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
          {/* Anti-Duplicate SEO Health & 1-Click Fixer */}
          {cityPages.length > 0 && (
            <div
              className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                uniquenessStats.duplicatePageCount > 0
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs">
                {uniquenessStats.duplicatePageCount > 0 ? (
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                <div>
                  <span className="font-black block">
                    {uniquenessStats.duplicatePageCount > 0
                      ? `${uniquenessStats.duplicatePageCount} pages share duplicate or empty meta titles/descriptions`
                      : `All ${cityPages.length} city pages have unique meta titles & descriptions`}
                  </span>
                  <span className="opacity-80 tabular-nums">
                    {uniquenessStats.uniqueMetaDescCount} unique meta descriptions · {uniquenessStats.uniquePct}% uniqueness score
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {pagesWithRatesIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRemoveRatesFromSavedPages}
                    className="px-3.5 py-2 rounded-xl bg-[#9b0000] hover:bg-[#7D0000] text-white text-xs font-black transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clean Rates from Saved Pages ({pagesWithRatesIds.length})</span>
                  </button>
                )}

                {uniquenessStats.duplicatePageCount > 0 && (
                  <button
                    type="button"
                    onClick={handleFixDuplicateSeo}
                    className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-black transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Fix Duplicate Meta Descriptions ({uniquenessStats.duplicatePageCount})</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Filter Bar */}
          <div className="bg-white border border-stone-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manageSearch}
                  onChange={(e) => {
                    setManageSearch(e.target.value);
                    setManagePage(1);
                  }}
                  placeholder="Search state, city, area, tour, slug..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl outline-none focus:bg-white focus:border-[#9b0000]"
                />
              </div>

              <select
                value={manageStateFilter}
                onChange={(e) => {
                  setManageStateFilter(e.target.value);
                  setManageScopeFilter('all');
                  setManagePage(1);
                }}
                aria-label="Filter pages by State or UT"
                className="px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
              >
                <option value="all">All States &amp; UTs ({manageStateOptions.length})</option>
                {manageStateOptions.map((opt) => (
                  <option key={opt.state} value={opt.state}>
                    {opt.state} ({opt.count})
                  </option>
                ))}
              </select>

              <select
                value={manageScopeFilter}
                onChange={(e) => {
                  setManageScopeFilter(e.target.value);
                  setManagePage(1);
                }}
                aria-label="Filter pages by City or Local Area"
                className="px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
              >
                <option value="all">All Cities &amp; Local Areas</option>
                <option value="cities-only">Cities &amp; Towns Only</option>
                <option value="localities-only">All Metro Local Areas</option>
                {manageParentCityOptions.map((opt) => (
                  <option key={opt.name} value={`parent:${opt.name}`}>
                    {opt.name} Areas ({opt.count})
                  </option>
                ))}
              </select>

              <select
                value={manageDestFilter}
                onChange={(e) => {
                  setManageDestFilter(e.target.value);
                  if (e.target.value !== 'all' && e.target.value !== 'tour-city') {
                    setManageTourFilter('all');
                  }
                  setManagePage(1);
                }}
                aria-label="Filter by destination or type"
                className="px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none"
              >
                <option value="all">All Destinations, Tours &amp; Hubs</option>
                <option value="tour-city">Specific Tour + City Pages Only</option>
                <option value="hub">City Hub Pages Only</option>
                {destinationList.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>

              {tourFilterOptions.length > 0 && (
                <select
                  value={manageTourFilter}
                  onChange={(e) => {
                    setManageTourFilter(e.target.value);
                    if (e.target.value !== 'all') {
                      setManageDestFilter('tour-city');
                    }
                    setManagePage(1);
                  }}
                  aria-label="Filter by specific tour"
                  className="px-3 py-2 text-xs font-bold bg-amber-50 border border-amber-200 text-amber-950 rounded-xl outline-none"
                >
                  <option value="all">All Specific Tours ({tourFilterOptions.length})</option>
                  {tourFilterOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label} ({opt.count})
                    </option>
                  ))}
                </select>
              )}

              <select
                value={manageStatusFilter}
                onChange={(e) => {
                  setManageStatusFilter(e.target.value as any);
                  setManagePage(1);
                }}
                aria-label="Filter by status"
                className="px-3 py-2 text-xs font-bold bg-stone-50 border border-stone-200 rounded-xl outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published Only</option>
                <option value="draft">Drafts Only</option>
              </select>
            </div>

            {filteredPages.length > 0 && (
              <div className="pt-2.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-stone-600 tabular-nums">
                  Showing {Math.min((safeManagePage - 1) * MANAGE_PAGE_SIZE + 1, filteredPages.length)}–
                  {Math.min(safeManagePage * MANAGE_PAGE_SIZE, filteredPages.length)} of {filteredPages.length} pages
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleSelectAllFiltered}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold cursor-pointer"
                  >
                    {filteredPages.every((p) => selectedPageIds.includes(p.id))
                      ? 'Clear Selection'
                      : `Select All (${filteredPages.length})`}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPageIds(filteredPages.map((p) => p.id));
                      setShowBulkImageBox(true);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-black text-white font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Change Image (All {filteredPages.length})</span>
                  </button>

                  {filteredSyncableCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Replace hero & social images on ${filteredSyncableCount} pages with their linked tour/destination cover photo?`
                          )
                        ) {
                          handleSyncImagesFromLinkedTours(filteredPages.map((p) => p.id));
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Use Tour Cover Pic ({filteredSyncableCount})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDeleteAllFiltered}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete All ({filteredPages.length})</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bulk Actions Toolbar */}
          {selectedPageIds.length > 0 && (
            <div className="bg-stone-900 text-white rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-bold">
                  <span className="tabular-nums font-black text-amber-400">
                    {selectedPageIds.length}
                  </span>{' '}
                  city pages selected
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkImageBox(!showBulkImageBox)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Change Image (Bulk)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSyncImagesFromLinkedTours(selectedPageIds)}
                    className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sync Tour Cover</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBulkApplySeoTemplates}
                    className="px-3 py-1.5 rounded-lg bg-[#9b0000] hover:bg-[#7D0000] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Bulk Apply SEO</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBulkPublishStatus('published')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Publish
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
                <div className="bg-white text-stone-900 rounded-xl p-3.5 space-y-3">
                  {selectedTourCoverCandidates.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 block">
                        Quick Pick from Linked Tour / Destination Cover
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {selectedTourCoverCandidates.map((cand) => (
                          <button
                            key={cand.url}
                            type="button"
                            onClick={() => setBulkModalImage(cand.url)}
                            className={`flex items-center gap-2 pr-3 p-1 rounded-xl border text-left text-[11px] font-bold transition cursor-pointer ${
                              bulkModalImage === cand.url
                                ? 'border-[#9b0000] bg-rose-50 text-[#9b0000]'
                                : 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800'
                            }`}
                          >
                            <img
                              src={resolveDisplayImage(cand.url, mediaAssets)}
                              alt={cand.label}
                              className="w-10 h-8 rounded-lg object-cover bg-stone-200 shrink-0"
                            />
                            <span className="truncate max-w-[160px]">{cand.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <UniversalImageUploader
                    variant="compact"
                    folder="city-pages"
                    label="Or Upload / Pick Image for All Selected Pages"
                    currentUrl={bulkModalImage}
                    onImageSelected={(url) => setBulkModalImage(url)}
                    buttonLabel="Upload / Pick R2"
                  />

                  <input
                    type="text"
                    value={bulkModalImage}
                    onChange={(e) => setBulkModalImage(e.target.value)}
                    placeholder="Or paste direct image URL (https://...)"
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                  />

                  <div className="flex flex-wrap justify-end gap-2">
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
                      className="px-3.5 py-1.5 rounded-lg bg-[#9b0000] disabled:bg-stone-300 text-white text-xs font-black cursor-pointer"
                    >
                      Apply Image to {selectedPageIds.length} Pages
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Responsive Page List: Mobile Cards + Desktop Table */}
          {filteredPages.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
              <Globe className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="text-base font-black text-stone-900">No city landing pages found</h3>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Use the Bulk Generator Studio tab to create city landing pages across all {allCities.length} Indian cities in one click with automatic duplicate protection and unique AI-friendly SEO.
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
            <div className="space-y-3">
              {/* Mobile Card View (Zero Horizontal Scroll) */}
              <div className="md:hidden space-y-2.5">
                {paginatedPages.map((page) => {
                  const isSelected = selectedPageIds.includes(page.id);
                  const rawThumb = page.heroImage || page.seo?.ogImage || getFallbackCoverForPage(page);
                  const thumbUrl = rawThumb ? resolveDisplayImage(rawThumb, mediaAssets) : '';
                  return (
                    <div
                      key={page.id}
                      className={`bg-white rounded-2xl border p-3.5 space-y-3 transition ${
                        isSelected ? 'border-[#9b0000] ring-1 ring-[#9b0000]/20' : 'border-stone-200'
                      }`}
                    >
                      <div className="flex items-start gap-3">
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
                          className="w-4 h-4 mt-1 accent-[#9b0000] cursor-pointer shrink-0"
                        />

                        <button
                          type="button"
                          onClick={() => openEditModal(page)}
                          className="w-16 h-14 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0 cursor-pointer relative"
                          title="Tap to change image or edit"
                        >
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={page.title}
                              referrerPolicy="no-referrer"
                              onError={(e) => handleImageError(e, rawThumb, mediaAssets)}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-stone-400">
                              <ImageIcon className="w-5 h-5" />
                            </div>
                          )}
                        </button>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-black text-stone-900 leading-snug line-clamp-2">
                              {page.title}
                            </h4>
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
                              className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 cursor-pointer ${
                                page.status === 'published'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-stone-200 text-stone-700'
                              }`}
                            >
                              {page.status === 'published' ? 'Live' : 'Draft'}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-stone-600 font-semibold">
                            <span>{page.cityName}</span>
                            {page.pageType === 'tour-city' && (
                              <span className="font-black uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                Tour
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => navigateToCityPage(page.slug)}
                            className="text-[10px] font-mono text-[#9b0000] hover:underline truncate max-w-full block text-left cursor-pointer"
                          >
                            /{page.slug}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={() => navigateToCityPage(page.slug)}
                          className="py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(page)}
                          className="py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete "/${page.slug}"?`)) {
                              deleteCityPage(page.id);
                              setSelectedPageIds((prev) => prev.filter((id) => id !== page.id));
                            }
                          }}
                          className="py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block bg-white border border-stone-200 rounded-2xl overflow-hidden">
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
                        <th className="p-3.5 w-20">Pic</th>
                        <th className="p-3.5">Page Title &amp; Live URL</th>
                        <th className="p-3.5">City</th>
                        <th className="p-3.5">SEO Health</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-xs">
                      {paginatedPages.map((page) => {
                        const isSelected = selectedPageIds.includes(page.id);
                        const titleLen = (page.seo?.metaTitle || '').length;
                        const descLen = (page.seo?.metaDescription || '').length;
                        const rawThumb = page.heroImage || page.seo?.ogImage || getFallbackCoverForPage(page);
                        const thumbUrl = rawThumb ? resolveDisplayImage(rawThumb, mediaAssets) : '';
                        return (
                          <tr key={page.id} className="hover:bg-stone-50/70 transition">
                            <td className="p-3.5 align-middle">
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

                            <td className="p-3.5 align-middle">
                              <button
                                type="button"
                                onClick={() => openEditModal(page)}
                                className="w-16 h-11 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 hover:border-[#9b0000] transition cursor-pointer block"
                                title="Click to change image"
                              >
                                {thumbUrl ? (
                                  <img
                                    src={thumbUrl}
                                    alt={page.title}
                                    referrerPolicy="no-referrer"
                                    onError={(e) => handleImageError(e, rawThumb, mediaAssets)}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-stone-400">
                                    <ImageIcon className="w-4 h-4" />
                                  </div>
                                )}
                              </button>
                            </td>

                            <td className="p-3.5 align-middle max-w-sm">
                              <div className="font-black text-stone-900 flex flex-wrap items-center gap-1.5">
                                <span>{page.title}</span>
                                {page.pageType === 'tour-city' && (
                                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                    Tour
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => navigateToCityPage(page.slug)}
                                className="text-[11px] font-mono text-[#9b0000] hover:underline flex items-center gap-1 mt-0.5 cursor-pointer text-left"
                              >
                                <span className="truncate max-w-xs">/{page.slug}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </button>
                            </td>

                            <td className="p-3.5 align-middle">
                              <div className="font-bold text-stone-800">{page.cityName}</div>
                              <div className="text-[11px] text-stone-500">
                                {page.pageType === 'tour-city'
                                  ? page.tourTitle || page.destinationName || 'Specific Tour'
                                  : page.destinationName || 'All Tours Hub'}
                              </div>
                            </td>

                            <td className="p-3.5 align-middle space-y-1">
                              <div className="flex items-center gap-2 text-[11px] font-semibold tabular-nums flex-wrap">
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
                                {uniquenessStats.duplicateDescSet.has(
                                  (page.seo?.metaDescription || '').trim().toLowerCase()
                                ) && (
                                  <span className="text-[10px] font-black text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                                    Dup Meta
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-500 truncate max-w-xs">
                                KW: {page.seo?.focusKeyword || '—'}
                              </div>
                            </td>

                            <td className="p-3.5 align-middle">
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

                            <td className="p-3.5 align-middle text-right">
                              <div className="flex items-center justify-end gap-1.5">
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
                                  onClick={() => openEditModal(page)}
                                  className="px-2.5 py-1.5 rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 font-bold cursor-pointer inline-flex items-center gap-1"
                                  title="Edit Image, Content & SEO"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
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

              {/* Pagination */}
              {totalManagePages > 1 && (
                <div className="bg-white border border-stone-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    disabled={safeManagePage <= 1}
                    onClick={() => setManagePage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed text-stone-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <span className="font-bold text-stone-600 tabular-nums">
                    Page {safeManagePage} of {totalManagePages}
                  </span>
                  <button
                    type="button"
                    disabled={safeManagePage >= totalManagePages}
                    onClick={() => setManagePage((p) => Math.min(totalManagePages, p + 1))}
                    className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed text-stone-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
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

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs">
              {editingPage.pageType === 'tour-city' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-amber-950">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block">
                      Linked Specific Tour Package
                    </span>
                    <span className="font-bold">
                      {editingPage.tourTitle || editingPage.tourSlug || 'Selected Tour'}
                      {editingPage.tourDurationLabel ? ` (${editingPage.tourDurationLabel})` : ''}
                    </span>
                  </div>
                  {editingPage.isLocality && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200/70">
                      Local Area: {editingPage.cityName}
                    </span>
                  )}
                </div>
              )}

              {/* Prominent Hero & Social Share Image Editor right at top */}
              <div className="p-3.5 sm:p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-stone-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#9b0000]" />
                    Hero &amp; Social Share (OG) Image
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {editingLinkedTour?.coverImage && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPage({
                            ...editingPage,
                            heroImage: editingLinkedTour.coverImage,
                            seo: { ...editingPage.seo, ogImage: editingLinkedTour.coverImage },
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-black cursor-pointer"
                      >
                        Use Tour Cover Pic
                      </button>
                    )}
                    {(editingPage.heroImage || editingPage.seo?.ogImage) && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPage({
                            ...editingPage,
                            heroImage: '',
                            seo: { ...editingPage.seo, ogImage: '' },
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                      >
                        Clear Image
                      </button>
                    )}
                  </div>
                </div>

                {(() => {
                  const previewRaw = editingPage.heroImage || editingPage.seo?.ogImage || '';
                  const previewSrc = previewRaw ? resolveDisplayImage(previewRaw, mediaAssets) : '';
                  return (
                    <div className="aspect-[16/9] max-h-48 w-full rounded-xl overflow-hidden border border-stone-200 bg-stone-200 relative">
                      {previewSrc ? (
                        <img
                          src={previewSrc}
                          alt={editingPage.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => handleImageError(e, previewRaw, mediaAssets)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-stone-500 gap-1">
                          <ImageIcon className="w-7 h-7 opacity-50" />
                          <span className="text-[11px] font-semibold">No custom image set</span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                <UniversalImageUploader
                  variant="compact"
                  folder="city-pages"
                  label="Upload New Image or Pick from R2 Library"
                  currentUrl={editingPage.heroImage || editingPage.seo?.ogImage || ''}
                  onImageSelected={(url) =>
                    setEditingPage({
                      ...editingPage,
                      heroImage: url,
                      seo: { ...editingPage.seo, ogImage: url },
                    })
                  }
                  buttonLabel="Upload / Pick R2"
                />

                <input
                  type="text"
                  value={editingPage.heroImage || editingPage.seo?.ogImage || ''}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      heroImage: e.target.value,
                      seo: { ...editingPage.seo, ogImage: e.target.value },
                    })
                  }
                  placeholder="Or paste direct image URL (https://...)"
                  className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl outline-none focus:border-[#9b0000]"
                />

                {editingSiblingPages.length > 0 && (
                  <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyImageToSiblings}
                      onChange={(e) => setApplyImageToSiblings(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-[#9b0000] cursor-pointer shrink-0"
                    />
                    <span className="text-[11px] font-bold text-amber-950 leading-snug">
                      Also apply this image to all {editingSiblingPages.length} other pages of{' '}
                      <span className="underline">
                        {editingPage.pageType === 'tour-city'
                          ? editingPage.tourTitle || 'this tour'
                          : editingPage.destinationName || 'this destination'}
                      </span>
                    </span>
                  </label>
                )}
              </div>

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

            <div className="px-4 sm:px-6 py-3.5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2.5 bg-stone-50">
              <button
                type="button"
                onClick={() => {
                  const targetId = editingOriginalId || editingPage.id;
                  if (window.confirm(`Delete "/${editingPage.slug}"?`)) {
                    deleteCityPage(targetId);
                    setSelectedPageIds((prev) => prev.filter((id) => id !== targetId));
                    setEditingPage(null);
                    setEditingOriginalId(null);
                    showToast(`Deleted /${editingPage.slug}`);
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Page</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPage(null);
                    setEditingOriginalId(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextImg = editingPage.heroImage ?? editingPage.seo?.ogImage ?? '';
                    const updated: CityLandingPage = {
                      ...editingPage,
                      heroImage: nextImg,
                      seo: {
                        ...editingPage.seo,
                        ogImage: nextImg,
                        canonicalUrl: `https://holidayshunt.com/${editingPage.slug}`,
                        noIndex: editingPage.status === 'draft',
                      },
                      updatedAt: new Date().toISOString(),
                    };
                    updateCityPage(updated);

                    if (applyImageToSiblings && editingSiblingPages.length > 0) {
                      const siblingIds = editingSiblingPages.map((p) => p.id);
                      updateCityPagesBulk(siblingIds, (p) => ({
                        ...p,
                        heroImage: nextImg,
                        seo: {
                          ...p.seo,
                          ogImage: nextImg,
                        },
                        updatedAt: new Date().toISOString(),
                      }));
                      showToast(
                        `Saved /${updated.slug} and updated image on ${siblingIds.length + 1} total pages.`
                      );
                    } else {
                      showToast(`Saved updates for /${updated.slug}`);
                    }
                    setEditingPage(null);
                    setEditingOriginalId(null);
                    setApplyImageToSiblings(false);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#9b0000] hover:bg-[#7D0000] text-white text-xs font-black cursor-pointer"
                >
                  {applyImageToSiblings && editingSiblingPages.length > 0
                    ? `Save & Update ${editingSiblingPages.length + 1} Pages`
                    : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

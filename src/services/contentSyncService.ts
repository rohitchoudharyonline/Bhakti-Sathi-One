/**
 * Cross-Browser Content Synchronization Service
 * 
 * Ensures D1/server content is the authoritative source of truth when online,
 * loads server content before public/CMS rendering, prevents stale localStorage
 * from overwriting server data, and provides reliable multi-browser consistency.
 */

import { saveAllMediaAssetsToDb } from '../utils/mediaStorage';
import { loadCityPagesFromIdb, saveCityPagesToIdb } from '../utils/cityPagesStorage';
import { DestinationMeta } from '../data/destinationsData';
import type { CityLandingPage } from '../types/cms';

export interface SyncedRegistryDef {
  id: string;
  storageKey: string;
  title: string;
  contentType: string;
}

export const SYNCED_REGISTRIES: SyncedRegistryDef[] = [
  { id: 'registry-packages', storageKey: 'hh_tour_packages_v2', title: 'Tour Packages Registry', contentType: 'shared_local_state' },
  { id: 'registry-deleted-packages', storageKey: 'hh_deleted_package_ids', title: 'Deleted Package IDs', contentType: 'shared_local_state' },
  { id: 'registry-destinations', storageKey: 'hh_destinations_registry_v2', title: 'Destinations Registry', contentType: 'shared_local_state' },
  { id: 'registry-temples', storageKey: 'hh_temples_places_v1', title: 'Temples and Sacred Places', contentType: 'shared_local_state' },
  { id: 'registry-blog-posts-v2', storageKey: 'hh_blog_posts_v2', title: 'Blog Posts Registry', contentType: 'shared_local_state' },
  { id: 'registry-deleted-blog-posts', storageKey: 'hh_deleted_blog_post_ids', title: 'Deleted Blog Post IDs', contentType: 'shared_local_state' },
  { id: 'registry-deleted-blog-categories', storageKey: 'hh_deleted_blog_category_ids', title: 'Deleted Blog Category IDs', contentType: 'shared_local_state' },
  { id: 'registry-blog-posts', storageKey: 'hh_blog_posts_v1', title: 'Legacy Blog Posts Registry', contentType: 'shared_local_state' },
  { id: 'registry-blog-categories-v2', storageKey: 'hh_blog_categories_v2', title: 'Blog Categories Registry', contentType: 'shared_local_state' },
  { id: 'registry-blog-categories', storageKey: 'hh_blog_categories_v1', title: 'Legacy Blog Categories Registry', contentType: 'shared_local_state' },
  { id: 'registry-guides-v2', storageKey: 'hh_guide_articles_v2', title: 'Guides Registry', contentType: 'shared_local_state' },
  { id: 'registry-deleted-guides', storageKey: 'hh_deleted_guide_ids', title: 'Deleted Guide IDs', contentType: 'shared_local_state' },
  { id: 'registry-guide-categories-v2', storageKey: 'hh_guide_categories_v2', title: 'Guide Categories Registry', contentType: 'shared_local_state' },
  { id: 'registry-deleted-guide-categories', storageKey: 'hh_deleted_guide_category_ids', title: 'Deleted Guide Category IDs', contentType: 'shared_local_state' },
  { id: 'registry-guides', storageKey: 'hh_guides_v1', title: 'Legacy Guides Registry', contentType: 'shared_local_state' },
  { id: 'registry-guide-categories', storageKey: 'hh_guide_categories_v1', title: 'Guide Categories Registry', contentType: 'shared_local_state' },
  { id: 'registry-custom-pages-v2', storageKey: 'hh_custom_pages_v2', title: 'Custom Pages Registry', contentType: 'shared_local_state' },
  { id: 'registry-custom-pages', storageKey: 'hh_custom_pages_v1', title: 'Legacy Custom Pages Registry', contentType: 'shared_local_state' },
  { id: 'registry-city-pages-v1', storageKey: 'hh_city_landing_pages_v1', title: 'City SEO Landing Pages Registry', contentType: 'shared_local_state' },
  { id: 'registry-deleted-city-pages', storageKey: 'hh_deleted_city_page_ids', title: 'Deleted City Landing Page IDs', contentType: 'shared_local_state' },
  { id: 'registry-page-seo', storageKey: 'hh_page_seo_configs_v1', title: 'Page SEO Configs Registry', contentType: 'shared_local_state' },
  { id: 'registry-media-assets-v2', storageKey: 'hh_media_assets_v2', title: 'Media Assets Registry', contentType: 'shared_local_state' },
  { id: 'registry-media-assets', storageKey: 'hh_media_assets_v1', title: 'Legacy Media Assets Registry', contentType: 'shared_local_state' },
  { id: 'registry-inquiries-v2', storageKey: 'hh_booking_inquiries_v2', title: 'Booking Inquiries & Tours Registry', contentType: 'shared_local_state' },
  { id: 'registry-settings-v2', storageKey: 'hh_agency_settings_v2', title: 'Agency Settings Registry', contentType: 'shared_local_state' },
  { id: 'registry-settings', storageKey: 'hh_system_settings_v1', title: 'Legacy Agency Settings Registry', contentType: 'shared_local_state' },
];

const REGISTRY_BY_KEY = new Map<string, SyncedRegistryDef>(
  SYNCED_REGISTRIES.map((r) => [r.storageKey, r])
);
function normalizeDestinationRegistry(value: unknown): Record<string, any> {
  let parsed: any = value;
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed); } catch { return {}; }
  }
  if (Array.isArray(parsed)) {
    const map: Record<string, any> = {};
    for (const destination of parsed) {
      const slug = String(destination?.slug || destination?.id || '').toLowerCase().trim();
      if (slug && destination && typeof destination === 'object') map[slug] = destination;
    }
    return map;
  }
  if (parsed && typeof parsed === 'object') return parsed as Record<string, any>;
  return {};
}

// Preserve every destination created in the CMS. The registry must not
// silently discard valid destination slugs during save, hydration, or refresh.
function cleanDestinationRegistry(value: unknown): Record<string, any> {
  const map = normalizeDestinationRegistry(value);
  const cleaned: Record<string, any> = {};
  for (const [slug, destination] of Object.entries(map)) {
    if (destination) cleaned[slug] = destination;
  }
  return cleaned;
}

const DISALLOWED_DUMMY_PACKAGE_IDS = new Set([
  'pkg-kashmir-01', 'pkg-kashmir-02', 'pkg-kashmir-03', 'pkg-kashmir-04',
  'pkg-jammu-01', 'pkg-jammu-02', 'pkg-ladakh-01',
]);

// These are the three real Holidays Hunt tours. They must never be hidden
// by an old browser/server deletion tombstone after the approved restore.
const PROTECTED_REAL_TOUR_IDS = new Set([
  'pkg-1789721050903',
  'pkg-1789720939137',
  'pkg-1789411062209',
]);
const PROTECTED_REAL_TOUR_SLUGS = new Set([
  'kashmir-pilgrimage-tour-package',
  '6-days-kashmir-honeymoon-package-srinagar-gulmarg-pahalgam',
  'kashmir-tour-package-5-nights-6-days',
  '5-days-kashmir-tour-itinerary',
]);

// These were seeded into the CMS but were never created by the site owner.
// They are permanently filtered from every server/browser hydration.
const PURGED_BLOG_POST_IDS = new Set([
  'post-kashmir-best-time',
  'post-vaishno-devi-helicopter-guide',
]);
const PURGED_BLOG_CATEGORY_IDS = new Set([
  'cat-kashmir',
  'cat-tips-rates',
  'cat-spiritual',
]);

export const PURGED_DUMMY_INQUIRY_IDS = new Set([
  'HH76868',
  'HH41920',
  'HH89123',
  'HH65201',
  'HH52391',
  'HH43592',
  'HH21659',
]);

const REGISTRY_BY_ID = new Map<string, SyncedRegistryDef>(
  SYNCED_REGISTRIES.map((r) => [r.id, r])
);

export const SHARED_STORAGE_KEYS = new Set<string>(
  SYNCED_REGISTRIES.map((r) => r.storageKey)
);

interface ServerContentRow {
  id: string;
  content_type?: string;
  title?: string;
  slug?: string;
  status?: string;
  structured_content?: unknown;
  updated_at?: string;
  created_at?: string;
}

interface DecodedRegistryItem {
  id: string;
  storageKey: string;
  value: string;
  updatedAt?: string;
}

// In-memory locks and synchronization status tracking
let isHydrating = false;
let isInitialized = false;
let inFlightLoadPromise: Promise<boolean> | null = null;
const inFlightPushes = new Map<string, Promise<boolean>>();
const pendingSyncQueue = new Map<string, { value: string; options: { allowMediaDeletion?: boolean; allowTourDeletion?: boolean } }>();
const lastSyncedTimestamps = new Map<string, number>();

const PENDING_TOUR_SYNC_KEY = 'hh_pending_tour_sync_ids';
const LAST_TOUR_WRITE_KEY = 'hh_tour_packages_last_write_at';
const LAST_DEST_WRITE_KEY = 'hh_destinations_last_write_at';
const RECENT_WRITE_BYPASS_MS = 10 * 60 * 1000; // 10 min bypass after CMS edit in this browser

function getRecentWriteTimestamp(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(key);
    const ts = raw ? Number(raw) : 0;
    return Number.isFinite(ts) && ts > 0 ? ts : 0;
  } catch {
    return 0;
  }
}

function markRecentWrite(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, String(Date.now()));
  } catch {}
}

export function getPendingTourSyncIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PENDING_TOUR_SYNC_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((x) => String(x || '').trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function markTourPackagesPendingSync(ids: string[]): void {
  if (typeof window === 'undefined' || !Array.isArray(ids) || ids.length === 0) return;
  try {
    const current = new Set(getPendingTourSyncIds());
    for (const id of ids) {
      const clean = String(id || '').trim();
      if (clean) current.add(clean);
    }
    window.localStorage.setItem(PENDING_TOUR_SYNC_KEY, JSON.stringify(Array.from(current)));
  } catch {}
}

export function clearPendingTourSyncIds(ids?: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (!ids) {
      window.localStorage.removeItem(PENDING_TOUR_SYNC_KEY);
      return;
    }
    const removeSet = new Set(ids.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean));
    const remaining = getPendingTourSyncIds().filter((id) => !removeSet.has(id.toLowerCase()));
    if (remaining.length === 0) {
      window.localStorage.removeItem(PENDING_TOUR_SYNC_KEY);
    } else {
      window.localStorage.setItem(PENDING_TOUR_SYNC_KEY, JSON.stringify(remaining));
    }
  } catch {}
}

/**
 * Extracts rows from different possible backend envelope formats:
 * { data: [...] }, { contents: [...] }, { results: [...] }, or direct array [...].
 */
function extractRowsFromPayload(payload: unknown): ServerContentRow[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload as ServerContentRow[];
  if (typeof payload === 'object' && payload !== null) {
    const p = payload as Record<string, unknown>;
    if (Array.isArray(p.data)) return p.data as ServerContentRow[];
    if (Array.isArray(p.contents)) return p.contents as ServerContentRow[];
    if (Array.isArray(p.results)) return p.results as ServerContentRow[];
  }
  return [];
}

/**
 * Safely parses structured_content whether returned as an object, JSON string, or null.
 */
function decodeServerRow(row: ServerContentRow): DecodedRegistryItem | null {
  if (!row || typeof row !== 'object') return null;

  let structured: unknown = row.structured_content;
  if (typeof structured === 'string') {
    try {
      structured = JSON.parse(structured);
    } catch {
      structured = null;
    }
  }

  if (structured && typeof structured === 'object') {
    const s = structured as Record<string, unknown>;
    const storageKey = typeof s.storageKey === 'string' ? s.storageKey : undefined;
    let value = s.value;

    if (storageKey && SHARED_STORAGE_KEYS.has(storageKey)) {
      const strValue = typeof value === 'string' ? value : JSON.stringify(value ?? '');
      return {
        id: row.id,
        storageKey,
        value: strValue,
        updatedAt: row.updated_at,
      };
    }
  }

  // Fallback: match by row.id or row.slug if mapped to a registry
  const reg = REGISTRY_BY_ID.get(row.id) || (row.slug ? REGISTRY_BY_KEY.get(row.slug) : undefined);
  if (reg && structured && typeof structured === 'object') {
    const val = typeof (structured as any).value === 'string'
      ? (structured as any).value
      : JSON.stringify(structured);
    return {
      id: reg.id,
      storageKey: reg.storageKey,
      value: val,
      updatedAt: row.updated_at,
    };
  }

  return null;
}

/**
 * Loads all authoritative content from D1 before app renders.
 * Applies server data to localStorage and marks timestamps.
 */

/**
 * Removes browser-local copies of shared registries before server hydration.
 * The server database is the only source of truth for shared public/CMS content.
 */
export function clearSharedRegistryCache() {
  const wasHydrating = isHydrating;
  isHydrating = true;
  try {
    // Keep the three approved real tours available during a transient server
    // failure. The authoritative D1 copy will replace this cache when it loads.
    let preservedPackages: string | null = null;
    try {
      const raw = window.localStorage.getItem('hh_tour_packages_v2');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const approved = parsed.filter((pkg: any) => {
            const id = String(pkg?.id || '');
            const slug = String(pkg?.slug || '').trim().toLowerCase();
            return !DISALLOWED_DUMMY_PACKAGE_IDS.has(id);
          });
          if (approved.length > 0) preservedPackages = JSON.stringify(approved);
        }
      }
    } catch {}

    // Keep user's real booking inquiries safe from any clearing
    let preservedInquiries: string | null = null;
    try {
      const rawInq = window.localStorage.getItem('hh_booking_inquiries_v2');
      if (rawInq) {
        const parsed = JSON.parse(rawInq);
        if (Array.isArray(parsed)) {
          const approved = parsed.filter((inq: any) => !PURGED_DUMMY_INQUIRY_IDS.has(String(inq?.id || '')));
          if (approved.length > 0) preservedInquiries = JSON.stringify(approved);
        }
      }
    } catch {}

    for (const reg of SYNCED_REGISTRIES) {
      try {
        // Keep deletion tombstones, destinations, city pages, and real user bookings safe from transient clears!
        if (
          reg.storageKey !== 'hh_deleted_blog_post_ids' &&
          reg.storageKey !== 'hh_deleted_blog_category_ids' &&
          reg.storageKey !== 'hh_deleted_city_page_ids' &&
          reg.storageKey !== 'hh_city_landing_pages_v1' &&
          reg.storageKey !== 'hh_destinations_registry_v2' &&
          reg.storageKey !== 'hh_booking_inquiries_v2'
        ) {
          window.localStorage.removeItem(reg.storageKey);
          window.localStorage.removeItem(`_sync_time_${reg.storageKey}`);
        }
      } catch {}
    }
    // Explicitly clear legacy/current blog registries so an old browser cannot
    // resurrect the removed seeded records.
    for (const key of ['hh_blog_posts_v2', 'hh_blog_posts_v1', 'hh_blog_categories_v2', 'hh_blog_categories_v1']) {
      try { window.localStorage.removeItem(key); } catch {}
    }

    if (preservedPackages) {
      window.localStorage.setItem('hh_tour_packages_v2', preservedPackages);
    }
    if (preservedInquiries) {
      window.localStorage.setItem('hh_booking_inquiries_v2', preservedInquiries);
    }
  } finally {
    isHydrating = wasHydrating;
  }
}

export async function loadAuthoritativeServerContent(options?: { forceFresh?: boolean }): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (inFlightLoadPromise && !options?.forceFresh) {
    return inFlightLoadPromise;
  }
  const task = runLoadAuthoritativeServerContent(Boolean(options?.forceFresh));
  inFlightLoadPromise = task;
  try {
    return await task;
  } finally {
    if (inFlightLoadPromise === task) inFlightLoadPromise = null;
  }
}

async function runLoadAuthoritativeServerContent(forceFresh: boolean): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    // Preserve CMS-created Guides/Categories before clearing browser registries.
    // Keep both the new V2 registry and the old V1 migration key. This is important
    // when a guide was saved locally but its D1 write was interrupted: refresh must
    // not delete the user's guide before we have a confirmed server copy.
    let localGuidesForMigration: string | null = null;
    let localGuideCategoriesForMigration: string | null = null;
    try {
      const collectCustom = (keys: string[], idPattern: RegExp): string | null => {
        const merged = new Map<string, any>();
        for (const key of keys) {
          try {
            const raw = window.localStorage.getItem(key);
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) continue;
            for (const item of parsed) {
              const id = String(item?.id || '');
              if (idPattern.test(id)) merged.set(id, item);
            }
          } catch {}
        }
        return merged.size ? JSON.stringify(Array.from(merged.values())) : null;
      };
      localGuidesForMigration = collectCustom(
        ['hh_guide_articles_v2', 'hh_guide_articles_v1'],
        /^guide-\d+$/
      );
      localGuideCategoriesForMigration = collectCustom(
        ['hh_guide_categories_v2', 'hh_guide_categories_v1'],
        /^cat-\d+$/
      );
    } catch {}

    // Preserve any existing local media metadata so uploads made before server
    // persistence was enabled can be migrated into the authoritative registry.
    let localMediaForMigration: string | null = null;
    try {
      const rawMedia = window.localStorage.getItem('hh_media_assets_v2');
      if (rawMedia) {
        const parsedMedia = JSON.parse(rawMedia);
        if (Array.isArray(parsedMedia) && parsedMedia.length > 0) {
          // dataUrl is only a browser preview and can be very large; R2 URL/path
          // is the durable asset reference that should be shared through D1.
          localMediaForMigration = JSON.stringify(
            parsedMedia.map(({ dataUrl, ...asset }: any) => asset)
          );
        }
      }
    } catch {}

    // Preserve user-created booking inquiries so they are never lost on reload
    let localInquiriesForMigration: string | null = null;
    try {
      const rawInq = window.localStorage.getItem('hh_booking_inquiries_v2');
      if (rawInq) {
        const parsed = JSON.parse(rawInq);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const approved = parsed.filter((inq: any) => !PURGED_DUMMY_INQUIRY_IDS.has(String(inq?.id || '')));
          if (approved.length > 0) localInquiriesForMigration = JSON.stringify(approved);
        }
      }
    } catch {}

    // Preserve any locally created/edited tour packages that have not yet been
    // confirmed by D1 (or were just edited in this browser) so an interrupted
    // sync, CDN cache lag, or page reload cannot revert them.
    let pendingLocalPackages: any[] = [];
    let allLocalPackagesSnapshot: any[] = [];
    const lastLocalTourWriteAt = getRecentWriteTimestamp(LAST_TOUR_WRITE_KEY);
    const hasRecentLocalTourWrite = lastLocalTourWriteAt > 0 && (Date.now() - lastLocalTourWriteAt) < RECENT_WRITE_BYPASS_MS;
    try {
      const pendingIds = new Set(getPendingTourSyncIds().map((x) => x.toLowerCase()));
      const rawPkgs = window.localStorage.getItem('hh_tour_packages_v2');
      if (rawPkgs) {
        const parsedPkgs = JSON.parse(rawPkgs);
        if (Array.isArray(parsedPkgs)) {
          allLocalPackagesSnapshot = parsedPkgs.filter((pkg: any) => {
            const id = String(pkg?.id || '').trim().toLowerCase();
            return id && !DISALLOWED_DUMMY_PACKAGE_IDS.has(String(pkg?.id || ''));
          });
          if (pendingIds.size > 0) {
            pendingLocalPackages = allLocalPackagesSnapshot.filter((pkg: any) => {
              const id = String(pkg?.id || '').trim().toLowerCase();
              return id && pendingIds.has(id);
            });
          }
        }
      }
    } catch {}

    // Skip background auto-refresh if a chunked city upload is actively running
    // so switching tabs mid-upload never fetches the older manifest and clobbers fresh pages.
    if (inFlightCityPush) {
      return false;
    }

    // Preserve locally created/edited destinations (and explicit deletion tombstones)
    // before hydration so a destination like Thailand never vanishes if its PUT failed.
    let localDestinationsForMigration: Record<string, any> = {};
    let localDeletedDestinationSlugs = new Set<string>();
    try {
      const rawDelDests = window.localStorage.getItem('hh_deleted_destination_slugs');
      if (rawDelDests) {
        const parsedDel = JSON.parse(rawDelDests);
        if (Array.isArray(parsedDel)) {
          localDeletedDestinationSlugs = new Set(
            parsedDel.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean)
          );
        }
      }
      const rawDestsV2 = window.localStorage.getItem('hh_destinations_registry_v2');
      const rawDestsV1 = window.localStorage.getItem('hh_destinations_registry_v1');
      const mapV1 = rawDestsV1 ? cleanDestinationRegistry(rawDestsV1) : {};
      const mapV2 = rawDestsV2 ? cleanDestinationRegistry(rawDestsV2) : {};
      localDestinationsForMigration = { ...mapV1, ...mapV2 };
    } catch {}

    // Preserve ALL locally created/updated city landing pages from BOTH localStorage
    // AND IndexedDB (which has no 5MB quota limit). Always read both sources so a
    // smaller/stale localStorage cache can never mask a larger IndexedDB backup.
    let localCitiesFromStorage: any[] = [];
    let localCitiesFromIdb: any[] = [];
    try {
      const rawCityPages = window.localStorage.getItem('hh_city_landing_pages_v1');
      if (rawCityPages) {
        const parsedCityPages = JSON.parse(rawCityPages);
        if (Array.isArray(parsedCityPages) && parsedCityPages.length > 0) {
          localCitiesFromStorage = parsedCityPages;
        }
      }
    } catch {}
    try {
      const idbCities = await loadCityPagesFromIdb();
      if (Array.isArray(idbCities) && idbCities.length > 0) {
        localCitiesFromIdb = idbCities;
      }
    } catch {}

    // Purge stale browser copies first so legacy/dummy content cannot flash or be pushed back.
    clearSharedRegistryCache();

    const lowerPath = window.location.pathname.toLowerCase();
    const isCmsFreshView =
      lowerPath === '/admin-rudra-0712' ||
      lowerPath.startsWith('/admin-rudra-0712/') ||
      lowerPath.startsWith('/cms') ||
      lowerPath.startsWith('/admin');

    const lastLocalDestWriteAt = getRecentWriteTimestamp(LAST_DEST_WRITE_KEY);
    const hasRecentLocalWrite =
      hasRecentLocalTourWrite ||
      (lastLocalDestWriteAt > 0 && (Date.now() - lastLocalDestWriteAt) < RECENT_WRITE_BYPASS_MS);
    const shouldBypassCache = isCmsFreshView || forceFresh || hasRecentLocalWrite;

    const contentsUrl = shouldBypassCache
      ? '/api/contents?type=shared_local_state&_nocache=' + Date.now()
      : '/api/contents?type=shared_local_state';
    const response = await fetch(contentsUrl, shouldBypassCache
      ? {
          credentials: 'include',
          cache: 'no-store',
          headers: {
            'Accept': 'application/json',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
          },
        }
      : {
          credentials: 'same-origin',
          headers: { 'Accept': 'application/json' },
        });

    if (!response.ok) {
      console.warn(`[ContentSync] Server returned status ${response.status}. Restoring locally-created guides instead of losing them.`);
      if (localGuidesForMigration) {
        try { window.localStorage.setItem('hh_guide_articles_v2', localGuidesForMigration); } catch {}
      }
      if (localGuideCategoriesForMigration) {
        try { window.localStorage.setItem('hh_guide_categories_v2', localGuideCategoriesForMigration); } catch {}
      }
      if (localCitiesFromIdb.length > 0 || localCitiesFromStorage.length > 0) {
        const fallbackCities = localCitiesFromIdb.length >= localCitiesFromStorage.length
          ? localCitiesFromIdb
          : localCitiesFromStorage;
        try { window.localStorage.setItem('hh_city_landing_pages_v1', JSON.stringify(fallbackCities)); } catch {}
      }
      if (pendingLocalPackages.length > 0) {
        try {
          const rawCurrent = window.localStorage.getItem('hh_tour_packages_v2');
          const current = rawCurrent ? JSON.parse(rawCurrent) : [];
          const mergedMap = new Map<string, any>();
          for (const pkg of pendingLocalPackages) {
            const id = String(pkg?.id || '').trim();
            if (id) mergedMap.set(id.toLowerCase(), pkg);
          }
          if (Array.isArray(current)) {
            for (const pkg of current) {
              const id = String(pkg?.id || '').trim();
              if (id && !mergedMap.has(id.toLowerCase())) mergedMap.set(id.toLowerCase(), pkg);
            }
          }
          window.localStorage.setItem('hh_tour_packages_v2', JSON.stringify(Array.from(mergedMap.values())));
        } catch {}
      }
      return false;
    }

    const payload = await response.json().catch(() => null);
    const rows = extractRowsFromPayload(payload);

    if (rows.length === 0) {
      // If the server temporarily returns no shared rows, preserve genuinely
      // CMS-created guides/categories locally and retry their D1 sync. Never
      // let a transient/empty response erase a user's new guide on refresh.
      if (localGuidesForMigration) {
        try {
          window.localStorage.setItem('hh_guide_articles_v2', localGuidesForMigration);
          void syncRegistryToServer('hh_guide_articles_v2', localGuidesForMigration);
        } catch {}
      }
      if (localGuideCategoriesForMigration) {
        try {
          window.localStorage.setItem('hh_guide_categories_v2', localGuideCategoriesForMigration);
          void syncRegistryToServer('hh_guide_categories_v2', localGuideCategoriesForMigration);
        } catch {}
      }
      if (Object.keys(localDestinationsForMigration).length > 0) {
        try {
          const serializedDests = JSON.stringify(localDestinationsForMigration);
          window.localStorage.setItem('hh_destinations_registry_v2', serializedDests);
          void syncRegistryToServer('hh_destinations_registry_v2', serializedDests);
        } catch {}
      }
      if (localCitiesFromIdb.length > 0 || localCitiesFromStorage.length > 0) {
        const fallbackCities = localCitiesFromIdb.length >= localCitiesFromStorage.length
          ? localCitiesFromIdb
          : localCitiesFromStorage;
        const serializedCities = JSON.stringify(fallbackCities);
        try { window.localStorage.setItem('hh_city_landing_pages_v1', serializedCities); } catch {}
        void syncRegistryToServer('hh_city_landing_pages_v1', serializedCities);
      }
      if (pendingLocalPackages.length > 0) {
        try {
          const rawCurrent = window.localStorage.getItem('hh_tour_packages_v2');
          const current = rawCurrent ? JSON.parse(rawCurrent) : [];
          const mergedMap = new Map<string, any>();
          for (const pkg of pendingLocalPackages) {
            const id = String(pkg?.id || '').trim();
            if (id) mergedMap.set(id.toLowerCase(), pkg);
          }
          if (Array.isArray(current)) {
            for (const pkg of current) {
              const id = String(pkg?.id || '').trim();
              if (id && !mergedMap.has(id.toLowerCase())) mergedMap.set(id.toLowerCase(), pkg);
            }
          }
          const serialized = JSON.stringify(Array.from(mergedMap.values()));
          window.localStorage.setItem('hh_tour_packages_v2', serialized);
          void syncRegistryToServer('hh_tour_packages_v2', serialized);
        } catch {}
      }
      return false;
    }

    const serverItemsByKey = new Map<string, DecodedRegistryItem>();
    for (const row of rows) {
      const decoded = decodeServerRow(row);
      if (!decoded) continue;

      // A legacy migration or older deployment can leave duplicate D1 rows
      // for the same shared registry key. Always prefer the newest server
      // version so an older tour registry cannot replace the current one.
      const existing = serverItemsByKey.get(decoded.storageKey);
      if (!existing) {
        serverItemsByKey.set(decoded.storageKey, decoded);
        continue;
      }

      // The registry's canonical ID is authoritative when legacy duplicate
      // rows exist. A newer random/legacy row must not replace it.
      const canonicalId = REGISTRY_BY_KEY.get(decoded.storageKey)?.id;
      const existingIsCanonical = existing.id === canonicalId;
      const decodedIsCanonical = decoded.id === canonicalId;

      if (decodedIsCanonical && !existingIsCanonical) {
        serverItemsByKey.set(decoded.storageKey, decoded);
        continue;
      }
      if (existingIsCanonical && !decodedIsCanonical) {
        continue;
      }

      const existingTime = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
      const decodedTime = decoded.updatedAt ? new Date(decoded.updatedAt).getTime() : 0;
      if (decodedTime >= existingTime) {
        serverItemsByKey.set(decoded.storageKey, decoded);
      }
    }

    // Merge genuinely CMS-created local Guides/Categories into the server registry.
    // Do this even when D1 already contains older guides: otherwise a guide saved in
    // this browser but missed by a previous server write would be erased on refresh.
    // Old seeded records are excluded by the timestamp-based ID filter above.
    const mergeLocalGuidesIntoServer = (
      storageKey: 'hh_guide_articles_v2' | 'hh_guide_categories_v2',
      localValue: string | null,
      registryId: string
    ) => {
      if (!localValue) return;
      try {
        const localItems = JSON.parse(localValue);
        if (!Array.isArray(localItems) || localItems.length === 0) return;
        const serverItem = serverItemsByKey.get(storageKey);
        const serverItems = serverItem ? JSON.parse(serverItem.value) : [];
        const merged = new Map<string, any>();
        if (Array.isArray(serverItems)) {
          for (const item of serverItems) {
            const id = String(item?.id || '').trim();
            if (id) merged.set(id, item);
          }
        }
        for (const item of localItems) {
          const id = String(item?.id || '').trim();
          if (id) merged.set(id, item);
        }
        serverItemsByKey.set(storageKey, {
          id: registryId,
          storageKey,
          value: JSON.stringify(Array.from(merged.values())),
          updatedAt: new Date().toISOString(),
        });
      } catch {}
    };

    mergeLocalGuidesIntoServer(
      'hh_guide_articles_v2',
      localGuidesForMigration,
      'registry-guides-v2'
    );
    mergeLocalGuidesIntoServer(
      'hh_guide_categories_v2',
      localGuideCategoriesForMigration,
      'registry-guide-categories-v2'
    );

    // If the media registry does not exist yet, migrate the existing browser
    // library once. This preserves uploads already present in R2 while making
    // their metadata survive logout/login and work across browsers.
    let mediaRegistryMigrated = false;
    if (!serverItemsByKey.has('hh_media_assets_v2') && localMediaForMigration) {
      serverItemsByKey.set('hh_media_assets_v2', {
        id: 'registry-media-assets-v2',
        storageKey: 'hh_media_assets_v2',
        value: localMediaForMigration,
        updatedAt: new Date().toISOString(),
      });
      mediaRegistryMigrated = true;
    }

    // Merge server destinations with non-deleted local destinations so newly created
    // destinations (e.g., Thailand) never disappear on refresh or tab switch if their
    // earlier server PUT was interrupted or failed.
    let destinationsNeedRetrySync = false;
    try {
      const destinationItem = serverItemsByKey.get('hh_destinations_registry_v2');
      const serverDestMap = destinationItem ? cleanDestinationRegistry(destinationItem.value) : {};
      const mergedDestMap: Record<string, any> = {};
      for (const [slug, dest] of Object.entries(serverDestMap)) {
        const cleanSlug = String(slug || '').trim().toLowerCase();
        if (cleanSlug && dest && !localDeletedDestinationSlugs.has(cleanSlug)) {
          mergedDestMap[cleanSlug] = dest;
        }
      }
      for (const [slug, localDest] of Object.entries(localDestinationsForMigration)) {
        const cleanSlug = String(slug || '').trim().toLowerCase();
        if (!cleanSlug || !localDest || localDeletedDestinationSlugs.has(cleanSlug)) continue;
        const existing = mergedDestMap[cleanSlug];
        if (!existing) {
          mergedDestMap[cleanSlug] = localDest;
          destinationsNeedRetrySync = true;
        } else {
          const existingTs = new Date(existing?.updated_at || existing?.updatedAt || 0).getTime() || 0;
          const localTs = new Date(localDest?.updated_at || localDest?.updatedAt || 0).getTime() || 0;
          if (localTs > existingTs) {
            mergedDestMap[cleanSlug] = localDest;
            destinationsNeedRetrySync = true;
          }
        }
      }
      if (Object.keys(mergedDestMap).length > 0 || destinationItem) {
        serverItemsByKey.set('hh_destinations_registry_v2', {
          id: 'registry-destinations',
          storageKey: 'hh_destinations_registry_v2',
          value: JSON.stringify(mergedDestMap),
          updatedAt: new Date().toISOString(),
        });
      }
    } catch {}

    // Permanently remove only the uncreated seeded blog records. Future CMS-created
    // posts/categories remain supported.
    for (const [registryKey, purgedIds] of [
      ['hh_blog_posts_v2', PURGED_BLOG_POST_IDS],
      ['hh_blog_categories_v2', PURGED_BLOG_CATEGORY_IDS],
    ] as const) {
      const item = serverItemsByKey.get(registryKey);
      if (!item) continue;
      try {
        const parsed = JSON.parse(item.value);
        if (Array.isArray(parsed)) {
          item.value = JSON.stringify(parsed.filter((entry: any) => !purgedIds.has(String(entry?.id || ''))));
        }
      } catch {}
    }

    // Permanently remove dummy seed inquiries and preserve all real user bookings/inquiries.
    const inquiryItem = serverItemsByKey.get('hh_booking_inquiries_v2');
    try {
      const serverInquiries = inquiryItem?.value ? JSON.parse(inquiryItem.value) : [];
      const localInquiries = localInquiriesForMigration ? JSON.parse(localInquiriesForMigration) : [];
      const mergedInquiries = new Map<string, any>();
      if (Array.isArray(serverInquiries)) {
        for (const inq of serverInquiries) {
          const id = String(inq?.id || '').trim();
          if (id && !PURGED_DUMMY_INQUIRY_IDS.has(id)) {
            mergedInquiries.set(id, inq);
          }
        }
      }
      if (Array.isArray(localInquiries)) {
        for (const inq of localInquiries) {
          const id = String(inq?.id || '').trim();
          if (id && !PURGED_DUMMY_INQUIRY_IDS.has(id)) {
            mergedInquiries.set(id, inq);
          }
        }
      }
      const finalInquiriesArray = Array.from(mergedInquiries.values());
      const serializedInquiries = JSON.stringify(finalInquiriesArray);
      serverItemsByKey.set('hh_booking_inquiries_v2', {
        id: 'registry-inquiries-v2',
        storageKey: 'hh_booking_inquiries_v2',
        value: serializedInquiries,
        updatedAt: new Date().toISOString(),
      });
      window.localStorage.setItem('hh_booking_inquiries_v2', serializedInquiries);
      if (finalInquiriesArray.length > 0) {
        void syncRegistryToServer('hh_booking_inquiries_v2', serializedInquiries);
      }
    } catch {}

    const packageItem = serverItemsByKey.get('hh_tour_packages_v2');
    if (packageItem) {
      try {
        const parsed = JSON.parse(packageItem.value);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((pkg: any) => {
        const id = String(pkg?.id || '');
        const slug = String(pkg?.slug || '');
        return !DISALLOWED_DUMMY_PACKAGE_IDS.has(id);
      });
          packageItem.value = JSON.stringify(cleaned);
        }
      } catch {}
    }

    // Package deletions are permanent. Merge local and server tombstones before
    // hydrating the tour registry so an old browser can never resurrect a tour.
    const deletedPackageItem = serverItemsByKey.get('hh_deleted_package_ids');
    let deletedPackageIds = new Set<string>();
    try {
      const localRaw = window.localStorage.getItem('hh_deleted_package_ids');
      const localIds = localRaw ? JSON.parse(localRaw) : [];
      const serverIds = deletedPackageItem?.value ? JSON.parse(deletedPackageItem.value) : [];
      deletedPackageIds = new Set(
        [...(Array.isArray(serverIds) ? serverIds : []), ...(Array.isArray(localIds) ? localIds : [])]
          .map((id) => String(id ?? '').trim().toLowerCase())
          .filter(Boolean)
      );
      const mergedDeleted = JSON.stringify(Array.from(deletedPackageIds));
      const tombstoneItem = deletedPackageItem || {
        id: 'registry-deleted-packages',
        storageKey: 'hh_deleted_package_ids',
        value: '[]',
        updatedAt: new Date().toISOString(),
      };
      tombstoneItem.value = mergedDeleted;
      tombstoneItem.updatedAt = new Date().toISOString();
      serverItemsByKey.set('hh_deleted_package_ids', tombstoneItem);
      window.localStorage.setItem('hh_deleted_package_ids', mergedDeleted);
      if (deletedPackageIds.size > 0) {
        void syncRegistryToServer('hh_deleted_package_ids', mergedDeleted);
      }
    } catch {}

    let packagesNeedRetrySync = false;
    const packageItemForDeletion = serverItemsByKey.get('hh_tour_packages_v2');
    const serverPkgRowTs = packageItemForDeletion?.updatedAt ? new Date(packageItemForDeletion.updatedAt).getTime() : 0;
    const serverPkgIsStaleComparedToLocalWrite =
      hasRecentLocalTourWrite &&
      allLocalPackagesSnapshot.length > 0 &&
      serverPkgRowTs > 0 &&
      lastLocalTourWriteAt > serverPkgRowTs + 1500;

    if (packageItemForDeletion) {
      try {
        const parsed = JSON.parse(packageItemForDeletion.value);
        if (Array.isArray(parsed)) {
          let filtered = deletedPackageIds.size > 0
            ? parsed.filter((pkg: any) => {
                const id = String(pkg?.id || '').trim().toLowerCase();
                return id && !deletedPackageIds.has(id);
              })
            : parsed;

          // If this browser just saved a tour update and an edge/cache response returned
          // an older registry snapshot, never revert the user's edited tour details.
          if (serverPkgIsStaleComparedToLocalWrite) {
            const localById = new Map<string, any>();
            for (const lp of allLocalPackagesSnapshot) {
              const id = String(lp?.id || '').trim().toLowerCase();
              if (id && !deletedPackageIds.has(id)) localById.set(id, lp);
            }
            const mergedById = new Map<string, any>();
            for (const lp of localById.values()) {
              mergedById.set(String(lp.id).trim().toLowerCase(), lp);
            }
            for (const sp of filtered) {
              const id = String(sp?.id || '').trim().toLowerCase();
              if (!id || deletedPackageIds.has(id)) continue;
              const existingLocal = mergedById.get(id);
              if (!existingLocal) {
                mergedById.set(id, sp);
              } else {
                const localTs = existingLocal?.updatedAt ? new Date(existingLocal.updatedAt).getTime() : 0;
                const serverTs = sp?.updatedAt ? new Date(sp.updatedAt).getTime() : 0;
                if (serverTs > localTs) mergedById.set(id, sp);
              }
            }
            filtered = Array.from(mergedById.values());
          } else if (pendingLocalPackages.length > 0) {
            const activePending = pendingLocalPackages.filter((pkg: any) => {
              const id = String(pkg?.id || '').trim().toLowerCase();
              return id && !deletedPackageIds.has(id);
            });
            if (activePending.length > 0) {
              const pendingById = new Map<string, any>();
              for (const pkg of activePending) {
                pendingById.set(String(pkg.id).trim().toLowerCase(), pkg);
              }
              const merged = [
                ...activePending,
                ...filtered.filter((pkg: any) => {
                  const id = String(pkg?.id || '').trim().toLowerCase();
                  return id && !pendingById.has(id);
                }),
              ];
              filtered = merged;
              packagesNeedRetrySync = true;
            }
          }

          packageItemForDeletion.value = JSON.stringify(filtered);
        }
      } catch {}
    } else if (pendingLocalPackages.length > 0) {
      const activePending = pendingLocalPackages.filter((pkg: any) => {
        const id = String(pkg?.id || '').trim().toLowerCase();
        return id && !deletedPackageIds.has(id);
      });
      if (activePending.length > 0) {
        serverItemsByKey.set('hh_tour_packages_v2', {
          id: 'registry-packages',
          storageKey: 'hh_tour_packages_v2',
          value: JSON.stringify(activePending),
          updatedAt: new Date().toISOString(),
        });
        packagesNeedRetrySync = true;
      }
    }

    // Merge guide deletion tombstones from localStorage with the server copy.
    for (const tombstoneKey of ['hh_deleted_guide_ids', 'hh_deleted_guide_category_ids']) {
      try {
        const localRaw = window.localStorage.getItem(tombstoneKey);
        const serverItem = serverItemsByKey.get(tombstoneKey);
        const serverRaw = serverItem?.value;
        const localIds = localRaw ? JSON.parse(localRaw) : [];
        const serverIds = serverRaw ? JSON.parse(serverRaw) : [];
        const merged = Array.from(new Set([
          ...(Array.isArray(serverIds) ? serverIds : []),
          ...(Array.isArray(localIds) ? localIds : []),
        ].map((x) => String(x).trim().toLowerCase()).filter(Boolean)));
        const item = serverItem || {
          id: tombstoneKey === 'hh_deleted_guide_ids' ? 'registry-deleted-guides' : 'registry-deleted-guide-categories',
          storageKey: tombstoneKey,
          value: '[]',
          updatedAt: undefined,
        };
        item.value = JSON.stringify(merged);
        serverItemsByKey.set(tombstoneKey, item);
        window.localStorage.setItem(tombstoneKey, JSON.stringify(merged));
        if (merged.length > 0) void syncRegistryToServer(tombstoneKey, JSON.stringify(merged));
      } catch {}
    }

    for (const [registryKey, tombstoneKey] of [
      ['hh_guide_articles_v2', 'hh_deleted_guide_ids'],
      ['hh_guide_categories_v2', 'hh_deleted_guide_category_ids'],
    ] as const) {
      const registryItem = serverItemsByKey.get(registryKey);
      const tombstoneItem = serverItemsByKey.get(tombstoneKey);
      if (!registryItem || !tombstoneItem) continue;
      try {
        const deletedIds = new Set(JSON.parse(tombstoneItem.value).map((x: any) => String(x).trim().toLowerCase()));
        const parsed = JSON.parse(registryItem.value);
        if (Array.isArray(parsed)) {
          registryItem.value = JSON.stringify(parsed.filter((item: any) => {
            const id = String(item?.id || '').trim().toLowerCase();
            const slug = String(item?.slug || '').trim().toLowerCase();
            return id && !deletedIds.has(id) && !deletedIds.has(slug);
          }));
        }
      } catch {}
    }

    // Merge blog deletion tombstones from localStorage with the server copy.
    // These IDs are persisted in D1 so relogin/cache clear cannot resurrect deleted content.
    for (const tombstoneKey of ['hh_deleted_blog_post_ids', 'hh_deleted_blog_category_ids']) {
      try {
        const localRaw = window.localStorage.getItem(tombstoneKey);
        const serverItem = serverItemsByKey.get(tombstoneKey);
        const serverRaw = serverItem?.value;
        const localIds = localRaw ? JSON.parse(localRaw) : [];
        const serverIds = serverRaw ? JSON.parse(serverRaw) : [];
        const merged = Array.from(new Set([
          ...(Array.isArray(serverIds) ? serverIds : []),
          ...(Array.isArray(localIds) ? localIds : []),
        ].map(String)));
        if (merged.length > 0 || serverItem) {
          const item = serverItem || {
            id: tombstoneKey === 'hh_deleted_blog_post_ids' ? 'registry-deleted-blog-posts' : 'registry-deleted-blog-categories',
            storageKey: tombstoneKey,
            value: '[]',
            updatedAt: undefined,
          };
          item.value = JSON.stringify(merged);
          serverItemsByKey.set(tombstoneKey, item);
        }
      } catch {}
    }

    // Remove deleted posts/categories from the authoritative registries before hydration.
    for (const [registryKey, tombstoneKey, field] of [
      ['hh_blog_posts_v2', 'hh_deleted_blog_post_ids', 'id'],
      ['hh_blog_categories_v2', 'hh_deleted_blog_category_ids', 'id'],
    ] as const) {
      const registryItem = serverItemsByKey.get(registryKey);
      const tombstoneItem = serverItemsByKey.get(tombstoneKey);
      if (!registryItem || !tombstoneItem) continue;
      try {
        const deletedIds = new Set(JSON.parse(tombstoneItem.value).map(String));
        const parsed = JSON.parse(registryItem.value);
        if (Array.isArray(parsed)) {
          registryItem.value = JSON.stringify(parsed.filter((item: any) => !deletedIds.has(String(item?.[field] || ''))));
        }
      } catch {}
    }

    // Merge city landing pages & city deletion tombstones so created pages survive reload and sync to D1/sitemap.
    let cityPagesNeedRetrySync = false;
    let deletedCityPageKeys = new Set<string>();
    try {
      const localDelRaw = window.localStorage.getItem('hh_deleted_city_page_ids');
      const serverDelItem = serverItemsByKey.get('hh_deleted_city_page_ids');
      const localDel = localDelRaw ? JSON.parse(localDelRaw) : [];
      const serverDel = serverDelItem?.value ? JSON.parse(serverDelItem.value) : [];
      deletedCityPageKeys = new Set(
        [...(Array.isArray(serverDel) ? serverDel : []), ...(Array.isArray(localDel) ? localDel : [])]
          .map((x) => String(x || '').trim().toLowerCase())
          .filter(Boolean)
      );
      if (deletedCityPageKeys.size > 0 || serverDelItem) {
        const mergedDel = JSON.stringify(Array.from(deletedCityPageKeys));
        serverItemsByKey.set('hh_deleted_city_page_ids', {
          id: 'registry-deleted-city-pages',
          storageKey: 'hh_deleted_city_page_ids',
          value: mergedDel,
          updatedAt: new Date().toISOString(),
        });
        window.localStorage.setItem('hh_deleted_city_page_ids', mergedDel);
        if (deletedCityPageKeys.size > 0) {
          void syncRegistryToServer('hh_deleted_city_page_ids', mergedDel);
        }
      }
    } catch {}

    // Do NOT block tours/destinations/settings hydration behind the ~26MB chunked
    // /api/city-pages download! Grab the city-page manifest reference now, hydrate
    // & paint all core registries immediately, then sync city pages in the background.
    const serverCityItemDeferred = serverItemsByKey.get('hh_city_landing_pages_v1');
    serverItemsByKey.delete('hh_city_landing_pages_v1');

    const hydrateCityPagesInBackground = async () => {
      try {
        let serverCities: any[] = [];
        let serverCitiesFetchOk = true;
        if (serverCityItemDeferred?.value) {
          try {
            const parsedServerCity = JSON.parse(serverCityItemDeferred.value);
            if (Array.isArray(parsedServerCity)) {
              serverCities = parsedServerCity;
            } else if (parsedServerCity && typeof parsedServerCity === 'object' && parsedServerCity.__hhChunked === true) {
              const manifestVersion = String(parsedServerCity.updatedAt || '');
              const expectedCount = Number(parsedServerCity.totalCount || 0);
              let cachedManifestVersion = '';
              try {
                cachedManifestVersion = window.localStorage.getItem('hh_city_manifest_updated_at') || '';
              } catch {}

              // Reuse IndexedDB whenever the manifest version matches — even in CMS unless
              // forceFresh is explicitly requested — to avoid re-downloading 26MB on every click.
              const canReuseIdb =
                !forceFresh &&
                Boolean(manifestVersion) &&
                cachedManifestVersion === manifestVersion &&
                localCitiesFromIdb.length > 0 &&
                (expectedCount === 0 || localCitiesFromIdb.length >= expectedCount);

              if (canReuseIdb) {
                serverCities = localCitiesFromIdb;
                serverCitiesFetchOk = true;
              } else {
                serverCitiesFetchOk = false;
                const cityPagesUrl = isCmsFreshView
                  ? '/api/city-pages?_nocache=' + Date.now()
                  : (manifestVersion
                      ? '/api/city-pages?v=' + encodeURIComponent(manifestVersion)
                      : '/api/city-pages');
                const fullRes = await fetch(
                  cityPagesUrl,
                  isCmsFreshView
                    ? {
                        credentials: 'include',
                        cache: 'no-store',
                        headers: { Accept: 'application/json' },
                      }
                    : {
                        credentials: 'same-origin',
                        headers: { Accept: 'application/json' },
                      }
                ).catch(() => null);
                if (fullRes && fullRes.ok) {
                  const fullJson = await fullRes.json().catch(() => null);
                  if (Array.isArray(fullJson?.data)) {
                    serverCities = fullJson.data;
                    serverCitiesFetchOk = true;
                    if (manifestVersion) {
                      try { window.localStorage.setItem('hh_city_manifest_updated_at', manifestVersion); } catch {}
                    }
                  }
                }
              }
            }
          } catch {
            serverCitiesFetchOk = false;
          }
        }

        if (!serverCitiesFetchOk) {
          console.warn('[ContentSync] Failed to fetch chunked city pages from server; keeping local/IndexedDB backup intact.');
          return;
        }

        const bySlug = new Map<string, any>();
        let bgCityNeedsRetry = false;
        const mergeCityEntry = (cp: any, markDirtyIfNewer: boolean) => {
          const slug = String(cp?.slug || '').trim().toLowerCase();
          const id = String(cp?.id || '').trim().toLowerCase();
          if (!slug || deletedCityPageKeys.has(slug) || (id && deletedCityPageKeys.has(id))) return;
          const existing = bySlug.get(slug);
          if (!existing) {
            bySlug.set(slug, cp);
            if (markDirtyIfNewer) bgCityNeedsRetry = true;
          } else {
            const existingTs = existing?.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
            const nextTs = cp?.updatedAt ? new Date(cp.updatedAt).getTime() : 0;
            if (nextTs > existingTs) {
              bySlug.set(slug, cp);
              if (markDirtyIfNewer) bgCityNeedsRetry = true;
            }
          }
        };

        for (const cp of serverCities) mergeCityEntry(cp, false);
        for (const cp of localCitiesFromIdb) mergeCityEntry(cp, true);
        for (const cp of localCitiesFromStorage) mergeCityEntry(cp, true);

        if (bySlug.size > 0 || serverCityItemDeferred) {
          const mergedArray = Array.from(bySlug.values());
          const serialized = JSON.stringify(mergedArray);
          void saveCityPagesToIdb(mergedArray as CityLandingPage[]);
          const wasHydrating = isHydrating;
          isHydrating = true;
          try {
            window.localStorage.setItem('hh_city_landing_pages_v1', serialized);
          } catch (cityQuotaErr) {
            console.warn('[ContentSync] City pages exceeded localStorage quota; stored in IndexedDB instead.', cityQuotaErr);
          } finally {
            isHydrating = wasHydrating;
          }
          const ts = Date.now();
          lastSyncedTimestamps.set('hh_city_landing_pages_v1', ts);
          try { window.localStorage.setItem('_sync_time_hh_city_landing_pages_v1', String(ts)); } catch {}
          try {
            window.dispatchEvent(
              new CustomEvent('holidayshunt_content_synced', {
                detail: { keys: ['hh_city_landing_pages_v1'] },
              })
            );
          } catch {}
          if (bgCityNeedsRetry) {
            void syncRegistryToServer('hh_city_landing_pages_v1', serialized);
          }
        }
      } catch {}
    };

    isHydrating = true;
    try {
      for (const [key, item] of serverItemsByKey) {
        try {
          // Server is authoritative source of truth: write server confirmed data
          // For city pages, never let localStorage QuotaExceededError erase an existing cache
          if (key === 'hh_city_landing_pages_v1') {
            try {
              const parsedCities = JSON.parse(item.value);
              if (Array.isArray(parsedCities)) {
                void saveCityPagesToIdb(parsedCities as CityLandingPage[]);
              }
            } catch {}
            try {
              window.localStorage.setItem(key, item.value);
            } catch (cityQuotaErr) {
              console.warn('[ContentSync] City pages exceeded localStorage quota; stored in IndexedDB instead.', cityQuotaErr);
            }
          } else {
            window.localStorage.setItem(key, item.value);
          }
          const timestamp = item.updatedAt ? new Date(item.updatedAt).getTime() : Date.now();
          lastSyncedTimestamps.set(key, timestamp);
          try { window.localStorage.setItem(`_sync_time_${key}`, String(timestamp)); } catch {}

          // Also populate IndexedDB media storage if media assets are hydrated
          if (key === 'hh_media_assets_v2' || key === 'hh_media_assets_v1') {
            try {
              const parsedAssets = JSON.parse(item.value);
              if (Array.isArray(parsedAssets)) {
                void saveAllMediaAssetsToDb(parsedAssets);
              }
            } catch {}
          }
        } catch (e) {
          console.error(`[ContentSync] Error writing server state for ${key}:`, e);
        }
      }
    } finally {
      isHydrating = false;
    }

    // Flush CMS writes that happened during hydration. Restore their latest
    // local value first so the React context cannot briefly lose a newly-created
    // guide while the queued D1 write is being sent.
    const queuedDuringHydration = Array.from(pendingSyncQueue.entries());
    pendingSyncQueue.clear();
    if (queuedDuringHydration.length > 0) {
      await Promise.all(
        queuedDuringHydration.map(async ([key, pending]) => {
          try {
            window.localStorage.setItem(key, pending.value);
          } catch {}
          await syncRegistryToServer(key, pending.value, pending.options);
        })
      );
    }

    if (mediaRegistryMigrated) {
      void syncRegistryToServer(
        'hh_media_assets_v2',
        serverItemsByKey.get('hh_media_assets_v2')!.value
      );
    }

    if (packagesNeedRetrySync && serverItemsByKey.has('hh_tour_packages_v2')) {
      void syncRegistryToServer(
        'hh_tour_packages_v2',
        serverItemsByKey.get('hh_tour_packages_v2')!.value
      );
    }

    if (destinationsNeedRetrySync && serverItemsByKey.has('hh_destinations_registry_v2')) {
      void syncRegistryToServer(
        'hh_destinations_registry_v2',
        serverItemsByKey.get('hh_destinations_registry_v2')!.value
      );
    }

    if (cityPagesNeedRetrySync && serverItemsByKey.has('hh_city_landing_pages_v1')) {
      void syncRegistryToServer(
        'hh_city_landing_pages_v1',
        serverItemsByKey.get('hh_city_landing_pages_v1')!.value
      );
    }

    for (const guideKey of ['hh_guide_articles_v2', 'hh_guide_categories_v2'] as const) {
      const guideItem = serverItemsByKey.get(guideKey);
      if (guideItem) void syncRegistryToServer(guideKey, guideItem.value);
    }

    for (const blogKey of ['hh_blog_posts_v2', 'hh_blog_categories_v2'] as const) {
      const blogItem = serverItemsByKey.get(blogKey);
      if (blogItem) void syncRegistryToServer(blogKey, blogItem.value);
    }

    for (const tombstoneKey of ['hh_deleted_guide_ids', 'hh_deleted_guide_category_ids']) {
      try {
        const value = window.localStorage.getItem(tombstoneKey);
        if (value) void syncRegistryToServer(tombstoneKey, value);
      } catch {}
    }

    // Persist any local deletion tombstones that were merged into the authoritative
    // state during this load, including tombstones created before this fix deployed.
    for (const tombstoneKey of ['hh_deleted_blog_post_ids', 'hh_deleted_blog_category_ids']) {
      try {
        const value = window.localStorage.getItem(tombstoneKey);
        if (value) void syncRegistryToServer(tombstoneKey, value);
      } catch {}
    }

    // Broadcast synchronization to all in-memory React contexts IMMEDIATELY
    try {
      window.dispatchEvent(
        new CustomEvent('holidayshunt_content_synced', {
          detail: { keys: Array.from(serverItemsByKey.keys()) },
        })
      );
    } catch {}

    // Hydrate city SEO pages asynchronously so they never block tours or destinations.
    if (serverCityItemDeferred) {
      void hydrateCityPagesInBackground();
    }

    return true;
  } catch (err) {
    console.warn('[ContentSync] Offline or network error while loading server content:', err);
    return false;
  } finally {
    isInitialized = true;
  }
}

const CITY_PAGES_CHUNK_PREFIX = 'registry-city-pages-chunk-';
const CITY_PAGES_CHUNK_MAX_BYTES = 420_000; // safely below Cloudflare D1 1MB row limit, ~2.3x fewer uploads
const CITY_PAGES_PARALLEL_BATCH = 4;

function buildSyncHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
  const token = typeof window !== 'undefined' ? window.localStorage.getItem('bs_cms_session_token') : null;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    headers['X-CMS-Token'] = token;
  }
  return headers;
}

async function upsertContentRecord(
  id: string,
  payload: Record<string, unknown>,
  headers: Record<string, string>
): Promise<{ ok: boolean; status: number; error?: string }> {
  const putRes = await fetch(`/api/contents/${encodeURIComponent(id)}`, {
    method: 'PUT',
    credentials: 'include',
    cache: 'no-store',
    headers,
    body: JSON.stringify(payload),
  }).catch(() => null);

  if (putRes && putRes.ok) return { ok: true, status: putRes.status };

  if (!putRes || putRes.status === 404) {
    const postRes = await fetch('/api/contents', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers,
      body: JSON.stringify(payload),
    }).catch(() => null);
    if (postRes && postRes.ok) return { ok: true, status: postRes.status };
    const errText = postRes ? await postRes.text().catch(() => '') : '';
    return {
      ok: false,
      status: postRes?.status || 0,
      error: postRes?.status === 401
        ? 'CMS session expired. Please log out and log in again.'
        : (errText.slice(0, 140) || `HTTP ${postRes?.status || 'network error'}`),
    };
  }

  const errText = await putRes.text().catch(() => '');
  return {
    ok: false,
    status: putRes.status,
    error: putRes.status === 401
      ? 'CMS session expired. Please log out and log in again.'
      : (errText.slice(0, 140) || `HTTP ${putRes.status}`),
  };
}

let inFlightCityPush: Promise<{ ok: boolean; chunks: number; error?: string }> | null = null;
let queuedCityPages: CityLandingPage[] | null = null;

/**
 * Safely persists any number of city landing pages (10, 309, 2,000+) to server D1
 * by automatically splitting large arrays into <=180KB chunks plus a tiny manifest
 * in `registry-city-pages-v1`. Always saves to IndexedDB first as local backup.
 */
export async function syncCityPagesToServer(
  pages: CityLandingPage[]
): Promise<{ ok: boolean; chunks: number; error?: string }> {
  if (typeof window === 'undefined') return { ok: false, chunks: 0, error: 'Browser unavailable' };
  void saveCityPagesToIdb(pages);

  if (inFlightCityPush) {
    queuedCityPages = pages;
    return inFlightCityPush;
  }

  const runPush = async (items: CityLandingPage[]): Promise<{ ok: boolean; chunks: number; error?: string }> => {
    const headers = buildSyncHeaders();
    const nowIso = new Date().toISOString();
    const fullSerialized = JSON.stringify(items);

    // Small list fits comfortably in a single record (backward compatible)
    if (fullSerialized.length <= CITY_PAGES_CHUNK_MAX_BYTES) {
      const payload = {
        id: 'registry-city-pages-v1',
        content_type: 'shared_local_state',
        title: 'City SEO Landing Pages Registry',
        slug: 'hh_city_landing_pages_v1',
        status: 'published',
        structured_content: {
          storageKey: 'hh_city_landing_pages_v1',
          value: fullSerialized,
          updatedAt: nowIso,
        },
      };
      const res = await upsertContentRecord('registry-city-pages-v1', payload, headers);
      if (res.ok) {
        const now = Date.now();
        lastSyncedTimestamps.set('hh_city_landing_pages_v1', now);
        try { window.localStorage.setItem('_sync_time_hh_city_landing_pages_v1', String(now)); } catch {}
      }
      return { ok: res.ok, chunks: res.ok ? 1 : 0, error: res.error };
    }

    const emitCitySyncStatus = (detail: {
      state: 'uploading' | 'done' | 'error';
      uploaded?: number;
      total?: number;
      error?: string;
    }) => {
      try {
        window.dispatchEvent(new CustomEvent('holidayshunt_city_sync_status', { detail }));
      } catch {}
    };

    const upsertChunkWithRetry = async (
      chunkId: string,
      chunkPayload: Record<string, unknown>
    ): Promise<{ ok: boolean; status: number; error?: string }> => {
      let lastRes: { ok: boolean; status: number; error?: string } = { ok: false, status: 0 };
      for (let attempt = 1; attempt <= 3; attempt++) {
        lastRes = await upsertContentRecord(chunkId, chunkPayload, headers);
        if (lastRes.ok || lastRes.status === 401 || lastRes.status === 403) return lastRes;
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 350 * attempt));
        }
      }
      return lastRes;
    };

    // Large list: split cleanly into <= 420 KB JSON chunks
    const chunks: CityLandingPage[][] = [];
    let currentChunk: CityLandingPage[] = [];
    let currentBytes = 2; // "[]"
    for (const item of items) {
      const itemLen = JSON.stringify(item).length + 1;
      if (currentChunk.length > 0 && currentBytes + itemLen > CITY_PAGES_CHUNK_MAX_BYTES) {
        chunks.push(currentChunk);
        currentChunk = [];
        currentBytes = 2;
      }
      currentChunk.push(item);
      currentBytes += itemLen;
    }
    if (currentChunk.length > 0) chunks.push(currentChunk);

    // Upload all chunks in parallel batches with automatic retries so 7,000+ pages
    // finish quickly without timing out or leaving a partial manifest on mobile.
    let uploadedCount = 0;
    emitCitySyncStatus({ state: 'uploading', uploaded: 0, total: chunks.length });
    for (let start = 0; start < chunks.length; start += CITY_PAGES_PARALLEL_BATCH) {
      const batch = chunks.slice(start, start + CITY_PAGES_PARALLEL_BATCH);
      const results = await Promise.all(
        batch.map((chunkData, offset) => {
          const i = start + offset;
          const chunkId = `${CITY_PAGES_CHUNK_PREFIX}${i}`;
          const chunkPayload = {
            id: chunkId,
            content_type: 'city_pages_chunk',
            title: `City SEO Pages Chunk ${i + 1}/${chunks.length}`,
            slug: chunkId,
            status: 'published',
            structured_content: {
              storageKey: chunkId,
              value: JSON.stringify(chunkData),
              updatedAt: nowIso,
            },
          };
          return upsertChunkWithRetry(chunkId, chunkPayload).then((res) => ({ i, res }));
        })
      );

      const failed = results.find((r) => !r.res.ok);
      if (failed) {
        const errMsg = `Chunk ${failed.i + 1}/${chunks.length} failed: ${failed.res.error || `HTTP ${failed.res.status}`}`;
        emitCitySyncStatus({ state: 'error', uploaded: uploadedCount, total: chunks.length, error: errMsg });
        return {
          ok: false,
          chunks: uploadedCount,
          error: errMsg,
        };
      }
      uploadedCount += results.length;
      emitCitySyncStatus({ state: 'uploading', uploaded: uploadedCount, total: chunks.length });
    }

    // Update manifest pointer in registry-city-pages-v1 ONLY after ALL chunks succeeded
    const manifest = {
      __hhChunked: true,
      version: 2,
      chunkCount: chunks.length,
      totalCount: items.length,
      chunkPrefix: CITY_PAGES_CHUNK_PREFIX,
      updatedAt: nowIso,
    };
    const manifestPayload = {
      id: 'registry-city-pages-v1',
      content_type: 'shared_local_state',
      title: 'City SEO Landing Pages Registry',
      slug: 'hh_city_landing_pages_v1',
      status: 'published',
      structured_content: {
        storageKey: 'hh_city_landing_pages_v1',
        value: JSON.stringify(manifest),
        updatedAt: nowIso,
      },
    };
    const manifestRes = await upsertChunkWithRetry('registry-city-pages-v1', manifestPayload);
    if (!manifestRes.ok) {
      const errMsg = `Manifest update failed: ${manifestRes.error || `HTTP ${manifestRes.status}`}`;
      emitCitySyncStatus({ state: 'error', uploaded: chunks.length, total: chunks.length, error: errMsg });
      return {
        ok: false,
        chunks: chunks.length,
        error: errMsg,
      };
    }

    const now = Date.now();
    lastSyncedTimestamps.set('hh_city_landing_pages_v1', now);
    try {
      window.localStorage.setItem('_sync_time_hh_city_landing_pages_v1', String(now));
      window.localStorage.setItem('hh_city_manifest_updated_at', nowIso);
    } catch {}
    emitCitySyncStatus({ state: 'done', uploaded: chunks.length, total: chunks.length });
    return { ok: true, chunks: chunks.length };
  };

  const promise = (async () => {
    try {
      return await runPush(pages);
    } finally {
      inFlightCityPush = null;
      if (queuedCityPages) {
        const next = queuedCityPages;
        queuedCityPages = null;
        void syncCityPagesToServer(next);
      }
    }
  })();

  inFlightCityPush = promise;
  return promise;
}

/**
 * Pushes a single registry's value to D1 server.
 * Uses PUT for existing records, falling back to POST if not yet created.
 */
export async function syncRegistryToServer(
  key: string,
  value: string,
  options: { allowMediaDeletion?: boolean; allowTourDeletion?: boolean } = {}
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!SHARED_STORAGE_KEYS.has(key)) return false;

  // Always route city landing pages through chunked D1 uploader so 300–5,000+ pages never fail
  if (key === 'hh_city_landing_pages_v1') {
    if (isHydrating) {
      pendingSyncQueue.set(key, { value, options });
      return false;
    }
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        const res = await syncCityPagesToServer(parsed as CityLandingPage[]);
        return res.ok;
      }
    } catch {}
    return false;
  }

  // A CMS edit can happen while the initial authoritative hydration is still
  // running. Never drop that write: queue the latest value and flush it as soon
  // as hydration finishes.
  if (isHydrating) {
    pendingSyncQueue.set(key, { value, options });
    return false;
  }

  const registry = REGISTRY_BY_KEY.get(key);
  if (!registry) return false;

  // Never write the known legacy dummy tour records back to D1.
  if (key === 'hh_tour_packages_v2') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        // A completely empty browser registry is never a valid automatic sync.
        // Explicit CMS deletion is handled separately with allowTourDeletion.
        if (parsed.length === 0 && !options.allowTourDeletion) return false;
        const cleaned = parsed.filter((pkg: any) => {
          const id = String(pkg?.id || '');
          const slug = String(pkg?.slug || '');
          return !DISALLOWED_DUMMY_PACKAGE_IDS.has(id);
        });
        if (cleaned.length === 0) return false;
        value = JSON.stringify(cleaned);
      }
    } catch {}
  }

  if (key === 'hh_media_assets_v2') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        // D1 stores metadata/reference text only. Image bytes and browser
        // preview data stay in R2/IndexedDB and are never written to D1.
        value = JSON.stringify(parsed.map(({ dataUrl, ...asset }: any) => asset));
      }
    } catch {}
  }

  if (key === 'hh_destinations_registry_v2') {
    try {
      value = JSON.stringify(cleanDestinationRegistry(value));
    } catch {}
  }

  // If a push for this key is already running, queue it
  if (inFlightPushes.has(key)) {
    pendingSyncQueue.set(key, { value, options });
    return inFlightPushes.get(key)!;
  }

  const pushPromise = (async () => {
    try {
      const payload = {
        id: registry.id,
        content_type: 'shared_local_state',
        title: registry.title,
        slug: registry.storageKey,
        status: 'published',
        structured_content: {
          storageKey: key,
          value,
          updatedAt: new Date().toISOString(),
          ...(key === 'hh_media_assets_v2' && options.allowMediaDeletion ? { allowMediaDeletion: true } : {}),
          ...(key === 'hh_tour_packages_v2' && options.allowTourDeletion ? { allowTourDeletion: true } : {}),
          ...(key === 'hh_tour_packages_v2' ? {
            deletedPackageIds: (() => {
              try {
                const raw = window.localStorage.getItem('hh_deleted_package_ids');
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed.map(String) : [];
              } catch { return []; }
            })(),
          } : {}),
        },
      };

      const syncHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      };
      const token = typeof window !== 'undefined' ? window.localStorage.getItem('bs_cms_session_token') : null;
      if (token) {
        syncHeaders['Authorization'] = `Bearer ${token}`;
        syncHeaders['X-CMS-Token'] = token;
      }

      if (key === 'hh_tour_packages_v2') markRecentWrite(LAST_TOUR_WRITE_KEY);
      if (key === 'hh_destinations_registry_v2') markRecentWrite(LAST_DEST_WRITE_KEY);

      // 1. Try PUT first (deterministic record update)
      const putRes = await fetch(`/api/contents/${encodeURIComponent(registry.id)}`, {
        method: 'PUT',
        credentials: 'include',
        cache: 'no-store',
        headers: syncHeaders,
        body: JSON.stringify(payload),
      }).catch(() => null);

      if (putRes && putRes.ok) {
        const now = Date.now();
        lastSyncedTimestamps.set(key, now);
        window.localStorage.setItem(`_sync_time_${key}`, String(now));
        if (key === 'hh_tour_packages_v2') {
          markRecentWrite(LAST_TOUR_WRITE_KEY);
          try {
            const pushed = JSON.parse(value);
            if (Array.isArray(pushed)) {
              clearPendingTourSyncIds(pushed.map((p: any) => String(p?.id || '')).filter(Boolean));
            }
          } catch {}
        }
        if (key === 'hh_destinations_registry_v2') markRecentWrite(LAST_DEST_WRITE_KEY);
        return true;
      }

      // 2. If PUT returned 404 or record not found, create via POST
      if (!putRes || putRes.status === 404) {
        const postRes = await fetch('/api/contents', {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: syncHeaders,
          body: JSON.stringify(payload),
        }).catch(() => null);

        if (postRes && postRes.ok) {
          const now = Date.now();
          lastSyncedTimestamps.set(key, now);
          window.localStorage.setItem(`_sync_time_${key}`, String(now));
          if (key === 'hh_tour_packages_v2') {
            try {
              const pushed = JSON.parse(value);
              if (Array.isArray(pushed)) {
                clearPendingTourSyncIds(pushed.map((p: any) => String(p?.id || '')).filter(Boolean));
              }
            } catch {}
          }
          return true;
        }
      }

      if (key === 'hh_tour_packages_v2') {
        const status = putRes?.status || 0;
        console.warn(`[ContentSync] Failed to push tour packages to server (status ${status}).`);
        try {
          window.dispatchEvent(new CustomEvent('holidayshunt_tour_sync_error', {
            detail: {
              status,
              message: status === 401
                ? 'CMS session expired or unauthorized on server. Please log out and log in again so your tour saves for all visitors.'
                : 'Could not confirm tour save with server database. Please check connection and save again.',
            },
          }));
        } catch {}
      }

      // If unauthenticated or offline, do not overwrite or crash
      return false;
    } catch (err) {
      console.warn(`[ContentSync] Could not push ${key} to server:`, err);
      return false;
    } finally {
      inFlightPushes.delete(key);

      // Process any pending sync that occurred while in flight
      const pending = pendingSyncQueue.get(key);
      if (pending !== undefined) {
        pendingSyncQueue.delete(key);
        void syncRegistryToServer(key, pending.value, pending.options);
      }
    }
  })();

  inFlightPushes.set(key, pushPromise);
  return pushPromise;
}

/**
 * Fetches all authoritative destinations directly from the server database.
 */
export async function fetchDestinationsFromServer(): Promise<Record<string, DestinationMeta> | null> {
  if (typeof window === 'undefined') return null;
  try {
    const lowerPath = window.location.pathname.toLowerCase();
    const isCmsFreshView =
      lowerPath === '/admin-rudra-0712' ||
      lowerPath.startsWith('/admin-rudra-0712/') ||
      lowerPath.startsWith('/cms') ||
      lowerPath.startsWith('/admin');
    const res = await fetch(
      isCmsFreshView ? '/api/destinations?_t=' + Date.now() : '/api/destinations',
      isCmsFreshView
        ? {
            credentials: 'include',
            cache: 'no-store',
            headers: {
              'Accept': 'application/json',
              'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
          }
        : {
            credentials: 'same-origin',
            headers: { 'Accept': 'application/json' },
          }
    );
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    if (json && json.success) {
      const map = cleanDestinationRegistry(json.data) as Record<string, DestinationMeta>;
      if (Object.keys(map).length > 0) return map;
    }
  } catch (err) {
    console.warn('[ContentSync] fetchDestinationsFromServer error:', err);
  }
  return null;
}

/**
 * Saves or updates a destination directly in the server database.
 */
export async function saveDestinationToServer(destination: DestinationMeta): Promise<boolean> {
  if (typeof window === 'undefined' || !destination || !destination.slug) return false;
  try {
    // Unmark as deleted locally
    try {
      const savedDeleted = window.localStorage.getItem('hh_deleted_destination_slugs');
      if (savedDeleted) {
        const arr = JSON.parse(savedDeleted);
        if (Array.isArray(arr)) {
          window.localStorage.setItem('hh_deleted_destination_slugs', JSON.stringify(arr.filter((s) => s !== destination.slug)));
        }
      }
    } catch {}

    const syncHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    const token = window.localStorage.getItem('bs_cms_session_token');
    if (token) {
      syncHeaders['Authorization'] = `Bearer ${token}`;
      syncHeaders['X-CMS-Token'] = token;
    }

    // Always stamp updated_at so merge logic keeps the newest local edit
    const stampedDestination: DestinationMeta & { updated_at: string } = {
      ...destination,
      updated_at: new Date().toISOString(),
    };

    // Update local registry caches immediately so refreshes never lose the draft
    const updateLocalMap = (storageKey: string): Record<string, any> => {
      let map: Record<string, any> = {};
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          try { map = JSON.parse(raw); } catch {}
        }
        map[stampedDestination.slug] = stampedDestination;
        window.localStorage.setItem(storageKey, JSON.stringify(map));
      } catch {}
      return map;
    };

    const mergedMapV2 = updateLocalMap('hh_destinations_registry_v2');
    updateLocalMap('hh_destinations_registry_v1');

    let res = await fetch(`/api/destinations/${encodeURIComponent(stampedDestination.slug)}`, {
      method: 'PUT',
      credentials: 'include',
      cache: 'no-store',
      headers: syncHeaders,
      body: JSON.stringify(stampedDestination),
    }).catch(() => null);

    // Retry via POST if PUT returned 404/5xx/network error
    if (!res || (!res.ok && res.status !== 401 && res.status !== 403)) {
      res = await fetch('/api/destinations', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: syncHeaders,
        body: JSON.stringify(stampedDestination),
      }).catch(() => null);
    }

    if (res && res.ok) {
      try {
        window.dispatchEvent(
          new CustomEvent('holidayshunt_sync_ok', {
            detail: { area: 'destinations', name: stampedDestination.name },
          })
        );
      } catch {}
      return true;
    }

    // Final fallback: push full merged registry to /api/contents/registry-destinations
    const fallbackOk = await syncRegistryToServer(
      'hh_destinations_registry_v2',
      JSON.stringify(mergedMapV2)
    );
    if (fallbackOk) {
      try {
        window.dispatchEvent(
          new CustomEvent('holidayshunt_sync_ok', {
            detail: { area: 'destinations', name: stampedDestination.name },
          })
        );
      } catch {}
      return true;
    }

    const reason =
      res?.status === 401 || res?.status === 403
        ? 'Admin login expired. Please log out and log back in before refreshing.'
        : `Server save failed (${res?.status ? `HTTP ${res.status}` : 'network error'}). Please keep this tab open and retry.`;
    try {
      window.dispatchEvent(
        new CustomEvent('holidayshunt_sync_error', {
          detail: { area: 'destinations', name: stampedDestination.name, message: reason },
        })
      );
    } catch {}
    console.warn('[ContentSync] saveDestinationToServer failed:', reason);
    return false;
  } catch (e) {
    console.warn('[ContentSync] saveDestinationToServer failed:', e);
    try {
      window.dispatchEvent(
        new CustomEvent('holidayshunt_sync_error', {
          detail: {
            area: 'destinations',
            name: destination.name,
            message: 'Could not reach server to save destination. Please retry while online.',
          },
        })
      );
    } catch {}
    return false;
  }
}

/**
 * Deletes a destination from the server database.
 */
export async function deleteDestinationFromServer(slug: string): Promise<boolean> {
  if (typeof window === 'undefined' || !slug) return false;
  try {
    // 1. Mark as deleted in local tombstone tracking
    try {
      const savedDeleted = window.localStorage.getItem('hh_deleted_destination_slugs');
      const arr: string[] = savedDeleted ? JSON.parse(savedDeleted) : [];
      if (!arr.includes(slug)) {
        arr.push(slug);
        window.localStorage.setItem('hh_deleted_destination_slugs', JSON.stringify(arr));
      }
    } catch {}

    // 2. Remove from local caches
    const removeFromMap = (storageKey: string) => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const map = JSON.parse(raw);
          if (map && typeof map === 'object') {
            delete map[slug];
            window.localStorage.setItem(storageKey, JSON.stringify(map));
          }
        }
      } catch {}
    };

    removeFromMap('hh_destinations_registry_v2');
    removeFromMap('hh_destinations_registry_v1');

    const syncHeaders: Record<string, string> = {};
    const token = window.localStorage.getItem('bs_cms_session_token');
    if (token) {
      syncHeaders['Authorization'] = `Bearer ${token}`;
      syncHeaders['X-CMS-Token'] = token;
    }
    const res = await fetch(`/api/destinations/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
      credentials: 'include',
      cache: 'no-store',
      headers: syncHeaders,
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Deletes a record from D1 when deleted in the CMS.
 */
export async function deleteRecordFromServer(id: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const deleteHeaders: Record<string, string> = {};
    const token = window.localStorage.getItem('bs_cms_session_token');
    if (token) {
      deleteHeaders['Authorization'] = `Bearer ${token}`;
      deleteHeaders['X-CMS-Token'] = token;
    }
    const res = await fetch(`/api/contents/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      cache: 'no-store',
      headers: deleteHeaders,
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Installs the safe storage bridge:
 * - Hooks localStorage to sync registry changes with debouncing
 * - Listens for window focus / visibility change to re-sync fresh content from server
 */
export function installContentSyncBridge() {
  if (typeof window === 'undefined') return;

  const originalSetItem = window.localStorage.setItem.bind(window.localStorage);
  const originalRemoveItem = window.localStorage.removeItem.bind(window.localStorage);

  const debounceTimers = new Map<string, number>();

  window.localStorage.setItem = function (key: string, value: string) {
    originalSetItem(key, value);

    if (isHydrating || !isInitialized) return;
    if (!SHARED_STORAGE_KEYS.has(key)) return;
    // City pages are pushed directly by commitCityPagesState() via chunked uploader.
    // Skipping the debounced mirror avoids double-uploading 7,000+ pages on mobile.
    if (key === 'hh_city_landing_pages_v1') return;

    // Debounce write to avoid multiple rapid requests during local edits
    const existingTimer = debounceTimers.get(key);
    if (existingTimer) window.clearTimeout(existingTimer);

    const timer = window.setTimeout(() => {
      debounceTimers.delete(key);
      void syncRegistryToServer(key, value);
    }, 400);

    debounceTimers.set(key, timer);
  };

  window.localStorage.removeItem = function (key: string) {
    originalRemoveItem(key);
    if (isHydrating || !isInitialized) return;
    const reg = REGISTRY_BY_KEY.get(key);
    if (reg) {
      void deleteRecordFromServer(reg.id);
    }
  };

  // When switching tabs or focusing the window, check for newer content from other browsers
  // (never interrupt an in-flight chunked city SEO upload).
  let lastFocusCheck = Date.now();
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !inFlightCityPush && Date.now() - lastFocusCheck > 25000) {
      lastFocusCheck = Date.now();
      void loadAuthoritativeServerContent();
    }
  });
}
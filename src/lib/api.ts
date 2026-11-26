/**
 * Client for the Comic Updator backend.
 *
 * Types mirror app/models/vortexscans.py on the FastAPI side. If you change a
 * field there, change it here too — nothing checks that for you across the
 * language boundary.
 */

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export interface ChapterInfo {
  number: string;
  url: string;
  released_at: string | null;
}

/** A series as the feed sends it: everything but the chapter list. */
export interface SeriesSummary {
  slug: string;
  name: string;
  url: string;
  cover_url: string | null;
  original_cover_url?: string | null;
  /** Title as the source prints it, set when `name` is a translation (Kuaikan). */
  name_original?: string | null;
  /** Tags as the source prints them, set when `genres` are translated. */
  genres_original?: string[];
  rating: number | null;
  type: string | null;
  status: string | null;
  /** Genre tags, when the source lists them. Vortex has none; Thunder does. */
  genres: string[];
  total_chapters: number;
  first_chapter_released_at: string | null;
  last_updated_at: string | null;
  latest_chapter: string | null;
  latest_chapter_url: string | null;
  source: string;
  scraped_at: string | null;
}

export interface VortexSeries extends SeriesSummary {
  chapters: ChapterInfo[];
}

export type FeedSort = "newest" | "updated" | "chapters" | "name";

export interface FeedPage {
  items: SeriesSummary[];
  /** Series matching the filters, across all pages. */
  total: number;
  offset: number;
  /** Pass back as `offset` for the next page; null once the end is reached. */
  next_offset: number | null;
  /** Every stored series for the source, unfiltered. */
  all_count: number;
  /** Debut months across all stored series, newest first. */
  months: { month: string; count: number }[];
}

export interface FeedParams {
  offset?: number;
  limit?: number;
  sort?: FeedSort;
  /** "YYYY-MM"; omit for every month. */
  month?: string;
  q?: string;
}

export interface ScrapeResult {
  month: string;
  candidates_seen: number;
  matched_month: number;
  already_stored: number;
  saved: number;
  saved_slugs: string[];
  skipped_slugs: string[];
  dry_run: boolean;
  duration_seconds: number;
}

export interface SourceScrapeOutcome {
  source: string;
  name: string;
  ok: boolean;
  result: ScrapeResult | null;
  error: string | null;
}

export interface MultiScrapeResult {
  total_saved: number;
  duration_seconds: number;
  sources: SourceScrapeOutcome[];
}

export interface SchedulerJob {
  id: string;
  name: string;
  next_run_at: string | null;
}

export interface SourceInfo {
  id: string;
  name: string;
  site: string;
  collection: string;
  notes: string;
}

export interface StatusResponse {
  source?: string;
  name?: string;
  site?: string;
  notes?: string;
  database_connected: boolean;
  stored_series: number;
  scheduler: {
    enabled: boolean;
    running: boolean;
    schedule?: string;
    now?: string;
    jobs: SchedulerJob[];
  };
  last_run_at: string | null;
  last_result: ScrapeResult | null;
}

/** Thrown for any non-2xx response, carrying the backend's detail message. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      ...init,
    });
  } catch (e) {
    // Callers cancel superseded requests; let them tell that apart.
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(
      `Can't reach the API at ${API_BASE}. Is the backend running?`,
      0,
    );
  }

  if (!response.ok) {
    let detail = `Request failed with ${response.status}`;
    try {
      const body = await response.json();
      if (body?.detail) detail = String(body.detail);
    } catch {
      // Response wasn't JSON; keep the generic message.
    }
    throw new ApiError(detail, response.status);
  }

  return (await response.json()) as T;
}

/**
 * Cover images stored in Backblaze B2 load directly from the bucket.
 * For any legacy unmigrated upstream URLs, they route through the backend proxy.
 */
export const coverSrc = (source: string, url: string | null | undefined): string => {
  if (!url) return "";
  // Direct load from Backblaze B2 bucket
  if (url.includes("backblazeb2.com")) {
    return url;
  }
  return `${API_BASE}/sources/${encodeURIComponent(source)}/cover?url=${encodeURIComponent(url)}`;
};

export const api = {
  /** The sources this backend can scrape. Drives the dashboard tabs. */
  listSources: () => request<SourceInfo[]>("/sources"),

  /** One page of a source's series, filtered and sorted by the backend. */
  feed: (source: string, params: FeedParams = {}, signal?: AbortSignal) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") qs.set(key, String(value));
    }
    return request<FeedPage>(`/sources/${source}/feed?${qs}`, { signal });
  },

  getSeries: (source: string, slug: string) =>
    request<VortexSeries>(`/sources/${source}/series/${encodeURIComponent(slug)}`),

  getStatus: (source: string) => request<StatusResponse>(`/sources/${source}/status`),

  /** Runs one source's scraper now. Stored series are skipped by the backend. */
  scrape: (source: string) =>
    request<ScrapeResult>(`/sources/${source}/scrape`, { method: "POST" }),

  /** Runs every source's scraper at once and reports each one's haul. */
  scrapeAll: () =>
    request<MultiScrapeResult>("/sources/scrape-all", { method: "POST" }),
};

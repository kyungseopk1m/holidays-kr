export interface Holiday {
  date: number;
  name: string;
}

export type HolidayResponse =
  | { success: true; message: string; data: Holiday[] }
  | { success: false; message: string; data: Holiday[] };

export interface HolidaysOptions {
  baseUrl?: string;
  signal?: AbortSignal;
}

const API_BASE = "https://kdata.kxxseop.workers.dev/api/v1";
const DEFAULT_BASE = `${API_BASE}/holidays`;
const TIMEOUT_MS = 10000;
const MIN_YEAR = 2004;
const MAX_YEAR_SPAN = 100;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

type CacheEntry = { data: Holiday[]; expiresAt: number };
const memoryCache = new Map<string, CacheEntry>();

const cacheKey = (baseUrl: string, year: number) => `${baseUrl}::${year}`;

const resolveBaseUrl = (override?: string, fallback?: string): string => {
  const raw =
    override ??
    fallback ??
    (typeof process !== "undefined"
      ? process.env?.HOLIDAYS_KR_BASE_URL
      : undefined) ??
    DEFAULT_BASE;
  return raw.replace(/(?<!\/)\/+$/, "");
};

const fetchYear = async (
  baseUrl: string,
  year: number,
  signal: AbortSignal
): Promise<Holiday[]> => {
  const key = cacheKey(baseUrl, year);
  const hit = memoryCache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.data;

  const response = await fetch(`${baseUrl}/${year}.json`, {
    method: "GET",
    signal,
  });

  if (response.status === 404) {
    memoryCache.set(key, { data: [], expiresAt: Date.now() + CACHE_TTL_MS });
    return [];
  }
  if (!response.ok) {
    throw new Error("Failed to fetch holiday data");
  }

  const payload: { data?: Holiday[] } = await response.json();
  const data = Array.isArray(payload?.data) ? payload.data : [];
  memoryCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  return data;
};

export const clearCache = (): void => {
  memoryCache.clear();
};

const query = async (
  fallbackBaseUrl: string | undefined,
  year: string,
  year2?: string,
  options?: HolidaysOptions
): Promise<HolidayResponse> => {
  if (year2 === "") year2 = undefined;

  if (
    typeof year !== "string" ||
    year.length !== 4 ||
    (year2 && year2.length !== 4) ||
    !/^\d+$/.test(year) ||
    (year2 && !/^\d+$/.test(year2))
  ) {
    return {
      success: false,
      message: "Please enter the year correctly.",
      data: [],
    };
  }

  const yearNum = parseInt(year, 10);
  const year2Num = year2 ? parseInt(year2, 10) : undefined;

  if (yearNum < MIN_YEAR || (year2Num !== undefined && year2Num < MIN_YEAR)) {
    return {
      success: false,
      message: "Invalid input range. We provide data from 2004 onwards.",
      data: [],
    };
  }

  if (year2Num !== undefined && year2Num < yearNum) {
    return {
      success: false,
      message: "The end year must be greater than or equal to the start year.",
      data: [],
    };
  }

  if (year2Num !== undefined && year2Num - yearNum > MAX_YEAR_SPAN) {
    return {
      success: false,
      message: `The year range is too large. The maximum span is ${MAX_YEAR_SPAN} years.`,
      data: [],
    };
  }

  try {
    const baseUrl = resolveBaseUrl(options?.baseUrl, fallbackBaseUrl);
    const start = yearNum;
    const end = year2Num ?? yearNum;
    const signal = options?.signal ?? AbortSignal.timeout(TIMEOUT_MS);

    const years: number[] = [];
    for (let y = start; y <= end; y++) years.push(y);

    const buckets = await Promise.all(
      years.map((y) => fetchYear(baseUrl, y, signal))
    );

    return {
      success: true,
      message: "Success",
      data: buckets.flat(),
    };
  } catch (error) {
    return error instanceof Error
      ? {
          success: false,
          message: error.message,
          data: [],
        }
      : {
          success: false,
          message: "Unknown error",
          data: [],
        };
  }
};

export const holidays = (
  year: string,
  year2?: string,
  options?: HolidaysOptions
): Promise<HolidayResponse> => query(undefined, year, year2, options);

export const solarTerms = (
  year: string,
  year2?: string,
  options?: HolidaysOptions
): Promise<HolidayResponse> =>
  query(`${API_BASE}/solar-terms`, year, year2, options);

export const sundryDays = (
  year: string,
  year2?: string,
  options?: HolidaysOptions
): Promise<HolidayResponse> =>
  query(`${API_BASE}/sundry-days`, year, year2, options);

const DAY_MS = 24 * 60 * 60 * 1000;

const toUtc = (date: number): number => {
  const y = Math.floor(date / 10000);
  const m = Math.floor(date / 100) % 100;
  const d = date % 100;
  const t = Date.UTC(y, m - 1, d);
  const back = new Date(t);
  if (
    !Number.isInteger(date) ||
    back.getUTCFullYear() !== y ||
    back.getUTCMonth() !== m - 1 ||
    back.getUTCDate() !== d
  ) {
    throw new RangeError(`Invalid date: ${date}. Use a YYYYMMDD number.`);
  }
  return t;
};

const fromUtc = (t: number): number => {
  const d = new Date(t);
  return (
    d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()
  );
};

const resolveContext = (options?: HolidaysOptions) =>
  [
    resolveBaseUrl(options?.baseUrl),
    options?.signal ?? AbortSignal.timeout(TIMEOUT_MS),
  ] as const;

const isHolidayAt = async (
  t: number,
  baseUrl: string,
  signal: AbortSignal
): Promise<boolean> => {
  const date = fromUtc(t);
  const year = Math.floor(date / 10000);
  if (year < MIN_YEAR) {
    throw new RangeError(`No holiday data before ${MIN_YEAR}.`);
  }
  const data = await fetchYear(baseUrl, year, signal);
  if (data.length === 0) {
    throw new RangeError(`Holiday data for ${year} is not published yet.`);
  }
  return data.some((h) => h.date === date);
};

const isBusinessDayAt = async (
  t: number,
  baseUrl: string,
  signal: AbortSignal
): Promise<boolean> => {
  const weekday = new Date(t).getUTCDay();
  if (weekday === 0 || weekday === 6) return false;
  return !(await isHolidayAt(t, baseUrl, signal));
};

export const isHoliday = async (
  date: number,
  options?: HolidaysOptions
): Promise<boolean> => isHolidayAt(toUtc(date), ...resolveContext(options));

export const isBusinessDay = async (
  date: number,
  options?: HolidaysOptions
): Promise<boolean> =>
  isBusinessDayAt(toUtc(date), ...resolveContext(options));

export const addBusinessDays = async (
  date: number,
  amount: number,
  options?: HolidaysOptions
): Promise<number> => {
  if (!Number.isInteger(amount)) {
    throw new RangeError(`amount must be an integer: ${amount}`);
  }
  const [baseUrl, signal] = resolveContext(options);
  const step = Math.sign(amount) * DAY_MS;
  let t = toUtc(date);
  for (let left = Math.abs(amount); left > 0; ) {
    t += step;
    if (await isBusinessDayAt(t, baseUrl, signal)) left--;
  }
  return fromUtc(t);
};

export const countBusinessDays = async (
  start: number,
  end: number,
  options?: HolidaysOptions
): Promise<number> => {
  const [baseUrl, signal] = resolveContext(options);
  const from = toUtc(start);
  const to = toUtc(end);
  if (to < from) {
    throw new RangeError("end must be on or after start.");
  }
  let count = 0;
  for (let t = from; t <= to; t += DAY_MS) {
    if (await isBusinessDayAt(t, baseUrl, signal)) count++;
  }
  return count;
};

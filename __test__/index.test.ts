import {
  holidays,
  clearCache,
  solarTerms,
  sundryDays,
  isHoliday,
  isBusinessDay,
  addBusinessDays,
  countBusinessDays,
} from "../src";

const ok = (data: Array<{ date: number; name: string }>) =>
  ({
    ok: true,
    status: 200,
    json: async () => ({ data }),
  }) as Response;

describe("holidays", () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    clearCache();
    delete process.env.HOLIDAYS_KR_BASE_URL;
    fetchSpy = jest.spyOn(global, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("should return an error if the year is not 4 digits or contains non-numeric characters", async () => {
    const result = await holidays("20a4");
    expect(result).toEqual({
      success: false,
      message: "Please enter the year correctly.",
      data: [],
    });
  });

  it("should return an error if the year is before 2004", async () => {
    const result = await holidays("2003");
    expect(result).toEqual({
      success: false,
      message: "Invalid input range. We provide data from 2004 onwards.",
      data: [],
    });
  });

  it("should return success and data if the API call is successful", async () => {
    const items = [{ date: 20240101, name: "1월1일" }];
    fetchSpy.mockResolvedValueOnce(ok(items));

    const result = await holidays("2024");
    expect(result).toEqual({
      success: true,
      message: "Success",
      data: items,
    });
  });

  it("should return an error if the API call fails", async () => {
    fetchSpy.mockRejectedValueOnce(new Error("Network Error"));

    const result = await holidays("2024");
    expect(result).toEqual({
      success: false,
      message: "Network Error",
      data: [],
    });
  });

  it("should return an error if year2 is not 4 digits", async () => {
    const result = await holidays("2024", "20");
    expect(result).toEqual({
      success: false,
      message: "Please enter the year correctly.",
      data: [],
    });
  });

  it("should return an error if year2 is before 2004", async () => {
    const result = await holidays("2004", "2003");
    expect(result).toEqual({
      success: false,
      message: "Invalid input range. We provide data from 2004 onwards.",
      data: [],
    });
  });

  it("should return an error if year2 is less than year", async () => {
    const result = await holidays("2020", "2010");
    expect(result).toEqual({
      success: false,
      message: "The end year must be greater than or equal to the start year.",
      data: [],
    });
  });

  it("should return an error (not throw) if year is null or undefined", async () => {
    const fromNull = await holidays(null as unknown as string);
    const fromUndefined = await holidays(undefined as unknown as string);
    const expected = {
      success: false,
      message: "Please enter the year correctly.",
      data: [],
    };
    expect(fromNull).toEqual(expected);
    expect(fromUndefined).toEqual(expected);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("should return an error and not fetch when the year range is too large", async () => {
    const result = await holidays("2004", "9999");
    expect(result.success).toBe(false);
    expect(result.message).toContain("range is too large");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("should return success with year2 parameter (data merged across years)", async () => {
    const items2020 = [{ date: 20200101, name: "1월1일" }];
    const items2021 = [{ date: 20210101, name: "1월1일" }];
    fetchSpy
      .mockResolvedValueOnce(ok(items2020))
      .mockResolvedValueOnce(ok(items2021));

    const result = await holidays("2020", "2021");
    expect(result).toEqual({
      success: true,
      message: "Success",
      data: [...items2020, ...items2021],
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("should return an error if a non-Error is thrown", async () => {
    fetchSpy.mockRejectedValueOnce("string error");

    const result = await holidays("2024");
    expect(result).toEqual({
      success: false,
      message: "Unknown error",
      data: [],
    });
  });

  it("should handle timeout errors", async () => {
    const abortError = new Error("The operation was aborted due to timeout");
    abortError.name = "TimeoutError";
    fetchSpy.mockRejectedValueOnce(abortError);

    const result = await holidays("2024");
    expect(result).toEqual({
      success: false,
      message: "The operation was aborted due to timeout",
      data: [],
    });
  });

  it("should treat empty string year2 as undefined", async () => {
    const items = [{ date: 20240101, name: "1월1일" }];
    fetchSpy.mockResolvedValueOnce(ok(items));

    const result = await holidays("2024", "");
    expect(result).toEqual({
      success: true,
      message: "Success",
      data: items,
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("should return an error if the API returns a non-200 status", async () => {
    fetchSpy.mockResolvedValueOnce({
      ok: false,
      status: 500,
    } as Response);

    const result = await holidays("2024");
    expect(result).toEqual({
      success: false,
      message: "Failed to fetch holiday data",
      data: [],
    });
  });

  it("should treat 404 as empty data (success)", async () => {
    fetchSpy.mockResolvedValueOnce({
      ok: false,
      status: 404,
    } as Response);

    const result = await holidays("2099");
    expect(result).toEqual({
      success: true,
      message: "Success",
      data: [],
    });
  });
});

describe("holidays — baseUrl resolution", () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    clearCache();
    delete process.env.HOLIDAYS_KR_BASE_URL;
    fetchSpy = jest.spyOn(global, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("should use options.baseUrl when provided", async () => {
    fetchSpy.mockResolvedValueOnce(ok([{ date: 20240101, name: "1월1일" }]));

    await holidays("2024", undefined, {
      baseUrl: "https://my-mirror.example.com/api",
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://my-mirror.example.com/api/2024.json",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("should use HOLIDAYS_KR_BASE_URL env when option not provided", async () => {
    process.env.HOLIDAYS_KR_BASE_URL = "https://env-mirror.example.com/api";
    fetchSpy.mockResolvedValueOnce(ok([{ date: 20240101, name: "1월1일" }]));

    await holidays("2024");

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://env-mirror.example.com/api/2024.json",
      expect.any(Object)
    );
  });

  it("should prefer options.baseUrl over env", async () => {
    process.env.HOLIDAYS_KR_BASE_URL = "https://env-mirror.example.com/api";
    fetchSpy.mockResolvedValueOnce(ok([{ date: 20240101, name: "1월1일" }]));

    await holidays("2024", undefined, {
      baseUrl: "https://option-mirror.example.com/api",
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://option-mirror.example.com/api/2024.json",
      expect.any(Object)
    );
  });

  it("should strip trailing slashes from baseUrl", async () => {
    fetchSpy.mockResolvedValueOnce(ok([{ date: 20240101, name: "1월1일" }]));

    await holidays("2024", undefined, {
      baseUrl: "https://my-mirror.example.com/api///",
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://my-mirror.example.com/api/2024.json",
      expect.any(Object)
    );
  });

  it("should use options.signal when provided", async () => {
    const controller = new AbortController();
    fetchSpy.mockResolvedValueOnce(ok([{ date: 20240101, name: "1월1일" }]));

    await holidays("2024", undefined, { signal: controller.signal });

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ signal: controller.signal })
    );
  });
});

describe("holidays — in-memory cache", () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    clearCache();
    delete process.env.HOLIDAYS_KR_BASE_URL;
    fetchSpy = jest.spyOn(global, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("should fetch the same year only once on repeat calls", async () => {
    const items = [{ date: 20240101, name: "1월1일" }];
    fetchSpy.mockResolvedValueOnce(ok(items));

    const first = await holidays("2024");
    const second = await holidays("2024");

    expect(first).toEqual(second);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("should cache 404 responses (no refetch for non-existent year)", async () => {
    fetchSpy.mockResolvedValueOnce({ ok: false, status: 404 } as Response);

    const first = await holidays("2099");
    const second = await holidays("2099");

    expect(first).toEqual(second);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("should treat different baseUrls as separate cache entries", async () => {
    fetchSpy
      .mockResolvedValueOnce(ok([{ date: 20240101, name: "A" }]))
      .mockResolvedValueOnce(ok([{ date: 20240101, name: "B" }]));

    const a = await holidays("2024", undefined, {
      baseUrl: "https://a.example.com",
    });
    const b = await holidays("2024", undefined, {
      baseUrl: "https://b.example.com",
    });

    expect(a.data[0].name).toBe("A");
    expect(b.data[0].name).toBe("B");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("clearCache() should force refetch", async () => {
    const items = [{ date: 20240101, name: "1월1일" }];
    fetchSpy
      .mockResolvedValueOnce(ok(items))
      .mockResolvedValueOnce(ok(items));

    await holidays("2024");
    clearCache();
    await holidays("2024");

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

describe("solarTerms and sundryDays", () => {
  const API = "https://kdata.kxxseop.workers.dev/api/v1";
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    clearCache();
    delete process.env.HOLIDAYS_KR_BASE_URL;
    fetchSpy = jest.spyOn(global, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("should fetch each dataset from its own endpoint", async () => {
    fetchSpy.mockResolvedValue(ok([{ date: 20260204, name: "입춘" }]));

    await holidays("2026");
    await solarTerms("2026");
    await sundryDays("2026");

    expect(fetchSpy.mock.calls.map(([url]) => url)).toEqual([
      `${API}/holidays/2026.json`,
      `${API}/solar-terms/2026.json`,
      `${API}/sundry-days/2026.json`,
    ]);
  });

  it("should return data in the same shape as holidays", async () => {
    const items = [
      { date: 20260715, name: "초복" },
      { date: 20260725, name: "중복" },
    ];
    fetchSpy.mockResolvedValueOnce(ok(items));

    const result = await sundryDays("2026");
    expect(result).toEqual({ success: true, message: "Success", data: items });
  });

  it("should not use HOLIDAYS_KR_BASE_URL", async () => {
    process.env.HOLIDAYS_KR_BASE_URL = "https://env-mirror.example.com/api";
    fetchSpy.mockResolvedValueOnce(ok([]));

    await solarTerms("2026");

    expect(fetchSpy).toHaveBeenCalledWith(
      `${API}/solar-terms/2026.json`,
      expect.any(Object)
    );
  });

  it("should use options.baseUrl when provided", async () => {
    fetchSpy.mockResolvedValueOnce(ok([]));

    await solarTerms("2026", undefined, {
      baseUrl: "https://my-mirror.example.com/terms/",
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://my-mirror.example.com/terms/2026.json",
      expect.any(Object)
    );
  });

  it("should validate years like holidays", async () => {
    const result = await solarTerms("2003");
    expect(result).toEqual({
      success: false,
      message: "Invalid input range. We provide data from 2004 onwards.",
      data: [],
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

const DATA: Record<string, Array<{ date: number; name: string }>> = {
  "2026": [
    { date: 20260101, name: "1월1일" },
    { date: 20261003, name: "개천절" },
    { date: 20261005, name: "대체공휴일(개천절)" },
    { date: 20261009, name: "한글날" },
    { date: 20261225, name: "기독탄신일" },
  ],
  "2027": [{ date: 20270101, name: "1월1일" }],
};

const fakeFetch = async (input: string | URL | Request) => {
  const year = String(input).match(/\/(\d{4})\.json$/)?.[1] ?? "";
  if (!DATA[year]) return { ok: false, status: 404 } as Response;
  return {
    ok: true,
    status: 200,
    json: async () => ({ data: DATA[year] }),
  } as Response;
};

describe("business days", () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    clearCache();
    delete process.env.HOLIDAYS_KR_BASE_URL;
    fetchSpy = jest.spyOn(global, "fetch").mockImplementation(fakeFetch);
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("isHoliday should match published holidays only", async () => {
    await expect(isHoliday(20260101)).resolves.toBe(true);
    await expect(isHoliday(20261005)).resolves.toBe(true);
    await expect(isHoliday(20260102)).resolves.toBe(false);

    await expect(isHoliday(20260103)).resolves.toBe(false);
  });

  it("isBusinessDay should exclude weekends and holidays", async () => {
    await expect(isBusinessDay(20260102)).resolves.toBe(true);
    await expect(isBusinessDay(20260103)).resolves.toBe(false);
    await expect(isBusinessDay(20260104)).resolves.toBe(false);
    await expect(isBusinessDay(20261009)).resolves.toBe(false);
  });

  it("should not fetch for weekends", async () => {
    await expect(isBusinessDay(20280101)).resolves.toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("addBusinessDays should skip weekends and substitute holidays", async () => {
    await expect(addBusinessDays(20261001, 1)).resolves.toBe(20261002);

    await expect(addBusinessDays(20261002, 1)).resolves.toBe(20261006);
    await expect(addBusinessDays(20261006, -1)).resolves.toBe(20261002);
    await expect(addBusinessDays(20261008, 2)).resolves.toBe(20261013);
  });

  it("addBusinessDays should return the date unchanged when amount is 0", async () => {
    await expect(addBusinessDays(20261003, 0)).resolves.toBe(20261003);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("addBusinessDays should cross into the next year", async () => {

    await expect(addBusinessDays(20261231, 1)).resolves.toBe(20270104);
    await expect(addBusinessDays(20270104, -1)).resolves.toBe(20261231);
  });

  it("countBusinessDays should include both ends", async () => {

    await expect(countBusinessDays(20261001, 20261009)).resolves.toBe(5);
    await expect(countBusinessDays(20261002, 20261002)).resolves.toBe(1);
    await expect(countBusinessDays(20261003, 20261005)).resolves.toBe(0);
  });

  it("should throw on invalid dates and arguments", async () => {
    await expect(isHoliday(20260230)).rejects.toThrow(RangeError);
    await expect(isHoliday(20261301)).rejects.toThrow(RangeError);
    await expect(isHoliday(2026010)).rejects.toThrow(RangeError);
    await expect(isHoliday(20260101.5)).rejects.toThrow(RangeError);
    await expect(addBusinessDays(20260102, 1.5)).rejects.toThrow(RangeError);
    await expect(countBusinessDays(20261009, 20261001)).rejects.toThrow(
      RangeError
    );
  });

  it("should throw for years before 2004 and unpublished years", async () => {
    await expect(isBusinessDay(20030102)).rejects.toThrow("before 2004");
    await expect(isBusinessDay(20280103)).rejects.toThrow(
      "Holiday data for 2028 is not published yet."
    );
    await expect(addBusinessDays(20271230, 2)).rejects.toThrow(
      "not published yet"
    );
  });

  it("should throw when the fetch fails", async () => {
    fetchSpy.mockRejectedValueOnce(new Error("Network Error"));
    await expect(isHoliday(20260101)).rejects.toThrow("Network Error");
  });

  it("should use options.baseUrl", async () => {
    await isHoliday(20260101, { baseUrl: "https://example.test/h/" });
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://example.test/h/2026.json",
      expect.anything()
    );
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SEARCH_QUERIES, fetchExplorerIssues } from "@/lib/github/issues";

/**
 * The Issue Explorer's fetch, against a GitHub that misbehaves.
 *
 * Every case here is a way the board has come out short or empty without
 * anything failing: a short page read as the last one, a rate-limited page
 * dropped without a retry, requests sent together and refused together. The
 * clock is faked, so the pauses and the back-off cost no time.
 */

type Body = unknown;
type Responder = (query: string, page: number, attempt: number) => Body;

const FAILED = Symbol("failed");

function item(id: number, overrides: Record<string, unknown> = {}) {
  return {
    id,
    number: id,
    title: `Issue ${id}`,
    repository_url: "https://api.github.com/repos/hiero-ledger/hiero-sdk-js",
    labels: [],
    comments: 0,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function items(from: number, to: number) {
  return Array.from({ length: to - from + 1 }, (_, index) =>
    item(from + index),
  );
}

function page(found: unknown[], total = found.length) {
  return { total_count: total, items: found };
}

const empty = page([]);

/** A `fetch` that answers from `respond` and records what it was asked. */
function stubGitHub(respond: Responder) {
  const requests: {
    query: string;
    page: number;
    url: URL;
    headers: Record<string, string>;
    at: number;
  }[] = [];
  const attempts = new Map<string, number>();
  let inFlight = 0;
  let mostInFlight = 0;

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init: { headers: Record<string, string> }) => {
      const url = new URL(input);
      const query = url.searchParams.get("q") ?? "";
      const pageNumber = Number(url.searchParams.get("page"));
      const key = `${query}#${pageNumber}`;
      const attempt = (attempts.get(key) ?? 0) + 1;

      attempts.set(key, attempt);
      requests.push({
        query,
        page: pageNumber,
        url,
        headers: init.headers,
        at: Date.now(),
      });

      inFlight += 1;
      mostInFlight = Math.max(mostInFlight, inFlight);
      await new Promise(resolve => setTimeout(resolve, 50));
      inFlight -= 1;

      const body = respond(query, pageNumber, attempt);

      return body === FAILED
        ? { ok: false, status: 403, json: async () => ({}) }
        : { ok: true, status: 200, json: async () => body };
    }),
  );

  return {
    requests,
    pagesAskedOf: (query: string) =>
      requests.filter(request => request.query === query).map(r => r.page),
    mostInFlight: () => mostInFlight,
  };
}

async function load() {
  const pending = fetchExplorerIssues();

  await vi.runAllTimersAsync();

  return pending;
}

const [first, ...others] = SEARCH_QUERIES;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("paging", () => {
  it("asks for the next page when a short page is not the last", async () => {
    const github = stubGitHub((query, pageNumber) => {
      if (query !== first) return empty;
      return pageNumber === 1
        ? page(items(1, 83), 150)
        : page(items(84, 150), 150);
    });

    const data = await load();

    expect(github.pagesAskedOf(first)).toEqual([1, 2]);
    expect(data.issues).toHaveLength(150);
    expect(data.totalOpen).toBe(150);
    expect(data.degraded).toBe(false);
  });

  it("stops at the reported total", async () => {
    const github = stubGitHub(query =>
      query === first ? page(items(1, 2)) : empty,
    );

    await load();

    expect(github.requests).toHaveLength(SEARCH_QUERIES.length);
  });

  it("never asks for more than three pages of one search", async () => {
    const github = stubGitHub((query, pageNumber) =>
      query === first
        ? page(items(pageNumber * 100 - 99, pageNumber * 100), 1000)
        : empty,
    );

    const data = await load();

    expect(github.pagesAskedOf(first)).toEqual([1, 2, 3]);
    expect(data.issues).toHaveLength(300);
    expect(data.totalOpen).toBe(1000);
  });
});

describe("a page that fails", () => {
  it("is asked for once more, and a retry that works leaves no mark", async () => {
    const github = stubGitHub((query, _page, attempt) => {
      if (query !== first) return empty;
      return attempt === 1 ? FAILED : page(items(1, 3));
    });

    const data = await load();

    expect(github.pagesAskedOf(first)).toEqual([1, 1]);
    expect(data.issues).toHaveLength(3);
    expect(data.degraded).toBe(false);
  });

  it("marks the board degraded after two attempts and keeps the rest", async () => {
    const github = stubGitHub((query, pageNumber) => {
      if (query !== first) return page([item(900)]);
      return pageNumber === 1 ? page(items(1, 100), 150) : FAILED;
    });

    const data = await load();

    expect(github.pagesAskedOf(first)).toEqual([1, 2, 2]);
    expect(data.degraded).toBe(true);
    expect(data.issues).toHaveLength(100 + others.length);
    expect(data.totalOpen).toBe(150 + others.length);

    for (const query of others) {
      expect(github.pagesAskedOf(query)).toEqual([1]);
    }
  });

  it("includes a 200 that is not a search result", async () => {
    stubGitHub(query =>
      query === first ? { message: "API rate limit exceeded" } : empty,
    );

    const data = await load();

    expect(data.issues).toEqual([]);
    expect(data.degraded).toBe(true);
  });
});

describe("the board", () => {
  it("shows an issue once, newest first, with its repositories sorted", async () => {
    const older = item(1, { updated_at: "2026-01-01T00:00:00Z" });
    const newer = item(2, {
      updated_at: "2026-03-01T00:00:00Z",
      repository_url: "https://api.github.com/repos/hiero-ledger/hiero-sdk-cpp",
    });

    stubGitHub(() => page([older, newer]));

    const data = await load();

    expect(data.issues.map(issue => issue.id)).toEqual([2, 1]);
    expect(data.repos).toEqual(["hiero-sdk-cpp", "hiero-sdk-js"]);
  });
});

describe("the requests", () => {
  it("go out one at a time, at least a second apart", async () => {
    const github = stubGitHub((_query, pageNumber) =>
      page(items(pageNumber * 100 - 99, pageNumber * 100), 200),
    );

    await load();

    const times = github.requests.map(request => request.at);
    const gaps = times.slice(1).map((time, index) => time - times[index]);

    expect(github.requests.length).toBeGreaterThan(1);
    expect(github.mostInFlight()).toBe(1);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(1000);
  });

  it("ask for advanced search, a hundred to a page", async () => {
    const github = stubGitHub(() => empty);

    await load();

    for (const { url } of github.requests) {
      expect(url.searchParams.get("advanced_search")).toBe("true");
      expect(url.searchParams.get("per_page")).toBe("100");
    }
  });

  it("carry GITHUB_TOKEN when it is set, and no header when it is not", async () => {
    vi.stubEnv("GITHUB_TOKEN", "test-token");
    const withToken = stubGitHub(() => empty);
    await load();

    vi.stubEnv("GITHUB_TOKEN", "");
    const without = stubGitHub(() => empty);
    await load();

    expect(withToken.requests[0].headers.Authorization).toBe(
      "Bearer test-token",
    );
    expect(without.requests[0].headers).not.toHaveProperty("Authorization");
  });
});

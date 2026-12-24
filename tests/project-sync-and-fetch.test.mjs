import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { syncGithubProjects } from "../scripts/sync-github.mjs";
import { fetchWithRetry } from "../src/js/core/http.js";
import { loadCachedList } from "../src/js/projects/projects-shared.js";

const noopSleep = async () => {};

function createResponse({ ok = true, status = 200, body = "", headers = {} } = {}) {
  const normalizedHeaders = new Map(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)]),
  );
  return {
    ok,
    status,
    headers: {
      get(name) {
        return normalizedHeaders.get(name.toLowerCase()) ?? null;
      },
    },
    async text() {
      return typeof body === "string" ? body : JSON.stringify(body);
    },
    async json() {
      return typeof body === "string" ? JSON.parse(body) : body;
    },
    async arrayBuffer() {
      return new TextEncoder().encode(String(body)).buffer;
    },
  };
}

describe("fetchWithRetry", () => {
  it("retries transient 404 responses and returns the succeeding response", async () => {
    let calls = 0;
    const delays = [];
    const fetchImpl = async () => {
      calls += 1;
      if (calls < 3) {
        return createResponse({ ok: false, status: 404 });
      }
      return createResponse({ ok: true, status: 200, body: [{ ok: true }] });
    };

    const res = await fetchWithRetry(
      "https://example.test/data",
      {},
      {
        attempts: 3,
        baseDelayMs: 50,
        fetchImpl,
        sleep: async (ms) => {
          delays.push(ms);
        },
      },
    );

    assert.equal(res.status, 200);
    assert.equal(calls, 3);
    assert.deepEqual(delays, [50, 100]);
  });

  it("does not retry non-transient 400 responses", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return createResponse({ ok: false, status: 400 });
    };

    const res = await fetchWithRetry(
      "https://example.test/bad",
      {},
      { attempts: 3, fetchImpl, sleep: noopSleep },
    );

    assert.equal(res.status, 400);
    assert.equal(calls, 1);
  });

  it("retries transient network errors before succeeding", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      if (calls === 1) {
        throw new Error("socket hang up");
      }
      return createResponse({ ok: true, status: 200, body: "ok" });
    };

    const res = await fetchWithRetry(
      "https://example.test/flaky",
      {},
      { attempts: 2, fetchImpl, sleep: noopSleep },
    );

    assert.equal(res.ok, true);
    assert.equal(calls, 2);
  });
});

describe("syncGithubProjects resilience", () => {
  it("requires a GitHub token for GraphQL sync", async () => {
    await assert.rejects(
      () => syncGithubProjects({ token: "", fetchImpl: async () => createResponse() }),
      /token is required/i,
    );
  });

  it("retries transient 404, prefers pinnedItems, and falls back to latest repositories", async () => {
    const dir = await mkdtemp(join(tmpdir(), "haru-gh-sync-"));
    const outputPath = join(dir, "github-projects.json");

    try {
      let calls = 0;
      let capturedUrl = "";
      let capturedInit = null;
      const fetchImpl = async (url, init) => {
        calls += 1;
        capturedUrl = url;
        capturedInit = init;
        if (calls === 1) {
          return createResponse({ ok: false, status: 404 });
        }
        return createResponse({
          ok: true,
          status: 200,
          body: {
            data: {
              user: {
                pinnedItems: {
                  nodes: [
                    {
                      name: "LevelDesignKit",
                      url: "https://github.com/haruchanz64/LevelDesignKit",
                      description: "Level design suite",
                      isFork: false,
                      isArchived: false,
                      createdAt: "2026-12-07T00:00:00Z",
                      pushedAt: "2026-12-07T00:00:00Z",
                      primaryLanguage: { name: "C#" },
                      repositoryTopics: {
                        nodes: [{ topic: { name: "unity" } }, { topic: { name: "upm" } }],
                      },
                    },
                    {
                      name: "ArchivedPinned",
                      url: "https://github.com/haruchanz64/ArchivedPinned",
                      description: "Should be skipped",
                      isFork: false,
                      isArchived: true,
                      createdAt: "2026-01-01T00:00:00Z",
                    },
                  ],
                },
                repositories: { nodes: [] },
              },
            },
          },
        });
      };

      const synced = await syncGithubProjects({
        token: "test-token",
        outputPath,
        fetchImpl,
        sleep: noopSleep,
        attempts: 2,
      });

      assert.equal(calls, 2);
      assert.equal(capturedUrl, "https://api.github.com/graphql");
      assert.equal(capturedInit.method, "POST");
      assert.equal(capturedInit.headers.Authorization, "Bearer test-token");
      assert.equal(synced.length, 1);
      assert.deepEqual(synced[0], {
        name: "LevelDesignKit",
        html_url: "https://github.com/haruchanz64/LevelDesignKit",
        description: "Level design suite",
        language: "C#",
        topics: ["unity", "upm"],
        released_at: "2026-12-07",
      });

      // Falls back to repositories.nodes when pinnedItems is empty
      const fallbackSynced = await syncGithubProjects({
        token: "test-token",
        outputPath,
        fetchImpl: async () =>
          createResponse({
            ok: true,
            status: 200,
            body: {
              data: {
                user: {
                  pinnedItems: { nodes: [] },
                  repositories: {
                    nodes: [
                      {
                        name: "AuthClient",
                        url: "https://github.com/haruchanz64/AuthClient",
                        description: "Auth and REST client",
                        isFork: false,
                        isArchived: false,
                        createdAt: "2026-07-11T00:00:00Z",
                        primaryLanguage: { name: "C#" },
                        repositoryTopics: { nodes: [{ topic: { name: "unity" } }] },
                      },
                    ],
                  },
                },
              },
            },
          }),
        sleep: noopSleep,
        attempts: 1,
      });

      assert.equal(fallbackSynced.length, 1);
      assert.equal(fallbackSynced[0].name, "AuthClient");

      const originalContent = await readFile(outputPath, "utf8");

      // Rejects GraphQL errors without overwriting output
      await assert.rejects(
        () =>
          syncGithubProjects({
            token: "test-token",
            outputPath,
            fetchImpl: async () =>
              createResponse({
                ok: true,
                status: 200,
                body: { errors: [{ message: "Bad credentials" }] },
              }),
            sleep: noopSleep,
            attempts: 1,
          }),
        /GraphQL error: Bad credentials/i,
      );

      // Rejects empty eligible repos without overwriting output
      await assert.rejects(
        () =>
          syncGithubProjects({
            token: "test-token",
            outputPath,
            fetchImpl: async () =>
              createResponse({
                ok: true,
                status: 200,
                body: {
                  data: {
                    user: {
                      pinnedItems: { nodes: [] },
                      repositories: { nodes: [] },
                    },
                  },
                },
              }),
            sleep: noopSleep,
            attempts: 1,
          }),
        /no eligible repositories/i,
      );
      assert.equal(await readFile(outputPath, "utf8"), originalContent);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe("loadCachedList fallback behavior", () => {
  it("falls back cleanly when primary returns an empty array", async () => {
    const fallbackItems = [{ name: "MelodyDSP" }];
    const result = await loadCachedList({
      cacheKey: "test_empty_primary_fallback",
      ttlMs: 60_000,
      fetchPrimary: async () => [],
      fetchFallback: async () => fallbackItems,
      label: "Test projects",
    });

    assert.deepEqual(result, fallbackItems);
  });
});

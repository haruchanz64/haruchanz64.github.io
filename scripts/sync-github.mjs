import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchWithRetry } from "../src/js/core/http.js";
import {
  GITHUB_USERNAME,
  RECENT_PROJECT_COUNT,
  resolveRepoReleaseDate,
  selectLatestGithubRepos,
} from "../src/js/projects/github-config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const GITHUB_PROJECTS_OUTPUT_PATH = resolve(__dirname, "../src/data/github-projects.json");
const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";

const GITHUB_REPOS_QUERY = `
  query SyncPortfolioRepos($login: String!, $pinnedCount: Int!) {
    user(login: $login) {
      pinnedItems(first: $pinnedCount, types: REPOSITORY) {
        nodes {
          ... on Repository {
            name
            url
            description
            isFork
            isArchived
            createdAt
            pushedAt
            primaryLanguage {
              name
            }
            repositoryTopics(first: 20) {
              nodes {
                topic {
                  name
                }
              }
            }
          }
        }
      }
      repositories(
        first: 100
        ownerAffiliations: OWNER
        privacy: PUBLIC
        orderBy: { field: CREATED_AT, direction: DESC }
      ) {
        nodes {
          name
          url
          description
          isFork
          isArchived
          createdAt
          pushedAt
          primaryLanguage {
            name
          }
          repositoryTopics(first: 20) {
            nodes {
              topic {
                name
              }
            }
          }
        }
      }
    }
  }
`;

export function normalizeGraphqlRepo(node) {
  if (!node?.name || !node?.url) return null;
  return {
    name: node.name,
    html_url: node.url,
    description: node.description || "",
    language: node.primaryLanguage?.name || "N/A",
    topics: Array.isArray(node.repositoryTopics?.nodes)
      ? node.repositoryTopics.nodes.map((entry) => entry?.topic?.name).filter(Boolean)
      : [],
    fork: Boolean(node.isFork),
    archived: Boolean(node.isArchived),
    created_at: node.createdAt || "",
    pushed_at: node.pushedAt || "",
  };
}

function formatSyncedRepo(repo) {
  const releasedAt = resolveRepoReleaseDate(repo);
  return {
    name: repo.name,
    html_url: repo.html_url,
    description: repo.description || "",
    language: repo.language || "N/A",
    topics: Array.isArray(repo.topics) ? repo.topics : [],
    ...(releasedAt ? { released_at: releasedAt } : {}),
  };
}

export async function syncGithubProjects({
  token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN,
  outputPath = GITHUB_PROJECTS_OUTPUT_PATH,
  fetchImpl,
  sleep,
  attempts = 3,
  baseDelayMs = 600,
  timeoutMs = 12_000,
} = {}) {
  if (!token) {
    throw new Error("GITHUB_TOKEN or GH_TOKEN is required for GitHub GraphQL sync");
  }

  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "haru-portfolio-sync/2.0",
  };

  const res = await fetchWithRetry(
    GITHUB_GRAPHQL_URL,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        query: GITHUB_REPOS_QUERY,
        variables: {
          login: GITHUB_USERNAME,
          pinnedCount: RECENT_PROJECT_COUNT,
        },
      }),
    },
    { attempts, baseDelayMs, timeoutMs, fetchImpl, sleep },
  );

  if (!res.ok) {
    throw new Error(`GitHub GraphQL API ${res.status}`);
  }

  const payload = await res.json();
  if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
    throw new Error(`GitHub GraphQL error: ${payload.errors[0]?.message || "Unknown error"}`);
  }

  const user = payload?.data?.user;
  if (!user) {
    throw new Error(`GitHub GraphQL returned no user for "${GITHUB_USERNAME}"`);
  }

  const pinnedNodes = Array.isArray(user.pinnedItems?.nodes) ? user.pinnedItems.nodes : [];
  const pinnedRepos = pinnedNodes
    .map(normalizeGraphqlRepo)
    .filter((repo) => repo && !repo.fork && !repo.archived)
    .slice(0, RECENT_PROJECT_COUNT)
    .map(formatSyncedRepo)
    .sort(
      (a, b) => (Date.parse(b.released_at || "") || 0) - (Date.parse(a.released_at || "") || 0),
    );

  const repoNodes = Array.isArray(user.repositories?.nodes) ? user.repositories.nodes : [];
  const latestRepos = selectLatestGithubRepos(
    repoNodes.map(normalizeGraphqlRepo).filter(Boolean),
    RECENT_PROJECT_COUNT,
  ).map(({ created_at: _createdAt, ...repo }) => repo);

  const synced = pinnedRepos.length > 0 ? pinnedRepos : latestRepos;
  if (synced.length === 0) {
    throw new Error("GitHub GraphQL returned no eligible repositories");
  }

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(synced, null, 2)}\n`, "utf8");
  console.log(`Synced ${synced.length} GitHub projects to ${outputPath}`);
  return synced;
}

const isMainModule =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  syncGithubProjects().catch((err) => {
    console.warn(`Warning: failed to sync GitHub projects (${err.message})`);
    process.exitCode = 0;
  });
}

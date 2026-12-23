import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_GH_USER = "Sajid-ul-Islam";
const CACHE_TTL_MS = 30_000;

type GitHubUser = {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  followers: number;
  public_repos: number;
};

type GitHubRepo = {
  name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  pushed_at: string;
  fork: boolean;
};

type GitHubEvent = {
  type: string;
  created_at: string;
  repo: { name: string };
  actor?: { login?: string; display_login?: string };
  payload?: {
    commits?: { sha: string; message: string; author?: { name?: string } }[];
  };
};

type GitHubCommitItem = {
  sha: string;
  commit?: {
    message?: string;
    author?: { name?: string; date?: string };
    committer?: { date?: string };
  };
  author?: { login?: string };
};

type NormalizedCommit = {
  repo: string;
  message: string;
  author: string;
  time: string;
  sha: string;
  url: string;
};

type GitHubPayload = {
  ok: boolean;
  source: "live" | "cache" | "fallback";
  tokenInvalid?: boolean;
  user: {
    username: string;
    name: string;
    avatarUrl: string;
    profileUrl: string;
    followers: number;
    publicRepos: number;
  };
  stats: {
    totalRepos: number;
    totalStars: number;
    topLanguages: string[];
    lastUpdated: string;
  };
  topRepos: {
    name: string;
    url: string;
    description: string | null;
    stars: number;
    language: string | null;
    pushedAt: string;
  }[];
  recentCommits: NormalizedCommit[];
};

let memoryCache: { data: GitHubPayload; expiresAt: number } | null = null;

async function fetchGitHub<T>(
  url: string,
  token?: string
): Promise<{ data: T | null; tokenInvalid: boolean }> {
  const doFetch = async (useToken: boolean) => {
    const headers: HeadersInit = {
      Accept: "application/vnd.github+json",
      "User-Agent": "Sajid-Portfolio-App",
    };
    if (useToken && token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(url, {
        headers,
        signal: controller.signal,
        cache: "no-store",
      });
      return response;
    } finally {
      clearTimeout(timeout);
    }
  };

  try {
    let response = await doFetch(Boolean(token));
    let tokenInvalid = false;

    // If GITHUB_TOKEN is expired/invalid (401/403), retry unauthenticated so live data still loads.
    if (token && (response.status === 401 || response.status === 403)) {
      tokenInvalid = true;
      response = await doFetch(false);
    }

    if (!response.ok) return { data: null, tokenInvalid };
    return { data: (await response.json()) as T, tokenInvalid };
  } catch {
    return { data: null, tokenInvalid: false };
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "1";

  if (!forceRefresh && memoryCache && Date.now() < memoryCache.expiresAt) {
    return NextResponse.json(
      { ...memoryCache.data, source: "cache" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const username = process.env.GITHUB_USERNAME?.trim() || DEFAULT_GH_USER;
  const rawToken = process.env.GITHUB_TOKEN?.trim();
  const token = rawToken || undefined;

  const [userRes, reposRes, eventsRes] = await Promise.all([
    fetchGitHub<GitHubUser>(`https://api.github.com/users/${username}`, token),
    fetchGitHub<GitHubRepo[]>(
      `https://api.github.com/users/${username}/repos?sort=pushed&per_page=30`,
      token
    ),
    fetchGitHub<GitHubEvent[]>(
      `https://api.github.com/users/${username}/events/public?per_page=30`,
      token
    ),
  ]);

  const tokenInvalid = userRes.tokenInvalid || reposRes.tokenInvalid || eventsRes.tokenInvalid;
  const user = userRes.data;
  const safeRepos = Array.isArray(reposRes.data) ? reposRes.data : [];
  const safeEvents = Array.isArray(eventsRes.data) ? eventsRes.data : [];

  // Aggregate stars and languages across recently pushed repos
  const languageCounts: Record<string, number> = {};
  let totalStars = 0;
  for (const repo of safeRepos) {
    totalStars += repo.stargazers_count || 0;
    if (repo.language) {
      languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
    }
  }

  const topLanguages = Object.entries(languageCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([lang]) => lang);

  // Extract recent commits from public PushEvents (single API call)
  const commits: NormalizedCommit[] = [];
  for (const event of safeEvents) {
    if (event.type !== "PushEvent" || !event.payload?.commits?.length) continue;
    const repoShort = event.repo.name.includes("/")
      ? event.repo.name.split("/")[1]
      : event.repo.name;

    for (const c of [...event.payload.commits].reverse()) {
      const msg = (c.message || "").split("\n")[0].trim();
      if (!msg) continue;
      commits.push({
        repo: repoShort,
        message: msg,
        author: c.author?.name || event.actor?.display_login || event.actor?.login || username,
        time: event.created_at,
        sha: (c.sha || "").slice(0, 7),
        url: `https://github.com/${event.repo.name}/commit/${c.sha}`,
      });
    }
  }

  // Fallback to per-repo commit fetches only if public events returned none
  let recentCommits = commits
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 8);

  if (recentCommits.length === 0 && safeRepos.length > 0) {
    const activeRepos = safeRepos.filter((r) => !r.fork).slice(0, 3);
    const repoCommitLists = await Promise.all(
      activeRepos.map((repo) =>
        fetchGitHub<GitHubCommitItem[]>(
          `https://api.github.com/repos/${username}/${repo.name}/commits?per_page=3`,
          tokenInvalid ? undefined : token
        ).then(({ data }) => {
          if (!Array.isArray(data)) return [];
          return data.map((c) => ({
            repo: repo.name,
            message: (c.commit?.message || "").split("\n")[0],
            author: c.commit?.author?.name || c.author?.login || username,
            time: c.commit?.author?.date || c.commit?.committer?.date || repo.pushed_at,
            sha: (c.sha || "").slice(0, 7),
            url: `https://github.com/${username}/${repo.name}/commit/${c.sha}`,
          }));
        })
      )
    );
    recentCommits = repoCommitLists
      .flat()
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 8);
  }

  // Sort top repos: starred first, then most recently pushed
  const topRepos = [...safeRepos]
    .filter((r) => !r.fork)
    .sort((a, b) => {
      if ((b.stargazers_count || 0) !== (a.stargazers_count || 0)) {
        return (b.stargazers_count || 0) - (a.stargazers_count || 0);
      }
      return new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime();
    })
    .slice(0, 6)
    .map((r) => ({
      name: r.name,
      url: r.html_url,
      description: r.description,
      stars: r.stargazers_count,
      language: r.language,
      pushedAt: r.pushed_at,
    }));

  const hasLiveData = Boolean(user || safeRepos.length > 0 || recentCommits.length > 0);

  if (!hasLiveData && memoryCache) {
    return NextResponse.json(
      { ...memoryCache.data, source: "cache" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const payload: GitHubPayload = {
    ok: hasLiveData,
    source: hasLiveData ? "live" : "fallback",
    tokenInvalid,
    user: {
      username: user?.login ?? username,
      name: user?.name ?? "Sajid Islam",
      avatarUrl: user?.avatar_url ?? `https://avatars.githubusercontent.com/${username}`,
      profileUrl: user?.html_url ?? `https://github.com/${username}`,
      followers: user?.followers ?? 0,
      publicRepos: user?.public_repos ?? safeRepos.length,
    },
    stats: {
      totalRepos: user?.public_repos ?? safeRepos.length,
      totalStars,
      topLanguages,
      lastUpdated: new Date().toISOString(),
    },
    topRepos,
    recentCommits,
  };

  if (hasLiveData) {
    memoryCache = { data: payload, expiresAt: Date.now() + CACHE_TTL_MS };
  }

  return NextResponse.json(payload, {
    headers: { "Cache-Control": "no-store" },
  });
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { LuGitBranch, LuRefreshCw, LuStar } from "react-icons/lu";
import Image from "next/image";
import Panel from "../Panel";
import Badge from "../Badge";

type GitHubData = {
  ok: boolean;
  source?: "live" | "cache" | "fallback";
  tokenInvalid?: boolean;
  error?: string;
  user?: {
    username: string;
    name: string;
    avatarUrl: string;
    profileUrl: string;
    followers: number;
    publicRepos: number;
  };
  stats?: {
    totalStars: number;
    topLanguages?: string[];
    lastUpdated: string;
  };
  topRepos?: {
    name: string;
    url: string;
    description?: string | null;
    stars: number;
    language?: string | null;
  }[];
  recentCommits?: {
    repo: string;
    message: string;
    author?: string;
    sha?: string;
    url: string;
    time: string;
  }[];
};

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString();
}

export default function SourceControlPanel() {
  const [data, setData] = useState<GitHubData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const fetchGitHubData = useCallback(async (force = false) => {
    setIsRefreshing(true);
    try {
      const url = force ? "/api/github?refresh=1" : "/api/github";
      const response = await fetch(url, { cache: "no-store" });
      const payload = (await response.json()) as GitHubData;
      setData(payload);
      setStatus(payload.ok ? "ready" : "error");
      setLastRefreshed(new Date());
    } catch {
      setStatus((prev) => (prev === "ready" ? "ready" : "error"));
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchGitHubData(false);
    const intervalId = setInterval(() => fetchGitHubData(false), 30_000);
    return () => clearInterval(intervalId);
  }, [fetchGitHubData]);

  if (status === "loading" && !data) {
    return (
      <div className="p-4 text-vscode-sm text-[var(--vscode-text-secondary)]">
        Loading GitHub activity...
      </div>
    );
  }

  if (status === "error" || !data?.ok || !data.user || !data.stats) {
    return (
      <div className="p-4 space-y-3 text-vscode-sm text-[var(--vscode-text-secondary)]">
        <p>
          {data?.error
            ? `Unable to load GitHub activity: ${data.error}`
            : "Unable to load live GitHub activity right now."}
        </p>
        <button
          onClick={() => fetchGitHubData(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[var(--vscode-border)] text-vscode-xs text-[var(--vscode-text-primary)] hover:bg-[var(--vscode-list-hoverBackground)] transition-colors"
        >
          <LuRefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <Panel>
        <div className="flex items-center gap-3">
          <Image
            src={data.user.avatarUrl}
            alt={data.user.name}
            width={40}
            height={40}
            className="w-10 h-10 rounded-full border border-[var(--vscode-border)]"
          />
          <div className="flex-1 min-w-0">
            <h3 className="text-vscode-sm font-semibold text-[var(--vscode-text-primary)] truncate">
              {data.user.name}
            </h3>
            <a
              href={data.user.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-vscode-xs text-[var(--vscode-text-link)] hover:text-[var(--vscode-text-linkHover)]"
            >
              @{data.user.username}
            </a>
          </div>
          <Badge variant="info">{data.user.publicRepos} repos</Badge>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-vscode-xs text-[var(--vscode-text-secondary)] tabular-nums">
          <div className="flex items-center gap-1">
            <LuStar size={12} /> {data.stats.totalStars} stars
          </div>
          <div className="flex items-center gap-1">
            <LuGitBranch size={12} /> {data.user.followers} followers
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--vscode-text-muted)]">
          <span>
            Updated {lastRefreshed ? lastRefreshed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}
          </span>
          <button
            onClick={() => fetchGitHubData(true)}
            disabled={isRefreshing}
            title="Refresh GitHub feed now"
            className="inline-flex items-center gap-1 text-[var(--vscode-text-secondary)] hover:text-[var(--vscode-text-primary)] transition-colors disabled:opacity-50"
          >
            <LuRefreshCw size={11} className={isRefreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </Panel>

      <Panel>
        <h3 className="text-vscode-sm font-semibold text-[var(--vscode-text-primary)] mb-2">
          Top Repositories
        </h3>
        {data.topRepos && data.topRepos.length > 0 ? (
          <div className="space-y-2">
            {data.topRepos.map((repo) => (
              <a
                key={repo.name}
                href={repo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-2 rounded border border-[var(--vscode-border)] hover:border-[var(--vscode-focusBorder)] hover:bg-[var(--vscode-list-hoverBackground)] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-vscode-sm font-medium text-[var(--vscode-text-primary)] truncate">
                    {repo.name}
                  </span>
                  <span className="text-vscode-xs text-[var(--vscode-text-secondary)] tabular-nums flex-shrink-0">
                    ★ {repo.stars}
                  </span>
                </div>
                {repo.description ? (
                  <p className="text-vscode-xs text-[var(--vscode-text-secondary)] line-clamp-2 mt-0.5">
                    {repo.description}
                  </p>
                ) : null}
                {repo.language ? (
                  <span className="inline-block mt-1 text-[10px] font-mono text-[var(--vscode-text-muted)]">
                    {repo.language}
                  </span>
                ) : null}
              </a>
            ))}
          </div>
        ) : (
          <div className="text-vscode-xs text-[var(--vscode-text-secondary)]">
            No repositories returned by GitHub API.
          </div>
        )}
      </Panel>

      <Panel>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-vscode-sm font-semibold text-[var(--vscode-text-primary)] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-[var(--vscode-accent)] rounded-full" />
            Live Commits Feed
          </h3>
          <span className="text-[9px] font-mono text-[var(--vscode-text-muted)]">
            auto 30s
          </span>
        </div>
        <div className="space-y-2">
          {data.recentCommits && data.recentCommits.length > 0 ? (
            data.recentCommits.map((commit, index) => (
              <a
                key={`${commit.repo}-${commit.sha || index}`}
                href={commit.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-2 rounded border border-[var(--vscode-border)] hover:border-[var(--vscode-focusBorder)] hover:bg-[var(--vscode-list-hoverBackground)] transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="text-vscode-xs font-semibold text-[var(--vscode-text-secondary)] truncate">
                    {commit.repo}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--vscode-text-muted)] flex-shrink-0 tabular-nums">
                    {formatRelativeTime(commit.time)}
                  </span>
                </div>
                <div className="text-vscode-sm text-[var(--vscode-text-primary)] line-clamp-2">
                  {commit.message}
                </div>
              </a>
            ))
          ) : (
            <div className="text-vscode-xs text-[var(--vscode-text-secondary)]">
              No recent public commits found.
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

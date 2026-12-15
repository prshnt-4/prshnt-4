import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configPath = path.join(root, "profile/config.json");
const outPath = path.join(root, "profile/data/github.json");
const GQL = "https://api.github.com/graphql";
const REST = "https://api.github.com";

function emptyPayload(username, reason) {
  return {
    fetchedAt: new Date().toISOString(),
    username,
    source: "unavailable",
    sample: false,
    available: false,
    reason,
    user: {
      login: username,
      name: null,
      followers: 0,
      publicRepos: 0
    },
    lifetime: {
      publicRepos: 0,
      stars: 0,
      followers: 0,
      pullRequests: null,
      issues: null
    },
    lastYear: {
      label: "Last 12 months",
      commits: null,
      pullRequests: null,
      issues: null,
      totalContributions: null
    },
    languages: [],
    repos: [],
    calendar: []
  };
}

async function request(url, token, options = {}) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "prshnt-4-profile-cards",
    ...(options.headers ?? {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { parseError: true, text };
  }
  if (!res.ok) {
    const err = new Error(`GitHub API ${res.status} ${url}`);
    err.status = res.status;
    err.body = json;
    throw err;
  }
  return json;
}

async function graphql(token, query, variables) {
  const json = await request(GQL, token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables })
  });
  if (json.errors) {
    const err = new Error(json.errors.map((e) => e.message).join("; "));
    err.body = json;
    throw err;
  }
  return json.data;
}

async function restUser(username, token) {
  return request(`${REST}/users/${username}`, token);
}

async function restRepos(username, token) {
  const repos = [];
  let page = 1;
  while (page <= 10) {
    const batch = await request(
      `${REST}/users/${username}/repos?per_page=100&page=${page}&type=owner&sort=updated`,
      token
    );
    if (!Array.isArray(batch) || batch.length === 0) {
      break;
    }
    repos.push(...batch);
    if (batch.length < 100) {
      break;
    }
    page += 1;
  }
  return repos.filter((r) => !r.fork);
}

async function restLanguages(repos, token) {
  const languages = new Map();
  const details = [];
  for (const repo of repos) {
    const langs = await request(repo.languages_url, token);
    details.push({
      name: repo.name,
      url: repo.html_url,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      languages: langs
    });
    for (const [name, bytes] of Object.entries(langs)) {
      languages.set(name, (languages.get(name) ?? 0) + bytes);
    }
  }
  return { languages, details };
}

const CALENDAR_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    followers { totalCount }
    issues { totalCount }
    pullRequests { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        name
        url
        description
        stargazerCount
        primaryLanguage { name color }
        languages(first: 20, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
      }
    }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount }
        }
      }
    }
  }
}`;

const REPO_PAGE_QUERY = `
query($login: String!, $cursor: String) {
  user(login: $login) {
    repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name
        url
        description
        stargazerCount
        primaryLanguage { name color }
        languages(first: 20, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

function flattenCalendar(weeks) {
  const days = [];
  for (const week of weeks ?? []) {
    for (const day of week.contributionDays ?? []) {
      days.push({ date: day.date, count: day.contributionCount });
    }
  }
  return days;
}

function languageTotals(nodes, colorHint = new Map()) {
  const bytes = new Map();
  const colors = new Map(colorHint);
  for (const node of nodes) {
    for (const edge of node.languages?.edges ?? []) {
      bytes.set(edge.node.name, (bytes.get(edge.node.name) ?? 0) + edge.size);
      if (edge.node.color) {
        colors.set(edge.node.name, edge.node.color);
      }
    }
  }
  return [...bytes.entries()]
    .map(([name, total]) => ({ name, bytes: total, color: colors.get(name) ?? null }))
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));
}

async function fetchGraphql(username, token) {
  const to = new Date();
  const from = new Date(to);
  from.setUTCFullYear(from.getUTCFullYear() - 1);
  const data = await graphql(token, CALENDAR_QUERY, {
    login: username,
    from: from.toISOString(),
    to: to.toISOString()
  });
  const user = data.user;
  if (!user) {
    throw new Error(`GitHub user ${username} was not found`);
  }
  const repoNodes = [...user.repositories.nodes];
  let cursor = user.repositories.pageInfo.endCursor;
  let more = user.repositories.pageInfo.hasNextPage;
  while (more) {
    const page = await graphql(token, REPO_PAGE_QUERY, { login: username, cursor });
    repoNodes.push(...page.user.repositories.nodes);
    more = page.user.repositories.pageInfo.hasNextPage;
    cursor = page.user.repositories.pageInfo.endCursor;
  }
  const calendar = flattenCalendar(user.contributionsCollection.contributionCalendar.weeks);
  const languages = languageTotals(repoNodes);
  const stars = repoNodes.reduce((acc, r) => acc + r.stargazerCount, 0);
  return {
    fetchedAt: new Date().toISOString(),
    username,
    source: "graphql",
    sample: false,
    available: true,
    reason: null,
    user: {
      login: username,
      name: null,
      followers: user.followers.totalCount,
      publicRepos: user.repositories.totalCount
    },
    lifetime: {
      label: "Lifetime public account totals",
      publicRepos: user.repositories.totalCount,
      stars,
      followers: user.followers.totalCount,
      pullRequests: user.pullRequests.totalCount,
      issues: user.issues.totalCount
    },
    lastYear: {
      label: "Last 12 months",
      commits: user.contributionsCollection.totalCommitContributions,
      pullRequests: user.contributionsCollection.totalPullRequestContributions,
      issues: user.contributionsCollection.totalIssueContributions,
      totalContributions: user.contributionsCollection.contributionCalendar.totalContributions
    },
    languages,
    repos: repoNodes.map((r) => ({
      name: r.name,
      url: r.url,
      description: r.description,
      stars: r.stargazerCount,
      language: r.primaryLanguage?.name ?? null,
      languageColor: r.primaryLanguage?.color ?? null
    })),
    calendar
  };
}

const LANGUAGE_COLORS = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  CSS: "#563d7c",
  HTML: "#e34c26",
  "Jupyter Notebook": "#DA5B0B"
};

async function fetchRest(username, token) {
  const user = await restUser(username, token);
  const repos = await restRepos(username, token);
  const { languages, details } = await restLanguages(repos, token);
  const stars = repos.reduce((acc, r) => acc + r.stargazers_count, 0);
  return {
    fetchedAt: new Date().toISOString(),
    username,
    source: token ? "rest" : "rest-unauthenticated",
    sample: false,
    available: true,
    reason: token
      ? "GraphQL unavailable; used public REST data. Contribution calendar, last-year commits, pull requests and issues are unavailable."
      : "GITHUB_TOKEN missing. Used public REST data only. Contribution calendar, last-year commits, pull requests and issues are unavailable.",
    user: {
      login: user.login,
      name: user.name,
      followers: user.followers,
      publicRepos: user.public_repos
    },
    lifetime: {
      label: "Lifetime public account totals",
      publicRepos: user.public_repos,
      stars,
      followers: user.followers,
      pullRequests: null,
      issues: null
    },
    lastYear: {
      label: "Last 12 months",
      commits: null,
      pullRequests: null,
      issues: null,
      totalContributions: null
    },
    languages: [...languages.entries()]
      .map(([name, bytes]) => ({ name, bytes, color: LANGUAGE_COLORS[name] ?? null }))
      .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name)),
    repos: details.map((r) => ({
      name: r.name,
      url: r.url,
      description: r.description,
      stars: r.stars,
      language: r.language,
      languageColor: LANGUAGE_COLORS[r.language] ?? null
    })),
    calendar: []
  };
}

async function main() {
  const config = JSON.parse(await readFile(configPath, "utf8"));
  const username = config.githubUsername;
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  await mkdir(path.dirname(outPath), { recursive: true });
  if (!token) {
    console.log("GITHUB_TOKEN is not set. Fetching public REST data only.");
    console.log("Contribution calendar and last-year commit/PR/issue totals require a token.");
    console.log("Create a fine-grained PAT with public access, or rely on GitHub Actions GITHUB_TOKEN.");
  }
  try {
    let payload;
    if (token) {
      try {
        payload = await fetchGraphql(username, token);
      } catch (error) {
        console.error("GraphQL fetch failed:", error.message);
        payload = await fetchRest(username, token);
      }
    } else {
      payload = await fetchRest(username, "");
    }
    await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`);
    console.log(`Wrote ${path.relative(root, outPath)} from ${payload.source}`);
  } catch (error) {
    console.error("GitHub fetch failed:", error.message);
    if (error.status === 403) {
      console.error("Rate limit or permissions error. Wait or use a token with public_repo read access.");
    }
    let previous = null;
    try {
      previous = JSON.parse(await readFile(outPath, "utf8"));
    } catch {
      previous = null;
    }
    if (previous?.available) {
      console.log("Keeping the previous verified GitHub snapshot.");
      process.exit(0);
    }
    await writeFile(outPath, `${JSON.stringify(emptyPayload(username, error.message), null, 2)}\n`);
    console.log("Wrote an unavailable snapshot. Cards will show labelled unavailable or sample-free empty states.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(0);
});

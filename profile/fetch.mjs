import fs from 'node:fs/promises';
import path from 'node:path';

const configRaw = await fs.readFile('profile/config.json', 'utf8');
const config = JSON.parse(configRaw);
const username = config.username;
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('No GITHUB_TOKEN found. Skipping live fetch (render.mjs will use sample data).');
  process.exit(0);
}

const query = `
query($username: String!) {
  user(login: $username) {
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': 'TrumperBee-Profile-Generator'
  },
  body: JSON.stringify({ query, variables: { username } })
});

const json = await res.json();
if (json.errors) {
  console.error('GraphQL Errors:', JSON.stringify(json.errors, null, 2));
  process.exit(1);
}

const user = json.data.user;
const repos = user.repositories.nodes;
const totalStars = repos.reduce((acc, r) => acc + r.stargazerCount, 0);

const langMap = new Map();
let totalBytes = 0;
for (const repo of repos) {
  for (const edge of repo.languages.edges) {
    const { name, color } = edge.node;
    const prev = langMap.get(name) || { name, color: color || '#888888', size: 0 };
    prev.size += edge.size;
    langMap.set(name, prev);
    totalBytes += edge.size;
  }
}

const languages = [...langMap.values()]
  .sort((a, b) => b.size - a.size)
  .slice(0, 6)
  .map((l) => ({
    name: l.name,
    color: l.color,
    percent: totalBytes > 0 ? Math.max(1, Math.round((l.size / totalBytes) * 100)) : 0
  }));

if (languages.length > 0) {
  const sum = languages.reduce((a, b) => a + b.percent, 0);
  languages[0].percent += 100 - sum;
}

const days = user.contributionsCollection.contributionCalendar.weeks.flatMap(
  (w) => w.contributionDays
);

let longestStreak = 0;
let longestStart = '';
let longestEnd = '';
let tempStreak = 0;
let tempStart = '';

for (const d of days) {
  if (d.contributionCount > 0) {
    if (tempStreak === 0) tempStart = d.date;
    tempStreak++;
    if (tempStreak > longestStreak) {
      longestStreak = tempStreak;
      longestStart = tempStart;
      longestEnd = d.date;
    }
  } else {
    tempStreak = 0;
  }
}

let currentStreak = 0;
let currentStart = '';
let currentEnd = '';
for (let i = days.length - 1; i >= 0; i--) {
  const d = days[i];
  if (d.contributionCount > 0) {
    if (currentStreak === 0) currentEnd = d.date;
    currentStreak++;
    currentStart = d.date;
  } else if (i < days.length - 1) {
    break;
  }
}

const output = {
  isSample: false,
  fetchedAt: new Date().toISOString(),
  stats: {
    commits:
      user.contributionsCollection.totalCommitContributions +
      user.contributionsCollection.restrictedContributionsCount,
    prs: user.contributionsCollection.totalPullRequestContributions,
    issues: user.contributionsCollection.totalIssueContributions,
    stars: totalStars,
    repos: user.repositories.totalCount
  },
  languages,
  calendar: {
    total: user.contributionsCollection.contributionCalendar.totalContributions,
    weeks: user.contributionsCollection.contributionCalendar.weeks,
    longestStreak: { count: longestStreak, start: longestStart, end: longestEnd },
    currentStreak: { count: currentStreak, start: currentStart, end: currentEnd }
  }
};

await fs.mkdir(path.dirname('profile/data/github.json'), { recursive: true });
await fs.writeFile('profile/data/github.json', JSON.stringify(output, null, 2));
console.log('Successfully fetched live GitHub data to profile/data/github.json');
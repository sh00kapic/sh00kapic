import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { publicDays } from './metrics.mjs';

const { username } = JSON.parse(await readFile(new URL('config.json', import.meta.url)));
const token = process.env.GITHUB_TOKEN;
const useCli = process.argv.includes('--gh');
if (!token && !useCli) {
  console.log('No GITHUB_TOKEN. Keeping the last snapshot, or using labeled sample data.');
  process.exit(0);
}

// No credentials are persisted. --gh is an explicit opt-in for a local GitHub CLI session.
async function request(query, variables) {
  const body = JSON.stringify({ query, variables });
  let json;
  if (useCli) {
    json = JSON.parse(execFileSync('gh', ['api', 'graphql', '--input', '-'],
      { input: body, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }));
  } else {
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body, signal: AbortSignal.timeout(45000)
    });
    if (!response.ok) throw new Error('GitHub API status ' + response.status);
    json = await response.json();
  }
  if (json.errors || !json.data.user) throw new Error(json.errors?.[0]?.message ?? 'Missing user');
  return json.data.user;
}

const summary = await request(`query Profile($login: String!) {
  user(login: $login) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`, { login: username });
const activity = summary.contributionsCollection;
let days = activity.contributionCalendar.weeks.flatMap(w => w.contributionDays)
  .map(d => ({ date: d.date, count: d.contributionCount }));
if (days.length < 365) throw new Error('Incomplete contribution calendar');

// GitHub can assign activity to different dates for visitors and signed-in viewers.
// Prefer a complete, validated signed-out graph. Never send a token to the website.
try {
  const graph = await fetch('https://github.com/users/' + encodeURIComponent(username) + '/contributions', {
    headers: {'Accept-Language':'en-US'}, signal:AbortSignal.timeout(12000)
  });
  if (!graph.ok) throw new Error('status ' + graph.status);
  const visible = publicDays(await graph.text());
  if (visible.at(-1).date !== days.at(-1).date) throw new Error('calendar dates differ');
  days = visible;
  console.log('Verified the visitor calendar.');
} catch (error) {
  console.warn('Using the GraphQL calendar instead of the visitor calendar:', error.message);
}

const languages = {};
let after = null, repos = 0, stars = 0;
do {
  const { repositories } = await request(`query PublicRepos($login: String!, $after: String) {
    user(login: $login) {
      repositories(first: 50, after: $after, ownerAffiliations: [OWNER], privacy: PUBLIC) {
        pageInfo { endCursor hasNextPage }
        nodes {
          name isFork stargazerCount
          languages(first: 100, orderBy: {field: SIZE, direction: DESC}) {
            totalSize edges {size node {name}}
          }
        }
      }
    }
  }`, { login: username, after });
  for (const repo of repositories.nodes) {
    repos++;
    if (repo.isFork) continue;
    stars += repo.stargazerCount;
    if (repo.name.toLowerCase() === username.toLowerCase()) continue;
    let bytes = 0;
    for (const { size, node } of repo.languages.edges) {
      languages[node.name] = (languages[node.name] ?? 0) + size;
      bytes += size;
    }
    const remainder = repo.languages.totalSize - bytes;
    if (remainder > 0) languages.Other = (languages.Other ?? 0) + remainder;
  }
  after = repositories.pageInfo.hasNextPage ? repositories.pageInfo.endCursor : null;
} while (after);

const snapshot = {
  username, days, languages, stars, repos, followers: summary.followers.totalCount,
  commits: activity.totalCommitContributions, prs: activity.totalPullRequestContributions,
  issues: activity.totalIssueContributions
};
const folder = new URL('data/', import.meta.url);
await mkdir(folder, { recursive: true });
await writeFile(new URL('github.json', folder), JSON.stringify(snapshot, null, 2) + '\n');
console.log(`Read ${days.length} calendar days and ${repos} public repositories for ${username}.`);

const username = "priyanshusingh-codes";
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is required");

const headers = {
  Accept: "application/vnd.github+json",
  Authorization: `Bearer ${token}`,
  "X-GitHub-Api-Version": "2022-11-28",
};

async function github(path) {
  const response = await fetch(`https://api.github.com${path}`, { headers });
  if (!response.ok) throw new Error(`GitHub API ${response.status} for ${path}`);
  return response.json();
}

const [profile, repos] = await Promise.all([
  github(`/users/${username}`),
  github(`/users/${username}/repos?per_page=100&type=owner`),
]);

const languageTotals = new Map();
for (const repo of repos) {
  if (repo.fork || !repo.languages_url) continue;
  const languages = await github(new URL(repo.languages_url).pathname.replace("/repos", "/repos"));
  for (const [name, bytes] of Object.entries(languages)) {
    languageTotals.set(name, (languageTotals.get(name) ?? 0) + bytes);
  }
}

const topLanguages = [...languageTotals.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5);
const totalBytes = topLanguages.reduce((sum, [, bytes]) => sum + bytes, 0) || 1;
const colors = {
  JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5",
  C: "#555555", "C++": "#f34b7d", HTML: "#e34c26", CSS: "#663399",
  Java: "#b07219", Go: "#00ADD8", Rust: "#dea584", Shell: "#89e051",
  Jupyter: "#DA5B0B", "Jupyter Notebook": "#DA5B0B", Vue: "#41b883",
  PHP: "#4F5D95", Ruby: "#701516", Kotlin: "#A97BFF",
};
const esc = (value) => String(value).replace(/[&<>"]/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;",
}[char]));
const stat = (x, label, value) => `
  <g transform="translate(${x} 22)">
    <rect width="210" height="82" rx="12" fill="#161b22" stroke="#30363d"/>
    <text x="18" y="31" fill="#8b949e" font-family="Arial,sans-serif" font-size="14">${label}</text>
    <text x="18" y="64" fill="#f0f6fc" font-family="Arial,sans-serif" font-size="26" font-weight="700">${value}</text>
  </g>`;

let x = 0;
const bars = topLanguages.map(([name, bytes]) => {
  const width = (bytes / totalBytes) * 680;
  const rect = `<rect x="${x.toFixed(1)}" y="0" width="${Math.max(1, width).toFixed(1)}" height="10" fill="${colors[name] ?? "#8b949e"}"/>`;
  x += width;
  return rect;
}).join("");
const labels = topLanguages.map(([name, bytes], index) => {
  const col = index % 3;
  const row = Math.floor(index / 3);
  const lx = 18 + col * 225;
  const ly = 174 + row * 25;
  const percent = Math.round((bytes / totalBytes) * 100);
  return `<circle cx="${lx}" cy="${ly - 4}" r="5" fill="${colors[name] ?? "#8b949e"}"/>
    <text x="${lx + 13}" y="${ly}" fill="#c9d1d9" font-family="Arial,sans-serif" font-size="13">${esc(name)} · ${percent}%</text>`;
}).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="225" viewBox="0 0 720 225" role="img" aria-labelledby="title desc">
  <title id="title">GitHub at a glance for ${username}</title>
  <desc id="desc">${profile.public_repos} public repositories, ${repos.reduce((sum, r) => sum + r.stargazers_count, 0)} stars, and ${profile.followers} followers. Top languages by code size in non-fork repositories.</desc>
  <rect width="720" height="225" rx="16" fill="#0d1117"/>
  ${stat(18, "PUBLIC REPOSITORIES", profile.public_repos)}
  ${stat(255, "STARS", repos.reduce((sum, r) => sum + r.stargazers_count, 0))}
  ${stat(492, "FOLLOWERS", profile.followers)}
  <text x="18" y="137" fill="#f0f6fc" font-family="Arial,sans-serif" font-size="15" font-weight="600">Top languages</text>
  <clipPath id="bar"><rect x="18" y="146" width="684" height="10" rx="5"/></clipPath>
  <g transform="translate(18 146)" clip-path="url(#bar)">${bars}</g>
  ${labels}
</svg>
`;

await import("node:fs/promises").then(({ writeFile }) => writeFile("profile-stats.svg", svg));

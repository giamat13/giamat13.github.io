// Text for a project page when the repo has no description of its own. The worker renders it on the server,
// so search engines get real text: README summary, else the live site's own meta description.
// descriptions.json holds optional overrides for projects where neither says anything.
import { readmeInfo } from '../catalog.mjs';

export function cut(s, n) {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const head = t.slice(0, n - 1), space = head.lastIndexOf(' ');
  return `${head.slice(0, space > n / 2 ? space : head.length).replace(/[,.;:\s]+$/, '')}…`;
}

export function summarize(p, readme = '', manual = {}, siteDescription = '') {
  const repo = p.source.split('github.com/')[1];
  const about = readmeInfo(readme, repo).summary.replace(/\[\]\([^)]*\)/g, '').replace(/[ \t]+/g, ' ').trim();
  const short = p.description ? '' : cut(manual[p.name] || about || siteDescription, 300);
  return about || short ? { ...(short && { short }), ...(about && { about }) } : null;
}

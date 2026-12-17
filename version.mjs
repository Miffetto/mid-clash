import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

// Change this number to update the season on every page, including the print heading.
const season = 1;
const label = 'MIDBLITZ S' + season;
const asset = /(href|src)="([\w.-]+\.(?:css|js|svg))(?:\?v=[0-9a-f]+)?"/g;
function versionAsset(_, attr, name) {
  const data = readFileSync(name, 'utf8').replace(/\r\n/g, '\n');
  const id = createHash('sha256').update(data).digest('hex').slice(0, 12);
  return attr + '="' + name + '?v=' + id + '"';
}
for (const page of ['index.html', 'bracket.html', 'obs.html', 'terms.html', 'privacy.html']) {
  const html = readFileSync(page, 'utf8');
  const updated = html.replace(/\bMIDBLITZ S\d+\b/g, label).replace(asset, versionAsset);
  if (html !== updated) writeFileSync(page, updated);
}

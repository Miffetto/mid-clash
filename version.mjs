import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const updated = html.replace(/(href|src)="([\w.-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"/g,
  (_, attr, name) => {
    const data = readFileSync(name,'utf8').replace(/\r\n/g,'\n');
    const id = createHash('sha256').update(data).digest('hex').slice(0,12);
    return attr + '="' + name + '?v=' + id + '"';
  });
if (html !== updated) writeFileSync('index.html', updated);

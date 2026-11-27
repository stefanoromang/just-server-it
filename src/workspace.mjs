export const fileTypes = { all: 'All types', folders: 'Folders', documents: 'Documents', images: 'Images', code: 'Code & text', archives: 'Archives' };
export function fileType(file) {
  if (file.isDirectory) return 'folders';
  if (/\.(png|jpe?g|gif|webp|svg|heic|avif)$/i.test(file.name)) return 'images';
  if (/\.(zip|tar|gz|7z|rar|bz2)$/i.test(file.name)) return 'archives';
  if (/\.(pdf|docx?|xlsx?|pptx?|odt|ods)$/i.test(file.name)) return 'documents';
  if (/\.(txt|md|csv|json|log|xml|ya?ml|ini|conf|js|mjs|cjs|ts|tsx|jsx|css|html|sh|py|sql)$/i.test(file.name)) return 'code';
  return 'other';
}
export function matchesSearch(file, query) {
  return query.trim().split(/\s+/).every(token => {
    const text = token.toLowerCase();
    if (text.startsWith('ext:')) return file.name.toLowerCase().endsWith('.' + text.slice(4));
    const size = text.match(/^(min|max):(\d+(?:\.\d+)?)(kb|mb|gb|b)?$/);
    if (size) { const bytes = Number(size[2]) * ({ b: 1, kb: 1000, mb: 1e6, gb: 1e9 }[size[3] || 'b']); return !file.isDirectory && (size[1] === 'min' ? file.size >= bytes : file.size <= bytes); }
    if (text.startsWith('-') && text.length > 1) return !file.name.toLowerCase().includes(text.slice(1));
    return file.name.toLowerCase().includes(text);
  });
}
export function matchesGlob(name, pattern) {
  if (typeof pattern !== 'string' || pattern.length > 150) return false;
  name = name.toLowerCase(); pattern = pattern.toLowerCase();
  let input = 0, token = 0, star = -1, matched = 0;
  while (input < name.length) {
    if (pattern[token] === '?' || pattern[token] === name[input]) { input++; token++; }
    else if (pattern[token] === '*') { star = token++; matched = input; }
    else if (star >= 0) { token = star + 1; input = ++matched; }
    else return false;
  }
  while (pattern[token] === '*') token++;
  return token === pattern.length;
}
export function filterFiles(files, { query = '', type = 'all', hidden = false, key = 'name', direction = 1 } = {}) {
  return files.filter(file => (hidden || !file.name.startsWith('.')) && matchesSearch(file, query) && (type === 'all' || fileType(file) === type)).sort((a, b) => {
    const folders = Number(b.isDirectory) - Number(a.isDirectory);
    const value = key === 'size' ? a.size - b.size : key === 'modified' ? (Date.parse(a.modified) || 0) - (Date.parse(b.modified) || 0) : a.name.localeCompare(b.name, undefined, { numeric: true });
    return folders || direction * value || a.name.localeCompare(b.name);
  });
}
export function selectionSummary(files, selected) {
  const entries = files.filter(file => selected.has(file.name));
  return { count: entries.length, folders: entries.filter(file => file.isDirectory).length, bytes: entries.reduce((sum, file) => sum + (!file.isDirectory && file.size > 0 ? file.size : 0), 0) };
}
export function isDifferent(file, others) {
  const other = others.find(item => item.name === file.name);
  return !other || other.isDirectory !== file.isDirectory || (!file.isDirectory && other.size !== file.size);
}
export function estimateTime(job) {
  if (job.state !== 'running' || !(job.speed > 0) || !(job.total > job.bytes)) return '';
  const seconds = Math.ceil((job.total - job.bytes) / job.speed);
  return seconds < 60 ? `${seconds}s remaining` : seconds < 3600 ? `${Math.ceil(seconds / 60)}m remaining` : `${Math.ceil(seconds / 3600)}h remaining`;
}
export function readPins(json) {
  try { const value = JSON.parse(json); return Array.isArray(value) ? value.filter(id => typeof id === 'string' && id.length <= 100).slice(0, 100) : []; } catch { return []; }
}
export function visit(history, target) {
  if (history.entries[history.index] === target) return history;
  const entries = [...history.entries.slice(0, history.index + 1), target].slice(-50);
  return { entries, index: entries.length - 1 };
}
export function readBookmarks(json) {
  try {
    const items = JSON.parse(json);
    if (!Array.isArray(items)) return [];
    return items.filter(item => item && typeof item.id === 'string' && item.id.length <= 100 && typeof item.name === 'string' && item.name.trim() && item.name.length <= 80 && ['local', 'remote'].includes(item.side) && typeof item.path === 'string' && item.path.length <= 4096 && !/[\0\r\n]/.test(item.path) && (item.side === 'local' || typeof item.accountId === 'string')).slice(0, 100);
  } catch { return []; }
}
export function transferReview(files, destination) {
  const names = new Set(destination.map(file => file.name.toLowerCase()));
  return files.map(file => ({ ...file, conflict: names.has(file.name.toLowerCase()), unsupported: file.isSymlink === true }));
}

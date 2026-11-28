import { createIcons, ArrowLeftRight, Terminal, Server, Globe, Box, Triangle, Boxes, Cloud, Archive, Layers, Network, Folder, LayoutPanelLeft, ArrowDownUp, Plus, Ellipsis, ShieldCheck, Settings2, CircleHelp, ChevronRight, LockKeyhole, Moon, Sun, PanelsTopLeft, Search, Columns2, LayoutGrid, List, RefreshCw, ArrowRight, ArrowLeft, MousePointer2, ArrowUp, ArrowDown, Laptop, FolderOpen, FolderPlus, ArrowDownToLine, Download, CloudUpload, Image, FileArchive, FileText, Figma, FileCode2, File, HardDrive, SearchX, CircleAlert, CircleCheck, X, Plug, ExternalLink, Fingerprint, Check, Trash2, RotateCcw, ListX, Pause, Play } from 'lucide';
import { demoApi } from './demo.js';
import './style.css';
import './service.css';
import './aurora.css';
import logoUrl from '../assets/brand/logo.png';
import { fileTypes, fileType, filterFiles, selectionSummary, visit, readBookmarks, transferReview, matchesGlob, isDifferent, estimateTime, readPins } from './workspace.mjs';

const demo = !window.serverIt;
const icons = { ArrowLeftRight, Terminal, Server, Globe, Box, Triangle, Boxes, Cloud, Archive, Layers, Network, Folder, LayoutPanelLeft, ArrowDownUp, Plus, Ellipsis, ShieldCheck, Settings2, CircleHelp, ChevronRight, LockKeyhole, Moon, Sun, PanelsTopLeft, Search, Columns2, LayoutGrid, List, RefreshCw, ArrowRight, ArrowLeft, MousePointer2, ArrowUp, ArrowDown, Laptop, FolderOpen, FolderPlus, ArrowDownToLine, Download, CloudUpload, Image, FileArchive, FileText, Figma, FileCode2, File, HardDrive, SearchX, CircleAlert, CircleCheck, X, Plug, ExternalLink, Fingerprint, Check, Trash2, RotateCcw, ListX, Pause, Play };
const api = window.serverIt || demoApi;
const colorThemes = { aurora: 'Aurora', forest: 'Forest', ocean: 'Ocean', violet: 'Violet', amber: 'Amber', graphite: 'Graphite' };
const state = { providers: [], accounts: [], account: null, home: '', platform: 'darwin', engine: null, secureStorage: false, vaultError: null, localPath: '', remotePath: '', files: { local: [], remote: [] }, selected: { local: new Set(), remote: new Set() }, loading: { local: false, remote: false }, errors: { local: '', remote: '' }, generations: { local: 0, remote: 0 }, transfers: { jobs: [], paused: false }, query: '', showHidden: localStorage.getItem('jsi-hidden') === 'true', theme: localStorage.getItem('jsi-theme') || 'light', compare: false, view: 'list', activePane: 'local', dialog: null, provider: 'sftp', token: '', hostScan: null, busy: false, transferTab: 'all', mounts: [], sidebar: 'files', drag: null, toast: null, version: '0.2.0' };
const $ = selector => document.querySelector(selector);
Object.assign(state, { fileType: 'all', sorts: { local: { key: 'name', direction: 1 }, remote: { key: 'name', direction: 1 } }, history: { local: { entries: [], index: -1 }, remote: { entries: [''], index: 0 } }, bookmarks: readBookmarks(localStorage.getItem('jss-bookmarks')), connectionDrafts: {}, providerQuery: '' });
state.theme = state.theme === 'dark' ? 'dark' : 'light';
state.colorTheme = Object.hasOwn(colorThemes, localStorage.getItem('jsi-color-theme')) ? localStorage.getItem('jsi-color-theme') : 'aurora';
Object.assign(state, { pins: readPins(localStorage.getItem('jss-pins')), connectionQuery: '', bookmarkQuery: '', transferQuery: '', searchScope: 'both', differences: false, density: localStorage.getItem('jss-density') === 'compact' ? 'compact' : 'comfortable', largeText: localStorage.getItem('jss-large-text') === 'true', previewWrap: true, previewLines: false, connectionHealth: {}, quickPlaces: [], paletteQuery: '' });
state.listedLocations = { local: null, remote: null };
state.version = '0.3.2';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const icon = (name, size = 18, cls = '') => `<i data-lucide="${name}" width="${size}" height="${size}" class="${cls}" aria-hidden="true"></i>`;
const button = (action, label, glyph, cls = '', attrs = '') => `<button type="button" data-action="${action}" class="${cls}" ${attrs}>${glyph ? icon(glyph) : ''}<span>${label}</span></button>`;
const iconButton = (action, label, glyph, attrs = '') => `<button type="button" data-action="${action}" class="icon-button" aria-label="${label}" title="${label}" ${attrs}>${icon(glyph)}</button>`;
const providerFor = id => state.providers.find(p => p.id === id) || { name: id, icon: 'cloud', color: 'green' };
const serviceIcon = (id, cls = '') => { const provider = providerFor(id); return `<span class="service-icon ${provider.color} ${cls}">${icon(provider.icon, 20)}</span>`; };
const bytes = value => { if (!value) return '0 B'; const index = Math.min(4, Math.floor(Math.log(value) / Math.log(1000))); return `${(value / 1000 ** index).toFixed(index ? 1 : 0)} ${['B', 'KB', 'MB', 'GB', 'TB'][index]}`; };
const date = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
function fileIcon(file) { if (file.isDirectory) return ['folder', 'folder-color']; if (/\.(png|jpe?g|gif|webp|svg|heic)$/i.test(file.name)) return ['image', 'purple']; if (/\.(zip|tar|gz|7z)$/i.test(file.name)) return ['file-archive', 'amber']; if (/\.pdf$/i.test(file.name)) return ['file-text', 'red']; if (/\.(fig|sketch|psd)$/i.test(file.name)) return ['figma', 'purple']; if (/\.(md|txt|json|js|html|css)$/i.test(file.name)) return ['file-code-2', 'blue']; return ['file', 'blue']; }
const location = side => side === 'local' ? { side, path: state.localPath } : { side, path: state.remotePath, accountId: state.account?.id };
const join = (side, base, name) => side === 'local' && state.platform === 'win32' ? `${base.replace(/[\\/]$/, '')}\\${name}` : `${base.replace(/\/$/, '')}/${name}`.replace(/^\//, side === 'remote' ? '' : '/');
function parent(side) { const current = side === 'local' ? state.localPath : state.remotePath; if (side === 'local' && state.platform === 'win32') return current.replace(/[\\/][^\\/]+[\\/]?$/, '') || current; return current.split('/').slice(0, -1).join('/') || (side === 'local' ? '/' : ''); }
async function call(method, payload) { const result = await api.invoke(method, payload); if (!result.ok) throw new Error(result.error); return result.data; }
function toast(message, error = false) { state.toast = { message, error }; renderToast(); clearTimeout(toast.timer); toast.timer = setTimeout(() => { state.toast = null; renderToast(); }, error ? 12000 : 6000); }
function renderToast() { const old = $('#toast'); old?.remove(); if (state.toast) { document.body.insertAdjacentHTML('beforeend', `<div id="toast" role="${state.toast.error ? 'alert' : 'status'}" class="toast ${state.toast.error ? 'error' : ''}">${icon(state.toast.error ? 'circle-alert' : 'circle-check', 20)}<span>${escape(state.toast.message)}</span>${iconButton('dismiss-toast', 'Dismiss notification', 'x')}</div>`); decorate(); } }
function decorate() { createIcons({ icons }); }
function applyAppearance() {
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.dataset.color = state.colorTheme;
  document.documentElement.dataset.density = state.density;
  document.documentElement.dataset.largeText = String(state.largeText);
  const toggle = $('[data-action="theme"]');
  if (toggle) {
    const label = `Switch to ${state.theme === 'light' ? 'dark' : 'light'} mode`;
    toggle.setAttribute('aria-label', label); toggle.title = label;
    toggle.innerHTML = icon(state.theme === 'light' ? 'moon' : 'sun'); decorate();
  }
}
function render() {
  applyAppearance();
  $('#app').innerHTML = `<aside class="sidebar">
    <a class="brand" href="#" data-action="workspace" aria-label="JUST SERVER SERVICE workspace"><span class="brand-mark">${icon('server', 23)}</span><span>JUST SERVER<small>SERVICE</small></span></a>
    <div class="workspace-label">YOUR WORKSPACE</div>
    <nav aria-label="Main navigation">${button('workspace', 'All files', 'layout-panel-left', `nav-item ${state.sidebar === 'files' ? 'active' : ''}`)}${button('activity', 'Transfers', 'arrow-down-up', `nav-item ${state.sidebar === 'transfers' ? 'active' : ''}`)}<div class="nav-divider"></div><div class="section-label"><span>CONNECTIONS</span>${iconButton('new-connection', 'Add connection', 'plus')}</div>
    <div id="connections">${state.accounts.length ? state.accounts.map(a => `<div class="connection-row ${state.account?.id === a.id ? 'selected' : ''}"><button type="button" class="connection" data-action="connect" data-id="${a.id}" title="${escape(a.host || a.protocol)}">${serviceIcon(a.provider)}<span>${escape(a.name)}<small>${escape(a.protocol)}</small></span>${state.account?.id === a.id ? '<span class="online-dot" aria-label="Connected"></span>' : ''}</button>${iconButton('account-options', `Manage ${escape(a.name)}`, 'ellipsis', `data-id="${a.id}"`)}</div>`).join('') : '<p class="sidebar-empty">Your saved connections<br>will feel at home here.</p>'}</div>
    ${button('new-connection', 'Add connection', 'plus', 'add-connection')}${button('import-profile', 'Import a profile', 'arrow-down-to-line', 'add-connection import-profile')}
    </nav>
    <div class="sidebar-bottom"><div class="privacy-note">${icon('shield-check', 18)}<span>Your files stay yours.<small>No account. No middleman.</small></span></div>${button('settings', 'Preferences', 'settings-2', 'nav-item', 'aria-label="Preferences" title="Preferences"')}${button('help', 'Help & shortcuts', 'circle-help', 'nav-item')}<div class="creator"><span class="avatar">SG</span><span>Made by<small>Stefano Roman Guness</small></span></div></div>
  </aside>
  <main class="main" id="workspace" tabindex="-1">
    <header class="topbar"><div class="breadcrumb">Workspace ${icon('chevron-right', 14)} <span>${state.sidebar === 'transfers' ? 'Transfers' : 'All files'}</span></div><div class="topbar-right">${demo ? '<span class="preview-badge">Interactive preview · sample files</span>' : `<span class="private-badge">${icon('lock-keyhole', 13)} Local & private</span>`}${iconButton('theme', `Switch to ${state.theme === 'light' ? 'dark' : 'light'} mode`, state.theme === 'light' ? 'moon' : 'sun')}</div></header>
    <div class="workspace-main"><section class="workspace-heading"><div><div class="eyebrow">JUST SERVER SERVICE</div><h1>Your storage. <span>Connected.</span></h1><p>Browse servers and clouds. Transfer files directly. Keep control.</p></div>${button('new-connection', 'New connection', 'plus', 'primary')}</section>
    ${!state.engine && !demo ? '<div class="banner warning" role="alert">Transfer engine not found. Run <code>npm run setup:engine</code> in the project folder, then reopen the app.</div>' : ''}${state.vaultError ? `<div class="banner warning" role="alert">${escape(state.vaultError)} Your saved vault has not been changed.</div>` : ''}
    <section class="workspace-tools" aria-label="File tools"><div class="workspace-title">${icon('panels-top-left', 17)}<strong>File workspace</strong><span class="pill">${state.account ? 'Connected' : 'Ready to connect'}</span></div><div class="tools-right"><label class="search">${icon('search', 16)}<input id="search" type="search" placeholder="Find a file…" aria-label="Filter files in both panes" value="${escape(state.query)}"><kbd>⌘ F</kbd></label>${iconButton('compare', state.compare ? 'Stop comparing folders' : 'Compare folders by name and size', 'columns-2', `aria-pressed="${state.compare}" ${!state.account ? 'disabled' : ''}`)}${iconButton('toggle-view', 'Toggle grid view', state.view === 'list' ? 'layout-grid' : 'list', `aria-pressed="${state.view === 'grid'}"`)}${iconButton('refresh', 'Refresh both panes', 'refresh-cw')}</div></section>
    <section class="file-workspace" aria-label="Two-pane file browser">${renderPane('remote')}<div class="transfer-bridge"><span></span>${iconButton('download', 'Download selected remote files', 'arrow-right', !state.account || !state.selected.remote.size ? 'disabled' : '')}${iconButton('upload', 'Upload selected local files', 'arrow-left', !state.account || !state.selected.local.size ? 'disabled' : '')}<span></span></div>${renderPane('local')}</section>
    <div class="workspace-hint"><span>${icon('mouse-pointer-2', 14)} Drag files between panes, or select files and use the arrows.</span><span>${icon('shield-check', 14)} Originals stay safe. Transfers copy, never move.</span></div>
    <section id="transfer-panel" class="transfer-panel">${renderTransfers()}</section>
    <footer class="footer"><span><span class="status-dot"></span>${demo ? 'Browser preview · no server connection' : state.engine ? 'Transfer engine ready' : 'Engine setup required'}</span><span>${state.accounts.length} connection${state.accounts.length !== 1 ? 's' : ''}<span class="footer-separator">·</span>JUST SERVER SERVICE <span class="version">v${escape(state.version)}</span></span></footer>
    </div>
  </main><div id="modal-root"></div>`;
  decorate();
  enhanceWorkspace();
  if (state.dialog) renderDialog();
}
function visibleFiles(side) {
  const files = filterFiles(state.files[side], { query: state.searchScope === 'both' || state.searchScope === side ? state.query : '', type: state.fileType, hidden: state.showHidden, ...state.sorts[side] });
  return state.differences && state.account ? files.filter(file => isDifferent(file, state.files[side === 'local' ? 'remote' : 'local'])) : files;
}
function renderPane(side) {
  const remote = side === 'remote', account = state.account;
  const files = visibleFiles(side), current = remote ? state.remotePath : state.localPath;
  const title = remote ? account?.name || 'Your remote storage' : 'This computer';
  const subtitle = remote ? account ? `${account.protocol}${account.username ? ` · ${account.username}` : ''}${account.host ? `@${account.host.replace(/^https?:\/\//, '').replace(/\/$/, '')}` : ''}` : 'A world of storage, one connection away' : `${state.platform === 'darwin' ? 'Mac' : state.platform === 'win32' ? 'Windows' : 'Linux'} · Local files`;
  const selected = state.selected[side];
  return `<article class="file-pane ${state.view === 'grid' ? 'grid-view' : ''}" data-pane="${side}" aria-label="${remote ? 'Remote storage' : 'Local files'}"><div class="pane-heading"><div class="pane-title-icon ${remote ? 'remote-icon' : ''}">${icon(remote ? account ? providerFor(account.provider).icon : 'cloud' : 'laptop', 21)}</div><div class="pane-title"><h2>${escape(title)}</h2><p title="${escape(subtitle)}">${escape(subtitle)}</p></div>${remote ? `<span class="connection-status">${account ? '<span class="online-dot"></span>Connected' : 'Not connected'}</span>` : iconButton('choose-folder', 'Choose local folder', 'folder-open')}</div>
    <div class="pathbar">${iconButton(`up-${side}`, `Go up in ${side} pane`, 'arrow-up', remote && (!account || !current) ? 'disabled' : '')}<button type="button" class="path" data-action="path-${side}" title="${escape(current || '/')}" ${remote && !account ? 'disabled' : ''}>${icon('folder', 14)}<span>${escape(remote ? account ? [account.root, current].filter(Boolean).join(' / ') || '/' : 'Not connected' : current === state.home ? 'Home' : current.replace(state.home, '~'))}</span></button>${iconButton(`mkdir-${side}`, `New folder in ${side} pane`, 'folder-plus', remote && !account ? 'disabled' : '')}${iconButton(`refresh-${side}`, `Refresh ${side} pane`, 'refresh-cw', remote && !account ? 'disabled' : '')}</div>
    ${remote && !account ? renderWelcome() : `<div class="file-table ${state.loading[side] ? 'loading' : ''}" data-drop="${side}" aria-busy="${state.loading[side]}"><div class="table-head"><label class="select-all"><input type="checkbox" data-select-all="${side}" aria-label="Select all ${side} files" ${files.length && files.every(f => selected.has(f.name)) ? 'checked' : ''}></label><button type="button" data-action="sort-name">Name ${icon('arrow-down', 12)}</button><button type="button" data-action="sort-size">Size</button><button type="button" data-action="sort-modified">Modified</button></div><div class="file-list" tabindex="0" aria-label="${side} file list">${state.errors[side] ? `<div class="pane-empty error-state">${icon('circle-alert', 30)}<strong>We couldn’t open this folder</strong><p>${escape(state.errors[side])}</p>${button(`refresh-${side}`, 'Try again', 'refresh-cw', 'secondary')}</div>` : state.loading[side] && !files.length ? '<div class="pane-empty"><span class="spinner"></span><p>Opening your files…</p></div>' : files.length ? files.map(file => {
      const [glyph, color] = fileIcon(file);
      const other = state.files[remote ? 'local' : 'remote'].find(f => f.name === file.name);
      const comparison = !other ? 'Only here' : other.isDirectory !== file.isDirectory ? 'Type conflict' : file.isDirectory ? '' : other.size !== file.size ? 'Different size' : 'Same size';
      return `<div class="file-row ${selected.has(file.name) ? 'selected' : ''}" data-file="${escape(file.name)}" data-side="${side}" draggable="${!file.isSymlink}" tabindex="0" aria-label="${escape(file.name)}${file.isDirectory ? ', folder' : `, ${bytes(file.size)}`}"><label class="row-select"><input type="checkbox" data-select="${side}" data-name="${escape(file.name)}" aria-label="Select ${escape(file.name)}" ${selected.has(file.name) ? 'checked' : ''}></label><button type="button" class="file-name" data-action="open-file" data-name="${escape(file.name)}" data-side="${side}" title="${file.isDirectory ? 'Open folder' : 'View file details'}"><span class="file-glyph ${color}">${icon(glyph, 20)}</span><span>${escape(file.name)}${file.isSymlink ? '<small>Symbolic link</small>' : ''}</span>${state.compare && comparison ? `<em class="comparison ${comparison === 'Only here' ? 'unique' : ''}">${comparison}</em>` : ''}</button><span class="file-size">${file.isDirectory ? '—' : bytes(file.size)}</span><span class="file-date">${date(file.modified)}</span>${iconButton('file-options', `Actions for ${escape(file.name)}`, 'ellipsis', `data-side="${side}" data-name="${escape(file.name)}"`)}</div>`;
    }).join('') : `<div class="pane-empty">${icon(state.query ? 'search-x' : 'folder-open', 32)}<strong>${state.query ? 'No matching files' : 'A little room for something new'}</strong><p>${state.query ? 'Try another name or clear the search.' : 'Drop files here to start a transfer.'}</p></div>`}</div><div class="drop-overlay">${icon(remote ? 'cloud-upload' : 'download', 40)}<strong>${remote ? 'Drop to upload' : 'Drop to download'}</strong><span>Copied safely. Originals stay where they are.</span></div></div>`}
    <div class="pane-footer"><span>${remote && !account ? '14 ways to connect' : `${files.length} item${files.length !== 1 ? 's' : ''}${selected.size ? ` · ${selected.size} selected` : ''}`}</span>${remote && account ? button('mount', state.mounts.includes(account.id) ? 'Unmount drive' : 'Mount as drive', 'hard-drive', 'text-button') : `<span>${remote ? 'Bring your own storage' : 'On your device'}</span>`}</div>
  </article>`;
}
function renderWelcome() {
  return `<div class="welcome"><span class="welcome-art">${icon('cloud', 45)}<span>${icon('plus', 16)}</span></span><h3>Connect your storage.</h3><p>Choose a server, cloud service, or local folder.<br>Browse and transfer without a relay.</p><div class="provider-minis">${['sftp', 's3', 'drive', 'dropbox'].map(id => `<button type="button" data-action="new-provider" data-id="${id}" aria-label="Connect ${providerFor(id).name}" title="${providerFor(id).name}">${serviceIcon(id)}</button>`).join('')}<span>+10</span></div>${button('new-connection', 'Connect your storage', 'plus', 'primary')}<small>${icon('lock-keyhole', 12)} Credentials stay on this computer</small></div>`;
}
function enhancePane(side) {
  const pane = $(`[data-pane="${side}"]`); if (!pane) return;
  const history = state.history[side], unavailable = side === 'remote' && !state.account;
  pane.querySelector('.pathbar').insertAdjacentHTML('beforebegin', `<div class="pane-navigation">${iconButton(`back-${side}`, `Back in ${side} pane`, 'arrow-left', history.index <= 0 || unavailable ? 'disabled' : '')}${iconButton(`forward-${side}`, `Forward in ${side} pane`, 'arrow-right', history.index >= history.entries.length - 1 || unavailable ? 'disabled' : '')}<span>${side === 'remote' ? 'REMOTE STORAGE' : 'LOCAL FILES'}</span>${iconButton(`bookmark-${side}`, `Bookmark ${side} folder`, 'folder-plus', unavailable ? 'disabled' : '')}</div>`);
  const selected = selectionSummary(state.files[side], state.selected[side]);
  if (!unavailable) {
    pane.querySelector('.pathbar').insertAdjacentHTML('afterend', `<div class="selection-tools"><span>${selected.count ? `${selected.count} selected · ${bytes(selected.bytes)}${selected.folders ? ' + folder contents' : ''}` : `${visibleFiles(side).length} of ${state.files[side].length} items`}</span><div>${button(`pattern-${side}`, 'Select pattern', 'search', 'text-button')}${button(`invert-${side}`, 'Invert selection', 'check', 'text-button')}${button(`clear-selection-${side}`, 'Clear', 'x', 'text-button', selected.count ? '' : 'disabled')}</div></div>`);
    pane.querySelector('.pane-navigation').insertAdjacentHTML('beforeend', iconButton(`copy-path-${side}`, `Copy ${side} location`, 'file-text'));
    if (side === 'local' && state.quickPlaces.length) pane.querySelector('.pathbar').insertAdjacentHTML('beforebegin', `<div class="quick-places" aria-label="Local quick places">${state.quickPlaces.map((place, index) => button('quick-place', escape(place.name), null, 'text-button', `data-index="${index}"`)).join('')}</div>`);
    pane.querySelectorAll('.table-head [data-action^="sort-"]').forEach(control => {
      const key = control.dataset.action.slice(5), active = state.sorts[side].key === key;
      control.dataset.side = side;
      control.setAttribute('aria-label', `Sort ${side} by ${key}${active ? state.sorts[side].direction === 1 ? ', ascending' : ', descending' : ''}`);
      control.innerHTML = `${key === 'name' ? 'Name' : key === 'size' ? 'Size' : 'Modified'}${active ? icon(state.sorts[side].direction === 1 ? 'arrow-up' : 'arrow-down', 12) : ''}`;
    });
  }
  const mount = pane.querySelector('[data-action="mount"]');
  if (mount && state.account.provider === 'local') mount.remove();
  else if (mount && !state.mounts.includes(state.account.id)) mount.innerHTML = `${icon('hard-drive', 14)}<span>Mount drive · experimental</span>`;
  if (side === 'remote' && state.errors.remote) { const status = pane.querySelector('.connection-status'); if (status) { status.textContent = 'Needs attention'; status.classList.add('failure-count'); } const pill = $('.workspace-title .pill'); if (pill) pill.textContent = 'Check connection'; }
  const download = $('[data-action="download"]'), upload = $('[data-action="upload"]');
  for (const [control, label] of [[download, 'Download'], [upload, 'Upload']]) if (control && !control.querySelector('span')) control.insertAdjacentHTML('beforeend', `<span>${label}</span>`);
}
function connectionCards() {
  const accounts = state.accounts.filter(account => `${account.name} ${account.protocol}`.toLowerCase().includes(state.connectionQuery.toLowerCase())).sort((a, b) => Number(state.pins.includes(b.id)) - Number(state.pins.includes(a.id)) || a.name.localeCompare(b.name));
  return `<div class="section-intro"><h2>Saved connections</h2><p>A little server room. A lot less cable spaghetti.</p><label class="section-search">Find a connection<input id="connection-search" type="search" value="${escape(state.connectionQuery)}" placeholder="Search names or services…"></label></div><div class="connection-cards">${accounts.map(account => `<article class="connection-card">${serviceIcon(account.provider)}<div><h3>${escape(account.name)}</h3><p>${escape(account.protocol)}</p><small>${account.remembered ? 'Saved with OS encryption' : 'Session only'}${state.account?.id === account.id ? ' · Active' : ''}</small><p class="health-result">${escape(state.connectionHealth[account.id] || 'Not checked this session')}</p></div><div class="card-actions">${button('connect', 'Browse files', 'folder-open', 'primary', `data-id="${escape(account.id)}"`)}${button('test-connection', 'Test access', 'shield-check', 'secondary', `data-id="${escape(account.id)}"`)}${button('pin-connection', state.pins.includes(account.id) ? 'Unpin' : 'Pin', 'check', 'text-button', `data-id="${escape(account.id)}" aria-pressed="${state.pins.includes(account.id)}"`)}${button('account-options', 'Manage', 'settings-2', 'secondary', `data-id="${escape(account.id)}"`)}</div></article>`).join('') || `<div class="section-empty">${icon('plug', 34)}<h3>${state.accounts.length ? 'No matching connections' : 'No connections yet'}</h3><p>Add a server, a cloud account, or a local test folder.</p>${button('new-connection', 'Add a connection', 'plus', 'primary')}</div>`}</div><div class="section-note">${icon('shield-check')}<p>Credentials stay in the encrypted vault. Pinning and renaming never change your remote files.</p></div>`;
}
function bookmarkCards() {
  return `<div class="section-intro"><h2>Saved folders</h2><p>Your favorite folders, minus the breadcrumb expedition.</p><label class="section-search">Find a bookmark<input id="bookmark-search" type="search" value="${escape(state.bookmarkQuery)}" placeholder="Search labels or paths…"></label></div><div class="bookmark-cards">${state.bookmarks.filter(mark => `${mark.name} ${mark.path}`.toLowerCase().includes(state.bookmarkQuery.toLowerCase())).map(mark => `<article class="bookmark-card">${icon(mark.side === 'local' ? 'laptop' : 'cloud', 24)}<div><h3>${escape(mark.name)}</h3><p>${escape(mark.path || '/')}</p><small>${mark.side === 'local' ? 'This computer' : escape(state.accounts.find(a => a.id === mark.accountId)?.name || 'Connection unavailable')}</small></div><div class="card-actions">${button('open-bookmark', 'Open folder', 'folder-open', 'secondary', `data-id="${escape(mark.id)}"`)}${button('rename-bookmark', 'Rename', null, 'text-button', `data-id="${escape(mark.id)}"`)}${iconButton('remove-bookmark', `Remove bookmark ${escape(mark.name)}`, 'x', `data-id="${escape(mark.id)}"`)}</div></article>`).join('') || '<div class="section-empty"><h3>No bookmarks to show</h3><p>Save a folder from Files, or try a different search.</p></div>'}</div>`;
}
function storyContent() {
  return `<section class="creator-story"><div class="story-heading"><img src="${logoUrl}" alt="Just Server It server and cloud logo"><div><div class="eyebrow">MORE FOCUS. CLEARER ACTION. YOUR DIRECTION.</div><h2>Built to help you move forward.</h2><p>A vision for simpler file management, in three steps.</p></div></div><div class="story-steps"><article><span>01 / RECLAIM YOUR FOCUS</span><h3>Make room for what matters.</h3><p>Your best work starts with clarity. Just Server It was built around a simple idea: managing files across servers, clouds, and your computer should support your momentum, not interrupt it. Bring both sides into one workspace and give your next idea more of your attention.</p></article><article><span>02 / MOVE WITH CONFIDENCE</span><h3>Turn complexity into a clear next step.</h3><p>Progress is easier when you can see the way forward. Browse side by side, choose your direction, and review each transfer before you copy. The goal is not to hide the details that matter. It is to make them understandable, so you can act with purpose.</p></article><article><span>03 / BUILD ON YOUR TERMS</span><h3>Keep control. Create what comes next.</h3><p>Modern tools should work around your choices. Connect the storage you use, keep saved credentials protected on your computer, and shape a workspace that fits the way you work. That is the purpose behind Stefano's vision for Just Server It: less friction between your ideas and your next step.</p></article></div><div class="story-start"><h3>Your next project deserves a clearer starting point.</h3><p>Connect your own storage. Explore your files. Take the next step with Just Server It.</p>${button('new-connection', 'Connect your storage', 'plus', 'primary')}</div><footer>Created by <strong>Stefano Roman Gunness</strong> · Designed for people who turn ideas into real work.</footer></section>`;
}
function enhanceWorkspace() {
  const nav = $('nav[aria-label="Main navigation"]'), views = { files: 'Files', connections: 'Connections', bookmarks: 'Bookmarks', transfers: 'Transfers', story: 'Why we built it' };
  $('.brand-mark').innerHTML = `<img src="${logoUrl}" alt="">`;
  $('.brand>span:last-child').innerHTML = 'Just Server It<small>YOUR STORAGE, IN ORBIT.</small>';
  $('.creator small').textContent = 'Stefano Roman Gunness';
  $('.topbar-right').insertAdjacentHTML('afterbegin', button('command-palette', 'Quick actions', 'search', 'quick-action-button', 'aria-keyshortcuts="Meta+K Control+K"'));
  nav.querySelector('[data-action="workspace"] span').textContent = 'Files';
  nav.querySelector('[data-action="activity"]').insertAdjacentHTML('beforebegin', `${button('connections-view', 'Connections', 'plug', `nav-item ${state.sidebar === 'connections' ? 'active' : ''}`)}${button('bookmarks-view', 'Bookmarks', 'folder', `nav-item ${state.sidebar === 'bookmarks' ? 'active' : ''}`)}`);
  nav.querySelector('[data-action="activity"]').insertAdjacentHTML('afterend', button('story-view', 'Why we built it', 'circle-help', `nav-item ${state.sidebar === 'story' ? 'active' : ''}`));
  const rows = [...$('#connections').children]; rows.sort((a, b) => Number(state.pins.includes(b.querySelector('[data-id]')?.dataset.id)) - Number(state.pins.includes(a.querySelector('[data-id]')?.dataset.id))).forEach(row => $('#connections').append(row));
  document.querySelectorAll('.sidebar .nav-item,.sidebar .add-connection,.sidebar .connection').forEach(control => { control.setAttribute('aria-label', control.textContent.trim().replace(/\s+/g, ' ')); });
  $('.breadcrumb span').textContent = views[state.sidebar] || 'Files';
  if (state.sidebar === 'files') {
    $('.tools-right').insertAdjacentHTML('afterbegin', `<select id="file-type" aria-label="Filter by file type">${Object.entries(fileTypes).map(([value, label]) => `<option value="${value}" ${state.fileType === value ? 'selected' : ''}>${label}</option>`).join('')}</select>`);
    for (const side of ['remote', 'local']) enhancePane(side);
    $('.workspace-tools').insertAdjacentHTML('afterend', `<div class="smart-tools"><label>Search in<select id="search-scope" aria-label="Search scope">${[['both', 'Both panes'], ['remote', 'Remote only'], ['local', 'Local only']].map(([value, label]) => `<option value="${value}" ${state.searchScope === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label>${button('differences-only', 'Differences only', 'columns-2', 'text-button', `aria-pressed="${state.differences}" ${!state.account ? 'disabled' : ''}`)}${button('toggle-hidden', state.showHidden ? 'Hide hidden files' : 'Show hidden files', 'file', 'text-button', `aria-pressed="${state.showHidden}"`)}<span>Try <code>ext:pdf min:1mb -draft</code></span></div>`);
  } else {
    const titles = { connections: ['Your connections.', 'Manage saved accounts and add new storage.'], bookmarks: ['Folders, one click away.', 'Shortcuts to the locations you use most.'], transfers: ['Every transfer. In view.', 'Follow progress, recover from errors, and export session activity.'], story: ['The story behind it', 'Why Stefano Roman Gunness built Just Server It, in 3 steps.'] };
    const [title, detail] = titles[state.sidebar];
    $('.workspace-heading h1').textContent = title; $('.workspace-heading p').textContent = detail;
    for (const selector of ['.workspace-tools', '.file-workspace', '.workspace-hint']) $(selector)?.remove();
    if (state.sidebar !== 'transfers') {
      $('#transfer-panel').remove();
      $('.footer').insertAdjacentHTML('beforebegin', state.sidebar === 'connections' ? connectionCards() : state.sidebar === 'story' ? storyContent() : bookmarkCards());
    } else $('#transfer-panel').classList.add('expanded-transfers');
  }
  const panel = $('#transfer-panel'); if (panel) enhanceTransfers(panel);
  decorate();
}
function enhanceTransfers(panel = $('#transfer-panel')) {
  if (!panel) return;
  const jobs = state.transfers.jobs, failed = jobs.filter(job => job.state === 'failed').length;
  panel.querySelector('.transfer-controls').insertAdjacentHTML('afterbegin', `${button('retry-failed', 'Retry failed', 'rotate-ccw', 'text-button', failed ? '' : 'disabled')}${button('export-activity', 'Export report', 'arrow-down-to-line', 'text-button', jobs.length ? '' : 'disabled')}`);
  panel.querySelector('.transfer-tabs').insertAdjacentHTML('beforeend', `<button type="button" data-action="transfer-tab" data-tab="failed" aria-pressed="${state.transferTab === 'failed'}">Failed</button>`);
  panel.querySelector('.transfer-controls').insertAdjacentHTML('beforeend', button('cancel-waiting', 'Cancel waiting', 'x', 'text-button', jobs.some(job => job.state === 'queued') ? '' : 'disabled'));
  panel.querySelector('.transfer-heading').insertAdjacentHTML('afterend', `<label class="transfer-search">Find a transfer<input id="transfer-search" type="search" placeholder="Filter this session by filename…" value="${escape(state.transferQuery)}"></label>`);
  const filtered = transferJobs();
  panel.querySelectorAll('.transfer-row').forEach((row, index) => { const job = filtered[index]; if (!job) return; const eta = estimateTime(job); if (eta) row.querySelector('.transfer-progress').insertAdjacentHTML('beforeend', `<small class="eta">${eta}</small>`); if (job.state === 'queued') row.insertAdjacentHTML('beforeend', iconButton('prioritize-transfer', `Move ${escape(job.name)} to front`, 'arrow-up', `data-id="${escape(job.id)}"`)); });
  panel.querySelector('.transfer-heading').insertAdjacentHTML('afterend', `<div class="transfer-summary"><span><strong>${jobs.filter(job => ['queued', 'running'].includes(job.state)).length}</strong> active</span><span><strong>${jobs.filter(job => job.state === 'completed').length}</strong> completed</span><span class="${failed ? 'failure-count' : ''}"><strong>${failed}</strong> need attention</span><small>Session only · queue pause does not stop a running copy</small></div>`);
}
function transferJobs() {
  return [...state.transfers.jobs].filter(job => (state.transferTab === 'active' ? ['queued', 'running'].includes(job.state) : state.transferTab === 'completed' ? job.state === 'completed' : state.transferTab === 'failed' ? job.state === 'failed' : true) && job.name.toLowerCase().includes(state.transferQuery.toLowerCase())).reverse();
}
function refreshTransfers() {
  const panel = $('#transfer-panel'); if (!panel) return;
  const focused = document.activeElement?.id === 'transfer-search', cursor = focused ? document.activeElement.selectionStart : 0;
  panel.innerHTML = renderTransfers(); enhanceTransfers(panel); decorate();
  if (focused) { $('#transfer-search').focus({ preventScroll: true }); $('#transfer-search').setSelectionRange(cursor, cursor); }
}
function saveBookmarks() { localStorage.setItem('jss-bookmarks', JSON.stringify(state.bookmarks)); }
function captureConnectionDraft() {
  const form = $('#connection-form'); if (!form) return;
  state.connectionDrafts[state.provider] = Object.fromEntries(new FormData(form));
}
function enhanceConnection() {
  const form = $('#connection-form'), draft = state.connectionDrafts[state.provider];
  if (draft) for (const field of form.elements) if (field.name) { if (field.type === 'checkbox') field.checked = Object.hasOwn(draft, field.name); else if (Object.hasOwn(draft, field.name)) field.value = draft[field.name]; }
  $('.provider-list').insertAdjacentHTML('afterbegin', '<label class="provider-search">Find a service<input id="provider-search" type="search" placeholder="SFTP, S3, Dropbox…" aria-label="Find a storage service"></label>');
  $('.modal-heading h2').textContent = 'Add a connection';
  $('.modal-intro').textContent = '1. Choose storage  →  2. Enter details  →  3. Test & connect';
  if (state.provider === 'ftp') form.insertAdjacentHTML('afterbegin', '<p class="banner warning">Plain FTP sends data and passwords without encryption. Enable FTPS when available.</p>');
  for (const field of form.querySelectorAll('input[type="password"]')) {
    field.insertAdjacentHTML('afterend', `<button type="button" class="password-toggle text-button" data-action="toggle-secret" data-field="${field.name}" aria-label="Show ${escape(field.closest('label').firstChild.textContent)}">Show</button>`);
  }
}
function renderTransfers() {
  const jobs = state.transfers.jobs;
  const filtered = transferJobs().reverse();
  return `<div class="transfer-heading"><div class="transfer-heading-left"><h2>${icon('arrow-down-up', 17)} Transfers ${jobs.length ? `<span class="count">${jobs.length}</span>` : ''}</h2><div class="transfer-tabs" role="group" aria-label="Filter transfers">${['all', 'active', 'completed'].map(tab => `<button type="button" data-action="transfer-tab" data-tab="${tab}" aria-pressed="${state.transferTab === tab}">${tab === 'all' ? 'All' : tab === 'active' ? 'In progress' : 'Completed'}</button>`).join('')}</div></div><div class="transfer-controls">${button('pause-queue', state.transfers.paused ? 'Resume queue' : 'Pause queue', state.transfers.paused ? 'play' : 'pause', 'text-button')}${iconButton('clear-transfers', 'Clear finished transfers', 'list-x', !jobs.length ? 'disabled' : '')}</div></div><div class="transfer-content" aria-live="polite">${filtered.length ? `<div class="transfer-list">${[...filtered].reverse().map(job => `<div class="transfer-row"><span class="transfer-direction ${job.state === 'failed' ? 'failed' : ''}">${icon(job.state === 'completed' ? 'check' : job.state === 'failed' ? 'circle-alert' : job.source.side === 'local' ? 'arrow-up' : 'arrow-down', 18)}</span><div class="transfer-file"><strong>${escape(job.name)}</strong><span>${job.source.side === 'local' ? 'This computer → Remote storage' : 'Remote storage → This computer'}${job.error ? ` · ${escape(job.error)}` : ''}</span></div><div class="transfer-progress"><span>${job.state === 'running' ? `${bytes(job.bytes)} / ${bytes(job.total)}` : job.state === 'completed' ? bytes(job.bytes) : job.state}${job.speed ? ` · ${bytes(job.speed)}/s` : ''}</span><progress max="${job.total || 1}" value="${job.state === 'completed' ? job.total || 1 : job.bytes}" aria-label="${escape(job.name)} progress"></progress></div><span class="job-status ${job.state}">${job.state === 'completed' ? 'Complete' : job.state === 'running' ? 'Transferring' : job.state === 'queued' ? 'In queue' : job.state === 'failed' ? 'Needs attention' : 'Cancelled'}</span>${['queued', 'running'].includes(job.state) ? iconButton('cancel-transfer', `Cancel ${escape(job.name)}`, 'x', `data-id="${job.id}"`) : ['failed', 'cancelled'].includes(job.state) ? iconButton('retry-transfer', `Retry ${escape(job.name)}`, 'rotate-ccw', `data-id="${job.id}"`) : '<span class="job-end"></span>'}</div>`).join('')}</div>` : `<div class="transfers-empty"><span class="transfer-empty-icon">${icon('arrow-down-up', 23)}</span><div><strong>${state.transferTab === 'all' ? 'Nothing in transit. Everything in place.' : state.transferTab === 'active' ? 'No files in transit.' : 'No completed transfers yet.'}</strong><p>Your transfers appear here, with progress you can actually follow.</p></div><span class="transfer-tip">Ready when you are.</span></div>`}</div>`;
}
async function load(side) {
  const generation = ++state.generations[side];
  const requestedLocation = { ...location(side) };
  state.files[side] = []; state.selected[side].clear(); state.listedLocations[side] = null;
  if (side === 'remote' && !state.account) { state.loading.remote = false; state.errors.remote = ''; renderListingChange(side); return; }
  state.loading[side] = true; state.errors[side] = '';
  renderListingChange(side);
  try { const files = await call('list', requestedLocation); if (generation !== state.generations[side]) return; state.files[side] = files; state.listedLocations[side] = requestedLocation; }
  catch (error) { if (generation !== state.generations[side]) return; state.errors[side] = error.message; state.files[side] = []; }
  finally { if (generation === state.generations[side]) { state.loading[side] = false; renderListingChange(side); } }
}
function renderListingChange(side) {
  for (const affected of state.compare || state.differences ? ['remote', 'local'] : [side]) {
    const visible = new Set(visibleFiles(affected).map(file => file.name));
    state.selected[affected] = new Set([...state.selected[affected]].filter(name => visible.has(name)));
    renderPaneOnly(affected);
  }
}
function renderPaneOnly(side) {
  const pane = $(`[data-pane="${side}"]`); if (!pane) return;
  const active = document.activeElement, focusLabel = pane.contains(active) ? active.getAttribute('aria-label') : null;
  const focusAction = pane.contains(active) ? active.dataset.action : null, focusName = active.dataset?.name;
  pane.outerHTML = renderPane(side); enhancePane(side); decorate(); updateArrows();
  if (focusLabel || focusAction) {
    const next = [...$(`[data-pane="${side}"]`).querySelectorAll('button,input')].find(control => focusLabel ? control.getAttribute('aria-label') === focusLabel : control.dataset.action === focusAction && control.dataset.name === focusName);
    next?.focus({ preventScroll: true });
  }
}
function updateArrows() { const download = $('[data-action="download"]'), upload = $('[data-action="upload"]'); if (download) download.disabled = !state.account || !state.selected.remote.size; if (upload) upload.disabled = !state.account || !state.selected.local.size; }
async function navigate(side, target, record = true) { state[side === 'local' ? 'localPath' : 'remotePath'] = target; if (record) state.history[side] = visit(state.history[side], target); state.activePane = side; state.selected[side].clear(); await load(side); }
async function connect(id) {
  state.busy = true;
  try {
    toast('Connecting…');
    const account = await call('connect', id);
    state.account = account; state.remotePath = ''; state.history.remote = { entries: [''], index: 0 }; state.files.remote = []; state.selected.remote.clear(); state.dialog = null; state.sidebar = 'files'; render(); await load('remote'); toast(`Connected to ${account.name}${demo ? ' · sample files' : ''}.`);
  } finally { state.busy = false; }
}
function openDialog(type, data = {}) { const returnFocus = state.dialog?.returnFocus || document.activeElement; state.dialog = { type, returnFocus, ...data }; state.token = ''; state.hostScan = null; renderDialog(); }
function closeDialog() { const returnFocus = state.dialog?.returnFocus; state.dialog = null; state.token = ''; state.hostScan = null; state.connectionDrafts = {}; $('#modal-root').innerHTML = ''; document.querySelectorAll('.main,.sidebar').forEach(el => el.inert = false); (returnFocus?.isConnected ? returnFocus : $('[data-action="new-connection"]'))?.focus(); }
function dialogShell(title, content, cls = '', footer = '') { return `<dialog open class="modal ${cls}" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-heading"><div><div class="eyebrow">JUST SERVER SERVICE</div><h2 id="dialog-title">${title}</h2></div>${iconButton('close-dialog', 'Close dialog', 'x')}</div>${content}${footer}<div id="dialog-error" class="dialog-error" role="alert" tabindex="-1"></div></dialog>`; }
function renderDialog() {
  const d = state.dialog; if (!d) return;
  let html = '';
  if (d.type === 'palette') {
    html = dialogShell('What would you like to do?', `<label class="palette-search">Search actions<input id="palette-search" type="search" placeholder="Files, connection, bookmarks, theme…" autocomplete="off"></label><div class="palette-actions">${[['workspace', 'Open files', 'layout-panel-left'], ['connections-view', 'Manage connections', 'plug'], ['bookmarks-view', 'Open bookmarks', 'folder'], ['activity', 'View transfers', 'arrow-down-up'], ['new-connection', 'Add a connection', 'plus'], ['story-view', 'Why Stefano built it', 'circle-help'], ['settings', 'Preferences', 'settings-2'], ['theme', 'Toggle light / dark', 'moon']].map(([action, label, glyph]) => button('palette-run', label, glyph, 'palette-item', `data-command="${action}"`)).join('')}</div>`, 'palette-modal');
  } else if (d.type === 'pattern') {
    html = dialogShell('Select by filename pattern', `<form id="pattern-form" class="simple-form"><label>Filename pattern<input name="value" required maxlength="150" placeholder="*.pdf or project-??.txt"></label><p class="form-note">* matches any characters; ? matches one. Selects visible names in the ${d.side} pane only. Nothing is copied or deleted.</p><div class="modal-actions">${button('close-dialog', 'Cancel', null, 'secondary')}<button type="submit" class="primary">Select matches</button></div></form>`);
  } else if (d.type === 'rename-bookmark') {
    html = dialogShell('Rename bookmark', `<form id="rename-bookmark-form" class="simple-form"><label>Bookmark name<input name="value" maxlength="80" required value="${escape(d.name)}"></label><p class="form-note">A new nickname. Same favorite folder.</p><div class="modal-actions">${button('close-dialog', 'Cancel', null, 'secondary')}<button type="submit" class="primary">Save bookmark name</button></div></form>`);
  } else if (d.type === 'review') {
    const ready = d.rows.filter(file => !file.conflict && !file.unsupported);
    html = dialogShell('Review your transfer', `<p class="modal-intro">${d.source.side === 'local' ? 'Upload' : 'Download'} from <strong>${escape(d.sourceLabel)}</strong> to <strong>${escape(d.destinationLabel)}</strong>. Originals stay where they are.</p><div class="review-list">${d.rows.map(file => `<div><span>${icon(file.isDirectory ? 'folder' : 'file', 17)}${escape(file.name)}</span><strong class="${file.conflict || file.unsupported ? 'failure-count' : ''}">${file.unsupported ? 'Skip · symbolic link' : file.conflict ? 'Skip · name exists' : 'Ready to copy'}</strong></div>`).join('')}</div><p class="form-note">${ready.length} of ${d.rows.length} items ready. Existing names are skipped here and checked again before copying. Folder sizes do not include their contents. Other applications can still change the destination.</p><div class="modal-actions">${button('close-dialog', 'Cancel', null, 'secondary')}${button('confirm-transfer', `Copy ${ready.length} item${ready.length === 1 ? '' : 's'}`, 'arrow-left-right', 'primary', ready.length ? '' : 'disabled')}</div>`, 'review-modal');
  } else if (d.type === 'bookmark') {
    html = dialogShell('Save folder bookmark', `<form id="bookmark-form" class="simple-form"><label>Bookmark name<input name="value" required maxlength="80" value="${escape(d.name)}"></label><p class="form-note">${escape(d.location.path || '/')} · ${d.side === 'local' ? 'Local folder' : 'Remote connection'}</p><div class="modal-actions">${button('close-dialog', 'Cancel', null, 'secondary')}<button type="submit" class="primary">Save bookmark</button></div></form>`);
  } else if (d.type === 'rename-account') {
    html = dialogShell('Rename connection', `<form id="rename-account-form" class="simple-form"><label>Connection name<input name="value" required maxlength="80" value="${escape(d.name)}"></label><p class="form-note">Only the label changes. Server settings, credentials, bookmarks, and files stay unchanged.</p><div class="modal-actions">${button('close-dialog', 'Cancel', null, 'secondary')}<button type="submit" class="primary">Save name</button></div></form>`);
  } else if (d.type === 'preview') {
    html = dialogShell(escape(d.name), `<p class="modal-intro">Read-only UTF-8 preview · ${bytes(d.result.bytes)}${d.result.truncated ? ' · first 64 KiB only' : ''}. Content is displayed as text, never executed.</p><pre class="text-preview" tabindex="0">${escape(d.result.content)}</pre>`, 'preview-modal');
  } else if (d.type === 'connection') {
    const provider = providerFor(state.provider);
    html = dialogShell('Make yourself connected.', `<p class="modal-intro">Pick a service. Add your details. You’re right at home.</p>${demo ? '<div class="banner warning">Preview only. Please don’t enter real passwords here.</div>' : ''}<div class="connection-builder"><div class="provider-list" role="group" aria-label="Storage services">${state.providers.map(p => `<button type="button" data-action="select-provider" data-id="${p.id}" class="provider-option ${p.id === provider.id ? 'active' : ''}" aria-pressed="${p.id === provider.id}">${serviceIcon(p.id)}<span>${escape(p.name)}</span>${p.id === provider.id ? icon('check', 15) : ''}</button>`).join('')}</div><form id="connection-form" class="connection-form"><div class="selected-provider">${serviceIcon(provider.id)}<div><h3>${escape(provider.name)}</h3><p>${escape(provider.description || 'Connect from the desktop app')}</p></div></div><label>Connection name<input name="name" required maxlength="80" placeholder="e.g. My studio server" autocomplete="off"></label>${provider.fields.map(f => `<label class="${f.type === 'checkbox' ? 'checkbox-label' : ''}">${f.type === 'checkbox' ? `<input name="${f.key}" type="checkbox">${escape(f.label)}` : `${escape(f.label)}${f.required ? '<span class="required">*</span>' : ''}<input name="${f.key}" type="${f.type}" placeholder="${escape(f.placeholder || '')}" ${f.required ? 'required' : ''} ${f.type === 'password' ? 'autocomplete="new-password"' : 'autocomplete="off"'} ${f.type === 'number' ? 'min="1" max="65535"' : ''} value="${escape(provider.defaults?.[f.key] || '')}">`}</label>`).join('')}${provider.id !== 'local' ? '<label>Starting folder / bucket (optional)<input name="root" placeholder="e.g. my-bucket or home/stefano" autocomplete="off"></label>' : button('pick-account-folder', 'Choose folder…', 'folder-open', 'secondary')}${provider.oauth ? `${button('authorize', 'Authorize in browser', 'external-link', 'secondary', demo ? 'disabled' : '')}<p class="form-note" id="oauth-note">No password needed. The service opens securely in your browser.${provider.id === 'onedrive' ? ' OneDrive also needs its drive ID from Microsoft Graph.' : ''}</p>` : ''}${provider.id === 'sftp' ? `${button('verify-host', 'Verify SSH host fingerprint', 'fingerprint', 'secondary', demo ? 'disabled' : '')}<div id="host-verification"></div><p class="form-note">Verify this fingerprint with your server owner. Changed host keys are blocked.</p>` : ''}${provider.id === 'ftp' ? '<p class="form-note warning-text">Plain FTP sends credentials without encryption. Enable TLS or choose SFTP whenever possible.</p>' : ''}<label class="checkbox-label remember"><input type="checkbox" name="remember" ${state.secureStorage ? 'checked' : 'disabled'}>Remember this account on this computer</label><p class="form-note">${state.secureStorage ? 'Credentials are encrypted using your operating system’s secure storage.' : demo ? 'Browser previews do not save credentials.' : 'Secure storage is unavailable. This connection will last for this session only.'}</p><button type="submit" class="primary connect-submit" ${demo || !state.engine || state.vaultError ? 'disabled' : ''}>${icon('plug', 17)}<span>Test & connect</span></button></form></div>`, 'connection-modal');
  } else if (d.type === 'startup') {
    html = dialogShell('Where shall we connect?', `<p class="modal-intro">Welcome back. Choose a saved account, or start somewhere new.</p><div class="saved-accounts">${state.accounts.map(a => `<button type="button" data-action="connect" data-id="${a.id}">${serviceIcon(a.provider)}<span><strong>${escape(a.name)}</strong><small>${escape([a.username, a.host || a.protocol].filter(Boolean).join(' @ '))}</small></span>${icon('arrow-right', 18)}</button>`).join('')}</div><div class="modal-actions">${button('close-dialog', 'Not right now', null, 'secondary')}${button('new-connection', 'Use a different account', 'plus', 'primary')}</div>`);
  } else if (d.type === 'settings') {
    html = dialogShell('A workspace that feels like you.', `<div class="settings-content"><div class="setting"><div><strong>Appearance</strong><p>A little lighter, or a little darker.</p></div><select id="theme-select" aria-label="Appearance"><option value="light" ${state.theme === 'light' ? 'selected' : ''}>Light</option><option value="dark" ${state.theme === 'dark' ? 'selected' : ''}>Dark</option></select></div><div class="setting"><div><strong>Color theme</strong><p>Applies instantly in light and dark mode.<br>Your choice is saved on this computer.</p></div><select id="color-theme-select" aria-label="Color theme">${Object.entries(colorThemes).map(([value, label]) => `<option value="${value}" ${state.colorTheme === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div><div class="setting"><div><strong>Show hidden files</strong><p>Include files and folders starting with a dot.</p></div><input id="hidden-toggle" type="checkbox" aria-label="Show hidden files" ${state.showHidden ? 'checked' : ''}></div><div class="setting"><div><strong>Account security</strong><p>${state.secureStorage ? 'OS-protected encryption is available.' : 'Session-only connections. Secure storage is unavailable.'}</p></div>${icon('shield-check', 24)}</div><div class="setting"><div><strong>Transfer engine</strong><p>${escape(state.engine || 'Not installed')}</p></div>${icon(state.engine ? 'circle-check' : 'circle-alert', 24)}</div><div class="about"><span class="brand-mark">${icon('arrow-left-right', 25)}</span><h3>Just Server it</h3><p>Created by <strong>Stefano Roman Guness</strong></p><small>Version 0.1.0 · Built on Electron and rclone.<br>Independent software. Not affiliated with Cyberduck or Mountain Duck.</small></div></div>`);
  } else if (d.type === 'help') {
    html = dialogShell('A few things worth knowing.', `<div class="help-content"><h3>From here to there, without the fuss.</h3><p>Connect a service on the left. Choose a local folder on the right. Drag files across, or select them and use the arrows between the panes.</p><p><strong>Transfers copy, never move.</strong> Existing files are not overwritten. A different file with the same name produces an error instead.</p><dl class="shortcuts"><div><dt>Find files</dt><dd><kbd>⌘ / Ctrl</kbd> <kbd>F</kbd></dd></div><div><dt>New connection</dt><dd><kbd>⌘ / Ctrl</kbd> <kbd>N</kbd></dd></div><div><dt>Refresh files</dt><dd><kbd>⌘ / Ctrl</kbd> <kbd>R</kbd></dd></div><div><dt>Select all in focused pane</dt><dd><kbd>⌘ / Ctrl</kbd> <kbd>A</kbd></dd></div><div><dt>Close a dialog</dt><dd><kbd>Esc</kbd></dd></div></dl><h3>Mounting remote drives</h3><p>Mount as drive lets other applications use remote files. It requires macFUSE on macOS, WinFsp on Windows, or FUSE3 on Debian. Keep the app open until all writes finish, then unmount before closing.</p><h3>SSH and cloud authorization</h3><p>SFTP uses SSH, with server fingerprint verification and password or key authentication. It is file access, not a terminal. Google Drive, Dropbox and OneDrive authorize in your browser. Some services require your own OAuth client registration.</p><p class="form-note">Folder comparison uses names, types and sizes, not content hashes. “Same size” does not mean identical contents.</p></div>`);
  } else if (d.type === 'account') {
    const a = state.accounts.find(a => a.id === d.id);
    html = dialogShell(escape(a.name), `<div class="account-details">${serviceIcon(a.provider)}<dl><dt>Service</dt><dd>${escape(a.protocol)}</dd><dt>Address</dt><dd>${escape(a.host || 'Cloud authorization')}</dd><dt>Username</dt><dd>${escape(a.username || 'Service account')}</dd><dt>Starting folder</dt><dd>${escape(a.root || '/')}</dd><dt>Storage</dt><dd>${a.remembered ? 'Encrypted on this computer' : 'Session only'}</dd></dl><div class="modal-actions">${button('remove-account', 'Remove saved account', 'trash-2', 'danger', `data-id="${a.id}"`)}${button('connect', 'Connect', 'plug', 'primary', `data-id="${a.id}"`)}</div></div>`);
  } else if (d.type === 'file') {
    const f = d.file;
    html = dialogShell(escape(f.name), `<div class="account-details"><span class="file-glyph large ${fileIcon(f)[1]}">${icon(fileIcon(f)[0], 42)}</span><dl><dt>Location</dt><dd>${escape(join(d.side, d.location.path, f.name))}</dd><dt>Size</dt><dd>${bytes(f.size)}</dd><dt>Modified</dt><dd>${escape(new Date(f.modified).toLocaleString())}</dd></dl><div class="modal-actions">${button('rename-file', 'Rename', null, 'secondary')}${button('delete-file', 'Delete', 'trash-2', 'danger')}</div><div class="modal-actions">${d.side === 'local' && !demo ? button('reveal-file', 'Show in file manager', 'folder-open', 'secondary', `data-path="${escape(join(d.side, d.location.path, f.name))}"`) : ''}${button('transfer-one', d.side === 'local' ? 'Upload a copy' : 'Download a copy', d.side === 'local' ? 'upload' : 'download', 'primary', `${!state.account || f.isSymlink ? 'disabled' : ''}`)}</div></div>`);
  } else if (d.type === 'rename') {
    html = dialogShell('Rename item', `<form id="rename-form" class="simple-form"><label>New name<input name="value" required maxlength="255" autocomplete="off" value="${escape(d.file.name)}"></label><p class="form-note">Only the name changes. Existing items will not be replaced.</p><div class="modal-actions">${button('close-dialog', 'Cancel', null, 'secondary')}<button type="submit" class="primary">Rename</button></div></form>`);
  } else if (d.type === 'delete') {
    html = dialogShell('Delete this item?', `<form id="delete-form"><p class="modal-intro">Permanently delete <strong>${escape(d.file.name)}</strong> from ${d.side === 'local' ? 'this computer' : 'the connected storage'}? ${d.file.isDirectory ? 'This also deletes all files and subfolders inside it. ' : ''}${d.file.isSymlink ? 'Only the symbolic link is deleted, not its target. ' : ''}This does not use the Trash and cannot be undone in this app.${demo ? ' Only sample files are affected in this preview.' : ''}</p><p class="form-note">${escape(join(d.side, d.location.path, d.file.name))}</p><div class="modal-actions">${button('close-dialog', 'Cancel', null, 'secondary')}<button type="submit" class="danger">${icon('trash-2')}Delete permanently</button></div></form>`);
  } else if (['mkdir', 'path'].includes(d.type)) {
    html = dialogShell(d.type === 'mkdir' ? 'A new home for your files.' : 'Go to folder', `<form id="simple-form" class="simple-form"><label>${d.type === 'mkdir' ? 'Folder name' : 'Folder path'}<input name="value" required value="${d.type === 'path' ? escape(location(d.side).path) : ''}" placeholder="${d.type === 'mkdir' ? 'Untitled folder' : d.side === 'local' ? '/Users/you/Documents' : 'bucket/folder'}"></label><div class="modal-actions">${button('close-dialog', 'Cancel', null, 'secondary')}<button type="submit" class="primary">${d.type === 'mkdir' ? 'Create folder' : 'Go to folder'}${icon('arrow-right', 17)}</button></div></form>`);
  } else if (d.type === 'confirm-remove') {
    html = dialogShell('Remove this connection?', `<p class="modal-intro">The saved account and its credentials will be removed from this computer. Your remote files will not be changed.</p><div class="modal-actions">${button('close-dialog', 'Keep account', null, 'secondary')}${button('confirm-remove', 'Remove account', 'trash-2', 'danger', `data-id="${d.id}"`)}</div>`);
  }
  $('#modal-root').innerHTML = `<div class="modal-backdrop">${html}</div>`;
  if (d.type === 'preview') {
    $('.text-preview').insertAdjacentHTML('beforebegin', `<div class="preview-tools">${button('preview-wrap', 'Wrap text', null, 'secondary', `aria-pressed="${state.previewWrap}"`)}${button('preview-lines', 'Line numbers', null, 'secondary', `aria-pressed="${state.previewLines}"`)}${button('copy-preview', 'Copy preview text', 'file-text', 'secondary')}</div>`);
    updatePreview();
  }
  if (d.type === 'file') $('.account-details .modal-actions').insertAdjacentHTML('afterbegin', button('copy-file-path', 'Copy path', 'file-text', 'secondary'));
  if (d.type === 'account') $('.account-details .modal-actions').insertAdjacentHTML('afterbegin', button('disconnect', 'Disconnect view', 'x', 'text-button', state.account?.id === d.id ? '' : 'disabled'));
  if (d.type === 'settings') $('.settings-content').insertAdjacentHTML('afterbegin', `<div class="setting"><div><strong>Row density</strong><p>Room to breathe, or room for more files.</p></div><select id="density-select" aria-label="Row density"><option value="comfortable" ${state.density === 'comfortable' ? 'selected' : ''}>Comfortable</option><option value="compact" ${state.density === 'compact' ? 'selected' : ''}>Compact</option></select></div><div class="setting"><div><strong>Larger text</strong><p>A little less squinting. Remembered on this computer.</p></div><input type="checkbox" id="large-text" aria-label="Larger text" ${state.largeText ? 'checked' : ''}></div>`);
  if (d.type === 'help') $('.help-content').insertAdjacentHTML('beforeend', `<h3>Smarter shortcuts</h3><p>⌘/Ctrl K opens quick actions. ⌘/Ctrl L goes to a folder. Search understands <code>ext:pdf</code>, <code>min:1mb</code>, <code>max:20mb</code>, and <code>-draft</code>. These filter the current folder, never scan your whole server.</p>`);
  if (d.type === 'connection') enhanceConnection();
  if (d.type === 'file' && !d.file.isDirectory && !d.file.isSymlink && fileType(d.file) === 'code') $('.account-details .modal-actions').insertAdjacentHTML('afterbegin', button('preview-file', 'Preview text', 'file-text', 'secondary'));
  if (d.type === 'account') $('.account-details .modal-actions').insertAdjacentHTML('afterbegin', button('rename-account', 'Rename connection', null, 'secondary'));
  if (d.type === 'settings') { $('.modal-heading h2').textContent = 'Preferences'; $('.settings-content').insertAdjacentHTML('afterbegin', '<h3 class="settings-section-title">Appearance & browsing</h3>'); }
  if (d.type === 'help') { $('.modal-heading h2').textContent = 'Help & shortcuts'; $('.help-content').insertAdjacentHTML('afterbegin', '<div class="help-steps"><h3>Start with three steps</h3><ol><li>Add a connection, or choose a saved one.</li><li>Choose folders in the remote and local panes.</li><li>Select files, click Upload or Download, then review before copying.</li></ol></div><h3>Find your way</h3><p><strong>Files</strong> is the two-pane browser. <strong>Connections</strong> manages your accounts. <strong>Bookmarks</strong> opens saved folders. <strong>Transfers</strong> shows session progress, retry controls, and a credential-free report export.</p>'); }
  if (d.type === 'settings') { $('.about h3').textContent = 'JUST SERVER SERVICE'; $('.about small').firstChild.textContent = `Version ${state.version} · Built on Electron and rclone.`; }
  document.querySelectorAll('.main,.sidebar').forEach(el => el.inert = true); decorate();
  queueMicrotask(() => { const input = d.type === 'rename' ? $('#rename-form input') : null; (input || (d.type === 'delete' ? $('#delete-form [data-action="close-dialog"]') : $('#modal-root input:not([type="checkbox"]), #modal-root button')))?.focus(); input?.select(); });
}
function updatePreview() {
  const pre = $('.text-preview'); if (!pre || state.dialog?.type !== 'preview') return;
  pre.classList.toggle('no-wrap', !state.previewWrap);
  if (state.previewLines) pre.innerHTML = state.dialog.result.content.split('\n').map((line, index) => `<span class="preview-line"><span class="line-number" aria-hidden="true">${index + 1}</span><span>${escape(line) || ' '}</span></span>`).join('');
  else pre.textContent = state.dialog.result.content;
}
function formAccount() { const form = $('#connection-form'), values = new FormData(form), provider = providerFor(state.provider); const config = {}; for (const f of provider.fields) config[f.key] = f.type === 'checkbox' ? values.has(f.key) : String(values.get(f.key) || ''); return { provider: state.provider, name: String(values.get('name') || ''), root: String(values.get('root') || ''), config, remember: values.has('remember'), token: state.token }; }
function dialogError(message) { const el = $('#dialog-error'); if (el) { el.textContent = message; el.focus(); } else toast(message, true); }
function transferLocationLabel(source) {
  const account = source.side === 'remote' ? state.accounts.find(account => account.id === source.accountId) : null;
  return source.side === 'local' ? `This computer · ${source.path}` : `${account?.name || 'Unavailable connection'} · ${[account?.root, source.path].filter(Boolean).join(' / ') || '/'}`;
}
async function transfer(side, files, sourceOverride, destinationOverride) {
  if (!state.account && !destinationOverride) { openDialog('connection'); return; }
  if (!sourceOverride && (state.loading[side] || !state.listedLocations[side])) throw new Error('Wait for this folder to finish loading before transferring files.');
  const selected = files || state.files[side].filter(f => state.selected[side].has(f.name));
  if (!selected.length) return;
  const source = { ...(sourceOverride || state.listedLocations[side]) }, destination = { ...(destinationOverride || location(side === 'local' ? 'remote' : 'local')) };
  const sourceLabel = transferLocationLabel(source), destinationLabel = transferLocationLabel(destination);
  state.busy = true;
  try { const siblings = await call('list', destination); openDialog('review', { source, destination, sourceLabel, destinationLabel, rows: transferReview(selected, siblings) }); }
  finally { state.busy = false; }
}
document.addEventListener('click', async event => {
  const target = event.target.closest('[data-action]'); if (!target) return;
  event.preventDefault(); const action = target.dataset.action;
  if (state.busy && action !== 'dismiss-toast') return;
  try {
    if (action === 'command-palette') openDialog('palette');
    else if (action === 'palette-run') { const command = target.dataset.command; closeDialog(); const actions = { workspace: 'files', 'connections-view': 'connections', 'bookmarks-view': 'bookmarks', activity: 'transfers', 'story-view': 'story' }; if (actions[command]) { state.sidebar = actions[command]; render(); } else if (command === 'theme') { state.theme = state.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('jsi-theme', state.theme); applyAppearance(); } else openDialog(command === 'new-connection' ? 'connection' : 'settings'); }
    else if (action === 'story-view') { state.sidebar = 'story'; render(); }
    else if (action === 'test-connection') {
      state.busy = true; target.disabled = true;
      try { const result = await call('testConnection', target.dataset.id); state.connectionHealth[target.dataset.id] = `Access confirmed · ${result.items} items · ${result.milliseconds} ms`; }
      catch (error) { state.connectionHealth[target.dataset.id] = `Needs attention · ${error.message}`; }
      finally { state.busy = false; render(); }
    }
    else if (action === 'pin-connection') { const id = target.dataset.id; state.pins = state.pins.includes(id) ? state.pins.filter(item => item !== id) : [...state.pins, id].slice(-100); localStorage.setItem('jss-pins', JSON.stringify(state.pins)); render(); }
    else if (action === 'disconnect') { closeDialog(); state.account = null; state.remotePath = ''; state.files.remote = []; state.selected.remote.clear(); state.generations.remote++; state.loading.remote = false; state.sidebar = 'files'; render(); toast('Browser disconnected. Active transfers and mounted drives are unchanged.'); }
    else if (action === 'quick-place') { await navigate('local', state.quickPlaces[Number(target.dataset.index)].path); }
    else if (action === 'differences-only') { state.differences = !state.differences; state.selected.local.clear(); state.selected.remote.clear(); render(); }
    else if (action === 'toggle-hidden') { state.showHidden = !state.showHidden; localStorage.setItem('jsi-hidden', String(state.showHidden)); state.selected.local.clear(); state.selected.remote.clear(); render(); }
    else if (action.startsWith('copy-path-')) { const side = action.slice(10); await call('copyText', location(side).path || '/'); toast('Folder path copied.'); }
    else if (action === 'copy-file-path') { await call('copyText', join(state.dialog.side, state.dialog.location.path, state.dialog.file.name)); toast('File path copied.'); }
    else if (action === 'preview-wrap' || action === 'preview-lines') { if (action === 'preview-wrap') state.previewWrap = !state.previewWrap; else state.previewLines = !state.previewLines; target.setAttribute('aria-pressed', String(action === 'preview-wrap' ? state.previewWrap : state.previewLines)); updatePreview(); }
    else if (action === 'copy-preview') { await call('copyText', state.dialog.result.content); toast('Preview text copied.'); }
    else if (action.startsWith('pattern-')) openDialog('pattern', { side: action.slice(8) });
    else if (action.startsWith('clear-selection-')) { const side = action.slice(16); state.selected[side].clear(); renderPaneOnly(side); }
    else if (action === 'rename-bookmark') { const mark = state.bookmarks.find(item => item.id === target.dataset.id); openDialog('rename-bookmark', { id: mark.id, name: mark.name }); }
    else if (action === 'cancel-waiting') { state.transfers = await call('transferControl', { action: 'cancel-waiting' }); refreshTransfers(); toast('Waiting transfers cancelled. The running copy was not interrupted.'); }
    else if (action === 'prioritize-transfer') { state.transfers = await call('transferControl', { action: 'prioritize', id: target.dataset.id }); refreshTransfers(); }
    else if (action === 'new-connection') { state.connectionDrafts = {}; openDialog('connection'); }
    else if (action === 'connections-view' || action === 'bookmarks-view') { state.sidebar = action === 'connections-view' ? 'connections' : 'bookmarks'; render(); }
    else if (/^(back|forward)-/.test(action)) {
      const side = action.split('-')[1], history = state.history[side], next = history.index + (action.startsWith('back') ? -1 : 1);
      if (next >= 0 && next < history.entries.length) { history.index = next; await navigate(side, history.entries[next], false); }
    }
    else if (action.startsWith('invert-')) { const side = action.slice(7); state.selected[side] = new Set(visibleFiles(side).filter(file => !state.selected[side].has(file.name)).map(file => file.name)); renderPaneOnly(side); }
    else if (action.startsWith('bookmark-')) { const side = action.slice(9); openDialog('bookmark', { side, location: { ...location(side) }, name: location(side).path.split(/[\\/]/).filter(Boolean).at(-1) || (side === 'remote' ? state.account.name : 'Home') }); }
    else if (action === 'open-bookmark') {
      const mark = state.bookmarks.find(item => item.id === target.dataset.id); if (!mark) throw new Error('Bookmark no longer exists.');
      if (mark.side === 'remote' && state.account?.id !== mark.accountId) await connect(mark.accountId);
      state.sidebar = 'files'; render(); await navigate(mark.side, mark.path);
    }
    else if (action === 'remove-bookmark') { state.bookmarks = state.bookmarks.filter(item => item.id !== target.dataset.id); saveBookmarks(); render(); }
    else if (action === 'toggle-secret') { const field = $('#connection-form').elements[target.dataset.field]; field.type = field.type === 'password' ? 'text' : 'password'; target.textContent = field.type === 'password' ? 'Show' : 'Hide'; target.setAttribute('aria-label', `${target.textContent} ${field.name}`); }
    else if (action === 'rename-account') { const account = state.accounts.find(item => item.id === state.dialog.id); openDialog('rename-account', { id: account.id, name: account.name }); }
    else if (action === 'preview-file') { const { file, location: source } = state.dialog; state.busy = true; try { const result = await call('preview', { location: source, name: file.name }); openDialog('preview', { name: file.name, result }); } finally { state.busy = false; } }
    else if (action === 'confirm-transfer') {
      state.busy = true;
      try { const { source, destination, rows } = state.dialog, files = rows.filter(file => !file.conflict && !file.unsupported); await call('transfer', { source, destination, files }); state.selected[source.side].clear(); closeDialog(); renderPaneOnly(source.side); toast(`${files.length} items added to transfers.${demo ? ' Sample data only.' : ''}`); }
      finally { state.busy = false; }
    }
    else if (action === 'retry-failed') { state.transfers = await call('transferControl', { action: 'retry-failed' }); refreshTransfers(); }
    else if (action === 'export-activity') { if (await call('exportActivity')) toast('Session activity exported. Credentials and server paths were excluded.'); }
    else if (action === 'import-profile') {
      const draft = await call('importProfile');
      if (draft) {
        state.provider = draft.provider; openDialog('connection');
        const form = $('#connection-form');
        form.elements.name.value = draft.name;
        if (form.elements.root) form.elements.root.value = draft.root;
        for (const [name, value] of Object.entries(draft.config)) { const field = form.elements[name]; if (field) { if (field.type === 'checkbox') field.checked = value === true; else field.value = value; } }
        toast(draft.notice);
      }
    }
    else if (action === 'new-provider') { state.connectionDrafts = {}; state.provider = target.dataset.id; openDialog('connection'); }
    else if (action === 'select-provider') { captureConnectionDraft(); state.provider = target.dataset.id; state.token = ''; state.hostScan = null; renderDialog(); }
    else if (action === 'close-dialog') { if (!state.busy) closeDialog(); }
    else if (action === 'connect') { if (!state.busy) await connect(target.dataset.id); }
    else if (action === 'workspace') { state.sidebar = 'files'; render(); }
    else if (action === 'activity') { state.sidebar = 'transfers'; render(); }
    else if (action === 'settings' || action === 'help') openDialog(action);
    else if (action === 'account-options') openDialog('account', { id: target.dataset.id });
    else if (action === 'remove-account') openDialog('confirm-remove', { id: target.dataset.id });
    else if (action === 'confirm-remove') { await call('removeAccount', target.dataset.id); state.accounts = state.accounts.filter(a => a.id !== target.dataset.id); if (state.account?.id === target.dataset.id) { state.account = null; state.files.remote = []; state.generations.remote++; } state.dialog = null; render(); toast('Saved account removed. Your files are untouched.'); }
    else if (action === 'theme') { state.theme = state.theme === 'light' ? 'dark' : 'light'; localStorage.setItem('jsi-theme', state.theme); applyAppearance(); }
    else if (action === 'refresh') await Promise.all([load('local'), load('remote')]);
    else if (action.startsWith('refresh-')) await load(action.slice(8));
    else if (action.startsWith('up-')) { const side = action.slice(3); await navigate(side, parent(side)); }
    else if (action.startsWith('mkdir-')) openDialog('mkdir', { side: action.slice(6) });
    else if (action.startsWith('path-')) openDialog('path', { side: action.slice(5) });
    else if (action === 'choose-folder') { const folder = await call('chooseFolder'); if (folder) await navigate('local', folder); }
    else if (action === 'pick-account-folder') { const folder = await call('chooseFolder'); if (folder) $('#connection-form [name="root"]').value = folder; }
    else if (action === 'open-file' || action === 'file-options') { const side = target.dataset.side, source = state.listedLocations[side]; if (state.loading[side] || !source) return; const file = state.files[side].find(f => f.name === target.dataset.name); if (!file) return; if (file.isDirectory && action === 'open-file') await navigate(side, join(side, source.path, file.name)); else openDialog('file', { file, side, location: { ...source } }); }
    else if (action === 'rename-file' || action === 'delete-file') { if (!state.busy) { const { file, side, location, returnFocus } = state.dialog; openDialog(action === 'rename-file' ? 'rename' : 'delete', { file, side, location, returnFocus }); } }
    else if (action === 'reveal-file') await call('reveal', target.dataset.path);
    else if (action === 'transfer-one') { const { side, file, location: source } = state.dialog; closeDialog(); await transfer(side, [file], source); }
    else if (action === 'upload' || action === 'download') await transfer(action === 'upload' ? 'local' : 'remote');
    else if (action === 'compare') { state.compare = !state.compare; render(); if (state.compare) toast('Comparing names, types and sizes. Same size does not verify identical content.'); }
    else if (action === 'toggle-view') { state.view = state.view === 'list' ? 'grid' : 'list'; render(); }
    else if (action.startsWith('sort-')) { const side = target.dataset.side, key = action.slice(5), sort = state.sorts[side]; state.sorts[side] = { key, direction: sort.key === key ? -sort.direction : key === 'name' ? 1 : -1 }; renderPaneOnly(side); }
    else if (action === 'transfer-tab') { state.transferTab = target.dataset.tab; refreshTransfers(); }
    else if (action === 'pause-queue' || action === 'clear-transfers' || action === 'retry-transfer' || action === 'cancel-transfer') { const control = action === 'pause-queue' ? state.transfers.paused ? 'resume' : 'pause' : action === 'clear-transfers' ? 'clear' : action === 'retry-transfer' ? 'retry' : 'cancel'; state.transfers = await call('transferControl', { action: control, id: target.dataset.id }); refreshTransfers(); if (control === 'pause') toast('Queue paused. The current transfer will finish; waiting transfers will stay queued.'); }
    else if (action === 'dismiss-toast') { state.toast = null; renderToast(); }
    else if (action === 'authorize') { state.busy = true; target.disabled = true; const values = formAccount(); const token = await call('authorize', values); if (JSON.stringify(values.config) !== JSON.stringify(formAccount().config)) throw new Error('Authorization settings changed while signing in. Authorize again.'); state.token = token; $('#oauth-note').textContent = 'Authorized. Finish with Test & connect.'; }
    else if (action === 'verify-host') { state.busy = true; target.disabled = true; const values = formAccount(); const scan = await call('scanHost', values); const current = formAccount(); if (values.config.host !== current.config.host || values.config.port !== current.config.port) throw new Error('Server address changed while scanning. Scan the current address again.'); state.hostScan = scan; $('#host-verification').innerHTML = `<div class="host-verification"><strong>Verify with your server owner</strong><p>These keys came from the network. Scanning alone does not prove the server’s identity.</p>${scan.fingerprints.map(f => `<code>${escape(f)}</code>`).join('')}${button('trust-host', 'I verified these fingerprints. Trust host.', 'shield-check', 'secondary')}</div>`; decorate(); }
    else if (action === 'trust-host') { await call('trustHost', state.hostScan.id); $('#host-verification').innerHTML = '<p class="success-text">Host fingerprints saved. You can now test & connect.</p>'; }
    else if (action === 'mount') {
      if (state.mounts.includes(state.account.id)) { await call('unmount', state.account.id); state.mounts = state.mounts.filter(id => id !== state.account.id); toast('Unmount requested. Wait for the volume to disappear before closing.'); }
      else { const result = await call('mount', { accountId: state.account.id, path: state.remotePath }); if (result) { state.mounts.push(state.account.id); toast(result.message); } }
      renderPaneOnly('remote');
    }
  } catch (error) { if (state.dialog) dialogError(error.message); else toast(error.message, true); }
  finally { if (['authorize', 'verify-host', 'connect'].includes(action)) { state.busy = false; if (target.isConnected) target.disabled = false; } }
});
document.addEventListener('submit', async event => {
  event.preventDefault(); if (state.busy) return;
  const form = event.target;
  state.busy = true; const submit = form.querySelector('[type="submit"]'); if (submit) submit.disabled = true;
  try {
    if (form.id === 'connection-form') { const account = await call('saveAccount', formAccount()); state.accounts.push(account); state.account = account; state.remotePath = ''; state.history.remote = { entries: [''], index: 0 }; state.sidebar = 'files'; state.dialog = null; state.connectionDrafts = {}; state.token = ''; state.hostScan = null; render(); await load('remote'); toast(`Connected to ${account.name}. ${account.remembered ? 'Account saved securely.' : 'Session-only account.'}`); }
    else if (form.id === 'bookmark-form') {
      if (state.bookmarks.length >= 100) throw new Error('You can save up to 100 bookmarks. Remove one before adding another.');
      const { side, location: source } = state.dialog, name = String(new FormData(form).get('value') || '').trim();
      if (!name || name.length > 80) throw new Error('Use a bookmark name between 1 and 80 characters.');
      if (state.bookmarks.some(mark => mark.side === side && mark.path === source.path && mark.accountId === source.accountId)) throw new Error('This folder is already bookmarked.');
      state.bookmarks.push({ id: crypto.randomUUID(), name, side, path: source.path, ...(side === 'remote' ? { accountId: source.accountId } : {}) });
      saveBookmarks(); closeDialog(); toast('Folder saved in Bookmarks.');
    }
    else if (form.id === 'pattern-form') { const { side } = state.dialog, pattern = String(new FormData(form).get('value') || ''); state.selected[side] = new Set(visibleFiles(side).filter(file => matchesGlob(file.name, pattern)).map(file => file.name)); closeDialog(); renderPaneOnly(side); toast(`${state.selected[side].size} matching names selected.`); }
    else if (form.id === 'rename-bookmark-form') { const name = String(new FormData(form).get('value') || '').trim(); if (!name || name.length > 80) throw new Error('Use 1–80 characters.'); state.bookmarks = state.bookmarks.map(mark => mark.id === state.dialog.id ? { ...mark, name } : mark); saveBookmarks(); closeDialog(); render(); }
    else if (form.id === 'rename-account-form') { const account = await call('renameAccount', { id: state.dialog.id, name: String(new FormData(form).get('value') || '') }); state.accounts = state.accounts.map(item => item.id === account.id ? account : item); if (state.account?.id === account.id) state.account = account; closeDialog(); render(); toast('Connection name updated.'); }
    else if (form.id === 'rename-form' || form.id === 'delete-form') {
      const { type, side, file, location: fileLocation } = state.dialog;
      const newName = new FormData(form).get('value');
      document.querySelectorAll('.modal button,.modal input').forEach(el => el.disabled = true);
      await call(type, { location: fileLocation, name: file.name, ...(type === 'rename' ? { newName } : {}) });
      closeDialog(); await Promise.all([load('local'), load('remote')]);
      toast(`${type === 'rename' ? 'Item renamed.' : 'Item permanently deleted.'}${demo ? ' Sample files only.' : ''}`);
      $(`[data-pane="${side}"] .file-list`)?.focus();
    }
    else if (form.id === 'simple-form') { const value = new FormData(form).get('value'), { type, side } = state.dialog; if (type === 'mkdir') { await call('mkdir', { location: location(side), name: value }); closeDialog(); await load(side); toast('Folder created.'); } else { closeDialog(); await navigate(side, value); } }
  } catch (error) { dialogError(error.message); }
  finally { state.busy = false; if (submit?.isConnected) { submit.disabled = false; if (form.id === 'rename-form' || form.id === 'delete-form') document.querySelectorAll('.modal button,.modal input').forEach(el => el.disabled = false); } }
});
document.addEventListener('input', event => {
  if (event.target.id === 'palette-search') { const query = event.target.value.toLowerCase(); document.querySelectorAll('.palette-item').forEach(control => control.hidden = !control.textContent.toLowerCase().includes(query)); }
  if (['connection-search', 'bookmark-search'].includes(event.target.id)) { const id = event.target.id, cursor = event.target.selectionStart; state[id === 'connection-search' ? 'connectionQuery' : 'bookmarkQuery'] = event.target.value; render(); const input = $('#' + id); input.focus(); input.setSelectionRange(cursor, cursor); }
  if (event.target.id === 'transfer-search') { state.transferQuery = event.target.value; const cursor = event.target.selectionStart; refreshTransfers(); $('#transfer-search').focus(); $('#transfer-search').setSelectionRange(cursor, cursor); }
  if (event.target.id === 'search') { state.query = event.target.value; state.selected.local.clear(); state.selected.remote.clear(); renderPaneOnly('remote'); renderPaneOnly('local'); }
  if (event.target.id === 'provider-search') { const query = event.target.value.toLowerCase(); document.querySelectorAll('.provider-option').forEach(option => option.hidden = !option.textContent.toLowerCase().includes(query)); }
  if (event.target.closest('#connection-form') && ['host', 'port'].includes(event.target.name)) { state.hostScan = null; const verification = $('#host-verification'); if (verification) verification.textContent = 'Address changed. Scan and verify this server before connecting.'; }
  if (event.target.closest('#connection-form') && ['client_id', 'client_secret', 'drive_id', 'drive_type'].includes(event.target.name)) { state.token = ''; const note = $('#oauth-note'); if (note) note.textContent = 'Authorization settings changed. Authorize in your browser again.'; }
});
document.addEventListener('change', event => {
  const el = event.target;
  if (el.id === 'density-select') { state.density = el.value === 'compact' ? 'compact' : 'comfortable'; localStorage.setItem('jss-density', state.density); applyAppearance(); }
  else if (el.id === 'large-text') { state.largeText = el.checked; localStorage.setItem('jss-large-text', String(el.checked)); applyAppearance(); }
  else if (el.id === 'search-scope') { state.searchScope = el.value; state.selected.local.clear(); state.selected.remote.clear(); renderPaneOnly('local'); renderPaneOnly('remote'); }
  else if (el.id === 'file-type') { state.fileType = el.value; state.selected.local.clear(); state.selected.remote.clear(); renderPaneOnly('remote'); renderPaneOnly('local'); }
  else if (el.dataset.select) { const side = el.dataset.select; el.checked ? state.selected[side].add(el.dataset.name) : state.selected[side].delete(el.dataset.name); state.activePane = side; renderPaneOnly(side); }
  else if (el.dataset.selectAll) { const side = el.dataset.selectAll; state.selected[side] = el.checked ? new Set(visibleFiles(side).map(f => f.name)) : new Set(); state.activePane = side; renderPaneOnly(side); }
  else if (el.id === 'hidden-toggle') { state.showHidden = el.checked; state.selected.local.clear(); state.selected.remote.clear(); localStorage.setItem('jsi-hidden', String(el.checked)); renderPaneOnly('remote'); renderPaneOnly('local'); }
  else if (el.id === 'theme-select') { state.theme = el.value === 'dark' ? 'dark' : 'light'; localStorage.setItem('jsi-theme', state.theme); applyAppearance(); }
  else if (el.id === 'color-theme-select' && Object.hasOwn(colorThemes, el.value)) { state.colorTheme = el.value; localStorage.setItem('jsi-color-theme', state.colorTheme); applyAppearance(); }
});
document.addEventListener('focusin', event => { const pane = event.target.closest('[data-pane]'); if (pane) state.activePane = pane.dataset.pane; });
document.addEventListener('keydown', event => {
  if (state.busy) return;
  const editing = event.target.matches('input,textarea,select');
  if (event.key === 'Escape' && state.dialog && !state.busy) { event.preventDefault(); closeDialog(); return; }
  if (event.key === 'Tab' && state.dialog) { const focusable = [...document.querySelectorAll('.modal button:not([disabled]),.modal input:not([disabled]),.modal select,.modal [tabindex="0"]')].filter(el => el.getClientRects().length); const first = focusable[0], last = focusable.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } }
  if ((event.metaKey || event.ctrlKey) && !state.dialog) {
    if (event.key.toLowerCase() === 'k') { event.preventDefault(); openDialog('palette'); }
    else if (event.key.toLowerCase() === 'l') { event.preventDefault(); if (state.sidebar !== 'files') { state.sidebar = 'files'; render(); } openDialog('path', { side: state.activePane === 'remote' && !state.account ? 'local' : state.activePane }); }
    else if (event.key.toLowerCase() === 'f') { event.preventDefault(); if (state.sidebar !== 'files') { state.sidebar = 'files'; render(); } $('#search').focus(); }
    else if (event.key.toLowerCase() === 'n') { event.preventDefault(); openDialog('connection'); }
    else if (event.key.toLowerCase() === 'r') { event.preventDefault(); Promise.all([load('remote'), load('local')]); }
    else if (event.key.toLowerCase() === 'a' && !editing) { event.preventDefault(); const side = state.activePane; state.selected[side] = new Set(visibleFiles(side).map(f => f.name)); renderPaneOnly(side); }
  }
  if (!editing && !state.dialog && event.key === ' ') { const row = event.target.closest('[data-file]'); if (row) { event.preventDefault(); const side = row.dataset.side, name = row.dataset.file; state.selected[side].has(name) ? state.selected[side].delete(name) : state.selected[side].add(name); renderPaneOnly(side); [...document.querySelectorAll(`[data-side="${side}"][data-file]`)].find(el => el.dataset.file === name)?.focus(); } }
});
document.addEventListener('dragstart', event => { const row = event.target.closest('[data-file]'); if (!row) return; const side = row.dataset.side; if (state.loading[side] || !state.listedLocations[side]) { event.preventDefault(); return; } const selected = state.selected[side].has(row.dataset.file) ? [...state.selected[side]] : [row.dataset.file]; state.drag = { side, source: { ...state.listedLocations[side] }, files: state.files[side].filter(f => selected.includes(f.name)) }; event.dataTransfer.setData('application/x-just-server-it', JSON.stringify({ side, names: selected })); event.dataTransfer.effectAllowed = 'copy'; });
document.addEventListener('dragover', event => { const area = event.target.closest('[data-drop]'); if (!area) return; if (state.drag?.side === area.dataset.drop) return; event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; area.classList.add('drag-over'); });
document.addEventListener('dragleave', event => { const area = event.target.closest('[data-drop]'); if (area && !area.contains(event.relatedTarget)) area.classList.remove('drag-over'); });
document.addEventListener('dragend', () => { state.drag = null; document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over')); });
document.addEventListener('drop', async event => {
  const area = event.target.closest('[data-drop]'); if (!area) return; event.preventDefault(); area.classList.remove('drag-over');
  if (state.busy) return;
  const destination = { ...location(area.dataset.drop) };
  try {
    if (destination.side === 'remote' && !destination.accountId) throw new Error('Connect to storage before dropping files.');
    if (state.drag && state.drag.side !== area.dataset.drop) await transfer(state.drag.side, state.drag.files, state.drag.source, destination);
    else if (event.dataTransfer.files.length && area.dataset.drop === 'remote') {
      if (demo) throw new Error('External files are supported in the desktop app. Use the sample files in this preview.');
      const entries = [...event.dataTransfer.files].map(file => { const parts = api.pathForFile(file).split(state.platform === 'win32' ? '\\' : '/'); const name = parts.pop(); return { name, path: parts.join(state.platform === 'win32' ? '\\' : '/') || '/' }; });
      if (new Set(entries.map(entry => entry.path)).size !== 1) throw new Error('Drop files from one folder at a time so their destination can be reviewed.');
      const source = { side: 'local', path: entries[0].path }, names = new Set(entries.map(entry => entry.name));
      const files = (await call('list', source)).filter(file => names.has(file.name));
      if (files.length !== names.size) throw new Error('Some dropped files are no longer available. Try again.');
      await transfer('local', files, source, destination);
    }
  } catch (error) { toast(error.message, true); }
  finally { state.drag = null; }
});
api.onTransfers(data => { const previous = state.transfers.jobs.filter(j => j.state === 'completed').length; state.transfers = data; refreshTransfers(); if (data.jobs.filter(j => j.state === 'completed').length > previous) Promise.all([load('remote'), load('local')]); });
api.onMounts?.(mounts => { state.mounts = mounts; renderPaneOnly('remote'); });
async function init() {
  try { Object.assign(state, await call('bootstrap')); state.history.local = { entries: [state.localPath], index: 0 }; if (demo) state.account = state.accounts[0]; render(); await Promise.all([load('local'), load('remote')]); if (!demo && state.accounts.length) openDialog('startup'); }
  catch (error) { $('#app').innerHTML = `<div class="startup-error"><h1>JUST SERVER SERVICE</h1><p>${escape(error.message)}</p><p>Please close and reopen the app. Your saved files have not been changed.</p></div>`; }
}
init();

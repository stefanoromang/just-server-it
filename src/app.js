import { createIcons, ArrowLeftRight, Terminal, Server, Globe, Box, Triangle, Boxes, Cloud, Archive, Layers, Network, Folder, LayoutPanelLeft, ArrowDownUp, Plus, Ellipsis, ShieldCheck, Settings2, CircleHelp, ChevronRight, LockKeyhole, Moon, Sun, PanelsTopLeft, Search, Columns2, LayoutGrid, List, RefreshCw, ArrowRight, ArrowLeft, MousePointer2, ArrowUp, ArrowDown, Laptop, FolderOpen, FolderPlus, ArrowDownToLine, Download, CloudUpload, Image, FileArchive, FileText, Figma, FileCode2, File, HardDrive, SearchX, CircleAlert, CircleCheck, X, Plug, ExternalLink, Fingerprint, Check, Trash2, RotateCcw, ListX, Pause, Play } from 'lucide';
import { demoApi } from './demo.js';
import './style.css';

const demo = !window.serverIt;
const icons = { ArrowLeftRight, Terminal, Server, Globe, Box, Triangle, Boxes, Cloud, Archive, Layers, Network, Folder, LayoutPanelLeft, ArrowDownUp, Plus, Ellipsis, ShieldCheck, Settings2, CircleHelp, ChevronRight, LockKeyhole, Moon, Sun, PanelsTopLeft, Search, Columns2, LayoutGrid, List, RefreshCw, ArrowRight, ArrowLeft, MousePointer2, ArrowUp, ArrowDown, Laptop, FolderOpen, FolderPlus, ArrowDownToLine, Download, CloudUpload, Image, FileArchive, FileText, Figma, FileCode2, File, HardDrive, SearchX, CircleAlert, CircleCheck, X, Plug, ExternalLink, Fingerprint, Check, Trash2, RotateCcw, ListX, Pause, Play };
const api = window.serverIt || demoApi;
const state = { providers: [], accounts: [], account: null, home: '', platform: 'darwin', engine: null, secureStorage: false, vaultError: null, localPath: '', remotePath: '', files: { local: [], remote: [] }, selected: { local: new Set(), remote: new Set() }, loading: { local: false, remote: false }, errors: { local: '', remote: '' }, generations: { local: 0, remote: 0 }, transfers: { jobs: [], paused: false }, query: '', showHidden: localStorage.getItem('jsi-hidden') === 'true', theme: localStorage.getItem('jsi-theme') || 'light', compare: false, sort: 'name', view: 'list', activePane: 'local', dialog: null, provider: 'sftp', token: '', hostScan: null, busy: false, transferTab: 'all', mounts: [], sidebar: 'files', drag: null, toast: null, updates: null, version: '0.1.0' };
const $ = selector => document.querySelector(selector);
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
function render() {
  document.documentElement.dataset.theme = state.theme;
  $('#app').innerHTML = `<aside class="sidebar">
    <a class="brand" href="#" data-action="workspace" aria-label="JUST SERVER IT workspace"><span class="brand-mark">${icon('arrow-left-right', 23)}</span><span>JUST<br>SERVER IT<span class="brand-period">.</span></span></a>
    <div class="workspace-label">YOUR WORKSPACE</div>
    <nav aria-label="Main navigation">${button('workspace', 'All files', 'layout-panel-left', `nav-item ${state.sidebar === 'files' ? 'active' : ''}`)}${button('activity', 'Transfers', 'arrow-down-up', `nav-item ${state.sidebar === 'transfers' ? 'active' : ''}`)}<div class="nav-divider"></div><div class="section-label"><span>CONNECTIONS</span>${iconButton('new-connection', 'Add connection', 'plus')}</div>
    <div id="connections">${state.accounts.length ? state.accounts.map(a => `<div class="connection-row ${state.account?.id === a.id ? 'selected' : ''}"><button type="button" class="connection" data-action="connect" data-id="${a.id}" title="${escape(a.host || a.protocol)}">${serviceIcon(a.provider)}<span>${escape(a.name)}<small>${escape(a.protocol)}</small></span>${state.account?.id === a.id ? '<span class="online-dot" aria-label="Connected"></span>' : ''}</button>${iconButton('account-options', `Manage ${escape(a.name)}`, 'ellipsis', `data-id="${a.id}"`)}</div>`).join('') : '<p class="sidebar-empty">Your saved connections<br>will feel at home here.</p>'}</div>
    ${button('new-connection', 'Add connection', 'plus', 'add-connection')}${button('import-profile', 'Import a profile', 'arrow-down-to-line', 'add-connection import-profile')}
    </nav>
    <div class="sidebar-bottom"><div class="privacy-note">${icon('shield-check', 18)}<span>Your files stay yours.<small>No account. No middleman.</small></span></div>${button('settings', 'Preferences', 'settings-2', 'nav-item')}${button('help', 'Help & shortcuts', 'circle-help', 'nav-item')}<div class="creator"><span class="avatar">SG</span><span>Made by<small>Stefano Roman Guness</small></span></div></div>
  </aside>
  <main class="main">
    <header class="topbar"><div class="breadcrumb">Workspace ${icon('chevron-right', 14)} <span>${state.sidebar === 'transfers' ? 'Transfers' : 'All files'}</span></div><div class="topbar-right">${demo ? '<span class="preview-badge">Interactive preview · sample files</span>' : `<span class="private-badge">${icon('lock-keyhole', 13)} Local & private</span>`}${iconButton('theme', `Switch to ${state.theme === 'light' ? 'dark' : 'light'} mode`, state.theme === 'light' ? 'moon' : 'sun')}</div></header>
    <div class="workspace-main"><section class="workspace-heading"><div><div class="eyebrow">A LITTLE LESS COMPLICATED.</div><h1>All your files. <span>One place.</span></h1><p>Your servers, your clouds, and your computer. Working together.</p></div>${button('new-connection', 'New connection', 'plus', 'primary')}</section>
    ${!state.engine && !demo ? '<div class="banner warning" role="alert">Transfer engine not found. Run <code>npm run setup:engine</code> in the project folder, then reopen the app.</div>' : ''}${state.vaultError ? `<div class="banner warning" role="alert">${escape(state.vaultError)} Your saved vault has not been changed.</div>` : ''}
    <section class="workspace-tools" aria-label="File tools"><div class="workspace-title">${icon('panels-top-left', 17)}<strong>File workspace</strong><span class="pill">${state.account ? 'Connected' : 'Ready to connect'}</span></div><div class="tools-right"><label class="search">${icon('search', 16)}<input id="search" type="search" placeholder="Find a file…" aria-label="Filter files in both panes" value="${escape(state.query)}"><kbd>⌘ F</kbd></label>${iconButton('compare', state.compare ? 'Stop comparing folders' : 'Compare folders by name and size', 'columns-2', `aria-pressed="${state.compare}" ${!state.account ? 'disabled' : ''}`)}${iconButton('toggle-view', 'Toggle grid view', state.view === 'list' ? 'layout-grid' : 'list', `aria-pressed="${state.view === 'grid'}"`)}${iconButton('refresh', 'Refresh both panes', 'refresh-cw')}</div></section>
    <section class="file-workspace" aria-label="Two-pane file browser">${renderPane('remote')}<div class="transfer-bridge"><span></span>${iconButton('download', 'Download selected remote files', 'arrow-right', !state.account || !state.selected.remote.size ? 'disabled' : '')}${iconButton('upload', 'Upload selected local files', 'arrow-left', !state.account || !state.selected.local.size ? 'disabled' : '')}<span></span></div>${renderPane('local')}</section>
    <div class="workspace-hint"><span>${icon('mouse-pointer-2', 14)} Drag files between panes, or select files and use the arrows.</span><span>${icon('shield-check', 14)} Originals stay safe. Transfers copy, never move.</span></div>
    <section id="transfer-panel" class="transfer-panel">${renderTransfers()}</section>
    <footer class="footer"><span><span class="status-dot"></span>${demo ? 'Browser preview · no server connection' : state.engine ? 'All systems ready' : 'Engine setup required'}</span><span>${state.accounts.length} connection${state.accounts.length !== 1 ? 's' : ''}<span class="footer-separator">·</span>JUST SERVER IT <span class="version">v${escape(state.version)}</span></span></footer>
    </div>
  </main><div id="modal-root"></div>`;
  decorate();
  if (state.dialog) renderDialog();
}
function visibleFiles(side) {
  return state.files[side].filter(f => (state.showHidden || !f.name.startsWith('.')) && f.name.toLowerCase().includes(state.query.toLowerCase())).sort((a, b) => Number(b.isDirectory) - Number(a.isDirectory) || (state.sort === 'size' ? b.size - a.size : state.sort === 'modified' ? new Date(b.modified) - new Date(a.modified) : a.name.localeCompare(b.name, undefined, { numeric: true })));
}
function renderPane(side) {
  const remote = side === 'remote', account = state.account;
  const files = visibleFiles(side), current = remote ? state.remotePath : state.localPath;
  const title = remote ? account?.name || 'Your remote storage' : 'This computer';
  const subtitle = remote ? account ? `${account.protocol}${account.username ? ` · ${account.username}` : ''}${account.host ? `@${account.host.replace(/^https?:\/\//, '').replace(/\/$/, '')}` : ''}` : 'A world of storage, one connection away' : `${state.platform === 'darwin' ? 'Mac' : state.platform === 'win32' ? 'Windows' : 'Linux'} · Local files`;
  const selected = state.selected[side];
  return `<article class="file-pane ${state.view === 'grid' ? 'grid-view' : ''}" data-pane="${side}" aria-label="${remote ? 'Remote storage' : 'Local files'}"><div class="pane-heading"><div class="pane-title-icon ${remote ? 'remote-icon' : ''}">${icon(remote ? account ? providerFor(account.provider).icon : 'cloud' : 'laptop', 21)}</div><div class="pane-title"><h2>${escape(title)}</h2><p title="${escape(subtitle)}">${escape(subtitle)}</p></div>${remote ? `<span class="connection-status">${account ? '<span class="online-dot"></span>Connected' : 'Not connected'}</span>` : iconButton('choose-folder', 'Choose local folder', 'folder-open')}</div>
    <div class="pathbar">${iconButton(`up-${side}`, `Go up in ${side} pane`, 'arrow-up', remote && (!account || !current) ? 'disabled' : '')}<button type="button" class="path" data-action="path-${side}" title="${escape(current || '/')}" ${remote && !account ? 'disabled' : ''}>${icon('folder', 14)}<span>${remote ? account ? [account.root, current].filter(Boolean).join(' / ') || '/' : 'Not connected' : current === state.home ? 'Home' : current.replace(state.home, '~')}</span></button>${iconButton(`mkdir-${side}`, `New folder in ${side} pane`, 'folder-plus', remote && !account ? 'disabled' : '')}${iconButton(`refresh-${side}`, `Refresh ${side} pane`, 'refresh-cw', remote && !account ? 'disabled' : '')}</div>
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
  return `<div class="welcome"><span class="welcome-art">${icon('cloud', 45)}<span>${icon('plus', 16)}</span></span><h3>Your next connection<br>starts here.</h3><p>Bring your favorite cloud or server.<br>We’ll make it feel like a local folder.</p><div class="provider-minis">${['sftp', 's3', 'drive', 'dropbox'].map(id => `<button type="button" data-action="new-provider" data-id="${id}" aria-label="Connect ${providerFor(id).name}" title="${providerFor(id).name}">${serviceIcon(id)}</button>`).join('')}<span>+10</span></div>${button('new-connection', 'Connect your storage', 'plus', 'primary')}<small>${icon('lock-keyhole', 12)} Credentials stay on this computer</small></div>`;
}
function renderTransfers() {
  const jobs = state.transfers.jobs;
  const active = jobs.filter(j => ['queued', 'running'].includes(j.state));
  const filtered = state.transferTab === 'active' ? active : state.transferTab === 'completed' ? jobs.filter(j => j.state === 'completed') : jobs;
  return `<div class="transfer-heading"><div class="transfer-heading-left"><h2>${icon('arrow-down-up', 17)} Transfers ${jobs.length ? `<span class="count">${jobs.length}</span>` : ''}</h2><div class="transfer-tabs" role="group" aria-label="Filter transfers">${['all', 'active', 'completed'].map(tab => `<button type="button" data-action="transfer-tab" data-tab="${tab}" aria-pressed="${state.transferTab === tab}">${tab === 'all' ? 'All' : tab === 'active' ? 'In progress' : 'Completed'}</button>`).join('')}</div></div><div class="transfer-controls">${button('pause-queue', state.transfers.paused ? 'Resume queue' : 'Pause queue', state.transfers.paused ? 'play' : 'pause', 'text-button')}${iconButton('clear-transfers', 'Clear finished transfers', 'list-x', !jobs.length ? 'disabled' : '')}</div></div><div class="transfer-content" aria-live="polite">${filtered.length ? `<div class="transfer-list">${[...filtered].reverse().map(job => `<div class="transfer-row"><span class="transfer-direction ${job.state === 'failed' ? 'failed' : ''}">${icon(job.state === 'completed' ? 'check' : job.state === 'failed' ? 'circle-alert' : job.source.side === 'local' ? 'arrow-up' : 'arrow-down', 18)}</span><div class="transfer-file"><strong>${escape(job.name)}</strong><span>${job.source.side === 'local' ? 'This computer → Remote storage' : 'Remote storage → This computer'}${job.error ? ` · ${escape(job.error)}` : ''}</span></div><div class="transfer-progress"><span>${job.state === 'running' ? `${bytes(job.bytes)} / ${bytes(job.total)}` : job.state === 'completed' ? bytes(job.bytes) : job.state}${job.speed ? ` · ${bytes(job.speed)}/s` : ''}</span><progress max="${job.total || 1}" value="${job.state === 'completed' ? job.total || 1 : job.bytes}" aria-label="${escape(job.name)} progress"></progress></div><span class="job-status ${job.state}">${job.state === 'completed' ? 'Complete' : job.state === 'running' ? 'Transferring' : job.state === 'queued' ? 'In queue' : job.state === 'failed' ? 'Needs attention' : 'Cancelled'}</span>${['queued', 'running'].includes(job.state) ? iconButton('cancel-transfer', `Cancel ${escape(job.name)}`, 'x', `data-id="${job.id}"`) : ['failed', 'cancelled'].includes(job.state) ? iconButton('retry-transfer', `Retry ${escape(job.name)}`, 'rotate-ccw', `data-id="${job.id}"`) : '<span class="job-end"></span>'}</div>`).join('')}</div>` : `<div class="transfers-empty"><span class="transfer-empty-icon">${icon('arrow-down-up', 23)}</span><div><strong>${state.transferTab === 'all' ? 'Nothing in transit. Everything in place.' : state.transferTab === 'active' ? 'No files in transit.' : 'No completed transfers yet.'}</strong><p>Your transfers appear here, with progress you can actually follow.</p></div><span class="transfer-tip">Ready when you are.</span></div>`}</div>`;
}
async function load(side) {
  if (side === 'remote' && !state.account) { state.files.remote = []; return; }
  const generation = ++state.generations[side];
  state.loading[side] = true; state.errors[side] = '';
  renderPaneOnly(side);
  try { const files = await call('list', location(side)); if (generation !== state.generations[side]) return; state.files[side] = files; state.selected[side].clear(); }
  catch (error) { if (generation !== state.generations[side]) return; state.errors[side] = error.message; state.files[side] = []; }
  finally { if (generation === state.generations[side]) { state.loading[side] = false; renderPaneOnly(side); } }
}
function renderPaneOnly(side) { const pane = $(`[data-pane="${side}"]`); if (pane) { pane.outerHTML = renderPane(side); decorate(); updateArrows(); } }
function updateArrows() { const download = $('[data-action="download"]'), upload = $('[data-action="upload"]'); if (download) download.disabled = !state.account || !state.selected.remote.size; if (upload) upload.disabled = !state.account || !state.selected.local.size; }
async function navigate(side, target) { state[side === 'local' ? 'localPath' : 'remotePath'] = target; state.activePane = side; await load(side); }
async function connect(id) {
  state.busy = true;
  try {
    toast('Connecting…');
    const account = await call('connect', id);
    state.account = account; state.remotePath = ''; state.files.remote = []; state.selected.remote.clear(); state.dialog = null; state.sidebar = 'files'; render(); await load('remote'); toast(`Connected to ${account.name}${demo ? ' · sample files' : ''}.`);
  } finally { state.busy = false; }
}
function openDialog(type, data = {}) { const returnFocus = state.dialog?.returnFocus || document.activeElement; state.dialog = { type, returnFocus, ...data }; state.token = ''; state.hostScan = null; renderDialog(); }
function closeDialog() { const returnFocus = state.dialog?.returnFocus; state.dialog = null; state.token = ''; state.hostScan = null; $('#modal-root').innerHTML = ''; document.querySelectorAll('.main,.sidebar').forEach(el => el.inert = false); (returnFocus?.isConnected ? returnFocus : $('[data-action="new-connection"]'))?.focus(); }
function dialogShell(title, content, cls = '', footer = '') { return `<dialog open class="modal ${cls}" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-heading"><div><div class="eyebrow">JUST SERVER IT</div><h2 id="dialog-title">${title}</h2></div>${iconButton('close-dialog', 'Close dialog', 'x')}</div>${content}${footer}<div id="dialog-error" class="dialog-error" role="alert" tabindex="-1"></div></dialog>`; }
function renderDialog() {
  const d = state.dialog; if (!d) return;
  let html = '';
  if (d.type === 'connection') {
    const provider = providerFor(state.provider);
    html = dialogShell('Make yourself connected.', `<p class="modal-intro">Pick a service. Add your details. You’re right at home.</p>${demo ? '<div class="banner warning">Preview only. Please don’t enter real passwords here.</div>' : ''}<div class="connection-builder"><div class="provider-list" role="group" aria-label="Storage services">${state.providers.map(p => `<button type="button" data-action="select-provider" data-id="${p.id}" class="provider-option ${p.id === provider.id ? 'active' : ''}" aria-pressed="${p.id === provider.id}">${serviceIcon(p.id)}<span>${escape(p.name)}</span>${p.id === provider.id ? icon('check', 15) : ''}</button>`).join('')}</div><form id="connection-form" class="connection-form"><div class="selected-provider">${serviceIcon(provider.id)}<div><h3>${escape(provider.name)}</h3><p>${escape(provider.description || 'Connect from the desktop app')}</p></div></div><label>Connection name<input name="name" required maxlength="80" placeholder="e.g. My studio server" autocomplete="off"></label>${provider.fields.map(f => `<label class="${f.type === 'checkbox' ? 'checkbox-label' : ''}">${f.type === 'checkbox' ? `<input name="${f.key}" type="checkbox">${escape(f.label)}` : `${escape(f.label)}${f.required ? '<span class="required">*</span>' : ''}<input name="${f.key}" type="${f.type}" placeholder="${escape(f.placeholder || '')}" ${f.required ? 'required' : ''} ${f.type === 'password' ? 'autocomplete="new-password"' : 'autocomplete="off"'} ${f.type === 'number' ? 'min="1" max="65535"' : ''} value="${escape(provider.defaults?.[f.key] || '')}">`}</label>`).join('')}${provider.id !== 'local' ? '<label>Starting folder / bucket (optional)<input name="root" placeholder="e.g. my-bucket or home/stefano" autocomplete="off"></label>' : button('pick-account-folder', 'Choose folder…', 'folder-open', 'secondary')}${provider.oauth ? `${button('authorize', 'Authorize in browser', 'external-link', 'secondary', demo ? 'disabled' : '')}<p class="form-note" id="oauth-note">No password needed. The service opens securely in your browser.${provider.id === 'onedrive' ? ' OneDrive also needs its drive ID from Microsoft Graph.' : ''}</p>` : ''}${provider.id === 'sftp' ? `${button('verify-host', 'Verify SSH host fingerprint', 'fingerprint', 'secondary', demo ? 'disabled' : '')}<div id="host-verification"></div><p class="form-note">Verify this fingerprint with your server owner. Changed host keys are blocked.</p>` : ''}${provider.id === 'ftp' ? '<p class="form-note warning-text">Plain FTP sends credentials without encryption. Enable TLS or choose SFTP whenever possible.</p>' : ''}<label class="checkbox-label remember"><input type="checkbox" name="remember" ${state.secureStorage ? 'checked' : 'disabled'}>Remember this account on this computer</label><p class="form-note">${state.secureStorage ? 'Credentials are encrypted using your operating system’s secure storage.' : demo ? 'Browser previews do not save credentials.' : 'Secure storage is unavailable. This connection will last for this session only.'}</p><button type="submit" class="primary connect-submit" ${demo || !state.engine || state.vaultError ? 'disabled' : ''}>${icon('plug', 17)}<span>Test & connect</span></button></form></div>`, 'connection-modal');
  } else if (d.type === 'startup') {
    html = dialogShell('Where shall we connect?', `<p class="modal-intro">Welcome back. Choose a saved account, or start somewhere new.</p><div class="saved-accounts">${state.accounts.map(a => `<button type="button" data-action="connect" data-id="${a.id}">${serviceIcon(a.provider)}<span><strong>${escape(a.name)}</strong><small>${escape([a.username, a.host || a.protocol].filter(Boolean).join(' @ '))}</small></span>${icon('arrow-right', 18)}</button>`).join('')}</div><div class="modal-actions">${button('close-dialog', 'Not right now', null, 'secondary')}${button('new-connection', 'Use a different account', 'plus', 'primary')}</div>`);
  } else if (d.type === 'settings') {
    html = dialogShell('A workspace that feels like you.', `<div class="settings-content"><div class="setting"><div><strong>Appearance</strong><p>A little lighter, or a little darker.</p></div><select id="theme-select" aria-label="Appearance"><option value="light" ${state.theme === 'light' ? 'selected' : ''}>Light</option><option value="dark" ${state.theme === 'dark' ? 'selected' : ''}>Dark</option></select></div><div class="setting"><div><strong>Show hidden files</strong><p>Include files and folders starting with a dot.</p></div><input id="hidden-toggle" type="checkbox" aria-label="Show hidden files" ${state.showHidden ? 'checked' : ''}></div><div class="setting"><div><strong>Account security</strong><p>${state.secureStorage ? 'OS-protected encryption is available.' : 'Session-only connections. Secure storage is unavailable.'}</p></div>${icon('shield-check', 24)}</div><div class="setting"><div><strong>Transfer engine</strong><p>${escape(state.engine || 'Not installed')}</p></div>${icon(state.engine ? 'circle-check' : 'circle-alert', 24)}</div><div class="about"><span class="brand-mark">${icon('arrow-left-right', 25)}</span><h3>JUST SERVER IT.</h3><p>Created by <strong>Stefano Roman Guness</strong></p><small>Version 0.1.0 · Built on Electron and rclone.<br>Independent software. Not affiliated with Cyberduck or Mountain Duck.</small></div></div>`);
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
  if (d.type === 'settings') $('.settings-content .about').insertAdjacentHTML('beforebegin', `<div class="setting"><div><strong>Automatic updates</strong><p>Monday & Thursday · user-level only · signed releases</p><p id="update-status" role="status">${escape(state.updates?.message || (demo ? 'Available in the desktop app.' : 'Ready to check.'))}</p><div class="update-actions">${button('check-updates', 'Check now', 'refresh-cw', 'secondary', demo ? 'disabled' : '')}${state.updates?.status === 'ready' ? button('install-update', 'Restart & update', 'download', 'primary') : ''}</div></div>${icon('shield-check', 24)}</div>`);
  if (d.type === 'settings') $('.about small').firstChild.textContent = `Version ${state.version} · Built on Electron and rclone.`;
  document.querySelectorAll('.main,.sidebar').forEach(el => el.inert = true); decorate();
  queueMicrotask(() => { const input = d.type === 'rename' ? $('#rename-form input') : null; (input || (d.type === 'delete' ? $('#delete-form [data-action="close-dialog"]') : $('#modal-root input:not([type="checkbox"]), #modal-root button')))?.focus(); input?.select(); });
}
function formAccount() { const form = $('#connection-form'), values = new FormData(form), provider = providerFor(state.provider); const config = {}; for (const f of provider.fields) config[f.key] = f.type === 'checkbox' ? values.has(f.key) : String(values.get(f.key) || ''); return { provider: state.provider, name: String(values.get('name') || ''), root: String(values.get('root') || ''), config, remember: values.has('remember'), token: state.token }; }
function dialogError(message) { const el = $('#dialog-error'); if (el) { el.textContent = message; el.focus(); } else toast(message, true); }
async function transfer(side, files) {
  if (!state.account) { openDialog('connection'); return; }
  const selected = files || state.files[side].filter(f => state.selected[side].has(f.name));
  if (!selected.length) return;
  await call('transfer', { source: location(side), destination: location(side === 'local' ? 'remote' : 'local'), files: selected });
  state.selected[side].clear(); renderPaneOnly(side); toast(`${selected.length} item${selected.length === 1 ? '' : 's'} added to transfers.${demo ? ' Preview only.' : ''}`);
}
document.addEventListener('click', async event => {
  const target = event.target.closest('[data-action]'); if (!target) return;
  event.preventDefault(); const action = target.dataset.action;
  try {
    if (action === 'new-connection') openDialog('connection');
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
    else if (action === 'new-provider') { state.provider = target.dataset.id; openDialog('connection'); }
    else if (action === 'select-provider') { state.provider = target.dataset.id; state.token = ''; state.hostScan = null; renderDialog(); }
    else if (action === 'close-dialog') { if (!state.busy) closeDialog(); }
    else if (action === 'connect') { if (!state.busy) await connect(target.dataset.id); }
    else if (action === 'workspace') { state.sidebar = 'files'; render(); }
    else if (action === 'activity') { state.sidebar = 'transfers'; render(); $('#transfer-panel').scrollIntoView({ block: 'nearest' }); }
    else if (action === 'settings' || action === 'help') openDialog(action);
    else if (action === 'check-updates') { target.disabled = true; try { state.updates = await call('checkUpdates'); if (state.dialog?.type === 'settings') renderDialog(); } finally { if (target.isConnected) target.disabled = false; } }
    else if (action === 'install-update') await call('installUpdate');
    else if (action === 'account-options') openDialog('account', { id: target.dataset.id });
    else if (action === 'remove-account') openDialog('confirm-remove', { id: target.dataset.id });
    else if (action === 'confirm-remove') { await call('removeAccount', target.dataset.id); state.accounts = state.accounts.filter(a => a.id !== target.dataset.id); if (state.account?.id === target.dataset.id) { state.account = null; state.files.remote = []; state.generations.remote++; } state.dialog = null; render(); toast('Saved account removed. Your files are untouched.'); }
    else if (action === 'theme') { state.theme = state.theme === 'light' ? 'dark' : 'light'; localStorage.setItem('jsi-theme', state.theme); render(); }
    else if (action === 'refresh') await Promise.all([load('local'), load('remote')]);
    else if (action.startsWith('refresh-')) await load(action.slice(8));
    else if (action.startsWith('up-')) { const side = action.slice(3); await navigate(side, parent(side)); }
    else if (action.startsWith('mkdir-')) openDialog('mkdir', { side: action.slice(6) });
    else if (action.startsWith('path-')) openDialog('path', { side: action.slice(5) });
    else if (action === 'choose-folder') { const folder = await call('chooseFolder'); if (folder) await navigate('local', folder); }
    else if (action === 'pick-account-folder') { const folder = await call('chooseFolder'); if (folder) $('#connection-form [name="root"]').value = folder; }
    else if (action === 'open-file' || action === 'file-options') { const side = target.dataset.side, file = state.files[side].find(f => f.name === target.dataset.name); if (!file) return; if (file.isDirectory && action === 'open-file') await navigate(side, join(side, location(side).path, file.name)); else openDialog('file', { file, side, location: location(side) }); }
    else if (action === 'rename-file' || action === 'delete-file') { if (!state.busy) { const { file, side, location, returnFocus } = state.dialog; openDialog(action === 'rename-file' ? 'rename' : 'delete', { file, side, location, returnFocus }); } }
    else if (action === 'reveal-file') await call('reveal', target.dataset.path);
    else if (action === 'transfer-one') { const { side, file } = state.dialog; closeDialog(); await transfer(side, [file]); }
    else if (action === 'upload' || action === 'download') await transfer(action === 'upload' ? 'local' : 'remote');
    else if (action === 'compare') { state.compare = !state.compare; render(); if (state.compare) toast('Comparing names, types and sizes. Same size does not verify identical content.'); }
    else if (action === 'toggle-view') { state.view = state.view === 'list' ? 'grid' : 'list'; render(); }
    else if (action.startsWith('sort-')) { state.sort = action.slice(5); renderPaneOnly('remote'); renderPaneOnly('local'); }
    else if (action === 'transfer-tab') { state.transferTab = target.dataset.tab; $('#transfer-panel').innerHTML = renderTransfers(); decorate(); }
    else if (action === 'pause-queue' || action === 'clear-transfers' || action === 'retry-transfer' || action === 'cancel-transfer') { const control = action === 'pause-queue' ? state.transfers.paused ? 'resume' : 'pause' : action === 'clear-transfers' ? 'clear' : action === 'retry-transfer' ? 'retry' : 'cancel'; state.transfers = await call('transferControl', { action: control, id: target.dataset.id }); $('#transfer-panel').innerHTML = renderTransfers(); decorate(); if (control === 'pause') toast('Queue paused. The current transfer will finish; waiting transfers will stay queued.'); }
    else if (action === 'dismiss-toast') { state.toast = null; renderToast(); }
    else if (action === 'authorize') { if (state.busy) return; state.busy = true; target.disabled = true; const values = formAccount(); state.token = await call('authorize', values); $('#oauth-note').textContent = 'Authorized. Finish with Test & connect.'; }
    else if (action === 'verify-host') { if (state.busy) return; state.busy = true; target.disabled = true; const scan = await call('scanHost', formAccount()); state.hostScan = scan; $('#host-verification').innerHTML = `<div class="host-verification"><strong>Verify with your server owner</strong><p>These keys came from the network. Scanning alone does not prove the server’s identity.</p>${scan.fingerprints.map(f => `<code>${escape(f)}</code>`).join('')}${button('trust-host', 'I verified these fingerprints. Trust host.', 'shield-check', 'secondary')}</div>`; decorate(); }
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
    if (form.id === 'connection-form') { const account = await call('saveAccount', formAccount()); state.accounts.push(account); state.account = account; state.remotePath = ''; state.dialog = null; render(); await load('remote'); toast(`Connected to ${account.name}. ${account.remembered ? 'Account saved securely.' : 'Session-only account.'}`); }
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
document.addEventListener('input', event => { if (event.target.id === 'search') { state.query = event.target.value; renderPaneOnly('remote'); renderPaneOnly('local'); } });
document.addEventListener('change', event => {
  const el = event.target;
  if (el.dataset.select) { const side = el.dataset.select; el.checked ? state.selected[side].add(el.dataset.name) : state.selected[side].delete(el.dataset.name); state.activePane = side; renderPaneOnly(side); }
  else if (el.dataset.selectAll) { const side = el.dataset.selectAll; state.selected[side] = el.checked ? new Set(visibleFiles(side).map(f => f.name)) : new Set(); state.activePane = side; renderPaneOnly(side); }
  else if (el.id === 'hidden-toggle') { state.showHidden = el.checked; localStorage.setItem('jsi-hidden', String(el.checked)); renderPaneOnly('remote'); renderPaneOnly('local'); }
  else if (el.id === 'theme-select') { state.theme = el.value; localStorage.setItem('jsi-theme', state.theme); document.documentElement.dataset.theme = state.theme; }
});
document.addEventListener('focusin', event => { const pane = event.target.closest('[data-pane]'); if (pane) state.activePane = pane.dataset.pane; });
document.addEventListener('keydown', event => {
  const editing = event.target.matches('input,textarea,select');
  if (event.key === 'Escape' && state.dialog && !state.busy) { event.preventDefault(); closeDialog(); return; }
  if (event.key === 'Tab' && state.dialog) { const focusable = [...document.querySelectorAll('.modal button:not([disabled]),.modal input:not([disabled]),.modal select')]; const first = focusable[0], last = focusable.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } }
  if ((event.metaKey || event.ctrlKey) && !state.dialog) {
    if (event.key.toLowerCase() === 'f') { event.preventDefault(); $('#search').focus(); }
    else if (event.key.toLowerCase() === 'n') { event.preventDefault(); openDialog('connection'); }
    else if (event.key.toLowerCase() === 'r') { event.preventDefault(); Promise.all([load('remote'), load('local')]); }
    else if (event.key.toLowerCase() === 'a' && !editing) { event.preventDefault(); const side = state.activePane; state.selected[side] = new Set(visibleFiles(side).map(f => f.name)); renderPaneOnly(side); }
  }
  if (!editing && !state.dialog && event.key === ' ') { const row = event.target.closest('[data-file]'); if (row) { event.preventDefault(); const side = row.dataset.side, name = row.dataset.file; state.selected[side].has(name) ? state.selected[side].delete(name) : state.selected[side].add(name); renderPaneOnly(side); [...document.querySelectorAll(`[data-side="${side}"][data-file]`)].find(el => el.dataset.file === name)?.focus(); } }
});
document.addEventListener('dragstart', event => { const row = event.target.closest('[data-file]'); if (!row) return; const side = row.dataset.side; const selected = state.selected[side].has(row.dataset.file) ? [...state.selected[side]] : [row.dataset.file]; state.drag = { side, files: state.files[side].filter(f => selected.includes(f.name)) }; event.dataTransfer.setData('application/x-just-server-it', JSON.stringify({ side, names: selected })); event.dataTransfer.effectAllowed = 'copy'; });
document.addEventListener('dragover', event => { const area = event.target.closest('[data-drop]'); if (!area) return; if (state.drag?.side === area.dataset.drop) return; event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; area.classList.add('drag-over'); });
document.addEventListener('dragleave', event => { const area = event.target.closest('[data-drop]'); if (area && !area.contains(event.relatedTarget)) area.classList.remove('drag-over'); });
document.addEventListener('dragend', () => { state.drag = null; document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over')); });
document.addEventListener('drop', async event => {
  const area = event.target.closest('[data-drop]'); if (!area) return; event.preventDefault(); area.classList.remove('drag-over');
  try {
    if (state.drag && state.drag.side !== area.dataset.drop) await transfer(state.drag.side, state.drag.files);
    else if (event.dataTransfer.files.length && area.dataset.drop === 'remote') {
      if (demo) throw new Error('External files are supported in the desktop app. Use the sample files in this preview.');
      for (const file of event.dataTransfer.files) {
        const filePath = api.pathForFile(file); const separator = state.platform === 'win32' ? '\\' : '/'; const parts = filePath.split(separator); const name = parts.pop();
        const source = { side: 'local', path: parts.join(separator) || '/' };
        const listing = await call('list', source), entry = listing.find(f => f.name === name);
        if (entry) await call('transfer', { source, destination: location('remote'), files: [entry] });
      }
    }
  } catch (error) { toast(error.message, true); }
  finally { state.drag = null; }
});
api.onTransfers(data => { const previous = state.transfers.jobs.filter(j => j.state === 'completed').length; state.transfers = data; if ($('#transfer-panel')) { $('#transfer-panel').innerHTML = renderTransfers(); decorate(); } if (data.jobs.filter(j => j.state === 'completed').length > previous) Promise.all([load('remote'), load('local')]); });
api.onUpdates?.(data => { state.updates = data; const label = $('#update-status'); if (label) label.textContent = data.message; if (data.status === 'ready') { if (state.dialog?.type === 'settings') renderDialog(); toast(data.message); } });
async function init() {
  try { Object.assign(state, await call('bootstrap')); if (demo) state.account = state.accounts[0]; render(); await Promise.all([load('local'), load('remote')]); if (!demo && state.accounts.length) openDialog('startup'); }
  catch (error) { $('#app').innerHTML = `<div class="startup-error"><h1>JUST SERVER IT</h1><p>${escape(error.message)}</p><p>Please close and reopen the app. Your saved files have not been changed.</p></div>`; }
}
init();

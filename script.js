/* ==========================================================================
   SEM 7 Lab Workbench — Application Logic
   ========================================================================== */

(() => {
  'use strict';

  const DATA_URL = 'assets/data/experiments.json';

  const state = {
    experiments: { javascript: [], vlsi: [] },
    allExperiments: [],
    activeExpId: null, // null => Overview
    activeFilter: 'all', // 'all' | 'javascript' | 'vlsi' | 'ready'
    searchQuery: '',
    activeJsFileIndex: 0,
    activeVlsiFileIndex: 0,
    lightbox: {
      images: [],
      index: 0,
    },
    fileCache: new Map(),
  };

  // DOM References
  const el = {
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    mobileCloseBtn: document.getElementById('mobileCloseBtn'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    navOverviewBtn: document.getElementById('navOverviewBtn'),
    totalCountBadge: document.getElementById('totalCountBadge'),
    jsNavCount: document.getElementById('jsNavCount'),
    vlsiNavCount: document.getElementById('vlsiNavCount'),
    jsNavList: document.getElementById('jsNavList'),
    vlsiNavList: document.getElementById('vlsiNavList'),
    breadcrumbs: document.getElementById('breadcrumbs'),
    globalSearch: document.getElementById('globalSearch'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    mainContent: document.getElementById('mainContent'),
    lightbox: document.getElementById('lightbox'),
    lightboxBackdrop: document.getElementById('lightboxBackdrop'),
    lightboxTitle: document.getElementById('lightboxTitle'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxDownload: document.getElementById('lightboxDownload'),
    lightboxCloseBtn: document.getElementById('lightboxCloseBtn'),
    lightboxPrevBtn: document.getElementById('lightboxPrevBtn'),
    lightboxNextBtn: document.getElementById('lightboxNextBtn'),
    lightboxCounter: document.getElementById('lightboxCounter'),
    toastContainer: document.getElementById('toastContainer'),
  };

  // ========================================================================
  // Utilities
  // ========================================================================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function basename(path) {
    if (!path) return '';
    const parts = path.split('/');
    return parts[parts.length - 1];
  }

  function encodeAssetPath(path) {
    return path.split('/').map(encodeURIComponent).join('/');
  }

  function isExperimentEmpty(exp) {
    if (exp.subject === 'JavaScript') {
      return (!exp.htmlFiles || exp.htmlFiles.length === 0) && !exp.outputFile;
    }
    return (
      (!exp.images || exp.images.length === 0) &&
      (!exp.documents || exp.documents.length === 0) &&
      (!exp.files || exp.files.length === 0)
    );
  }

  function formatVlsiType(type) {
    if (type === 'ise_design') return 'Xilinx ISE';
    if (type === 'microwind') return 'Microwind';
    return type || 'VLSI';
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 2600);
  }

  async function fetchTextCached(path) {
    if (state.fileCache.has(path)) {
      return state.fileCache.get(path);
    }
    const res = await fetch(encodeAssetPath(path));
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} while loading ${path}`);
    }
    const text = await res.text();
    state.fileCache.set(path, text);
    return text;
  }

  // Lightweight syntax highlighter for HTML/JS/VHDL/Verilog
  function highlightCodeLine(line, ext) {
    let escaped = escapeHtml(line);
    if (!escaped) return ' ';

    if (ext === 'html' || ext === 'htm') {
      // Comments
      escaped = escaped.replace(/(&lt;!--.*?--&gt;)/g, '<span class="syn-comment">$1</span>');
      // Tags
      escaped = escaped.replace(
        /(&lt;\/?)([a-zA-Z0-9-]+)(.*?)(\/?&gt;)/g,
        (m, open, tag, attrs, close) => {
          const coloredAttrs = attrs.replace(
            /([a-zA-Z-:]+)(=)(&quot;.*?&quot;|&#39;.*?&#39;)/g,
            '<span class="syn-attr">$1</span>$2<span class="syn-str">$3</span>'
          );
          return `<span class="syn-tag">${open}${tag}</span>${coloredAttrs}<span class="syn-tag">${close}</span>`;
        }
      );
      return escaped;
    }

    // Comments (// or --)
    if (/^\s*(\/\/|--)/.test(escaped)) {
      return `<span class="syn-comment">${escaped}</span>`;
    }

    // Strings
    escaped = escaped.replace(/(&quot;.*?&quot;|&#39;.*?&#39;)/g, '<span class="syn-str">$1</span>');

    // Keywords (JS + VHDL + Verilog)
    const kwRegex = /\b(var|let|const|function|return|if|else|for|while|switch|case|break|default|new|try|catch|document|window|console|entity|architecture|port|in|out|std_logic_vector|std_logic|library|use|begin|end|process|when|others|is|of|module|endmodule|input|output|wire|reg|always|assign)\b/gi;
    escaped = escaped.replace(kwRegex, '<span class="syn-kw">$1</span>');

    return escaped;
  }

  function renderCodeTable(content, filename) {
    const ext = (filename.split('.').pop() || '').toLowerCase();
    const lines = content.replace(/\r\n/g, '\n').split('\n');
    const rows = lines
      .map((line, i) => {
        const highlighted = highlightCodeLine(line, ext);
        return `<tr><td class="code-line-num">${i + 1}</td><td class="code-line-text">${highlighted}</td></tr>`;
      })
      .join('');
    return `<table class="code-table"><tbody>${rows}</tbody></table>`;
  }

  // ========================================================================
  // Theme & Mobile Navigation
  // ========================================================================
  function initTheme() {
    const saved = localStorage.getItem('sem7_theme');
    const theme = saved === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('sem7_theme', next);
  }

  function openMobileSidebar() {
    el.sidebar.classList.add('open');
    el.sidebarBackdrop.classList.add('open');
  }

  function closeMobileSidebar() {
    el.sidebar.classList.remove('open');
    el.sidebarBackdrop.classList.remove('open');
  }

  // ========================================================================
  // Sidebar & Breadcrumbs
  // ========================================================================
  function renderSidebar() {
    const jsList = state.experiments.javascript || [];
    const vlsiList = state.experiments.vlsi || [];

    el.totalCountBadge.textContent = jsList.length + vlsiList.length;
    el.jsNavCount.textContent = jsList.length;
    el.vlsiNavCount.textContent = vlsiList.length;

    el.navOverviewBtn.classList.toggle('active', state.activeExpId === null);

    el.jsNavList.innerHTML = jsList
      .map((exp) => {
        const active = state.activeExpId === exp.id ? 'active' : '';
        return `
          <li>
            <button class="nav-item ${active}" data-exp-id="${escapeHtml(exp.id)}" type="button">
              <span class="nav-num">0${exp.number}</span>
              <span class="nav-item-label">${escapeHtml(exp.title)}</span>
              <span class="nav-badge">${exp.htmlFiles.length}</span>
            </button>
          </li>
        `;
      })
      .join('');

    el.vlsiNavList.innerHTML = vlsiList
      .map((exp) => {
        const active = state.activeExpId === exp.id ? 'active' : '';
        const empty = isExperimentEmpty(exp);
        return `
          <li>
            <button class="nav-item ${active}" data-exp-id="${escapeHtml(exp.id)}" type="button">
              <span class="nav-num">0${exp.number}</span>
              <span class="nav-item-label">${escapeHtml(exp.title)}</span>
              ${empty ? '<span class="nav-empty-dot" title="No files uploaded yet"></span>' : ''}
            </button>
          </li>
        `;
      })
      .join('');
  }

  function renderBreadcrumbs() {
    if (!state.activeExpId) {
      el.breadcrumbs.innerHTML = '<span class="crumb active">Dashboard Overview</span>';
      return;
    }
    const exp = state.allExperiments.find((e) => e.id === state.activeExpId);
    if (!exp) return;

    el.breadcrumbs.innerHTML = `
      <button class="crumb-btn" id="crumbHomeBtn" type="button">Dashboard</button>
      <span class="crumb-sep">/</span>
      <span class="crumb">${escapeHtml(exp.subject)}</span>
      <span class="crumb-sep">/</span>
      <span class="crumb active">${escapeHtml(exp.title)}</span>
    `;
    document.getElementById('crumbHomeBtn')?.addEventListener('click', () => navigateTo(null));
  }

  // ========================================================================
  // Overview View
  // ========================================================================
  function getFilteredExperiments() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.allExperiments.filter((exp) => {
      if (state.activeFilter === 'javascript' && exp.subject !== 'JavaScript') return false;
      if (state.activeFilter === 'vlsi' && exp.subject !== 'VLSI') return false;
      if (state.activeFilter === 'ready' && isExperimentEmpty(exp)) return false;

      if (!q) return true;
      const haystack = [
        exp.title,
        exp.subject,
        `experiment ${exp.number}`,
        exp.type || '',
        ...(exp.htmlFiles || []),
        ...(exp.images || []),
        ...(exp.documents || []),
        ...(exp.files || []),
        exp.outputFile || '',
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }

  function renderOverview() {
    const jsExps = state.experiments.javascript || [];
    const vlsiExps = state.experiments.vlsi || [];
    const totalHtml = jsExps.reduce((acc, e) => acc + (e.htmlFiles?.length || 0), 0);
    const totalVlsiAssets = vlsiExps.reduce(
      (acc, e) => acc + (e.images?.length || 0) + (e.files?.length || 0) + (e.documents?.length || 0),
      0
    );
    const readyCount = state.allExperiments.filter((e) => !isExperimentEmpty(e)).length;

    const filtered = getFilteredExperiments();

    const cardsHtml = filtered.length
      ? filtered
          .map((exp) => {
            const isJs = exp.subject === 'JavaScript';
            const empty = isExperimentEmpty(exp);
            const allFiles = isJs
              ? exp.htmlFiles || []
              : [...(exp.images || []), ...(exp.files || []), ...(exp.documents || [])];

            const previewChips = allFiles
              .slice(0, 3)
              .map((f) => `<span class="file-chip">${escapeHtml(basename(f))}</span>`)
              .join('');
            const extraCount = allFiles.length > 3 ? `<span class="file-chip">+${allFiles.length - 3} more</span>` : '';

            return `
              <article class="exp-card ${empty ? 'is-empty' : ''}" data-exp-id="${escapeHtml(exp.id)}" tabindex="0" role="button">
                <div class="card-top">
                  <span class="badge ${isJs ? 'badge-js' : 'badge-vlsi'}">${escapeHtml(exp.subject)}</span>
                  <div style="display:flex;gap:6px;align-items:center;">
                    ${!isJs && exp.type ? `<span class="badge badge-type">${escapeHtml(formatVlsiType(exp.type))}</span>` : ''}
                    <span class="badge ${empty ? 'badge-empty' : 'badge-ready'}">${empty ? 'Pending' : 'Ready'}</span>
                  </div>
                </div>
                <div class="card-title-row">
                  <span class="card-num">#${String(exp.number).padStart(2, '0')}</span>
                  <h3 class="card-title">${escapeHtml(exp.title)}</h3>
                </div>
                <div class="card-files-preview">
                  ${empty ? '<span class="file-chip">No assets uploaded</span>' : previewChips + extraCount}
                </div>
                <div class="card-footer">
                  <span>${
                    isJs
                      ? `${exp.htmlFiles.length} HTML · 1 Report`
                      : `${exp.images.length} Img · ${exp.files.length} Files · ${exp.documents.length} Doc`
                  }</span>
                  <span class="card-cta">Open &rarr;</span>
                </div>
              </article>
            `;
          })
          .join('')
      : `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No matching experiments</h3>
          <p>Try clearing your search query or switching the subject filter.</p>
          <button class="btn btn-primary" id="resetFiltersBtn" type="button">Reset Filters</button>
        </div>
      `;

    el.mainContent.innerHTML = `
      <section class="hero-banner">
        <div>
          <h1 class="hero-title">SEM 7 Engineering Lab Workbench</h1>
          <p class="hero-desc">
            Interactive dashboard for JavaScript programs (with live sandboxed execution &amp; console output) and VLSI Design experiments (waveforms, schematics, HDL code, and lab reports).
          </p>
        </div>
        <div class="stats-row">
          <div class="stat-card">
            <span class="stat-value">${state.allExperiments.length}</span>
            <span class="stat-label">Total Labs</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">${totalHtml}</span>
            <span class="stat-label">JS Programs</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">${totalVlsiAssets}</span>
            <span class="stat-label">VLSI Assets</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">${readyCount}/${state.allExperiments.length}</span>
            <span class="stat-label">Populated</span>
          </div>
        </div>
      </section>

      <div class="filter-bar">
        <div class="filter-pills" role="tablist" aria-label="Filter experiments">
          <button class="filter-pill ${state.activeFilter === 'all' ? 'active' : ''}" data-filter="all" type="button">All (${state.allExperiments.length})</button>
          <button class="filter-pill ${state.activeFilter === 'javascript' ? 'active' : ''}" data-filter="javascript" type="button">JavaScript (${jsExps.length})</button>
          <button class="filter-pill ${state.activeFilter === 'vlsi' ? 'active' : ''}" data-filter="vlsi" type="button">VLSI Design (${vlsiExps.length})</button>
          <button class="filter-pill ${state.activeFilter === 'ready' ? 'active' : ''}" data-filter="ready" type="button">Ready Only (${readyCount})</button>
        </div>
        <span class="filter-meta">Showing ${filtered.length} of ${state.allExperiments.length} experiments</span>
      </div>

      <section class="cards-grid" aria-label="Experiments list">
        ${cardsHtml}
      </section>
    `;

    // Bind filter pills
    el.mainContent.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeFilter = btn.dataset.filter;
        renderOverview();
      });
    });

    // Bind reset button if present
    document.getElementById('resetFiltersBtn')?.addEventListener('click', () => {
      state.activeFilter = 'all';
      state.searchQuery = '';
      el.globalSearch.value = '';
      renderOverview();
    });

    // Bind card clicks
    el.mainContent.querySelectorAll('.exp-card').forEach((card) => {
      const open = () => navigateTo(card.dataset.expId);
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  // ========================================================================
  // Experiment Detail View
  // ========================================================================
  function renderDetailHeader(exp) {
    const idx = state.allExperiments.findIndex((e) => e.id === exp.id);
    const prevExp = idx > 0 ? state.allExperiments[idx - 1] : null;
    const nextExp = idx < state.allExperiments.length - 1 ? state.allExperiments[idx + 1] : null;
    const isJs = exp.subject === 'JavaScript';

    return `
      <div class="detail-header">
        <div class="detail-title-group">
          <div class="detail-badges">
            <span class="badge ${isJs ? 'badge-js' : 'badge-vlsi'}">${escapeHtml(exp.subject)}</span>
            <span class="badge badge-type">Experiment #${String(exp.number).padStart(2, '0')}</span>
            ${!isJs && exp.type ? `<span class="badge badge-type">${escapeHtml(formatVlsiType(exp.type))}</span>` : ''}
          </div>
          <h1 class="detail-title">${escapeHtml(exp.title)}</h1>
        </div>
        <div class="detail-actions">
          <button class="btn" id="backOverviewBtn" type="button">&larr; Overview</button>
          <button class="btn" id="prevExpBtn" type="button" ${prevExp ? '' : 'disabled'}>Prev</button>
          <button class="btn" id="nextExpBtn" type="button" ${nextExp ? '' : 'disabled'}>Next</button>
        </div>
      </div>
    `;
  }

  function bindDetailHeaderNav(exp) {
    const idx = state.allExperiments.findIndex((e) => e.id === exp.id);
    const prevExp = idx > 0 ? state.allExperiments[idx - 1] : null;
    const nextExp = idx < state.allExperiments.length - 1 ? state.allExperiments[idx + 1] : null;

    document.getElementById('backOverviewBtn')?.addEventListener('click', () => navigateTo(null));
    if (prevExp) {
      document.getElementById('prevExpBtn')?.addEventListener('click', () => navigateTo(prevExp.id));
    }
    if (nextExp) {
      document.getElementById('nextExpBtn')?.addEventListener('click', () => navigateTo(nextExp.id));
    }
  }

  // ---- JavaScript Detail View ----
  async function renderJsDetail(exp) {
    state.activeJsFileIndex = Math.min(state.activeJsFileIndex, Math.max(0, exp.htmlFiles.length - 1));
    const currentFile = exp.htmlFiles[state.activeJsFileIndex];

    const tabsHtml = exp.htmlFiles
      .map((file, i) => {
        const active = i === state.activeJsFileIndex ? 'active' : '';
        return `<button class="file-tab ${active}" data-file-index="${i}" type="button">${escapeHtml(basename(file))}</button>`;
      })
      .join('');

    const docDownloadHtml = exp.outputFile
      ? `
        <div class="section-block" style="margin-top:22px;">
          <h2 class="section-heading">Lab Report Document</h2>
          <div class="docs-grid">
            <div class="doc-card">
              <div class="doc-info">
                <div class="doc-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
                    <polyline points="14 2 14 8 20 8"/>
                  </svg>
                </div>
                <div style="min-width:0;">
                  <div class="doc-name">${escapeHtml(basename(exp.outputFile))}</div>
                  <div class="doc-sub">Microsoft Word Lab Manual / Output</div>
                </div>
              </div>
              <a class="btn btn-primary btn-sm" href="${encodeAssetPath(exp.outputFile)}" download>Download</a>
            </div>
          </div>
        </div>
      `
      : '';

    el.mainContent.innerHTML = `
      ${renderDetailHeader(exp)}

      <div class="file-tabs" role="tablist" aria-label="Experiment HTML files">
        ${tabsHtml}
      </div>

      <div class="workbench-grid">
        <!-- Source Code Panel -->
        <section class="panel">
          <div class="panel-header">
            <span class="panel-title">Source Code — <code>${escapeHtml(basename(currentFile))}</code></span>
            <div class="panel-actions">
              <button class="btn btn-sm" id="copyCodeBtn" type="button">Copy</button>
              <a class="btn btn-sm" href="${encodeAssetPath(currentFile)}" download>Download</a>
            </div>
          </div>
          <div class="code-container" id="jsCodeContainer">
            <div class="loading-state" style="padding:40px;"><div class="spinner"></div></div>
          </div>
        </section>

        <!-- Live Preview & Console Panel -->
        <section class="panel">
          <div class="panel-header">
            <span class="panel-title">Live Sandboxed Runner</span>
            <div class="panel-actions">
              <button class="btn btn-sm btn-primary" id="rerunBtn" type="button">Re-run</button>
              <a class="btn btn-sm" href="${encodeAssetPath(currentFile)}" target="_blank" rel="noopener">New Tab</a>
            </div>
          </div>
          <div class="preview-frame-wrap">
            <iframe
              class="preview-frame"
              id="jsPreviewFrame"
              sandbox="allow-scripts allow-modals allow-forms"
              title="Live JavaScript Experiment Preview"
            ></iframe>
          </div>
          <div class="console-panel">
            <div class="console-header">
              <span>Console Output</span>
              <button class="btn btn-sm btn-ghost" id="clearConsoleBtn" type="button" style="color:#94a3b8;padding:2px 6px;">Clear</button>
            </div>
            <div class="console-logs" id="jsConsoleLogs">
              <span class="console-empty">No console output yet.</span>
            </div>
          </div>
        </section>
      </div>

      ${docDownloadHtml}
    `;

    bindDetailHeaderNav(exp);

    el.mainContent.querySelectorAll('.file-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.activeJsFileIndex = Number(tab.dataset.fileIndex);
        renderJsDetail(exp);
      });
    });

    const codeContainer = document.getElementById('jsCodeContainer');
    const previewFrame = document.getElementById('jsPreviewFrame');
    const consoleLogs = document.getElementById('jsConsoleLogs');
    const copyBtn = document.getElementById('copyCodeBtn');
    const rerunBtn = document.getElementById('rerunBtn');
    const clearConsoleBtn = document.getElementById('clearConsoleBtn');

    clearConsoleBtn?.addEventListener('click', () => {
      consoleLogs.innerHTML = '<span class="console-empty">Console cleared.</span>';
    });

    try {
      const source = await fetchTextCached(currentFile);
      // Guard against stale async render if user navigated away
      if (state.activeExpId !== exp.id) return;

      codeContainer.innerHTML = renderCodeTable(source, currentFile);

      copyBtn?.addEventListener('click', async () => {
        await navigator.clipboard.writeText(source);
        showToast(`Copied ${basename(currentFile)} to clipboard`);
      });

      const runInSandbox = () => {
        consoleLogs.innerHTML = '<span class="console-empty">Waiting for console output...</span>';
        const bridgeScript = `
          <script>
            (function() {
              const send = (level, args) => {
                try {
                  const text = args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ');
                  window.parent.postMessage({ type: 'sem7-console', level, text }, '*');
                } catch (e) {}
              };
              ['log', 'warn', 'error', 'info'].forEach(level => {
                const orig = console[level];
                console[level] = function(...args) {
                  send(level === 'info' ? 'log' : level, args);
                  return orig.apply(console, args);
                };
              });
              window.addEventListener('error', (ev) => {
                send('error', [ev.message + ' (line ' + ev.lineno + ')']);
              });
            })();
          <\/script>
        `;
        // Inject bridge before closing </head> or at start of HTML
        let injected = source;
        if (/<head[^>]*>/i.test(injected)) {
          injected = injected.replace(/<head[^>]*>/i, (m) => `${m}\n${bridgeScript}`);
        } else {
          injected = `${bridgeScript}\n${injected}`;
        }
        previewFrame.srcdoc = injected;
      };

      rerunBtn?.addEventListener('click', runInSandbox);
      runInSandbox();
    } catch (err) {
      codeContainer.innerHTML = `<div class="empty-state" style="margin:16px;"><p>Unable to load source file: ${escapeHtml(err.message)}</p></div>`;
    }
  }

  // ---- VLSI Detail View ----
  async function renderVlsiDetail(exp) {
    const empty = isExperimentEmpty(exp);

    if (empty) {
      el.mainContent.innerHTML = `
        ${renderDetailHeader(exp)}
        <div class="empty-state">
          <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.6;">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
          <h3>No Assets Uploaded Yet</h3>
          <p>This VLSI experiment slot is registered in <code>experiments.json</code>, but its waveforms, circuit files, and lab report have not been added yet.</p>
        </div>
      `;
      bindDetailHeaderNav(exp);
      return;
    }

    const images = exp.images || [];
    const docs = exp.documents || [];
    const files = exp.files || [];
    state.activeVlsiFileIndex = Math.min(state.activeVlsiFileIndex, Math.max(0, files.length - 1));

    const imagesHtml = images.length
      ? `
        <section class="section-block">
          <h2 class="section-heading">
            <span>Waveforms, Schematics &amp; Layouts</span>
            <span class="section-count">${images.length} images</span>
          </h2>
          <div class="gallery-grid">
            ${images
              .map(
                (img, idx) => `
              <div class="gallery-card" data-img-index="${idx}" tabindex="0" role="button">
                <div class="gallery-thumb">
                  <img src="${encodeAssetPath(img)}" alt="${escapeHtml(basename(img))}" loading="lazy" />
                </div>
                <div class="gallery-caption">
                  <span>${escapeHtml(basename(img))}</span>
                  <span style="color:var(--accent-primary);font-size:0.74rem;">Zoom</span>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </section>
      `
      : '';

    const docsHtml = docs.length
      ? `
        <section class="section-block">
          <h2 class="section-heading">
            <span>Lab Reports &amp; Documentation</span>
            <span class="section-count">${docs.length} document${docs.length > 1 ? 's' : ''}</span>
          </h2>
          <div class="docs-grid">
            ${docs
              .map(
                (doc) => `
              <div class="doc-card">
                <div class="doc-info">
                  <div class="doc-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
                      <polyline points="14 2 14 8 20 8"/>
                    </svg>
                  </div>
                  <div style="min-width:0;">
                    <div class="doc-name">${escapeHtml(basename(doc))}</div>
                    <div class="doc-sub">Word Document (.docx)</div>
                  </div>
                </div>
                <a class="btn btn-primary btn-sm" href="${encodeAssetPath(doc)}" download>Download</a>
              </div>
            `
              )
              .join('')}
          </div>
        </section>
      `
      : '';

    const currentFile = files[state.activeVlsiFileIndex];
    const filesHtml = files.length
      ? `
        <section class="section-block">
          <h2 class="section-heading">
            <span>HDL Code &amp; Circuit Files</span>
            <span class="section-count">${files.length} files</span>
          </h2>
          <div class="file-tabs">
            ${files
              .map((f, i) => {
                const active = i === state.activeVlsiFileIndex ? 'active' : '';
                return `<button class="file-tab ${active}" data-vlsi-file="${i}" type="button">${escapeHtml(basename(f))}</button>`;
              })
              .join('')}
          </div>
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title">File Viewer — <code>${escapeHtml(basename(currentFile))}</code></span>
              <div class="panel-actions">
                <button class="btn btn-sm" id="copyVlsiBtn" type="button">Copy</button>
                <a class="btn btn-sm btn-primary" href="${encodeAssetPath(currentFile)}" download>Download</a>
              </div>
            </div>
            <div class="code-container" id="vlsiCodeContainer">
              <div class="loading-state" style="padding:40px;"><div class="spinner"></div></div>
            </div>
          </div>
        </section>
      `
      : '';

    el.mainContent.innerHTML = `
      ${renderDetailHeader(exp)}
      ${imagesHtml}
      ${docsHtml}
      ${filesHtml}
    `;

    bindDetailHeaderNav(exp);

    // Gallery lightbox bindings
    el.mainContent.querySelectorAll('.gallery-card').forEach((card) => {
      const open = () => openLightbox(images, Number(card.dataset.imgIndex));
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });

    // VLSI file tabs
    el.mainContent.querySelectorAll('[data-vlsi-file]').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.activeVlsiFileIndex = Number(tab.dataset.vlsiFile);
        renderVlsiDetail(exp);
      });
    });

    // Load current VLSI file text
    if (currentFile) {
      const container = document.getElementById('vlsiCodeContainer');
      const copyBtn = document.getElementById('copyVlsiBtn');
      try {
        const text = await fetchTextCached(currentFile);
        if (state.activeExpId !== exp.id) return;
        container.innerHTML = renderCodeTable(text, currentFile);
        copyBtn?.addEventListener('click', async () => {
          await navigator.clipboard.writeText(text);
          showToast(`Copied ${basename(currentFile)} to clipboard`);
        });
      } catch (err) {
        container.innerHTML = `<div class="empty-state" style="margin:16px;"><p>Unable to preview file: ${escapeHtml(err.message)}</p></div>`;
      }
    }
  }

  // ========================================================================
  // Lightbox Modal
  // ========================================================================
  function openLightbox(images, index) {
    state.lightbox.images = images;
    state.lightbox.index = index;
    updateLightboxView();
    el.lightbox.hidden = false;
  }

  function closeLightbox() {
    el.lightbox.hidden = true;
  }

  function updateLightboxView() {
    const { images, index } = state.lightbox;
    if (!images.length) return;
    const path = images[index];
    const encoded = encodeAssetPath(path);
    el.lightboxImg.src = encoded;
    el.lightboxImg.alt = basename(path);
    el.lightboxTitle.textContent = basename(path);
    el.lightboxDownload.href = encoded;
    el.lightboxDownload.setAttribute('download', basename(path));
    el.lightboxCounter.textContent = `${index + 1} / ${images.length}`;
    el.lightboxPrevBtn.style.display = images.length > 1 ? 'grid' : 'none';
    el.lightboxNextBtn.style.display = images.length > 1 ? 'grid' : 'none';
  }

  function stepLightbox(delta) {
    const len = state.lightbox.images.length;
    if (len <= 1) return;
    state.lightbox.index = (state.lightbox.index + delta + len) % len;
    updateLightboxView();
  }

  // ========================================================================
  // Router & App Initialization
  // ========================================================================
  function navigateTo(expId, updateHash = true) {
    state.activeExpId = expId;
    state.activeJsFileIndex = 0;
    state.activeVlsiFileIndex = 0;

    if (updateHash) {
      window.location.hash = expId ? `exp=${encodeURIComponent(expId)}` : 'overview';
    }

    closeMobileSidebar();
    renderSidebar();
    renderBreadcrumbs();

    if (!expId) {
      renderOverview();
      return;
    }

    const exp = state.allExperiments.find((e) => e.id === expId);
    if (!exp) {
      navigateTo(null);
      return;
    }

    if (exp.subject === 'JavaScript') {
      renderJsDetail(exp);
    } else {
      renderVlsiDetail(exp);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function syncFromHash() {
    const hash = window.location.hash.replace(/^#/, '');
    if (hash.startsWith('exp=')) {
      const id = decodeURIComponent(hash.slice(4));
      if (state.allExperiments.some((e) => e.id === id)) {
        navigateTo(id, false);
        return;
      }
    }
    navigateTo(null, false);
  }

  function bindGlobalEvents() {
    el.themeToggleBtn.addEventListener('click', toggleTheme);
    el.mobileMenuBtn.addEventListener('click', openMobileSidebar);
    el.mobileCloseBtn.addEventListener('click', closeMobileSidebar);
    el.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    el.brandHomeBtn.addEventListener('click', () => navigateTo(null));
    el.navOverviewBtn.addEventListener('click', () => navigateTo(null));

    // Sidebar experiment clicks (event delegation)
    [el.jsNavList, el.vlsiNavList].forEach((list) => {
      list.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-exp-id]');
        if (btn) navigateTo(btn.dataset.expId);
      });
    });

    // Global search
    el.globalSearch.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      if (state.activeExpId !== null) {
        navigateTo(null);
      } else {
        renderOverview();
      }
    });

    // Lightbox events
    el.lightboxCloseBtn.addEventListener('click', closeLightbox);
    el.lightboxBackdrop.addEventListener('click', closeLightbox);
    el.lightboxPrevBtn.addEventListener('click', () => stepLightbox(-1));
    el.lightboxNextBtn.addEventListener('click', () => stepLightbox(1));

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement !== el.globalSearch && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        el.globalSearch.focus();
      } else if (e.key === 'Escape') {
        if (!el.lightbox.hidden) closeLightbox();
        closeMobileSidebar();
      } else if (!el.lightbox.hidden) {
        if (e.key === 'ArrowLeft') stepLightbox(-1);
        if (e.key === 'ArrowRight') stepLightbox(1);
      }
    });

    // Console postMessage listener from sandboxed iframe
    window.addEventListener('message', (e) => {
      if (!e.data || e.data.type !== 'sem7-console') return;
      const logsEl = document.getElementById('jsConsoleLogs');
      if (!logsEl) return;

      const placeholder = logsEl.querySelector('.console-empty');
      if (placeholder) placeholder.remove();

      const line = document.createElement('div');
      line.className = `console-line ${e.data.level || 'log'}`;
      line.textContent = `> ${e.data.text}`;
      logsEl.appendChild(line);
      logsEl.scrollTop = logsEl.scrollHeight;
    });

    window.addEventListener('hashchange', syncFromHash);
  }

  async function init() {
    initTheme();
    bindGlobalEvents();

    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      state.experiments = {
        javascript: data.javascript || [],
        vlsi: data.vlsi || [],
      };
      state.allExperiments = [...state.experiments.javascript, ...state.experiments.vlsi];

      renderSidebar();
      syncFromHash();
    } catch (err) {
      el.mainContent.innerHTML = `
        <div class="empty-state">
          <h3>Could not load <code>${DATA_URL}</code></h3>
          <p>
            Error: ${escapeHtml(err.message)}.<br />
            If you opened <code>index.html</code> directly via <code>file://</code>, browsers block <code>fetch()</code> requests.
            Serve this folder with a local server (e.g. <code>npx serve</code>, VS Code Live Server, or <code>python -m http.server</code>) or deploy it to GitHub Pages / Vercel / Netlify.
          </p>
        </div>
      `;
    }
  }

  init();
})();

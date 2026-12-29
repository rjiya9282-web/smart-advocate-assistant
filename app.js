/**
 * Smart Advocate Assistant - Step 1: Supabase Auth & Shared Case Storage
 */

document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements - Authentication Gate
  const authScreen = document.getElementById('auth-screen');
  const appShell = document.getElementById('app-shell');
  const authSetupBanner = document.getElementById('auth-setup-banner');
  const formLogin = document.getElementById('form-login');
  const inputLoginEmail = document.getElementById('input-login-email');
  const inputLoginPassword = document.getElementById('input-login-password');
  const authError = document.getElementById('auth-error');
  const btnLoginSubmit = document.getElementById('btn-login-submit');
  const demoAccountBox = document.getElementById('demo-account-box');
  const demoEmailText = document.getElementById('demo-email-text');
  const demoPasswordText = document.getElementById('demo-password-text');
  const btnDemoLogin = document.getElementById('btn-demo-login');
  const authUserEmail = document.getElementById('auth-user-email');
  const btnRestoreSamples = document.getElementById('btn-restore-samples');
  const btnSignOut = document.getElementById('btn-sign-out');

  // DOM Elements - Storage & Header
  const statusBadge = document.getElementById('storage-status-badge');
  const statusDot = document.getElementById('status-dot');
  const storageModeText = document.getElementById('storage-mode-text');
  const currentDateHeading = document.getElementById('current-date-heading');
  const scheduleSubheading = document.getElementById('schedule-subheading');

  // DOM Elements - Form & Controls
  const btnToggleAddForm = document.getElementById('btn-toggle-add-form');
  const addCasePanel = document.getElementById('add-case-panel');
  const btnCloseForm = document.getElementById('btn-close-form');
  const btnCancelAdd = document.getElementById('btn-cancel-add');
  const formAddCase = document.getElementById('form-add-case');
  const selectStage = document.getElementById('select-stage');
  const inputCustomStage = document.getElementById('input-custom-stage');

  // Form Inputs
  const inputCaseNumber = document.getElementById('input-case-number');
  const inputClientName = document.getElementById('input-client-name');
  const inputCourtroom = document.getElementById('input-courtroom');
  const inputHearingDate = document.getElementById('input-hearing-date');
  const inputCaseNote = document.getElementById('input-case-note');

  // Error & warning elements
  const errCaseNumber = document.getElementById('err-case-number');
  const errClientName = document.getElementById('err-client-name');
  const errHearingDate = document.getElementById('err-hearing-date');
  const warnHearingDate = document.getElementById('warn-hearing-date');

  // DOM Elements - Tabs
  const tabBtns = document.querySelectorAll('.tab-btn');
  const countToday = document.getElementById('count-today');
  const countUpcoming = document.getElementById('count-upcoming');
  const countAll = document.getElementById('count-all');

  // DOM Elements - Case List & Empty State
  const casesLoading = document.getElementById('cases-loading');
  const caseCardsList = document.getElementById('case-cards-list');
  const emptyState = document.getElementById('empty-state');
  const emptyStateTitle = document.getElementById('empty-state-title');
  const emptyStateDesc = document.getElementById('empty-state-desc');
  const btnEmptyAddCase = document.getElementById('btn-empty-add-case');

  // DOM Elements - Step 2 In-Product Traffic Dashboard
  const trafficDashboard = document.getElementById('traffic-dashboard');
  const btnRefreshTraffic = document.getElementById('btn-refresh-traffic');
  const statAppVisit = document.getElementById('stat-app-visit');
  const statCaseAdded = document.getElementById('stat-case-added');
  const statNoteSaved = document.getElementById('stat-note-saved');
  const statClientUpdateCopied = document.getElementById('stat-client-update-copied');
  const trafficStatusMsg = document.getElementById('traffic-status-msg');
  const trafficDailyList = document.getElementById('traffic-daily-list');

  // DOM Elements - Diagnostics Drawer
  const diagnosticsDrawer = document.getElementById('diagnostics-drawer');
  const consoleOutput = document.getElementById('console-output');
  const logCounter = document.getElementById('log-counter');
  const btnRunDiagnostics = document.getElementById('btn-run-diagnostics');
  const btnSeedSample = document.getElementById('btn-seed-sample');
  const btnGetCases = document.getElementById('btn-get-cases');
  const btnClearAll = document.getElementById('btn-clear-all');

  // DOM Elements - Footer Navigation
  const footerAppNav = document.getElementById('footer-app-nav');
  const footerTabLinks = document.querySelectorAll('[data-footer-tab]');
  const footerDiagnosticsLink = document.querySelector('[data-footer-anchor="diagnostics-drawer"]');

  // DOM Elements - Phase 4 Client Update Modal
  const clientUpdateModal = document.getElementById('client-update-modal');
  const updateModalSubtitle = document.getElementById('update-modal-subtitle');
  const clientUpdateDraft = document.getElementById('client-update-draft');
  const updateCopyStatus = document.getElementById('update-copy-status');
  const btnCopyClientUpdate = document.getElementById('btn-copy-client-update');
  const btnCloseUpdateModal = document.getElementById('btn-close-update-modal');
  const btnCloseUpdateModalX = document.getElementById('btn-close-update-modal-x');

  // App State
  let allCases = [];
  let currentFilter = 'today'; // 'today' | 'upcoming' | 'all' | 'traffic'
  let eventCount = 0;
  let copyResetTimer = null;
  let activeUserId = null;
  let hasRecordedSessionVisit = false;

  // Helpers: Date calculations
  function getTodayISO() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getTomorrowISO() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr) return 'Unset';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        return d.toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
      }
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  }

  function getDateBadgeInfo(dateStr) {
    const today = getTodayISO();
    const tomorrow = getTomorrowISO();

    if (dateStr === today) {
      return { text: 'Today', class: 'badge-today', icon: '⚡' };
    }
    if (dateStr === tomorrow) {
      return { text: 'Tomorrow', class: 'badge-tomorrow', icon: '⏳' };
    }
    if (dateStr < today) {
      return { text: 'Past Hearing', class: 'badge-past', icon: '🕰️' };
    }
    return { text: formatDisplayDate(dateStr), class: 'badge-future', icon: '📅' };
  }

  // Diagnostics logging helper
  function log(message, type = 'info') {
    eventCount++;
    if (logCounter) logCounter.textContent = `${eventCount} event${eventCount === 1 ? '' : 's'}`;

    const entry = document.createElement('div');
    entry.className = `log-entry log-${type}`;

    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    entry.innerHTML = `<span class="log-time">[${timestamp}]</span> ${escapeHtml(message)}`;

    if (consoleOutput) {
      consoleOutput.appendChild(entry);
      consoleOutput.scrollTop = consoleOutput.scrollHeight;
    }
  }

  function escapeHtml(str) {
    if (typeof str !== 'string') {
      try { str = JSON.stringify(str, null, 2); } catch (e) { str = String(str); }
    }
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // 1. Storage & Auth Initialization
  function showAuthError(message) {
    if (!authError) return;
    authError.textContent = message;
    authError.classList.remove('hidden');
  }

  function clearAuthError() {
    if (!authError) return;
    authError.textContent = '';
    authError.classList.add('hidden');
  }

  function setLoginDisabled(disabled) {
    [inputLoginEmail, inputLoginPassword, btnLoginSubmit, btnDemoLogin].forEach((el) => {
      if (el) el.disabled = disabled;
    });
  }

  function syncDemoCredsDisplay() {
    const demo = window.APP_CONFIG && window.APP_CONFIG.demoAccount;
    if (!demo || !demo.email || !demo.password) {
      if (demoAccountBox) demoAccountBox.classList.add('hidden');
      return;
    }
    if (demoEmailText) demoEmailText.textContent = demo.email;
    if (demoPasswordText) demoPasswordText.textContent = demo.password;
  }

  function showSignedOutView() {
    activeUserId = null;
    hasRecordedSessionVisit = false;
    allCases = [];
    currentFilter = 'today';
    tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.filter === 'today'));
    if (trafficDashboard) trafficDashboard.classList.add('hidden');
    if (trafficDailyList) trafficDailyList.innerHTML = '';
    [statAppVisit, statCaseAdded, statNoteSaved, statClientUpdateCopied].forEach((el) => {
      if (el) el.textContent = '0';
    });
    closeAddForm();
    closeClientUpdateModal();
    if (caseCardsList) caseCardsList.innerHTML = '';
    if (authUserEmail) authUserEmail.textContent = '';
    if (footerAppNav) footerAppNav.classList.add('hidden');
    if (appShell) appShell.classList.add('hidden');
    if (authScreen) authScreen.classList.remove('hidden');
  }

  async function handleAuthenticatedSession(session) {
    if (!session || !session.user) {
      showSignedOutView();
      return;
    }

    const user = session.user;
    if (authScreen) authScreen.classList.add('hidden');
    if (appShell) appShell.classList.remove('hidden');
    if (footerAppNav) footerAppNav.classList.remove('hidden');
    if (authUserEmail) authUserEmail.textContent = user.email || 'Signed In';
    clearAuthError();

    // Safeguard: hide/disable Clear All Storage for the shared demo account
    const isDemo = window.caseStore.isDemoUser();
    if (btnClearAll) {
      btnClearAll.classList.toggle('hidden', isDemo);
      btnClearAll.disabled = isDemo;
    }

    if (activeUserId === user.id) {
      return;
    }
    activeUserId = user.id;

    if (statusDot) statusDot.classList.add('active');
    if (storageModeText) {
      storageModeText.textContent = isDemo ? 'Storage: Supabase (Shared Demo)' : 'Storage: Supabase Cloud';
    }

    if (!hasRecordedSessionVisit) {
      hasRecordedSessionVisit = true;
      recordTrafficSafe('app_visit');
    }

    await loadCases({ autoSeedDemoIfEmpty: true });
  }

  // Non-blocking traffic helpers (aggregate counts only)
  function recordTrafficSafe(eventType) {
    try {
      window.caseStore.recordTrafficEvent(eventType).then((ok) => {
        if (ok && currentFilter === 'traffic') {
          loadTrafficDashboard();
        }
      }).catch(() => {});
    } catch (_err) {
      // Never block case, note, or client update flows
    }
  }

  async function loadTrafficDashboard() {
    if (!trafficDashboard) return;
    if (trafficStatusMsg) {
      trafficStatusMsg.textContent = 'Loading aggregate traffic counts...';
      trafficStatusMsg.classList.remove('hidden', 'is-error');
    }

    try {
      const stats = await window.caseStore.getTrafficStats(7);
      const totals = stats.totals || {};
      if (statAppVisit) statAppVisit.textContent = totals.app_visit || 0;
      if (statCaseAdded) statCaseAdded.textContent = totals.case_added || 0;
      if (statNoteSaved) statNoteSaved.textContent = totals.note_saved || 0;
      if (statClientUpdateCopied) statClientUpdateCopied.textContent = totals.client_update_copied || 0;

      if (trafficDailyList) {
        trafficDailyList.innerHTML = '';
        if (!stats.daily || stats.daily.length === 0) {
          if (trafficStatusMsg) {
            trafficStatusMsg.textContent = 'No daily traffic counts recorded yet.';
            trafficStatusMsg.classList.remove('hidden', 'is-error');
          }
        } else {
          if (trafficStatusMsg) trafficStatusMsg.classList.add('hidden');
          stats.daily.forEach((day) => {
            const row = document.createElement('div');
            row.className = 'traffic-daily-row';
            row.innerHTML = `
              <span class="traffic-daily-date">${escapeHtml(formatDisplayDate(day.date))}</span>
              <div class="traffic-daily-counts">
                <span class="traffic-pill">Visits: ${day.app_visit}</span>
                <span class="traffic-pill">Cases: ${day.case_added}</span>
                <span class="traffic-pill">Notes: ${day.note_saved}</span>
                <span class="traffic-pill">Updates Copied: ${day.client_update_copied}</span>
              </div>
            `;
            trafficDailyList.appendChild(row);
          });
        }
      }
    } catch (err) {
      if (trafficStatusMsg) {
        trafficStatusMsg.textContent = `Could not load traffic counts: ${err.message}`;
        trafficStatusMsg.classList.remove('hidden');
        trafficStatusMsg.classList.add('is-error');
      }
      log(`Traffic dashboard load failed: ${err.message}`, 'warn');
    }
  }

  async function initializeStorage() {
    try {
      const storageInfo = await window.caseStore.init();
      if (storageInfo.configured) {
        if (statusDot) statusDot.classList.add('active');
        if (storageModeText) storageModeText.textContent = 'Storage: Supabase Cloud';
        log('Supabase client configured and ready for authentication.', 'success');
      } else {
        if (statusDot) statusDot.classList.remove('active');
        if (storageModeText) storageModeText.textContent = 'Storage: Setup Required';
        log('Supabase is not configured. Waiting for config.js setup.', 'warn');
      }
      return storageInfo;
    } catch (err) {
      if (statusDot) statusDot.classList.remove('active');
      if (storageModeText) storageModeText.textContent = 'Storage: Error';
      log(`Storage init error: ${err.message}`, 'error');
      return { configured: false };
    }
  }

  // 2. Chronological Sorting Engine
  function sortCasesChronologically(cases) {
    return [...cases].sort((a, b) => {
      // Primary: hearingDate ascending
      const dateA = a.hearingDate || '';
      const dateB = b.hearingDate || '';
      if (dateA !== dateB) {
        return dateA.localeCompare(dateB);
      }
      // Secondary: Courtroom ascending
      const courtA = (a.courtroom || '').toLowerCase();
      const courtB = (b.courtroom || '').toLowerCase();
      if (courtA !== courtB) {
        return courtA.localeCompare(courtB);
      }
      // Tertiary: Case number ascending
      return (a.caseNumber || '').localeCompare(b.caseNumber || '');
    });
  }

  // Same-date conflict helpers
  function getHearingDateCounts() {
    const counts = {};
    allCases.forEach((c) => {
      if (c.hearingDate) {
        counts[c.hearingDate] = (counts[c.hearingDate] || 0) + 1;
      }
    });
    return counts;
  }

  function updateHearingDateConflictWarning() {
    if (!warnHearingDate || !inputHearingDate) return;
    const selectedDate = inputHearingDate.value;
    if (!selectedDate) {
      warnHearingDate.textContent = '';
      warnHearingDate.classList.add('hidden');
      return;
    }

    const matchingCases = allCases.filter((c) => c.hearingDate === selectedDate);
    if (matchingCases.length === 0) {
      warnHearingDate.textContent = '';
      warnHearingDate.classList.add('hidden');
      return;
    }

    const caseNumbers = matchingCases
      .slice(0, 3)
      .map((c) => c.caseNumber)
      .filter(Boolean)
      .join(', ');
    const extraCount = matchingCases.length > 3 ? ` +${matchingCases.length - 3} more` : '';
    const countLabel = matchingCases.length === 1 ? '1 existing case is' : `${matchingCases.length} existing cases are`;

    warnHearingDate.textContent = `⚠️ Possible schedule conflict: ${countLabel} already scheduled on this date (${caseNumbers}${extraCount}). You can still save this case.`;
    warnHearingDate.classList.remove('hidden');
  }

  // 3. Update Dashboard Stats & Counters
  function updateCountersAndSummary() {
    const today = getTodayISO();
    const todayCases = allCases.filter((c) => c.hearingDate === today);
    const upcomingCases = allCases.filter((c) => c.hearingDate > today);

    // Update Tab Counters
    if (countToday) countToday.textContent = todayCases.length;
    if (countUpcoming) countUpcoming.textContent = upcomingCases.length;
    if (countAll) countAll.textContent = allCases.length;

    // Header Schedule Summary
    const now = new Date();
    const options = { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' };
    const dateFormatted = now.toLocaleDateString(undefined, options);

    if (currentDateHeading) {
      currentDateHeading.textContent = `Today: ${dateFormatted}`;
    }

    if (scheduleSubheading) {
      if (todayCases.length === 0) {
        scheduleSubheading.textContent = 'No court hearings listed for today.';
      } else {
        const uniqueCourts = new Set(todayCases.map((c) => c.courtroom).filter(Boolean));
        const courtText = uniqueCourts.size > 0 ? ` across ${uniqueCourts.size} courtroom${uniqueCourts.size > 1 ? 's' : ''}` : '';
        scheduleSubheading.textContent = `${todayCases.length} hearing${todayCases.length > 1 ? 's' : ''} scheduled today${courtText}.`;
      }
    }
  }

  // 4. Render Case Schedule Cards
  function renderDashboard() {
    updateCountersAndSummary();

    if (currentFilter === 'traffic') {
      return;
    }
    if (trafficDashboard) trafficDashboard.classList.add('hidden');

    const today = getTodayISO();
    let filteredCases = [];

    if (currentFilter === 'today') {
      filteredCases = allCases.filter((c) => c.hearingDate === today);
    } else if (currentFilter === 'upcoming') {
      filteredCases = allCases.filter((c) => c.hearingDate > today);
    } else {
      // 'all'
      filteredCases = [...allCases];
    }

    // Always keep filtered cases sorted chronologically
    const sorted = sortCasesChronologically(filteredCases);

    if (casesLoading) casesLoading.classList.add('hidden');

    if (sorted.length === 0) {
      if (caseCardsList) caseCardsList.classList.add('hidden');
      if (emptyState) {
        emptyState.classList.remove('hidden');
        if (currentFilter === 'today') {
          emptyStateTitle.textContent = "No Hearings Scheduled for Today";
          emptyStateDesc.textContent = "You have no court hearings listed for today. Switch to 'Upcoming' or add a new case.";
        } else if (currentFilter === 'upcoming') {
          emptyStateTitle.textContent = "No Upcoming Hearings";
          emptyStateDesc.textContent = "There are no future hearings in your diary. Click below to add an upcoming case.";
        } else {
          emptyStateTitle.textContent = "Diary is Empty";
          emptyStateDesc.textContent = "No cases found in your advocate diary yet. Get started by adding your first case.";
        }
      }
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');
    if (caseCardsList) {
      caseCardsList.classList.remove('hidden');
      caseCardsList.innerHTML = '';

      const dateCounts = getHearingDateCounts();
      sorted.forEach((item) => {
        const hasConflict = Boolean(item.hearingDate && (dateCounts[item.hearingDate] || 0) > 1);
        const card = createCaseCardElement(item, hasConflict);
        caseCardsList.appendChild(card);
      });
    }
  }

  // 5. Create Individual Case Card Element (with Phase 3 Quick Notes Panel)
  function createCaseCardElement(c, hasConflict = false) {
    const isToday = c.hearingDate === getTodayISO();
    const badgeInfo = getDateBadgeInfo(c.hearingDate);
    const hasNote = Boolean(c.notes && c.notes.trim().length > 0);

    const card = document.createElement('article');
    card.className = `case-card ${isToday ? 'is-today' : ''}`;
    card.dataset.id = c.id;

    card.innerHTML = `
      <div class="case-header-row">
        <div class="case-number-box">
          <span class="case-number">${escapeHtml(c.caseNumber)}</span>
        </div>
        <span class="courtroom-badge" title="Courtroom / Bench">
          🏛️ ${escapeHtml(c.courtroom || 'Courtroom Unassigned')}
        </span>
      </div>

      <div class="case-client-row">
        <span class="client-label">Client:</span>
        <strong>${escapeHtml(c.clientName)}</strong>
      </div>

      <div class="case-meta-row">
        <span class="meta-badge date-badge ${badgeInfo.class}" title="Hearing Date">
          ${badgeInfo.icon} ${badgeInfo.text}
        </span>
        <span class="meta-badge stage-badge" title="Stage of Proceedings">
          ⚖️ Stage: ${escapeHtml(c.stage || 'General')}
        </span>
        <span class="meta-badge note-badge ${hasNote ? '' : 'hidden'}" id="meta-note-badge-${c.id}" title="Hearing note recorded">
          📝 Note Added
        </span>
        <span class="meta-badge conflict-badge ${hasConflict ? '' : 'hidden'}" title="Another case shares this hearing date">
          ⚠️ Possible schedule conflict
        </span>
      </div>

      <!-- Phase 3: Quick Notes Section -->
      <div class="case-note-section">
        <!-- Note Display Box (Rendered when note exists) -->
        <div class="note-display-box ${hasNote ? '' : 'hidden'}" id="note-box-${c.id}">
          <div class="note-display-header">
            <span>📝 Court Hearing Note</span>
            <button type="button" class="btn-edit-note-inline" data-id="${c.id}" title="Edit hearing note">
              ✏️ Edit
            </button>
          </div>
          <div class="note-text-content" id="note-text-${c.id}">${escapeHtml(c.notes || '')}</div>
        </div>

        <!-- Inline Note Editor (Hidden by default, opens on Edit/Add Note) -->
        <div class="note-editor-panel hidden" id="note-editor-${c.id}">
          <div class="note-editor-header">
            <span>📝 Hearing Note (2 lines / quick orders)</span>
            <span class="char-counter" id="char-counter-${c.id}">${(c.notes || '').length}/280</span>
          </div>

          <!-- Quick Preset Chips for In-Court Speed -->
          <div class="preset-chips-wrapper">
            <span class="preset-chip" data-text="Arguments concluded. Order reserved.">⚖️ Arguments concluded</span>
            <span class="preset-chip" data-text="Adjourned by consent for next date.">⏳ Adjourned</span>
            <span class="preset-chip" data-text="Witness examined and cross-examination recorded.">👤 Witness examined</span>
            <span class="preset-chip" data-text="Interim bail granted till next date.">🛡️ Bail granted</span>
            <span class="preset-chip" data-text="Notice issued to respondents.">📬 Notice issued</span>
            <span class="preset-chip" data-text="Written reply filed on record.">📄 Reply filed</span>
            <span class="preset-chip" data-text="Time granted to file rejoinder.">⏱️ Time granted</span>
            <span class="preset-chip" data-text="Settlement talks ongoing between parties.">🤝 Settlement talks</span>
          </div>

          <textarea
            class="note-textarea"
            id="textarea-note-${c.id}"
            rows="2"
            maxlength="280"
            placeholder="Type brief 2-line hearing note or order summary..."
          >${escapeHtml(c.notes || '')}</textarea>

          <div class="note-editor-actions">
            <span class="note-shortcuts-hint">Tip: Ctrl+Enter or Cmd+Enter to save</span>
            <div class="note-actions-right">
              <button type="button" class="btn-note-cancel" data-id="${c.id}">Cancel</button>
              <button type="button" class="btn-note-save" data-id="${c.id}">
                <span>Save Note</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Card Footer Actions -->
      <div class="case-card-footer">
        <div class="card-actions-left">
          <button class="btn-card-action ${hasNote ? 'has-note' : ''}" data-action="note" data-id="${c.id}">
            📝 <span id="btn-note-label-${c.id}">${hasNote ? 'Edit Note' : '+ Add Note'}</span>
          </button>
          <button class="btn-card-action" data-action="whatsapp" title="Generate WhatsApp-style Client Update">
            💬 <span>Client Update</span>
          </button>
        </div>
        <button class="btn-delete-case" data-id="${c.id}" title="Remove Case">
          🗑️ Delete
        </button>
      </div>
    `;

    // Hook delete button
    const deleteBtn = card.querySelector('.btn-delete-case');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const confirmDelete = confirm(`Are you sure you want to remove case "${c.caseNumber}" for client "${c.clientName}"?`);
        if (confirmDelete) {
          try {
            await window.caseStore.deleteCase(c.id);
            allCases = allCases.filter((item) => item.id !== c.id);
            renderDashboard();
            updateHearingDateConflictWarning();
            log(`Deleted case: ${c.caseNumber}`, 'warn');
          } catch (err) {
            log(`Failed to delete case: ${err.message}`, 'error');
          }
        }
      });
    }

    // Hook Phase 4 Client Update Modal
    const whatsappBtn = card.querySelector('[data-action="whatsapp"]');
    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', () => {
        const latestCase = allCases.find((item) => item.id === c.id) || c;
        openClientUpdateModal(latestCase);
      });
    }

    // Hook Phase 3 Quick Notes Interactions
    setupQuickNotesForCard(card, c);

    return card;
  }

  // 6. Phase 3: Setup Quick Notes Logic for a Case Card
  function setupQuickNotesForCard(card, c) {
    const noteBox = card.querySelector(`#note-box-${c.id}`);
    const noteText = card.querySelector(`#note-text-${c.id}`);
    const noteEditor = card.querySelector(`#note-editor-${c.id}`);
    const textarea = card.querySelector(`#textarea-note-${c.id}`);
    const charCounter = card.querySelector(`#char-counter-${c.id}`);
    const metaNoteBadge = card.querySelector(`#meta-note-badge-${c.id}`);
    const btnNoteFooter = card.querySelector(`[data-action="note"][data-id="${c.id}"]`);
    const btnNoteLabel = card.querySelector(`#btn-note-label-${c.id}`);
    const btnEditInline = card.querySelector(`.btn-edit-note-inline[data-id="${c.id}"]`);
    const btnCancel = card.querySelector(`.btn-note-cancel[data-id="${c.id}"]`);
    const btnSave = card.querySelector(`.btn-note-save[data-id="${c.id}"]`);
    const presetChips = card.querySelectorAll(`.preset-chip`);

    // Helper: Open Editor
    function openEditor() {
      noteBox.classList.add('hidden');
      noteEditor.classList.remove('hidden');
      textarea.value = c.notes || '';
      updateCharCount();
      textarea.focus();
      // Move cursor to end of text
      const len = textarea.value.length;
      textarea.setSelectionRange(len, len);
    }

    // Helper: Close Editor
    function closeEditor() {
      noteEditor.classList.add('hidden');
      textarea.value = c.notes || '';
      updateCharCount();
      if (c.notes && c.notes.trim().length > 0) {
        noteBox.classList.remove('hidden');
      }
    }

    // Helper: Update Char Counter
    function updateCharCount() {
      const len = textarea.value.length;
      charCounter.textContent = `${len}/280`;
      charCounter.classList.toggle('near-limit', len > 240);
    }

    // Helper: Save Note Action
    async function saveNote() {
      const newNotes = textarea.value.trim();
      btnSave.disabled = true;
      btnSave.innerHTML = `<span>Saving...</span>`;

      try {
        await window.caseStore.updateCase(c.id, { notes: newNotes });
        c.notes = newNotes;
        recordTrafficSafe('note_saved');

        // Sync with in-memory store
        const memoryIndex = allCases.findIndex((item) => item.id === c.id);
        if (memoryIndex !== -1) {
          allCases[memoryIndex].notes = newNotes;
        }

        // Visual feedback
        btnSave.classList.add('btn-saved');
        btnSave.innerHTML = `<span>Saved ✓</span>`;

        setTimeout(() => {
          btnSave.disabled = false;
          btnSave.classList.remove('btn-saved');
          btnSave.innerHTML = `<span>Save Note</span>`;

          noteEditor.classList.add('hidden');

          const hasNoteNow = Boolean(newNotes.length > 0);
          if (hasNoteNow) {
            noteText.textContent = newNotes;
            noteBox.classList.remove('hidden');
            noteBox.classList.add('note-saved-flash');
            setTimeout(() => noteBox.classList.remove('note-saved-flash'), 1400);

            metaNoteBadge.classList.remove('hidden');
            btnNoteFooter.classList.add('has-note');
            btnNoteLabel.textContent = 'Edit Note';
          } else {
            noteBox.classList.add('hidden');
            metaNoteBadge.classList.add('hidden');
            btnNoteFooter.classList.remove('has-note');
            btnNoteLabel.textContent = '+ Add Note';
          }

          log(`Updated note for case ${c.caseNumber}: "${newNotes || '(cleared)'}"`, 'success');
        }, 400);

      } catch (err) {
        btnSave.disabled = false;
        btnSave.innerHTML = `<span>Save Note</span>`;
        log(`Failed to save note for case ${c.caseNumber}: ${err.message}`, 'error');
        alert(`Error saving note: ${err.message}`);
      }
    }

    // Event Listeners
    if (btnEditInline) btnEditInline.addEventListener('click', openEditor);
    if (btnNoteFooter) btnNoteFooter.addEventListener('click', openEditor);
    if (btnCancel) btnCancel.addEventListener('click', closeEditor);
    if (btnSave) btnSave.addEventListener('click', saveNote);

    // Textarea input event for live char counting
    textarea.addEventListener('input', updateCharCount);

    // Shortcut: Ctrl/Cmd + Enter to save, Escape to cancel
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        saveNote();
      } else if (e.key === 'Escape') {
        closeEditor();
      }
    });

    // Preset Chips: Click to append or insert
    presetChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chip.classList.add('chip-active');
        setTimeout(() => chip.classList.remove('chip-active'), 250);

        const chipText = chip.dataset.text;
        const current = textarea.value.trim();
        if (current.length === 0) {
          textarea.value = chipText;
        } else if (!current.includes(chipText)) {
          textarea.value = `${current} ${chipText}`;
        }
        updateCharCount();
        textarea.focus();
      });
    });
  }

  // 7. Fetch Cases from Storage
  async function loadCases(options = {}) {
    if (casesLoading) casesLoading.classList.remove('hidden');
    if (caseCardsList) caseCardsList.classList.add('hidden');
    if (emptyState) emptyState.classList.add('hidden');

    try {
      allCases = await window.caseStore.getCases();

      if (options.autoSeedDemoIfEmpty && allCases.length === 0 && window.caseStore.isDemoUser()) {
        log('Demo account empty on first load — initializing 3 fictional sample cases...', 'info');
        allCases = await window.caseStore.restoreSampleData();
      }

      log(`Loaded ${allCases.length} case(s) from shared Supabase storage.`, 'info');
      renderDashboard();
      updateHearingDateConflictWarning();
    } catch (err) {
      log(`Error loading cases: ${err.message}`, 'error');
      if (casesLoading) casesLoading.classList.add('hidden');
    }
  }

  async function handleRestoreSampleCases() {
    const confirmed = confirm(
      'Restore the 3 fictional sample cases to their default relative dates and notes?\n\nAny extra cases you added will be kept.'
    );
    if (!confirmed) return;

    try {
      log('Restoring 3 fictional sample cases...', 'info');
      allCases = await window.caseStore.restoreSampleData();
      renderDashboard();
      updateHearingDateConflictWarning();
      log('Sample cases restored safely.', 'success');
    } catch (err) {
      log(`Restore sample cases failed: ${err.message}`, 'error');
      alert(`Could not restore sample cases: ${err.message}`);
    }
  }

  // 8. Tab Switching
  function activateTab(filter) {
    tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.filter === filter));
    currentFilter = filter;

    if (currentFilter === 'traffic') {
      if (casesLoading) casesLoading.classList.add('hidden');
      if (caseCardsList) caseCardsList.classList.add('hidden');
      if (emptyState) emptyState.classList.add('hidden');
      if (trafficDashboard) trafficDashboard.classList.remove('hidden');
      loadTrafficDashboard();
    } else {
      if (trafficDashboard) trafficDashboard.classList.add('hidden');
      renderDashboard();
    }
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activateTab(btn.dataset.filter);
    });
  });

  footerTabLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetFilter = link.dataset.footerTab;
      activateTab(targetFilter);
      const targetBtn = document.querySelector(`.tab-btn[data-filter="${targetFilter}"]`);
      if (targetBtn) {
        targetBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });

  if (footerDiagnosticsLink && diagnosticsDrawer) {
    footerDiagnosticsLink.addEventListener('click', () => {
      diagnosticsDrawer.open = true;
    });
  }

  if (btnRefreshTraffic) {
    btnRefreshTraffic.addEventListener('click', loadTrafficDashboard);
  }

  // 9. Add Case Form Visibility & Toggle
  function openAddForm() {
    if (addCasePanel) {
      addCasePanel.classList.remove('hidden');
      if (!inputHearingDate.value) {
        inputHearingDate.value = getTodayISO();
      }
      updateHearingDateConflictWarning();
      inputCaseNumber.focus();
    }
  }

  function closeAddForm() {
    if (addCasePanel) {
      addCasePanel.classList.add('hidden');
      formAddCase.reset();
      clearFormErrors();
      inputCustomStage.classList.add('hidden');
      if (inputCaseNote) inputCaseNote.value = '';
      selectStage.value = 'Arguments';
    }
  }

  function clearFormErrors() {
    [errCaseNumber, errClientName, errHearingDate].forEach((el) => {
      if (el) el.textContent = '';
    });
    [inputCaseNumber, inputClientName, inputHearingDate].forEach((el) => {
      if (el) el.classList.remove('input-error');
    });
    if (warnHearingDate) {
      warnHearingDate.textContent = '';
      warnHearingDate.classList.add('hidden');
    }
  }

  if (inputHearingDate) {
    inputHearingDate.addEventListener('input', updateHearingDateConflictWarning);
    inputHearingDate.addEventListener('change', updateHearingDateConflictWarning);
  }

  if (btnToggleAddForm) btnToggleAddForm.addEventListener('click', openAddForm);
  if (btnCloseForm) btnCloseForm.addEventListener('click', closeAddForm);
  if (btnCancelAdd) btnCancelAdd.addEventListener('click', closeAddForm);
  if (btnEmptyAddCase) btnEmptyAddCase.addEventListener('click', openAddForm);

  // Custom stage input toggle
  if (selectStage) {
    selectStage.addEventListener('change', () => {
      if (selectStage.value === 'custom') {
        inputCustomStage.classList.remove('hidden');
        inputCustomStage.focus();
      } else {
        inputCustomStage.classList.add('hidden');
      }
    });
  }

  // 10. Add Case Form Validation & Submission
  if (formAddCase) {
    formAddCase.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFormErrors();

      const caseNumber = inputCaseNumber.value.trim();
      const clientName = inputClientName.value.trim();
      const courtroom = inputCourtroom.value.trim() || 'Courtroom Unassigned';
      const hearingDate = inputHearingDate.value;

      let stage = selectStage.value;
      if (stage === 'custom') {
        stage = inputCustomStage.value.trim() || 'Custom Proceedings';
      }

      let hasError = false;

      if (!caseNumber) {
        errCaseNumber.textContent = 'Case Number is required (e.g. CC/1042/2024).';
        inputCaseNumber.classList.add('input-error');
        hasError = true;
      }

      if (!clientName) {
        errClientName.textContent = 'Client Name is required.';
        inputClientName.classList.add('input-error');
        hasError = true;
      }

      if (!hearingDate) {
        errHearingDate.textContent = 'Hearing Date is required.';
        inputHearingDate.classList.add('input-error');
        hasError = true;
      }

      if (hasError) return;

      const notes = inputCaseNote ? inputCaseNote.value.trim() : '';

      try {
        const newCase = await window.caseStore.addCase({
          caseNumber,
          clientName,
          courtroom,
          hearingDate,
          stage,
          notes
        });

        allCases.push(newCase);
        recordTrafficSafe('case_added');
        log(`Added new case: ${newCase.caseNumber} (${newCase.clientName})`, 'success');

        closeAddForm();

        // Switch to 'today' tab if hearing date is today, or 'upcoming' if in future
        const today = getTodayISO();
        if (hearingDate === today && currentFilter !== 'today') {
          currentFilter = 'today';
          tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.filter === 'today'));
        } else if (hearingDate > today && currentFilter === 'today') {
          log(`Case scheduled for future date (${hearingDate}). Visible under 'Upcoming' and 'All Cases'.`, 'info');
        }

        renderDashboard();
      } catch (err) {
        log(`Failed to save case: ${err.message}`, 'error');
        alert(`Error saving case: ${err.message}`);
      }
    });
  }

  // 11. Phase 4: Client Update Generator Modal
  function buildClientUpdateDraft(c) {
    const clientName = c.clientName || 'Client';
    const caseNumber = c.caseNumber || 'N/A';
    const stage = c.stage || 'General';
    const latestNote = c.notes && c.notes.trim()
      ? c.notes.trim()
      : 'No additional hearing note recorded.';

    const lines = [
      `Hello *${clientName}*,`,
      '',
      `Here is the latest update on your case *${caseNumber}*:`,
      `• *Proceeding Stage:* ${stage}`,
      `• *Latest Hearing Note:* ${latestNote}`
    ];

    if (c.hearingDate && String(c.hearingDate).trim()) {
      lines.push(`• *Next Hearing Date:* ${formatDisplayDate(c.hearingDate)}`);
    }

    lines.push('', 'Regards,', 'Advocate Office');
    return lines.join('\n');
  }

  function resetCopyFeedback() {
    if (copyResetTimer) {
      clearTimeout(copyResetTimer);
      copyResetTimer = null;
    }
    if (updateCopyStatus) updateCopyStatus.classList.add('hidden');
    if (btnCopyClientUpdate) {
      btnCopyClientUpdate.classList.remove('btn-copied');
      btnCopyClientUpdate.innerHTML = '<span>📋 Copy Message</span>';
    }
  }

  function openClientUpdateModal(c) {
    if (!clientUpdateModal || !clientUpdateDraft) return;
    resetCopyFeedback();

    if (updateModalSubtitle) {
      updateModalSubtitle.textContent = `${c.caseNumber} • ${c.clientName}`;
    }

    clientUpdateDraft.value = buildClientUpdateDraft(c);
    clientUpdateModal.classList.remove('hidden');
    clientUpdateDraft.focus();
    log(`Opened client update draft for ${c.caseNumber}.`, 'info');
  }

  function closeClientUpdateModal() {
    if (!clientUpdateModal) return;
    clientUpdateModal.classList.add('hidden');
    resetCopyFeedback();
  }

  async function copyClientUpdateDraft() {
    if (!clientUpdateDraft) return;
    const text = clientUpdateDraft.value;
    let copied = false;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (err) {
      // Fallback below handles restricted contexts (e.g. file://)
    }

    if (!copied) {
      try {
        clientUpdateDraft.focus();
        clientUpdateDraft.select();
        clientUpdateDraft.setSelectionRange(0, text.length);
        copied = document.execCommand('copy');
      } catch (err) {
        copied = false;
      }
    }

    if (copied) {
      recordTrafficSafe('client_update_copied');
      if (updateCopyStatus) updateCopyStatus.classList.remove('hidden');
      if (btnCopyClientUpdate) {
        btnCopyClientUpdate.classList.add('btn-copied');
        btnCopyClientUpdate.innerHTML = '<span>Copied ✓</span>';
      }
      log('Copied client update draft to clipboard.', 'success');

      if (copyResetTimer) clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(resetCopyFeedback, 2200);
    } else {
      log('Clipboard copy failed. Please copy the draft manually.', 'warn');
      alert('Could not copy automatically. Please select the draft text and copy it manually.');
    }
  }

  if (btnCopyClientUpdate) {
    btnCopyClientUpdate.addEventListener('click', copyClientUpdateDraft);
  }
  if (btnCloseUpdateModal) {
    btnCloseUpdateModal.addEventListener('click', closeClientUpdateModal);
  }
  if (btnCloseUpdateModalX) {
    btnCloseUpdateModalX.addEventListener('click', closeClientUpdateModal);
  }
  if (clientUpdateModal) {
    clientUpdateModal.addEventListener('click', (e) => {
      if (e.target === clientUpdateModal) {
        closeClientUpdateModal();
      }
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && clientUpdateModal && !clientUpdateModal.classList.contains('hidden')) {
      closeClientUpdateModal();
    }
  });

  // 12. Wire Diagnostics Drawer Actions (Syncs with Dashboard)
  if (btnRunDiagnostics) {
    btnRunDiagnostics.addEventListener('click', async () => {
      log('Running Diagnostics...', 'info');
      const testCase = await window.caseStore.addCase({
        caseNumber: `TEST-${Math.floor(1000 + Math.random() * 9000)}/2026`,
        clientName: 'Diagnostic Client',
        courtroom: 'Hall 99',
        hearingDate: getTodayISO(),
        stage: 'Test Hearing',
        notes: 'Temporary diagnostic record'
      });
      log(`Inserted test record: ${testCase.caseNumber}`, 'success');
      await window.caseStore.deleteCase(testCase.id);
      log('Deleted test record. Diagnostics check OK.', 'success');
      await loadCases();
    });
  }

  if (btnSeedSample) {
    btnSeedSample.addEventListener('click', handleRestoreSampleCases);
  }

  if (btnRestoreSamples) {
    btnRestoreSamples.addEventListener('click', handleRestoreSampleCases);
  }

  if (btnGetCases) {
    btnGetCases.addEventListener('click', async () => {
      try {
        const cases = await window.caseStore.getCases();
        log(`Storage has ${cases.length} case(s).`, 'info');
        cases.forEach((c) => {
          log(`• [${c.caseNumber}] ${c.clientName} - ${c.courtroom} (${c.hearingDate}) | Note: "${c.notes || 'None'}"`, 'info');
        });
      } catch (err) {
        log(`Failed to list cases: ${err.message}`, 'error');
      }
    });
  }

  if (btnClearAll) {
    btnClearAll.addEventListener('click', async () => {
      if (window.caseStore.isDemoUser()) {
        alert('Clearing all storage is disabled for the shared demo account. Use "Restore Sample Cases" instead.');
        return;
      }
      if (confirm('Clear all stored case data?')) {
        try {
          await window.caseStore.clearAll();
          allCases = [];
          renderDashboard();
          updateHearingDateConflictWarning();
          log('All storage cleared.', 'warn');
        } catch (err) {
          log(`Failed to clear storage: ${err.message}`, 'error');
          alert(err.message);
        }
      }
    });
  }

  // Wire Auth Events
  async function performLogin(email, password) {
    clearAuthError();
    if (!email || !password) {
      showAuthError('Please enter both email and password.');
      return;
    }

    setLoginDisabled(true);
    if (btnLoginSubmit) btnLoginSubmit.innerHTML = '<span>Signing in...</span>';

    try {
      const data = await window.caseStore.signIn(email, password);
      if (data && data.session) {
        await handleAuthenticatedSession(data.session);
      }
    } catch (err) {
      showAuthError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setLoginDisabled(false);
      if (btnLoginSubmit) btnLoginSubmit.innerHTML = '<span>Sign In</span>';
    }
  }

  if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      await performLogin(inputLoginEmail.value.trim(), inputLoginPassword.value);
    });
  }

  if (btnDemoLogin) {
    btnDemoLogin.addEventListener('click', async () => {
      const demo = window.APP_CONFIG && window.APP_CONFIG.demoAccount;
      if (!demo || !demo.email || !demo.password) return;
      if (inputLoginEmail) inputLoginEmail.value = demo.email;
      if (inputLoginPassword) inputLoginPassword.value = demo.password;
      await performLogin(demo.email, demo.password);
    });
  }

  if (btnSignOut) {
    btnSignOut.addEventListener('click', async () => {
      try {
        await window.caseStore.signOut();
        showSignedOutView();
      } catch (err) {
        alert(`Sign out failed: ${err.message}`);
      }
    });
  }

  // Initial execution
  syncDemoCredsDisplay();
  const storageInfo = await initializeStorage();

  if (!storageInfo || !storageInfo.configured) {
    if (authSetupBanner) authSetupBanner.classList.remove('hidden');
    setLoginDisabled(true);
    showSignedOutView();
    return;
  }

  if (authSetupBanner) authSetupBanner.classList.add('hidden');
  setLoginDisabled(false);

  window.caseStore.onAuthStateChange((_event, session) => {
    handleAuthenticatedSession(session);
  });

  try {
    const { session } = await window.caseStore.getSession();
    await handleAuthenticatedSession(session);
  } catch (err) {
    showAuthError(err.message || 'Unable to verify session.');
    showSignedOutView();
  }
});

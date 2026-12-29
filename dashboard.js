/**
 * Smart-Advocate-Assistant - Public Product Dashboard (`dashboard.html`)
 *
 * Reads live Supabase data when an authenticated session is active, and
 * gracefully falls back to representative fictional demo metrics when opened
 * publicly without logging in.
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Header & Source Banner Elements
  const dashStatusDot = document.getElementById('dash-status-dot');
  const dashModeText = document.getElementById('dash-mode-text');
  const dashSourceTitle = document.getElementById('dash-source-title');
  const dashSourceDesc = document.getElementById('dash-source-desc');
  const btnDashRefresh = document.getElementById('btn-dash-refresh');
  const btnDashSignin = document.getElementById('btn-dash-signin');

  // KPI Elements
  const kpiTotalCases = document.getElementById('kpi-total-cases');
  const kpiTotalSub = document.getElementById('kpi-total-sub');
  const kpiTodayHearings = document.getElementById('kpi-today-hearings');
  const kpiTodaySub = document.getElementById('kpi-today-sub');
  const kpiUpcomingHearings = document.getElementById('kpi-upcoming-hearings');
  const kpiUpcomingSub = document.getElementById('kpi-upcoming-sub');
  const kpiTrafficVisits = document.getElementById('kpi-traffic-visits');
  const kpiTrafficSub = document.getElementById('kpi-traffic-sub');

  // Breakdown Panels
  const dashCasesScope = document.getElementById('dash-cases-scope');
  const dashStageBars = document.getElementById('dash-stage-bars');
  const dashScheduleSnapshot = document.getElementById('dash-schedule-snapshot');
  const dashTrafficScope = document.getElementById('dash-traffic-scope');
  const dashTrafficBars = document.getElementById('dash-traffic-bars');
  const dashDailyList = document.getElementById('dash-daily-list');

  // Diagnostics Summary
  const diagUpdatedAt = document.getElementById('diag-updated-at');
  const diagStorageMode = document.getElementById('diag-storage-mode');
  const diagConfigStatus = document.getElementById('diag-config-status');
  const diagAuthSession = document.getElementById('diag-auth-session');

  function getLocalDateISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr) return 'Unset';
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
  }

  function getDemoFallbackData() {
    const today = getLocalDateISO(0);
    const tomorrow = getLocalDateISO(1);
    const yesterday = getLocalDateISO(-1);

    return {
      cases: [
        {
          caseNumber: 'CC/1042/2024',
          clientName: 'Rajesh Sharma',
          courtroom: 'Court Hall 4',
          hearingDate: today,
          stage: 'Arguments',
          notes: 'Arguments concluded on interim bail. Order reserved for 4:00 PM.'
        },
        {
          caseNumber: 'OS/512/2023',
          clientName: 'Priya Mehra',
          courtroom: 'Court Hall 12',
          hearingDate: today,
          stage: 'Cross Examination',
          notes: 'PW-1 examined and discharged. Adjourned for PW-2.'
        },
        {
          caseNumber: 'ARB/88/2024',
          clientName: 'Apex Logistics Ltd.',
          courtroom: 'Arbitration Room B',
          hearingDate: tomorrow,
          stage: 'Framing of Issues',
          notes: 'Draft issues submitted to sole arbitrator.'
        }
      ],
      traffic: {
        totals: {
          app_visit: 12,
          case_added: 5,
          note_saved: 7,
          client_update_copied: 4
        },
        daily: [
          { date: today, app_visit: 7, case_added: 3, note_saved: 4, client_update_copied: 3 },
          { date: yesterday, app_visit: 5, case_added: 2, note_saved: 3, client_update_copied: 1 }
        ]
      }
    };
  }

  function createBarRow(label, count, maxCount, fillClass = '') {
    const pct = maxCount > 0 ? Math.max(6, Math.round((count / maxCount) * 100)) : 0;
    const row = document.createElement('div');
    row.className = 'dash-bar-row';
    row.innerHTML = `
      <div class="dash-bar-meta">
        <span>${escapeHtml(label)}</span>
        <span class="dash-bar-count">${count}</span>
      </div>
      <div class="dash-bar-track">
        <div class="dash-bar-fill ${fillClass}" style="width: ${count > 0 ? pct : 0}%"></div>
      </div>
    `;
    return row;
  }

  function renderCaseAnalytics(cases, isLive) {
    const today = getLocalDateISO(0);
    const todayCases = cases.filter((c) => c.hearingDate === today);
    const upcomingCases = cases.filter((c) => c.hearingDate > today);
    const notedCases = cases.filter((c) => c.notes && c.notes.trim().length > 0);

    const dateCounts = {};
    cases.forEach((c) => {
      if (c.hearingDate) {
        dateCounts[c.hearingDate] = (dateCounts[c.hearingDate] || 0) + 1;
      }
    });
    const conflictCases = cases.filter((c) => c.hearingDate && dateCounts[c.hearingDate] > 1);

    if (kpiTotalCases) kpiTotalCases.textContent = cases.length;
    if (kpiTotalSub) kpiTotalSub.textContent = `${notedCases.length} with hearing notes`;
    if (kpiTodayHearings) kpiTodayHearings.textContent = todayCases.length;
    if (kpiTodaySub) {
      kpiTodaySub.textContent = conflictCases.length > 0
        ? `${conflictCases.length} cases share a hearing date`
        : 'No date overlaps today';
    }
    if (kpiUpcomingHearings) kpiUpcomingHearings.textContent = upcomingCases.length;
    if (kpiUpcomingSub) kpiUpcomingSub.textContent = 'Scheduled strictly after today';

    if (dashCasesScope) {
      dashCasesScope.textContent = isLive ? 'Live Supabase Diary' : 'Fictional Demo Sample';
    }

    if (dashStageBars) {
      dashStageBars.innerHTML = '';
      const total = Math.max(cases.length, 1);

      dashStageBars.appendChild(createBarRow("Today's Hearings", todayCases.length, total, 'is-gold'));
      dashStageBars.appendChild(createBarRow('Upcoming Hearings (> today)', upcomingCases.length, total, ''));
      dashStageBars.appendChild(createBarRow('Cases with Quick Notes', notedCases.length, total, 'is-success'));
      dashStageBars.appendChild(createBarRow('Same-Date Conflict Flags', conflictCases.length, total, 'is-gold'));

      const stageCounts = {};
      cases.forEach((c) => {
        const s = c.stage || 'General';
        stageCounts[s] = (stageCounts[s] || 0) + 1;
      });
      Object.keys(stageCounts).forEach((stageName) => {
        dashStageBars.appendChild(createBarRow(`Stage: ${stageName}`, stageCounts[stageName], total, ''));
      });
    }

    if (dashScheduleSnapshot) {
      dashScheduleSnapshot.innerHTML = '';
      const sorted = [...cases]
        .sort((a, b) => (a.hearingDate || '').localeCompare(b.hearingDate || ''))
        .slice(0, 4);

      if (sorted.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'traffic-status-msg';
        empty.textContent = 'No cases currently stored.';
        dashScheduleSnapshot.appendChild(empty);
      } else {
        sorted.forEach((c) => {
          const item = document.createElement('div');
          item.className = 'dash-mini-case';
          const dateLabel = c.hearingDate === today ? 'Today' : formatDisplayDate(c.hearingDate);
          item.innerHTML = `
            <div>
              <strong>${escapeHtml(c.caseNumber)}</strong> · ${escapeHtml(c.stage || 'General')}
            </div>
            <span class="traffic-pill">${escapeHtml(dateLabel)}</span>
          `;
          dashScheduleSnapshot.appendChild(item);
        });
      }
    }
  }

  function renderTrafficAnalytics(traffic, isLive) {
    const totals = (traffic && traffic.totals) || {
      app_visit: 0,
      case_added: 0,
      note_saved: 0,
      client_update_copied: 0
    };

    if (kpiTrafficVisits) kpiTrafficVisits.textContent = totals.app_visit || 0;
    if (kpiTrafficSub) {
      kpiTrafficSub.textContent = isLive
        ? 'Authenticated page loads (live)'
        : 'Sample page-load metric (demo preview)';
    }

    if (dashTrafficScope) {
      dashTrafficScope.textContent = isLive ? 'Live Aggregate Counts' : 'Sample Preview Counts';
    }

    if (dashTrafficBars) {
      dashTrafficBars.innerHTML = '';
      const maxVal = Math.max(
        totals.app_visit || 0,
        totals.case_added || 0,
        totals.note_saved || 0,
        totals.client_update_copied || 0,
        1
      );
      dashTrafficBars.appendChild(createBarRow('App Visits (Authenticated Page Loads)', totals.app_visit || 0, maxVal, ''));
      dashTrafficBars.appendChild(createBarRow('Cases Added', totals.case_added || 0, maxVal, 'is-gold'));
      dashTrafficBars.appendChild(createBarRow('Notes Saved', totals.note_saved || 0, maxVal, 'is-success'));
      dashTrafficBars.appendChild(createBarRow('Client Updates Copied', totals.client_update_copied || 0, maxVal, ''));
    }

    if (dashDailyList) {
      dashDailyList.innerHTML = '';
      const daily = (traffic && traffic.daily) || [];
      if (daily.length === 0) {
        const msg = document.createElement('p');
        msg.className = 'traffic-status-msg';
        msg.textContent = 'No daily aggregate traffic rows recorded yet.';
        dashDailyList.appendChild(msg);
      } else {
        daily.forEach((day) => {
          const row = document.createElement('div');
          row.className = 'traffic-daily-row';
          row.innerHTML = `
            <span class="traffic-daily-date">${escapeHtml(formatDisplayDate(day.date))}</span>
            <div class="traffic-daily-counts">
              <span class="traffic-pill">Visits: ${day.app_visit}</span>
              <span class="traffic-pill">Cases: ${day.case_added}</span>
              <span class="traffic-pill">Notes: ${day.note_saved}</span>
              <span class="traffic-pill">Copies: ${day.client_update_copied}</span>
            </div>
          `;
          dashDailyList.appendChild(row);
        });
      }
    }
  }

  async function loadDashboard() {
    const fallback = getDemoFallbackData();
    let isLive = false;
    let cases = fallback.cases;
    let traffic = fallback.traffic;

    try {
      const storageInfo = await window.caseStore.init();
      const configured = Boolean(storageInfo && storageInfo.configured);

      if (diagConfigStatus) {
        diagConfigStatus.textContent = configured ? 'Configured (Public Anon Key)' : 'Placeholders / Unconfigured';
        diagConfigStatus.className = `dash-diag-value ${configured ? 'is-ok' : 'is-demo'}`;
      }

      if (configured) {
        const { session } = await window.caseStore.getSession();
        if (session && session.user) {
          isLive = true;
          const [liveCases, liveTraffic] = await Promise.all([
            window.caseStore.getCases(),
            window.caseStore.getTrafficStats(7).catch(() => fallback.traffic)
          ]);
          cases = liveCases;
          traffic = liveTraffic;

          if (dashStatusDot) dashStatusDot.classList.add('active');
          if (dashModeText) dashModeText.textContent = 'Live Supabase Session';
          if (dashSourceTitle) dashSourceTitle.textContent = 'Live Shared Supabase Metrics';
          if (dashSourceDesc) {
            dashSourceDesc.textContent = `Showing live RLS-protected diary and aggregate traffic counts for ${session.user.email}.`;
          }
          if (btnDashSignin) btnDashSignin.textContent = '⚖️ Open Case Diary';
          if (diagStorageMode) {
            diagStorageMode.textContent = 'Supabase Cloud (RLS Active)';
            diagStorageMode.className = 'dash-diag-value is-ok';
          }
          if (diagAuthSession) {
            diagAuthSession.textContent = `Authenticated (${session.user.email})`;
            diagAuthSession.className = 'dash-diag-value is-ok';
          }
        }
      }

      if (!isLive) {
        if (dashStatusDot) dashStatusDot.classList.add('active');
        if (dashModeText) dashModeText.textContent = 'Public Demo Overview';
        if (dashSourceTitle) dashSourceTitle.textContent = 'Public Product Dashboard (Demo Fallback Metrics)';
        if (dashSourceDesc) {
          dashSourceDesc.textContent = configured
            ? 'Showing fictional sample metrics for public review. Sign in on the main app to view live Supabase records.'
            : 'Supabase keys are not configured yet; showing fictional sample metrics for preview.';
        }
        if (btnDashSignin) btnDashSignin.textContent = '🔐 Sign In on Main App';
        if (diagStorageMode) {
          diagStorageMode.textContent = configured
            ? 'Demo Fallback Preview (RLS Protected)'
            : 'Demo Fallback Preview (Unconfigured)';
          diagStorageMode.className = 'dash-diag-value is-demo';
        }
        if (diagAuthSession) {
          diagAuthSession.textContent = 'Public Visitor (Sign in for live sync)';
          diagAuthSession.className = 'dash-diag-value is-demo';
        }
      }
    } catch (err) {
      console.warn('[Dashboard] Falling back to demo metrics:', err);
      if (dashModeText) dashModeText.textContent = 'Demo Preview Mode';
      if (dashSourceTitle) dashSourceTitle.textContent = 'Public Product Dashboard (Demo Fallback Metrics)';
      if (dashSourceDesc) {
        dashSourceDesc.textContent = 'Showing fictional sample metrics while offline or unauthenticated.';
      }
      if (diagStorageMode) {
        diagStorageMode.textContent = 'Demo Fallback Preview';
        diagStorageMode.className = 'dash-diag-value is-demo';
      }
      if (diagConfigStatus) {
        diagConfigStatus.textContent = 'Fallback Active';
        diagConfigStatus.className = 'dash-diag-value is-demo';
      }
      if (diagAuthSession) {
        diagAuthSession.textContent = 'Not Signed In';
        diagAuthSession.className = 'dash-diag-value is-demo';
      }
    }

    renderCaseAnalytics(cases, isLive);
    renderTrafficAnalytics(traffic, isLive);

    if (diagUpdatedAt) {
      diagUpdatedAt.textContent = `Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
  }

  if (btnDashRefresh) {
    btnDashRefresh.addEventListener('click', loadDashboard);
  }

  await loadDashboard();
});

// ============================================================
//  Student Dashboard — wired to backend (no backend changes)
// ============================================================

const API = 'http://localhost:8080/api';

function authHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
}

function $(id) { return document.getElementById(id); }

// ---------- Element refs ----------
const sidebar = $('sidebar');
const main = $('main');
const toggleBtn = $('sidebarToggle');
const logoutBtn = $('logoutBtn');

// ---------- Sidebar ----------
const savedState = localStorage.getItem('sidebarCollapsed');
if (savedState === 'true') { sidebar.classList.add('collapsed'); main.classList.add('expanded'); }
toggleBtn.addEventListener('click', () => {
  sidebar.classList.toggle('collapsed');
  main.classList.toggle('expanded');
  localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
});
if (window.innerWidth < 900) { sidebar.classList.add('collapsed'); main.classList.add('expanded'); }

logoutBtn.addEventListener('click', () => {
  if (!confirm('Log out?')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
});

// ============================================================
//  Auth guard
// ============================================================
function redirectIfUnauthorized(res) {
  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
    return true;
  }
  return false;
}

// ============================================================
//  Welcome — name, date, student number, campus
// ============================================================
async function loadWelcome() {
  const heading = $('welcomeHeading');
  const sub = $('welcomeSub');
  const avatar = $('topbarAvatar');

  const today = new Date().toLocaleDateString('en-ZA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  try {
    const res = await fetch(`${API}/auth/me`, { headers: authHeaders() });
    if (redirectIfUnauthorized(res)) return;
    if (!res.ok) throw new Error('Failed to load user');

    const user = await res.json();
    const first = user.firstName || 'Student';

    if (heading) heading.textContent = `Welcome back, ${first} 👋`;
    if (avatar) avatar.textContent = first.charAt(0).toUpperCase();

    const parts = [today];
    parts.push(user.role === 'STUDENT' ? 'Student' : (user.role || 'User'));
    if (user.studentNumber) parts.push(`<span class="accent">${escapeHtml(user.studentNumber)}</span>`);
    if (user.campus) parts.push(`${escapeHtml(user.campus)} Campus`);
    if (sub) sub.innerHTML = parts.join(' · ');
  } catch (err) {
    console.error(err);
    if (sub) sub.textContent = today;
  }
}

// ============================================================
//  Schedule — fetch slots + modules + venues in parallel
//  and map IDs to names on the client
// ============================================================
async function loadSchedule() {
  const titleEl = $('nextClassTitle');
  const metaEl = $('nextClassMeta');
  const pillEl = $('nextClassPill');
  const listEl = $('scheduleList');
  const statClasses = $('statClasses');

  try {
    // Fetch slots, modules, venues in parallel
    const [slotsRes, modulesRes, venuesRes] = await Promise.all([
      fetch(`${API}/timetable/my`, { headers: authHeaders() }),
      fetch(`${API}/modules`,     { headers: authHeaders() }),
      fetch(`${API}/venues`,      { headers: authHeaders() }),
    ]);

    if (redirectIfUnauthorized(slotsRes)) return;
    if (!slotsRes.ok) throw new Error('Failed to load timetable');

    const slots   = slotsRes.ok  ? await slotsRes.json()  : [];
    const modules = modulesRes.ok ? await modulesRes.json() : [];
    const venues  = venuesRes.ok  ? await venuesRes.json()  : [];

    // Maps for ID -> name lookups
    const moduleById = {};
    (modules || []).forEach(m => {
      moduleById[m.id] = {
        code: m.code || m.moduleCode || '',
        name: m.name || m.moduleName || m.title || ''
      };
    });

    const venueById = {};
    (venues || []).forEach(v => {
      venueById[v.id] = v.name || v.venueName || '';
    });

    // Today (1-5 = Mon-Fri)
    const jsDay = new Date().getDay();
    const todayNum = (jsDay >= 1 && jsDay <= 5) ? jsDay : null;

    // Filter to today and sort by startTime
    const todaySlots = (slots || [])
      .filter(s => s.dayOfWeek === todayNum)
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

    if (statClasses) statClasses.textContent = todaySlots.length;

    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();

    function timeToMin(t) {
      if (!t) return 0;
      const parts = String(t).split(':');
      return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0);
    }

    // Render today's schedule list
    if (listEl) {
      listEl.innerHTML = '';
      if (todaySlots.length === 0) {
        listEl.innerHTML = '<p style="padding:16px;color:var(--ink-dim);">No classes today.</p>';
      } else {
        todaySlots.forEach(slot => {
          const startMin = timeToMin(slot.startTime);
          const endMin = timeToMin(slot.endTime);

          let cls = '';
          let pill = '';
          if (endMin < nowMin) {
            cls = 'done';
            pill = '<span class="pill pill-done">Done</span>';
          } else if (startMin <= nowMin && nowMin < endMin) {
            cls = 'now';
            pill = '<span class="pill pill-live">Now</span>';
          }

          const mod = moduleById[slot.moduleId] || { code: '', name: '' };
          const venueName = venueById[slot.venueId] || '';

          const div = document.createElement('div');
          div.className = 'schedule-item ' + cls;
          div.innerHTML = `
            <span class="schedule-time">${escapeHtml((slot.startTime || '').slice(0, 5) || '—')}</span>
            <div class="schedule-info">
              <span class="schedule-title">${escapeHtml(mod.code)}${mod.code && mod.name ? ' — ' : ''}${escapeHtml(mod.name || 'Module')}</span>
              <span class="schedule-sub">${escapeHtml(venueName)}${slot.groupName ? ' · ' + escapeHtml(slot.groupName) : ''}</span>
            </div>
            ${pill}
          `;
          listEl.appendChild(div);
        });
      }
    }

    // Next class — first today slot that hasn't ended yet
    const next = todaySlots.find(s => timeToMin(s.endTime) > nowMin);

    if (!next) {
      if (titleEl) titleEl.textContent = 'No more classes today';
      if (metaEl) metaEl.innerHTML = '';
      if (pillEl) pillEl.textContent = 'Done';
      return;
    }

    const mod = moduleById[next.moduleId] || { code: '', name: '' };
    const venueName = venueById[next.venueId] || '—';

    if (titleEl) titleEl.textContent = `${mod.code}${mod.code && mod.name ? ' — ' : ''}${mod.name || 'Class'}`;

    if (pillEl) {
      const startMin = timeToMin(next.startTime);
      const diff = startMin - nowMin;
      pillEl.textContent = diff > 0 ? `in ${diff} min` : 'Now';
    }

    if (metaEl) {
      metaEl.innerHTML = `
        <div class="meta-item">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
          </svg>
          <span>${escapeHtml((next.startTime || '').slice(0, 5))} — ${escapeHtml((next.endTime || '').slice(0, 5))}</span>
        </div>
        <div class="meta-item">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
          </svg>
          <span>${escapeHtml(venueName)}</span>
        </div>
        ${next.groupName ? `
        <div class="meta-item">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
          </svg>
          <span>${escapeHtml(next.groupName)}</span>
        </div>` : ''}
      `;
    }
  } catch (err) {
    console.error(err);
    if (titleEl) titleEl.textContent = 'Could not load timetable';
    if (metaEl) metaEl.innerHTML = '';
    if (listEl) listEl.innerHTML = '<p style="padding:16px;color:var(--ink-dim);">Failed to load schedule.</p>';
  }
}

// ============================================================
//  Events + News + Study group stats
// ============================================================
async function loadEvents() {
  const listEl = $('eventsList');
  const statEvents = $('statEvents');
  if (!listEl) return;

  try {
    const res = await fetch(`${API}/events`, { headers: authHeaders() });
    if (redirectIfUnauthorized(res)) return;
    if (!res.ok) throw new Error('Failed to load events');

    const events = await res.json();
    const upcoming = (events || [])
      .filter(e => e.date && new Date(e.date) >= new Date(new Date().toDateString()))
      .slice(0, 3);

    if (statEvents) statEvents.textContent = upcoming.length;

    listEl.innerHTML = '';
    if (upcoming.length === 0) {
      listEl.innerHTML = '<p style="padding:16px;color:var(--ink-dim);">No upcoming events.</p>';
      return;
    }
    upcoming.forEach(e => {
      const d = new Date(e.date);
      const day = d.getDate();
      const mon = d.toLocaleDateString('en-ZA', { month: 'short' });

      const div = document.createElement('div');
      div.className = 'mini-item';
      div.innerHTML = `
        <div class="mini-date"><span class="d">${day}</span><span class="m">${mon}</span></div>
        <div class="mini-info">
          <span class="mini-title">${escapeHtml(e.title || 'Event')}</span>
          <span class="mini-sub">${escapeHtml(e.venue || '')}${e.time ? ' · ' + escapeHtml(e.time) : ''}</span>
        </div>
      `;
      listEl.appendChild(div);
    });
  } catch (err) {
    console.error(err);
    listEl.innerHTML = '<p style="padding:16px;color:var(--ink-dim);">Failed to load events.</p>';
  }
}

async function loadNews() {
  const listEl = $('newsList');
  if (!listEl) return;

  try {
    const res = await fetch(`${API}/news`, { headers: authHeaders() });
    if (redirectIfUnauthorized(res)) return;
    if (!res.ok) throw new Error('Failed to load news');

    const news = await res.json();
    const top = (news || []).slice(0, 2);

    listEl.innerHTML = '';
    if (top.length === 0) {
      listEl.innerHTML = '<p style="padding:16px;color:var(--ink-dim);">No faculty news yet.</p>';
      return;
    }
    top.forEach(n => {
      const div = document.createElement('div');
      div.className = 'mini-item';
      div.innerHTML = `
        <div class="mini-icon icon-red">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
        </div>
        <div class="mini-info">
          <span class="mini-title">${escapeHtml(n.title || 'News')}</span>
          <span class="mini-sub">${escapeHtml(n.authorName || 'Faculty')} · ${formatRelativeTime(n.createdAt)}</span>
        </div>
      `;
      listEl.appendChild(div);
    });
  } catch (err) {
    console.error(err);
    listEl.innerHTML = '<p style="padding:16px;color:var(--ink-dim);">Failed to load news.</p>';
  }
}

async function loadGroupsStats() {
  const statGroups = $('statGroups');
  if (!statGroups) return;

  try {
    const res = await fetch(`${API}/study-groups`, { headers: authHeaders() });
    if (!res.ok) return;
    const groups = await res.json();
    const mine = (groups || []).filter(g => g.myRole).length;
    statGroups.textContent = mine;
  } catch (err) {
    console.error(err);
  }
}

// ============================================================
//  Helpers
// ============================================================
function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function formatRelativeTime(iso) {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diffMs / 60000);
  const h = Math.floor(diffMs / 3600000);
  const d = Math.floor(diffMs / 86400000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d === 1) return 'yesterday';
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

// ============================================================
//  Init
// ============================================================
loadWelcome();
loadSchedule();
loadEvents();
loadNews();
loadGroupsStats();
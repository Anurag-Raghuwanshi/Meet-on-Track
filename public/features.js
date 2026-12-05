/* Meet on Track — new features: feasibility, distance gap, smart alerts,
 * planner (reverse planning + pickup), live GPS tracking, quick messages, PWA. */
(function () {
  const App = window.MeetApp;
  if (!App) return;
  const { api, showToast, escapeHtml } = App;
  const $ = (id) => document.getElementById(id);
  const IST_OFFSET_MS = 330 * 60000; // timetable times are IST stored as UTC labels

  const live = {
    meetupId: null,
    source: null,
    watchId: null,
    lastSentAt: 0,
    lastOwnPost: 0,
    room: null,
  };
  let scheduledAlertTimers = [];

  const LEVEL_CLASS = {
    COMFORTABLE: 'lvl-comfortable',
    TIGHT: 'lvl-tight',
    WAVE_ONLY: 'lvl-wave',
    NOT_POSSIBLE: 'lvl-not',
  };
  // same words as the home page, so one result never has two different names
  const LEVEL_LABEL = {
    COMFORTABLE: 'Easy to meet',
    TIGHT: 'Possible — be quick',
    WAVE_ONLY: 'Trains only pass each other',
    NOT_POSSIBLE: 'Hard to meet',
  };
  const LEVEL_COLOR = {
    COMFORTABLE: '#16a34a',
    TIGHT: '#d97706',
    WAVE_ONLY: '#2563eb',
    NOT_POSSIBLE: '#e11d48',
  };

  function hhmm(ms) {
    const d = new Date(ms);
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  }

  function todayStr() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  // ---------------------------------------------------------------------------
  // Feasibility gauge
  // ---------------------------------------------------------------------------
  function renderFeasibility(calc) {
    const box = $('feasibilityBox');
    const f = calc.feasibility;
    if (!f) {
      box.innerHTML = '';
      return;
    }
    const color = LEVEL_COLOR[f.level] || '#94a3b8';
    const r = 44;
    const circ = 2 * Math.PI * r;
    const dash = (Math.max(0, Math.min(100, f.score)) / 100) * circ;
    box.className = `feasibility ${LEVEL_CLASS[f.level] || ''}`;
    box.innerHTML = `
      <div class="feas-top">
        <svg class="feas-ring" viewBox="0 0 110 110" aria-hidden="true">
          <circle cx="55" cy="55" r="${r}" class="ring-bg"></circle>
          <circle cx="55" cy="55" r="${r}" class="ring-val" stroke="${color}"
            stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 55 55)"></circle>
          <text x="55" y="53" text-anchor="middle" class="ring-score">${f.score}</text>
          <text x="55" y="70" text-anchor="middle" class="ring-unit">/ 100</text>
        </svg>
        <div>
          <span class="feas-kicker">Can you actually meet?</span>
          <span class="feas-label">${escapeHtml(LEVEL_LABEL[f.level] || f.label)}</span>
        </div>
      </div>
      <ul class="feas-reasons">${f.reasons.map((r2) => `<li>${escapeHtml(r2)}</li>`).join('')}</ul>
      ${f.fallback ? `<div class="feas-fallback">${escapeHtml(f.fallback.message)}</div>` : ''}
    `;
  }

  // ---------------------------------------------------------------------------
  // Distance gap chart
  // ---------------------------------------------------------------------------
  let gapGeom = null;
  let lastCursor = null;
  function renderGapChart(calc) {
    const wrap = $('gapChart');
    const pts = (calc.gapSeries && calc.gapSeries.points) || [];
    if (pts.length < 2) {
      gapGeom = null;
      wrap.innerHTML = '<div class="empty-state">The two journeys do not overlap in time, so there is no live gap to show.</div>';
      return;
    }
    const W = Math.max(320, Math.round(wrap.clientWidth || 640));
    const H = 200;
    const L = 46;
    const R = 14;
    const T = 16;
    const B = 28;
    const t0 = pts[0].ms;
    const t1 = pts[pts.length - 1].ms;
    const maxKm = Math.max(10, ...pts.map((p) => p.km)) * 1.1;
    const x = (ms) => L + ((ms - t0) / (t1 - t0)) * (W - L - R);
    const y = (km) => T + (1 - km / maxKm) * (H - T - B);
    gapGeom = { x, y, t0, t1, H, T, B };

    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.ms).toFixed(1)} ${y(p.km).toFixed(1)}`).join(' ');
    const area = `${line} L${x(t1).toFixed(1)} ${y(0)} L${x(t0).toFixed(1)} ${y(0)} Z`;
    const minPt = pts.reduce((a, b) => (b.km < a.km ? b : a));
    const ticks = [0, 0.5, 1].map((f) => Math.round(maxKm * f));

    wrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="gap-svg">
        <defs>
          <linearGradient id="gapFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#6d28d9" stop-opacity="0.22" />
            <stop offset="1" stop-color="#6d28d9" stop-opacity="0.02" />
          </linearGradient>
          <linearGradient id="gapStroke" x1="0" x2="1">
            <stop offset="0" stop-color="#e11d48" /><stop offset="1" stop-color="#6d28d9" />
          </linearGradient>
        </defs>
        ${ticks
          .map(
            (km) => `<line x1="${L}" x2="${W - R}" y1="${y(km)}" y2="${y(km)}" class="gap-grid"></line>
                 <text x="${L - 8}" y="${y(km) + 4}" text-anchor="end" class="gap-axis">${km} km</text>`
          )
          .join('')}
        <path d="${area}" fill="url(#gapFill)"></path>
        <path d="${line}" fill="none" stroke="url(#gapStroke)" stroke-width="2.5" stroke-linejoin="round"></path>
        <circle cx="${x(minPt.ms)}" cy="${y(minPt.km)}" r="5" class="gap-min"></circle>
        <text x="${Math.min(W - R - 90, x(minPt.ms) + 8)}" y="${Math.max(T + 12, y(minPt.km) - 8)}" class="gap-min-label">closest ${minPt.km} km · ${hhmm(minPt.ms)}</text>
        <text x="${L}" y="${H - 8}" class="gap-axis">${hhmm(t0)}</text>
        <text x="${W - R}" y="${H - 8}" text-anchor="end" class="gap-axis">${hhmm(t1)}</text>
        <line id="gapCursor" x1="0" x2="0" y1="${T}" y2="${H - B}" class="gap-cursor"></line>
        <circle id="gapCursorDot" r="4.5" class="gap-cursor-dot"></circle>
      </svg>`;
  }

  function moveGapCursor(cursorMs, separationKm) {
    lastCursor = { cursorMs, separationKm };
    $('gapNowValue').textContent = `${separationKm.toFixed(1)} km`;
    if (!gapGeom) return;
    const c = $('gapCursor');
    const d = $('gapCursorDot');
    if (!c || !d) return;
    const inside = cursorMs >= gapGeom.t0 && cursorMs <= gapGeom.t1;
    c.style.display = inside ? '' : 'none';
    d.style.display = inside ? '' : 'none';
    if (!inside) return;
    const cx = gapGeom.x(cursorMs);
    c.setAttribute('x1', cx);
    c.setAttribute('x2', cx);
    d.setAttribute('cx', cx);
    d.setAttribute('cy', gapGeom.y(separationKm));
  }

  // ---------------------------------------------------------------------------
  // Smart alerts, calendar and WhatsApp
  // ---------------------------------------------------------------------------
  const ALERT_ICON = { REMINDER: 'i-bell', GET_READY: 'i-bell', MEET_NOW: 'i-pin', CROSSING: 'i-swap', OVERTAKE: 'i-swap' };

  function renderAlerts(calc) {
    const list = $('alertsList');
    const alerts = calc.alerts || [];
    if (!alerts.length) {
      list.innerHTML = '<div class="empty-state small">No alerts — the trains never come close enough on these dates.</div>';
      return;
    }
    list.innerHTML = alerts
      .map(
        (a) => `
      <div class="alert-item alert-${a.type.toLowerCase()}">
        <span class="alert-ico"><svg class="ico"><use href="#${ALERT_ICON[a.type] || 'i-bell'}" /></svg></span>
        <div class="alert-body">
          <strong>${escapeHtml(a.title)}</strong>
          <span class="muted">${escapeHtml(a.message)}</span>
        </div>
        <span class="alert-time mono">${escapeHtml(a.display.slice(-5))}<small>${escapeHtml(a.display.slice(0, 6))}</small></span>
      </div>`
      )
      .join('');
  }

  async function notify(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
      if (reg) reg.showNotification(title, { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' });
      else new Notification(title, { body, icon: '/icons/icon-192.png' });
    } catch {
      /* notifications are optional */
    }
  }

  function scheduleAlerts(calc) {
    scheduledAlertTimers.forEach(clearTimeout);
    scheduledAlertTimers = [];
    const now = Date.now();
    let count = 0;
    for (const a of calc.alerts || []) {
      const realMs = a.atMs - IST_OFFSET_MS;
      const wait = realMs - now;
      if (wait > 0 && wait < 24 * 3600 * 1000) {
        scheduledAlertTimers.push(setTimeout(() => notify(a.title, a.message), wait));
        count++;
      }
    }
    return count;
  }

  async function enableAlerts() {
    const calc = App.state.currentCalc;
    if (!calc) return;
    if (!('Notification' in window)) {
      showToast('This browser does not support notifications.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      showToast('Notifications are blocked. Allow them in the browser settings.');
      return;
    }
    const n = scheduleAlerts(calc);
    notify('Alerts are on', n ? `${n} alert(s) scheduled for the next 24 hours.` : 'You will be notified when the plan changes.');
    showToast(n ? `${n} alert(s) scheduled` : 'Alerts on — none fall in the next 24 hours.');
  }

  function icsDate(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}00`;
  }

  function downloadCalendar() {
    const calc = App.state.currentCalc;
    const pm = calc && calc.verdict.primaryMeet;
    if (!pm) {
      showToast('There is no meeting time to add.');
      return;
    }
    const start = pm.meetMs - 10 * 60000;
    const end = pm.meetMs + 10 * 60000;
    const where = pm.nearestStation ? `${pm.nearestStation.name} (${pm.nearestStation.code})` : '';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Meet on Track//EN',
      'BEGIN:VEVENT',
      `UID:${Date.now()}@meet-on-track`,
      `DTSTAMP:${icsDate(Date.now() + IST_OFFSET_MS)}Z`,
      `DTSTART;TZID=Asia/Kolkata:${icsDate(start)}`,
      `DTEND;TZID=Asia/Kolkata:${icsDate(end)}`,
      `SUMMARY:Meet ${calc.meta.personA} & ${calc.meta.personB} — trains ${calc.timelineA.train_number} × ${calc.timelineB.train_number}`,
      `LOCATION:${where}`,
      `DESCRIPTION:${calc.verdict.headline.replace(/[,;]/g, ' ')}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT20M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Meeting soon',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'meet-on-track.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------------------------------------------------------------------------
  // Planner tab: reverse planning + pickup / station visitor
  // ---------------------------------------------------------------------------
  function fillPlannerSelects({ trains, stations }) {
    const trainOpts = trains
      .map((t) => `<option value="${t.train_number}">${t.train_number} — ${escapeHtml(t.name)}</option>`)
      .join('');
    const keepFriend = $('revFriendTrain').value || '12952';
    const keepPick = $('pickTrain').value || '12951';
    $('revFriendTrain').innerHTML = trainOpts;
    $('pickTrain').innerHTML = trainOpts;
    $('revFriendTrain').value = keepFriend;
    $('pickTrain').value = keepPick;
    $('revFromStation').innerHTML =
      '<option value="">Any station (start of the train)</option>' +
      stations.map((s) => `<option value="${s.code}">${s.code} — ${escapeHtml(s.name)}</option>`).join('');
    if (!$('revFriendDate').value) $('revFriendDate').value = todayStr();
    if (!$('pickDate').value) $('pickDate').value = todayStr();
    loadPickupStations();
  }

  async function loadPickupStations() {
    const num = $('pickTrain').value;
    if (!num) return;
    try {
      const { train } = await api(`/api/trains/${num}`);
      const prev = $('pickStation').value;
      $('pickStation').innerHTML = train.stops
        .map((s) => `<option value="${s.station_code}">${s.station_code} — ${escapeHtml(s.station_name)} (${s.arrival_time})</option>`)
        .join('');
      const middle = train.stops[Math.floor(train.stops.length / 2)];
      $('pickStation').value = train.stops.some((s) => s.station_code === prev) ? prev : middle.station_code;
    } catch (err) {
      showToast(err.message);
    }
  }

  async function runReversePlan(e) {
    e.preventDefault();
    const out = $('reverseResults');
    out.innerHTML = '<div class="loading-line"></div>';
    try {
      const data = await api('/api/planner/reverse', {
        method: 'POST',
        body: JSON.stringify({
          friend_train: $('revFriendTrain').value,
          friend_date: $('revFriendDate').value,
          friend_delay: Number($('revFriendDelay').value || 0),
          from_station: $('revFromStation').value,
        }),
      });
      if (!data.options.length) {
        out.innerHTML = `<div class="empty-state small">No train in the database meets ${escapeHtml(data.friend.train_number)} on these dates${
          data.from_station ? ` when boarding at ${escapeHtml(data.from_station)}` : ''
        }. Try another date or boarding station.</div>`;
        return;
      }
      out.innerHTML = `<p class="muted result-count">${data.count} way(s) to meet train ${escapeHtml(data.friend.train_number)}</p>` +
        data.options
          .map(
            (o, i) => `
        <div class="plan-option">
          <div class="plan-option-top">
            <span><span class="train-num">${o.train_number}</span> <strong>${escapeHtml(o.name)}</strong></span>
            <span class="lvl-pill ${LEVEL_CLASS[o.feasibility.level] || ''}">${escapeHtml(o.feasibility.label)}</span>
          </div>
          <div class="plan-route">
            <span><small>Board</small>${escapeHtml(o.board_station)} · ${escapeHtml(o.board_time)}</span>
            <span class="plan-arrow">→</span>
            <span><small>Meet at</small>${escapeHtml(o.meet_station_name)} (${escapeHtml(o.meet_station)})</span>
          </div>
          <div class="muted">${escapeHtml(o.meet_window)} · Your PF ${escapeHtml(o.your_platform || '—')} · Friend's PF ${escapeHtml(o.friend_platform || '—')}</div>
          <button type="button" class="btn btn-secondary btn-sm" data-use-plan="${i}">Use this train</button>
        </div>`
          )
          .join('');
      out.querySelectorAll('[data-use-plan]').forEach((btn) => {
        btn.onclick = () => {
          const o = data.options[Number(btn.dataset.usePlan)];
          $('trainA').value = o.train_number;
          $('dateA').value = o.start_date;
          $('delayA').value = 0;
          $('trainB').value = data.friend.train_number;
          $('dateB').value = data.friend.date;
          $('delayB').value = data.friend.delayMinutes;
          $('trainA').dispatchEvent(new Event('change'));
          App.switchTab('finder');
          $('meetForm').requestSubmit();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        };
      });
    } catch (err) {
      out.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
    }
  }

  async function runPickup(e) {
    e.preventDefault();
    const out = $('pickupResult');
    out.innerHTML = '<div class="loading-line"></div>';
    const qs = new URLSearchParams({
      train: $('pickTrain').value,
      date: $('pickDate').value,
      station: $('pickStation').value,
      travel_minutes: $('pickTravel').value || 0,
      buffer_minutes: $('pickBuffer').value || 0,
    });
    if ($('pickDelay').value !== '') qs.set('delay', $('pickDelay').value);
    try {
      const p = await api(`/api/planner/pickup?${qs}`);
      out.innerHTML = `
        <div class="pickup-card">
          <div class="leave-at">
            <span class="leave-kicker">Leave home at</span>
            <span class="leave-time">${escapeHtml(p.leaveAt.slice(-5))}</span>
            <span class="muted">${escapeHtml(p.leaveAt.slice(0, 11))}</span>
          </div>
          <div class="pickup-facts">
            <div><small>Train arrives</small><strong>${escapeHtml(p.arrival.slice(-5))}</strong></div>
            <div><small>Halt</small><strong>${p.haltMinutes} min</strong></div>
            <div><small>Platform</small><strong>PF ${escapeHtml(p.platform || '—')}</strong></div>
            <div><small>Delay used</small><strong>${p.delayMinutes} min</strong></div>
          </div>
          <p class="pickup-advice">${escapeHtml(p.advice)}</p>
          <p class="muted">${escapeHtml(p.station_name)} · ${p.travelMinutes} min travel + ${p.bufferMinutes} min buffer</p>
        </div>`;
    } catch (err) {
      out.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
    }
  }

  // ---------------------------------------------------------------------------
  // Live tracking in the meetup room
  // ---------------------------------------------------------------------------
  function setLiveStatus(text, on) {
    const el = $('liveStatus');
    el.textContent = text;
    el.classList.toggle('on', !!on);
    el.classList.toggle('off', !on);
  }

  function fillDemoStations() {
    const calc = App.state.currentCalc;
    if (!calc) return;
    const tl = $('livePerson').value === 'B' ? calc.timelineB : calc.timelineA;
    $('demoStation').innerHTML = tl.stops
      .map((s, i) => `<option value="${i}">${s.station_code} — ${escapeHtml(s.station_name)} (dep ${s.depFormatted.time})</option>`)
      .join('');
    $('demoStation').value = String(Math.min(2, tl.stops.length - 1));
  }

  function renderLivePositions(room) {
    const box = $('livePositions');
    const pos = (room && room.livePositions) || {};
    const m = room && room.meetup;
    if (!m) {
      box.innerHTML = '';
      return;
    }
    const row = (who, name, train, delay) => {
      const p = pos[who];
      const status = p
        ? p.on_route
          ? `${p.delay_minutes > 0 ? `${p.delay_minutes} min late` : p.delay_minutes < 0 ? `${-p.delay_minutes} min early` : 'on time'} · updated ${escapeHtml(p.recorded_at.slice(11, 16))} UTC`
          : 'last position was off the route'
        : `no GPS yet · using delay ${delay} min`;
      return `<div class="live-row tel-${who.toLowerCase()}"><strong>${escapeHtml(name)}</strong> <span class="mono">${escapeHtml(train)}</span><span class="muted">${status}</span></div>`;
    };
    box.innerHTML =
      row('A', m.person_a_name, m.person_a_train, m.delay_a) + row('B', m.person_b_name, m.person_b_train, m.delay_b);
  }

  function showLiveMessage(text, kind = 'info') {
    const el = $('liveEstimate');
    el.textContent = text;
    el.classList.remove('muted', 'live-warn', 'live-ok');
    if (kind === 'warn') el.classList.add('live-warn');
    if (kind === 'ok') el.classList.add('live-ok');
  }

  async function postLocation(body) {
    if (!live.meetupId) return;
    live.lastOwnPost = Date.now();
    try {
      const res = await api(`/api/meetups/${live.meetupId}/location`, { method: 'POST', body: JSON.stringify(body) });
      if (res.estimate.onRoute) {
        showLiveMessage(res.estimate.message, 'ok');
      } else {
        showLiveMessage(
          `${res.estimate.message} Your phone is not on this train's route, so the delay was not changed. ` +
            '(On a laptop the location comes from Wi-Fi and is only approximate — use Demo mode to test.)',
          'warn'
        );
      }
      if (res.planChanged) {
        showToast(`Plan updated: ${res.meetup.meet_summary.headline}`);
        notify('Meeting plan updated', res.meetup.meet_summary.headline);
      }
      App.refreshRoom();
    } catch (err) {
      showToast(err.message);
    }
  }

  function gpsProblem(text) {
    showLiveMessage(text, 'warn');
    document.querySelector('.demo-box').open = true;
    stopGps();
  }

  async function startGps() {
    if (!navigator.geolocation) {
      gpsProblem('This browser cannot share location. Use Demo mode below to test live tracking.');
      return;
    }
    if (!window.isSecureContext) {
      gpsProblem(
        'Phones only allow GPS on secure pages (https:// or localhost). This page is opened with a plain http:// Wi-Fi address, ' +
          'so the browser blocks location. Host the app with HTTPS for real GPS, or use Demo mode below.'
      );
      return;
    }
    if (navigator.permissions) {
      try {
        const p = await navigator.permissions.query({ name: 'geolocation' });
        if (p.state === 'denied') {
          gpsProblem(
            'Location permission is blocked for this site. Click the lock icon next to the address bar → Location → Allow, ' +
              'then reload. Or use Demo mode below.'
          );
          return;
        }
      } catch {
        /* permissions API not supported: just try */
      }
    }
    showLiveMessage('Asking for your location… allow it in the browser pop-up.');
    live.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (Date.now() - live.lastSentAt < 20000) return; // send at most every 20 s
        live.lastSentAt = Date.now();
        postLocation({
          person: $('livePerson').value,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
      },
      (err) => {
        if (err.code === 1) {
          gpsProblem('You blocked location access. Allow Location for this site in the browser settings and try again, or use Demo mode below.');
        } else if (err.code === 3) {
          gpsProblem('GPS took too long. Move near a window (GPS needs open sky) and try again, or use Demo mode below.');
        } else {
          gpsProblem(`Could not get your location (${err.message}). Turn on Location in phone settings, or use Demo mode below.`);
        }
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 30000 }
    );
    $('shareLocationBtn').classList.add('hidden');
    $('stopLocationBtn').classList.remove('hidden');
  }

  function stopGps() {
    if (live.watchId !== null) navigator.geolocation.clearWatch(live.watchId);
    live.watchId = null;
    live.lastSentAt = 0;
    $('shareLocationBtn').classList.remove('hidden');
    $('stopLocationBtn').classList.add('hidden');
  }

  function sendDemoPosition() {
    const calc = App.state.currentCalc;
    if (!calc) return;
    const who = $('livePerson').value;
    const tl = who === 'B' ? calc.timelineB : calc.timelineA;
    const stop = tl.stops[Number($('demoStation').value)];
    const late = Number($('demoLate').value || 0);
    const scheduledDep = stop.depMs - tl.delayMinutes * 60000;
    postLocation({ person: who, lat: stop.lat, lng: stop.lng, accuracy: 10, timestamp_ms: scheduledDep + late * 60000 });
  }

  function connectStream(meetupId) {
    if (live.source) live.source.close();
    if (!window.EventSource) return;
    const src = new EventSource(`/api/meetups/${meetupId}/stream`);
    live.source = src;
    src.addEventListener('hello', (e) => {
      const d = JSON.parse(e.data);
      setLiveStatus(`Live · ${d.viewers} viewer${d.viewers === 1 ? '' : 's'}`, true);
    });
    src.addEventListener('location', (e) => {
      const d = JSON.parse(e.data);
      if (Date.now() - live.lastOwnPost < 3000) return; // our own update, already handled
      showToast(`${d.personName}: ${d.estimate.message}`);
      if (d.planChanged) notify('Meeting plan updated', d.summary.headline);
      App.refreshRoom();
    });
    src.addEventListener('checkin', (e) => {
      const c = JSON.parse(e.data);
      if (Date.now() - live.lastOwnPost < 3000) return;
      showToast(`${c.person_name}: ${c.status_text}`);
      App.refreshRoom();
    });
    src.onerror = () => setLiveStatus('Reconnecting…', false);
  }

  function onRoom(room) {
    live.room = room;
    const id = room.meetup.id;
    if (live.meetupId !== id) {
      live.meetupId = id;
      connectStream(id);
      if (!$('checkinPerson').value) $('checkinPerson').value = room.meetup.person_a_name;
    }
    fillDemoStations();
    renderLivePositions(room);
  }

  function onRoomClosed() {
    if (live.source) live.source.close();
    live.source = null;
    live.meetupId = null;
    stopGps();
    setLiveStatus('Offline', false);
  }

  // ---------------------------------------------------------------------------
  // Share the meetup link
  // ---------------------------------------------------------------------------
  const share = { url: '', text: '' };

  function buildShareText(url) {
    const calc = App.state.currentCalc;
    const lines = [];
    if (calc) {
      lines.push(`${calc.meta.personA} (${calc.timelineA.train_number}) & ${calc.meta.personB} (${calc.timelineB.train_number})`);
      lines.push(calc.verdict.headline);
      if (calc.verdict.primaryMeet) lines.push(`Time: ${calc.verdict.primaryMeet.meetFormatted.display}`);
      if (calc.feasibility) lines.push(`Can we meet? ${calc.feasibility.label}`);
    }
    lines.push(`Open our live meetup room: ${url}`);
    return lines.join('\n');
  }

  function openShareModal(meetup) {
    share.url = `${window.location.origin}/meetup/${meetup.id}`;
    share.text = buildShareText(share.url);
    const calc = App.state.currentCalc;
    $('shareLinkInput').value = share.url;
    $('sharePlanSummary').textContent = calc ? calc.verdict.headline : meetup.title;
    $('shareNativeBtn').classList.toggle('hidden', !navigator.share);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
    $('shareLocalhostNote').classList.toggle('hidden', !local);
    $('shareLanBox').classList.add('hidden');
    $('shareModal').classList.remove('hidden');
    setTimeout(() => $('shareLinkInput').select(), 50);
    if (local) offerLanLink(meetup.id);
  }

  async function offerLanLink(id) {
    try {
      const net = await api('/api/network');
      if (!net.addresses.length) return;
      const lanUrl = `http://${net.addresses[0]}:${window.location.port || net.port}/meetup/${id}`;
      $('shareLanBox').classList.remove('hidden');
      $('useLanLinkBtn').onclick = () => {
        share.url = lanUrl;
        share.text = buildShareText(lanUrl);
        $('shareLinkInput').value = lanUrl;
        $('shareLocalhostNote').classList.add('hidden');
        showToast('Wi-Fi link ready — your friend must be on the same Wi-Fi.');
      };
    } catch {
      /* no network info: keep the localhost note */
    }
  }

  function closeShareModal() {
    $('shareModal').classList.add('hidden');
  }

  async function copyShareLink() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(share.url);
      ok = true;
    } catch {
      // Clipboard API needs a secure page; fall back to selecting the text.
      $('shareLinkInput').select();
      ok = document.execCommand && document.execCommand('copy');
    }
    $('shareCopyBtn').textContent = ok ? 'Copied' : 'Copy';
    showToast(ok ? 'Link copied — paste it in any chat.' : 'Select the link and copy it.');
    setTimeout(() => ($('shareCopyBtn').textContent = 'Copy'), 2000);
  }

  async function sharePlan() {
    if (!App.state.currentCalc) {
      showToast('Calculate a meet point first.');
      return;
    }
    if (App.state.activeMeetupId) {
      openShareModal({ id: App.state.activeMeetupId, title: '' });
      return;
    }
    const btn = $('sharePlanBtn');
    btn.disabled = true;
    btn.textContent = 'Creating link…';
    await App.saveMeetup(); // fires meet:saved, which opens the share popup
    btn.disabled = false;
    btn.innerHTML = '<svg class="ico"><use href="#i-link" /></svg> Share this plan';
  }

  // ---------------------------------------------------------------------------
  // Hero tiles: jump straight to a feature
  // ---------------------------------------------------------------------------
  function flash(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('flash');
    void el.offsetWidth; // restart the animation
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 2600);
  }

  async function ensureResults() {
    if (App.state.currentCalc) return true;
    $('meetForm').requestSubmit();
    for (let i = 0; i < 30 && !App.state.currentCalc; i++) await new Promise((r) => setTimeout(r, 100));
    return !!App.state.currentCalc;
  }

  async function openFeature(name) {
    App.switchTab('finder');
    if (!(await ensureResults())) {
      showToast('Pick two trains and press Calculate Meet Point first.');
      return;
    }
    if (name === 'feasibility') {
      flash($('feasibilityBox'));
    } else if (name === 'alerts') {
      flash($('alertsCard'));
    } else if (name === 'gps') {
      if (!App.state.activeMeetupId) {
        showToast('Creating a meetup room for live tracking…');
        const saved = await App.saveMeetup({ openShare: false });
        if (!saved) return;
      }
      document.querySelector('.demo-box').open = true;
      flash($('liveLocationPanel'));
    }
  }

  // ---------------------------------------------------------------------------
  // Quick messages
  // ---------------------------------------------------------------------------
  function sendQuickMessage(text) {
    if (!$('checkinPerson').value.trim()) {
      showToast('Type your name first.');
      $('checkinPerson').focus();
      return;
    }
    $('checkinStatus').value = text;
    live.lastOwnPost = Date.now();
    $('checkinForm').requestSubmit();
  }

  // ---------------------------------------------------------------------------
  // PWA: service worker, install button, online / offline
  // ---------------------------------------------------------------------------
  let installPrompt = null;
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    $('installAppBtn').classList.remove('hidden');
  });
  $('installAppBtn').addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    $('installAppBtn').classList.add('hidden');
  });
  window.addEventListener('offline', () => $('offlineBanner').classList.remove('hidden'));
  window.addEventListener('online', () => $('offlineBanner').classList.add('hidden'));

  // ---------------------------------------------------------------------------
  // Wiring
  // ---------------------------------------------------------------------------
  window.addEventListener('meet:data', (e) => fillPlannerSelects(e.detail));
  window.addEventListener('meet:results', (e) => {
    renderFeasibility(e.detail);
    renderGapChart(e.detail);
    if (lastCursor) moveGapCursor(lastCursor.cursorMs, lastCursor.separationKm);
    renderAlerts(e.detail);
    if ('Notification' in window && Notification.permission === 'granted') scheduleAlerts(e.detail);
    if (live.meetupId) fillDemoStations();
  });
  window.addEventListener('meet:cursor', (e) => moveGapCursor(e.detail.cursorMs, e.detail.separationKm));
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!App.state.currentCalc) return;
      renderGapChart(App.state.currentCalc);
      if (lastCursor) moveGapCursor(lastCursor.cursorMs, lastCursor.separationKm);
    }, 200);
  });
  window.addEventListener('meet:room', (e) => onRoom(e.detail));
  window.addEventListener('meet:roomclosed', onRoomClosed);

  window.addEventListener('meet:saved', (e) => {
    if (e.detail.openShare !== false) openShareModal(e.detail);
  });
  document.querySelectorAll('[data-open-feature]').forEach((btn) =>
    btn.addEventListener('click', () => openFeature(btn.dataset.openFeature))
  );
  $('sharePlanBtn').addEventListener('click', sharePlan);
  $('copyRoomLinkBtn').addEventListener(
    'click',
    (e) => {
      if (!App.state.activeMeetupId) return;
      e.stopImmediatePropagation(); // use the share popup instead of the old copy-only button
      openShareModal({ id: App.state.activeMeetupId, title: '' });
    },
    true
  );
  $('shareCopyBtn').addEventListener('click', copyShareLink);
  $('shareWhatsappBtn').addEventListener('click', () =>
    window.open(`https://wa.me/?text=${encodeURIComponent(share.text)}`, '_blank', 'noopener')
  );
  $('shareTelegramBtn').addEventListener('click', () =>
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(share.url)}&text=${encodeURIComponent(share.text.replace(/\nOpen our live meetup room: .*$/, ''))}`,
      '_blank',
      'noopener'
    )
  );
  $('shareSmsBtn').addEventListener('click', () => {
    window.location.href = `sms:?&body=${encodeURIComponent(share.text)}`;
  });
  $('shareNativeBtn').addEventListener('click', async () => {
    try {
      await navigator.share({ title: 'Meet on Track', text: share.text, url: share.url });
    } catch {
      /* user closed the share sheet */
    }
  });
  document.querySelectorAll('[data-close-share]').forEach((el) => el.addEventListener('click', closeShareModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeShareModal();
  });
  $('whatsappBtn').addEventListener('click', sharePlan);

  $('enableAlertsBtn').addEventListener('click', enableAlerts);
  $('calendarBtn').addEventListener('click', downloadCalendar);
  $('reverseForm').addEventListener('submit', runReversePlan);
  $('pickupForm').addEventListener('submit', runPickup);
  $('pickTrain').addEventListener('change', loadPickupStations);
  $('livePerson').addEventListener('change', fillDemoStations);
  $('shareLocationBtn').addEventListener('click', startGps);
  $('stopLocationBtn').addEventListener('click', stopGps);
  $('sendDemoLocationBtn').addEventListener('click', sendDemoPosition);
  $('quickMsgs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-quick]');
    if (b) sendQuickMessage(b.dataset.quick);
  });

  // Charts, map and timetables stay folded until asked for, so the answer comes first.
  $('moreDetailsBtn').addEventListener('click', () => {
    const box = $('resultsContainer');
    const open = box.classList.toggle('show-advanced');
    const btn = $('moreDetailsBtn');
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Hide charts, map & timetables' : 'Show charts, map & timetables';
    if (open) window.dispatchEvent(new Event('resize')); // the distance chart measures its width again
  });
})();

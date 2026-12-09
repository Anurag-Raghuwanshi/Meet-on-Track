(function () {
  const state = {
    trains: [],
    stations: [],
    currentCalc: null,
    activeMeetupId: null,
    cursorMs: null,
    isPlaying: false,
    playTimer: null,
  };

  const els = {
    healthText: document.getElementById('healthText'),
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabPanels: document.querySelectorAll('.tab-panel'),
    presetChips: document.querySelectorAll('.chip[data-preset]'),
    meetForm: document.getElementById('meetForm'),
    personA: document.getElementById('personA'),
    personB: document.getElementById('personB'),
    dateA: document.getElementById('dateA'),
    dateB: document.getElementById('dateB'),
    trainA: document.getElementById('trainA'),
    trainB: document.getElementById('trainB'),
    delayA: document.getElementById('delayA'),
    delayB: document.getElementById('delayB'),
    trainASummary: document.getElementById('trainASummary'),
    trainBSummary: document.getElementById('trainBSummary'),
    swapTrainsBtn: document.getElementById('swapTrainsBtn'),
    saveMeetupBtn: document.getElementById('saveMeetupBtn'),
    resultsContainer: document.getElementById('resultsContainer'),
    verdictBadge: document.getElementById('verdictBadge'),
    verdictHeadline: document.getElementById('verdictHeadline'),
    verdictSubheadline: document.getElementById('verdictSubheadline'),
    verdictMetrics: document.getElementById('verdictMetrics'),
    timeScrubber: document.getElementById('timeScrubber'),
    playPauseBtn: document.getElementById('playPauseBtn'),
    jumpMeetBtn: document.getElementById('jumpMeetBtn'),
    simClockDisplay: document.getElementById('simClockDisplay'),
    simSeparationDisplay: document.getElementById('simSeparationDisplay'),
    simStartLabel: document.getElementById('simStartLabel'),
    simEndLabel: document.getElementById('simEndLabel'),
    telemetryA: document.getElementById('telemetryA'),
    telemetryB: document.getElementById('telemetryB'),
    geoMapContainer: document.getElementById('geoMapContainer'),
    mareyContainer: document.getElementById('mareyContainer'),
    commonStationsTableWrap: document.getElementById('commonStationsTableWrap'),
    timetablesSplit: document.getElementById('timetablesSplit'),
    trainSearchInput: document.getElementById('trainSearchInput'),
    trainDirectoryList: document.getElementById('trainDirectoryList'),
    trainInspector: document.getElementById('trainInspector'),
    routeCheckForm: document.getElementById('routeCheckForm'),
    routeFromStation: document.getElementById('routeFromStation'),
    routeToStation: document.getElementById('routeToStation'),
    swapRouteStationsBtn: document.getElementById('swapRouteStationsBtn'),
    routeMatchSubtitle: document.getElementById('routeMatchSubtitle'),
    routeMatchesList: document.getElementById('routeMatchesList'),
    routeDirectTrainSelect: document.getElementById('routeDirectTrainSelect'),
    routeDetailTitle: document.getElementById('routeDetailTitle'),
    routeDetailMeta: document.getElementById('routeDetailMeta'),
    singleRouteMapContainer: document.getElementById('singleRouteMapContainer'),
    routeSegmentsTableWrap: document.getElementById('routeSegmentsTableWrap'),
    meetupCountBadge: document.getElementById('meetupCountBadge'),
    savedMeetupsList: document.getElementById('savedMeetupsList'),
    refreshMeetupsBtn: document.getElementById('refreshMeetupsBtn'),
    activeMeetupBanner: document.getElementById('activeMeetupBanner'),
    roomTitle: document.getElementById('roomTitle'),
    roomMeta: document.getElementById('roomMeta'),
    copyRoomLinkBtn: document.getElementById('copyRoomLinkBtn'),
    closeRoomBtn: document.getElementById('closeRoomBtn'),
    checkinForm: document.getElementById('checkinForm'),
    checkinPerson: document.getElementById('checkinPerson'),
    checkinCoach: document.getElementById('checkinCoach'),
    checkinStatus: document.getElementById('checkinStatus'),
    checkinList: document.getElementById('checkinList'),
    addTrainModal: document.getElementById('addTrainModal'),
    openAddTrainModalBtn: document.getElementById('openAddTrainModalBtn'),
    closeAddTrainModalBtn: document.getElementById('closeAddTrainModalBtn'),
    cancelAddTrainBtn: document.getElementById('cancelAddTrainModalBtn') || document.getElementById('cancelAddTrainBtn'),
    addTrainForm: document.getElementById('addTrainForm'),
    addStopRowBtn: document.getElementById('addStopRowBtn'),
    customStopsContainer: document.getElementById('customStopsContainer'),
    addTrainError: document.getElementById('addTrainError'),
    toast: document.getElementById('toast'),
  };

  const PRESETS = {
    rajdhani: { personA: 'Aarav', trainA: '12951', offsetA: 0, delayA: 0, personB: 'Meera', trainB: '12952', offsetB: 0, delayB: 0 },
    shatabdi: { personA: 'Rohan', trainA: '12007', offsetA: 0, delayA: 0, personB: 'Ananya', trainB: '12008', offsetB: 0, delayB: 0 },
    junction: { personA: 'Kabir', trainA: '12627', offsetA: 0, delayA: 0, personB: 'Priya', trainB: '12137', offsetB: 1, delayB: 0 },
    overtake: { personA: 'Vikram', trainA: '12925', offsetA: 0, delayA: 0, personB: 'Neha', trainB: '12951', offsetB: 0, delayB: 0 },
    howrah: { personA: 'Dev', trainA: '12301', offsetA: 0, delayA: 0, personB: 'Isha', trainB: '12302', offsetB: 0, delayB: 0 },
  };

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.add('hidden'), 3200);
  }

  // Admin tools (add a train, change a train's delay) show only on this computer or for the site admin.
  // The admin opens /details?admin=KEY once; the key is kept on that phone or computer only.
  const startParams = new URLSearchParams(window.location.search);
  if (startParams.get('admin')) {
    localStorage.setItem('mot.adminKey', startParams.get('admin'));
    startParams.delete('admin');
    history.replaceState(null, '', window.location.pathname + (startParams.toString() ? `?${startParams}` : ''));
  }
  const onOwnComputer = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  if (onOwnComputer || localStorage.getItem('mot.adminKey')) document.body.classList.add('is-admin');
  if (onOwnComputer || startParams.has('demo')) document.body.classList.add('show-demo');

  async function api(url, options = {}) {
    const adminKey = localStorage.getItem('mot.adminKey');
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(adminKey ? { 'X-Admin-Key': adminKey } : {}) },
      ...options,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function todayPlus(days = 0) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function formatUtcMs(ms) {
    const d = new Date(ms);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `${dd} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${hh}:${mm}`;
  }

  function switchTab(tabName) {
    els.tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
    els.tabPanels.forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
    if (tabName === 'meetups') loadSavedMeetups();
    if (tabName === 'routes' && !els.routeMatchesList.dataset.loaded) {
      checkTrainRoutes();
    }
  }

  async function loadInitialData() {
    const [health, trainsRes, stationsRes] = await Promise.all([
      api('/api/health'),
      api('/api/trains'),
      api('/api/stations'),
    ]);

    els.healthText.textContent = `Live data · ${health.database.trains} trains · ${health.database.stations} stations`;
    els.meetupCountBadge.textContent = health.database.saved_meetups;

    state.trains = trainsRes.trains;
    state.stations = stationsRes.stations;

    populateTrainSelects();
    populateRouteStationSelects();
    renderTrainDirectory(state.trains);
    window.dispatchEvent(new CustomEvent('meet:data', { detail: { trains: state.trains, stations: state.stations } }));
  }

  function populateTrainSelects() {
    const currentA = els.trainA.value;
    const currentB = els.trainB.value;
    const optionsHtml = state.trains
      .map(
        (t) =>
          `<option value="${t.train_number}">${t.train_number} — ${t.name} (${t.origin_code} → ${t.destination_code})</option>`
      )
      .join('');
    els.trainA.innerHTML = optionsHtml;
    els.trainB.innerHTML = optionsHtml;
    els.routeDirectTrainSelect.innerHTML = optionsHtml;

    if (currentA) els.trainA.value = currentA;
    if (currentB) els.trainB.value = currentB;
    updateTrainSummaries();
  }

  function populateRouteStationSelects() {
    const prevFrom = els.routeFromStation.value || 'MMCT';
    const prevTo = els.routeToStation.value || 'NDLS';
    const stationOpts = state.stations
      .map((s) => `<option value="${s.code}">${s.code} — ${s.name} (${s.city})</option>`)
      .join('');
    els.routeFromStation.innerHTML = stationOpts;
    els.routeToStation.innerHTML = `<option value="">-- Any Destination (All passing trains) --</option>${stationOpts}`;
    els.routeFromStation.value = prevFrom;
    els.routeToStation.value = prevTo;
  }

  function updateTrainSummaries() {
    const tA = state.trains.find((t) => t.train_number === els.trainA.value);
    const tB = state.trains.find((t) => t.train_number === els.trainB.value);
    els.trainASummary.textContent = tA
      ? `${tA.origin_name} (${tA.departure_time}) → ${tA.destination_name} (${tA.arrival_time}) • ${tA.total_distance_km} km • ${tA.stop_count} stops`
      : '';
    els.trainBSummary.textContent = tB
      ? `${tB.origin_name} (${tB.departure_time}) → ${tB.destination_name} (${tB.arrival_time}) • ${tB.total_distance_km} km • ${tB.stop_count} stops`
      : '';
  }

  function applyPreset(key, autoRun = true) {
    const p = PRESETS[key];
    if (!p) return;
    els.personA.value = p.personA;
    els.personB.value = p.personB;
    els.trainA.value = p.trainA;
    els.trainB.value = p.trainB;
    els.dateA.value = todayPlus(p.offsetA);
    els.dateB.value = todayPlus(p.offsetB);
    els.delayA.value = p.delayA;
    els.delayB.value = p.delayB;
    updateTrainSummaries();
    if (autoRun) calculateMeetPoint();
  }

  async function calculateMeetPoint() {
    stopSimulation();
    try {
      const payload = {
        person_a: els.personA.value.trim() || 'Traveller A',
        person_b: els.personB.value.trim() || 'Traveller B',
        train_a: els.trainA.value,
        train_b: els.trainB.value,
        date_a: els.dateA.value,
        date_b: els.dateB.value,
        delay_a: Number(els.delayA.value || 0),
        delay_b: Number(els.delayB.value || 0),
      };

      const data = await api('/api/meet-point/calculate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      state.currentCalc = data;
      state.cursorMs = data.simulation.defaultCursorMs;
      els.saveMeetupBtn.disabled = false;
      renderResults(data);
      try {
        localStorage.setItem('meetOnTrack.lastPlan', JSON.stringify(data));
      } catch {
        /* storage full or blocked: offline copy is optional */
      }
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  }

  function renderResults(data) {
    els.resultsContainer.classList.remove('hidden');

    // plain words for the kind of meeting (same idea as the home page)
    const badgeLabels = {
      STATION_MEETUP: 'Both trains stop here together',
      ON_TRACK_CROSSING: 'The trains cross each other',
      ON_TRACK_OVERTAKE: 'One train overtakes the other',
      NEAR_PASS: 'The trains pass close by',
      CLOSEST_APPROACH: 'Closest the trains come',
      STATION_WAIT_MEETUP: 'One of you waits at a station',
      NO_TIME_OVERLAP: 'Trains not running at the same time',
    };
    els.verdictBadge.textContent = badgeLabels[data.verdict.type] || data.verdict.type;
    els.verdictHeadline.textContent = data.verdict.headline;
    els.verdictSubheadline.textContent = data.verdict.subheadline;

    const pm = data.verdict.primaryMeet;
    const metrics = [];
    if (pm) {
      metrics.push({ label: 'Meet Time', val: pm.meetFormatted.time });
      metrics.push({ label: 'Meet Date', val: pm.meetFormatted.date });
      if (pm.nearestStation) {
        metrics.push({
          label: 'Nearest Station',
          val: `${pm.nearestStation.code} (${pm.nearestStation.distanceKm} km)`,
        });
      }
      if (pm.relativeSpeedKmh) {
        metrics.push({ label: 'Closing Speed', val: `${pm.relativeSpeedKmh} km/h` });
      } else if (pm.overlapMinutes !== undefined) {
        metrics.push({ label: 'Halt Overlap', val: `${pm.overlapMinutes} mins` });
      } else if (pm.distanceApartKm !== undefined) {
        metrics.push({ label: 'Min Distance', val: `${pm.distanceApartKm} km` });
      }
    } else {
      metrics.push({ label: 'Common Stations', val: data.commonStations.length });
    }

    els.verdictMetrics.innerHTML = metrics
      .map(
        (m) => `
      <div class="metric-box">
        <span class="metric-label">${m.label}</span>
        <span class="metric-val mono">${m.val}</span>
      </div>`
      )
      .join('');

    els.simStartLabel.textContent = data.simulation.startFormatted.display;
    els.simEndLabel.textContent = data.simulation.endFormatted.display;
    updateScrubberSliderFromCursor();
    renderVisualizersAtCursor();
    renderCommonStations(data);
    renderTimetables(data);
    window.dispatchEvent(new CustomEvent('meet:results', { detail: data }));
  }

  function updateScrubberSliderFromCursor() {
    const sim = state.currentCalc.simulation;
    const span = Math.max(1, sim.endMs - sim.startMs);
    const val = Math.round(((state.cursorMs - sim.startMs) / span) * 1000);
    els.timeScrubber.value = Math.max(0, Math.min(1000, val));
  }

  function renderVisualizersAtCursor() {
    if (!state.currentCalc) return;
    const data = state.currentCalc;
    const { posA, posB, separationKm } = window.MeetVisualizer.renderGeoMap(
      els.geoMapContainer,
      data,
      state.cursorMs
    );
    window.MeetVisualizer.renderMareyDiagram(els.mareyContainer, data, state.cursorMs);

    els.simClockDisplay.textContent = formatUtcMs(state.cursorMs);
    els.simSeparationDisplay.textContent = `${separationKm.toFixed(1)} km`;
    window.dispatchEvent(new CustomEvent('meet:cursor', { detail: { cursorMs: state.cursorMs, separationKm } }));

    els.telemetryA.innerHTML = `
      <div class="train-card-top">
        <strong>${data.meta.personA} • Train ${data.timelineA.train_number}</strong>
        <span class="tag tag-a">${posA.status}</span>
      </div>
      <div class="muted" style="margin-top:4px">${posA.label}</div>
      <div class="mono" style="margin-top:6px;font-size:0.8rem">
        Covered: ${posA.distanceKm} / ${data.timelineA.totalDistanceKm} km • Speed: ${posA.speedKmh} km/h
      </div>
    `;
    els.telemetryB.innerHTML = `
      <div class="train-card-top">
        <strong>${data.meta.personB} • Train ${data.timelineB.train_number}</strong>
        <span class="tag tag-b">${posB.status}</span>
      </div>
      <div class="muted" style="margin-top:4px">${posB.label}</div>
      <div class="mono" style="margin-top:6px;font-size:0.8rem">
        Covered: ${posB.distanceKm} / ${data.timelineB.totalDistanceKm} km • Speed: ${posB.speedKmh} km/h
      </div>
    `;
  }

  function renderCommonStations(data) {
    if (data.commonStations.length === 0) {
      els.commonStationsTableWrap.innerHTML =
        '<div class="empty-state">These two trains do not share any common stations.</div>';
      return;
    }

    const rows = data.commonStations
      .map(
        (c) => `
      <tr>
        <td><strong>${c.station_code}</strong><br><span class="muted">${c.station_name}</span></td>
        <td class="mono">${c.trainA.arr.slice(-5)}–${c.trainA.dep.slice(-5)}<br><span class="muted">PF ${c.trainA.platform || '—'}</span></td>
        <td class="mono">${c.trainB.arr.slice(-5)}–${c.trainB.dep.slice(-5)}<br><span class="muted">PF ${c.trainB.platform || '—'}</span></td>
        <td>${
          c.hasPlatformOverlap
            ? `<span class="pill-overlap">Overlap ${c.overlapMinutes}m</span>`
            : `<span class="pill-gap">Gap ${c.waitGapMinutes}m</span>`
        }</td>
      </tr>`
      )
      .join('');

    els.commonStationsTableWrap.innerHTML = `
      <table>
        <thead>
          <tr><th>Station</th><th>Train ${data.timelineA.train_number}</th><th>Train ${data.timelineB.train_number}</th><th>Window</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function renderTimetables(data) {
    const buildList = (tl, tagClass) => `
      <div>
        <div style="margin-bottom:8px"><span class="tag ${tagClass}">Train ${tl.train_number}</span></div>
        <ul class="stop-list">
          ${tl.stops
            .map(
              (s) => `
            <li>
              <span><strong>${s.station_code}</strong> <span class="muted">${s.station_name}</span></span>
              <span class="mono">${s.arrFormatted.time} / ${s.depFormatted.time}</span>
            </li>`
            )
            .join('')}
        </ul>
      </div>
    `;
    els.timetablesSplit.innerHTML = buildList(data.timelineA, 'tag-a') + buildList(data.timelineB, 'tag-b');
  }

  function startSimulation() {
    if (!state.currentCalc) return;
    state.isPlaying = true;
    els.playPauseBtn.textContent = 'Pause';
    const sim = state.currentCalc.simulation;
    if (state.cursorMs >= sim.endMs) {
      state.cursorMs = sim.startMs;
    }
    const stepMs = (sim.endMs - sim.startMs) / 160;
    state.playTimer = setInterval(() => {
      state.cursorMs += stepMs;
      if (state.cursorMs >= sim.endMs) {
        state.cursorMs = sim.endMs;
        stopSimulation();
      }
      updateScrubberSliderFromCursor();
      renderVisualizersAtCursor();
    }, 60);
  }

  function stopSimulation() {
    state.isPlaying = false;
    els.playPauseBtn.textContent = 'Play simulation';
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
  }

  async function saveCurrentMeetup(options = {}) {
    const { openShare = true } = options instanceof Event ? {} : options;
    if (!state.currentCalc) return null;
    try {
      const res = await api('/api/meetups', {
        method: 'POST',
        body: JSON.stringify({
          person_a_name: els.personA.value.trim() || 'Traveller A',
          person_a_train: els.trainA.value,
          person_a_date: els.dateA.value,
          person_b_name: els.personB.value.trim() || 'Traveller B',
          person_b_train: els.trainB.value,
          person_b_date: els.dateB.value,
          delay_a: Number(els.delayA.value || 0),
          delay_b: Number(els.delayB.value || 0),
        }),
      });
      showToast(`Saved meetup room #${res.meetup.id}`);
      await openMeetupRoom(res.meetup.id);
      loadInitialData();
      window.dispatchEvent(new CustomEvent('meet:saved', { detail: { ...res.meetup, openShare } }));
      return res.meetup;
    } catch (err) {
      showToast(`Failed to save: ${err.message}`);
      return null;
    }
  }

  async function openMeetupRoom(id) {
    try {
      const roomData = await api(`/api/meetups/${id}`);
      const { meetup, calculation } = roomData;
      state.activeMeetupId = meetup.id;
      window.history.replaceState({}, '', `/meetup/${meetup.id}`);

      els.personA.value = meetup.person_a_name;
      els.personB.value = meetup.person_b_name;
      els.trainA.value = meetup.person_a_train;
      els.trainB.value = meetup.person_b_train;
      els.dateA.value = meetup.person_a_date;
      els.dateB.value = meetup.person_b_date;
      els.delayA.value = meetup.delay_a;
      els.delayB.value = meetup.delay_b;
      updateTrainSummaries();

      els.activeMeetupBanner.classList.remove('hidden');
      els.roomTitle.textContent = meetup.title;
      els.roomMeta.textContent = `Room ID: ${meetup.id} • ${meetup.person_a_date} vs ${meetup.person_b_date}`;
      renderCheckins(meetup.checkins || []);

      if (calculation) {
        state.currentCalc = calculation;
        state.cursorMs = calculation.simulation.defaultCursorMs;
        els.saveMeetupBtn.disabled = false;
        renderResults(calculation);
      }
      switchTab('finder');
      window.dispatchEvent(new CustomEvent('meet:room', { detail: roomData }));
    } catch (err) {
      showToast(`Could not load room: ${err.message}`);
    }
  }

  function renderCheckins(checkins) {
    if (!checkins.length) {
      els.checkinList.innerHTML = '<div class="muted">No coach/seat check-ins yet. Post your coach number!</div>';
      return;
    }
    els.checkinList.innerHTML = checkins
      .map(
        (c) => `
      <div class="checkin-item">
        <strong>${escapeHtml(c.person_name)}</strong>
        ${c.coach_seat ? `<span class="tag tag-meet">${escapeHtml(c.coach_seat)}</span>` : ''}
        <span> — ${escapeHtml(c.status_text)}</span>
      </div>`
      )
      .join('');
  }

  async function loadSavedMeetups() {
    const data = await api('/api/meetups');
    els.meetupCountBadge.textContent = data.count;
    if (!data.meetups.length) {
      els.savedMeetupsList.innerHTML =
        '<div class="empty-state">No saved meetup rooms yet. Calculate a meet point and click "Save & Share Meetup Room".</div>';
      return;
    }

    els.savedMeetupsList.innerHTML = data.meetups
      .map(
        (m) => `
      <div class="saved-meetup-card">
        <div class="train-card-top">
          <strong>${escapeHtml(m.title)}</strong>
          <span class="mono muted">#${m.id}</span>
        </div>
        <div class="muted">${escapeHtml(m.meet_summary?.headline || 'Calculated meetup')}</div>
        <div class="mono" style="font-size:0.78rem">${m.meet_summary?.meetDisplay || ''}</div>
        <div style="display:flex;gap:8px;margin-top:6px">
          <button class="btn btn-primary btn-sm" data-open-meetup="${m.id}">Open Room</button>
          <button class="btn btn-danger btn-sm" data-delete-meetup="${m.id}">Delete</button>
        </div>
      </div>`
      )
      .join('');
  }

  function renderTrainDirectory(trains) {
    if (!trains.length) {
      els.trainDirectoryList.innerHTML = '<div class="empty-state">No matching trains found.</div>';
      return;
    }
    els.trainDirectoryList.innerHTML = trains
      .map(
        (t) => `
      <div class="train-card-item" data-inspect-train="${t.train_number}">
        <div class="train-card-top">
          <span><span class="train-num">${t.train_number}</span> • <strong>${escapeHtml(t.name)}</strong></span>
          <span class="tag ${t.delay_minutes > 0 ? 'tag-b' : 'tag-meet'}">${
            t.delay_minutes > 0 ? `+${t.delay_minutes}m late` : 'On Time'
          }</span>
        </div>
        <div class="muted" style="margin-top:4px">
          ${t.origin_code} (${t.departure_time}) → ${t.destination_code} (${t.arrival_time}) • ${t.total_distance_km} km • ${t.type}
        </div>
      </div>`
      )
      .join('');
  }

  async function inspectTrain(trainNumber) {
    const { train } = await api(`/api/trains/${trainNumber}`);
    els.trainInspector.innerHTML = `
      <div class="train-card-top" style="margin-bottom:10px">
        <div>
          <span class="train-num">${train.train_number}</span>
          <h3 style="margin:2px 0">${escapeHtml(train.name)}</h3>
          <p class="muted">${train.operator} • ${train.type} • Runs: ${train.runs_on}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-primary btn-sm" id="viewRouteMapBtn">Route Map</button>
          <button class="btn btn-secondary btn-sm" id="useAsABtn">Use as Train A</button>
          <button class="btn btn-secondary btn-sm" id="useAsBBtn">Use as Train B</button>
        </div>
      </div>
      <div class="form-row admin-only" style="align-items:flex-end;background:var(--bg);padding:10px;border-radius:10px;border:1px solid var(--border)">
        <label>
          <span>Live Reported Delay (minutes)</span>
          <input type="number" id="inspectorDelayInput" value="${train.delay_minutes}" min="-60" max="720" />
        </label>
        <button class="btn btn-primary btn-sm" id="saveDelayBtn">Update Live Delay in DB</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>#</th><th>Station</th><th>Day</th><th>Arr</th><th>Dep</th><th>Dist</th><th>PF</th></tr></thead>
          <tbody>
            ${train.stops
              .map(
                (s) => `
              <tr>
                <td>${s.stop_order}</td>
                <td><strong>${s.station_code}</strong> ${escapeHtml(s.station_name)}</td>
                <td>D${s.day_offset}</td>
                <td class="mono">${s.arrival_time}</td>
                <td class="mono">${s.departure_time}</td>
                <td class="mono">${s.distance_km} km</td>
                <td>${s.platform || '—'}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('viewRouteMapBtn').onclick = () => {
      switchTab('routes');
      inspectSingleTrainRoute(train.train_number);
    };
    document.getElementById('useAsABtn').onclick = () => {
      els.trainA.value = train.train_number;
      els.delayA.value = train.delay_minutes;
      updateTrainSummaries();
      switchTab('finder');
    };
    document.getElementById('useAsBBtn').onclick = () => {
      els.trainB.value = train.train_number;
      els.delayB.value = train.delay_minutes;
      updateTrainSummaries();
      switchTab('finder');
    };
    document.getElementById('saveDelayBtn').onclick = async () => {
      const val = Number(document.getElementById('inspectorDelayInput').value || 0);
      await api(`/api/trains/${train.train_number}/delay`, {
        method: 'PATCH',
        body: JSON.stringify({ delay_minutes: val }),
      });
      showToast(`Updated ${train.train_number} live delay to ${val} mins`);
      await loadInitialData();
      inspectTrain(train.train_number);
    };
  }

  function addCustomStopRow(defaults = {}) {
    const row = document.createElement('div');
    row.className = 'custom-stop-row';
    const stationOpts = state.stations
      .map(
        (s) =>
          `<option value="${s.code}" ${defaults.code === s.code ? 'selected' : ''}>${s.code} — ${s.name}</option>`
      )
      .join('');

    row.innerHTML = `
      <select class="cs-station">${stationOpts}</select>
      <input type="time" class="cs-arr" value="${defaults.arr || '08:00'}" required />
      <input type="time" class="cs-dep" value="${defaults.dep || '08:05'}" required />
      <input type="number" class="cs-day" value="${defaults.day || 1}" min="1" max="5" placeholder="Day" title="Day offset" required />
      <input type="number" class="cs-km" value="${defaults.km ?? 0}" min="0" step="1" placeholder="km" title="Distance km" required />
      <button type="button" class="btn btn-danger btn-sm cs-remove">✕</button>
    `;
    row.querySelector('.cs-remove').onclick = () => {
      if (els.customStopsContainer.children.length > 2) row.remove();
    };
    els.customStopsContainer.appendChild(row);
  }

  function openAddTrainModal() {
    els.addTrainError.classList.add('hidden');
    els.customStopsContainer.innerHTML = '';
    addCustomStopRow({ code: 'MMCT', arr: '06:00', dep: '06:00', day: 1, km: 0 });
    addCustomStopRow({ code: 'ST', arr: '09:10', dep: '09:15', day: 1, km: 263 });
    addCustomStopRow({ code: 'BRC', arr: '10:50', dep: '10:55', day: 1, km: 392 });
    els.addTrainModal.classList.remove('hidden');
  }

  function closeAddTrainModal() {
    els.addTrainModal.classList.add('hidden');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  els.tabBtns.forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  els.presetChips.forEach((c) => c.addEventListener('click', () => applyPreset(c.dataset.preset, true)));
  els.trainA.addEventListener('change', updateTrainSummaries);
  els.trainB.addEventListener('change', updateTrainSummaries);

  els.swapTrainsBtn.addEventListener('click', () => {
    [els.personA.value, els.personB.value] = [els.personB.value, els.personA.value];
    [els.trainA.value, els.trainB.value] = [els.trainB.value, els.trainA.value];
    [els.dateA.value, els.dateB.value] = [els.dateB.value, els.dateA.value];
    [els.delayA.value, els.delayB.value] = [els.delayB.value, els.delayA.value];
    updateTrainSummaries();
    calculateMeetPoint();
  });

  els.meetForm.addEventListener('submit', (e) => {
    e.preventDefault();
    calculateMeetPoint();
  });

  els.saveMeetupBtn.addEventListener('click', saveCurrentMeetup);

  els.timeScrubber.addEventListener('input', () => {
    if (!state.currentCalc) return;
    stopSimulation();
    const sim = state.currentCalc.simulation;
    const ratio = Number(els.timeScrubber.value) / 1000;
    state.cursorMs = Math.round(sim.startMs + (sim.endMs - sim.startMs) * ratio);
    renderVisualizersAtCursor();
  });

  els.playPauseBtn.addEventListener('click', () => {
    if (state.isPlaying) stopSimulation();
    else startSimulation();
  });

  els.jumpMeetBtn.addEventListener('click', () => {
    if (!state.currentCalc) return;
    stopSimulation();
    state.cursorMs = state.currentCalc.simulation.defaultCursorMs;
    updateScrubberSliderFromCursor();
    renderVisualizersAtCursor();
  });

  els.trainSearchInput.addEventListener('input', async (e) => {
    const q = e.target.value.trim();
    const data = await api(`/api/trains?q=${encodeURIComponent(q)}`);
    renderTrainDirectory(data.trains);
  });

  els.trainDirectoryList.addEventListener('click', (e) => {
    const item = e.target.closest('[data-inspect-train]');
    if (item) inspectTrain(item.dataset.inspectTrain);
  });

  els.routeCheckForm.addEventListener('submit', (e) => {
    e.preventDefault();
    checkTrainRoutes();
  });

  els.swapRouteStationsBtn.addEventListener('click', () => {
    if (!els.routeToStation.value) return;
    [els.routeFromStation.value, els.routeToStation.value] = [els.routeToStation.value, els.routeFromStation.value];
    checkTrainRoutes();
  });

  els.routeDirectTrainSelect.addEventListener('change', (e) => {
    inspectSingleTrainRoute(e.target.value);
  });

  els.routeMatchesList.addEventListener('click', (e) => {
    const insp = e.target.closest('[data-inspect-route]');
    if (insp) {
      inspectSingleTrainRoute(insp.dataset.inspectRoute, els.routeFromStation.value, els.routeToStation.value || null);
      return;
    }
    const pickA = e.target.closest('[data-pick-train-a]');
    if (pickA) {
      els.trainA.value = pickA.dataset.pickTrainA;
      updateTrainSummaries();
      switchTab('finder');
      calculateMeetPoint();
      return;
    }
    const pickB = e.target.closest('[data-pick-train-b]');
    if (pickB) {
      els.trainB.value = pickB.dataset.pickTrainB;
      updateTrainSummaries();
      switchTab('finder');
      calculateMeetPoint();
    }
  });

  els.savedMeetupsList.addEventListener('click', async (e) => {
    const openBtn = e.target.closest('[data-open-meetup]');
    if (openBtn) {
      openMeetupRoom(openBtn.dataset.openMeetup);
      return;
    }
    const delBtn = e.target.closest('[data-delete-meetup]');
    if (delBtn) {
      await api(`/api/meetups/${delBtn.dataset.deleteMeetup}`, { method: 'DELETE' });
      showToast('Meetup deleted');
      loadSavedMeetups();
      loadInitialData();
    }
  });

  els.refreshMeetupsBtn.addEventListener('click', loadSavedMeetups);

  els.checkinForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeMeetupId) return;
    try {
      await api(`/api/meetups/${state.activeMeetupId}/checkins`, {
        method: 'POST',
        body: JSON.stringify({
          person_name: els.checkinPerson.value.trim(),
          coach_seat: els.checkinCoach.value.trim(),
          status_text: els.checkinStatus.value.trim(),
        }),
      });
      els.checkinStatus.value = '';
      openMeetupRoom(state.activeMeetupId);
      showToast('Check-in posted!');
    } catch (err) {
      showToast(err.message);
    }
  });

  els.copyRoomLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Meetup room link copied to clipboard!');
    } catch {
      showToast(window.location.href);
    }
  });

  els.closeRoomBtn.addEventListener('click', () => {
    state.activeMeetupId = null;
    els.activeMeetupBanner.classList.add('hidden');
    window.history.replaceState({}, '', '/details');
    window.dispatchEvent(new CustomEvent('meet:roomclosed'));
  });

  async function checkTrainRoutes() {
    const from = els.routeFromStation.value;
    const to = els.routeToStation.value;
    try {
      const qs = new URLSearchParams();
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      const data = await api(`/api/routes/check?${qs.toString()}`);
      els.routeMatchesList.dataset.loaded = '1';

      if (data.mode === 'POINT_TO_POINT') {
        els.routeMatchSubtitle.textContent = `${data.count} train(s) found running from ${data.from} → ${data.to}`;
      } else {
        els.routeMatchSubtitle.textContent = `${data.count} train(s) passing through ${data.from}`;
      }

      if (!data.trains.length) {
        els.routeMatchesList.innerHTML =
          '<div class="empty-state">No direct trains found for this station pair in the database. Try swapping stations or selecting "Any Destination".</div>';
        return;
      }

      els.routeMatchesList.innerHTML = data.trains
        .map((t) => {
          const isPointToPoint = data.mode === 'POINT_TO_POINT';
          return `
          <div class="train-card-item" data-route-train="${t.train_number}">
            <div class="train-card-top">
              <span><span class="train-num">${t.train_number}</span> • <strong>${escapeHtml(t.name)}</strong></span>
              <span class="tag tag-meet">${isPointToPoint ? t.duration_display : t.type}</span>
            </div>
            <div class="muted" style="margin-top:4px">
              ${
                isPointToPoint
                  ? `${t.from_code} (${t.from_departure}) → ${t.to_code} (${t.to_arrival}) • ${t.segment_distance_km} km • ${t.intermediate_stops} intermediate stops • Avg ${t.avg_speed_kmh} km/h`
                  : `At ${t.station_code}: Arr ${t.arrival_time} / Dep ${t.departure_time} • Full Route: ${t.origin_code} → ${t.destination_code}`
              }
            </div>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-primary btn-sm" data-inspect-route="${t.train_number}">Inspect Route Map</button>
              <button type="button" class="btn btn-secondary btn-sm" data-pick-train-a="${t.train_number}">Set Train A</button>
              <button type="button" class="btn btn-secondary btn-sm" data-pick-train-b="${t.train_number}">Set Train B</button>
            </div>
          </div>`;
        })
        .join('');

      inspectSingleTrainRoute(data.trains[0].train_number, data.from, data.to);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function inspectSingleTrainRoute(trainNumber, highlightFrom = null, highlightTo = null) {
    try {
      const { route } = await api(`/api/trains/${trainNumber}/route`);
      els.routeDirectTrainSelect.value = route.train_number;
      els.routeDetailTitle.textContent = `${route.train_number} — ${route.name}`;
      els.routeDetailMeta.textContent = `${route.operator} • ${route.total_distance_km} km • Total Travel Time: ${route.total_duration_display} • ${route.stops.length} stops`;

      window.MeetVisualizer.renderSingleTrainRouteMap(
        els.singleRouteMapContainer,
        route,
        highlightFrom,
        highlightTo
      );

      els.routeSegmentsTableWrap.innerHTML = `
        <table>
          <thead>
            <tr><th>Segment</th><th>Dep → Arr</th><th>Dist</th><th>Time</th><th>Avg Speed</th></tr>
          </thead>
          <tbody>
            ${route.segments
              .map(
                (seg) => `
              <tr>
                <td><strong>${seg.from_code} → ${seg.to_code}</strong><br><span class="muted">${escapeHtml(seg.from_name)} to ${escapeHtml(seg.to_name)}</span></td>
                <td class="mono">${seg.departure_time} → ${seg.arrival_time}</td>
                <td class="mono">${seg.distance_km} km</td>
                <td class="mono">${seg.duration_display}</td>
                <td class="mono">${seg.avg_speed_kmh} km/h</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
    } catch (err) {
      showToast(err.message);
    }
  }

  els.openAddTrainModalBtn.addEventListener('click', openAddTrainModal);
  els.closeAddTrainModalBtn.addEventListener('click', closeAddTrainModal);
  els.cancelAddTrainBtn.addEventListener('click', closeAddTrainModal);
  els.addStopRowBtn.addEventListener('click', () => addCustomStopRow());

  els.addTrainForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.addTrainError.classList.add('hidden');
    const stops = [...els.customStopsContainer.querySelectorAll('.custom-stop-row')].map((row) => ({
      station_code: row.querySelector('.cs-station').value,
      arrival_time: row.querySelector('.cs-arr').value,
      departure_time: row.querySelector('.cs-dep').value,
      day_offset: Number(row.querySelector('.cs-day').value),
      distance_km: Number(row.querySelector('.cs-km').value),
    }));

    try {
      const { train } = await api('/api/trains', {
        method: 'POST',
        body: JSON.stringify({
          train_number: document.getElementById('newTrainNumber').value.trim(),
          name: document.getElementById('newTrainName').value.trim(),
          type: document.getElementById('newTrainType').value,
          stops,
        }),
      });
      closeAddTrainModal();
      showToast(`Added train ${train.train_number} to SQLite database!`);
      await loadInitialData();
      inspectTrain(train.train_number);
    } catch (err) {
      els.addTrainError.textContent = err.message;
      els.addTrainError.classList.remove('hidden');
    }
  });

  function showOfflinePlan() {
    let cached = null;
    try {
      cached = JSON.parse(localStorage.getItem('meetOnTrack.lastPlan') || 'null');
    } catch {
      cached = null;
    }
    if (!cached) return false;
    document.getElementById('offlineBanner').classList.remove('hidden');
    state.currentCalc = cached;
    state.cursorMs = cached.simulation.defaultCursorMs;
    renderResults(cached);
    return true;
  }

  // Small public surface used by features.js (planner, live tracking, alerts).
  window.MeetApp = {
    state,
    api,
    showToast,
    switchTab,
    escapeHtml,
    formatUtcMs,
    openMeetupRoom,
    saveMeetup: saveCurrentMeetup,
    refreshRoom: () => state.activeMeetupId && openMeetupRoom(state.activeMeetupId),
  };

  (async function init() {
    try {
      await loadInitialData();
      const match = /^\/meetup\/([a-zA-Z0-9_-]+)/.exec(window.location.pathname);
      const params = new URLSearchParams(window.location.search);
      if (match) {
        await openMeetupRoom(match[1]);
      } else if (params.get('a') && params.get('b')) {
        // Opened from Simple Mode's "See full details": the trains are already chosen, so no example list
        const presets = document.querySelector('.presets-bar');
        if (presets) presets.classList.add('hidden');
        els.trainA.value = params.get('a');
        els.trainB.value = params.get('b');
        els.dateA.value = params.get('da') || todayPlus(0);
        els.dateB.value = params.get('db') || els.dateA.value;
        els.personA.value = 'You';
        els.personB.value = 'Friend';
        updateTrainSummaries();
        await calculateMeetPoint();
      } else {
        applyPreset('rajdhani', true);
      }
    } catch (err) {
      els.healthText.textContent = navigator.onLine ? 'API Error' : 'Offline';
      if (!showOfflinePlan()) {
        showToast(`Initialization failed: ${err.message}`);
      }
    }
  })();
})();

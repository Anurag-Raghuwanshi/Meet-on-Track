/* Meet on Track — Live Train Status: one train's live status, and shared journeys. */
(function () {
  const $ = (id) => document.getElementById(id);
  const REFRESH_MS = 30000;
  const GPS_SEND_MS = 20000;

  const T = {
    en: {
      langBtn: 'हिंदी',
      home: 'Home',
      pageTitle: 'Live Train Status',
      pageSub: 'Live running status, every station, and expected times.',
      tripTitle: 'Live journey',
      tripSub: 'Follow your friend\'s train live and know when to reach the station.',
      trainLabel: 'Train',
      runLabel: 'Journey',
      autoRun: 'Current run (automatic)',
      startedOn: (d) => `Started ${d}`,
      showStatus: 'Show live status',
      from: 'From',
      to: 'To',
      nextStation: 'Next station',
      distance: 'Distance covered',
      speed: 'Speed',
      speedNote: 'from timetable',
      arrival: 'Reaches destination',
      refresh: 'Refresh',
      shareJourney: 'I\'m on this train — share my journey',
      allStations: 'All stations',
      youAreSharing: 'You are sharing this journey',
      ownerHelp: 'Keep this page open. Your phone\'s location keeps the train\'s position correct for your friends.',
      copy: 'Copy',
      copied: 'Link copied',
      sendWhatsApp: 'Send on WhatsApp',
      startGps: 'Share my live location',
      stopGps: 'Stop sharing location',
      demoTitle: 'Demo mode (no train needed)',
      pretendAt: 'Pretend I am at',
      minutesLate: 'Minutes late',
      sendDemo: 'Send demo position',
      endTrip: 'End sharing',
      endConfirm: 'Stop sharing this journey? The link will stop working for your friends.',
      pickupTitle: 'Picking someone up?',
      pickupHelp: 'Choose the station. We\'ll tell you when the train arrives and when to leave home.',
      station: 'Station',
      chooseStation: 'Choose a station',
      notDecided: 'Not decided yet',
      travelTime: 'Your travel time to the station (min)',
      madeBy: 'Designed & developed by',
      disclaimer: 'Positions are worked out from the timetable, reported delays and travellers\' GPS. Not affiliated with Indian Railways.',
      shareTitle: 'Share your journey',
      shareHelp: 'Your friend gets a link to follow this train live — useful when someone is picking you up.',
      yourName: 'Your name',
      coachSeat: 'Coach & seat (optional)',
      getDownAt: 'Where will you get down? (optional)',
      cancel: 'Cancel',
      createLink: 'Create link',
      onTime: 'On time',
      late: (n) => `${n} min late`,
      early: (n) => `${n} min early`,
      updated: (t) => `Updated ${t} · refreshes every 30 s`,
      notStarted: (o, t) => `Not started yet. Leaves ${o} at ${t}`,
      atStation: (s, p) => `At ${s}${p ? ` · Platform ${p}` : ''}`,
      between: (a, b) => `Between ${a} and ${b}`,
      reached: (d, t) => `Reached ${d} at ${t}`,
      subRunning: (n, eta) => `Next stop ${n} in ${eta}`,
      subNotStarted: 'The train has not left its first station yet.',
      subReached: 'This journey is complete.',
      subHalt: (n) => `Leaves at ${n}`,
      covered: (a, b) => `${a} of ${b} km`,
      kmLeft: (n) => `${n} km to go`,
      pct: (p) => `${p}% of the journey done`,
      expected: 'Expected',
      stationsNote: (n, d) => `${n} stations · ${d}`,
      offlineNote: 'Offline — position worked out from the saved timetable',
      comingHere: (n) => `${n} is coming here`,
      yourNameFriend: 'Your name (so they know you are coming)',
      addName: 'Add your name so the traveller can see you are coming.',
      savedComing: (st) => `Saved. The traveller can see you are coming to ${st}.`,
      allStopsBtn: (n) => `Show all ${n} stations (including ones passed without stopping)`,
      haltsOnlyBtn: 'Show only stations where the train stops',
      day: (d) => `Day ${d}`,
      pf: (p) => `PF ${p}`,
      halt: (m) => `${m} min halt`,
      left: 'Left',
      now: 'Now',
      inMin: (m) => `in ${fmtDur(m, 'en')}`,
      trainHere: 'Train is here',
      pickupTag: 'Pickup here',
      kmFromStart: (k) => `${k} km`,
      arrivesIn: (m) => `Arrives in ${fmtDur(m, 'en')}`,
      arrivesAt: 'Train arrives at',
      platformHalt: (p, h) => (p ? `Platform ${p} · stops ${h} min` : `Stops ${h} min`),
      leaveAt: 'Leave home at',
      leaveNow: 'Leave now',
      leaveNowSub: 'You may already be a little late — head out now.',
      leaveSub: (m) => `${m} min to reach + 10 min spare`,
      alreadyLeft: 'The train has already left this station.',
      atNow: 'The train is at this station right now.',
      trackingWho: (n) => `Tracking ${n}`,
      onTrain: (num, name) => `on ${num} ${name}`,
      coach: (c) => `Coach ${c}`,
      gpsSeen: (s) => `phone location ${ago(s, 'en')}`,
      noGps: 'no phone location yet — position from timetable',
      demoTag: 'demo position',
      live: 'Live',
      demo: 'Demo',
      offline: 'Reconnecting',
      watching: (n) => (n === 1 ? '1 person watching' : `${n} people watching`),
      ended: 'This journey is no longer being shared.',
      notFound: 'This shared journey was not found. It may have ended.',
      gpsOn: 'Sharing your location. Keep this page open.',
      gpsSent: (h) => `Location sent. ${h}`,
      gpsOff: 'Location sharing stopped.',
      gpsDenied: 'Location permission was denied. Allow location for this site in your browser settings.',
      gpsInsecure: 'Location needs a secure (https) link. Open the app on its https address, or use Demo mode.',
      gpsNone: 'This device cannot share location.',
      gpsOffRoute: 'Your location is far from this train\'s route, so it was not used. On the train it will work.',
      demoSent: 'Demo position sent. Your friends now see the train there.',
      localNote: 'This link uses your Wi-Fi address. Your friend must be on the same Wi-Fi until the app is put online.',
      localOnly: 'This link only works on this computer. Put the app online to share it.',
      shareMsg: (name, train, url) => `${name} is travelling on ${train}. Follow the train live here: ${url}`,
      linkReady: 'Link ready. Send it to the person picking you up.',
      error: 'Something went wrong',
      chooseTrain: 'Choose a train',
      trainNotFound: (n) => `Train ${n} was not found. Check the number and choose the train from the list.`,
      hr: 'h',
      min: 'min',
      seen: 'just now',
    },
    hi: {
      langBtn: 'English',
      home: 'होम',
      pageTitle: 'ट्रेन लाइव स्थिति',
      pageSub: 'ट्रेन की लाइव स्थिति, हर स्टेशन और पहुँचने का अनुमानित समय।',
      tripTitle: 'लाइव यात्रा',
      tripSub: 'दोस्त की ट्रेन लाइव देखें और जानें कि स्टेशन कब पहुँचना है।',
      trainLabel: 'ट्रेन',
      runLabel: 'यात्रा',
      autoRun: 'अभी चल रही यात्रा (अपने आप)',
      startedOn: (d) => `${d} को चली`,
      showStatus: 'लाइव स्थिति देखें',
      from: 'से',
      to: 'तक',
      nextStation: 'अगला स्टेशन',
      distance: 'तय दूरी',
      speed: 'रफ़्तार',
      speedNote: 'टाइम-टेबल के अनुसार',
      arrival: 'मंज़िल पर पहुँचेगी',
      refresh: 'रीफ़्रेश',
      shareJourney: 'मैं इस ट्रेन में हूँ — यात्रा शेयर करें',
      allStations: 'सभी स्टेशन',
      youAreSharing: 'आप यह यात्रा शेयर कर रहे हैं',
      ownerHelp: 'यह पेज खुला रखें। आपके फ़ोन की लोकेशन से दोस्तों को ट्रेन की सही जगह दिखती है।',
      copy: 'कॉपी',
      copied: 'लिंक कॉपी हो गया',
      sendWhatsApp: 'WhatsApp पर भेजें',
      startGps: 'मेरी लाइव लोकेशन शेयर करें',
      stopGps: 'लोकेशन शेयर बंद करें',
      demoTitle: 'डेमो मोड (ट्रेन की ज़रूरत नहीं)',
      pretendAt: 'मान लें मैं यहाँ हूँ',
      minutesLate: 'कितने मिनट लेट',
      sendDemo: 'डेमो लोकेशन भेजें',
      endTrip: 'शेयर करना बंद करें',
      endConfirm: 'यह यात्रा शेयर करना बंद करें? दोस्तों के लिए लिंक काम करना बंद कर देगा।',
      pickupTitle: 'किसी को लेने जा रहे हैं?',
      pickupHelp: 'स्टेशन चुनें। हम बताएँगे ट्रेन कब पहुँचेगी और आपको घर से कब निकलना है।',
      station: 'स्टेशन',
      chooseStation: 'स्टेशन चुनें',
      notDecided: 'अभी तय नहीं',
      travelTime: 'स्टेशन तक पहुँचने में आपका समय (मिनट)',
      madeBy: 'डिज़ाइन और डेवलपमेंट',
      disclaimer: 'ट्रेन की जगह टाइम-टेबल, बताई गई देरी और यात्रियों के GPS से निकाली जाती है। भारतीय रेल से संबद्ध नहीं।',
      shareTitle: 'अपनी यात्रा शेयर करें',
      shareHelp: 'दोस्त को एक लिंक मिलेगा जिससे वह ट्रेन लाइव देख सकेगा — जब कोई आपको लेने आ रहा हो तब काम का।',
      yourName: 'आपका नाम',
      coachSeat: 'कोच और सीट (वैकल्पिक)',
      getDownAt: 'आप कहाँ उतरेंगे? (वैकल्पिक)',
      cancel: 'रद्द करें',
      createLink: 'लिंक बनाएँ',
      onTime: 'समय पर',
      late: (n) => `${n} मिनट लेट`,
      early: (n) => `${n} मिनट पहले`,
      updated: (t) => `${t} पर अपडेट · हर 30 सेकंड में रीफ़्रेश`,
      notStarted: (o, t) => `अभी चली नहीं है। ${o} से ${t} पर चलेगी`,
      atStation: (s, p) => `${s} पर खड़ी है${p ? ` · प्लेटफ़ॉर्म ${p}` : ''}`,
      between: (a, b) => `${a} और ${b} के बीच`,
      reached: (d, t) => `${d} ${t} पर पहुँच गई`,
      subRunning: (n, eta) => `अगला स्टॉप ${n}, ${eta} में`,
      subNotStarted: 'ट्रेन अभी पहले स्टेशन से नहीं चली है।',
      subReached: 'यह यात्रा पूरी हो गई है।',
      subHalt: (n) => `${n} पर चलेगी`,
      covered: (a, b) => `${b} में से ${a} किमी`,
      kmLeft: (n) => `${n} किमी बाकी`,
      pct: (p) => `${p}% यात्रा पूरी`,
      expected: 'अनुमानित',
      stationsNote: (n, d) => `${n} स्टेशन · ${d}`,
      offlineNote: 'ऑफ़लाइन — सेव किए गए टाइम-टेबल से जगह निकाली गई',
      comingHere: (n) => `${n} यहाँ लेने आ रहे हैं`,
      yourNameFriend: 'आपका नाम (ताकि उन्हें पता रहे कि आप आ रहे हैं)',
      addName: 'अपना नाम लिखें ताकि यात्री देख सके कि आप आ रहे हैं।',
      savedComing: (st) => `सेव हो गया। यात्री देख सकते हैं कि आप ${st} आ रहे हैं।`,
      allStopsBtn: (n) => `सभी ${n} स्टेशन दिखाएँ (बिना रुके निकलने वाले भी)`,
      haltsOnlyBtn: 'सिर्फ़ रुकने वाले स्टेशन दिखाएँ',
      day: (d) => `दिन ${d}`,
      pf: (p) => `PF ${p}`,
      halt: (m) => `${m} मिनट रुकेगी`,
      left: 'निकल गई',
      now: 'अभी',
      inMin: (m) => `${fmtDur(m, 'hi')} में`,
      trainHere: 'ट्रेन यहाँ है',
      pickupTag: 'यहाँ लेने आना है',
      kmFromStart: (k) => `${k} किमी`,
      arrivesIn: (m) => `${fmtDur(m, 'hi')} में पहुँचेगी`,
      arrivesAt: 'ट्रेन पहुँचेगी',
      platformHalt: (p, h) => (p ? `प्लेटफ़ॉर्म ${p} · ${h} मिनट रुकेगी` : `${h} मिनट रुकेगी`),
      leaveAt: 'घर से निकलें',
      leaveNow: 'अभी निकलें',
      leaveNowSub: 'शायद थोड़ी देर हो चुकी है — अभी निकल जाएँ।',
      leaveSub: (m) => `पहुँचने में ${m} मिनट + 10 मिनट अतिरिक्त`,
      alreadyLeft: 'ट्रेन इस स्टेशन से निकल चुकी है।',
      atNow: 'ट्रेन अभी इसी स्टेशन पर है।',
      trackingWho: (n) => `${n} की ट्रेन`,
      onTrain: (num, name) => `${num} ${name}`,
      coach: (c) => `कोच ${c}`,
      gpsSeen: (s) => `फ़ोन लोकेशन ${ago(s, 'hi')}`,
      noGps: 'अभी फ़ोन लोकेशन नहीं — जगह टाइम-टेबल से',
      demoTag: 'डेमो लोकेशन',
      live: 'लाइव',
      demo: 'डेमो',
      offline: 'दोबारा जुड़ रहा है',
      watching: (n) => `${n} लोग देख रहे हैं`,
      ended: 'यह यात्रा अब शेयर नहीं हो रही है।',
      notFound: 'यह शेयर की गई यात्रा नहीं मिली। शायद बंद हो चुकी है।',
      gpsOn: 'आपकी लोकेशन शेयर हो रही है। यह पेज खुला रखें।',
      gpsSent: (h) => `लोकेशन भेज दी गई। ${h}`,
      gpsOff: 'लोकेशन शेयर बंद हो गई।',
      gpsDenied: 'लोकेशन की अनुमति नहीं मिली। ब्राउज़र सेटिंग में इस साइट के लिए लोकेशन चालू करें।',
      gpsInsecure: 'लोकेशन के लिए सुरक्षित (https) लिंक चाहिए। ऐप को https पते पर खोलें, या डेमो मोड इस्तेमाल करें।',
      gpsNone: 'यह डिवाइस लोकेशन शेयर नहीं कर सकता।',
      gpsOffRoute: 'आपकी लोकेशन इस ट्रेन के रूट से बहुत दूर है, इसलिए इस्तेमाल नहीं हुई। ट्रेन में यह काम करेगी।',
      demoSent: 'डेमो लोकेशन भेज दी गई। दोस्तों को ट्रेन अब वहीं दिखेगी।',
      localNote: 'यह लिंक आपके Wi-Fi पते का है। ऐप ऑनलाइन होने तक दोस्त भी उसी Wi-Fi पर होना चाहिए।',
      localOnly: 'यह लिंक सिर्फ़ इसी कंप्यूटर पर चलेगा। शेयर करने के लिए ऐप को ऑनलाइन डालें।',
      shareMsg: (name, train, url) => `${name} ${train} से यात्रा कर रहे हैं। ट्रेन यहाँ लाइव देखें: ${url}`,
      linkReady: 'लिंक तैयार है। जो आपको लेने आ रहा है उसे भेजें।',
      error: 'कुछ गड़बड़ हुई',
      chooseTrain: 'ट्रेन चुनें',
      trainNotFound: (n) => `ट्रेन ${n} नहीं मिली। नंबर जाँचें और सूची में से ट्रेन चुनें।`,
      hr: 'घं',
      min: 'मि',
      seen: 'अभी',
    },
  };

  let lang = localStorage.getItem('mot.lang') || 'en';
  const t = () => T[lang];

  const tripMatch = location.pathname.match(/^\/trip\/([\w-]+)/);
  const state = {
    mode: tripMatch ? 'trip' : 'train',
    tripId: tripMatch ? tripMatch[1] : null,
    owner: false,
    trains: [],
    live: null,
    view: null,
    pickup: '',
    timer: null,
    es: null,
    gpsWatch: null,
    gpsLastSent: 0,
    shareUrl: '',
    connected: false,
  };

  // Shared with track-extras.js (alarm, notifications, offline, station info).
  window.TrackApp = {
    state,
    get lang() { return lang; },
    api: (...a) => api(...a),
    esc: (v) => esc(v),
    fmtDur: (m) => fmtDur(m),
    labelTime: (ms) => labelTime(ms),
    toast: (m) => toast(m),
    render: () => render(),
    setPickup: (code) => { $('pickupStation').value = code; choosePickup(); },
    // Extra screen text (English + Hindi) from track-extras.js.
    addStrings: (extra) => {
      for (const l of Object.keys(extra)) Object.assign(T[l], extra[l]);
      applyLanguage();
    },
    t: () => t(),
  };

  // ---------------------------------------------------------------- helpers
  async function api(url, options = {}) {
    const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function fmtDur(min, l = lang) {
    const m = Math.max(0, Math.round(min));
    const h = Math.floor(m / 60);
    const r = m % 60;
    const L = T[l];
    if (h && r) return `${h} ${L.hr} ${r} ${L.min}`;
    if (h) return `${h} ${L.hr}`;
    return `${r} ${L.min}`;
  }

  function ago(sec, l = lang) {
    if (sec === null || sec === undefined) return '';
    if (sec < 15) return T[l].seen;
    if (sec < 90) return l === 'hi' ? `${sec} सेकंड पहले` : `${sec} s ago`;
    const m = Math.round(sec / 60);
    if (m < 90) return l === 'hi' ? `${m} मिनट पहले` : `${m} min ago`;
    return l === 'hi' ? `${Math.round(m / 60)} घंटे पहले` : `${Math.round(m / 60)} h ago`;
  }

  // Journey times are kept as IST clock labels in UTC fields.
  function labelTime(ms) {
    const d = new Date(ms);
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  }
  function labelDay(ms) {
    const d = new Date(ms);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
  }
  function prettyDate(iso) {
    return labelDay(Date.parse(`${iso}T00:00:00Z`));
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function stopName(code) {
    const s = state.live && state.live.stops.find((x) => x.code === code);
    return s ? s.name : code;
  }

  function trainPhoto(train) {
    const name = `${train.type || ''} ${train.name || ''}`.toLowerCase();
    if (name.includes('vande')) return '/photos/vande-bharat.jpg';
    if (name.includes('rajdhani') || name.includes('duronto')) return '/photos/red-engine.jpg';
    if (name.includes('shatabdi')) return '/photos/busy-platform.jpg';
    return '/photos/foggy-train.jpg';
  }

  // ---------------------------------------------------------------- language
  function applyLanguage() {
    document.documentElement.lang = lang;
    document.body.classList.toggle('hi', lang === 'hi');
    $('langBtn').textContent = t().langBtn;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const v = t()[el.dataset.i18n];
      if (typeof v === 'string') el.textContent = v;
    });
    if (state.mode === 'trip') {
      $('pageTitle').textContent = t().tripTitle;
      $('pageSub').textContent = t().tripSub;
    }
    fillRunSelect();
    if (state.live) render();
  }

  // ---------------------------------------------------------------- train list
  async function loadTrains() {
    const { trains } = await api('/api/trains');
    state.trains = trains;
    const sel = $('trainSelect');
    sel.innerHTML = `<option value="">${esc(t().chooseTrain)}</option>` +
      trains.map((tr) => `<option value="${esc(tr.train_number)}">${esc(tr.train_number)} · ${esc(tr.name)}</option>`).join('');
  }

  function fillRunSelect() {
    const sel = $('runSelect');
    const current = sel.value;
    const today = new Date(Date.now() + 330 * 60000);
    const opts = [`<option value="">${esc(t().autoRun)}</option>`];
    for (let i = 0; i < 3; i++) {
      const d = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
      opts.push(`<option value="${d}">${esc(t().startedOn(prettyDate(d)))}</option>`);
    }
    sel.innerHTML = opts.join('');
    sel.value = current || '';
  }

  // ---------------------------------------------------------------- loading
  async function loadTrainStatus() {
    const num = $('trainSelect').value;
    if (!num) return;
    const date = $('runSelect').value;
    const q = new URLSearchParams();
    if (date) q.set('date', date);
    try {
      state.live = await api(`/api/trains/${encodeURIComponent(num)}/live${q.toString() ? `?${q}` : ''}`);
      state.offline = false;
      state.updatedAt = new Date();
      render();
    } catch (err) {
      if (!err.status && useOffline(num)) return;
      toast(`${t().error} (${err.message})`);
    }
  }

  // No network (for example inside the train): work the position out from the saved timetable.
  function useOffline(key) {
    const off = window.TrackExtras && window.TrackExtras.offlineLive(key);
    if (!off) return false;
    state.live = off;
    state.offline = true;
    state.updatedAt = new Date();
    render();
    return true;
  }

  async function loadTrip() {
    try {
      applyTripView(await api(`/api/trips/${state.tripId}`));
    } catch (err) {
      if (err.status === 404) return tripGone(t().notFound);
      if (!err.status && useOffline(state.live || `trip:${state.tripId}`)) return;
      toast(`${t().error} (${err.message})`);
    }
  }

  function applyTripView(view) {
    state.view = view;
    state.live = view.live;
    state.offline = false;
    state.updatedAt = new Date();
    if (!state.pickupTouched) {
      const me = myWatcher();
      state.pickup = (me && me.pickup_station) || view.trip.pickup_station || state.pickup || '';
      if (me && !state.travelTouched) $('pickupTravel').value = me.travel_minutes;
    }
    render();
  }

  function tripGone(msg) {
    stopGps();
    if (state.es) state.es.close();
    clearInterval(state.timer);
    $('statusCard').classList.add('hidden');
    $('trackColumns').classList.add('hidden');
    $('tripBanner').classList.remove('hidden');
    $('tripWho').textContent = msg;
    $('tripMeta').textContent = '';
    const pill = $('tripLive');
    pill.className = 'live-pill off';
    pill.textContent = '—';
  }

  function connectStream() {
    if (!window.EventSource) return;
    const es = new EventSource(`/api/trips/${state.tripId}/stream`);
    state.es = es;
    es.addEventListener('open', () => { state.connected = true; renderBanner(); });
    es.addEventListener('error', () => { state.connected = false; renderBanner(); });
    es.addEventListener('update', (e) => {
      try { applyTripView(JSON.parse(e.data)); } catch { /* ignore bad message */ }
    });
    es.addEventListener('ended', () => {
      es.close();
      localStorage.removeItem(`mot.trip.${state.tripId}`);
      tripGone(t().ended);
    });
  }

  function startAutoRefresh() {
    clearInterval(state.timer);
    state.timer = setInterval(() => {
      if (document.hidden) return;
      if (state.mode === 'trip') loadTrip();
      else loadTrainStatus();
    }, REFRESH_MS);
  }

  // ---------------------------------------------------------------- rendering
  function headlineFor(live) {
    const L = t();
    if (live.state === 'NOT_STARTED') return L.notStarted(live.origin.name, live.origin.departure);
    if (live.state === 'ARRIVED') return L.reached(live.destination.name, live.destination.arrival);
    if (live.state === 'AT_STATION') {
      const s = live.stops.find((x) => x.code === live.currentStop);
      return L.atStation(s ? s.name : '', s ? s.platform : '');
    }
    return L.between(stopName(live.position.from), stopName(live.position.to));
  }

  function subFor(live) {
    const L = t();
    if (live.state === 'NOT_STARTED') return L.subNotStarted;
    if (live.state === 'ARRIVED') return L.subReached;
    if (live.state === 'AT_STATION') {
      const s = live.stops.find((x) => x.code === live.currentStop);
      if (s && s.index !== live.stops.length - 1) return L.subHalt(s.expected_departure);
    }
    if (live.nextStop) return L.subRunning(live.nextStop.name, fmtDur(live.nextStop.eta_minutes));
    return '';
  }

  function delayLabel(n) {
    if (n > 0) return t().late(n);
    if (n < 0) return t().early(-n);
    return t().onTime;
  }

  function render() {
    const live = state.live;
    if (!live) return;
    const L = t();
    $('statusCard').classList.remove('hidden');
    $('trackColumns').classList.remove('hidden');

    $('statusPhoto').style.backgroundImage = `url('${trainPhoto(live.train)}')`;
    $('trainBadge').textContent = `${live.train.number} · ${live.train.name}`;
    $('statusHeadline').textContent = headlineFor(live);
    $('statusSub').textContent = subFor(live);
    const chip = $('delayChip');
    chip.textContent = delayLabel(live.delayMinutes);
    chip.className = `delay-chip${live.delayMinutes > 0 ? ' late' : live.delayMinutes < 0 ? ' early' : ''}`;
    $('updatedText').textContent = state.offline
      ? L.offlineNote
      : L.updated(state.updatedAt.toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' }));

    // progress origin -> destination
    const pct = Math.max(0, Math.min(100, Number(live.position.progressPct || 0)));
    $('originName').textContent = live.origin.name;
    $('originTime').textContent = live.stops[0].scheduled_departure;
    $('destName').textContent = live.destination.name;
    $('destTime').textContent = live.destination.arrival_display;
    $('progressFill').style.width = `${pct}%`;
    $('progressTrain').style.left = `${Math.max(4, Math.min(96, pct))}%`;
    $('progressText').textContent = L.pct(Math.round(pct));

    // stats
    const dist = Math.round(live.position.distanceKm || 0);
    $('statDist').textContent = L.covered(dist, Math.round(live.totalKm));
    $('statDistLeft').textContent = L.kmLeft(Math.round(live.remainingKm));
    const speed = live.state === 'RUNNING' ? Math.round(live.position.speedKmh || 0) : 0;
    $('statSpeed').textContent = `${speed} km/h`;
    if (live.nextStop) {
      $('statNext').textContent = live.nextStop.name;
      $('statNextEta').textContent = `${live.nextStop.expected_arrival} · ${L.inMin(live.nextStop.eta_minutes)}`;
    } else {
      $('statNext').textContent = '—';
      $('statNextEta').textContent = '';
    }
    const dest = live.stops[live.stops.length - 1];
    $('statArrive').textContent = live.destination.arrival;
    $('statArriveAt').textContent = live.state === 'ARRIVED' ? L.subReached : `${labelDay(dest.arrMs)} · ${L.inMin(dest.eta_minutes)}`;

    $('openShareBtn').classList.toggle('hidden', state.mode === 'trip' || live.state === 'ARRIVED');

    renderTimeline();
    renderBanner();
    renderOwner();
    renderPickup();
    // Difference between the journey clock (real, or a demo clock) and this device's clock.
    if (!state.offline) state.clockOffset = live.nowMs - (Date.now() + 330 * 60000);
    document.dispatchEvent(new CustomEvent('track:render'));
  }

  function renderTimeline() {
    const live = state.live;
    const L = t();
    const rows = [];
    const last = live.stops.length - 1;
    // Long trains list every station they pass; by default show only real halts.
    const keep = (s, i) => state.showAll || i === 0 || i === last || s.halt_minutes > 0 || s.state === 'here'
      || s.code === state.pickup || s.code === live.position.from || s.code === live.position.to;
    const passing = live.stops.filter((s, i) => !(i === 0 || i === last || s.halt_minutes > 0)).length;
    live.stops.forEach((s, i) => {
      if (!keep(s, i)) return;
      const isFirst = i === 0;
      const sch = isFirst ? s.scheduled_departure : s.scheduled_arrival;
      const exp = isFirst ? s.expected_departure : s.expected_arrival;
      const lateCls = live.delayMinutes > 0 ? ' late' : '';
      const showExp = exp !== sch && s.state !== 'departed';
      const meta = [L.kmFromStart(Math.round(s.distance_km)), s.platform ? L.pf(s.platform) : '', !isFirst && i !== last && s.halt_minutes ? L.halt(s.halt_minutes) : '', s.day > 1 ? L.day(s.day) : '']
        .filter(Boolean).join(' · ');
      const pickup = state.pickup === s.code;
      const coming = ((state.view && state.view.watchers) || []).filter((w) => w.pickup_station === s.code && w.id !== myWatcherId());
      let eta = '';
      if (s.state === 'departed') eta = L.left;
      else if (s.state === 'here') eta = L.now;
      else eta = L.inMin(s.eta_minutes);
      rows.push(`
        <div class="tl-row tl-click ${s.state}${pickup || coming.length ? ' pickup' : ''}" data-code="${esc(s.code)}" role="button" tabindex="0">
          <div class="tl-time"><b>${esc(sch)}</b>${showExp ? `<span class="exp${lateCls}">${esc(exp)}</span>` : ''}</div>
          <div class="tl-rail"><span class="tl-dot"></span></div>
          <div class="tl-info">
            <strong>${esc(s.name)}</strong>
            <span class="tl-meta">${esc(s.code)} · ${esc(meta)}</span>
            ${s.state === 'here' ? `<span class="tl-tag">${esc(L.trainHere)}</span>` : ''}
            ${pickup ? `<span class="tl-tag pick">${esc(L.pickupTag)}</span>` : ''}
            ${coming.map((w) => `<span class="tl-tag pick">${esc(L.comingHere(w.name))}</span>`).join(' ')}
          </div>
          <div class="tl-eta">${esc(eta)}</div>
        </div>`);
      // The moving train sits between the station it left and the next one.
      if (live.state === 'RUNNING' && s.code === live.position.from && live.stops[i + 1] && live.stops[i + 1].code === live.position.to) {
        const next = live.stops[i + 1];
        let seg = live.position.segmentProgress;
        if (seg === null || seg === undefined) {
          const span = next.distance_km - s.distance_km;
          seg = span > 0 ? ((live.position.distanceKm || 0) - s.distance_km) / span : 0.5;
        }
        seg = Math.max(0.1, Math.min(0.9, seg));
        const kmLeft = Math.max(0, Math.round(next.distance_km - (live.position.distanceKm || 0)));
        rows.push(`
          <div class="tl-between departed" style="--seg:${Math.round(seg * 100)}%">
            <div></div>
            <div class="tl-rail"><span class="tl-train"><svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M9 20l-2 2M15 20l2 2M8 16l-1 4h10l-1-4"/></svg></span></div>
            <div class="tl-between-text">${esc(L.kmLeft(kmLeft))} · ${esc(next.name)}</div>
          </div>`);
      }
    });
    if (passing > 0) {
      rows.push(`<button type="button" class="act ghost full tl-toggle" data-toggle-stops>${esc(state.showAll ? L.haltsOnlyBtn : L.allStopsBtn(live.stops.length))}</button>`);
    }
    $('timeline').innerHTML = rows.join('');
    $('timelineNote').textContent = L.stationsNote(live.stops.length - passing, delayLabel(live.delayMinutes));
  }

  function renderBanner() {
    if (state.mode !== 'trip' || !state.view) return;
    const L = t();
    const { trip, gps, viewers } = state.view;
    const live = state.view.live;
    $('tripBanner').classList.remove('hidden');
    $('tripWho').textContent = L.trackingWho(trip.traveller_name);
    const bits = [L.onTrain(live.train.number, live.train.name)];
    if (trip.coach_seat) bits.push(L.coach(trip.coach_seat));
    if (trip.demo) bits.push(L.demoTag);
    else bits.push(gps ? L.gpsSeen(gps.seen_seconds_ago) : L.noGps);
    if (viewers) bits.push(L.watching(viewers));
    $('tripMeta').textContent = bits.join(' · ');
    const pill = $('tripLive');
    if (trip.demo) { pill.className = 'live-pill warn'; pill.textContent = L.demo; }
    else if (state.connected) { pill.className = 'live-pill on'; pill.textContent = L.live; }
    else { pill.className = 'live-pill off'; pill.textContent = L.offline; }
  }

  function renderOwner() {
    const show = state.mode === 'trip' && state.owner;
    $('ownerCard').classList.toggle('hidden', !show);
    // The traveller is on the train; the pickup helper is for the people coming to the station.
    $('pickupCard').classList.toggle('hidden', show);
    if (!show) return;
    const demo = $('demoStation');
    if (!demo.options.length) {
      demo.innerHTML = state.live.stops.map((s) => `<option value="${esc(s.code)}">${esc(s.name)} (${esc(s.code)})</option>`).join('');
      const next = state.live.stops.find((s) => s.state !== 'departed');
      if (next) demo.value = next.code;
    }
    buildShareUrl();
  }

  async function buildShareUrl() {
    if (state.shareUrl) return;
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    let url = `${location.origin}/trip/${state.tripId}`;
    const note = $('ownerNote');
    if (local) {
      try {
        const net = await api('/api/network');
        if (net.addresses.length) {
          url = `http://${net.addresses[0]}:${location.port || net.port}/trip/${state.tripId}`;
          note.textContent = t().localNote;
        } else {
          note.textContent = t().localOnly;
        }
      } catch {
        note.textContent = t().localOnly;
      }
      note.classList.remove('hidden');
    }
    state.shareUrl = url;
    $('ownerLink').value = url;
    const v = state.view;
    const msg = t().shareMsg(v.trip.traveller_name, `${v.live.train.number} ${v.live.train.name}`, url);
    $('ownerWa').href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  function renderPickup() {
    const live = state.live;
    const L = t();
    const sel = $('pickupStation');
    const opts = [`<option value="">${esc(L.chooseStation)}</option>`].concat(
      live.stops.filter((s, i) => i > 0).map((s) => `<option value="${esc(s.code)}">${esc(s.name)} (${esc(s.code)})</option>`));
    const html = opts.join('');
    if (sel.dataset.html !== html) { sel.innerHTML = html; sel.dataset.html = html; }
    sel.value = state.pickup || '';

    const out = $('pickupResult');
    const s = live.stops.find((x) => x.code === state.pickup);
    if (!s) { out.innerHTML = ''; return; }
    if (s.state === 'departed') { out.innerHTML = `<div class="leave-box done">${esc(L.alreadyLeft)}</div>`; return; }
    if (s.state === 'here') { out.innerHTML = `<div class="leave-box now"><div><strong>${esc(L.atNow)}</strong>${esc(L.platformHalt(s.platform, s.halt_minutes))}</div></div>`; return; }

    const travel = Math.max(0, Number($('pickupTravel').value || 0));
    const leaveMs = s.arrMs - (travel + 10) * 60000;
    const leaveIn = (leaveMs - live.nowMs) / 60000;
    const leave = leaveIn <= 0
      ? `<div class="leave-box now"><svg class="ico"><use href="#i-car" /></svg><div><strong>${esc(L.leaveNow)}</strong>${esc(L.leaveNowSub)}</div></div>`
      : `<div class="leave-box"><svg class="ico"><use href="#i-car" /></svg><div><small>${esc(L.leaveAt)}</small><strong>${esc(labelTime(leaveMs))} · ${esc(L.inMin(leaveIn))}</strong>${esc(L.leaveSub(travel))}</div></div>`;
    out.innerHTML = `
      <div class="pick-box">
        <small>${esc(L.arrivesAt)} ${esc(s.name)}</small>
        <span class="big">${esc(s.expected_arrival)}</span>
        <p>${esc(L.arrivesIn(s.eta_minutes))} · ${esc(L.platformHalt(s.platform, s.halt_minutes))}</p>
      </div>${leave}`;
  }

  // ---------------------------------------------------------------- sharing (traveller)
  function openShareSheet() {
    if (!state.live) return;
    const L = t();
    $('shareStation').innerHTML = `<option value="">${esc(L.notDecided)}</option>` +
      state.live.stops.filter((s, i) => i > 0 && s.state === 'upcoming').map((s) => `<option value="${esc(s.code)}">${esc(s.name)} (${esc(s.code)})</option>`).join('');
    $('shareName').value = localStorage.getItem('mot.name') || '';
    $('shareSheet').classList.remove('hidden');
    setTimeout(() => $('shareName').focus(), 50);
  }

  async function createTrip(e) {
    e.preventDefault();
    const name = $('shareName').value.trim();
    if (!name) return;
    localStorage.setItem('mot.name', name);
    try {
      const view = await api('/api/trips', {
        method: 'POST',
        body: JSON.stringify({
          traveller_name: name,
          train_number: state.live.train.number,
          start_date: state.live.startDate,
          coach_seat: $('shareCoach').value.trim(),
          pickup_station: $('shareStation').value || undefined,
        }),
      });
      localStorage.setItem(`mot.trip.${view.trip.id}`, 'owner');
      location.href = `/trip/${view.trip.id}?created=1`;
    } catch (err) {
      toast(`${t().error} (${err.message})`);
    }
  }

  function ownerMsg(text, kind = '') {
    const el = $('ownerMsg');
    el.textContent = text;
    el.className = `owner-msg ${kind}`;
  }

  async function sendLocation(body) {
    const res = await api(`/api/trips/${state.tripId}/location`, { method: 'POST', body: JSON.stringify(body) });
    applyTripView(res);
    return res;
  }

  function startGps() {
    const L = t();
    if (!window.isSecureContext) return ownerMsg(L.gpsInsecure, 'warn');
    if (!navigator.geolocation) return ownerMsg(L.gpsNone, 'warn');
    ownerMsg(L.gpsOn, 'ok');
    $('gpsStartBtn').classList.add('hidden');
    $('gpsStopBtn').classList.remove('hidden');
    state.gpsWatch = navigator.geolocation.watchPosition(async (p) => {
      if (Date.now() - state.gpsLastSent < GPS_SEND_MS) return;
      state.gpsLastSent = Date.now();
      try {
        const res = await sendLocation({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy });
        if (res.estimate && res.estimate.onRoute === false) ownerMsg(t().gpsOffRoute, 'warn');
        else ownerMsg(t().gpsSent(headlineFor(res.live)), 'ok');
      } catch (err) {
        ownerMsg(`${t().error} (${err.message})`, 'warn');
      }
    }, (err) => {
      ownerMsg(err.code === 1 ? t().gpsDenied : `${t().error} (${err.message})`, 'warn');
      stopGps(true);
    }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 30000 });
  }

  function stopGps(keepMsg) {
    if (state.gpsWatch !== null && navigator.geolocation) navigator.geolocation.clearWatch(state.gpsWatch);
    state.gpsWatch = null;
    $('gpsStartBtn').classList.remove('hidden');
    $('gpsStopBtn').classList.add('hidden');
    if (keepMsg !== true && state.owner && state.view) ownerMsg(t().gpsOff);
  }

  async function sendDemo() {
    const code = $('demoStation').value;
    const s = state.live.stops.find((x) => x.code === code);
    if (!s) return;
    const late = Number($('demoLate').value || 0);
    const delayMs = state.live.delayMinutes * 60000;
    // Scheduled departure from that station + minutes late = the clock for this demo.
    const scheduledDep = s.depMs - delayMs;
    try {
      await sendLocation({ lat: s.lat, lng: s.lng, accuracy: 20, timestamp_ms: scheduledDep + late * 60000 });
      ownerMsg(t().demoSent, 'ok');
    } catch (err) {
      ownerMsg(`${t().error} (${err.message})`, 'warn');
    }
  }

  async function endTrip() {
    if (!confirm(t().endConfirm)) return;
    try {
      await api(`/api/trips/${state.tripId}`, { method: 'DELETE' });
    } catch { /* already gone */ }
    localStorage.removeItem(`mot.trip.${state.tripId}`);
    const num = state.live ? state.live.train.number : '';
    location.href = `/track${num ? `?train=${encodeURIComponent(num)}` : ''}`;
  }

  async function copyOwnerLink() {
    try {
      await navigator.clipboard.writeText($('ownerLink').value);
    } catch {
      $('ownerLink').select();
      if (document.execCommand) document.execCommand('copy');
    }
    toast(t().copied);
  }

  // ---------------------------------------------------------------- pickup (friend)
  const watcherKey = () => `mot.watcher.${state.tripId}`;
  function myWatcherId() {
    return state.tripId ? localStorage.getItem(watcherKey()) : null;
  }
  function myWatcher() {
    const id = myWatcherId();
    return id && state.view ? (state.view.watchers || []).find((w) => w.id === id) : null;
  }

  let watcherTimer = null;
  function scheduleWatcherSave() {
    if (state.mode !== 'trip' || state.owner) return;
    clearTimeout(watcherTimer);
    watcherTimer = setTimeout(saveWatcher, 700);
  }

  async function saveWatcher() {
    const name = $('pickupName').value.trim();
    if (!name) {
      if (state.pickup) toast(t().addName);
      return;
    }
    localStorage.setItem('mot.name', name);
    try {
      const res = await api(`/api/trips/${state.tripId}/watchers`, {
        method: 'POST',
        body: JSON.stringify({
          id: myWatcherId() || undefined,
          name,
          pickup_station: state.pickup || null,
          travel_minutes: Number($('pickupTravel').value || 0),
        }),
      });
      localStorage.setItem(watcherKey(), res.watcher_id);
      applyTripView(res);
      if (state.pickup) toast(t().savedComing(stopName(state.pickup)));
    } catch (err) {
      toast(`${t().error} (${err.message})`);
    }
  }

  function choosePickup() {
    state.pickup = $('pickupStation').value;
    state.pickupTouched = true;
    if (state.live) render();
    scheduleWatcherSave();
  }

  // ---------------------------------------------------------------- wiring
  function wire() {
    $('langBtn').addEventListener('click', () => {
      lang = lang === 'en' ? 'hi' : 'en';
      localStorage.setItem('mot.lang', lang);
      applyLanguage();
      if (state.trains.length) {
        const v = $('trainSelect').value;
        $('trainSelect').options[0].textContent = t().chooseTrain;
        $('trainSelect').value = v;
      }
    });
    $('trackForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const num = $('trainSelect').value;
      if (!num) return;
      const q = new URLSearchParams({ train: num });
      if ($('runSelect').value) q.set('date', $('runSelect').value);
      history.replaceState(null, '', `/track?${q}`);
      loadTrainStatus();
      startAutoRefresh();
    });
    $('refreshBtn').addEventListener('click', () => (state.mode === 'trip' ? loadTrip() : loadTrainStatus()));
    $('openShareBtn').addEventListener('click', openShareSheet);
    $('shareForm').addEventListener('submit', createTrip);
    document.querySelectorAll('#shareSheet [data-close]').forEach((el) => el.addEventListener('click', () => $('shareSheet').classList.add('hidden')));
    $('pickupStation').addEventListener('change', choosePickup);
    $('pickupTravel').addEventListener('input', () => {
      localStorage.setItem('mot.travelMin', $('pickupTravel').value);
      state.travelTouched = true;
      if (state.live) { renderPickup(); document.dispatchEvent(new CustomEvent('track:render')); }
      scheduleWatcherSave();
    });
    $('pickupName').addEventListener('input', scheduleWatcherSave);
    $('ownerCopyBtn').addEventListener('click', copyOwnerLink);
    $('timeline').addEventListener('click', (e) => {
      if (!e.target.closest('[data-toggle-stops]')) return;
      state.showAll = !state.showAll;
      renderTimeline();
    });
    $('gpsStartBtn').addEventListener('click', startGps);
    $('gpsStopBtn').addEventListener('click', () => stopGps());
    $('demoSendBtn').addEventListener('click', sendDemo);
    $('endTripBtn').addEventListener('click', endTrip);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.live) (state.mode === 'trip' ? loadTrip() : loadTrainStatus());
    });
  }

  async function init() {
    // Demo mode (place the train at a station) is for presentations: this computer, or a link with ?demo
    if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || new URLSearchParams(location.search).has('demo')) document.body.classList.add('show-demo');
    wire();
    const savedTravel = localStorage.getItem('mot.travelMin');
    if (savedTravel) $('pickupTravel').value = savedTravel;
    applyLanguage();

    if (state.mode === 'trip') {
      $('trackForm').classList.add('hidden');
      state.owner = localStorage.getItem(`mot.trip.${state.tripId}`) === 'owner';
      $('pickupNameWrap').classList.toggle('hidden', state.owner);
      $('pickupName').value = localStorage.getItem('mot.name') || '';
      await loadTrip();
      connectStream();
      startAutoRefresh();
      if (state.owner && new URLSearchParams(location.search).get('created')) {
        toast(t().linkReady);
        history.replaceState(null, '', `/trip/${state.tripId}`);
      }
      return;
    }

    const params = new URLSearchParams(location.search);
    try {
      await loadTrains();
    } catch (err) {
      // Offline: offer the trains saved on this phone.
      const saved = window.TrackExtras ? window.TrackExtras.savedTrains() : [];
      if (!saved.length) { toast(`${t().error} (${err.message})`); return; }
      state.trains = saved;
      $('trainSelect').innerHTML = saved.map((tr) => `<option value="${esc(tr.train_number)}">${esc(tr.train_number)} · ${esc(tr.name)}</option>`).join('');
    }
    const train = params.get('train');
    if (train && state.trains.some((x) => x.train_number === train)) {
      $('trainSelect').value = train;
      if (params.get('date')) {
        const d = params.get('date');
        if (![...$('runSelect').options].some((o) => o.value === d)) {
          $('runSelect').insertAdjacentHTML('beforeend', `<option value="${esc(d)}">${esc(t().startedOn(prettyDate(d)))}</option>`);
        }
        $('runSelect').value = d;
      }
      // Coming from the home page's "Pick someone up": station and travel time are already chosen.
      const pickup = params.get('pickup');
      if (pickup) {
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; // our jump below wins over the browser's
        state.pickup = pickup;
        state.pickupTouched = true;
        const travel = params.get('travel');
        if (travel !== null && travel !== '') { $('pickupTravel').value = travel; state.travelTouched = true; }
      }
      await loadTrainStatus();
      startAutoRefresh();
      if (pickup) {
        // jump straight to "when to leave home" as soon as the card is on the page
        let tries = 0;
        const jump = () => {
          const card = $('pickupCard');
          if (card.offsetParent === null && tries++ < 25) return setTimeout(jump, 200);
          window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - 12, behavior: 'auto' });
        };
        setTimeout(jump, 200);
      }
    } else if (train) {
      // A link with a train number that is not in the timetable.
      toast(t().trainNotFound(train));
      $('pageSub').textContent = t().trainNotFound(train);
    }
  }

  init();
})();

/* Meet on Track — Simple Mode: plain words, Hindi/English, fun result. */
(function () {
  const $ = (id) => document.getElementById(id);
  const IST_OFFSET_MS = 330 * 60000; // timetable times are IST stored as UTC labels

  // ------------------------------------------------------------------ text
  const T = {
    en: {
      langBtn: 'हिंदी',
      advanced: 'Detailed view',
      modeMeet: 'Meet a friend',
      privacyLink: 'Privacy & terms',
      modePickup: 'Pick someone up',
      heroTitlePickup: 'Picking someone up<br /><span>from the train?</span>',
      heroSubPickup: 'We tell you where the train is and when to leave home — and your phone rings when it is time.',
      whichTrain: 'Which train are they on?',
      pickupAt: 'Station where you pick them up',
      travelToStation: 'Minutes from home to station',
      pickupBtn: 'Plan my pickup',
      chooseTrain: 'Choose the train first',
      chooseStation: 'Choose the station',
      modeTrack: 'Live Train Status',
      anyTrain: 'Train number or name',
      trackNote: 'On the train? You can share your journey with whoever is picking you up.',
      trackBtn: 'Show live status',
      modeRoute: 'Station to station',
      fromStation: 'From station',
      toStation: 'To station',
      routeBtn: 'Find trains',
      routeNote: 'Timetable data comes from public railway timetables and may change. Check with Indian Railways before you travel.',
      routeTitle: (n, a, b) => (n === 1 ? `1 train from ${a} to ${b}` : `${n} trains from ${a} to ${b}`),
      routeSub: (d) => `For ${d}. Sorted by departure time.`,
      routeNone: (a, b) => `No direct train found from ${a} to ${b} in our timetable.`,
      routeNoneSub: 'Try a nearby bigger station, or change the direction.',
      sameStation: 'Choose two different stations.',
      runsOn: (r) => `Runs: ${r}`,
      notRunning: 'Does not run on this day',
      stopsBetween: (n) => (n === 0 ? 'Non-stop' : n === 1 ? '1 stop' : `${n} stops`),
      nextDay: (n) => `+${n} day`,
      liveStatus: 'Live status',
      bookIrctc: 'Book on IRCTC',
      irctcCopied: (n) => `Train ${n} copied. Paste it on IRCTC to book your ticket.`,
      pfShort: (p) => `PF ${p}`,
      badge: 'For everyday rail travellers',
      heroTitle: 'Two trains.<br /><span>One meeting.</span>',
      heroSub: "Are you and your friend on different trains? Tell us both trains — we'll tell you where you can meet on the way.",
      heroTitleTrack: 'Your train,<br /><span>right now.</span>',
      heroSubTrack: 'Choose a train to see where it is now, how late it is, and the time at every station.',
      heroTitleRoute: 'Station to station.<br /><span>Every train.</span>',
      heroSubRoute: 'Choose two stations and the date — we list every train between them with its times.',
      exampleBtn: 'Not sure? See an example →',
      yourTrain: 'Your train',
      friendTrain: "Friend's train",
      travelDate: 'Travel date',
      findBtn: 'Find where we meet',
      shareBtn: 'Send to my friend',
      remindBtn: 'Remind me',
      liveBtn: 'Track both trains live',
      detailsBtn: 'See full details',
      howTitle: 'How it works',
      step1t: 'Choose the train',
      step1: 'The train your family member or friend is on.',
      step2t: 'Choose the station',
      step2: 'Where you will pick them up, and how many minutes it takes you to get there.',
      step3t: 'Your phone rings',
      step3: 'When it is time to leave home. If the train runs late, the time moves by itself.',
      bannerTitle: 'Your next journey is a chance to meet',
      bannerSub: 'Pick two trains and see where they cross paths.',
      bannerBtn: 'Plan a meeting',
      popularTitle: 'Meeting a friend on the way?',
      popularSub: 'Two people on two different trains can meet at a station on the way. Tap a card to see where.',
      trust1: 'Free to use',
      trust2: 'Location shared only when you choose',
      trust3: 'Works offline after first use',
      madeBy: 'Designed & developed by',
      disclaimer: 'Not affiliated with Indian Railways · Chameli Devi Group of Institutions, Indore',
      shareTitle: 'Send the plan to your friend',
      copy: 'Copy',
      close: 'Close',
      localNote: 'This link uses "localhost" and opens only on this computer. Put the app online to share it with anyone.',
      you: 'You',
      friend: 'Friend',
      sameTrain: 'Please choose two different trains.',
      // results
      meetTitle: (st) => `Meet at ${st}!`,
      meetText: (time, n) => `Both trains stop there together at ${time} for ${n} min.`,
      quickTitle: (st) => `Quick meet at ${st}!`,
      shortTitle: (st, n) => `Only ${n} min together at ${st}`,
      shortText: (time, n) => `Both trains stop there at ${time}, but just for ${n} min — very hard to meet in that time.`,
      chip: {
        COMFORTABLE: 'Easy to meet',
        TIGHT: 'Possible — be quick',
        WAVE_ONLY: 'Trains pass each other',
        NOT_POSSIBLE: 'Hard to meet',
      },
      crossTitle: (st) => `Your trains pass each other near ${st}`,
      crossText: (time) => `At ${time}. You can see each other from the window, but the trains do not stop together.`,
      overtakeTitle: (st) => `One train overtakes the other near ${st}`,
      overtakeText: (time) => `At ${time} the trains run side by side for a moment.`,
      nearTitle: (km, st) => `Closest you get: ${km} km apart near ${st}`,
      nearText: (time) => `At ${time}. The trains run on different routes.`,
      waitTitle: (st) => `Meet at ${st} with a wait`,
      waitText: (n) => `One of you reaches first and waits about ${n} min.`,
      noTitle: "Your trains don't run at the same time",
      noText: 'Try another date for one of the trains.',
      startsFrom: 'starts',
      meetHere: 'meet here',
      chance: {
        COMFORTABLE: ['Easy to meet!', (n) => `You get ${n} minutes together.`],
        TIGHT: ['Possible — be quick!', (n) => `Only ${n} min. Wait at the coach door.`],
        WAVE_ONLY: ['Passing only', () => 'The trains pass each other while moving.'],
        NOT_POSSIBLE: ['Hard to meet', (n) => (n ? `Only ${n} min together.` : 'The trains never stop at the same station together.')],
      },
      samePf: (pf) => `Same platform (PF ${pf})`,
      pfUnknown: 'Platform not known yet — check the station display board.',
      runsUnknown: 'Running days: check IRCTC',
      diffPf: (a, b) => `Your train: PF ${a} · Friend's train: PF ${b} — allow time to cross the bridge.`,
      betterTip: (st, n) => `Better option: ${st} — ${n} min together.`,
      waitTip: (who, st, n) => `Tip: ${who} can get down at ${st} and wait ${n} min.`,
      cdLabel: 'Meeting in',
      cdPast: 'This time has passed. Pick today or a later date to plan a new meeting.',
      days: 'days',
      hrs: 'hours',
      mins: 'min',
      secs: 'sec',
      shareMsg: (title, time, url) => `Let's meet on the way.\n${title}\nTime: ${time}\nOpen the plan: ${url}`,
      copied: 'Link copied! Paste it in any chat.',
      remindOn: 'Done! We will remind you 30 min before (keep this page open).',
      remindLater: 'The meeting is more than a day away — set the reminder on your travel day.',
      remindBlocked: 'Please allow notifications in your browser to get reminders.',
      noResult: 'Find a meeting first.',
      error: 'Something went wrong. Please try again.',
    },
    hi: {
      langBtn: 'English',
      advanced: 'पूरी जानकारी',
      modeMeet: 'दोस्त से मिलें',
      privacyLink: 'प्राइवेसी और नियम',
      modePickup: 'किसी को लेने जाना',
      heroTitlePickup: 'किसी को स्टेशन<br /><span>लेने जा रहे हैं?</span>',
      heroSubPickup: 'ट्रेन कहाँ है और घर से कब निकलना है — हम बताएँगे, और समय होने पर फ़ोन बजेगा।',
      whichTrain: 'वे किस ट्रेन में हैं?',
      pickupAt: 'किस स्टेशन पर लेने जाएँगे',
      travelToStation: 'घर से स्टेशन तक कितने मिनट',
      pickupBtn: 'लेने का प्लान बनाओ',
      chooseTrain: 'पहले ट्रेन चुनें',
      chooseStation: 'स्टेशन चुनें',
      modeTrack: 'ट्रेन लाइव स्थिति',
      anyTrain: 'ट्रेन नंबर या नाम',
      trackNote: 'ट्रेन में हैं? जो आपको लेने आ रहा है, उसके साथ अपनी यात्रा शेयर कर सकते हैं।',
      trackBtn: 'लाइव स्थिति देखें',
      modeRoute: 'स्टेशन से स्टेशन',
      fromStation: 'कहाँ से',
      toStation: 'कहाँ तक',
      routeBtn: 'ट्रेनें खोजें',
      routeNote: 'टाइम-टेबल सार्वजनिक रेलवे टाइम-टेबल से लिया गया है और बदल सकता है। यात्रा से पहले भारतीय रेल से पुष्टि करें।',
      routeTitle: (n, a, b) => `${a} से ${b} — ${n} ट्रेनें`,
      routeSub: (d) => `${d} के लिए। चलने के समय के क्रम में।`,
      routeNone: (a, b) => `हमारे टाइम-टेबल में ${a} से ${b} की कोई सीधी ट्रेन नहीं मिली।`,
      routeNoneSub: 'पास का कोई बड़ा स्टेशन चुनें, या दिशा बदलकर देखें।',
      sameStation: 'दो अलग-अलग स्टेशन चुनें।',
      runsOn: (r) => `चलती है: ${r}`,
      notRunning: 'इस दिन नहीं चलती',
      stopsBetween: (n) => (n === 0 ? 'बिना रुके' : `${n} स्टॉप`),
      nextDay: (n) => `+${n} दिन`,
      liveStatus: 'लाइव स्थिति',
      bookIrctc: 'IRCTC पर बुक करें',
      irctcCopied: (n) => `ट्रेन ${n} कॉपी हो गई। IRCTC पर पेस्ट करके टिकट बुक करें।`,
      pfShort: (p) => `PF ${p}`,
      badge: 'रोज़ के रेल यात्रियों के लिए',
      heroTitle: 'दो ट्रेनें।<br /><span>एक मुलाक़ात।</span>',
      heroSub: 'आप और आपका दोस्त अलग-अलग ट्रेनों में हैं? दोनों ट्रेनें बताइए — हम बताएँगे कि रास्ते में कहाँ मिल सकते हैं।',
      heroTitleTrack: 'आपकी ट्रेन,<br /><span>अभी कहाँ है।</span>',
      heroSubTrack: 'ट्रेन चुनिए — वह अभी कहाँ है, कितनी लेट है और हर स्टेशन पर कब पहुँचेगी, सब देखिए।',
      heroTitleRoute: 'स्टेशन से स्टेशन।<br /><span>सारी ट्रेनें।</span>',
      heroSubRoute: 'दो स्टेशन और तारीख़ चुनिए — हम उनके बीच की सारी ट्रेनें समय के साथ दिखाएँगे।',
      exampleBtn: 'समझ नहीं आया? एक उदाहरण देखें →',
      yourTrain: 'आपकी ट्रेन',
      friendTrain: 'दोस्त की ट्रेन',
      travelDate: 'यात्रा की तारीख़',
      findBtn: 'मिलने की जगह ढूँढो',
      shareBtn: 'दोस्त को भेजो',
      remindBtn: 'याद दिलाना',
      liveBtn: 'दोनों ट्रेनें लाइव देखें',
      detailsBtn: 'पूरी जानकारी',
      howTitle: 'यह कैसे काम करता है',
      step1t: 'ट्रेन चुनें',
      step1: 'जिस ट्रेन में आपके घरवाले या दोस्त हैं।',
      step2t: 'स्टेशन चुनें',
      step2: 'जहाँ आप लेने जाएँगे, और वहाँ पहुँचने में कितने मिनट लगते हैं।',
      step3t: 'फ़ोन बजेगा',
      step3: 'जब घर से निकलने का समय होगा। ट्रेन लेट हुई तो समय अपने आप आगे खिसक जाएगा।',
      bannerTitle: 'अगला सफ़र, किसी अपने से मिलने का मौका',
      bannerSub: 'दो ट्रेनें चुनिए और देखिए वे कहाँ मिलती हैं।',
      bannerBtn: 'मुलाक़ात प्लान करें',
      popularTitle: 'रास्ते में दोस्त से मिलना है?',
      popularSub: 'अलग-अलग ट्रेनों में बैठे दो लोग रास्ते के किसी स्टेशन पर मिल सकते हैं। कार्ड दबाइए और देखिए कहाँ।',
      trust1: 'बिल्कुल मुफ़्त',
      trust2: 'लोकेशन तभी शेयर होगी जब आप चाहें',
      trust3: 'एक बार खोलने के बाद बिना इंटरनेट भी चलता है',
      madeBy: 'डिज़ाइन और डेवलपमेंट:',
      disclaimer: 'भारतीय रेलवे से संबद्ध नहीं · चमेली देवी ग्रुप ऑफ़ इंस्टिट्यूशंस, इंदौर',
      shareTitle: 'दोस्त को प्लान भेजें',
      copy: 'कॉपी',
      close: 'बंद करें',
      localNote: 'यह लिंक "localhost" वाला है, यह सिर्फ़ इसी कंप्यूटर पर खुलेगा। सबको भेजने के लिए ऐप को ऑनलाइन डालना होगा।',
      you: 'आप',
      friend: 'दोस्त',
      sameTrain: 'कृपया दो अलग-अलग ट्रेनें चुनें।',
      meetTitle: (st) => `${st} पर मिलो!`,
      meetText: (time, n) => `दोनों ट्रेनें ${time} पर ${n} मिनट के लिए वहाँ साथ रुकेंगी।`,
      quickTitle: (st) => `${st} पर झटपट मुलाक़ात!`,
      shortTitle: (st, n) => `${st} पर सिर्फ़ ${n} मिनट का साथ`,
      shortText: (time, n) => `दोनों ट्रेनें ${time} पर वहाँ रुकेंगी, पर सिर्फ़ ${n} मिनट — इतने में मिलना बहुत मुश्किल है।`,
      chip: {
        COMFORTABLE: 'आसानी से मिलेंगे',
        TIGHT: 'हो सकता है — जल्दी करना',
        WAVE_ONLY: 'ट्रेनें एक-दूसरे को पार करेंगी',
        NOT_POSSIBLE: 'मिलना मुश्किल',
      },
      crossTitle: (st) => `${st} के पास आपकी ट्रेनें एक-दूसरे को पार करेंगी`,
      crossText: (time) => `${time} पर। खिड़की से एक-दूसरे को देख सकते हैं, पर ट्रेनें साथ नहीं रुकेंगी।`,
      overtakeTitle: (st) => `${st} के पास एक ट्रेन दूसरी से आगे निकलेगी`,
      overtakeText: (time) => `${time} पर दोनों ट्रेनें थोड़ी देर साथ-साथ चलेंगी।`,
      nearTitle: (km, st) => `सबसे पास: ${st} के पास ${km} किमी दूरी`,
      nearText: (time) => `${time} पर। दोनों ट्रेनों का रास्ता अलग है।`,
      waitTitle: (st) => `${st} पर थोड़ा इंतज़ार करके मिलो`,
      waitText: (n) => `एक पहले पहुँचेगा और लगभग ${n} मिनट इंतज़ार करेगा।`,
      noTitle: 'आपकी ट्रेनें एक ही समय पर नहीं चलतीं',
      noText: 'किसी एक ट्रेन की तारीख़ बदलकर देखें।',
      startsFrom: 'शुरू',
      meetHere: 'यहाँ मिलो',
      chance: {
        COMFORTABLE: ['आसानी से मिलेंगे!', (n) => `आपको साथ में ${n} मिनट मिलेंगे।`],
        TIGHT: ['हो सकता है — जल्दी करना!', (n) => `सिर्फ़ ${n} मिनट। कोच के दरवाज़े पर तैयार रहना।`],
        WAVE_ONLY: ['सिर्फ़ पार करेंगी', () => 'ट्रेनें चलते-चलते एक-दूसरे को पार करती हैं।'],
        NOT_POSSIBLE: ['मिलना मुश्किल है', (n) => (n ? `सिर्फ़ ${n} मिनट का साथ।` : 'दोनों ट्रेनें एक साथ किसी स्टेशन पर नहीं रुकतीं।')],
      },
      samePf: (pf) => `एक ही प्लेटफ़ॉर्म (PF ${pf})`,
      pfUnknown: 'प्लेटफ़ॉर्म अभी पता नहीं — स्टेशन के डिस्प्ले बोर्ड पर देखें।',
      runsUnknown: 'चलने के दिन: IRCTC पर देखें',
      diffPf: (a, b) => `आपकी ट्रेन: PF ${a} · दोस्त की ट्रेन: PF ${b} — पुल पार करने का समय रखें।`,
      betterTip: (st, n) => `बेहतर विकल्प: ${st} — ${n} मिनट साथ।`,
      waitTip: (who, st, n) => `सुझाव: ${who} ${st} पर उतरकर ${n} मिनट इंतज़ार कर सकते हैं।`,
      cdLabel: 'मुलाक़ात में बाकी',
      cdPast: 'यह समय निकल चुका है। नई मुलाक़ात के लिए आज या आगे की तारीख़ चुनें।',
      days: 'दिन',
      hrs: 'घंटे',
      mins: 'मिनट',
      secs: 'सेकंड',
      shareMsg: (title, time, url) => `चलो रास्ते में मिलते हैं।\n${title}\nसमय: ${time}\nप्लान देखें: ${url}`,
      copied: 'लिंक कॉपी हो गया! किसी भी चैट में पेस्ट करें।',
      remindOn: 'हो गया! मिलने से 30 मिनट पहले याद दिलाएँगे (यह पेज खुला रखें)।',
      remindLater: 'मुलाक़ात एक दिन से ज़्यादा दूर है — यात्रा वाले दिन रिमाइंडर लगाएँ।',
      remindBlocked: 'रिमाइंडर के लिए ब्राउज़र में नोटिफ़िकेशन की अनुमति दें।',
      noResult: 'पहले मिलने की जगह ढूँढें।',
      error: 'कुछ गड़बड़ हुई। फिर से कोशिश करें।',
    },
  };

  let lang = localStorage.getItem('mot.lang') || 'en';
  const t = () => T[lang];

  function applyLanguage() {
    document.documentElement.lang = lang;
    document.body.classList.toggle('hi', lang === 'hi');
    $('langBtn').textContent = t().langBtn;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const v = t()[el.dataset.i18n];
      if (typeof v === 'string') el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      el.innerHTML = t()[el.dataset.i18nHtml];
    });
    if (state.calc) renderResult(state.calc, false);
  }

  // ------------------------------------------------------------------ helpers
  const state = { calc: null, meetupId: null, timer: null, trains: [] };

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 3500);
  }

  async function api(url, options = {}) {
    const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  function niceTime(label) {
    // "29 Nov 2026, 00:27" → "29 Nov, 12:27 AM"
    const m = /^(\d{2}) (\w{3}) \d{4}, (\d{2}):(\d{2})$/.exec(label);
    if (!m) return label;
    let h = Number(m[3]);
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${Number(m[1])} ${m[2]}, ${h}:${m[4]} ${ap}`;
  }

  function cleanStation(name) {
    return name.replace(/ Jn$/, ' Junction');
  }

  function today() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  // ------------------------------------------------------------------ data
  async function loadTrains() {
    const { trains } = await api('/api/trains');
    state.trains = trains;
    const opts = trains
      .map((tr) => `<option value="${tr.train_number}">${tr.train_number} · ${tr.name}</option>`)
      .join('');
    $('trainA').innerHTML = opts;
    $('trainB').innerHTML = opts;
    $('trackTrain').innerHTML = trains.map((tr) => `<option value="${tr.train_number}">${tr.train_number} · ${tr.name}</option>`).join('');
    $('pickupTrainHome').innerHTML = '<option value=""></option>' + opts;
    $('pickupTrainHome').value = '';
    fillPickupStations();
    $('trainA').value = '12951';
    $('trainB').value = '12952';
    $('travelDate').value = today();
  }

  async function findMeeting() {
    const a = $('trainA').value;
    const b = $('trainB').value;
    if (a === b) {
      toast(t().sameTrain);
      return;
    }
    const btn = document.querySelector('.find-btn');
    btn.classList.add('loading');
    try {
      const calc = await api('/api/meet-point/calculate', {
        method: 'POST',
        body: JSON.stringify({
          train_a: a,
          train_b: b,
          date_a: $('travelDate').value,
          date_b: $('travelDate').value,
          person_a: 'You',
          person_b: 'Friend',
        }),
      });
      state.calc = calc;
      state.meetupId = null;
      renderResult(calc, true);
    } catch (err) {
      toast(`${t().error} (${err.message})`);
    } finally {
      btn.classList.remove('loading');
    }
  }

  // ------------------------------------------------------------------ result
  function meetStation(calc) {
    const pm = calc.verdict.primaryMeet;
    if (!pm || !pm.nearestStation) return null;
    return calc.commonStations.find((c) => c.station_code === pm.nearestStation.code) || null;
  }

  function renderResult(calc, celebrate) {
    const tx = t();
    const v = calc.verdict;
    const pm = v.primaryMeet;
    const st = pm && pm.nearestStation ? cleanStation(pm.nearestStation.name) : '';
    const time = pm ? niceTime(pm.meetFormatted.display) : '';
    const station = meetStation(calc);
    const overlap = station && station.hasPlatformOverlap ? station.overlapMinutes : 0;

    const level = calc.feasibility ? calc.feasibility.level : 'NOT_POSSIBLE';
    let emoji = 'i-meet';
    let title;
    let text;
    switch (v.type) {
      case 'STATION_MEETUP':
        // The headline must agree with the traffic light below it.
        if (level === 'COMFORTABLE') {
          emoji = 'i-meet';
          title = tx.meetTitle(st);
          text = tx.meetText(time, overlap);
        } else if (level === 'TIGHT') {
          emoji = 'i-clock';
          title = tx.quickTitle(st);
          text = tx.meetText(time, overlap);
        } else {
          emoji = 'i-clock';
          title = tx.shortTitle(st, overlap);
          text = tx.shortText(time, overlap);
        }
        break;
      case 'ON_TRACK_CROSSING':
        emoji = 'i-swap';
        title = tx.crossTitle(st);
        text = tx.crossText(time);
        break;
      case 'ON_TRACK_OVERTAKE':
        emoji = 'i-swap';
        title = tx.overtakeTitle(st);
        text = tx.overtakeText(time);
        break;
      case 'NEAR_PASS':
      case 'CLOSEST_APPROACH':
        emoji = 'i-pin';
        title = tx.nearTitle(pm.distanceApartKm, st);
        text = tx.nearText(time);
        break;
      case 'STATION_WAIT_MEETUP': {
        emoji = 'i-clock';
        const w = calc.bestStationWaitOption;
        title = tx.waitTitle(cleanStation(w.station_name));
        text = tx.waitText(w.waitGapMinutes);
        break;
      }
      default:
        emoji = 'i-calendar';
        title = tx.noTitle;
        text = tx.noText;
    }
    $('resEmoji').innerHTML = `<svg class="ico"><use href="#${emoji}" /></svg>`;
    $('resTitle').textContent = title;
    $('resText').textContent = text;
    const chipCls = { COMFORTABLE: 'easy', TIGHT: 'quick', WAVE_ONLY: 'wave', NOT_POSSIBLE: 'hard' }[level];
    $('resChip').className = `status-chip ${chipCls}`;
    $('resChip').textContent = tx.chip[level];
    const photo =
      v.type === 'STATION_MEETUP' || v.type === 'STATION_WAIT_MEETUP'
        ? 'busy-platform.jpg'
        : v.type === 'ON_TRACK_CROSSING' || v.type === 'ON_TRACK_OVERTAKE'
          ? 'vande-bharat.jpg'
          : 'night-station.jpg';
    $('resPhoto').style.backgroundImage = `url('/photos/${photo}')`;

    renderJourney(calc, st, time);
    renderChance(calc, station, overlap);
    startCountdown(pm ? pm.meetMs : null);

    const box = $('result');
    box.classList.remove('hidden');
    if (celebrate) {
      // restart the animations
      box.querySelector('.result-card').style.animation = 'none';
      void box.offsetWidth;
      box.querySelector('.result-card').style.animation = '';
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function sideTrain(color) {
    return `<svg viewBox="0 0 120 40" class="side-train" aria-hidden="true">
      <rect x="2" y="6" width="82" height="24" rx="5" fill="${color}" />
      <path d="M82 6 H100 Q116 10 118 26 V30 H82 Z" fill="${color}" />
      <g fill="#fff" opacity="0.92"><rect x="10" y="11" width="10" height="8" rx="2" /><rect x="26" y="11" width="10" height="8" rx="2" />
        <rect x="42" y="11" width="10" height="8" rx="2" /><rect x="58" y="11" width="10" height="8" rx="2" /><path d="M90 11 H101 Q110 14 112 21 H90 Z" /></g>
      <rect x="2" y="23" width="116" height="3" fill="#fff" opacity="0.45" />
      <g fill="#1d1433"><circle cx="16" cy="33" r="4" /><circle cx="36" cy="33" r="4" /><circle cx="74" cy="33" r="4" /><circle cx="102" cy="33" r="4" /></g>
    </svg>`;
  }

  function renderJourney(calc, st, time) {
    const a0 = calc.timelineA.stops[0];
    const b0 = calc.timelineB.stops[0];
    const pm = calc.verdict.primaryMeet;
    $('journey').innerHTML = `
      <div class="jline">
        <div class="jtrack"></div>
        <div class="jtrain a" title="${calc.timelineA.train_number}">${sideTrain('#e11d48')}</div>
        <div class="jtrain b" title="${calc.timelineB.train_number}">${sideTrain('#2563eb')}</div>
        ${pm ? `<div class="jpin"><span class="jpin-label">${st} · ${time.split(', ')[1] || time}</span><div class="jpin-dot"></div></div>` : ''}
      </div>
      <div class="jlabels">
        <div class="ja"><strong>${t().you} · ${calc.timelineA.train_number}</strong>${cleanStation(a0.station_name)}<br /><span class="muted">${t().startsFrom} ${niceTime(a0.depFormatted.display)}</span></div>
        <div class="jb"><strong>${t().friend} · ${calc.timelineB.train_number}</strong>${cleanStation(b0.station_name)}<br /><span class="muted">${t().startsFrom} ${niceTime(b0.depFormatted.display)}</span></div>
      </div>`;
  }

  function renderChance(calc, station, overlap) {
    const tx = t();
    const f = calc.feasibility;
    const cls = { COMFORTABLE: 'easy', TIGHT: 'quick', WAVE_ONLY: 'wave', NOT_POSSIBLE: 'hard' }[f.level] || 'hard';
    const [head, body] = tx.chance[f.level] || tx.chance.NOT_POSSIBLE;
    const lines = [body(overlap)];
    if (station && station.hasPlatformOverlap) {
      lines.push(
        !station.trainA.platform || !station.trainB.platform
          ? tx.pfUnknown
          : String(station.trainA.platform) === String(station.trainB.platform)
            ? tx.samePf(station.trainA.platform)
            : tx.diffPf(station.trainA.platform, station.trainB.platform)
      );
    }
    let tip = '';
    if (f.fallback && f.fallback.kind === 'BETTER_STATION') {
      tip = tx.betterTip(cleanStation(f.fallback.station.station_name), f.fallback.station.overlapMinutes);
    } else if (f.fallback && f.fallback.kind === 'BREAK_JOURNEY') {
      const c = calc.commonStations.find((x) => x.station_code === f.fallback.station.station_code);
      const who = c && c.firstArrivingTrain === 'B' ? tx.friend : tx.you;
      tip = tx.waitTip(who, cleanStation(f.fallback.station.station_name), f.fallback.station.waitGapMinutes);
    }
    $('chanceBox').className = `chance ${cls}`;
    $('chanceBox').innerHTML = `
      <div class="chance-light"><i class="l-r"></i><i class="l-y"></i><i class="l-g"></i></div>
      <div>
        <h3>${head}</h3>
        ${lines.map((l) => `<p>${l}</p>`).join('')}
        ${tip ? `<div class="tip">${tip}</div>` : ''}
      </div>`;
  }

  function startCountdown(meetLabelMs) {
    clearInterval(state.timer);
    const box = $('countdownBox');
    if (!meetLabelMs) {
      box.innerHTML = `<small>${t().cdLabel}</small><p>—</p>`;
      return;
    }
    const target = meetLabelMs - IST_OFFSET_MS;
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        box.innerHTML = `<small>${t().cdLabel}</small><p>${t().cdPast}</p>`;
        clearInterval(state.timer);
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const cell = (n, l) => `<div><b>${String(n).padStart(2, '0')}</b><span>${l}</span></div>`;
      box.innerHTML = `<small>${t().cdLabel}</small><div class="cd-digits">${d ? cell(d, t().days) : ''}${cell(h, t().hrs)}${cell(m, t().mins)}${cell(s, t().secs)}</div>`;
    };
    tick();
    state.timer = setInterval(tick, 1000);
  }

  // ------------------------------------------------------------------ actions
  async function ensureMeetup() {
    if (state.meetupId) return state.meetupId;
    const tr = state.calc;
    const { meetup } = await api('/api/meetups', {
      method: 'POST',
      body: JSON.stringify({
        person_a_name: 'Traveller A',
        person_a_train: tr.timelineA.train_number,
        person_a_date: tr.timelineA.startDate,
        person_b_name: 'Traveller B',
        person_b_train: tr.timelineB.train_number,
        person_b_date: tr.timelineB.startDate,
      }),
    });
    state.meetupId = meetup.id;
    return meetup.id;
  }

  async function share() {
    if (!state.calc) return toast(t().noResult);
    try {
      const id = await ensureMeetup();
      const url = `${location.origin}/meetup/${id}`;
      const pm = state.calc.verdict.primaryMeet;
      const msg = t().shareMsg($('resTitle').textContent, pm ? niceTime(pm.meetFormatted.display) : '', url);
      $('shareLink').value = url;
      $('waLink').href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
      $('localNote').classList.toggle('hidden', !['localhost', '127.0.0.1'].includes(location.hostname));
      $('shareSheet').classList.remove('hidden');
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        navigator.share({ title: 'Meet on Track', text: msg, url }).catch(() => {});
      }
    } catch (err) {
      toast(`${t().error} (${err.message})`);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText($('shareLink').value);
    } catch {
      $('shareLink').select();
      document.execCommand && document.execCommand('copy');
    }
    toast(t().copied);
  }

  async function remind() {
    const pm = state.calc && state.calc.verdict.primaryMeet;
    if (!pm) return toast(t().noResult);
    if (!('Notification' in window) || (await Notification.requestPermission()) !== 'granted') {
      toast(t().remindBlocked);
      return;
    }
    const wait = pm.meetMs - IST_OFFSET_MS - 30 * 60000 - Date.now();
    if (wait > 24 * 3600 * 1000) {
      toast(t().remindLater);
      return;
    }
    setTimeout(() => new Notification('Meet on Track', { body: $('resTitle').textContent, icon: '/icons/icon-192.png' }), Math.max(0, wait));
    toast(t().remindOn);
  }

  async function goLive() {
    if (!state.calc) return toast(t().noResult);
    const id = await ensureMeetup();
    location.href = `/meetup/${id}`;
  }

  function fullDetails() {
    if (!state.calc) return (location.href = '/details');
    const c = state.calc;
    const qs = new URLSearchParams({ a: c.timelineA.train_number, b: c.timelineB.train_number, da: c.timelineA.startDate, db: c.timelineB.startDate });
    location.href = `/details?${qs}`;
  }

  // ------------------------------------------------------------------ wiring
  $('findForm').addEventListener('submit', (e) => {
    e.preventDefault();
    findMeeting();
  });
  $('langBtn').addEventListener('click', () => {
    lang = lang === 'en' ? 'hi' : 'en';
    localStorage.setItem('mot.lang', lang);
    applyLanguage();
  });
  $('shareBtn').addEventListener('click', share);
  $('remindBtn').addEventListener('click', remind);
  $('liveBtn').addEventListener('click', goLive);
  $('detailsBtn').addEventListener('click', fullDetails);
  $('copyBtn').addEventListener('click', copyLink);
  document.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => $('shareSheet').classList.add('hidden')));
  document.querySelectorAll('.photo-card').forEach((card) =>
    card.addEventListener('click', () => {
      setMode('meet');
      $('trainA').value = card.dataset.a;
      $('trainB').value = card.dataset.b;
      findMeeting();
    })
  );
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

  applyLanguage();
  // Meet a friend / Live Train Status switch.
  function setMode(mode) {
    document.querySelectorAll('.mode-btn').forEach((b) => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('pickupHomeForm').classList.toggle('hidden', mode !== 'pickup');
    $('findForm').classList.toggle('hidden', mode !== 'meet');
    $('trackHomeForm').classList.toggle('hidden', mode !== 'track');
    $('routeForm').classList.toggle('hidden', mode !== 'route');
    $('exampleBtn').classList.toggle('hidden', mode !== 'meet');
    if (mode !== 'route') $('routeResult').classList.add('hidden');
    // the heading and the line under it explain the chosen option in plain words
    const suffix = mode === 'track' ? 'Track' : mode === 'route' ? 'Route' : mode === 'pickup' ? 'Pickup' : '';
    $('heroTitle').dataset.i18nHtml = `heroTitle${suffix}`;
    $('heroSub').dataset.i18n = `heroSub${suffix}`;
    $('heroTitle').innerHTML = t()[`heroTitle${suffix}`];
    $('heroSub').textContent = t()[`heroSub${suffix}`];
  }
  // "See an example": fills two trains that do meet and shows the answer
  $('exampleBtn').addEventListener('click', () => {
    $('trainA').value = '12951';
    $('trainB').value = '12952';
    findMeeting();
  });
  document.querySelectorAll('.mode-btn').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $('trackHomeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = $('trackTrain').value;
    if (n) location.href = `/track?train=${encodeURIComponent(n)}`;
  });
  const startMode = new URLSearchParams(location.search).get('mode');
  setMode(['meet', 'track', 'route'].includes(startMode) ? startMode : 'pickup');

  // ---------------------------------------------------------------- pick someone up
  // Train -> its stations -> minutes from home; the Live Train Status page then shows
  // when to leave and rings at that time.
  async function fillPickupStations() {
    const sel = $('pickupStationHome');
    const n = $('pickupTrainHome').value;
    if (!n) { sel.innerHTML = `<option value="">${t().chooseTrain}</option>`; sel.disabled = true; return; }
    try {
      const { train } = await api(`/api/trains/${encodeURIComponent(n)}`);
      const stops = train.stops.slice(1); // nobody is picked up at the first station
      sel.innerHTML = `<option value="">${t().chooseStation}</option>` + stops.map((s) => `<option value="${s.station_code}">${s.station_name} (${s.station_code}) · ${s.arrival_time}</option>`).join('');
      sel.disabled = false;
      if (stops.length) sel.value = stops[stops.length - 1].station_code; // most people get down at the end
    } catch (err) {
      toast(err.message);
    }
  }
  $('pickupTrainHome').addEventListener('change', fillPickupStations);
  // "Plan a meeting" in the banner goes back up with "Meet a friend" chosen
  $('bannerBtn').addEventListener('click', () => setMode('meet'));
  const savedTravel = localStorage.getItem('mot.travelMin');
  if (savedTravel) $('pickupTravelHome').value = savedTravel;
  $('pickupHomeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const train = $('pickupTrainHome').value;
    const station = $('pickupStationHome').value;
    if (!train || !station) return toast(train ? t().chooseStation : t().chooseTrain);
    const travel = Math.max(0, Number($('pickupTravelHome').value || 0));
    localStorage.setItem('mot.travelMin', String(travel));
    location.href = `/track?${new URLSearchParams({ train, pickup: station, travel: String(travel) })}`;
  });

  // ---------------------------------------------------------------- station to station
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function runsOnDay(runsOn, dateStr) {
    const r = String(runsOn || 'Daily').trim();
    if (!r || /daily/i.test(r)) return true;
    const d = DAYS.indexOf(DAYS[new Date(`${dateStr}T12:00:00Z`).getUTCDay()]);
    const range = /^(\w{3})\s*-\s*(\w{3})$/.exec(r);
    if (range) {
      const a = DAYS.indexOf(range[1]);
      const b = DAYS.indexOf(range[2]);
      if (a < 0 || b < 0) return true;
      return a <= b ? d >= a && d <= b : d >= a || d <= b;
    }
    const list = r.split(/[ ,]+/).filter((x) => DAYS.includes(x));
    return list.length ? list.includes(DAYS[d]) : true;
  }

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  async function loadStations() {
    const { stations } = await api('/api/stations');
    stations.sort((a, b) => a.name.localeCompare(b.name));
    const opts = stations
      .map((s) => `<option value="${escHtml(s.code)}">${escHtml(s.name)} (${escHtml(s.code)})</option>`)
      .join('');
    $('fromStation').innerHTML = opts;
    $('toStation').innerHTML = opts;
    const has = (c) => stations.some((s) => s.code === c);
    $('fromStation').value = has('INDB') ? 'INDB' : stations[0].code;
    $('toStation').value = has('BPL') ? 'BPL' : stations[1].code;
    $('routeDate').value = today();
  }

  async function findRoute() {
    const from = $('fromStation').value;
    const to = $('toStation').value;
    if (from === to) return toast(t().sameStation);
    const date = $('routeDate').value || today();
    const tx = t();
    const fromName = $('fromStation').selectedOptions[0].textContent.replace(/ \(.*$/, '');
    const toName = $('toStation').selectedOptions[0].textContent.replace(/ \(.*$/, '');
    try {
      const data = await api(`/api/routes/check?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      const trains = data.trains.slice().sort((a, b) => a.from_departure.localeCompare(b.from_departure));
      $('routeResult').classList.remove('hidden');
      const nice = new Date(`${date}T12:00:00Z`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
      if (!trains.length) {
        $('routeTitle').textContent = tx.routeNone(fromName, toName);
        $('routeSub').textContent = '';
        $('routeList').innerHTML = `<div class="route-empty muted">${escHtml(tx.routeNoneSub)}</div>`;
      } else {
        $('routeTitle').textContent = tx.routeTitle(trains.length, fromName, toName);
        $('routeSub').textContent = tx.routeSub(nice);
        $('routeList').innerHTML = trains.map((r) => {
          const runs = runsOnDay(r.runs_on, date);
          const dayDiff = r.to_day - r.from_day;
          return `
          <article class="route-row${runs ? '' : ' off'}">
            <div class="rt-train">
              <span class="rt-num">${escHtml(r.train_number)}</span>
              <strong>${escHtml(r.name)}</strong>
              <div class="rt-tags">
                <span class="rt-tag">${escHtml(r.type)}</span>
                <span class="rt-tag">${escHtml(r.runs_on === 'Unknown' ? tx.runsUnknown : tx.runsOn(r.runs_on))}</span>
                ${runs ? '' : `<span class="rt-tag warn">${escHtml(tx.notRunning)}</span>`}
              </div>
            </div>
            <div class="rt-times">
              <div class="rt-end"><b>${escHtml(r.from_departure)}</b><span>${escHtml(r.from_code)}${r.from_platform ? ` · ${escHtml(tx.pfShort(r.from_platform))}` : ''}</span></div>
              <div class="rt-mid">${escHtml(r.duration_display)}<div class="rt-line"></div>${escHtml(tx.stopsBetween(r.halts_between ?? r.intermediate_stops))} · ${Math.round(r.segment_distance_km)} km</div>
              <div class="rt-end right"><b>${escHtml(r.to_arrival)}</b><span>${dayDiff > 0 ? `${escHtml(tx.nextDay(dayDiff))} · ` : ''}${escHtml(r.to_code)}${r.to_platform ? ` · ${escHtml(tx.pfShort(r.to_platform))}` : ''}</span></div>
            </div>
            <div class="rt-actions">
              <a class="act" href="/track?train=${encodeURIComponent(r.train_number)}"><svg class="ico"><use href="#i-pin" /></svg> ${escHtml(tx.liveStatus)}</a>
              <a class="act act-irctc" data-train="${escHtml(r.train_number)}" href="https://www.irctc.co.in/nget/train-search" target="_blank" rel="noopener noreferrer"><svg class="ico"><use href="#i-ticket" /></svg> ${escHtml(tx.bookIrctc)}</a>
            </div>
          </article>`;
        }).join('');
      }
      $('routeResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      toast(`${tx.error} (${err.message})`);
    }
  }

  // Booking happens on IRCTC (the official site); copy the train number to paste there.
  $('routeList').addEventListener('click', (e) => {
    const a = e.target.closest('.act-irctc');
    if (!a) return;
    if (navigator.clipboard) navigator.clipboard.writeText(a.dataset.train).catch(() => {});
    toast(t().irctcCopied(a.dataset.train));
  });

  $('routeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    findRoute();
  });
  $('swapStations').addEventListener('click', () => {
    const a = $('fromStation').value;
    $('fromStation').value = $('toStation').value;
    $('toStation').value = a;
  });
  loadStations().catch(() => toast(t().error));


  loadTrains().catch(() => toast(t().error));
})();

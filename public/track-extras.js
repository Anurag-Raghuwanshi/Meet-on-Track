/*
 * Meet on Track — extras for the Live Train Status page:
 *   - Book on IRCTC (opens the official site; the app never sells tickets)
 *   - Station alarm: rings before your station and follows the train's delay
 *   - Reminders for the person picking someone up (leave home, delay, arriving)
 *   - Offline: works out the train's position from the saved timetable
 *   - Station details: platform, times, directions, food, helpline
 *   - Who is coming to which station (family sharing)
 */
(function () {
  const App = window.TrackApp;
  if (!App) return;
  const $ = (id) => document.getElementById(id);
  const S = App.state;
  const IST_MS = 330 * 60000;
  const esc = App.esc;

  App.addStrings({
    en: {
      bookIrctc: 'Book on IRCTC',
      privacyLink: 'Privacy & terms',
      irctcCopied: (n) => `Train ${n} copied. Paste it on IRCTC to book your ticket.`,
      alarmTitle: 'Station alarm',
      alarmHelp: 'Sleep without worry. Your phone rings before your station, and the alarm moves when the train runs late.',
      alarmStation: 'My station',
      alarmBefore: 'Ring before arrival',
      alarmSet: 'Set alarm',
      alarmRingsAt: 'Alarm rings at',
      alarmTest: 'Test sound',
      alarmCancel: 'Cancel alarm',
      alarmNote: 'Keep this page open on your phone. While the alarm is set the screen stays awake — keep the charger handy on long journeys.',
      alarmFor: (name, before) => `${name} · ${before} min before arrival`,
      alarmSetMsg: (name, time) => `Alarm set. It rings at ${time}, before ${name}.`,
      alarmPast: 'The train is already at or past this station. Choose a later one.',
      alarmCancelled: 'Alarm cancelled.',
      alarmChange: 'Change',
      alarmAuto: 'set automatically',
      alarmAutoMsg: (name, time) => `Alarm is on by itself: it rings at ${time}, before ${name}. You can change it or turn it off.`,
      ringTitle: (name) => `${name} is coming`,
      ringSub: (min, time, pf) => `About ${min} min to go · arrives ${time}${pf ? ` · Platform ${pf}` : ''}. Get your luggage ready.`,
      ringStop: "I'm awake",
      ringSnooze: 'Remind me in 5 min',
      watchersTitle: 'Who is coming to the station',
      watcherNone: 'Nobody has chosen a station yet. When someone opens your link and picks a station, they show up here.',
      watcherLeave: (time) => `leaves home at ${time}`,
      watcherOnWay: 'should be on the way',
      watcherWatching: 'following the train',
      watcherYou: 'you',
      notifyOn: 'Turn on leave-home alarm',
      notifyOff: 'Leave-home alarm is on — tap to turn off',
      leaveAlarmAt: (time) => `Your phone will ring at ${time} to tell you to leave. It moves by itself if the train runs late. Keep this page open.`,
      leaveAlarmOff: 'Leave-home alarm is off.',
      leaveRingTitle: (st) => `Time to leave for ${st}`,
      leaveRingSub: (time, pf, travel) => `The train reaches at ${time}${pf ? ` · Platform ${pf}` : ''}. You need about ${travel} min to get there.`,
      leaveRingStop: "OK, I'm leaving",
      notifyNeedStation: 'Choose a station first.',
      notifyBlocked: 'Notifications are blocked for this site, so reminders will show on this page with a sound.',
      notifyInsecure: 'Pop-up notifications need an https link, so reminders will show on this page with a sound.',
      notifyOnMsg: 'Reminders are on: when to leave, delays, and when the train is close. Keep this page open.',
      nDelay: (d, time) => `Train is now ${d}. New arrival ${time}.`,
      nLeaveSoon: (st, m) => `Leave for ${st} in ${m} min`,
      nLeaveNow: (st) => `Time to leave for ${st}`,
      nArriving: (st, m, pf) => `Train reaches ${st} in ${m} min${pf ? ` · Platform ${pf}` : ''}`,
      nHere: (st) => `The train is at ${st} now`,
      stPlatform: 'Platform',
      stArrives: 'Arrives',
      stDeparts: 'Departs',
      stHalt: 'Stops for',
      stDistance: 'From start',
      stDay: 'Day',
      stUnknown: 'not known',
      stScheduled: (t) => `timetable ${t}`,
      stSubUpcoming: (eta) => `The train reaches here in ${eta}.`,
      stSubHere: 'The train is at this station now.',
      stSubLeft: 'The train has left this station.',
      stAlarm: 'Wake me before this station',
      stPickup: "I'll pick up here",
      stMap: 'Directions to station',
      stFood: 'Order food on train (IRCTC)',
      stHelp: 'Railway helpline 139',
      close: 'Close',
      minShort: 'min',
    },
    hi: {
      bookIrctc: 'IRCTC पर टिकट बुक करें',
      privacyLink: 'प्राइवेसी और नियम',
      irctcCopied: (n) => `ट्रेन ${n} कॉपी हो गई। IRCTC पर पेस्ट करके टिकट बुक करें।`,
      alarmTitle: 'स्टेशन अलार्म',
      alarmHelp: 'बेफ़िक्र सोइए। आपका स्टेशन आने से पहले फ़ोन बजेगा, और ट्रेन लेट हो तो अलार्म भी आगे खिसक जाएगा।',
      alarmStation: 'मेरा स्टेशन',
      alarmBefore: 'पहुँचने से कितने पहले बजे',
      alarmSet: 'अलार्म लगाएँ',
      alarmRingsAt: 'अलार्म बजेगा',
      alarmTest: 'आवाज़ जाँचें',
      alarmCancel: 'अलार्म हटाएँ',
      alarmNote: 'यह पेज फ़ोन पर खुला रखें। अलार्म लगा रहने तक स्क्रीन जागी रहेगी — लंबे सफ़र में चार्जर पास रखें।',
      alarmFor: (name, before) => `${name} · पहुँचने से ${before} मिनट पहले`,
      alarmSetMsg: (name, time) => `अलार्म लग गया। ${name} से पहले ${time} पर बजेगा।`,
      alarmPast: 'ट्रेन इस स्टेशन पर है या निकल चुकी है। आगे का स्टेशन चुनें।',
      alarmCancelled: 'अलार्म हटा दिया गया।',
      alarmChange: 'बदलें',
      alarmAuto: 'अपने आप लगा',
      alarmAutoMsg: (name, time) => `अलार्म अपने आप लग गया: ${name} से पहले ${time} पर बजेगा। आप इसे बदल या हटा सकते हैं।`,
      ringTitle: (name) => `${name} आने वाला है`,
      ringSub: (min, time, pf) => `लगभग ${min} मिनट बाकी · ${time} पर पहुँचेगी${pf ? ` · प्लेटफ़ॉर्म ${pf}` : ''}। सामान तैयार कर लें।`,
      ringStop: 'मैं जाग गया',
      ringSnooze: '5 मिनट बाद फिर याद दिलाएँ',
      watchersTitle: 'स्टेशन पर कौन लेने आ रहा है',
      watcherNone: 'अभी किसी ने स्टेशन नहीं चुना। जब कोई आपका लिंक खोलकर स्टेशन चुनेगा, वह यहाँ दिखेगा।',
      watcherLeave: (time) => `${time} पर घर से निकलेंगे`,
      watcherOnWay: 'रास्ते में होंगे',
      watcherWatching: 'ट्रेन देख रहे हैं',
      watcherYou: 'आप',
      notifyOn: 'घर से निकलने का अलार्म चालू करें',
      notifyOff: 'घर से निकलने का अलार्म चालू है — बंद करने के लिए दबाएँ',
      leaveAlarmAt: (time) => `${time} पर फ़ोन बजेगा और बताएगा कि अब निकलना है। ट्रेन लेट हुई तो अलार्म अपने आप आगे खिसक जाएगा। यह पेज खुला रखें।`,
      leaveAlarmOff: 'घर से निकलने का अलार्म बंद है।',
      leaveRingTitle: (st) => `${st} के लिए निकलने का समय हो गया`,
      leaveRingSub: (time, pf, travel) => `ट्रेन ${time} पर पहुँचेगी${pf ? ` · प्लेटफ़ॉर्म ${pf}` : ''}। वहाँ पहुँचने में लगभग ${travel} मिनट लगेंगे।`,
      leaveRingStop: 'ठीक है, निकल रहा हूँ',
      notifyNeedStation: 'पहले स्टेशन चुनें।',
      notifyBlocked: 'इस साइट के नोटिफ़िकेशन बंद हैं, इसलिए रिमाइंडर इसी पेज पर आवाज़ के साथ दिखेंगे।',
      notifyInsecure: 'पॉप-अप नोटिफ़िकेशन के लिए https लिंक चाहिए, इसलिए रिमाइंडर इसी पेज पर आवाज़ के साथ दिखेंगे।',
      notifyOnMsg: 'रिमाइंडर चालू: कब निकलना है, देरी, और ट्रेन पास आने पर। यह पेज खुला रखें।',
      nDelay: (d, time) => `ट्रेन अब ${d} है। नया पहुँचने का समय ${time}।`,
      nLeaveSoon: (st, m) => `${m} मिनट में ${st} के लिए निकलें`,
      nLeaveNow: (st) => `${st} के लिए निकलने का समय हो गया`,
      nArriving: (st, m, pf) => `ट्रेन ${m} मिनट में ${st} पहुँचेगी${pf ? ` · प्लेटफ़ॉर्म ${pf}` : ''}`,
      nHere: (st) => `ट्रेन अभी ${st} पर है`,
      stPlatform: 'प्लेटफ़ॉर्म',
      stArrives: 'पहुँचेगी',
      stDeparts: 'चलेगी',
      stHalt: 'रुकेगी',
      stDistance: 'शुरू से',
      stDay: 'दिन',
      stUnknown: 'पता नहीं',
      stScheduled: (t) => `टाइम-टेबल ${t}`,
      stSubUpcoming: (eta) => `ट्रेन ${eta} में यहाँ पहुँचेगी।`,
      stSubHere: 'ट्रेन अभी इसी स्टेशन पर है।',
      stSubLeft: 'ट्रेन इस स्टेशन से निकल चुकी है।',
      stAlarm: 'इस स्टेशन से पहले जगाएँ',
      stPickup: 'मैं यहाँ लेने आऊँगा',
      stMap: 'स्टेशन तक रास्ता',
      stFood: 'ट्रेन में खाना मँगाएँ (IRCTC)',
      stHelp: 'रेलवे हेल्पलाइन 139',
      close: 'बंद करें',
      minShort: 'मिनट',
    },
  });

  const t = () => App.t();
  const nowLabel = () => Date.now() + IST_MS + (S.clockOffset || 0);
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full */ } },
    del(key) { localStorage.removeItem(key); },
  };
  function delayText(n) {
    const L = t();
    return n > 0 ? L.late(n) : n < 0 ? L.early(-n) : L.onTime;
  }

  // Service worker: lets notifications show on phones and keeps the page usable offline.
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

  // ================================================================ sound + notifications
  let audio = null;
  function unlockAudio() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
    } catch { /* no audio */ }
  }
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  document.addEventListener('keydown', unlockAudio, { once: true });
  function tone(freq, start, len, vol = 0.25) {
    if (!audio) return;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, audio.currentTime + start);
    g.gain.linearRampToValueAtTime(vol, audio.currentTime + start + 0.02);
    g.gain.linearRampToValueAtTime(0, audio.currentTime + start + len);
    o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + start);
    o.stop(audio.currentTime + start + len + 0.05);
  }
  function chime() {
    unlockAudio();
    tone(784, 0, 0.18, 0.18);
    tone(1046, 0.2, 0.3, 0.18);
  }

  async function notify(title, body, tag) {
    chime();
    App.toast(`${title} — ${body}`);
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const opts = { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', renotify: true, vibrate: [300, 120, 300] };
    try {
      const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
      if (reg) await reg.showNotification(title, opts);
      else new Notification(title, opts);
    } catch { /* the page toast is enough */ }
  }

  async function askNotificationPermission() {
    if (!('Notification' in window)) return 'unsupported';
    if (!window.isSecureContext) return 'insecure';
    if (Notification.permission === 'default') {
      try { return await Notification.requestPermission(); } catch { return 'default'; }
    }
    return Notification.permission;
  }

  // ================================================================ Book on IRCTC
  $('irctcBtn').addEventListener('click', () => {
    if (!S.live) return;
    const n = S.live.train.number;
    if (navigator.clipboard) navigator.clipboard.writeText(n).catch(() => {});
    App.toast(t().irctcCopied(n));
  });

  // ================================================================ station alarm
  const ALARM_KEY = 'mot.alarm';
  let ringTimer = null;
  let ringing = null; // what is ringing now: { kind: 'station' } or { kind: 'leave', key }
  let alarmEditing = false; // 'Change' pressed: show the form with the current choice
  let wakeLock = null;

  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch { /* not supported */ }
  }

  function alarmForThisTrain() {
    const a = store.get(ALARM_KEY);
    return a && S.live && a.train === S.live.train.number && a.startDate === S.live.startDate ? a : null;
  }

  function renderAlarm() {
    const live = S.live;
    if (!live) return;
    const show = S.mode === 'train' || S.owner;
    $('alarmCard').classList.toggle('hidden', !show || live.state === 'ARRIVED');
    if (!show) return;
    const L = t();
    const upcoming = live.stops.filter((s, i) => i > 0 && s.state === 'upcoming');
    const sel = $('alarmStation');
    const html = upcoming.map((s) => `<option value="${esc(s.code)}">${esc(s.name)} (${esc(s.code)}) · ${esc(s.expected_arrival)}</option>`).join('');
    if (sel.dataset.html !== html) {
      const keep = sel.value;
      sel.innerHTML = html;
      sel.dataset.html = html;
      const wanted = keep || (S.view && S.view.trip.pickup_station) || (upcoming.length ? upcoming[upcoming.length - 1].code : '');
      if (upcoming.some((s) => s.code === wanted)) sel.value = wanted;
    }

    const a = alarmForThisTrain();
    const editing = !!a && alarmEditing;
    $('alarmForm').classList.toggle('hidden', !!a && !editing);
    $('alarmOn').classList.toggle('hidden', !a || editing);
    if (a) {
      const stop = live.stops.find((s) => s.code === a.code);
      if (stop && stop.arrMs !== a.arrMs) { a.arrMs = stop.arrMs; store.set(ALARM_KEY, a); }
      $('alarmTime').textContent = App.labelTime(a.arrMs - a.before * 60000);
      $('alarmFor').textContent = L.alarmFor(a.name, a.before) + (a.auto ? ` · ${L.alarmAuto}` : '');
      keepAwake(true);
    }
  }

  function setAlarm(code, opts = {}) {
    const live = S.live;
    const L = t();
    const stop = live && live.stops.find((s) => s.code === (code || $('alarmStation').value));
    if (!stop) return;
    if (stop.state !== 'upcoming') return App.toast(L.alarmPast);
    unlockAudio();
    if (!opts.auto) askNotificationPermission(); // the permission box needs a tap
    const before = Number(opts.before || $('alarmBefore').value || 15);
    if (!opts.auto) localStorage.setItem('mot.alarmBefore', String(before));
    alarmEditing = false;
    store.set(ALARM_KEY, {
      train: live.train.number,
      trainName: live.train.name,
      startDate: live.startDate,
      code: stop.code,
      name: stop.name,
      platform: stop.platform,
      before,
      arrMs: stop.arrMs,
      clockOffset: S.clockOffset || 0,
      rung: false,
      snoozeUntil: 0,
      auto: !!opts.auto,
    });
    const at = App.labelTime(stop.arrMs - before * 60000);
    App.toast(opts.auto ? L.alarmAutoMsg(stop.name, at) : L.alarmSetMsg(stop.name, at));
    renderAlarm();
    checkAlarm();
  }

  function cancelAlarm() {
    if (autoOffKey()) localStorage.setItem(autoOffKey(), '1');
    alarmEditing = false;
    store.del(ALARM_KEY);
    stopRinging();
    keepAwake(false);
    App.toast(t().alarmCancelled);
    renderAlarm();
  }

  function ring(a) {
    const L = t();
    const mins = Math.max(0, Math.round((a.arrMs - nowLabel()) / 60000));
    startRing({ kind: 'station' }, L.ringTitle(a.name), L.ringSub(mins, App.labelTime(a.arrMs), a.platform), L.ringStop);
  }

  function startRing(what, title, sub, stopLabel) {
    ringing = what;
    $('ringTitle').textContent = title;
    $('ringSub').textContent = sub;
    $('ringStopBtn').textContent = stopLabel;
    $('alarmRing').classList.remove('hidden');
    if (ringTimer) return;
    unlockAudio();
    const beep = () => {
      tone(880, 0, 0.22, 0.4);
      tone(660, 0.28, 0.22, 0.4);
      tone(880, 0.56, 0.3, 0.4);
      if (navigator.vibrate) navigator.vibrate([400, 200, 400]);
    };
    beep();
    ringTimer = setInterval(beep, 1500);
    notify(title, sub, what.kind === 'leave' ? 'mot-leave' : 'mot-alarm');
  }

  function stopRinging() {
    ringing = null;
    clearInterval(ringTimer);
    ringTimer = null;
    if (navigator.vibrate) navigator.vibrate(0);
    $('alarmRing').classList.add('hidden');
  }

  function checkAlarm() {
    const a = store.get(ALARM_KEY);
    if (!a) return;
    const live = S.live;
    // Follow the latest delay when this train is on screen.
    if (live && a.train === live.train.number && a.startDate === live.startDate) {
      const stop = live.stops.find((s) => s.code === a.code);
      if (stop) a.arrMs = stop.arrMs;
      a.clockOffset = S.clockOffset || 0;
      store.set(ALARM_KEY, a);
    }
    const now = Date.now() + IST_MS + (a.clockOffset || 0);
    if (now > a.arrMs + 30 * 60000) { store.del(ALARM_KEY); keepAwake(false); renderAlarm(); return; }
    if (a.rung || now < a.snoozeUntil) return;
    if (now >= a.arrMs - a.before * 60000) ring(a);
  }

  $('alarmSetBtn').addEventListener('click', () => setAlarm());
  $('alarmCancelBtn').addEventListener('click', cancelAlarm);
  $('alarmTestBtn').addEventListener('click', () => {
    unlockAudio();
    tone(880, 0, 0.22, 0.4);
    tone(660, 0.28, 0.22, 0.4);
    tone(880, 0.56, 0.3, 0.4);
    if (navigator.vibrate) navigator.vibrate([400, 200, 400]);
  });
  $('ringStopBtn').addEventListener('click', () => {
    if (ringing && ringing.kind === 'leave') {
      const sent = store.get(ringing.key);
      if (sent) { sent.leaveRung = true; store.set(ringing.key, sent); }
      stopRinging();
      return;
    }
    const a = store.get(ALARM_KEY);
    if (a) { a.rung = true; store.set(ALARM_KEY, a); }
    stopRinging();
    keepAwake(false);
  });
  $('ringSnoozeBtn').addEventListener('click', () => {
    if (ringing && ringing.kind === 'leave') {
      const sent = store.get(ringing.key);
      if (sent) { sent.leaveSnooze = nowLabel() + 5 * 60000; store.set(ringing.key, sent); }
      stopRinging();
      return;
    }
    const a = store.get(ALARM_KEY);
    if (a) { a.snoozeUntil = Date.now() + IST_MS + (a.clockOffset || 0) + 5 * 60000; store.set(ALARM_KEY, a); }
    stopRinging();
  });
  $('alarmChangeBtn').addEventListener('click', () => {
    const a = alarmForThisTrain();
    if (!a) return;
    alarmEditing = true;
    renderAlarm();
    $('alarmStation').value = a.code;
    $('alarmBefore').value = String(a.before);
  });

  // The traveller who shares the journey gets the alarm without setting it:
  // before the station they get down at (or the last station), 15 min early unless they chose otherwise.
  function autoOffKey() { return S.mode === 'trip' && S.owner && S.tripId ? `mot.autoAlarmOff.trip:${S.tripId}` : null; }
  function autoAlarm() {
    const live = S.live;
    const offKey = autoOffKey();
    if (!live || !offKey || localStorage.getItem(offKey) === '1' || alarmForThisTrain()) return;
    const other = store.get(ALARM_KEY);
    if (other && Date.now() + IST_MS + (other.clockOffset || 0) < other.arrMs) return; // keep an alarm set for another train
    const want = (S.view && S.view.trip && S.view.trip.pickup_station) || live.stops[live.stops.length - 1].code;
    const stop = live.stops.find((s) => s.code === want);
    if (!stop || stop.state !== 'upcoming') return;
    const before = Number(localStorage.getItem('mot.alarmBefore') || 15);
    if (stop.arrMs - before * 60000 <= nowLabel()) return; // too late for an alarm to help
    setAlarm(stop.code, { auto: true, before });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && store.get(ALARM_KEY)) keepAwake(true);
  });

  // ================================================================ pickup reminders
  const ctxKey = () => (S.tripId ? `trip:${S.tripId}` : S.live ? `train:${S.live.train.number}:${S.live.startDate}` : null);

  // On by itself once a pickup station is chosen; the person can still turn it off.
  function remindersOn() {
    const k = ctxKey();
    if (!k || (S.mode === 'trip' && S.owner)) return false;
    const v = localStorage.getItem(`mot.notify.${k}`);
    if (v === '1') return true;
    if (v === '0') return false;
    return !!S.pickup;
  }
  function leaveTime() {
    const live = S.live;
    const stop = live && S.pickup && live.stops.find((s) => s.code === S.pickup);
    if (!stop || stop.state !== 'upcoming') return null;
    const travel = Math.max(0, Number($('pickupTravel').value || 0));
    return { stop, travel, leaveMs: stop.arrMs - (travel + 10) * 60000 };
  }

  function renderNotifyBtn() {
    const on = remindersOn();
    const L = t();
    $('notifyLabel').textContent = on ? L.notifyOff : L.notifyOn;
    $('notifyBtn').classList.toggle('act-wa', on);
    $('notifyBtn').classList.toggle('hidden', (S.mode === 'trip' && S.owner) || !S.pickup);
    const lt = leaveTime();
    const msg = $('notifyMsg');
    if (on && lt && lt.leaveMs > nowLabel()) { msg.textContent = L.leaveAlarmAt(App.labelTime(lt.leaveMs)); msg.classList.remove('hidden'); }
    else if (!on && S.pickup && localStorage.getItem(`mot.notify.${ctxKey()}`) === '0') { msg.textContent = L.leaveAlarmOff; msg.classList.remove('hidden'); }
    else msg.classList.add('hidden');
  }

  async function toggleReminders() {
    const k = ctxKey();
    if (!k) return;
    const L = t();
    if (remindersOn()) {
      localStorage.setItem(`mot.notify.${k}`, '0');
      if (ringing && ringing.kind === 'leave') stopRinging();
      renderNotifyBtn();
      return;
    }
    if (!S.pickup) return App.toast(L.notifyNeedStation);
    unlockAudio();
    localStorage.setItem(`mot.notify.${k}`, '1');
    store.set(`mot.notifySent.${k}`, null);
    renderNotifyBtn();
    checkPickup();
    askNotificationPermission(); // pop-ups too, where the phone allows them
  }

  function checkPickup() {
    if (!remindersOn() || !S.live || !S.pickup) return;
    const L = t();
    const live = S.live;
    const stop = live.stops.find((s) => s.code === S.pickup);
    if (!stop) return;
    const k = `mot.notifySent.${ctxKey()}`;
    let sent = store.get(k);
    if (!sent || sent.code !== stop.code) sent = { code: stop.code, delay: live.delayMinutes };
    const now = nowLabel();
    const travel = Math.max(0, Number($('pickupTravel').value || 0));
    const leaveMs = stop.arrMs - (travel + 10) * 60000;
    const leaveIn = Math.round((leaveMs - now) / 60000);
    const eta = Math.round((stop.arrMs - now) / 60000);
    const title = `${live.train.number} · ${stop.name}`;

    if (Math.abs(live.delayMinutes - sent.delay) >= 5 && stop.state === 'upcoming') {
      notify(title, `${L.nDelay(delayText(live.delayMinutes), stop.expected_arrival)} ${leaveIn > 0 ? L.leaveAt + ' ' + App.labelTime(leaveMs) : ''}`.trim(), 'mot-delay');
      sent.delay = live.delayMinutes;
    }
    if (stop.state === 'upcoming') {
      if (!sent.leaveSoon && leaveIn <= 10 && leaveIn > 0) {
        notify(title, L.nLeaveSoon(stop.name, leaveIn), 'mot-leave');
        sent.leaveSoon = true;
      }
      if (!sent.leaveRung && leaveIn <= 0 && eta > 15 && now >= (sent.leaveSnooze || 0)) {
        startRing({ kind: 'leave', key: k }, L.leaveRingTitle(stop.name), L.leaveRingSub(stop.expected_arrival, stop.platform, travel), L.leaveRingStop);
        sent.leaveNow = true;
        sent.leaveSoon = true;
      }
      if (leaveIn > 0) keepAwake(true); // keep the page alive until it is time to leave
      if (!sent.arriving && eta <= 15 && eta > 0) {
        notify(title, L.nArriving(stop.name, eta, stop.platform), 'mot-arriving');
        sent.arriving = true;
        sent.leaveNow = true;
        sent.leaveSoon = true;
        sent.leaveRung = true;
      }
    }
    if (!sent.here && stop.state === 'here') {
      notify(title, L.nHere(stop.name), 'mot-here');
      sent.here = true;
    }
    store.set(k, sent);
  }

  $('notifyBtn').addEventListener('click', toggleReminders);

  // ================================================================ offline
  const OFF_INDEX = 'mot.offline.index';
  const OFF_MAX = 8;

  function saveOffline() {
    if (S.offline || !S.live) return;
    const live = S.live;
    const entry = { savedAt: Date.now(), clockOffset: S.clockOffset || 0, live };
    const keys = [`mot.offline.${live.train.number}`];
    if (S.tripId) keys.push(`mot.offline.trip:${S.tripId}`);
    for (const key of keys) store.set(key, entry);
    let index = (store.get(OFF_INDEX) || []).filter((x) => x.train_number !== live.train.number);
    index.unshift({ train_number: live.train.number, name: live.train.name });
    for (const old of index.slice(OFF_MAX)) store.del(`mot.offline.${old.train_number}`);
    index = index.slice(0, OFF_MAX);
    store.set(OFF_INDEX, index);
  }

  // Same rules as the server (src/services/trainStatus.js), run on the phone.
  function recompute(src, now) {
    const live = JSON.parse(JSON.stringify(src));
    const stops = live.stops;
    const last = stops.length - 1;
    stops.forEach((s, i) => {
      let st = 'upcoming';
      if (i === last ? now >= s.arrMs : now > s.depMs) st = 'departed';
      else if (now >= s.arrMs && i !== 0) st = 'here';
      else if (i === 0 && now >= s.arrMs - 30 * 60000 && now <= s.depMs) st = 'here';
      s.state = st;
      s.eta_minutes = st === 'upcoming' ? Math.max(0, Math.round((s.arrMs - now) / 60000)) : 0;
    });
    const total = live.totalKm || stops[last].distance_km || 1;
    let state;
    let km = 0;
    let lat = stops[0].lat;
    let lng = stops[0].lng;
    let speed = 0;
    let seg = null;
    if (now < stops[0].depMs) {
      state = 'NOT_STARTED';
    } else if (now >= stops[last].arrMs) {
      state = 'ARRIVED';
      km = stops[last].distance_km;
      lat = stops[last].lat;
      lng = stops[last].lng;
    } else {
      const h = stops.findIndex((s, i) => i > 0 && now >= s.arrMs && now <= s.depMs);
      if (h >= 0) {
        state = 'AT_STATION';
        km = stops[h].distance_km;
        lat = stops[h].lat;
        lng = stops[h].lng;
      } else {
        state = 'RUNNING';
        const i = stops.findIndex((s, j) => j < last && now > s.depMs && now < stops[j + 1].arrMs);
        const a = stops[Math.max(0, i)];
        const b = stops[Math.max(0, i) + 1] || a;
        const span = Math.max(1, b.arrMs - a.depMs);
        seg = Math.min(1, Math.max(0, (now - a.depMs) / span));
        km = a.distance_km + seg * (b.distance_km - a.distance_km);
        lat = a.lat + seg * (b.lat - a.lat);
        lng = a.lng + seg * (b.lng - a.lng);
        speed = (b.distance_km - a.distance_km) / (span / 3600000);
      }
    }
    const next = stops.find((s) => s.state === 'upcoming') || null;
    const here = stops.find((s) => s.state === 'here') || null;
    const lastDeparted = [...stops].reverse().find((s) => s.state === 'departed') || null;
    live.state = state;
    live.nowMs = now;
    live.currentStop = here ? here.code : null;
    live.nextStop = next ? { code: next.code, name: next.name, eta_minutes: next.eta_minutes, expected_arrival: next.expected_arrival, platform: next.platform } : null;
    live.position = {
      lat, lng,
      distanceKm: Number(km.toFixed(1)),
      speedKmh: Math.round(speed),
      progressPct: Number(((km / total) * 100).toFixed(1)),
      segmentProgress: seg,
      from: lastDeparted ? lastDeparted.code : null,
      to: next ? next.code : null,
    };
    live.remainingKm = Number(Math.max(0, total - km).toFixed(1));
    return live;
  }

  window.TrackExtras = {
    offlineLive(key) {
      let entry = null;
      if (key && typeof key === 'object') entry = { live: key, clockOffset: S.clockOffset || 0 };
      else if (key) entry = store.get(`mot.offline.${key}`);
      if (!entry || !entry.live) return null;
      return recompute(entry.live, Date.now() + IST_MS + (entry.clockOffset || 0));
    },
    savedTrains() {
      return store.get(OFF_INDEX) || [];
    },
    recompute,
  };

  // ================================================================ station details
  let sheetCode = null;
  function openStation(code) {
    const live = S.live;
    const s = live && live.stops.find((x) => x.code === code);
    if (!s) return;
    sheetCode = code;
    const L = t();
    const first = s.index === 0;
    const last = s.index === live.stops.length - 1;
    $('stTitle').textContent = `${s.name} (${s.code})`;
    $('stSub').textContent = s.state === 'here' ? L.stSubHere : s.state === 'departed' ? L.stSubLeft : L.stSubUpcoming(App.fmtDur(s.eta_minutes));
    const cell = (label, value, note) => `<div class="st-cell"><small>${esc(label)}</small><strong>${esc(value)}</strong>${note ? `<span class="muted">${esc(note)}</span>` : ''}</div>`;
    const cells = [cell(L.stPlatform, s.platform || L.stUnknown)];
    if (!first) cells.push(cell(L.stArrives, s.expected_arrival, s.expected_arrival !== s.scheduled_arrival ? L.stScheduled(s.scheduled_arrival) : ''));
    if (!last) cells.push(cell(L.stDeparts, s.expected_departure, s.expected_departure !== s.scheduled_departure ? L.stScheduled(s.scheduled_departure) : ''));
    if (!first && !last) cells.push(cell(L.stHalt, `${s.halt_minutes} ${L.minShort}`));
    cells.push(cell(L.stDistance, `${Math.round(s.distance_km)} km`));
    if (s.day > 1) cells.push(cell(L.stDay, String(s.day)));
    $('stGrid').innerHTML = cells.join('');

    const canAlarm = (S.mode === 'train' || S.owner) && s.state === 'upcoming' && !first;
    $('stAlarmBtn').classList.toggle('hidden', !canAlarm);
    $('stPickupBtn').classList.toggle('hidden', (S.mode === 'trip' && S.owner) || first || s.state === 'departed');
    $('stMapBtn').href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${s.lat},${s.lng}`)}`;
    $('stationSheet').classList.remove('hidden');
  }
  const closeStation = () => { $('stationSheet').classList.add('hidden'); sheetCode = null; };

  $('timeline').addEventListener('click', (e) => {
    if (e.target.closest('[data-toggle-stops]')) return;
    const row = e.target.closest('.tl-click');
    if (row) openStation(row.dataset.code);
  });
  $('timeline').addEventListener('keydown', (e) => {
    const row = e.target.closest && e.target.closest('.tl-click');
    if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openStation(row.dataset.code); }
  });
  document.querySelectorAll('#stationSheet [data-close]').forEach((el) => el.addEventListener('click', closeStation));
  $('stAlarmBtn').addEventListener('click', () => {
    const code = sheetCode;
    closeStation();
    renderAlarm();
    $('alarmStation').value = code;
    setAlarm(code);
    openCard('alarmCard');
    $('alarmCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('stPickupBtn').addEventListener('click', () => {
    const code = sheetCode;
    closeStation();
    App.setPickup(code);
    openCard('pickupCard');
    $('pickupCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // ================================================================ who is coming (family sharing)
  function renderWatchers() {
    const card = $('watchersCard');
    if (S.mode !== 'trip' || !S.view) { card.classList.add('hidden'); return; }
    const L = t();
    const mine = localStorage.getItem(`mot.watcher.${S.tripId}`);
    const list = S.view.watchers || [];
    if (!list.length && !S.owner) { card.classList.add('hidden'); return; }
    card.classList.remove('hidden');
    if (!list.length) {
      $('watcherList').innerHTML = `<p class="muted tiny">${esc(L.watcherNone)}</p>`;
      return;
    }
    $('watcherList').innerHTML = list.map((w) => {
      let detail = L.watcherWatching;
      if (w.station_name) {
        const when = w.station_state !== 'upcoming' ? '' : w.leave_in_minutes > 0 ? L.watcherLeave(w.leave_at) : L.watcherOnWay;
        detail = `${w.station_name}${w.expected_arrival ? ` · ${w.expected_arrival}` : ''}${when ? ` · ${when}` : ''}`;
      }
      const initial = esc(String(w.name).trim().charAt(0).toUpperCase() || '?');
      return `<div class="watcher"><span class="w-avatar">${initial}</span><div><strong>${esc(w.name)}${w.id === mine && !S.owner ? ` (${esc(L.watcherYou)})` : ''}</strong><span class="muted">${esc(detail)}</span></div></div>`;
    }).join('');
  }

  // ================================================================ folding cards (alarm, pickup)
  // Closed cards show only the title and one line, so the train's status stays the main thing on the page.
  function openCard(id, open = true) {
    const card = $(id);
    if (!card) return;
    card.classList.toggle('open', open);
    const btn = card.querySelector('.card-toggle');
    if (btn) btn.setAttribute('aria-expanded', String(open));
  }
  document.querySelectorAll('.collapsible .card-toggle').forEach((btn) =>
    btn.addEventListener('click', () => {
      const card = btn.closest('.collapsible');
      card.dataset.touched = '1'; // the user decided, so stop opening it automatically
      openCard(card.id, !card.classList.contains('open'));
    })
  );
  // a closed card opens when tapped anywhere (title or the line under it)
  document.querySelectorAll('.collapsible').forEach((card) =>
    card.addEventListener('click', (e) => {
      if (card.classList.contains('open') || e.target.closest('.card-toggle')) return;
      card.dataset.touched = '1';
      openCard(card.id);
    })
  );
  function autoOpenCards() {
    // an alarm that is already set stays visible
    if (alarmForThisTrain() && !$('alarmCard').dataset.touched) openCard('alarmCard');
    // a friend who opened a shared link came to plan the pickup
    if (S.mode === 'trip' && !S.owner && !$('pickupCard').dataset.touched) openCard('pickupCard');
    // someone who already chose a pickup station (for example from the home page) sees the plan
    if (S.mode === 'train' && S.pickup && !$('pickupCard').dataset.touched) openCard('pickupCard');
  }

  // ================================================================ wiring
  function onRender() {
    renderAlarm();
    autoAlarm();
    autoOpenCards();
    renderNotifyBtn();
    renderWatchers();
    saveOffline();
    checkAlarm();
    checkPickup();
  }
  document.addEventListener('track:render', onRender);
  setInterval(() => { checkAlarm(); checkPickup(); }, 15000);
  if (S.live) onRender();
})();

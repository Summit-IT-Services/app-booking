/* Book & Go: client booking app for appointment businesses (salons, physios, studios, groomers). Demo app by Summit IT Services. */
(function () {
  const C = () => window.Core;
  const uid = () => C().rid(8);
  const SLOT = 30;
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const toT = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const nice = t => { const m = toMin(t), h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + ':' + String(mm).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };

  function blank() {
    return { services: [{ id: 's1', name: 'Consultation', mins: 30, price: 0 }], staff: [{ id: 'st1', name: 'Me' }], open: '09:00', close: '18:00', days: [1, 2, 3, 4, 5, 6], bookings: [], reward: { every: 5, off: 15 } };
  }
  function seed() {
    const d = blank();
    d.services = [{ id: 's1', name: "Women's cut & style", mins: 60, price: 75 }, { id: 's2', name: "Men's cut", mins: 30, price: 45 }, { id: 's3', name: 'Skin fade', mins: 45, price: 50 },
                  { id: 's4', name: 'Single-process colour', mins: 90, price: 120 }, { id: 's5', name: 'Balayage', mins: 180, price: 245 }, { id: 's6', name: 'Blowout', mins: 45, price: 55 }];
    d.staff = [{ id: 'st1', name: 'Maya' }, { id: 'st2', name: 'Jordan' }, { id: 'st3', name: 'Elena' }];
    d.days = [2, 3, 4, 5, 6];
    const t = C().today(), next = n => { let x = t, k = 0; while (k < n) { x = C().addDays(x, 1); if (d.days.includes(new Date(x + 'T12:00').getDay())) k++; } return x; };
    const today = d.days.includes(new Date(t + 'T12:00').getDay()) ? t : next(1);
    const B = (client, name, s, st, date, time, status) => ({ id: uid(), client, clientName: name, service: s, staff: st, date, time, status: status || 'booked', created: Date.now() });
    d.bookings = [
      B(null, 'Priya K.', 's4', 'st1', today, '09:00'), B(null, 'Tom B.', 's2', 'st2', today, '09:30'), B(null, 'Ana G.', 's1', 'st3', today, '10:00'),
      B(null, 'Chris D.', 's3', 'st2', today, '11:00'), B(null, 'Lena W.', 's6', 'st1', today, '13:00'), B(null, 'Sam R.', 's5', 'st3', today, '13:30'),
      B('BK-DEMOC', 'Jamie Chen', 's1', 'st1', next(2), '15:00'),
      B('BK-DEMOC', 'Jamie Chen', 's1', 'st1', C().addDays(t, -40), '10:00', 'done'), B('BK-DEMOC', 'Jamie Chen', 's6', 'st3', C().addDays(t, -75), '11:00', 'done'),
      B('BK-DEMOC', 'Jamie Chen', 's1', 'st1', C().addDays(t, -110), '14:00', 'done')
    ];
    return d;
  }
  const svc = id => C().data().services.find(s => s.id === id) || { name: 'Removed service', mins: 30, price: 0 };
  const stf = id => C().data().staff.find(s => s.id === id) || { name: '?' };
  const openDay = iso => C().data().days.includes(new Date(iso + 'T12:00').getDay());
  function free(date, staffId, mins, skipId) { // is staff free for [start, start+mins)?
    const bs = C().data().bookings.filter(b => b.date === date && b.staff === staffId && b.status !== 'cancelled' && b.id !== skipId);
    return start => bs.every(b => { const s = toMin(b.time), e = s + svc(b.service).mins; return start + mins <= s || start >= e; });
  }
  function slots(date, staffId, mins) {
    const d = C().data(), out = [], now = new Date(), isToday = date === C().today();
    for (let m = toMin(d.open); m + mins <= toMin(d.close); m += SLOT) {
      if (isToday && m <= now.getHours() * 60 + now.getMinutes() + 30) continue;
      const who = staffId ? (free(date, staffId, mins)(m) ? staffId : null) : (d.staff.find(s => free(date, s.id, mins)(m)) || {}).id;
      if (who) out.push({ time: toT(m), staff: who });
    }
    return out;
  }

  // ---------------------------------------------------------------- client: book
  function book(main, arg, u) {
    const d = C().data(), E = C().esc; let st = { svc: null, staff: '', date: null, slot: null };
    const days = []; for (let i = 0, x = C().today(); days.length < 14 && i < 30; i++, x = C().addDays(x, 1)) if (openDay(x)) days.push(x);
    main.innerHTML = '<h1>Book an appointment</h1><p class="muted">' + E(C().org().name) + '</p>' +
      '<h3 class="stepq"><i>1</i>Service</h3><div class="grid2" id="sv">' + d.services.map(s => '<button class="card pick" data-s="' + s.id + '"><b>' + E(s.name) + '</b><span class="muted small">' + s.mins + ' min · ' + (s.price ? C().money(s.price) : 'free') + '</span></button>').join('') + '</div>' +
      '<h3 class="stepq"><i>2</i>With</h3><div class="row-gap" id="sf"><button class="chipbtn on" data-f="">Anyone available</button>' + d.staff.map(s => '<button class="chipbtn" data-f="' + s.id + '">' + E(s.name) + '</button>').join('') + '</div>' +
      '<h3 class="stepq"><i>3</i>Day</h3><div class="days" id="dy">' + days.map(x => '<button data-d="' + x + '"><small>' + new Date(x + 'T12:00').toLocaleDateString('en-US', { weekday: 'short' }) + '</small><b>' + new Date(x + 'T12:00').getDate() + '</b></button>').join('') + '</div>' +
      '<h3 class="stepq"><i>4</i>Time</h3><div id="tm" class="slots"><p class="muted small">Pick a service and day first.</p></div>' +
      '<div class="card sticky" id="sum" hidden></div>';
    const draw = () => {
      main.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === st.svc));
      main.querySelectorAll('[data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === st.staff));
      main.querySelectorAll('[data-d]').forEach(b => b.classList.toggle('on', b.dataset.d === st.date));
      const tm = main.querySelector('#tm');
      if (st.svc && st.date) { const ss = slots(st.date, st.staff, svc(st.svc).mins);
        tm.innerHTML = ss.length ? ss.map(x => '<button data-t="' + x.time + '" data-w="' + x.staff + '" class="' + (st.slot && st.slot.time === x.time ? 'on' : '') + '">' + nice(x.time) + '</button>').join('') : '<p class="muted small">Fully booked that day. Try another day or stylist.</p>';
        tm.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { st.slot = { time: b.dataset.t, staff: b.dataset.w }; draw(); }); }
      const sum = main.querySelector('#sum');
      if (st.svc && st.date && st.slot) { const s = svc(st.svc); sum.hidden = false;
        sum.innerHTML = '<div class="row-between" style="border:0;padding:0"><div><b>' + E(s.name) + '</b><br><span class="muted small">' + C().day(st.date + 'T12:00') + ' at ' + nice(st.slot.time) + ' with ' + E(stf(st.slot.staff).name) + ' · ' + s.mins + ' min</span></div><b>' + (s.price ? C().money(s.price) : 'Free') + '</b></div>' +
          '<button class="btn block" id="cf" style="margin-top:12px">Confirm booking</button>';
        sum.querySelector('#cf').onclick = () => { if (!slots(st.date, st.slot.staff, s.mins).some(x => x.time === st.slot.time)) { C().toast('Someone just took that time. Pick another.'); st.slot = null; draw(); return; }
          C().save(d => d.bookings.push({ id: uid(), client: u.id, clientName: u.name, service: st.svc, staff: st.slot.staff, date: st.date, time: st.slot.time, status: 'booked', created: Date.now() }));
          C().toast('Booked! We’ll text a reminder the day before.', 4000); C().go('mine'); };
      } else sum.hidden = true;
    };
    main.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { st.svc = b.dataset.s; st.slot = null; draw(); });
    main.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { st.staff = b.dataset.f; st.slot = null; draw(); });
    main.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { st.date = b.dataset.d; st.slot = null; draw(); });
    draw();
  }

  // ---------------------------------------------------------------- client: my bookings
  function mine(main, arg, u) {
    const d = C().data(), E = C().esc, t = C().today();
    const all = d.bookings.filter(b => b.client === u.id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const up = all.filter(b => b.date >= t && b.status === 'booked'), past = all.filter(b => b.date < t || b.status !== 'booked').reverse();
    const done = all.filter(b => b.status === 'done').length, every = d.reward.every, prog = done % every;
    main.innerHTML = '<h1>My bookings</h1><div class="card loyal"><div class="row-between" style="border:0;padding:0"><b>' + C().icon('star', 18) + ' Loyalty</b><span class="muted small">' + prog + ' of ' + every + ' visits</span></div>' +
      '<div class="stamps">' + Array.from({ length: every }, (_, i) => '<span class="' + (i < prog ? 'on' : '') + '">' + (i < prog ? '✓' : i + 1) + '</span>').join('') + '</div>' +
      '<p class="muted small" style="margin:6px 0 0">Every ' + every + 'th visit is ' + C().money(d.reward.off) + ' off.' + (prog === every - 1 ? ' Your next one!' : '') + '</p></div>' +
      '<h3>Upcoming</h3><div class="list">' + (up.map(b => row(b, true)).join('') || '<div class="empty">Nothing booked. <a href="#/">Book now</a></div>') + '</div>' +
      '<h3 style="margin-top:20px">History</h3><div class="list">' + (past.map(b => row(b)).join('') || '<p class="muted small">No past visits yet.</p>') + '</div>';
    function row(b, act) { const s = svc(b.service);
      return '<div class="item"><div class="grow"><b>' + E(s.name) + '</b><span class="muted small">' + C().day(b.date + 'T12:00') + ' · ' + nice(b.time) + ' · ' + E(stf(b.staff).name) + '</span></div>' +
        (act ? '<button class="btn ghost sm" data-x="' + b.id + '">Cancel</button>' : '<span class="chip ' + (b.status === 'done' ? 'green' : b.status === 'cancelled' ? 'gray' : 'red') + '">' + b.status.replace('noshow', 'missed') + '</span>') + '</div>'; }
    main.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (!confirm('Cancel this appointment?')) return; C().save(d => { d.bookings.find(x => x.id === b.dataset.x).status = 'cancelled'; }); C().toast('Cancelled. The time is free for someone else now.'); C().render(); });
  }

  // ---------------------------------------------------------------- owner: day schedule
  function day(main, arg, u) {
    const d = C().data(), E = C().esc; let date = arg || C().today();
    const bs = d.bookings.filter(b => b.date === date && b.status !== 'cancelled');
    const rev = bs.reduce((s, b) => s + svc(b.service).price, 0);
    const week = d.bookings.filter(b => b.created > Date.now() - 7 * 864e5 && b.client).length;
    main.innerHTML = '<div class="row-between" style="border:0;padding:0 0 8px"><h1 style="margin:0">Schedule</h1><input type="date" id="dp" value="' + date + '" class="dpick"></div>' +
      '<div class="stats4">' + [[bs.length, 'appointments'], [C().money(rev), 'expected revenue'], [bs.filter(b => b.status === 'done').length, 'completed'], [week, 'booked online this week']].map(s => '<div class="stat"><b>' + s[0] + '</b><span>' + s[1] + '</span></div>').join('') + '</div>' +
      (openDay(date) ? '' : '<div class="card">Closed this day.</div>') +
      '<div class="cols">' + d.staff.map(s => '<div class="col"><h3>' + E(s.name) + '</h3>' + (bs.filter(b => b.staff === s.id).sort((a, b) => a.time.localeCompare(b.time)).map(b => { const sv = svc(b.service);
        return '<div class="appt ' + b.status + '"><b>' + nice(b.time) + '</b> · ' + sv.mins + 'm<br>' + E(b.clientName) + '<br><span class="muted small">' + E(sv.name) + '</span>' +
          (b.status === 'booked' ? '<div class="row-gap"><button class="btn sm ok" data-done="' + b.id + '">Done</button><button class="btn sm ghost" data-ns="' + b.id + '">No-show</button></div>' : '<div><span class="chip ' + (b.status === 'done' ? 'green' : 'red') + '">' + (b.status === 'done' ? 'done' : 'no-show') + '</span></div>') + '</div>'; }).join('') || '<p class="muted small">Free all day</p>') + '</div>').join('') + '</div>';
    main.querySelector('#dp').onchange = e => C().go('/' + e.target.value);
    const set = (id, st) => { C().save(d => { d.bookings.find(x => x.id === id).status = st; }); C().render(); };
    main.querySelectorAll('[data-done]').forEach(b => b.onclick = () => { set(b.dataset.done, 'done'); C().toast('Marked done. A thank-you and review request goes out tonight.'); });
    main.querySelectorAll('[data-ns]').forEach(b => b.onclick = () => set(b.dataset.ns, 'noshow'));
  }

  // ---------------------------------------------------------------- owner: services & staff
  function services(main) {
    const d = C().data(), E = C().esc;
    main.innerHTML = '<h1>Services &amp; team</h1><div class="card"><h3>Services</h3>' + d.services.map(s => '<div class="row-between"><span><b>' + E(s.name) + '</b><br><span class="muted small">' + s.mins + ' min</span></span><span>' + C().money(s.price) + ' <button class="btn ghost sm" data-del="' + s.id + '">Remove</button></span></div>').join('') +
      '<form class="form" id="sf" style="margin-top:12px"><label>New service<input name="n" required placeholder="e.g. Kids’ cut"></label><div class="two"><label>Minutes<select name="m"><option>30</option><option>45</option><option selected>60</option><option>90</option><option>120</option></select></label><label>Price ($)<input name="p" type="number" min="0" value="40"></label></div><button class="btn">Add service</button></form></div>' +
      '<div class="card"><h3>Team</h3>' + d.staff.map(s => '<div class="row-between"><span>' + E(s.name) + '</span></div>').join('') + '<form class="form" id="tf" style="grid-template-columns:1fr auto;margin-top:10px"><input name="n" required placeholder="Name"><button class="btn ghost">Add</button></form></div>' +
      '<div class="card"><h3>Clients</h3><p class="muted small">Clients create their own login with your business code <code>' + C().org().code + '</code> (or your website’s Book button). Each client gets a user ID and sees only their own bookings.</p>' +
      C().usersOfOrg('client').map(c => '<div class="row-between"><span>' + E(c.name) + '</span><code>' + c.id + '</code></div>').join('') + '</div>';
    main.querySelector('#sf').onsubmit = e => { e.preventDefault(); const f = e.target; C().save(d => d.services.push({ id: uid(), name: f.n.value.trim(), mins: +f.m.value, price: +f.p.value })); C().toast('Service added'); C().render(); };
    main.querySelector('#tf').onsubmit = e => { e.preventDefault(); C().save(d => d.staff.push({ id: uid(), name: e.target.n.value.trim() })); C().render(); };
    main.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (d.services.length < 2) return C().toast('Keep at least one service.'); C().save(d => { d.services = d.services.filter(s => s.id !== b.dataset.del); }); C().render(); });
  }

  window.APP = {
    id: 'book-and-go', name: 'Book & Go', logo: 'calendar', idPrefix: 'BK', orgPrefix: 'BZ', demoName: 'Copperleaf Hair Studio (demo)',
    tagline: 'Online booking for salons, studios, clinics and groomers: clients book themselves, you run the day.',
    roles: [{ key: 'owner', label: 'Business owner / staff', short: 'the owner' }, { key: 'client', label: 'Client', short: 'a client', joins: true }],
    demoUsers: [{ id: 'BK-DEMOO', name: 'Maya Torres', email: 'owner@demo', role: 'owner' }, { id: 'BK-DEMOC', name: 'Jamie Chen', email: 'jamie@demo', role: 'client' }],
    blank, seed,
    tabs(role) {
      return role === 'owner'
        ? [{ key: '', label: 'Schedule', icon: 'calendar', render: day }, { key: 'services', label: 'Services', icon: 'scissors', render: services }]
        : [{ key: '', label: 'Book', icon: 'plus', render: book }, { key: 'mine', label: 'My bookings', icon: 'list', render: mine }];
    }
  };
})();

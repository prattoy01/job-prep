// Login + Supabase sync. The existing app code runs only after the cloud data is in localStorage.
(async () => {
  const isAdminPage = document.body.dataset.page === 'admin';
  const CONTENT = { questions: 'cp_admin_q_v3', notes: 'cp_admin_notes_v3', words: 'cp_admin_words_v3' };
  const STATE = ['cp_stat_v3', 'cp_days_v3', 'cp_saved_v3', 'cp_w_mastered_v3', 'cp_w_hard_v3'];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const must = ({ data, error }) => { if (error) throw error; return data; };
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

  const gate = document.createElement('div');
  gate.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#f4f6fa;color:#141a33;display:grid;place-items:center;padding:16px;overflow:auto;font:16px/1.6 "Hind Siliguri",system-ui,sans-serif';
  document.body.appendChild(gate);
  const field = 'width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cfd5e6;border-radius:10px;margin-bottom:10px;font:inherit;background:#fff;color:#141a33';
  const primary = 'width:100%;padding:11px;border:0;border-radius:10px;background:#4338ca;color:#fff;font:inherit;font-weight:700;cursor:pointer';
  const plain = 'width:100%;padding:8px;border:0;background:none;color:#4338ca;font:inherit;cursor:pointer';
  const box = html => { gate.style.padding = '16px'; gate.style.placeItems = 'center'; gate.innerHTML = `<div style="width:100%;max-width:380px;background:#fff;border:1px solid #e4e7f2;border-radius:18px;padding:24px">${html}</div>`; };
  const problem = err => {
    box(`<b>সমস্যা হয়েছে</b><p>${esc(err.message || err)}</p><button id="retry" style="${primary}">আবার চেষ্টা করুন</button>`);
    gate.querySelector('#retry').onclick = () => location.reload();
  };
  // full-screen loader: fireflies circling a glowing light
  function loading() {
    const flies = Array.from({ length: 8 }, (_, i) => `<i style="--a:${i * 45}deg;--d:${-i * 0.2}s"><b></b></i>`).join('');
    gate.style.padding = '0';
    gate.style.placeItems = 'stretch';
    gate.innerHTML = `<style>
      .ld{min-height:100%;display:grid;place-content:center;justify-items:center;gap:22px;background:#0c2b2a;color:#fff;text-align:center;padding:24px}
      .ld-ring{position:relative;width:140px;height:140px;animation:ld-spin 4s linear infinite}
      .ld-ring i{position:absolute;inset:0;transform:rotate(var(--a))}
      .ld-ring b{position:absolute;left:65px;top:6px;width:10px;height:10px;border-radius:50%;background:#ffd166;box-shadow:0 0 14px 5px #ffd16688;animation:ld-fly 1.6s ease-in-out infinite;animation-delay:var(--d)}
      .ld-core{position:absolute;left:52px;top:52px;width:36px;height:36px;border-radius:50%;background:#f4f1d8;box-shadow:0 0 40px 12px #ffd16655;animation:ld-glow 1.6s ease-in-out infinite}
      .ld p{margin:0;font-size:17px;animation:ld-fade 1.6s ease-in-out infinite}
      .ld-slow{visibility:hidden;font-size:14px;opacity:.85;animation:ld-show 0s 15s forwards}
      .ld-slow button{margin-top:8px;padding:8px 16px;border:1px solid #ffd166;border-radius:999px;background:none;color:#ffd166;font:inherit;cursor:pointer}
      @keyframes ld-spin{to{transform:rotate(360deg)}}
      @keyframes ld-fly{50%{transform:translateY(22px) scale(.55);opacity:.45}}
      @keyframes ld-glow{50%{transform:scale(1.18)}}
      @keyframes ld-fade{50%{opacity:.5}}
      @keyframes ld-show{to{visibility:visible}}
      @media(prefers-reduced-motion:reduce){.ld *{animation:none!important}.ld-slow{animation:ld-show 0s 15s forwards!important}}
    </style>
    <div class="ld" role="status"><div style="position:relative"><div class="ld-ring">${flies}</div><div class="ld-core"></div></div>
      <p>ডেটা আনা হচ্ছে…</p>
      <div class="ld-slow">বেশি সময় লাগছে। ইন্টারনেট সংযোগ দেখুন।<br><button type="button">আবার চেষ্টা করুন</button></div></div>`;
    gate.querySelector('button').onclick = () => location.reload();
  }
  loading();
  if (!window.supabase) return problem('ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।');
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  const nightCss = `
  .jl{width:100%;min-height:100%;display:flex;flex-direction:column;background:#0c2b2a;align-self:stretch}
  .jl *{box-sizing:border-box}
  .jl-hero{position:relative;overflow:hidden;flex:1;min-height:190px;color:#fff;padding:24px 28px;display:flex;flex-direction:column;justify-content:space-between;transition:filter .5s}
  .jl-hero canvas,.jl-hero svg,.jl-moon{position:absolute;pointer-events:none}
  .jl-hero canvas{inset:0;width:100%;height:100%}
  .jl-hero svg{left:0;bottom:0;width:100%;height:34%;fill:#071b1a}
  .jl-moon{top:24px;right:36px;width:54px;height:54px;border-radius:50%;background:#f4f1d8;box-shadow:0 0 45px 10px #f4f1d844}
  .jl-brand,.jl-title{position:relative;text-shadow:0 2px 10px #0c2b2a}
  .jl-brand{font-weight:700;font-size:18px}
  .jl-title h1{margin:0;font-size:30px;line-height:1.3;font-weight:700}
  .jl-title p{margin:6px 0 0;opacity:.8;font-size:15px}
  .jl.dim .jl-hero{filter:brightness(.4)}
  .jl form{background:#fbfdfc;color:#102523;border-radius:28px 28px 0 0;padding:24px 28px 20px}
  .jl label{display:block;font-size:13px;color:#647a76;margin-bottom:10px}
  .jl input{display:block;width:100%;margin-top:4px;padding:11px 14px;border:1.5px solid #d8e3e0;border-radius:12px;background:#fff;color:#102523;font:inherit;font-size:16px;outline:none}
  .jl input:focus{border-color:#135e52;box-shadow:0 0 0 3px #135e5233}
  .jl-pw{position:relative}.jl-pw input{padding-right:70px}
  .jl button{font:inherit;cursor:pointer;border:0;background:none;color:#135e52}
  .jl button:focus-visible{outline:2px solid #135e52;outline-offset:2px}
  .jl-eye{position:absolute;right:8px;bottom:9px;font-size:13px;font-weight:700}
  .jl .jl-main{width:100%;background:#135e52;color:#fff;font-weight:700;border-radius:12px;padding:12px}
  .jl-err{color:#c2413b;font-size:14px;min-height:22px;margin:0 0 4px}
  .jl-foot{text-align:center;font-size:14px;color:#647a76;margin-top:12px}
  @media(min-width:900px){
    .jl{flex-direction:row}
    .jl-hero{padding:48px 64px}
    .jl-title h1{font-size:52px;max-width:13ch}.jl-title p{font-size:18px}
    .jl form{width:500px;border-radius:0;display:flex;flex-direction:column;justify-content:safe center;padding:32px 68px;overflow:auto}
  }`;

  function fireflies(canvas) {
    const x = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const flies = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 7, s: .3 + Math.random() * .7 }));
    const draw = t => {
      if (!canvas.isConnected) return;               // stop when the login screen is gone
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      x.clearRect(0, 0, w, h);
      flies.forEach(f => {
        x.globalAlpha = .25 + .75 * Math.abs(Math.sin(t / 1100 * f.s + f.p));
        x.shadowColor = x.fillStyle = '#ffd166'; x.shadowBlur = 12;
        x.beginPath();
        x.arc(f.x * w + Math.sin(t / 2600 * f.s + f.p) * 26, f.y * h + Math.cos(t / 3100 * f.s + f.p) * 22, 1.2 + f.s * 1.6, 0, 7);
        x.fill();
      });
      if (!still) requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  function login(signup = false, msg = '') {
    const password = (name, label, auto) => `<div class="jl-pw"><label>${label}<input name="${name}" type="password" minlength="8" autocomplete="${auto}" required></label><button type="button" class="jl-eye">দেখুন</button></div>`;
    gate.style.padding = '0';
    gate.style.placeItems = 'stretch';
    gate.innerHTML = `<style>${nightCss}</style><div class="jl">
      <div class="jl-hero"><canvas aria-hidden="true"></canvas><div class="jl-moon"></div>
        <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100V62q14-22 28-4 6-40 26-30 16 6 14 34 16-14 30 8 20 10 40 9t44 7q30 8 60 3t58-8q8-30 26-26 8-30 30-22 20 10 14 36 18-6 30 14V100Z"/></svg>
        <div class="jl-brand">চাকরি প্রস্তুতি</div>
        <div class="jl-title"><h1>${isAdminPage ? 'অ্যাডমিন প্যানেল' : signup ? 'আজ থেকেই শুরু করুন' : 'আবার স্বাগতম'}</h1><p>সরকারি ও ব্যাংক জবের বিনামূল্যের প্রস্তুতি</p></div>
      </div>
      <form>
        ${signup ? '<label>আপনার নাম<input name="name" autocomplete="name" required></label>' : ''}
        <label>ইমেইল<input name="email" type="email" autocomplete="email" required></label>
        ${password('password', signup ? 'পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)' : 'পাসওয়ার্ড', signup ? 'new-password' : 'current-password')}
        ${signup ? password('confirm', 'পাসওয়ার্ড আবার লিখুন', 'new-password') : ''}
        <p class="jl-err" role="alert">${esc(msg)}</p>
        <button class="jl-main">${signup ? 'অ্যাকাউন্ট খুলুন' : 'লগইন করুন'}</button>
        <div class="jl-foot">${signup ? 'আগে থেকে অ্যাকাউন্ট আছে?' : 'নতুন এখানে?'} <button type="button" id="swap">${signup ? 'লগইন করুন' : 'অ্যাকাউন্ট খুলুন'}</button></div>
      </form></div>`;
    const root = gate.querySelector('.jl'), form = gate.querySelector('form'), error = gate.querySelector('.jl-err');
    fireflies(gate.querySelector('canvas'));
    // the night dims while a hidden password is being typed
    const lights = () => { const a = document.activeElement; root.classList.toggle('dim', !!a && a.type === 'password' && a.value !== ''); };
    ['input', 'focusin', 'focusout'].forEach(n => form.addEventListener(n, () => setTimeout(lights)));
    gate.querySelectorAll('.jl-eye').forEach(b => b.onclick = () => {
      const i = b.parentElement.querySelector('input'), show = i.type === 'password';
      i.type = show ? 'text' : 'password'; b.textContent = show ? 'লুকান' : 'দেখুন'; lights();
    });
    gate.querySelector('#swap').onclick = () => login(!signup);
    form.onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(form), email = f.get('email').trim(), pass = f.get('password');
      if (signup && pass !== f.get('confirm')) { error.textContent = 'দুই পাসওয়ার্ড মিলছে না।'; return; }
      const submit = form.querySelector('.jl-main'); submit.disabled = true;
      try {
        const { data, error: failed } = signup
          ? await sb.auth.signUp({ email, password: pass, options: { data: { name: f.get('name').trim() } } })
          : await sb.auth.signInWithPassword({ email, password: pass });
        if (failed) { error.textContent = failed.message; submit.disabled = false; return; }  // keep what was typed
        if (!data.session) return login(false, 'ইমেইলের লিংকে ক্লিক করে তারপর লগইন করুন।');
        location.reload();
      } catch (err) { problem(err); }
    };
  }

  // ---- student progress: saved locally at once, sent to the cloud shortly after
  let user, timer;
  async function pushState() {
    clearTimeout(timer);
    const data = Object.fromEntries(STATE.map(k => [k, read(k)]).filter(([, v]) => v !== null));
    const stamp = localStorage.getItem('cp_dirty');
    const { error } = await sb.from('user_state').upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
    if (!error && localStorage.getItem('cp_dirty') === stamp) localStorage.removeItem('cp_dirty');
  }
  window.cloudSaveState = key => {
    if (!STATE.includes(key)) return;
    localStorage.setItem('cp_dirty', String(Date.now()));
    clearTimeout(timer); timer = setTimeout(pushState, 800);
  };
  async function syncState() {
    const owner = localStorage.getItem('cp_owner');
    const row = must(await sb.from('user_state').select('data').eq('user_id', user.id).maybeSingle());
    if (owner === user.id && localStorage.getItem('cp_dirty')) return pushState();   // unsent work from last time
    if (!row && !owner) { localStorage.setItem('cp_owner', user.id); return pushState(); } // keep progress made before login existed
    STATE.forEach(k => row?.data?.[k] !== undefined ? localStorage.setItem(k, JSON.stringify(row.data[k])) : localStorage.removeItem(k));
    localStorage.removeItem('cp_dirty');
    localStorage.setItem('cp_owner', user.id);
  }

  // ---- shared content (questions, notes, words): admin writes, everyone reads
  let version = 0, queue = Promise.resolve();
  async function pullContent() {
    const row = must(await sb.from('content').select('data,version').eq('id', 1).single());
    version = row.version;
    for (const [name, key] of Object.entries(CONTENT)) {
      if (row.data[name] !== undefined) localStorage.setItem(key, JSON.stringify(row.data[name]));
      else if (!isAdminPage) localStorage.removeItem(key);
    }
  }
  window.cloudSaveContent = payload => {
    const data = JSON.parse(JSON.stringify(payload));
    queue = queue.then(async () => {
      const { data: next, error } = await sb.rpc('publish_content', { payload: data, base_version: version });
      if (error) alert('অনলাইনে সেভ হয়নি: ' + error.message + '\nআগে ব্যাকআপ ডাউনলোড করুন, তারপর পেজ রিলোড করুন।');
      else version = next;
    });
    return queue;
  };

  function accountBar(profile) {
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;right:12px;bottom:84px;z-index:60;display:flex;gap:6px';
    const btn = (label, fn) => {
      const b = document.createElement('button');
      b.textContent = label; b.onclick = fn;
      b.style.cssText = 'padding:7px 12px;border-radius:999px;border:1px solid #cfd5e6;background:#fff;color:#141a33;font-size:13px;cursor:pointer;box-shadow:0 4px 14px #0002';
      bar.appendChild(b);
    };
    if (isAdminPage) {
      btn('👥 স্টুডেন্ট', showStudents);
      btn('☁️ অনলাইনে প্রকাশ', async () => { await window.cloudSaveContent(getFullBackupPayload()); alert('প্রকাশের কাজ শেষ। কোনো ত্রুটি না দেখালে স্টুডেন্টরা রিলোড করলেই পাবে।'); });
    }
    const logout = async () => {
      if (!isAdminPage && localStorage.getItem('cp_dirty')) await pushState();
      await sb.auth.signOut();
      if (!isAdminPage && !localStorage.getItem('cp_dirty')) [...STATE, 'cp_owner'].forEach(k => localStorage.removeItem(k));
      location.reload();
    };
    if (isAdminPage) { btn('লগআউট', logout); document.body.appendChild(bar); return; }
    // student page: logout sits in the header; the admin link is only for admins
    const adminLink = document.querySelector('header a[href="/admin"]');
    if (adminLink && profile.role !== 'admin') adminLink.remove();
    const out = document.createElement('button');
    out.id = 'logoutBtn'; out.type = 'button'; out.textContent = 'লগআউট';
    out.className = 'h-9 px-3 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-bold whitespace-nowrap';
    out.onclick = logout;
    document.getElementById('themeIcon').closest('button').after(out);
  }
  async function showStudents() {
    try {
      const list = must(await sb.rpc('student_stats'));
      const d = document.createElement('dialog');
      d.style.cssText = 'margin:auto;max-width:min(720px,94vw);max-height:85vh;overflow:auto;border:0;border-radius:16px;padding:18px;background:#fff;color:#141a33';
      d.innerHTML = `<b>স্টুডেন্ট: ${list.length} জন</b><table style="border-collapse:collapse;margin:10px 0;font-size:14px"><tr>${['নাম','ইমেইল','উত্তর','সঠিকতা','শেষ অনুশীলন'].map(h => `<th style="text-align:left;padding:6px">${h}</th>`).join('')}</tr>${list.map(s => `<tr>${[s.name, s.email, s.answered, (s.answered ? Math.round(s.correct / s.answered * 100) : 0) + '%', s.last_day || ''].map(v => `<td style="padding:6px;border-top:1px solid #e4e7f2">${esc(v)}</td>`).join('')}</tr>`).join('')}</table><form method="dialog"><button style="${primary}">বন্ধ করুন</button></form>`;
      d.onclose = () => d.remove();
      document.body.appendChild(d); d.showModal();
    } catch (err) { alert(err.message); }
  }

  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return login();
    user = session.user;
    const profile = must(await sb.from('profiles').select('role').eq('id', user.id).single());
    if (isAdminPage && profile.role !== 'admin') {
      box(`<b>আপনার অ্যাডমিন অনুমতি নেই</b><p><a href="index.html">স্টুডেন্ট অ্যাপে যান</a></p><button id="out" style="${plain}">অন্য অ্যাকাউন্টে লগইন</button>`);
      gate.querySelector('#out').onclick = async () => { await sb.auth.signOut(); location.reload(); };
      return;
    }
    await Promise.all([pullContent(), isAdminPage ? null : syncState()]);   // fetch both at once
    const run = document.createElement('script');       // start the original app
    run.textContent = document.getElementById('app-code').textContent;
    document.body.appendChild(run);
    gate.remove();
    accountBar(profile);
    document.addEventListener('visibilitychange', () => { if (document.hidden && !isAdminPage && localStorage.getItem('cp_dirty')) pushState(); });
  } catch (err) { problem(err); }
})();

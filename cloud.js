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
  const box = html => { gate.innerHTML = `<div style="width:100%;max-width:380px;background:#fff;border:1px solid #e4e7f2;border-radius:18px;padding:24px">${html}</div>`; };
  const problem = err => {
    box(`<b>সমস্যা হয়েছে</b><p>${esc(err.message || err)}</p><button id="retry" style="${primary}">আবার চেষ্টা করুন</button>`);
    gate.querySelector('#retry').onclick = () => location.reload();
  };
  if (!window.supabase) return problem('ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।');
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  function login(signup = false, msg = '') {
    box(`<form><h2 style="margin:0 0 4px">চাকরি প্রস্তুতি</h2><p style="margin:0 0 14px;color:#646c87">${isAdminPage ? 'অ্যাডমিন লগইন' : signup ? 'নতুন অ্যাকাউন্ট' : 'লগইন করুন'}</p>
      ${signup ? `<input name="name" placeholder="আপনার নাম" required style="${field}">` : ''}
      <input name="email" type="email" placeholder="ইমেইল" autocomplete="email" required style="${field}">
      <input name="password" type="password" placeholder="পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)" minlength="8" required style="${field}">
      <p role="alert" style="color:#c2372f;margin:0 0 8px;font-size:14px">${esc(msg)}</p>
      <button style="${primary}">${signup ? 'অ্যাকাউন্ট খুলুন' : 'লগইন'}</button>
      <button type="button" id="swap" style="${plain}">${signup ? 'আগে থেকে অ্যাকাউন্ট আছে' : 'নতুন অ্যাকাউন্ট খুলুন'}</button></form>`);
    gate.querySelector('#swap').onclick = () => login(!signup);
    gate.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target), email = f.get('email').trim(), password = f.get('password');
      try {
        const { data, error } = signup
          ? await sb.auth.signUp({ email, password, options: { data: { name: f.get('name').trim() } } })
          : await sb.auth.signInWithPassword({ email, password });
        if (error) return login(signup, error.message);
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
    box('<p style="margin:0">ডেটা আনা হচ্ছে…</p>');
    const profile = must(await sb.from('profiles').select('role').eq('id', user.id).single());
    if (isAdminPage && profile.role !== 'admin') {
      box(`<b>আপনার অ্যাডমিন অনুমতি নেই</b><p><a href="index.html">স্টুডেন্ট অ্যাপে যান</a></p><button id="out" style="${plain}">অন্য অ্যাকাউন্টে লগইন</button>`);
      gate.querySelector('#out').onclick = async () => { await sb.auth.signOut(); location.reload(); };
      return;
    }
    await pullContent();
    if (!isAdminPage) await syncState();
    const run = document.createElement('script');       // start the original app
    run.textContent = document.getElementById('app-code').textContent;
    document.body.appendChild(run);
    gate.remove();
    accountBar(profile);
    document.addEventListener('visibilitychange', () => { if (document.hidden && !isAdminPage && localStorage.getItem('cp_dirty')) pushState(); });
  } catch (err) { problem(err); }
})();

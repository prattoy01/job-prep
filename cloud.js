// Login + Supabase sync with Shikhor animated auth UI.
// The existing app code runs only after cloud data is in localStorage.
(async () => {
  const isAdminPage = document.body.dataset.page === 'admin';
  const CONTENT = { questions: 'cp_admin_q_v3', notes: 'cp_admin_notes_v3', words: 'cp_admin_words_v3' };
  const STATE = ['cp_stat_v3', 'cp_days_v3', 'cp_saved_v3', 'cp_w_mastered_v3', 'cp_w_hard_v3'];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const must = ({ data, error }) => { if (error) throw error; return data; };
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

  // Brand & UI SVGs (matching Shikhor reference design)
  const PEAK_SVG = `<svg viewBox="0 0 36 36" fill="none"><path d="M18 7L29 26.5H23.2L18 17.2L12.8 26.5H7L18 7Z" fill="currentColor"/><path d="M18 20.5L21.6 26.5H14.4L18 20.5Z" fill="#818cf8"/></svg>`;
  const PEAK_EMBLEM_SVG = `<svg viewBox="0 0 36 36" fill="none"><path d="M18 6L30 27H23.5L18 17.4L12.5 27H6L18 6Z" fill="currentColor"/><path d="M18 20.8L21.8 27H14.2L18 20.8Z" fill="#ffffff"/></svg>`;
  const ICO_MAIL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>`;
  const ICO_LOCK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>`;
  const ICO_USER = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>`;
  const ICO_SHIELD = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>`;
  const ICO_EYE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>`;
  const ICO_BACK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>`;
  const VERIFIED_BADGE = `<svg class="sk-anim-badge" width="112" height="112" viewBox="0 0 120 120" fill="none" style="filter:drop-shadow(0 12px 24px rgba(91,91,246,.32))"><defs><linearGradient id="skVerifiedGrad" x1="15" y1="15" x2="105" y2="105" gradientUnits="userSpaceOnUse"><stop stop-color="#8b5cf6"/><stop offset="1" stop-color="#5b5bf6"/></linearGradient></defs><path d="M60 8C66 8 70.5 14.5 76 16.3C81.7 18.2 89.2 15.8 93.7 19.6C98.2 23.4 97.6 31.2 100.8 36.2C104 41.2 111.5 44.3 112.5 50.2C113.5 56.1 108 61.8 107.1 67.7C106.2 73.6 110.2 80.5 107.2 85.7C104.2 90.9 96.4 91.8 92 96C87.6 100.2 86.2 108 80.5 110C74.8 112 68.5 107.2 62.5 107.2C56.5 107.2 50.2 112 44.5 110C38.8 108 37.4 100.2 33 96C28.6 91.8 20.8 90.9 17.8 85.7C14.8 80.5 18.8 73.6 17.9 67.7C17 61.8 11.5 56.1 12.5 50.2C13.5 44.3 21 41.2 24.2 36.2C27.4 31.2 26.8 23.4 31.3 19.6C35.8 15.8 43.3 18.2 49 16.3C54.5 14.5 54 8 60 8Z" fill="url(#skVerifiedGrad)"/><path class="sk-anim-check" d="M40 61L53.5 74.5L81 47" stroke="white" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // Self-contained scoped CSS for the Shikhor UI — removed automatically when gate.remove() runs
  const shikhorCss = `
    #shikhorGate{position:fixed;inset:0;z-index:9999;overflow-y:auto;-webkit-tap-highlight-color:transparent;
      font:15px/1.5 'Inter','Hind Siliguri',system-ui,-apple-system,sans-serif;color:#0f172a;
      background:radial-gradient(circle at 18% 20%,rgba(99,102,241,.22),transparent 45%),
                 radial-gradient(circle at 82% 80%,rgba(139,92,246,.20),transparent 45%),#0b0d1f;}
    #shikhorGate *{box-sizing:border-box}
    #shikhorGate svg{display:block;flex-shrink:0}
    #shikhorGate button,#shikhorGate input{font-family:inherit}
    #shikhorGate .sk-hide{display:none!important}

    /* Splash / Loader */
    .sk-splash{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px;
      background:linear-gradient(155deg,#2737c9 0%,#4e5bf6 48%,#6d5dfc 100%);color:#fff;transition:opacity .45s ease,transform .45s ease}
    .sk-splash-row{display:flex;align-items:center;gap:14px}
    .sk-splash-logo{width:64px;height:64px;border-radius:9999px;background:#fff;color:#4e5bf6;display:flex;align-items:center;justify-content:center;
      box-shadow:0 22px 48px rgba(15,23,42,.3);animation:skSplashPop .65s cubic-bezier(.34,1.56,.64,1) forwards}
    .sk-splash-logo svg{width:36px;height:36px}
    .sk-splash-text{opacity:0;max-width:0;overflow:hidden;white-space:nowrap;animation:skSplashText .55s cubic-bezier(.22,1,.36,1) .45s forwards}
    .sk-splash-name{font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1}
    .sk-splash-sub{font-size:11px;color:rgba(224,231,255,.88);font-weight:500;margin-top:5px}
    .sk-splash-status{font-size:12.5px;color:rgba(224,231,255,.82);font-weight:500;letter-spacing:.01em;margin:0;animation:skPulse 1.6s ease-in-out infinite}
    .sk-slow{visibility:hidden;text-align:center;font-size:13px;color:rgba(255,255,255,.9);animation:skShowSlow 0s 15s forwards}
    .sk-slow button{margin-top:10px;padding:8px 18px;border-radius:9999px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.12);color:#fff;font-size:13px;font-weight:600;cursor:pointer}

    /* Desktop Split Wrapper */
    .sk-stage{min-height:100%;width:100%;display:flex;align-items:center;justify-content:center;padding:0}
    .sk-wrap{width:100%;max-width:1160px;display:flex;align-items:center;justify-content:center;gap:40px}

    /* Left Showcase Panel (Desktop) */
    .sk-showcase{display:none;position:relative;flex:1;min-height:700px;border-radius:36px;border:1px solid rgba(255,255,255,.1);
      background:rgba(16,19,43,.85);overflow:hidden;padding:48px;flex-direction:column;justify-content:space-between;
      box-shadow:0 28px 60px rgba(0,0,0,.42)}
    .sk-glow{position:absolute;top:50%;left:50%;width:360px;height:360px;margin:-180px 0 0 -180px;border-radius:9999px;
      background:rgba(99,102,241,.22);filter:blur(64px);pointer-events:none;animation:skGlow 6s ease-in-out infinite}
    .sk-brand-top{position:relative;z-index:2;display:flex;align-items:center;gap:12px}
    .sk-brand-circle{width:36px;height:36px;border-radius:9999px;background:#fff;color:#4e5bf6;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,.18)}
    .sk-brand-circle svg{width:20px;height:20px}
    .sk-brand-label{color:#fff;font-weight:700;font-size:18px;letter-spacing:-.02em}
    .sk-showcase-mid{position:relative;z-index:2;display:flex;flex-direction:column;align-items:flex-start;gap:28px;margin:auto 0;padding:32px 0}
    .sk-emblem-ring{position:relative;width:112px;height:112px;display:flex;align-items:center;justify-content:center}
    .sk-emblem-ring::before{content:'';position:absolute;inset:0;border-radius:9999px;border:1px solid rgba(129,140,248,.22)}
    .sk-emblem-ring::after{content:'';position:absolute;inset:-12px;border-radius:9999px;border:1px solid rgba(129,140,248,.11)}
    .sk-emblem{width:80px;height:80px;border-radius:24px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);
      backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:center;color:#a5b4fc;
      box-shadow:0 20px 38px rgba(0,0,0,.32);animation:skFloat 4.8s ease-in-out infinite}
    .sk-emblem svg{width:40px;height:40px}
    .sk-showcase-h2{margin:0;font-size:38px;font-weight:800;color:#fff;line-height:1.18;letter-spacing:-.025em}
    .sk-grad-text{background:linear-gradient(90deg,#a5b4fc,#7dd3fc);-webkit-background-clip:text;background-clip:text;color:transparent}
    .sk-showcase-p{margin:12px 0 0;font-size:15px;color:rgba(224,231,255,.72);line-height:1.65;max-width:420px}
    .sk-features{position:relative;z-index:2;display:flex;flex-wrap:wrap;gap:10px 24px;padding-top:20px;border-top:1px solid rgba(255,255,255,.1);
      font-size:12.5px;font-weight:500;color:rgba(199,210,254,.82)}
    .sk-feat{display:inline-flex;align-items:center;gap:8px}
    .sk-dot{width:6px;height:6px;border-radius:9999px}

    /* Card Shell */
    .sk-shell{position:relative;width:100%;min-height:100vh;background:#fff;overflow:hidden;display:flex;flex-direction:column;flex-shrink:0}

    /* Dynamic Ribbon Header */
    .sk-header{position:relative;overflow:hidden;padding:38px 28px 44px;color:#fff;flex-shrink:0;
      transition:background .55s cubic-bezier(.22,1,.36,1)}
    .sk-header-login{background:linear-gradient(155deg,#10122c 0%,#171a42 52%,#242663 100%)}
    .sk-header-signup{background:linear-gradient(155deg,#3c4ff7 0%,#5865f2 55%,#7367f0 100%)}
    .sk-ribbon{position:absolute;border-radius:9999px;pointer-events:none;transition:all .65s cubic-bezier(.22,1,.36,1)}
    .sk-r1{width:340px;height:74px;right:-95px;top:-10px;transform:rotate(-32deg);filter:blur(2px);
      background:linear-gradient(90deg,rgba(99,102,241,.05),rgba(129,140,248,.55),rgba(167,139,250,.2))}
    .sk-r2{width:360px;height:62px;right:-70px;top:82px;transform:rotate(-32deg);
      background:linear-gradient(90deg,rgba(91,91,246,.08),rgba(114,124,255,.42),rgba(167,139,250,.12))}
    .sk-r3{width:240px;height:52px;left:-70px;bottom:-16px;transform:rotate(-32deg);
      background:linear-gradient(90deg,rgba(99,102,241,.25),rgba(129,140,248,.06))}
    .sk-header-signup .sk-r1{transform:rotate(-22deg) translate(-18px,14px);
      background:linear-gradient(90deg,rgba(255,255,255,.04),rgba(255,255,255,.22),rgba(255,255,255,.04))}
    .sk-header-signup .sk-r2{transform:rotate(-22deg) translate(-10px,18px);
      background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.16),rgba(255,255,255,.03))}
    .sk-hbrand{position:relative;z-index:2;display:inline-flex;align-items:center;gap:10px;margin-bottom:26px}
    .sk-hbrand-ico{width:32px;height:32px;border-radius:9999px;background:#fff;color:#4e5bf6;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.15)}
    .sk-hbrand-ico svg{width:17px;height:17px}
    .sk-hbrand span{font-weight:700;font-size:18px;letter-spacing:-.02em}
    .sk-hback{position:relative;z-index:2;display:inline-flex;align-items:center;gap:6px;background:none;border:0;padding:0;margin-bottom:20px;
      color:rgba(255,255,255,.92);font-size:14px;font-weight:500;cursor:pointer;transition:color .15s}
    .sk-hback:hover{color:#fff}
    .sk-hback svg{width:16px;height:16px}
    .sk-htext{position:relative;z-index:2}
    .sk-htext h1{margin:0;font-size:31px;font-weight:700;letter-spacing:-.025em;line-height:1.14;color:#fff}
    .sk-htext p{margin:8px 0 0;font-size:13.5px;color:rgba(224,231,255,.82);font-weight:500}

    /* Rounded White Sheet */
    .sk-sheet{flex:1;background:#fff;margin-top:-20px;border-radius:28px 28px 0 0;padding:24px 28px 24px;
      position:relative;z-index:3;display:flex;flex-direction:column;justify-content:space-between}
    .sk-notice{margin-bottom:16px;padding:10px 14px;border-radius:12px;font-size:12.5px;font-weight:600;line-height:1.45;animation:skFadeUp .35s cubic-bezier(.22,1,.36,1)}
    .sk-notice-err{background:#fff1f2;color:#e11d48;border:1px solid #fecdd3}
    .sk-notice-ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}

    /* Inputs & Buttons */
    .sk-stack{display:flex;flex-direction:column;gap:12px}
    .sk-field{display:flex;align-items:center;gap:12px;height:52px;padding:0 16px;border-radius:16px;
      border:1px solid #e2e8f0;background:rgba(248,250,252,.78);transition:border-color .2s,box-shadow .2s}
    .sk-field.compact{height:48px}
    .sk-field:focus-within{border-color:#5b5bf6;box-shadow:0 0 0 3.5px rgba(91,91,246,.14);background:#fff}
    .sk-field-ico{width:19px;height:19px;color:#94a3b8}
    .sk-field input{width:100%;border:0;background:transparent;font-size:14.5px;color:#0f172a;outline:none;padding:0}
    .sk-field input::placeholder{color:#94a3b8}
    .sk-eye{background:none;border:0;padding:4px;color:#94a3b8;cursor:pointer;border-radius:8px;transition:color .15s}
    .sk-eye:hover{color:#475569}
    .sk-eye.on{color:#5b5bf6}
    .sk-eye svg{width:17px;height:17px}
    .sk-forgot-row{display:flex;justify-content:flex-end;margin:-2px 0 2px}
    .sk-link{background:none;border:0;padding:0;font-size:12.5px;font-weight:600;color:#5b5bf6;cursor:pointer;transition:color .15s}
    .sk-link:hover{color:#4338ca}
    .sk-cta{width:100%;height:52px;border:0;border-radius:16px;color:#fff;font-size:15px;font-weight:600;cursor:pointer;
      display:flex;align-items:center;justify-content:center;gap:8px;
      background:linear-gradient(135deg,#5758f6 0%,#6b63ff 100%);
      box-shadow:0 10px 24px -8px rgba(91,91,246,.55);transition:transform .15s,box-shadow .2s,filter .2s}
    .sk-cta:hover{filter:brightness(1.04);box-shadow:0 14px 28px -8px rgba(91,91,246,.65)}
    .sk-cta:active{transform:scale(.985)}
    .sk-cta:disabled{opacity:.8;cursor:default}
    .sk-spin{width:20px;height:20px;border-radius:9999px;border:2.5px solid rgba(255,255,255,.35);border-top-color:#fff;animation:skSpin .7s linear infinite}

    /* Social Section */
    .sk-social-wrap{margin-top:22px}
    .sk-divider{display:flex;align-items:center;gap:12px;font-size:12px;font-weight:500;color:#94a3b8;margin-bottom:14px}
    .sk-divider span.line{flex:1;height:1px;background:#e2e8f0}
    .sk-social-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
    .sk-social-btn{height:48px;border-radius:16px;border:1px solid #e2e8f0;background:#fff;display:flex;align-items:center;justify-content:center;
      cursor:pointer;transition:transform .16s,border-color .16s,background-color .16s}
    .sk-social-btn:hover{border-color:#c7d2fe;background:#f8fafc;transform:translateY(-2px)}
    .sk-social-btn:active{transform:scale(.95)}
    .sk-social-btn svg{width:20px;height:20px}
    .sk-bottom{padding-top:22px;text-align:center;font-size:13.5px;color:#64748b}
    .sk-bottom button{margin-left:4px;font-size:13.5px}

    /* OTP / Recovery View */
    .sk-otp-view{flex:1;display:flex;flex-direction:column;justify-content:space-between;background:#fff;padding:34px 28px 28px;overflow-y:auto}
    .sk-otp-back{display:inline-flex;align-items:center;gap:6px;background:none;border:0;padding:0;font-size:14px;font-weight:500;color:#475569;cursor:pointer}
    .sk-otp-back:hover{color:#0f172a}
    .sk-otp-back svg{width:16px;height:16px}
    .sk-otp-center{margin-top:28px;text-align:center;display:flex;flex-direction:column;align-items:center}
    .sk-envelope{position:relative;width:80px;height:64px;border-radius:18px;margin-bottom:24px;
      background:linear-gradient(135deg,#5b5bf6 0%,#7c65f7 100%);box-shadow:0 12px 26px rgba(91,91,246,.28);
      display:flex;align-items:center;justify-content:center;color:#fff}
    .sk-envelope svg{width:38px;height:38px}
    .sk-envelope::after{content:'';position:absolute;top:-6px;right:-6px;width:16px;height:16px;border-radius:9999px;background:#fff;border:3px solid #5b5bf6}
    .sk-otp-center h2{margin:0;font-size:25px;font-weight:700;color:#0f172a;letter-spacing:-.02em}
    .sk-otp-sub{margin:8px 0 0;font-size:13.5px;color:#64748b;line-height:1.55;max-width:300px}
    .sk-otp-sub strong{color:#334155;font-weight:600;word-break:break-all}
    .sk-otp-stage{width:100%;margin-top:26px}
    .sk-otp-row{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;width:100%}
    .sk-otp-box{width:100%;height:54px;text-align:center;font-size:20px;font-weight:700;color:#0f172a;background:#f8fafc;
      border:1.5px solid #e2e8f0;border-radius:14px;outline:none;transition:border-color .15s,box-shadow .15s;opacity:0;
      animation:skOtpPop .42s cubic-bezier(.34,1.56,.64,1) forwards}
    .sk-otp-box:focus{border-color:#5b5bf6;box-shadow:0 0 0 3px rgba(91,91,246,.14);background:#fff}
    .sk-otp-box.err{border-color:#fb7185;color:#e11d48}
    .sk-otp-resend{margin-top:18px;font-size:13px;font-weight:600;color:#5b5bf6;background:none;border:0;cursor:pointer}
    .sk-otp-resend:disabled{color:#94a3b8;cursor:default}

    /* 6-Petal Checking Wheel */
    .sk-petals{position:relative;width:120px;height:120px;margin:40px auto 12px;animation:skSpin 1.35s linear infinite}
    .sk-petal{position:absolute;top:50%;left:50%;width:18px;height:36px;margin:-18px 0 0 -9px;border-radius:9999px;
      background:linear-gradient(180deg,#9b6bff 0%,#6d5dfc 100%);animation:skPetalPulse 1.1s ease-in-out infinite;animation-delay:var(--d)}

    /* Status / Error Card */
    .sk-card-center{min-height:100%;display:flex;align-items:center;justify-content:center;padding:24px}
    .sk-card{width:100%;max-width:390px;background:#fff;border-radius:28px;padding:30px 26px;text-align:center;
      box-shadow:0 28px 60px rgba(0,0,0,.42)}
    .sk-card-ico{width:60px;height:60px;margin:0 auto 16px;border-radius:18px;background:#eef2ff;color:#5b5bf6;display:flex;align-items:center;justify-content:center}
    .sk-card-ico svg{width:32px;height:32px}
    .sk-card h2{margin:0;font-size:20px;font-weight:700;color:#0f172a}
    .sk-card p{margin:8px 0 20px;font-size:13.5px;color:#64748b;line-height:1.55}
    .sk-btn-ghost{width:100%;height:46px;margin-top:10px;border-radius:14px;border:1px solid #e2e8f0;background:#fff;color:#475569;font-size:14px;font-weight:600;cursor:pointer}
    .sk-btn-ghost:hover{background:#f8fafc}
    .sk-card a.sk-cta{text-decoration:none}

    /* Animations */
    .sk-anim-in{animation:skFadeUp .42s cubic-bezier(.22,1,.36,1) forwards}
    .sk-anim-shake{animation:skShake .45s cubic-bezier(.36,.07,.19,.97) both}
    .sk-anim-badge{animation:skBadgeBounce .65s cubic-bezier(.34,1.56,.64,1) forwards}
    .sk-anim-check{stroke-dasharray:60;stroke-dashoffset:60;animation:skCheckDraw .45s ease-out .25s forwards}
    @keyframes skSplashPop{0%{opacity:0;transform:scale(.45) rotate(-18deg)}65%{opacity:1;transform:scale(1.08) rotate(4deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
    @keyframes skSplashText{0%{opacity:0;max-width:0;transform:translateX(-10px)}100%{opacity:1;max-width:220px;transform:translateX(0)}}
    @keyframes skPulse{50%{opacity:.5}}
    @keyframes skShowSlow{to{visibility:visible}}
    @keyframes skFadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    @keyframes skOtpPop{0%{opacity:0;transform:translateY(20px) scale(.85)}70%{opacity:1;transform:translateY(-3px) scale(1.03)}100%{opacity:1;transform:translateY(0) scale(1)}}
    @keyframes skShake{0%,100%{transform:translateX(0)}18%{transform:translateX(-9px)}36%{transform:translateX(8px)}54%{transform:translateX(-6px)}72%{transform:translateX(5px)}88%{transform:translateX(-2px)}}
    @keyframes skSpin{to{transform:rotate(360deg)}}
    @keyframes skPetalPulse{0%,100%{transform:rotate(var(--a)) translateY(-36px) scaleY(1);opacity:.92}50%{transform:rotate(var(--a)) translateY(-42px) scaleY(1.12);opacity:1}}
    @keyframes skBadgeBounce{0%{opacity:0;transform:scale(.35) rotate(-25deg)}60%{opacity:1;transform:scale(1.12) rotate(6deg)}80%{transform:scale(.95) rotate(-2deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
    @keyframes skCheckDraw{to{stroke-dashoffset:0}}
    @keyframes skFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
    @keyframes skGlow{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:.55;transform:scale(1.06)}}

    /* Responsive Desktop Split */
    @media(min-width:640px){
      .sk-stage{padding:24px}
      .sk-shell{max-width:410px;min-height:min(760px,calc(100vh - 48px));max-height:840px;border-radius:40px;box-shadow:0 28px 60px rgba(0,0,0,.5)}
    }
    @media(min-width:1024px){
      .sk-stage{padding:32px}
      .sk-wrap{justify-content:space-between;gap:48px}
      .sk-showcase{display:flex}
    }
    @media(prefers-reduced-motion:reduce){
      #shikhorGate *{animation:none!important;transition:none!important}
      .sk-splash-text,.sk-otp-box{opacity:1!important;max-width:none!important}
      .sk-anim-check{stroke-dashoffset:0!important}
      .sk-slow{animation:skShowSlow 0s 15s forwards!important}
    }
  `;

  const gate = document.createElement('div');
  gate.id = 'shikhorGate';
  const styleEl = document.createElement('style');
  styleEl.textContent = shikhorCss;
  gate.appendChild(styleEl);
  const root = document.createElement('div');
  root.style.cssText = 'min-height:100%;width:100%';
  gate.appendChild(root);
  document.body.appendChild(gate);

  let toastTimer;
  const notify = (msg, isError = false) => {
    let el = document.getElementById('cloudToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cloudToast';
      el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10001;max-width:min(92vw,420px);padding:10px 16px;border-radius:12px;font:600 13px/1.45 "Inter","Hind Siliguri",system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.3);text-align:center;white-space:pre-line';
      document.body.appendChild(el);
    }
    el.setAttribute('role', isError ? 'alert' : 'status');
    el.style.background = isError ? '#b91c1c' : '#0f172a';
    el.style.color = '#ffffff';
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = 'none'; }, isError ? 5000 : 3200);
  };

  function loading(label = 'ডেটা আনা হচ্ছে…') {
    root.innerHTML = `
      <div class="sk-splash" role="status">
        <div class="sk-splash-row">
          <div class="sk-splash-logo">${PEAK_SVG}</div>
          <div class="sk-splash-text">
            <div class="sk-splash-name">Shikhor</div>
            <div class="sk-splash-sub">শিখরে পৌঁছানোর প্রস্তুতি</div>
          </div>
        </div>
        <p class="sk-splash-status">${esc(label)}</p>
        <div class="sk-slow">বেশি সময় লাগছে। ইন্টারনেট সংযোগ দেখুন।<br><button type="button" id="skSlowRetry">আবার চেষ্টা করুন</button></div>
      </div>`;
    root.querySelector('#skSlowRetry').onclick = () => location.reload();
  }

  function problem(err) {
    const msg = typeof err === 'string' ? err : (err?.message || 'অজানা ত্রুটি হয়েছে।');
    root.innerHTML = `
      <div class="sk-card-center">
        <div class="sk-card sk-anim-in">
          <div class="sk-card-ico">${PEAK_SVG}</div>
          <h2>সমস্যা হয়েছে</h2>
          <p>${esc(msg)}</p>
          <button id="skRetry" type="button" class="sk-cta">আবার চেষ্টা করুন</button>
        </div>
      </div>`;
    root.querySelector('#skRetry').onclick = () => location.reload();
  }

  function desktopWrapper(shellHtml) {
    const desc = isAdminPage
      ? 'অ্যাডমিন প্যানেল — প্রশ্ন ব্যাংক, টপিক নোট, শব্দ ও স্টুডেন্ট অগ্রগতি পরিচালনা করুন এক জায়গায়।'
      : 'BCS, ব্যাংক ও সরকারি চাকরির গোছানো প্রস্তুতি — একদম সহজ ও পরিচ্ছন্ন একটি জায়গায়।';
    return `
      <div class="sk-stage">
        <div class="sk-wrap">
          <section class="sk-showcase">
            <div class="sk-glow"></div>
            <div class="sk-brand-top">
              <div class="sk-brand-circle">${PEAK_SVG}</div>
              <span class="sk-brand-label">Shikhor</span>
            </div>
            <div class="sk-showcase-mid">
              <div class="sk-emblem-ring"><div class="sk-emblem">${PEAK_EMBLEM_SVG}</div></div>
              <div>
                <h2 class="sk-showcase-h2">${isAdminPage ? 'Manage smarter,<br><span class="sk-grad-text">teach better.</span>' : 'Prepare smarter,<br><span class="sk-grad-text">reach the peak.</span>'}</h2>
                <p class="sk-showcase-p">${esc(desc)}</p>
              </div>
            </div>
            <div class="sk-features">
              <span class="sk-feat"><span class="sk-dot" style="background:#818cf8"></span>Topic Notes</span>
              <span class="sk-feat"><span class="sk-dot" style="background:#38bdf8"></span>Spelling Practice</span>
              <span class="sk-feat"><span class="sk-dot" style="background:#34d399"></span>Timed Mock Tests</span>
            </div>
          </section>
          <div class="sk-shell">${shellHtml}</div>
        </div>
      </div>`;
  }

  const socialButtonsHtml = `
    <div class="sk-social-wrap">
      <div class="sk-divider"><span class="line"></span><span>or continue with</span><span class="line"></span></div>
      <div class="sk-social-grid">
        <button type="button" class="sk-social-btn" data-provider="Google" aria-label="Continue with Google">
          <svg viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5.04c1.73 0 3.29.6 4.52 1.77l3.38-3.38C17.85 1.52 15.18.4 12 .4 7.36.4 3.35 3.06 1.4 6.95l3.94 3.06C6.28 7.18 8.9 5.04 12 5.04z"/><path fill="#4285F4" d="M23.64 12.27c0-.85-.08-1.67-.22-2.46H12v4.65h6.52a5.57 5.57 0 01-2.42 3.66l3.72 2.89c2.18-2.01 3.82-4.96 3.82-8.74z"/><path fill="#FBBC05" d="M5.34 14.01A6.97 6.97 0 014.96 12c0-.7.12-1.38.34-2.01L1.36 6.93A11.57 11.57 0 00.4 12c0 1.87.45 3.63 1.24 5.2l3.7-3.19z"/><path fill="#34A853" d="M12 23.6c3.18 0 5.85-1.05 7.82-2.85l-3.72-2.89c-1.05.71-2.4 1.13-4.1 1.13-3.1 0-5.72-2.14-6.66-5.01l-3.7 3.19C3.58 20.99 7.46 23.6 12 23.6z"/></svg>
        </button>
        <button type="button" class="sk-social-btn" data-provider="Facebook" aria-label="Continue with Facebook">
          <svg viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>
        </button>
        <button type="button" class="sk-social-btn" data-provider="Apple" aria-label="Continue with Apple" style="color:#0f172a">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.05.62-2.71 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.07-.52 2.71-1.3z"/></svg>
        </button>
        <button type="button" class="sk-social-btn" data-provider="Discord" aria-label="Continue with Discord" style="color:#5865F2">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>
        </button>
        <button type="button" class="sk-social-btn" data-provider="TikTok" aria-label="Continue with TikTok" style="color:#0f172a">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.74a4.85 4.85 0 0 1-1.01-.05z"/></svg>
        </button>
      </div>
    </div>`;

  loading();
  if (!window.supabase) return problem('ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।');
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  let resendInterval = null;
  function clearResend() { clearInterval(resendInterval); resendInterval = null; }

  function bindEyeButtons(container) {
    container.querySelectorAll('.sk-eye').forEach(btn => {
      btn.onclick = () => {
        const input = btn.parentElement.querySelector('input');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.classList.toggle('on', show);
      };
    });
  }

  function setLoading(btn, on, idleText) {
    btn.disabled = on;
    btn.innerHTML = on ? '<span class="sk-spin"></span>' : `<span>${esc(idleText)}</span>`;
  }

  function showAuth(initialMode = 'login', initialMsg = '', isError = true) {
    clearResend();
    let mode = initialMode;

    const shellHtml = `
      <div id="skAuthView" style="display:flex;flex-direction:column;flex:1;overflow-y:auto;background:#fff">
        <header id="skHeader" class="sk-header ${mode === 'signup' ? 'sk-header-signup' : 'sk-header-login'}">
          <span class="sk-ribbon sk-r1"></span>
          <span class="sk-ribbon sk-r2"></span>
          <span class="sk-ribbon sk-r3"></span>

          <div id="skHBrand" class="sk-hbrand ${mode === 'signup' ? 'sk-hide' : ''}">
            <div class="sk-hbrand-ico">${PEAK_SVG}</div>
            <span>Shikhor</span>
          </div>

          <button id="skHBack" type="button" class="sk-hback ${mode === 'signup' ? '' : 'sk-hide'}">
            ${ICO_BACK}<span>Back</span>
          </button>

          <div id="skHText" class="sk-htext sk-anim-in">
            <h1 id="skHTitle">${mode === 'signup' ? 'Create<br>Something<br>New' : (isAdminPage ? 'Admin Panel' : 'Welcome Back')}</h1>
            <p id="skHSub" class="${mode === 'signup' ? 'sk-hide' : ''}">${isAdminPage ? 'Sign in to manage questions & notes.' : 'Continue your BCS, Bank & Job prep.'}</p>
          </div>
        </header>

        <div class="sk-sheet">
          <div>
            <div id="skNotice" class="sk-notice ${initialMsg ? (isError ? 'sk-notice-err' : 'sk-notice-ok') : 'sk-hide'}" role="alert">${esc(initialMsg)}</div>

            <form id="skLoginForm" class="sk-stack ${mode === 'signup' ? 'sk-hide' : ''}" novalidate>
              <div class="sk-field">
                <span class="sk-field-ico">${ICO_MAIL}</span>
                <input id="skLoginEmail" type="email" autocomplete="email" placeholder="Email" required>
              </div>
              <div class="sk-field">
                <span class="sk-field-ico">${ICO_LOCK}</span>
                <input id="skLoginPass" type="password" autocomplete="current-password" placeholder="Password" required>
                <button type="button" class="sk-eye" aria-label="Toggle password visibility">${ICO_EYE}</button>
              </div>
              <div class="sk-forgot-row">
                <button type="button" id="skForgotBtn" class="sk-link">Forgot password?</button>
              </div>
              <button type="submit" id="skLoginSubmit" class="sk-cta"><span>Log in</span></button>
            </form>

            <form id="skSignupForm" class="sk-stack ${mode === 'signup' ? '' : 'sk-hide'}" novalidate>
              <div class="sk-field compact">
                <span class="sk-field-ico">${ICO_USER}</span>
                <input id="skSignupName" type="text" autocomplete="name" placeholder="Full name" required>
              </div>
              <div class="sk-field compact">
                <span class="sk-field-ico">${ICO_MAIL}</span>
                <input id="skSignupEmail" type="email" autocomplete="email" placeholder="Email" required>
              </div>
              <div class="sk-field compact">
                <span class="sk-field-ico">${ICO_LOCK}</span>
                <input id="skSignupPass" type="password" autocomplete="new-password" placeholder="Password (min 8 characters)" minlength="8" required>
                <button type="button" class="sk-eye" aria-label="Toggle password visibility">${ICO_EYE}</button>
              </div>
              <div class="sk-field compact">
                <span class="sk-field-ico">${ICO_SHIELD}</span>
                <input id="skSignupConfirm" type="password" autocomplete="new-password" placeholder="Confirm password" minlength="8" required>
                <button type="button" class="sk-eye" aria-label="Toggle password visibility">${ICO_EYE}</button>
              </div>
              <button type="submit" id="skSignupSubmit" class="sk-cta" style="margin-top:4px;height:50px"><span>Create account</span></button>
            </form>

            ${socialButtonsHtml}
          </div>

          <div class="sk-bottom">
            <span id="skSwitchText">${mode === 'signup' ? 'Already have an account?' : 'New here?'}</span>
            <button type="button" id="skSwitchBtn" class="sk-link">${mode === 'signup' ? 'Log in' : 'Sign up'}</button>
          </div>
        </div>
      </div>

      <div id="skOtpView" class="sk-otp-view sk-hide"></div>
    `;

    root.innerHTML = desktopWrapper(shellHtml);

    const header = root.querySelector('#skHeader');
    const hBrand = root.querySelector('#skHBrand');
    const hBack = root.querySelector('#skHBack');
    const hText = root.querySelector('#skHText');
    const hTitle = root.querySelector('#skHTitle');
    const hSub = root.querySelector('#skHSub');
    const notice = root.querySelector('#skNotice');
    const loginForm = root.querySelector('#skLoginForm');
    const signupForm = root.querySelector('#skSignupForm');
    const switchText = root.querySelector('#skSwitchText');
    const switchBtn = root.querySelector('#skSwitchBtn');

    const setNotice = (msg, err = true) => {
      if (!msg) { notice.className = 'sk-notice sk-hide'; return; }
      notice.textContent = msg;
      notice.className = `sk-notice ${err ? 'sk-notice-err' : 'sk-notice-ok'}`;
    };

    const setMode = next => {
      mode = next;
      setNotice('');
      hText.classList.remove('sk-anim-in');
      void hText.offsetWidth;
      hText.classList.add('sk-anim-in');
      if (mode === 'signup') {
        header.classList.remove('sk-header-login');
        header.classList.add('sk-header-signup');
        hBrand.classList.add('sk-hide');
        hBack.classList.remove('sk-hide');
        hTitle.innerHTML = 'Create<br>Something<br>New';
        hSub.classList.add('sk-hide');
        loginForm.classList.add('sk-hide');
        signupForm.classList.remove('sk-hide');
        switchText.textContent = 'Already have an account?';
        switchBtn.textContent = 'Log in';
      } else {
        header.classList.remove('sk-header-signup');
        header.classList.add('sk-header-login');
        hBrand.classList.remove('sk-hide');
        hBack.classList.add('sk-hide');
        hTitle.textContent = isAdminPage ? 'Admin Panel' : 'Welcome Back';
        hSub.classList.remove('sk-hide');
        signupForm.classList.add('sk-hide');
        loginForm.classList.remove('sk-hide');
        switchText.textContent = 'New here?';
        switchBtn.textContent = 'Sign up';
      }
    };

    hBack.onclick = () => setMode('login');
    switchBtn.onclick = () => setMode(mode === 'login' ? 'signup' : 'login');
    bindEyeButtons(root);

    root.querySelectorAll('.sk-social-btn').forEach(btn => {
      btn.onclick = () => {
        const provider = btn.dataset.provider;
        notify(`${provider} sign-in requires OAuth setup in Supabase — please use email.`, false);
      };
    });

    loginForm.onsubmit = async e => {
      e.preventDefault();
      setNotice('');
      const email = root.querySelector('#skLoginEmail').value.trim();
      const pass = root.querySelector('#skLoginPass').value;
      if (!email || !email.includes('@')) return setNotice('Please enter a valid email address.');
      if (!pass) return setNotice('Please enter your password.');

      const btn = root.querySelector('#skLoginSubmit');
      setLoading(btn, true, 'Log in');
      try {
        const { error: failed } = await sb.auth.signInWithPassword({ email, password: pass });
        if (failed) { setNotice(failed.message); setLoading(btn, false, 'Log in'); return; }
        location.reload();
      } catch (err) {
        problem(err);
      }
    };

    signupForm.onsubmit = async e => {
      e.preventDefault();
      setNotice('');
      const name = root.querySelector('#skSignupName').value.trim();
      const email = root.querySelector('#skSignupEmail').value.trim();
      const pass = root.querySelector('#skSignupPass').value;
      const confirm = root.querySelector('#skSignupConfirm').value;
      if (!name) return setNotice('Please enter your full name.');
      if (!email || !email.includes('@')) return setNotice('Please enter a valid email address.');
      if (pass.length < 8) return setNotice('Password must be at least 8 characters.');
      if (pass !== confirm) return setNotice('Passwords do not match.');

      const btn = root.querySelector('#skSignupSubmit');
      setLoading(btn, true, 'Create account');
      try {
        const { data, error: failed } = await sb.auth.signUp({
          email, password: pass, options: { data: { name } }
        });
        if (failed) { setNotice(failed.message); setLoading(btn, false, 'Create account'); return; }
        if (!data.session) {
          setMode('login');
          setNotice('ইমেইলের লিংকে ক্লিক করে তারপর লগইন করুন।', false);
          return;
        }
        location.reload();
      } catch (err) {
        problem(err);
      }
    };

    root.querySelector('#skForgotBtn').onclick = () => {
      const typed = root.querySelector('#skLoginEmail').value.trim();
      openForgotView(typed);
    };
  }

  function openForgotView(prefillEmail = '') {
    clearResend();
    const authView = root.querySelector('#skAuthView');
    const otpView = root.querySelector('#skOtpView');
    authView.classList.add('sk-hide');
    otpView.classList.remove('sk-hide');

    const backToAuth = () => {
      clearResend();
      otpView.classList.add('sk-hide');
      authView.classList.remove('sk-hide');
    };

    const renderEmailStep = (emailVal = '', errMsg = '') => {
      otpView.innerHTML = `
        <div>
          <button type="button" class="sk-otp-back" id="skOtpBack">${ICO_BACK}<span>Back</span></button>
          <div class="sk-otp-center sk-anim-in">
            <div class="sk-envelope">${ICO_MAIL}</div>
            <h2>Reset password</h2>
            <p class="sk-otp-sub">Enter your email address to receive a recovery code or link from Supabase.</p>
            <div class="sk-otp-stage">
              <div id="skForgotNotice" class="sk-notice ${errMsg ? 'sk-notice-err' : 'sk-hide'}" role="alert">${esc(errMsg)}</div>
              <form id="skForgotForm" class="sk-stack" novalidate>
                <div class="sk-field">
                  <span class="sk-field-ico">${ICO_MAIL}</span>
                  <input id="skResetEmail" type="email" autocomplete="email" placeholder="Email" value="${esc(emailVal)}" required>
                </div>
                <button type="submit" id="skSendResetBtn" class="sk-cta"><span>Send recovery email</span></button>
              </form>
            </div>
          </div>
        </div>
        <div></div>`;
      otpView.querySelector('#skOtpBack').onclick = backToAuth;
      otpView.querySelector('#skForgotForm').onsubmit = async e => {
        e.preventDefault();
        const email = otpView.querySelector('#skResetEmail').value.trim();
        const n = otpView.querySelector('#skForgotNotice');
        if (!email || !email.includes('@')) {
          n.textContent = 'Please enter a valid email address.';
          n.className = 'sk-notice sk-notice-err';
          return;
        }
        const btn = otpView.querySelector('#skSendResetBtn');
        setLoading(btn, true, 'Send recovery email');
        try {
          const { error } = await sb.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + window.location.pathname
          });
          if (error) {
            n.textContent = error.message;
            n.className = 'sk-notice sk-notice-err';
            setLoading(btn, false, 'Send recovery email');
            return;
          }
          renderOtpVerifyStep(email);
        } catch (err) {
          n.textContent = err?.message || 'Could not send reset email.';
          n.className = 'sk-notice sk-notice-err';
          setLoading(btn, false, 'Send recovery email');
        }
      };
    };

    const renderOtpVerifyStep = (email, isErr = false, errText = '') => {
      clearResend();
      const petals = Array.from({ length: 6 }, (_, i) => `<span class="sk-petal" style="--a:${i * 60}deg;--d:${(-i * 0.18).toFixed(2)}s"></span>`).join('');
      const boxes = Array.from({ length: 6 }, (_, i) => `<input type="text" inputmode="numeric" maxlength="1" aria-label="Digit ${i + 1}" style="animation-delay:${(0.03 + i * 0.05).toFixed(2)}s" class="sk-otp-box${isErr ? ' err' : ''}">`).join('');
      otpView.innerHTML = `
        <div>
          <button type="button" class="sk-otp-back" id="skOtpBack">${ICO_BACK}<span>Back</span></button>
          <div class="sk-otp-center">
            <div class="sk-envelope">${ICO_MAIL}</div>
            <h2 id="skOtpTitle">${isErr ? "Let's try again" : 'Check your email'}</h2>
            <p class="sk-otp-sub" id="skOtpSub">${isErr ? `<span style="color:#e11d48;font-weight:600">${esc(errText || "That code isn't right.")}</span>` : `We sent a recovery email to<br><strong>${esc(email)}</strong><br><span style="font-size:12px;color:#94a3b8">Open the link in your email, or enter the 6-digit code below.</span>`}</p>
            <div id="skOtpInputStage" class="sk-otp-stage">
              <div id="skOtpBoxRow" class="sk-otp-row ${isErr ? 'sk-anim-shake' : ''}">${boxes}</div>
              <button type="button" id="skResendBtn" class="sk-otp-resend" disabled>Resend code in <span id="skResendTimer">30</span>s</button>
            </div>
            <div id="skOtpCheckingStage" class="sk-hide"><div class="sk-petals" aria-label="Checking code">${petals}</div></div>
            <div id="skOtpVerifiedStage" class="sk-hide" style="margin-top:28px">${VERIFIED_BADGE}</div>
          </div>
        </div>
        <button type="button" id="skOtpDoneBtn" class="sk-cta">Back to log in</button>`;

      otpView.querySelector('#skOtpBack').onclick = backToAuth;
      otpView.querySelector('#skOtpDoneBtn').onclick = backToAuth;

      let secs = 30;
      const resendBtn = otpView.querySelector('#skResendBtn');
      resendInterval = setInterval(() => {
        secs--;
        const sp = otpView.querySelector('#skResendTimer');
        if (sp) sp.textContent = String(secs);
        if (secs <= 0) {
          clearResend();
          resendBtn.disabled = false;
          resendBtn.textContent = 'Resend email';
        }
      }, 1000);
      resendBtn.onclick = async () => {
        resendBtn.disabled = true;
        try {
          const { error } = await sb.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + window.location.pathname
          });
          if (error) { notify(error.message, true); resendBtn.disabled = false; return; }
          notify('Recovery email sent again!');
          renderOtpVerifyStep(email, false);
        } catch (err) {
          notify(err?.message || 'Could not resend email.', true);
          resendBtn.disabled = false;
        }
      };

      const otpBoxes = [...otpView.querySelectorAll('.sk-otp-box')];
      let locked = false;
      const verifyCode = async code => {
        if (locked) return;
        locked = true;
        clearResend();
        otpView.querySelector('#skOtpInputStage').classList.add('sk-hide');
        otpView.querySelector('#skOtpCheckingStage').classList.remove('sk-hide');
        otpView.querySelector('#skOtpTitle').textContent = 'Checking your code';
        otpView.querySelector('#skOtpSub').textContent = '';
        try {
          const { error } = await sb.auth.verifyOtp({ email, token: code, type: 'recovery' });
          if (error) {
            renderOtpVerifyStep(email, true, error.message);
            return;
          }
          showSetNewPassword();
        } catch (err) {
          renderOtpVerifyStep(email, true, err?.message || "That code isn't right.");
        }
      };

      otpBoxes.forEach((box, idx) => {
        box.addEventListener('focus', () => box.select());
        box.addEventListener('input', e => {
          if (locked) return;
          otpBoxes.forEach(b => b.classList.remove('err'));
          const val = e.target.value.replace(/\D/g, '');
          e.target.value = val ? val[val.length - 1] : '';
          if (e.target.value && idx < otpBoxes.length - 1) otpBoxes[idx + 1].focus();
          const full = otpBoxes.map(b => b.value).join('');
          if (full.length === 6) verifyCode(full);
        });
        box.addEventListener('keydown', e => {
          if (locked) return;
          if (e.key === 'Backspace' && !box.value && idx > 0) {
            otpBoxes[idx - 1].value = '';
            otpBoxes[idx - 1].focus();
          }
        });
        box.addEventListener('paste', e => {
          e.preventDefault();
          if (locked) return;
          const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
          pasted.split('').forEach((ch, i) => { if (otpBoxes[i]) otpBoxes[i].value = ch; });
          if (pasted.length === 6) verifyCode(pasted);
          else if (otpBoxes[pasted.length]) otpBoxes[pasted.length].focus();
        });
      });
      setTimeout(() => otpBoxes[0]?.focus(), 180);
    };

    renderEmailStep(prefillEmail);
  }

  let inRecoveryView = false;
  function showSetNewPassword() {
    if (inRecoveryView || !gate.isConnected) return;
    inRecoveryView = true;
    clearResend();
    const shellHtml = `
      <div class="sk-otp-view">
        <div>
          <div class="sk-otp-center sk-anim-in">
            <div style="margin-bottom:20px">${VERIFIED_BADGE}</div>
            <h2>Set new password</h2>
            <p class="sk-otp-sub">You're verified. Choose a new password (min 8 characters).</p>
            <div class="sk-otp-stage">
              <div id="skNewPassNotice" class="sk-notice sk-hide" role="alert"></div>
              <form id="skNewPassForm" class="sk-stack" novalidate>
                <div class="sk-field">
                  <span class="sk-field-ico">${ICO_LOCK}</span>
                  <input id="skNewPass" type="password" autocomplete="new-password" placeholder="New password (min 8)" minlength="8" required>
                  <button type="button" class="sk-eye" aria-label="Toggle password visibility">${ICO_EYE}</button>
                </div>
                <div class="sk-field">
                  <span class="sk-field-ico">${ICO_SHIELD}</span>
                  <input id="skNewPassConfirm" type="password" autocomplete="new-password" placeholder="Confirm new password" minlength="8" required>
                  <button type="button" class="sk-eye" aria-label="Toggle password visibility">${ICO_EYE}</button>
                </div>
                <button type="submit" id="skNewPassBtn" class="sk-cta"><span>Update password</span></button>
              </form>
            </div>
          </div>
        </div>
        <div></div>
      </div>`;
    root.innerHTML = desktopWrapper(shellHtml);
    bindEyeButtons(root);
    root.querySelector('#skNewPassForm').onsubmit = async e => {
      e.preventDefault();
      const pass = root.querySelector('#skNewPass').value;
      const confirm = root.querySelector('#skNewPassConfirm').value;
      const n = root.querySelector('#skNewPassNotice');
      if (pass.length < 8) { n.textContent = 'Password must be at least 8 characters.'; n.className = 'sk-notice sk-notice-err'; return; }
      if (pass !== confirm) { n.textContent = 'Passwords do not match.'; n.className = 'sk-notice sk-notice-err'; return; }
      const btn = root.querySelector('#skNewPassBtn');
      setLoading(btn, true, 'Update password');
      try {
        const { error } = await sb.auth.updateUser({ password: pass });
        if (error) { n.textContent = error.message; n.className = 'sk-notice sk-notice-err'; setLoading(btn, false, 'Update password'); return; }
        notify('Password updated successfully!');
        history.replaceState(null, '', window.location.pathname);
        location.reload();
      } catch (err) {
        problem(err);
      }
    };
  }

  // ---- student progress: saved locally at once, sent to the cloud shortly after
  let user, timer;
  async function pushState() {
    clearTimeout(timer);
    if (!user) return false;
    const data = Object.fromEntries(STATE.map(k => [k, read(k)]).filter(([, v]) => v !== null));
    const stamp = localStorage.getItem('cp_dirty');
    try {
      const { error } = await sb.from('user_state').upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
      if (!error) {
        if (localStorage.getItem('cp_dirty') === stamp) localStorage.removeItem('cp_dirty');
        return true;
      }
      console.warn('Cloud state sync failed:', error.message);
      return false;
    } catch (err) {
      console.warn('Cloud state sync failed:', err?.message || err);
      return false;
    }
  }
  window.cloudSaveState = key => {
    if (!STATE.includes(key)) return;
    localStorage.setItem('cp_dirty', String(Date.now()));
    clearTimeout(timer); timer = setTimeout(pushState, 800);
  };
  async function syncState() {
    const owner = localStorage.getItem('cp_owner');
    const row = must(await sb.from('user_state').select('data').eq('user_id', user.id).maybeSingle());
    if (owner === user.id && localStorage.getItem('cp_dirty')) return pushState();
    if (!row && !owner) { localStorage.setItem('cp_owner', user.id); return pushState(); }
    STATE.forEach(k => row?.data?.[k] !== undefined ? localStorage.setItem(k, JSON.stringify(row.data[k])) : localStorage.removeItem(k));
    localStorage.removeItem('cp_dirty');
    localStorage.setItem('cp_owner', user.id);
  }

  // ---- shared content (questions, notes, words): admin writes, everyone reads
  let version = 0, queue = Promise.resolve();
  async function pullContent() {
    const row = must(await sb.from('content').select('data,version').eq('id', 1).single());
    version = row.version;
    const contentData = row.data && typeof row.data === 'object' ? row.data : {};
    for (const [name, key] of Object.entries(CONTENT)) {
      if (contentData[name] !== undefined) localStorage.setItem(key, JSON.stringify(contentData[name]));
      else if (!isAdminPage) localStorage.removeItem(key);
    }
  }
  window.cloudSaveContent = payload => {
    const data = JSON.parse(JSON.stringify(payload));
    const task = queue.then(async () => {
      try {
        const { data: next, error } = await sb.rpc('publish_content', { payload: data, base_version: version });
        if (error) {
          notify('অনলাইনে সেভ হয়নি: ' + error.message + '\nআগে ব্যাকআপ ডাউনলোড করুন, তারপর পেজ রিলোড করুন।', true);
          return { ok: false, error };
        }
        version = next;
        return { ok: true, version: next };
      } catch (err) {
        notify('অনলাইনে সেভ হয়নি: ' + (err?.message || err), true);
        return { ok: false, error: err };
      }
    });
    queue = task.then(() => undefined);
    return task;
  };

  function accountBar(profile) {
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;right:12px;bottom:84px;z-index:60;display:flex;gap:6px';
    const btn = (label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label; b.onclick = fn;
      b.style.cssText = 'padding:7px 12px;border-radius:999px;border:1px solid #cfd5e6;background:#fff;color:#141a33;font-size:13px;cursor:pointer;box-shadow:0 4px 14px #0002';
      bar.appendChild(b);
      return b;
    };
    if (isAdminPage) {
      btn('👥 স্টুডেন্ট', showStudents);
      const pubBtn = btn('☁️ অনলাইনে প্রকাশ', async () => {
        if (typeof getFullBackupPayload !== 'function') {
          notify('ব্যাকআপ ডেটা তৈরি করা যায়নি। পেজ রিলোড করে চেষ্টা করুন।', true);
          return;
        }
        pubBtn.disabled = true;
        const oldText = pubBtn.textContent;
        pubBtn.textContent = 'প্রকাশ হচ্ছে…';
        try {
          const res = await window.cloudSaveContent(getFullBackupPayload());
          if (res?.ok) {
            notify('সফলভাবে অনলাইনে প্রকাশ হয়েছে! স্টুডেন্টরা রিলোড করলেই পাবে।');
          }
        } finally {
          pubBtn.disabled = false;
          pubBtn.textContent = oldText;
        }
      });
    }
    const logout = async () => {
      try {
        if (!isAdminPage && localStorage.getItem('cp_dirty')) await pushState();
        await sb.auth.signOut();
      } catch (err) {
        notify('লগআউট করতে সমস্যা হয়েছে: ' + (err?.message || err), true);
        return;
      }
      if (!isAdminPage && !localStorage.getItem('cp_dirty')) [...STATE, 'cp_owner'].forEach(k => localStorage.removeItem(k));
      location.reload();
    };
    if (isAdminPage) { btn('লগআউট', logout); document.body.appendChild(bar); return; }
    const adminLink = document.querySelector('header a[href="/admin"]');
    if (adminLink && profile.role !== 'admin') adminLink.remove();
    const out = document.createElement('button');
    out.id = 'logoutBtn'; out.type = 'button'; out.textContent = 'লগআউট';
    out.className = 'h-9 px-3 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-bold whitespace-nowrap';
    out.onclick = logout;
    const themeBtn = document.getElementById('themeIcon')?.closest('button');
    if (themeBtn) themeBtn.after(out);
  }

  async function showStudents() {
    try {
      const list = must(await sb.rpc('student_stats')) || [];
      const d = document.createElement('dialog');
      d.style.cssText = 'margin:auto;max-width:min(760px,94vw);max-height:85vh;overflow:auto;border:0;border-radius:16px;padding:18px;background:#fff;color:#141a33;box-shadow:0 20px 50px rgba(0,0,0,.3)';
      const rows = list.length
        ? list.map(s => `<tr>${[s.name, s.email, s.answered, (s.answered ? Math.round(s.correct / s.answered * 100) : 0) + '%', s.last_day || ''].map(v => `<td style="padding:8px 10px;border-top:1px solid #e4e7f2;white-space:nowrap">${esc(v)}</td>`).join('')}</tr>`).join('')
        : '<tr><td colspan="5" style="padding:12px;text-align:center;color:#646c87">এখনও কোনো স্টুডেন্ট নেই।</td></tr>';
      d.innerHTML = `<b style="font-size:16px">স্টুডেন্ট: ${list.length} জন</b><div style="overflow-x:auto;margin:12px 0"><table style="width:100%;border-collapse:collapse;font-size:14px"><tr>${['নাম','ইমেইল','উত্তর','সঠিকতা','শেষ অনুশীলন'].map(h => `<th style="text-align:left;padding:8px 10px;white-space:nowrap;color:#646c87">${h}</th>`).join('')}</tr>${rows}</table></div><form method="dialog"><button style="width:100%;padding:11px;border:0;border-radius:12px;background:linear-gradient(135deg,#5758f6,#6b63ff);color:#fff;font:inherit;font-weight:700;cursor:pointer">বন্ধ করুন</button></form>`;
      d.onclose = () => d.remove();
      document.body.appendChild(d); d.showModal();
    } catch (err) { notify('স্টুডেন্ট তালিকা আনা যায়নি: ' + (err?.message || err), true); }
  }

  // Handle password recovery links opened from Supabase email
  const isRecoveryHash = /type=recovery/.test(window.location.hash || '');
  sb.auth.onAuthStateChange(event => {
    if (event === 'PASSWORD_RECOVERY') showSetNewPassword();
  });

  try {
    const { data: { session } } = await sb.auth.getSession();
    if (isRecoveryHash && session) return showSetNewPassword();
    if (!session) return showAuth('login');
    user = session.user;
    const profile = must(await sb.from('profiles').select('role').eq('id', user.id).maybeSingle());
    if (!profile) {
      return problem('আপনার প্রোফাইল পাওয়া যায়নি। Supabase-এ supabase/setup.sql আবার Run করুন।');
    }
    if (isAdminPage && profile.role !== 'admin') {
      root.innerHTML = `
        <div class="sk-card-center">
          <div class="sk-card sk-anim-in">
            <div class="sk-card-ico">${ICO_SHIELD}</div>
            <h2>আপনার অ্যাডমিন অনুমতি নেই</h2>
            <p>এই প্যানেলটি শুধুমাত্র অ্যাডমিনদের জন্য সংরক্ষিত।</p>
            <a href="/" class="sk-cta">স্টুডেন্ট অ্যাপে যান</a>
            <button id="skOut" type="button" class="sk-btn-ghost">অন্য অ্যাকাউন্টে লগইন</button>
          </div>
        </div>`;
      root.querySelector('#skOut').onclick = async () => { await sb.auth.signOut(); location.reload(); };
      return;
    }
    await Promise.all([pullContent(), isAdminPage ? null : syncState()]);
    const run = document.createElement('script');
    run.textContent = document.getElementById('app-code').textContent;
    document.body.appendChild(run);
    gate.remove();
    accountBar(profile);
    document.addEventListener('visibilitychange', () => { if (document.hidden && !isAdminPage && localStorage.getItem('cp_dirty')) pushState(); });
  } catch (err) { problem(err); }
})();

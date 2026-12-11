/**
 * Halaman remote untuk browser HP (dilayani oleh RemoteControlServer).
 * Semua teks dari state dimasukkan lewat textContent, bukan innerHTML, agar nama file
 * atau nama slot tidak bisa menyisipkan script.
 * Catatan: ini String.raw — jangan pakai backtick atau "${" di dalamnya.
 */
export const REMOTE_HTML = String.raw`<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no" />
<meta name="theme-color" content="#0f1a18" />
<title>MIMBAR Remote</title>
<style>
  :root {
    color-scheme: dark;
    --bg: #0d1716;
    --card: rgba(255, 255, 255, 0.055);
    --card-strong: rgba(255, 255, 255, 0.09);
    --line: rgba(255, 255, 255, 0.1);
    --text: #f2f5f4;
    --muted: #93a7a2;
    --accent: #5fa596;
    --accent-strong: #4c7c73;
    --accent-soft: rgba(95, 165, 150, 0.18);
    --danger: #ef4444;
    --warn: #f59e0b;
    --ice: #38bdf8;
    --radius: 20px;
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  [hidden] { display: none !important; }
  html, body { margin: 0; height: 100%; }
  body {
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    background:
      radial-gradient(1200px 600px at 10% -10%, rgba(95, 165, 150, 0.28), transparent 60%),
      radial-gradient(900px 500px at 110% 10%, rgba(56, 189, 248, 0.08), transparent 60%),
      var(--bg);
    background-attachment: fixed;
    color: var(--text);
    -webkit-font-smoothing: antialiased;
    overscroll-behavior: none;
    user-select: none;
  }
  button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; }
  .app { max-width: 560px; margin: 0 auto; padding: 0 16px calc(96px + env(safe-area-inset-bottom)); }

  /* Header */
  header {
    position: sticky; top: 0; z-index: 20;
    margin: 0 -16px; padding: calc(12px + env(safe-area-inset-top)) 16px 12px;
    background: linear-gradient(var(--bg) 70%, transparent);
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
  }
  .brand { display: flex; align-items: center; gap: 10px; }
  .logo {
    width: 38px; height: 38px; border-radius: 12px;
    background: linear-gradient(135deg, var(--accent), var(--accent-strong));
    display: grid; place-items: center; box-shadow: 0 8px 24px rgba(76, 124, 115, 0.45);
  }
  .brand h1 { margin: 0; font-size: 17px; letter-spacing: 0.12em; }
  .pill {
    display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: var(--muted);
  }
  .dot { width: 8px; height: 8px; border-radius: 99px; background: var(--muted); }
  .dot.ok { background: #34d399; box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.6); animation: ping 2s infinite; }
  .dot.wait { background: var(--warn); animation: blink 1s infinite; }
  .dot.bad { background: var(--danger); }
  @keyframes ping { 70% { box-shadow: 0 0 0 7px rgba(52, 211, 153, 0); } 100% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0); } }
  @keyframes blink { 50% { opacity: 0.35; } }
  .out-btn {
    padding: 9px 14px; border-radius: 99px; font-size: 13px; font-weight: 700;
    background: var(--card-strong); border: 1px solid var(--line);
    display: inline-flex; align-items: center; gap: 7px; transition: transform 0.15s;
  }
  .out-btn.live { background: linear-gradient(135deg, var(--accent), var(--accent-strong)); border-color: transparent; }
  .out-btn.live::before { content: ''; width: 7px; height: 7px; border-radius: 99px; background: #fff; animation: blink 1.4s infinite; }

  /* Tombol darurat */
  .emergency { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 4px 0 16px; }
  .em-btn {
    height: 64px; border-radius: 18px; font-weight: 800; font-size: 15px; letter-spacing: 0.08em;
    background: var(--card); border: 1px solid var(--line);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    transition: transform 0.12s, background 0.2s, box-shadow 0.2s;
  }
  .em-btn small { font-size: 10px; font-weight: 600; letter-spacing: 0.02em; color: var(--muted); }
  .em-btn.blank.on { background: var(--danger); border-color: transparent; box-shadow: 0 10px 30px rgba(239, 68, 68, 0.45); }
  .em-btn.freeze.on { background: var(--ice); color: #082f49; border-color: transparent; box-shadow: 0 10px 30px rgba(56, 189, 248, 0.4); }
  .em-btn.on small { color: inherit; opacity: 0.85; }
  .em-btn.on { animation: glow 1.6s ease-in-out infinite; }
  @keyframes glow { 50% { filter: brightness(1.15); } }

  /* Kartu */
  .section-title { font-size: 12px; font-weight: 700; color: var(--muted); letter-spacing: 0.08em; text-transform: uppercase; margin: 18px 4px 8px; }
  .card {
    background: var(--card); border: 1px solid var(--line); border-radius: var(--radius);
    padding: 14px; backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  }
  .card + .card { margin-top: 10px; }
  .row { display: flex; align-items: center; gap: 10px; }
  .grow { flex: 1; min-width: 0; }
  .muted { color: var(--muted); font-size: 12px; }
  .truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .press:active { transform: scale(0.96); }

  /* Segmented layout */
  .seg { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; padding: 5px; border-radius: 16px; background: var(--card); border: 1px solid var(--line); }
  .seg button { padding: 9px 4px 7px; border-radius: 12px; font-size: 10.5px; font-weight: 600; color: var(--muted); display: flex; flex-direction: column; align-items: center; gap: 5px; transition: background 0.2s, color 0.2s; }
  .seg button.on { background: var(--accent-strong); color: #fff; }
  .seg svg { width: 26px; height: 18px; display: block; }

  /* Panel materi terpilih */
  .now {
    background: linear-gradient(145deg, rgba(95, 165, 150, 0.25), rgba(255, 255, 255, 0.04));
    border: 1px solid rgba(95, 165, 150, 0.35);
  }
  .now .name { font-size: 16px; font-weight: 700; }
  .pager { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10px; margin-top: 14px; }
  .big-btn {
    height: 74px; border-radius: 18px; font-size: 28px; font-weight: 700;
    background: var(--card-strong); border: 1px solid var(--line); transition: transform 0.12s, background 0.15s;
  }
  .big-btn:active { background: var(--accent-strong); }
  .page-num { text-align: center; min-width: 74px; }
  .page-num b { display: block; font-size: 30px; line-height: 1; font-variant-numeric: tabular-nums; }
  .progress { height: 4px; border-radius: 99px; background: var(--line); margin-top: 12px; overflow: hidden; }
  .progress i { display: block; height: 100%; background: var(--accent); border-radius: inherit; transition: width 0.3s; }
  .rd-now { font-size: 16px; font-weight: 700; margin-top: 4px; }
  .rd-btns { display: grid; grid-template-columns: 1fr 2fr; gap: 8px; margin-top: 12px; }
  .rd-btns button { height: 52px; border-radius: 14px; font-weight: 700; background: var(--card-strong); border: 1px solid var(--line); }
  .rd-btns button.main { background: var(--accent-strong); border-color: transparent; }
  .rd-btns button:disabled { opacity: 0.4; }
  .wide-btn { width: 100%; height: 56px; margin-top: 12px; border-radius: 16px; font-weight: 700; font-size: 15px; background: var(--accent-strong); }

  /* Kartu slot */
  .slot { display: flex; align-items: center; gap: 12px; transition: border-color 0.2s, background 0.2s; }
  .slot.sel { border-color: rgba(95, 165, 150, 0.6); background: rgba(95, 165, 150, 0.1); }
  .num { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; font-weight: 800; background: var(--card-strong); flex-shrink: 0; }
  .slot.sel .num { background: var(--accent-strong); }
  .chip { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 99px; background: var(--card-strong); color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .chip.pdf { color: #fca5a5; } .chip.video { color: #93c5fd; } .chip.image { color: #fcd34d; }
  .switch { width: 52px; height: 30px; border-radius: 99px; background: var(--card-strong); border: 1px solid var(--line); position: relative; flex-shrink: 0; transition: background 0.2s; }
  .switch::after { content: ''; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 99px; background: #fff; transition: transform 0.22s cubic-bezier(.3,1.4,.5,1); box-shadow: 0 2px 6px rgba(0,0,0,0.3); }
  .switch.on { background: var(--accent); border-color: transparent; }
  .switch.on::after { transform: translateX(22px); }
  .switch-label { font-size: 10px; color: var(--muted); text-align: center; margin-top: 3px; }

  input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 30px; background: transparent; }
  input[type=range]::-webkit-slider-runnable-track { height: 6px; border-radius: 99px; background: linear-gradient(90deg, var(--accent) var(--p, 50%), var(--line) var(--p, 50%)); }
  input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; margin-top: -9px; border-radius: 99px; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.4); }
  input[type=range]::-moz-range-track { height: 6px; border-radius: 99px; background: var(--line); }
  input[type=range]::-moz-range-progress { height: 6px; border-radius: 99px; background: var(--accent); }
  input[type=range]::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 99px; background: #fff; }

  /* Timer */
  .ring-wrap { position: relative; width: 210px; height: 210px; margin: 6px auto 4px; }
  .ring-wrap svg { width: 100%; height: 100%; transform: rotate(-90deg); }
  .ring-bg { stroke: var(--line); }
  .ring-fg { stroke: var(--accent); stroke-linecap: round; transition: stroke-dashoffset 0.3s linear, stroke 0.3s; }
  .ring-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .ring-text b { font-size: 46px; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
  .ring-text span { font-size: 11px; color: var(--muted); }
  .warn .ring-fg { stroke: var(--warn); } .warn .ring-text b { color: var(--warn); }
  .over .ring-fg { stroke: var(--danger); } .over .ring-text b { color: var(--danger); animation: blink 1s infinite; }
  .btn-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 12px; }
  .btn {
    height: 50px; border-radius: 14px; font-size: 13px; font-weight: 700;
    background: var(--card-strong); border: 1px solid var(--line); transition: transform 0.12s, background 0.15s;
  }
  .btn.primary { background: var(--accent-strong); border-color: transparent; }
  .btn.danger { background: rgba(239, 68, 68, 0.2); color: #fca5a5; border-color: rgba(239, 68, 68, 0.35); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .chips .btn { flex: 1 1 60px; height: 44px; }
  .countdown-big { text-align: center; font-size: 54px; font-weight: 800; font-variant-numeric: tabular-nums; margin: 6px 0 2px; }
  .ticker-preview { margin-top: 10px; border-radius: 12px; overflow: hidden; background: rgba(0,0,0,0.35); border-top: 3px solid var(--accent); padding: 8px 0; }
  .ticker-preview div { display: inline-block; padding-left: 100%; white-space: nowrap; font-weight: 600; font-size: 14px; animation: scroll 12s linear infinite; }
  @keyframes scroll { to { transform: translateX(-100%); } }
  .disabled-note { font-size: 12px; color: var(--muted); padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,0.03); border: 1px dashed var(--line); }

  /* Musik */
  .player { display: flex; flex-direction: column; align-items: center; text-align: center; }
  .vinyl {
    width: 150px; height: 150px; border-radius: 50%; margin: 6px 0 14px;
    background:
      radial-gradient(circle, var(--accent) 0 17%, #111 18% 20%, transparent 21%),
      repeating-radial-gradient(circle, #1b1b1b 0 2px, #262626 3px 4px);
    box-shadow: 0 18px 40px rgba(0,0,0,0.5), inset 0 0 0 2px rgba(255,255,255,0.05);
    animation: spin 3s linear infinite; animation-play-state: paused;
  }
  .vinyl.playing { animation-play-state: running; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .transport { display: grid; grid-template-columns: 1fr 1.3fr 1fr; gap: 12px; width: 100%; margin-top: 14px; align-items: center; }
  .transport .play { height: 72px; border-radius: 99px; font-size: 26px; background: linear-gradient(135deg, var(--accent), var(--accent-strong)); box-shadow: 0 12px 30px rgba(76,124,115,0.5); }
  .transport .skip { height: 56px; border-radius: 99px; font-size: 20px; background: var(--card-strong); border: 1px solid var(--line); }
  .playlist { margin-top: 10px; }
  .track { display: flex; align-items: center; gap: 10px; padding: 10px 4px; border-bottom: 1px solid var(--line); font-size: 13px; }
  .track:last-child { border-bottom: 0; }
  .track.cur { color: var(--accent); font-weight: 700; }
  .eq { display: inline-flex; gap: 2px; align-items: flex-end; height: 12px; }
  .eq i { width: 3px; background: currentColor; animation: eq 0.9s ease-in-out infinite; }
  .eq i:nth-child(2) { animation-delay: -0.3s; } .eq i:nth-child(3) { animation-delay: -0.6s; }
  @keyframes eq { 0%, 100% { height: 3px; } 50% { height: 12px; } }

  /* Navigasi bawah */
  nav {
    position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(12px + env(safe-area-inset-bottom)); z-index: 30;
    width: min(528px, calc(100% - 24px)); display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 6px;
    border-radius: 22px; background: rgba(20, 32, 30, 0.82); border: 1px solid var(--line);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); box-shadow: 0 16px 40px rgba(0,0,0,0.45);
  }
  nav button { padding: 9px 0 7px; border-radius: 16px; font-size: 11px; font-weight: 600; color: var(--muted); display: flex; flex-direction: column; align-items: center; gap: 3px; transition: background 0.2s, color 0.2s; position: relative; }
  nav button.on { background: var(--accent-soft); color: var(--text); }
  nav svg { width: 22px; height: 22px; }
  nav .badge { position: absolute; top: 6px; right: calc(50% - 20px); width: 8px; height: 8px; border-radius: 99px; background: var(--danger); }

  .view { display: none; animation: fade 0.25s ease; }
  .view.on { display: block; }
  @keyframes fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

  .banner {
    position: fixed; inset: 0; z-index: 50; display: none; align-items: center; justify-content: center; padding: 24px;
    background: rgba(8, 14, 13, 0.82); backdrop-filter: blur(6px); text-align: center;
  }
  .banner.on { display: flex; }
  .banner .box { max-width: 320px; }
  .spinner { width: 42px; height: 42px; margin: 0 auto 14px; border-radius: 50%; border: 3px solid var(--line); border-top-color: var(--accent); animation: spin 0.9s linear infinite; }
  .toast {
    position: fixed; left: 50%; bottom: calc(96px + env(safe-area-inset-bottom)); transform: translate(-50%, 20px); z-index: 40;
    padding: 9px 16px; border-radius: 99px; font-size: 12px; font-weight: 600;
    background: rgba(255,255,255,0.95); color: #0d1716; opacity: 0; transition: opacity 0.2s, transform 0.2s; pointer-events: none;
  }
  .toast.on { opacity: 1; transform: translate(-50%, 0); }
  .empty { text-align: center; padding: 26px 10px; color: var(--muted); font-size: 13px; }
</style>
</head>
<body>
<div class="app">
  <header>
    <div class="brand">
      <div class="logo" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/></svg>
      </div>
      <div>
        <h1>MIMBAR</h1>
        <span class="pill"><i id="dot" class="dot wait"></i><span id="status">Menghubungkan…</span></span>
      </div>
    </div>
    <button id="outBtn" class="out-btn press" type="button">Output</button>
  </header>

  <div id="emergency" class="emergency" hidden>
    <button id="blankBtn" class="em-btn blank press" type="button">BLANK<small>Tutup layar</small></button>
    <button id="freezeBtn" class="em-btn freeze press" type="button">FREEZE<small>Tahan tampilan</small></button>
  </div>

  <section id="view-stage" class="view on">
    <div id="rundownWrap" hidden>
      <div class="section-title">Rundown acara</div>
      <div id="rundown" class="card"></div>
    </div>
    <div class="section-title">Tata letak</div>
    <div id="layouts" class="seg"></div>
    <div class="section-title">Materi terpilih</div>
    <div id="now" class="card now"></div>
    <div class="section-title">Semua layar</div>
    <div id="slots"></div>
  </section>

  <section id="view-show" class="view">
    <div id="showRoot"></div>
  </section>

  <section id="view-music" class="view">
    <div id="musicRoot"></div>
  </section>
</div>

<nav>
  <button type="button" data-tab="stage" class="on">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/></svg>
    Panggung
  </button>
  <button type="button" data-tab="show">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>
    Tayangan<i id="showBadge" class="badge" hidden></i>
  </button>
  <button type="button" data-tab="music">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>
    Musik
  </button>
</nav>

<div id="banner" class="banner"><div class="box"><div id="bannerSpin" class="spinner"></div><h3 id="bannerTitle" style="margin:0 0 6px">Menghubungkan ulang…</h3><p id="bannerText" class="muted">Pastikan HP dan laptop di Wi-Fi yang sama.</p></div></div>
<div id="toast" class="toast"></div>

<script>
(function () {
  'use strict';
  var token = new URLSearchParams(location.search).get('token') || '';
  var proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  var ws = null, state = null, clockOffset = 0, retries = 0, everConnected = false;
  var interacting = false, pendingRender = false, tab = 'stage';

  var $ = function (id) { return document.getElementById(id); };

  /* Membuat elemen dengan aman: teks selalu lewat textContent. */
  function h(tag, props, children) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === undefined || v === null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'html') el.innerHTML = v; /* hanya untuk SVG statis milik halaman ini */
        else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else if (k === 'style') el.style.cssText = v;
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }

  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {} }
  var toastTimer;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('on'); }, 1400);
  }
  function send(cmd, msg) {
    if (!ws || ws.readyState !== 1) { toast('Belum terhubung'); return; }
    ws.send(JSON.stringify(cmd)); buzz();
    if (msg) toast(msg);
  }
  function now() { return Date.now() + clockOffset; }
  function fmt(ms) {
    var neg = ms < 0, t = Math.ceil(Math.abs(ms) / 1000);
    var hh = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    var body = (hh ? hh + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    return (neg && t > 0 ? '-' : '') + body;
  }

  /* ---------- Koneksi dengan sambung ulang otomatis ---------- */
  function setStatus(kind, text) {
    $('dot').className = 'dot ' + kind; $('status').textContent = text;
  }
  function showBanner(on, title, text, spin) {
    $('banner').classList.toggle('on', on);
    if (title) $('bannerTitle').textContent = title;
    if (text) $('bannerText').textContent = text;
    $('bannerSpin').style.display = spin === false ? 'none' : '';
  }
  function connect() {
    setStatus('wait', retries ? 'Menyambung ulang…' : 'Menghubungkan…');
    ws = new WebSocket(proto + '//' + location.host + '/?token=' + encodeURIComponent(token));
    ws.onopen = function () { retries = 0; everConnected = true; setStatus('ok', 'Terhubung'); showBanner(false); };
    ws.onmessage = function (ev) {
      var msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.type !== 'state') return;
      if (typeof msg.serverNow === 'number') clockOffset = msg.serverNow - Date.now();
      state = msg.payload; requestRender();
    };
    ws.onclose = function () {
      retries += 1;
      setStatus('bad', 'Terputus');
      if (!everConnected && retries >= 3) {
        showBanner(true, 'Tidak bisa terhubung', 'Link ini mungkin sudah kedaluwarsa. Pindai ulang QR code di Pengaturan MIMBAR.', false);
      } else {
        showBanner(true, 'Menghubungkan ulang…', 'Pastikan HP dan laptop di Wi-Fi yang sama.', true);
      }
      setTimeout(connect, Math.min(8000, 600 * Math.pow(1.6, retries)));
    };
  }

  /* Jangan render ulang saat slider sedang digeser agar tidak "melompat". */
  function requestRender() { if (interacting) { pendingRender = true; return; } render(); }
  document.addEventListener('pointerup', function () {
    if (!interacting) return;
    interacting = false; if (pendingRender) { pendingRender = false; render(); }
  });

  function slider(value, onChange) {
    var last = 0, input = h('input', { type: 'range', min: '0', max: '100', value: String(value) });
    var paint = function () { input.style.setProperty('--p', input.value + '%'); };
    paint();
    input.addEventListener('pointerdown', function () { interacting = true; });
    input.addEventListener('input', function () {
      paint();
      var t = Date.now(); if (t - last > 80) { last = t; onChange(Number(input.value)); }
    });
    input.addEventListener('change', function () { onChange(Number(input.value)); });
    return input;
  }

  /* ---------- Tab ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('nav button'), function (b) {
    b.addEventListener('click', function () {
      tab = b.getAttribute('data-tab'); buzz(8);
      Array.prototype.forEach.call(document.querySelectorAll('nav button'), function (x) { x.classList.toggle('on', x === b); });
      ['stage', 'show', 'music'].forEach(function (id) { $('view-' + id).classList.toggle('on', id === tab); });
    });
  });

  $('outBtn').onclick = function () {
    if (!state) return;
    send({ type: state.outputOpen ? 'closeOutput' : 'openOutput' }, state.outputOpen ? 'Output ditutup' : 'Output ditampilkan');
  };
  $('blankBtn').onclick = function () { send({ type: 'toggleBlank' }); buzz(30); };
  $('freezeBtn').onclick = function () { send({ type: 'toggleFreeze' }); buzz(30); };

  var LAYOUTS = [
    { id: 'single', label: 'Tunggal', svg: '<rect x="1" y="1" width="24" height="16" rx="2.5" fill="currentColor"/>' },
    { id: 'columns', label: 'Kolom', svg: '<rect x="1" y="1" width="7" height="16" rx="1.5" fill="currentColor"/><rect x="9.5" y="1" width="7" height="16" rx="1.5" fill="currentColor"/><rect x="18" y="1" width="7" height="16" rx="1.5" fill="currentColor"/>' },
    { id: 'grid', label: 'Grid', svg: '<rect x="1" y="1" width="11" height="7.5" rx="1.5" fill="currentColor"/><rect x="14" y="1" width="11" height="7.5" rx="1.5" fill="currentColor"/><rect x="1" y="9.5" width="11" height="7.5" rx="1.5" fill="currentColor"/><rect x="14" y="9.5" width="11" height="7.5" rx="1.5" fill="currentColor"/>' },
    { id: 'spotlight', label: 'Sorot', svg: '<rect x="1" y="1" width="16" height="16" rx="2" fill="currentColor"/><rect x="18.5" y="1" width="6.5" height="7.5" rx="1.5" fill="currentColor"/><rect x="18.5" y="9.5" width="6.5" height="7.5" rx="1.5" fill="currentColor"/>' }
  ];
  var TYPE_LABEL = { pdf: 'PDF', video: 'Video', image: 'Gambar' };

  /* ---------- Render ---------- */
  function render() {
    if (!state) return;
    var s = state, st = s.showStatus || null;

    var out = $('outBtn');
    out.textContent = s.outputOpen ? 'LIVE' : 'Tampilkan';
    out.classList.toggle('live', !!s.outputOpen);

    var bf = st && st.features && st.features.blankFreeze;
    $('emergency').hidden = !bf;
    if (bf) {
      $('blankBtn').classList.toggle('on', !!st.blank);
      $('freezeBtn').classList.toggle('on', !!st.freeze);
      $('blankBtn').lastChild.textContent = st.blank ? 'Ketuk untuk buka' : 'Tutup layar';
      $('freezeBtn').lastChild.textContent = st.freeze ? 'Ketuk untuk lepas' : 'Tahan tampilan';
    }
    $('showBadge').hidden = !(st && (st.blank || st.freeze || st.countdownEndsAt || st.speaker.endsAt));

    renderRundown(s.rundown || null);
    renderStage(s); renderShow(st); renderMusic(s.audioChannel);
    tick();
  }

  function renderRundown(rd) {
    $('rundownWrap').hidden = !rd;
    if (!rd) return;
    var box = $('rundown'); box.textContent = '';
    var started = rd.index >= 0;
    box.appendChild(h('div', { class: 'muted', text: started ? 'Sesi ' + (rd.index + 1) + ' dari ' + rd.total : rd.total + ' sesi · belum dimulai' }));
    box.appendChild(h('div', { class: 'rd-now truncate', text: rd.current ? rd.current.title + (rd.current.durationMin ? ' · ' + rd.current.durationMin + ' mnt' : '') : 'Siap memulai' }));
    box.appendChild(h('div', { class: 'muted truncate', text: 'Berikutnya: ' + (rd.next ? rd.next.title : '— sesi terakhir') }));
    box.appendChild(h('div', { class: 'rd-btns' }, [
      h('button', { type: 'button', class: 'press', text: '‹', 'aria-label': 'Sesi sebelumnya', disabled: rd.index <= 0 ? 'disabled' : null, onclick: function () { send({ type: 'rundownPrevious' }, 'Kembali ke sesi sebelumnya'); buzz(20); } }),
      h('button', { type: 'button', class: 'main press', text: started ? 'Sesi berikutnya ›' : 'Mulai rundown ›', disabled: rd.next ? null : 'disabled', onclick: function () { send({ type: 'rundownNext' }, rd.next ? 'Pindah ke: ' + rd.next.title : ''); buzz(20); } })
    ]));
  }

  function renderStage(s) {
    var seg = $('layouts'); seg.textContent = '';
    LAYOUTS.forEach(function (l) {
      seg.appendChild(h('button', {
        type: 'button', class: s.layoutMode === l.id ? 'on press' : 'press',
        onclick: function () { send({ type: 'setLayoutMode', mode: l.id }, 'Tata letak: ' + l.label); }
      }, [h('span', { html: '<svg viewBox="0 0 26 18">' + l.svg + '</svg>' }), l.label]));
    });

    var sel = s.slots.filter(function (x) { return x.id === s.selectedSlotId; })[0] || s.slots[0];
    var now = $('now'); now.textContent = '';
    if (!sel) { now.appendChild(h('div', { class: 'empty', text: 'Belum ada layar.' })); }
    else {
      var media = sel.media;
      now.appendChild(h('div', { class: 'row' }, [
        h('div', { class: 'grow' }, [
          h('div', { class: 'name truncate', text: sel.name }),
          h('div', { class: 'muted truncate', text: media ? media.fileName : 'Belum ada materi' })
        ]),
        media ? h('span', { class: 'chip ' + media.type, text: TYPE_LABEL[media.type] || media.type }) : null
      ]));
      if (media && media.type === 'pdf') {
        var total = media.totalPages || 0;
        now.appendChild(h('div', { class: 'pager' }, [
          h('button', { type: 'button', class: 'big-btn press', 'aria-label': 'Halaman sebelumnya', text: '‹', onclick: function () { send({ type: 'stepPdfPage', slotId: sel.id, delta: -1 }); } }),
          h('div', { class: 'page-num' }, [h('b', { text: String(sel.page) }), h('span', { class: 'muted', text: total ? 'dari ' + total : 'halaman' })]),
          h('button', { type: 'button', class: 'big-btn press', 'aria-label': 'Halaman berikutnya', text: '›', onclick: function () { send({ type: 'stepPdfPage', slotId: sel.id, delta: 1 }); } })
        ]));
        if (total) now.appendChild(h('div', { class: 'progress' }, [h('i', { style: 'width:' + Math.round((sel.page / total) * 100) + '%' })]));
      } else if (media && media.type === 'video') {
        now.appendChild(h('button', {
          type: 'button', class: 'wide-btn press', text: sel.videoPaused ? '▶  Putar video' : '❚❚  Jeda video',
          onclick: function () { send({ type: 'toggleSlotVideo', slotId: sel.id }); }
        }));
      }
      if (media) {
        now.appendChild(h('button', {
          type: 'button', class: 'wide-btn press', style: sel.active ? 'background:rgba(255,255,255,0.09)' : '',
          text: sel.active ? 'Siagakan layar ini' : 'Tayangkan layar ini',
          onclick: function () { send({ type: 'toggleSlot', slotId: sel.id }, sel.active ? 'Disiagakan' : 'Ditayangkan'); }
        }));
      }
    }

    var root = $('slots'); root.textContent = '';
    s.slots.forEach(function (slot, i) {
      var media = slot.media;
      var card = h('div', { class: 'card slot press' + (slot.id === s.selectedSlotId ? ' sel' : '') }, [
        h('div', { class: 'num', text: String(i + 1) }),
        h('div', { class: 'grow' }, [
          h('div', { class: 'row', style: 'gap:6px' }, [
            h('strong', { class: 'truncate', text: slot.name }),
            media ? h('span', { class: 'chip ' + media.type, text: TYPE_LABEL[media.type] || media.type }) : null
          ]),
          h('div', { class: 'muted truncate', text: media ? media.fileName + (media.type === 'pdf' ? ' · hal ' + slot.page : '') : 'Kosong' })
        ]),
        h('div', null, [
          h('button', {
            type: 'button', class: 'switch' + (slot.active ? ' on' : ''), role: 'switch', 'aria-checked': slot.active ? 'true' : 'false',
            'aria-label': 'Tayangkan ' + slot.name,
            onclick: function (e) { e.stopPropagation(); send({ type: 'toggleSlot', slotId: slot.id }, slot.active ? slot.name + ' disiagakan' : slot.name + ' ditayangkan'); }
          }),
          h('div', { class: 'switch-label', text: slot.active ? 'Tayang' : 'Siaga' })
        ])
      ]);
      card.addEventListener('click', function () { send({ type: 'selectSlot', slotId: slot.id }); });
      root.appendChild(card);
      if (media && media.type === 'video' && slot.id === s.selectedSlotId) {
        var vol = h('div', { class: 'card' }, [
          h('div', { class: 'row' }, [h('span', { class: 'muted', text: 'Volume ' + slot.name }), h('span', { class: 'muted grow', style: 'text-align:right', text: slot.volume + '%' })]),
          slider(slot.volume, function (v) { send({ type: 'setSlotVolume', slotId: slot.id, volume: v }); })
        ]);
        root.appendChild(vol);
      }
    });
  }

  function featureOff(title, text) {
    return h('div', { class: 'card' }, [
      h('strong', { text: title }),
      h('div', { class: 'disabled-note', style: 'margin-top:8px', text: text })
    ]);
  }

  function renderShow(st) {
    var root = $('showRoot'); root.textContent = '';
    if (!st) { root.appendChild(h('div', { class: 'empty', text: 'Menunggu data…' })); return; }
    var off = 'Nonaktif. Aktifkan di laptop: Pengaturan → Fitur Tayangan.';

    root.appendChild(h('div', { class: 'section-title', text: 'Timer pembicara' }));
    if (!st.features.speakerTimer) root.appendChild(featureOff('Timer Pembicara', off));
    else {
      var running = st.speaker.endsAt !== null;
      var C = 2 * Math.PI * 92;
      var wrap = h('div', { class: 'ring-wrap', id: 'ring' });
      wrap.innerHTML = '<svg viewBox="0 0 210 210"><circle class="ring-bg" cx="105" cy="105" r="92" fill="none" stroke-width="12"/><circle id="ringFg" class="ring-fg" cx="105" cy="105" r="92" fill="none" stroke-width="12" stroke-dasharray="' + C + '" stroke-dashoffset="0"/></svg>';
      wrap.appendChild(h('div', { class: 'ring-text' }, [h('b', { id: 'speakerClock', text: '--:--' }), h('span', { id: 'speakerSub', text: running ? 'berjalan' : 'dijeda' })]));
      root.appendChild(h('div', { class: 'card' }, [
        wrap,
        h('div', { class: 'btn-row' }, [
          h('button', { type: 'button', class: 'btn press', text: '−1 m', onclick: function () { send({ type: 'speakerAdjust', minutes: -1 }); } }),
          h('button', { type: 'button', class: 'btn primary press', style: 'grid-column: span 2', text: running ? '❚❚ Jeda' : '▶ Mulai', onclick: function () { send({ type: running ? 'speakerPause' : 'speakerStart' }); } }),
          h('button', { type: 'button', class: 'btn press', text: '+1 m', onclick: function () { send({ type: 'speakerAdjust', minutes: 1 }); } })
        ]),
        h('button', { type: 'button', class: 'btn press', style: 'width:100%;margin-top:8px', text: 'Reset ke ' + Math.round(st.speaker.durationMs / 60000) + ' menit', onclick: function () { send({ type: 'speakerReset' }, 'Timer direset'); } })
      ]));
    }

    root.appendChild(h('div', { class: 'section-title', text: 'Hitung mundur di layar' }));
    if (!st.features.countdown) root.appendChild(featureOff('Hitung Mundur', off));
    else if (st.countdownEndsAt) {
      root.appendChild(h('div', { class: 'card' }, [
        h('div', { class: 'muted', style: 'text-align:center', text: 'Sedang tayang di output' }),
        h('div', { class: 'countdown-big', id: 'countdownClock', text: '--:--' }),
        h('div', { class: 'btn-row', style: 'grid-template-columns:1fr 1fr 1fr' }, [
          h('button', { type: 'button', class: 'btn press', text: '−1 m', onclick: function () { send({ type: 'countdownAdjust', minutes: -1 }); } }),
          h('button', { type: 'button', class: 'btn press', text: '+1 m', onclick: function () { send({ type: 'countdownAdjust', minutes: 1 }); } }),
          h('button', { type: 'button', class: 'btn danger press', text: 'Stop', onclick: function () { send({ type: 'countdownStop' }, 'Hitung mundur dihentikan'); } })
        ])
      ]));
    } else {
      root.appendChild(h('div', { class: 'card' }, [
        h('div', { class: 'muted', text: 'Ketuk durasi untuk langsung menayangkan:' }),
        h('div', { class: 'chips' }, [1, 3, 5, 10, 15].map(function (m) {
          return h('button', { type: 'button', class: 'btn press', text: m + ' mnt', onclick: function () { send({ type: 'countdownStart', minutes: m }, 'Hitung mundur ' + m + ' menit'); } });
        }))
      ]));
    }

    root.appendChild(h('div', { class: 'section-title', text: 'Teks berjalan' }));
    if (!st.features.ticker) root.appendChild(featureOff('Teks Berjalan', off));
    else {
      var hasText = !!st.tickerText;
      var on = hasText && st.tickerVisible;
      root.appendChild(h('div', { class: 'card' }, [
        h('div', { class: 'row' }, [
          h('div', { class: 'grow' }, [h('strong', { text: on ? 'Sedang tayang' : 'Tersembunyi' }), h('div', { class: 'muted', text: hasText ? 'Isi teks diubah dari laptop.' : 'Belum ada teks — isi dari laptop.' })]),
          h('button', {
            type: 'button', class: 'switch' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': 'Tayangkan teks berjalan',
            disabled: !hasText, style: hasText ? '' : 'opacity:0.4',
            onclick: function () { send({ type: 'setTickerVisible', visible: !on }, on ? 'Teks disembunyikan' : 'Teks ditayangkan'); }
          })
        ]),
        hasText ? h('div', { class: 'ticker-preview' }, [h('div', { text: st.tickerText })]) : null
      ]));
    }

    if (!st.features.blankFreeze) {
      root.appendChild(h('div', { class: 'section-title', text: 'Layar darurat' }));
      root.appendChild(featureOff('Blank & Freeze', off));
    }
  }

  function renderMusic(a) {
    var root = $('musicRoot'); root.textContent = '';
    var track = a && a.track;
    root.appendChild(h('div', { class: 'section-title', text: 'Musik latar' }));
    root.appendChild(h('div', { class: 'card player' }, [
      h('div', { class: 'vinyl' + (a && a.playing ? ' playing' : '') }),
      h('strong', { class: 'truncate', style: 'max-width:100%;font-size:16px', text: track ? track.fileName : 'Belum ada lagu' }),
      h('div', { class: 'muted', text: a && a.playlist.length ? 'Lagu ' + (a.currentTrackIndex + 1) + ' dari ' + a.playlist.length + (a.loop ? ' · ulangi' : '') : 'Pilih lagu dari laptop' }),
      h('div', { class: 'transport' }, [
        h('button', { type: 'button', class: 'skip press', 'aria-label': 'Lagu sebelumnya', text: '⏮', onclick: function () { send({ type: 'previousAudio' }); } }),
        h('button', { type: 'button', class: 'play press', 'aria-label': 'Putar atau jeda', text: a && a.playing ? '❚❚' : '▶', disabled: !track, onclick: function () { send({ type: 'toggleAudio' }); } }),
        h('button', { type: 'button', class: 'skip press', 'aria-label': 'Lagu berikutnya', text: '⏭', onclick: function () { send({ type: 'nextAudio' }); } })
      ]),
      h('div', { style: 'width:100%;margin-top:14px' }, [
        h('div', { class: 'row' }, [h('span', { class: 'muted', text: 'Volume' }), h('span', { class: 'muted grow', style: 'text-align:right', text: (a ? a.volume : 0) + '%' })]),
        slider(a ? a.volume : 80, function (v) { send({ type: 'setAudioVolume', volume: v }); })
      ])
    ]));
    if (a && a.playlist.length) {
      root.appendChild(h('div', { class: 'section-title', text: 'Playlist' }));
      root.appendChild(h('div', { class: 'card playlist' }, a.playlist.map(function (t, i) {
        var cur = i === a.currentTrackIndex;
        return h('div', { class: 'track' + (cur ? ' cur' : '') }, [
          cur && a.playing ? h('span', { class: 'eq' }, [h('i'), h('i'), h('i')]) : h('span', { class: 'muted', style: 'width:14px', text: String(i + 1) }),
          h('span', { class: 'truncate grow', text: t.fileName })
        ]);
      })));
    }
  }

  /* Detik berjalan: hanya memperbarui angka, tanpa render ulang seluruh halaman. */
  function tick() {
    var st = state && state.showStatus;
    if (!st) return;
    var clock = $('speakerClock');
    if (clock) {
      var sp = st.speaker;
      var left = sp.endsAt !== null ? sp.endsAt - now() : sp.remainingMs;
      clock.textContent = fmt(left);
      $('speakerSub').textContent = left <= 0 ? 'WAKTU HABIS' : sp.endsAt !== null ? 'berjalan' : 'dijeda';
      var ring = $('ring');
      ring.classList.toggle('over', left <= 0);
      ring.classList.toggle('warn', left > 0 && left <= 60000);
      var C = 2 * Math.PI * 92;
      var frac = sp.durationMs > 0 ? Math.max(0, Math.min(1, left / sp.durationMs)) : 0;
      $('ringFg').setAttribute('stroke-dashoffset', String(C * (1 - frac)));
    }
    var cd = $('countdownClock');
    if (cd && st.countdownEndsAt) cd.textContent = fmt(Math.max(0, st.countdownEndsAt - now()));
  }
  setInterval(tick, 250);

  /* Usahakan layar HP tidak mati selama dipakai (didukung sebagian browser). */
  function keepAwake() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () {}); } catch (e) {} }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) keepAwake(); });
  keepAwake();

  connect();
})();
</script>
</body>
</html>`

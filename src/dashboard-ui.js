const STYLES = `
:root{
  --bg:#060a15;--bg-2:#0a1022;--panel:rgba(15,23,44,.82);--panel-2:rgba(13,20,38,.72);
  --line:rgba(148,163,214,.16);--line-strong:rgba(148,163,214,.28);--text:#edf2ff;--muted:#93a4c7;
  --violet:#8b6dff;--blue:#4f8cff;--cyan:#22d3ee;--mint:#34d399;--gold:#ffc857;--rose:#fb7185;
  --radius:20px;--shadow:0 22px 60px rgba(0,0,0,.38);
  color-scheme:dark;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{
  margin:0;min-height:100vh;background:var(--bg);color:var(--text);
  font:15px/1.55 "Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,sans-serif;
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
}
body::before{
  content:"";position:fixed;inset:0;z-index:-2;pointer-events:none;
  background:
    radial-gradient(900px 520px at 8% -8%,rgba(124,92,255,.32),transparent 62%),
    radial-gradient(800px 480px at 96% 2%,rgba(34,211,238,.17),transparent 60%),
    radial-gradient(760px 420px at 70% 104%,rgba(255,200,87,.09),transparent 65%),
    linear-gradient(180deg,#070b17 0%,#080d1b 46%,#060a15 100%);
}
body::after{
  content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.3;
  background-image:linear-gradient(rgba(148,163,214,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,214,.07) 1px,transparent 1px);
  background-size:56px 56px;
  mask-image:linear-gradient(180deg,rgba(0,0,0,.85),transparent 78%);
  -webkit-mask-image:linear-gradient(180deg,rgba(0,0,0,.85),transparent 78%);
}
a{color:#b9c8ff;text-decoration:none}
a:hover{color:#fff}
h1,h2,h3,p{margin-top:0}
button,input,select{font:inherit}
button{cursor:pointer}
button:disabled{opacity:.55;cursor:wait}
code{font-family:"Cascadia Code","Consolas",monospace;font-size:.9em;color:#c7d5ff}
::selection{background:rgba(124,92,255,.45);color:#fff}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-thumb{background:rgba(148,163,214,.25);border-radius:99px;border:2px solid transparent;background-clip:padding-box}
::-webkit-scrollbar-track{background:transparent}

/* Shared brand */
.brand{display:flex;align-items:center;gap:12px;color:var(--text);text-decoration:none}
.brand-mark{
  width:42px;height:42px;border-radius:13px;display:grid;place-items:center;flex:none;
  background:linear-gradient(135deg,#8b6dff 0%,#4f8cff 55%,#22d3ee 100%);
  box-shadow:0 10px 26px rgba(79,140,255,.36),inset 0 1px 0 rgba(255,255,255,.38);
  font-weight:900;font-size:19px;letter-spacing:-.04em;color:#fff;
}
.brand-text{display:flex;flex-direction:column;line-height:1.15}
.brand-text strong{font-size:15px;letter-spacing:.06em}
.brand-text span{font-size:11px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase}
.pill{
  display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border-radius:999px;
  border:1px solid var(--line);background:rgba(147,164,199,.08);color:#cbd8f5;
  font-size:12px;font-weight:600;white-space:nowrap;
}
.pill .dot{width:7px;height:7px;border-radius:50%;background:var(--muted)}
.pill.online{border-color:rgba(52,211,153,.3);background:rgba(52,211,153,.1);color:#a8f3d8}
.pill.online .dot{background:var(--mint);box-shadow:0 0 0 4px rgba(52,211,153,.16)}
.pill.offline{border-color:rgba(251,113,133,.3);background:rgba(251,113,133,.1);color:#ffc1cb}
.pill.offline .dot{background:var(--rose)}
.pill.gold{border-color:rgba(255,200,87,.3);background:rgba(255,200,87,.1);color:#ffe1a3}
.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:44px;padding:0 18px;
  border-radius:12px;border:1px solid transparent;font-weight:700;font-size:14px;color:#fff;
  background:linear-gradient(135deg,#8b6dff 0%,#4f8cff 60%,#22b8e6 100%);
  box-shadow:0 12px 28px rgba(79,140,255,.3),inset 0 1px 0 rgba(255,255,255,.28);
  transition:transform .16s ease,filter .16s ease,box-shadow .16s ease;text-decoration:none;
}
.btn:hover{color:#fff;filter:brightness(1.08);transform:translateY(-1px);box-shadow:0 16px 34px rgba(79,140,255,.4),inset 0 1px 0 rgba(255,255,255,.3)}
.btn:active{transform:translateY(0)}
.btn-secondary{background:rgba(147,164,199,.09);border-color:var(--line-strong);box-shadow:none;color:#dce6ff}
.btn-secondary:hover{background:rgba(147,164,199,.16);box-shadow:none}
.btn-icon{width:42px;min-height:42px;padding:0;border-radius:12px;border:1px solid var(--line-strong);background:rgba(147,164,199,.08);color:#dce6ff;box-shadow:none}
.btn-icon:hover{background:rgba(147,164,199,.18)}

/* Landing */
.landing{max-width:1180px;margin:0 auto;padding:26px 22px 56px}
.landing-nav{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:54px}
.landing-nav .nav-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}
.hero{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:42px;align-items:center;margin-bottom:54px}
.eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#b9c8ff;margin-bottom:16px}
.eyebrow::before{content:"";width:22px;height:1px;background:linear-gradient(90deg,var(--violet),var(--cyan))}
.hero h1{font-size:clamp(38px,5.2vw,64px);line-height:1.03;letter-spacing:-.045em;margin-bottom:20px;font-weight:850}
.hero h1 .grad{background:linear-gradient(120deg,#fff 5%,#b9c8ff 42%,#6fe3f5 92%);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p.lead{font-size:17px;line-height:1.7;color:#b3c1df;max-width:56ch;margin-bottom:28px}
.hero-actions{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:26px}
.hero-meta{display:flex;flex-wrap:wrap;gap:10px}
.hero-visual{position:relative;padding:18px;border-radius:26px;border:1px solid var(--line);background:linear-gradient(160deg,rgba(24,34,66,.9),rgba(10,16,34,.86));box-shadow:var(--shadow);overflow:hidden}
.hero-visual::before{content:"";position:absolute;width:270px;height:270px;border-radius:50%;background:radial-gradient(circle,rgba(124,92,255,.45),transparent 68%);top:-120px;right:-80px;pointer-events:none}
.mock-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;position:relative}
.mock-dots{display:flex;gap:6px}
.mock-dots span{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.2)}
.mock-dots span:first-child{background:#fb7185}.mock-dots span:nth-child(2){background:#ffc857}.mock-dots span:nth-child(3){background:#34d399}
.mock-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;position:relative}
.mock-card{padding:15px;border-radius:16px;border:1px solid var(--line);background:rgba(8,14,30,.72)}
.mock-card small{display:block;color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.09em;margin-bottom:6px}
.mock-card strong{font-size:21px;letter-spacing:-.03em}
.mock-card .bar{height:5px;border-radius:99px;background:rgba(148,163,214,.15);margin-top:11px;overflow:hidden}
.mock-card .bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--violet),var(--cyan))}
.mock-card.wide{grid-column:1/-1}
.mock-list{display:grid;gap:9px;margin-top:12px}
.mock-list div{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:11px;background:rgba(147,164,199,.07);font-size:12px;color:#cbd8f5}
.features{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.feature{padding:22px;border-radius:20px;border:1px solid var(--line);background:var(--panel);box-shadow:0 12px 32px rgba(0,0,0,.18);transition:transform .18s ease,border-color .18s ease}
.feature:hover{transform:translateY(-3px);border-color:var(--line-strong)}
.feature .f-icon{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(124,92,255,.16);border:1px solid rgba(124,92,255,.3);font-size:17px;margin-bottom:14px}
.feature h3{font-size:15px;margin-bottom:7px}
.feature p{color:var(--muted);font-size:13px;margin:0;line-height:1.6}
.landing-footer{margin-top:46px;padding-top:20px;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;color:var(--muted);font-size:12px}

/* App shell */
.sidebar{
  position:fixed;inset:0 auto 0 0;width:252px;z-index:20;display:flex;flex-direction:column;gap:22px;
  padding:22px 16px 18px;background:rgba(7,11,24,.86);border-right:1px solid var(--line);
  backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);
}
.sidebar .brand{padding:2px 8px 4px}
.side-label{font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#6f82a9;padding:0 10px;margin-bottom:8px}
.side-nav{display:grid;gap:3px}
.side-nav a{
  display:flex;align-items:center;gap:11px;padding:9px 11px;border-radius:11px;color:#aebcdc;
  font-size:13.5px;font-weight:600;transition:background .15s ease,color .15s ease;
}
.side-nav a:hover{background:rgba(147,164,199,.1);color:#fff}
.side-nav a .nav-ico{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:rgba(147,164,199,.08);font-size:13px;flex:none}
.side-spacer{flex:1}
.side-card{padding:14px;border-radius:16px;border:1px solid var(--line);background:linear-gradient(150deg,rgba(124,92,255,.13),rgba(15,23,44,.7));display:grid;gap:11px}
.user-row{display:flex;align-items:center;gap:10px;min-width:0}
.avatar{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;flex:none;font-weight:800;color:#fff;background:linear-gradient(135deg,#8b6dff,#22b8e6);box-shadow:inset 0 1px 0 rgba(255,255,255,.3)}
.user-meta{min-width:0;display:flex;flex-direction:column}
.user-meta strong{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.user-meta span{font-size:11px;color:var(--muted)}
.side-logout{display:flex;align-items:center;justify-content:center;gap:7px;min-height:36px;border-radius:10px;border:1px solid var(--line);background:rgba(147,164,199,.07);color:#c8d5f2;font-size:12.5px;font-weight:600;text-decoration:none}
.side-logout:hover{background:rgba(251,113,133,.12);border-color:rgba(251,113,133,.3);color:#ffc1cb}
.main{min-height:100vh;margin-left:252px;padding:26px clamp(18px,3vw,38px) 64px;max-width:1600px}
.topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;margin-bottom:22px}
.crumb{font-size:12px;color:var(--muted);display:flex;align-items:center;gap:8px}
.crumb b{color:#d7e2fb;font-weight:600}
.top-actions{display:flex;flex-wrap:wrap;align-items:center;gap:9px}
.hero-panel{
  position:relative;overflow:hidden;padding:26px 28px;border-radius:24px;border:1px solid var(--line);
  background:linear-gradient(135deg,rgba(23,32,64,.92) 0%,rgba(12,19,39,.88) 58%,rgba(14,25,48,.9) 100%);
  box-shadow:var(--shadow);margin-bottom:20px;
}
.hero-panel::before{content:"";position:absolute;width:360px;height:360px;border-radius:50%;top:-200px;right:-90px;background:radial-gradient(circle,rgba(124,92,255,.38),transparent 68%);pointer-events:none}
.hero-panel::after{content:"";position:absolute;width:290px;height:290px;border-radius:50%;bottom:-210px;left:32%;background:radial-gradient(circle,rgba(34,211,238,.16),transparent 68%);pointer-events:none}
.hero-panel .hero-copy{position:relative;z-index:1;max-width:720px}
.hero-panel h1{font-size:clamp(25px,3vw,36px);line-height:1.12;letter-spacing:-.03em;margin-bottom:10px}
.hero-panel p{color:#aebcdc;margin-bottom:0;font-size:14.5px}
.hero-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px;position:relative;z-index:1}
.stats-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin-bottom:26px}
.stat-card{
  padding:16px 16px 15px;border-radius:18px;border:1px solid var(--line);
  background:linear-gradient(160deg,rgba(20,30,58,.85),rgba(11,17,34,.82));box-shadow:0 10px 26px rgba(0,0,0,.16);
  transition:transform .18s ease,border-color .18s ease;min-width:0;
}
.stat-card:hover{transform:translateY(-2px);border-color:var(--line-strong)}
.stat-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
.stat-label{font-size:10.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#8294ba}
.stat-icon{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;font-size:14px;background:rgba(124,92,255,.14);border:1px solid rgba(124,92,255,.24);flex:none}
.stat-value{font-size:23px;font-weight:800;letter-spacing:-.035em;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stat-sub{font-size:11.5px;color:var(--muted);margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.section{padding:22px 24px;border-radius:22px;border:1px solid var(--line);background:var(--panel);box-shadow:0 14px 36px rgba(0,0,0,.18);margin-bottom:20px;scroll-margin-top:18px}
.section-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:18px}
.section-head h2{font-size:19px;letter-spacing:-.02em;margin-bottom:4px;display:flex;align-items:center;gap:9px}
.section-head h2 .h-ico{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;font-size:14px;background:rgba(124,92,255,.15);border:1px solid rgba(124,92,255,.26);flex:none}
.section-head p{color:var(--muted);font-size:13px;margin:0;max-width:76ch}
.module-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:13px}
.module-card{
  position:relative;overflow:hidden;padding:17px;border-radius:17px;border:1px solid var(--line);
  background:linear-gradient(158deg,rgba(20,30,58,.72),rgba(10,16,33,.72));transition:transform .17s ease,border-color .17s ease;
}
.module-card:hover{transform:translateY(-2px);border-color:var(--line-strong)}
.module-card::before{content:"";position:absolute;inset:0 auto 0 0;width:3px;background:linear-gradient(180deg,var(--violet),var(--blue))}
.module-card.tone-violet::before{background:linear-gradient(180deg,#a78bfa,#7c5cff)}
.module-card.tone-cyan::before{background:linear-gradient(180deg,#67e8f9,#22b8e6)}
.module-card.tone-mint::before{background:linear-gradient(180deg,#6ee7b7,#10b981)}
.module-card.tone-gold::before{background:linear-gradient(180deg,#ffe08a,#f59e0b)}
.module-card.tone-rose::before{background:linear-gradient(180deg,#fda4af,#f43f5e)}
.module-head{display:flex;align-items:center;gap:10px;margin-bottom:13px}
.module-icon{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:rgba(124,92,255,.14);border:1px solid rgba(124,92,255,.24);font-size:15px;flex:none}
.module-card.tone-cyan .module-icon{background:rgba(34,211,238,.12);border-color:rgba(34,211,238,.25)}
.module-card.tone-mint .module-icon{background:rgba(52,211,153,.12);border-color:rgba(52,211,153,.25)}
.module-card.tone-gold .module-icon{background:rgba(255,200,87,.12);border-color:rgba(255,200,87,.25)}
.module-card.tone-rose .module-icon{background:rgba(251,113,133,.12);border-color:rgba(251,113,133,.25)}
.module-head h3{font-size:14.5px;margin:0;letter-spacing:-.01em}
.module-stats{display:grid;gap:7px;margin:0}
.module-stats .stat-row{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:6px 0;border-top:1px solid rgba(148,163,214,.09)}
.module-stats .stat-row:first-child{border-top:0;padding-top:0}
.module-stats dt{color:#93a4c7;font-size:11.5px;line-height:1.45;flex:0 1 48%}
.module-stats dd{margin:0;font-size:12.5px;font-weight:600;line-height:1.45;text-align:right;overflow-wrap:anywhere;flex:1 1 52%}
.badge{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700}
.badge.on{background:rgba(52,211,153,.13);color:#9df0d3;border:1px solid rgba(52,211,153,.25)}
.badge.off{background:rgba(255,200,87,.1);color:#ffe1a3;border:1px solid rgba(255,200,87,.22)}
.badge.neutral{background:rgba(147,164,199,.1);color:#cbd8f5;border:1px solid var(--line)}
details.raw{border:1px solid var(--line);border-radius:14px;background:rgba(6,11,23,.55);padding:12px 14px;margin-top:14px}
details.raw summary{cursor:pointer;color:#aebcdc;font-size:12.5px;font-weight:600;list-style:none;display:flex;align-items:center;gap:8px}
details.raw summary::-webkit-details-marker{display:none}
details.raw summary::before{content:"▸";color:var(--cyan);font-size:12px;transition:transform .15s ease}
details.raw[open] summary::before{transform:rotate(90deg)}
details.raw pre{margin:12px 0 0;padding:13px;border-radius:10px;background:rgba(2,6,15,.75);border:1px solid rgba(148,163,214,.1);color:#b9c9eb;font-size:11.5px;line-height:1.55;max-height:320px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}
.ai-layout{display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);gap:20px;align-items:start}
.ai-copy ul{margin:14px 0 0;padding:0;list-style:none;display:grid;gap:8px}
.ai-copy li{display:flex;align-items:flex-start;gap:9px;color:#b8c6e4;font-size:13px}
.ai-copy li::before{content:"✦";color:var(--cyan);font-size:11px;margin-top:3px}
.ai-card{padding:18px;border-radius:17px;border:1px solid rgba(124,92,255,.26);background:linear-gradient(150deg,rgba(124,92,255,.14),rgba(10,17,35,.8));display:grid;gap:13px}
.ai-card h3{font-size:15px;margin:0}
.ai-card p{font-size:12.5px;color:var(--muted);margin:0;line-height:1.55}
.ai-card form{display:grid;gap:12px}
.btn-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.quick-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:15px}
.form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:13px 15px}
.form-grid .field{display:grid;gap:6px;min-width:0}
.form-grid .field.full{grid-column:1/-1}
.field label,form>label{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#93a4c7}
.field input,.field select,.field textarea{
  width:100%;min-height:43px;padding:9px 12px;border-radius:11px;border:1px solid var(--line-strong);
  background:rgba(6,11,24,.72);color:var(--text);outline:none;transition:border-color .15s ease,box-shadow .15s ease;
}
.field select{appearance:none;background-image:linear-gradient(45deg,transparent 50%,#91a4cb 50%),linear-gradient(135deg,#91a4cb 50%,transparent 50%);background-position:calc(100% - 18px) 50%,calc(100% - 13px) 50%;background-size:5px 5px,5px 5px;background-repeat:no-repeat;padding-right:34px}
.field select option{background:#0d1528;color:#edf2ff}
.field input:focus,.field select:focus,.field textarea:focus{border-color:rgba(124,92,255,.75);box-shadow:0 0 0 3px rgba(124,92,255,.18)}
.field input:disabled,.field select:disabled{opacity:.45;cursor:not-allowed}
.form-actions{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:14px}
output{font-size:12.5px;font-weight:600;color:#a8f3d8;line-height:1.45}
output:empty{display:none}
output:not(:empty){display:inline-flex;align-items:center;gap:7px;padding:7px 11px;border-radius:10px;border:1px solid rgba(52,211,153,.22);background:rgba(52,211,153,.09);max-width:100%;overflow-wrap:anywhere}
.report-list{display:grid;gap:10px;margin-bottom:18px}
.report-card{padding:14px;border-radius:14px;border:1px solid var(--line);background:rgba(8,14,29,.58);display:grid;gap:10px}
.report-card p{margin:0;font-size:13px;color:#c7d5f0;overflow-wrap:anywhere}
.report-card form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:9px;align-items:center}
.report-card form label{display:none}
.report-card form input{min-height:38px;padding:8px 11px;border-radius:10px;border:1px solid var(--line-strong);background:rgba(6,11,24,.72);color:var(--text);outline:none;min-width:0}
.report-card form output{grid-column:1/-1}
.empty-note{color:var(--muted);font-size:13px;padding:12px 14px;border:1px dashed var(--line-strong);border-radius:12px;background:rgba(147,164,199,.04)}
.section>h3{font-size:14px;letter-spacing:-.01em;margin:20px 0 10px;color:#dbe5fb}
.staff-note{color:var(--muted);font-size:12.5px;line-height:1.6;margin-bottom:13px}
.main-footer{margin-top:8px;padding:16px 4px 0;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;color:#7587ad;font-size:11.5px}
.status-box{display:none}

@media (max-width:1250px){
  .stats-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
  .features{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:980px){
  .sidebar{position:static;width:auto;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center;gap:12px;padding:14px 16px;border-right:0;border-bottom:1px solid var(--line)}
  .sidebar .side-label{display:none}
  .side-nav{order:3;display:flex;width:100%;overflow-x:auto;padding-bottom:2px}
  .side-nav a{white-space:nowrap;padding:7px 10px}
  .side-spacer{display:none}
  .side-card{order:2;margin-left:auto;padding:0;border:0;background:none;display:flex;align-items:center;gap:9px}
  .side-card .user-meta{display:none}
  .side-card .side-logout{padding:0 12px;min-height:36px}
  .main{margin-left:0;padding:18px 16px 54px}
  .hero{grid-template-columns:1fr;gap:28px}
  .landing-nav{margin-bottom:34px}
}
@media (max-width:760px){
  .stats-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ai-layout{grid-template-columns:1fr}
  .section{padding:18px 16px;border-radius:18px}
  .hero-panel{padding:21px 18px;border-radius:20px}
  .module-grid{grid-template-columns:1fr}
  .features{grid-template-columns:1fr}
  .report-card form{grid-template-columns:1fr}
  .hero h1{letter-spacing:-.035em}
  .landing-nav{align-items:flex-start}
  .landing-nav .pill{display:none}
}
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
}
`;

const LOGIN_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8 9h8M8 13h5"/></svg>`;

function brandMarkup(subtitle) {
  return `<a class="brand" href="/" aria-label="KUNCI BOT Dashboard"><span class="brand-mark">K</span><span class="brand-text"><strong>KUNCI BOT</strong><span>${subtitle}</span></span></a>`;
}

function publicPage({ applicationId, commandCount, model, hasKnowledge, oauthConfigured }) {
  const kbLabel = hasKnowledge ? 'Siap' : 'Belum ada';
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#070b17">
<title>KUNCI BOT Dashboard</title>
<style>${STYLES}</style>
</head>
<body class="landing-page">
<div class="landing">
  <nav class="landing-nav">
    ${brandMarkup('Control Center')}
    <div class="nav-actions">
      <span class="pill"><span class="dot"></span>Dashboard Staff</span>
      ${oauthConfigured ? `<a class="btn" href="/auth/discord">${LOGIN_ICON}Login dengan Discord</a>` : `<span class="pill gold">OAuth2 belum dikonfigurasi</span>`}
    </div>
  </nav>
  <section class="hero">
    <div>
      <span class="eyebrow">+KUNCI+ OFFICIAL · Integrated Dashboard</span>
      <h1>Panel kendali server, <span class="grad">rapi dalam satu dashboard.</span></h1>
      <p class="lead">Pantau kesehatan bot, moderasi, ekonomi, leveling, event, dan konfigurasi server +KUNCI+ OFFICIAL dari satu tempat. Akses khusus staff yang terverifikasi lewat Discord OAuth2.</p>
      <div class="hero-actions">
        ${oauthConfigured ? `<a class="btn" href="/auth/discord">${LOGIN_ICON}Masuk dengan Discord</a>` : ''}
        <a class="btn btn-secondary" href="/api/status" target="_blank" rel="noreferrer">Lihat status bot</a>
      </div>
      <div class="hero-meta">
        <span class="pill"><span class="dot"></span>Application ID <code>${escapeHtml(applicationId)}</code></span>
        <span class="pill"><span class="dot"></span><code>${escapeHtml(String(commandCount))}</code> slash commands</span>
        <span class="pill"><span class="dot"></span>Model <code>${escapeHtml(model)}</code></span>
        <span class="pill gold"><span class="dot"></span>Knowledge base: ${kbLabel}</span>
      </div>
    </div>
    <div class="hero-visual" aria-hidden="true">
      <div class="mock-top">
        <div class="mock-dots"><span></span><span></span><span></span></div>
        <span class="pill online"><span class="dot"></span>Bot Ready</span>
      </div>
      <div class="mock-grid">
        <div class="mock-card"><small>Members</small><strong>1.175</strong><div class="bar"><i style="width:82%"></i></div></div>
        <div class="mock-card"><small>Slash Commands</small><strong>${escapeHtml(String(commandCount))}</strong><div class="bar"><i style="width:100%"></i></div></div>
        <div class="mock-card"><small>PostgreSQL</small><strong>Connected</strong><div class="bar"><i style="width:94%"></i></div></div>
        <div class="mock-card"><small>Knowledge Base</small><strong>${kbLabel}</strong><div class="bar"><i style="width:76%"></i></div></div>
        <div class="mock-card wide">
          <small>Modul aktif</small>
          <div class="mock-list">
            <div><span>🛡️ Moderasi &amp; laporan</span><span class="badge on">Siap</span></div>
            <div><span>🏆 Leveling &amp; achievement</span><span class="badge on">Siap</span></div>
            <div><span>💰 Ekonomi KUNCI Coin</span><span class="badge on">Siap</span></div>
            <div><span>🎮 Event, LFG &amp; giveaway</span><span class="badge on">Siap</span></div>
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="features" aria-label="Fitur dashboard">
    <article class="feature"><div class="f-icon">✦</div><h3>AI Center</h3><p>Uji koneksi provider OpenRouter, cek model aktif, dan pantau knowledge base langsung dari dashboard.</p></article>
    <article class="feature"><div class="f-icon">🛡️</div><h3>Moderasi &amp; Laporan</h3><p>Lihat laporan member, selesaikan dengan catatan, dan jalankan tindakan moderasi yang tercatat di audit log.</p></article>
    <article class="feature"><div class="f-icon">👥</div><h3>Role &amp; Member</h3><p>Kelola role member sesuai hierarchy dan izin bot, lalu atur auto-role serta role verifikasi server.</p></article>
    <article class="feature"><div class="f-icon">⚙️</div><h3>Konfigurasi Server</h3><p>Atur channel starboard, welcome, goodbye, dan feed pengumuman ZEPETO tanpa perlu mengedit file manual.</p></article>
  </section>
  <footer class="landing-footer">
    <span>© ${new Date().getFullYear()} KUNCI BOT · +KUNCI+ OFFICIAL</span>
    <span><a href="/terms-of-service">Terms of Service</a> · <a href="/privacy-policy">Privacy Policy</a> · <a href="/healthz">Health Check</a></span>
  </footer>
</div>
</body>
</html>`;
}

function authenticatedScript(runAiProviderTest) {
  return `<script>
    const statusBox = document.getElementById('runtime-status');
    const moduleList = document.getElementById('module-list');
    const staffBox = document.getElementById('staff-status');
    const form = document.getElementById('server-config');
    const resultBox = document.getElementById('config-result');
    const reportList = document.getElementById('report-list');
    const moderationForm = document.getElementById('moderation-action');
    const moderationResult = document.getElementById('moderation-result');
    const roleForm = document.getElementById('dashboard-role-action');
    const roleResult = document.getElementById('dashboard-role-result');
    const aiTestForm = document.getElementById('ai-provider-test');
    const aiTestResult = document.getElementById('ai-provider-result');
    const runAiProviderTest = ${runAiProviderTest.toString()};
    const moderationType = document.getElementById('moderation-type');
    const moderationMinutes = document.getElementById('moderation-minutes');
    const refreshButton = document.getElementById('refresh-dashboard');
    const moduleVisuals = {
      'AI Center': { icon: '✦', tone: 'violet' },
      'Member Management': { icon: '👥', tone: 'cyan' },
      'Leveling': { icon: '🏆', tone: 'gold' },
      'Achievements': { icon: '🎖️', tone: 'gold' },
      'Emoji Center': { icon: '😀', tone: 'violet' },
      'Moderation': { icon: '🛡️', tone: 'rose' },
      'Economy': { icon: '🪙', tone: 'gold' },
      'Events': { icon: '🎮', tone: 'cyan' },
      'Staff Management': { icon: '🧑‍💼', tone: 'mint' },
      'Analytics': { icon: '📊', tone: 'mint' },
      'Bot Configuration': { icon: '⚙️', tone: 'violet' }
    };
    moderationType.addEventListener('change', () => { moderationMinutes.disabled = moderationType.value !== 'timeout'; });
    function setText(id, value) { const el = document.getElementById(id); if (el) el.textContent = value; }
    function formatUptime(seconds) {
      const total = Math.max(0, Math.floor(Number(seconds) || 0));
      const days = Math.floor(total / 86400);
      const hours = Math.floor((total % 86400) / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      if (days > 0) return days + 'h ' + hours + 'j';
      if (hours > 0) return hours + 'j ' + minutes + 'm';
      return minutes + 'm ' + (total % 60) + 'd';
    }
    function friendlyLabel(key) {
      return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, letter => letter.toUpperCase());
    }
    function renderValue(value) {
      if (typeof value === 'boolean') {
        const badge = document.createElement('span');
        badge.className = 'badge ' + (value ? 'on' : 'off');
        badge.textContent = value ? 'Aktif' : 'Belum diatur';
        return badge;
      }
      if (Array.isArray(value)) return value.length ? value.map(item => item && typeof item === 'object' ? Object.values(item).join(' · ') : String(item)).join(', ') : '—';
      if (value && typeof value === 'object') return Object.entries(value).map(([key, item]) => key + ': ' + item).join(' · ');
      return String(value ?? '—');
    }
    async function loadDashboard() {
      if (refreshButton) refreshButton.classList.add('is-loading');
      const [dashboard, config, staff, options] = await Promise.all([fetch('/api/dashboard'), fetch('/api/config'), fetch('/api/staff'), fetch('/api/config/options')]);
      if (!dashboard.ok || !config.ok || !staff.ok) throw new Error('Sesi dashboard tidak berlaku atau izin guild tidak tersedia.');
      if (!options.ok) {
        form.querySelector('button[type="submit"]').disabled = true;
        roleForm.querySelector('button[type="submit"]').disabled = true;
        resultBox.textContent = 'Daftar role/kanal tidak dapat dimuat. Muat ulang halaman sebelum mengubah konfigurasi.';
        throw new Error('Opsi role dan kanal belum tersedia.');
      }
      const dashboardData = await dashboard.json();
      const status = dashboardData.status || {};
      const metrics = dashboardData.metrics || {};
      const modules = dashboardData.modules || {};
      statusBox.textContent = JSON.stringify({ status, metrics }, null, 2);
      const memberModule = modules['Member Management'] || {};
      setText('stat-members', Number(memberModule.members ?? 0).toLocaleString('id-ID'));
      setText('stat-members-sub', (status.guilds ?? 0) + ' guild · ' + (metrics.accounts ?? 0) + ' akun ekonomi');
      setText('stat-commands', String(status.commands ?? 0));
      setText('stat-commands-sub', (status.commandRegistration?.globalCount ?? 0) + ' global · ' + (status.commandRegistration?.guildCount ?? 0) + ' guild');
      setText('stat-model', status.model || 'openrouter/free');
      setText('stat-model-sub', 'KB ' + (status.knowledgeBase ? 'aktif' : 'belum ada') + ' · ' + (status.aiUsage?.requests ?? 0) + ' request');
      const dbOk = Boolean(status.database?.connected);
      setText('stat-db', dbOk ? 'Terhubung' : 'Terputus');
      setText('stat-db-sub', (status.jsonPersistence?.backend || 'json') + ' · ' + (status.jsonPersistence?.snapshots ?? 0) + ' snapshot');
      setText('stat-uptime', formatUptime(status.uptime));
      setText('stat-uptime-sub', 'Build ' + (status.buildSha || 'unknown'));
      setText('stat-modules', String(Object.keys(modules).length));
      setText('stat-modules-sub', Object.keys(modules).length + ' modul terpantau');
      setText('hero-build', 'Build ' + (status.buildSha || 'unknown'));
      const botPill = document.getElementById('hero-bot-status');
      if (botPill) {
        botPill.classList.toggle('online', Boolean(status.botReady));
        botPill.classList.toggle('offline', !status.botReady);
        botPill.innerHTML = '<span class="dot"></span>' + (status.botReady ? 'Bot Online' : 'Bot Offline');
      }
      const dbPill = document.getElementById('hero-db-status');
      if (dbPill) {
        dbPill.classList.toggle('online', dbOk);
        dbPill.classList.toggle('offline', !dbOk);
        dbPill.innerHTML = '<span class="dot"></span>' + (dbOk ? 'Database Terhubung' : 'Database Terputus');
      }
      setText('last-refresh', 'Diperbarui ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      moduleList.replaceChildren();
      for (const [name, details] of Object.entries(modules)) {
        const visual = moduleVisuals[name] || { icon: '◆', tone: 'violet' };
        const section = document.createElement('section');
        section.className = 'module-card tone-' + visual.tone;
        const header = document.createElement('div');
        header.className = 'module-head';
        const icon = document.createElement('span');
        icon.className = 'module-icon';
        icon.textContent = visual.icon;
        const heading = document.createElement('h3');
        heading.textContent = name;
        header.append(icon, heading);
        const stats = document.createElement('dl');
        stats.className = 'module-stats';
        for (const [key, value] of Object.entries(details)) {
          const row = document.createElement('div');
          row.className = 'stat-row';
          const label = document.createElement('dt');
          label.textContent = friendlyLabel(key);
          const detail = document.createElement('dd');
          const rendered = renderValue(value);
          if (rendered instanceof Node) detail.append(rendered);
          else detail.textContent = rendered;
          row.append(label, detail);
          stats.append(row);
        }
        section.append(header, stats);
        moduleList.append(section);
      }
      const staffData = await staff.json();
      staffBox.textContent = JSON.stringify(staffData, null, 2);
      const quick = document.getElementById('staff-quick');
      if (quick) {
        quick.replaceChildren();
        const chips = [
          ['Laporan terbuka', staffData.reports?.open ?? 0],
          ['Riwayat laporan', staffData.reports?.recent?.length ?? 0],
          ['Aktivitas moderasi', staffData.moderation?.recent?.length ?? 0],
          ['Giveaway aktif', staffData.activeGiveaways ?? 0],
          ['Event mendatang', staffData.events?.length ?? 0],
          ['Turnamen', staffData.tournaments?.length ?? 0]
        ];
        for (const [label, value] of chips) {
          const chip = document.createElement('span');
          chip.className = 'pill';
          chip.innerHTML = '<span class="dot"></span>';
          chip.append(label + ': ' + value);
          quick.append(chip);
        }
      }
      reportList.replaceChildren();
      if (!staffData.reports.recent.length) {
        const empty = document.createElement('p');
        empty.className = 'empty-note';
        empty.textContent = 'Belum ada laporan member.';
        reportList.append(empty);
      }
      for (const report of staffData.reports.recent) {
        const card = document.createElement('article');
        card.className = 'report-card';
        const summary = document.createElement('p');
        summary.textContent = '#' + report.id + ' · ' + report.status + ' · pelapor ' + report.reporterId + ' · target ' + report.subjectId + ' · ' + report.reason;
        card.append(summary);
        if (report.status === 'open') {
          const reportForm = document.createElement('form');
          const label = document.createElement('label');
          label.textContent = 'Catatan penyelesaian';
          const input = document.createElement('input');
          input.maxLength = 500;
          input.name = 'resolution';
          input.placeholder = 'Tulis catatan penyelesaian...';
          input.setAttribute('aria-label', 'Catatan penyelesaian laporan ' + report.id);
          const button = document.createElement('button');
          button.type = 'submit';
          button.className = 'btn';
          button.textContent = 'Tandai selesai';
          const output = document.createElement('output');
          output.setAttribute('aria-live', 'polite');
          reportForm.append(label, input, button, output);
          reportForm.addEventListener('submit', async event => {
            event.preventDefault();
            button.disabled = true;
            output.textContent = 'Menyimpan...';
            try {
              const response = await fetch('/api/staff/reports/resolve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reportId: report.id, resolution: input.value.trim() }) });
              const body = await response.json();
              if (!response.ok) throw new Error(body.error || 'Gagal memperbarui laporan.');
              output.textContent = body.audited ? 'Laporan selesai dan tercatat di audit log.' : 'Laporan selesai, tetapi pencatatan audit gagal.';
              await loadDashboard();
            } catch (error) { output.textContent = error.message; button.disabled = false; }
          });
          card.append(reportForm);
        }
        reportList.append(card);
      }
      const values = await config.json();
      const choices = await options.json();
      if (!Array.isArray(choices.roles) || !Array.isArray(choices.channels) || [...choices.roles, ...choices.channels].some(item => !item || typeof item.id !== 'string' || typeof item.name !== 'string')) {
        form.querySelector('button[type="submit"]').disabled = true;
        roleForm.querySelector('button[type="submit"]').disabled = true;
        resultBox.textContent = 'Data role/kanal tidak valid. Muat ulang halaman sebelum mengubah konfigurasi.';
        throw new Error('Respons opsi konfigurasi tidak valid.');
      }
      for (const key of ['autoRoleId', 'verificationRoleId', 'starboardChannelId', 'welcomeChannelId', 'goodbyeChannelId', 'zepetoFeedChannelId']) {
        const select = form.elements[key];
        const items = key.endsWith('RoleId') ? choices.roles : choices.channels;
        select.replaceChildren(new Option('Tidak digunakan', ''));
        for (const item of items) {
          const option = document.createElement('option');
          option.value = item.id;
          option.textContent = item.name + ' (' + item.id + ')';
          select.add(option);
        }
        if (values[key] && !items.some(item => item.id === values[key])) {
          const option = document.createElement('option');
          option.value = values[key];
          option.textContent = 'Konfigurasi lama dipertahankan (' + values[key] + ')';
          select.add(option);
        }
        select.value = values[key] || '';
      }
      const roleSelect = roleForm.elements.roleId;
      roleSelect.replaceChildren(new Option('Pilih role', ''));
      for (const item of choices.roles) {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = item.name + ' (' + item.id + ')';
        roleSelect.add(option);
      }
      form.querySelector('button[type="submit"]').disabled = false;
      roleForm.querySelector('button[type="submit"]').disabled = false;
      resultBox.textContent = '';
      if (refreshButton) refreshButton.classList.remove('is-loading');
    }
    form.addEventListener('submit', async event => {
      event.preventDefault();
      resultBox.textContent = 'Menyimpan...';
      try {
        const values = Object.fromEntries(['autoRoleId', 'verificationRoleId', 'starboardChannelId', 'welcomeChannelId', 'goodbyeChannelId', 'zepetoFeedChannelId'].map(key => [key, form.elements[key].value.trim() || null]));
        const response = await fetch('/api/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || 'Gagal menyimpan konfigurasi.');
        resultBox.textContent = body.audited ? 'Konfigurasi tersimpan dan tercatat di audit log.' : 'Konfigurasi tersimpan, tetapi pencatatan audit gagal.';
        await loadDashboard();
      } catch (error) { resultBox.textContent = error.message; }
    });
    roleForm.addEventListener('submit', async event => {
      event.preventDefault();
      const button = roleForm.querySelector('button[type="submit"]');
      button.disabled = true;
      roleResult.textContent = 'Memproses...';
      try {
        const body = { action: roleForm.elements['action'].value, userId: roleForm.elements.userId.value.trim(), roleId: roleForm.elements.roleId.value };
        const response = await fetch('/api/staff/roles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Role tidak berhasil diubah.');
        roleResult.textContent = !result.changed ? 'Role sudah dalam keadaan tersebut.' : result.audited ? 'Role berhasil diubah dan tercatat di audit log.' : 'Role berhasil diubah, tetapi audit log gagal tersimpan.';
        await loadDashboard();
      } catch (error) { roleResult.textContent = error.message; button.disabled = false; }
    });
    moderationForm.addEventListener('submit', async event => {
      event.preventDefault();
      moderationResult.textContent = 'Memproses...';
      const body = { action: moderationType.value, userId: moderationForm.elements.userId.value.trim(), reason: moderationForm.elements.reason.value.trim() };
      if (body.action === 'timeout') body.minutes = Number(moderationMinutes.value);
      try {
        const response = await fetch('/api/staff/moderation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Tindakan gagal.');
        moderationResult.textContent = result.audited ? 'Tindakan berhasil dan tercatat di audit log.' : 'Tindakan berhasil, tetapi pencatatan audit gagal.';
        moderationForm.reset();
        moderationMinutes.disabled = moderationType.value !== 'timeout';
        await loadDashboard();
      } catch (error) { moderationResult.textContent = error.message; }
    });
    aiTestForm.addEventListener('submit', event => runAiProviderTest(event, { form: aiTestForm, result: aiTestResult, refresh: loadDashboard }));
    if (refreshButton) refreshButton.addEventListener('click', () => loadDashboard().catch(error => { statusBox.textContent = error.message; moduleList.textContent = error.message; refreshButton.classList.remove('is-loading'); }));
    loadDashboard().catch(error => {
      statusBox.textContent = error.message;
      const empty = document.createElement('p');
      empty.className = 'empty-note';
      empty.textContent = error.message;
      moduleList.replaceChildren(empty);
      if (refreshButton) refreshButton.classList.remove('is-loading');
    });
  </script>`;
}

function appPage({ username, applicationId, commandCount, model, hasKnowledge, oauthConfigured, runAiProviderTest }) {
  const initial = escapeHtml(String(username || '?').trim().charAt(0).toUpperCase() || '?');
  const safeUser = escapeHtml(username || 'Staff');
  const kbLabel = hasKnowledge ? 'Aktif' : 'Belum ada';
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#070b17">
<title>KUNCI BOT Dashboard</title>
<style>${STYLES}</style>
</head>
<body class="app">
<aside class="sidebar">
  ${brandMarkup('Control Center')}
  <div>
    <div class="side-label">Navigasi</div>
    <nav class="side-nav" aria-label="Navigasi dashboard">
      <a href="#overview"><span class="nav-ico">⌂</span>Overview</a>
      <a href="#modules"><span class="nav-ico">▦</span>Modul Server</a>
      <a href="#ai"><span class="nav-ico">✦</span>AI Center</a>
      <a href="#staff"><span class="nav-ico">🛡️</span>Staff Console</a>
      <a href="#roles"><span class="nav-ico">👥</span>Role Management</a>
      <a href="#config"><span class="nav-ico">⚙️</span>Konfigurasi</a>
    </nav>
  </div>
  <div class="side-spacer"></div>
  <div class="side-card">
    <div class="user-row">
      <span class="avatar">${initial}</span>
      <span class="user-meta"><strong>${safeUser}</strong><span>Staff Dashboard</span></span>
    </div>
    <a class="side-logout" href="/auth/logout">Logout</a>
  </div>
</aside>
<main class="main">
  <div class="topbar">
    <div class="crumb"><span>Dashboard</span><span>/</span><b>Overview</b></div>
    <div class="top-actions">
      <span class="pill" id="hero-build">Build memuat…</span>
      <span class="pill" id="hero-bot-status"><span class="dot"></span>Memeriksa bot…</span>
      <span class="pill" id="hero-db-status"><span class="dot"></span>Memeriksa database…</span>
      <button class="btn-icon" id="refresh-dashboard" type="button" title="Muat ulang data" aria-label="Muat ulang data">↻</button>
    </div>
  </div>

  <section class="hero-panel" id="overview">
    <div class="hero-copy">
      <span class="eyebrow">+KUNCI+ OFFICIAL · Integrated Dashboard</span>
      <h1>Selamat datang, ${safeUser} 👋</h1>
      <p>Pantau kesehatan bot, modul server, moderasi, dan konfigurasi +KUNCI+ OFFICIAL dari satu panel. Semua aksi staff tercatat di audit log.</p>
    </div>
    <div class="hero-chips">
      <span class="pill">Application ID <code>${escapeHtml(applicationId)}</code></span>
      <span class="pill"><code>${escapeHtml(String(commandCount))}</code> slash commands</span>
      <span class="pill">Model <code>${escapeHtml(model)}</code></span>
      <span class="pill gold">Knowledge base: ${kbLabel}</span>
      <span class="pill" id="last-refresh">Memuat data…</span>
      ${!oauthConfigured ? '<span class="pill gold">OAuth2 belum dikonfigurasi</span>' : ''}
    </div>
  </section>

  <section class="stats-grid" aria-label="Statistik utama">
    <article class="stat-card"><div class="stat-top"><span class="stat-label">Members</span><span class="stat-icon">👥</span></div><div class="stat-value" id="stat-members">—</div><div class="stat-sub" id="stat-members-sub">Memuat…</div></article>
    <article class="stat-card"><div class="stat-top"><span class="stat-label">Commands</span><span class="stat-icon">⌘</span></div><div class="stat-value" id="stat-commands">—</div><div class="stat-sub" id="stat-commands-sub">Memuat…</div></article>
    <article class="stat-card"><div class="stat-top"><span class="stat-label">AI Model</span><span class="stat-icon">✦</span></div><div class="stat-value" id="stat-model">—</div><div class="stat-sub" id="stat-model-sub">Memuat…</div></article>
    <article class="stat-card"><div class="stat-top"><span class="stat-label">Database</span><span class="stat-icon">🗄️</span></div><div class="stat-value" id="stat-db">—</div><div class="stat-sub" id="stat-db-sub">Memuat…</div></article>
    <article class="stat-card"><div class="stat-top"><span class="stat-label">Uptime Bot</span><span class="stat-icon">⏱️</span></div><div class="stat-value" id="stat-uptime">—</div><div class="stat-sub" id="stat-uptime-sub">Memuat…</div></article>
    <article class="stat-card"><div class="stat-top"><span class="stat-label">Modul</span><span class="stat-icon">▦</span></div><div class="stat-value" id="stat-modules">—</div><div class="stat-sub" id="stat-modules-sub">Memuat…</div></article>
  </section>

  <section class="section" id="modules">
    <div class="section-head">
      <div>
        <h2><span class="h-ico">▦</span>Ringkasan Modul Server</h2>
        <p>Status seluruh modul KUNCI BOT pada guild ini, diperbarui otomatis dari server.</p>
      </div>
    </div>
    <div class="module-grid" id="module-list" aria-live="polite"><p class="empty-note">Memuat modul…</p></div>
    <details class="raw">
      <summary>Lihat data runtime mentah (JSON)</summary>
      <pre id="runtime-status">Memuat status...</pre>
    </details>
  </section>

  <section class="section" id="ai">
    <div class="section-head">
      <div>
        <h2><span class="h-ico">✦</span>AI Center — Uji Provider</h2>
        <p>Pastikan koneksi ke provider AI aktif tanpa mengganggu percakapan member.</p>
      </div>
    </div>
    <div class="ai-layout">
      <div class="ai-copy">
        <p class="staff-note">Tes ini mengirim prompt uji tetap ke model aktif dan tidak memakai memory percakapan. Gunakan untuk memastikan OpenRouter merespons setelah deploy atau perubahan konfigurasi.</p>
        <ul>
          <li>Model aktif: <code>${escapeHtml(model)}</code></li>
          <li>Knowledge base: <strong>${kbLabel}</strong></li>
          <li>Rate limit pengujian: 1 kali per 5 menit per akun staff</li>
        </ul>
      </div>
      <div class="ai-card">
        <h3>Uji koneksi AI</h3>
        <p>Klik tombol di bawah untuk mengirim prompt uji ke provider AI.</p>
        <form id="ai-provider-test">
          <div class="btn-row"><button class="btn" type="submit">✦ Uji koneksi AI</button></div>
          <output id="ai-provider-result" aria-live="polite"></output>
        </form>
      </div>
    </div>
  </section>

  <section class="section" id="staff">
    <div class="section-head">
      <div>
        <h2><span class="h-ico">🛡️</span>Staff Console</h2>
        <p>Ringkasan laporan, aktivitas moderasi, event, squad, turnamen, dan scrim guild.</p>
      </div>
    </div>
    <div class="quick-chips" id="staff-quick" aria-live="polite"></div>
    <h3>Laporan member</h3>
    <div class="report-list" id="report-list" aria-live="polite">Memuat laporan...</div>
    <h3>Tindakan moderasi</h3>
    <p class="staff-note">Setiap tindakan memeriksa izin staff, izin bot, dan hierarchy role Discord. Semua tindakan dicatat di audit log.</p>
    <form id="moderation-action" class="form-grid">
      <div class="field"><label for="moderation-type">Tindakan</label><select id="moderation-type" name="action"><option value="timeout">Timeout</option><option value="kick">Kick</option><option value="ban">Ban</option></select></div>
      <div class="field"><label for="moderation-user">User ID</label><input id="moderation-user" name="userId" inputmode="numeric" pattern="[0-9]{17,20}" maxlength="20" placeholder="17–20 digit" required></div>
      <div class="field"><label for="moderation-minutes">Durasi timeout (menit; 1–40320)</label><input id="moderation-minutes" name="minutes" type="number" min="1" max="40320" value="10"></div>
      <div class="field full"><label for="moderation-reason">Alasan</label><input id="moderation-reason" name="reason" maxlength="500" placeholder="Alasan tindakan moderasi" required></div>
      <div class="field full"><div class="form-actions"><button class="btn" type="submit">Jalankan tindakan</button><output id="moderation-result" aria-live="polite"></output></div></div>
    </form>
    <details class="raw">
      <summary>Lihat data staff mentah (JSON)</summary>
      <pre id="staff-status">Memuat ringkasan...</pre>
    </details>
  </section>

  <section class="section" id="roles">
    <div class="section-head">
      <div>
        <h2><span class="h-ico">👥</span>Role Management</h2>
        <p>Staff yang punya Manage Roles dapat mengatur role yang berada di bawah hierarchy mereka dan bot.</p>
      </div>
    </div>
    <form id="dashboard-role-action" class="form-grid">
      <div class="field"><label for="dashboard-role-action-type">Tindakan</label><select id="dashboard-role-action-type" name="action"><option value="add">Tambahkan role</option><option value="remove">Lepas role</option></select></div>
      <div class="field"><label for="dashboard-role-user">Member ID</label><input id="dashboard-role-user" name="userId" inputmode="numeric" pattern="[0-9]{17,20}" maxlength="20" placeholder="17–20 digit" required></div>
      <div class="field"><label for="dashboard-role-id">Role</label><select id="dashboard-role-id" name="roleId"><option value="">Memuat role...</option></select></div>
      <div class="field full"><div class="form-actions"><button class="btn" type="submit" disabled>Ubah role</button><output id="dashboard-role-result" aria-live="polite"></output></div></div>
    </form>
  </section>

  <section class="section" id="config">
    <div class="section-head">
      <div>
        <h2><span class="h-ico">⚙️</span>Konfigurasi Server</h2>
        <p>Pilih role/kanal dari server. Pilihan kosong menonaktifkan konfigurasi terkait.</p>
      </div>
    </div>
    <form id="server-config" class="form-grid">
      <div class="field"><label for="autoRoleId">Auto-role</label><select id="autoRoleId" name="autoRoleId"><option value="">Memuat role…</option></select></div>
      <div class="field"><label for="verificationRoleId">Verification role</label><select id="verificationRoleId" name="verificationRoleId"><option value="">Memuat role…</option></select></div>
      <div class="field"><label for="starboardChannelId">Starboard channel</label><select id="starboardChannelId" name="starboardChannelId"><option value="">Memuat kanal…</option></select></div>
      <div class="field"><label for="welcomeChannelId">Welcome channel</label><select id="welcomeChannelId" name="welcomeChannelId"><option value="">Memuat kanal…</option></select></div>
      <div class="field"><label for="goodbyeChannelId">Goodbye channel</label><select id="goodbyeChannelId" name="goodbyeChannelId"><option value="">Memuat kanal…</option></select></div>
      <div class="field"><label for="zepetoFeedChannelId">Feed pengumuman ZEPETO</label><select id="zepetoFeedChannelId" name="zepetoFeedChannelId"><option value="">Memuat kanal…</option></select></div>
      <div class="field full"><div class="form-actions"><button class="btn" type="submit" disabled>Simpan konfigurasi</button><output id="config-result" aria-live="polite"></output></div></div>
    </form>
  </section>

  <footer class="main-footer">
    <span>KUNCI BOT Dashboard · +KUNCI+ OFFICIAL</span>
    <span><a href="/terms-of-service">Terms of Service</a> · <a href="/privacy-policy">Privacy Policy</a> · <a href="/api/status" target="_blank" rel="noreferrer">Status API</a></span>
  </footer>
</main>
${authenticatedScript(runAiProviderTest)}
</body>
</html>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

export function renderDashboardPage({
  authenticated = false,
  username = '',
  oauthConfigured = false,
  applicationId = '',
  commandCount = 0,
  model = 'openrouter/free',
  hasKnowledge = false,
  runAiProviderTest = null,
} = {}) {
  const shared = {
    applicationId,
    commandCount,
    model,
    hasKnowledge,
    oauthConfigured,
  };
  if (!authenticated || typeof runAiProviderTest !== 'function') return publicPage(shared);
  return appPage({ ...shared, username, runAiProviderTest });
}

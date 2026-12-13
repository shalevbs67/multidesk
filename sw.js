// Service worker: מטמון לעבודה בלי רשת.
// חשוב: בכל שינוי בקבצים יש להעלות את מספר הגרסה ב-C, ולהוסיף כל קובץ חדש ל-F
// (הבדיקה tests/static.test.js מוודאת שכל קבצי css/ ו-js/ מופיעים כאן).
const C='md-shell-v29',F=['./','index.html','manifest.json','icon-192.png','icon-512.png','icon-180.png',
'css/base.css','css/theme-v2.css','css/asset-picker.css','css/theme-v3.css','css/home.css','css/ai-room.css','css/committee.css','css/chat.css','css/anatomy.css',
'js/core/utils.js','js/core/state.js','js/core/storage.js','js/core/archive.js',
'js/data/assets.js','js/data/market.js','js/data/sources.js','js/data/intraday.js',
'js/signals/indicators.js','js/signals/strategies.js','js/signals/backtest.js','js/signals/signals-ui.js','js/signals/quick-view.js','js/signals/history.js','js/signals/quality-gate.js','js/signals/strategy-report.js','js/signals/live-scenarios.js','js/signals/export.js','js/signals/ma-stack.js','js/signals/day-desk.js','js/signals/day-desk-ui.js',
'js/charts/tradingview.js','js/charts/analysis.js','js/charts/maps.js','js/charts/zones.js','js/charts/smart-tools.js','js/charts/structure.js','js/charts/live-chart.js',
'js/academy/content.js','js/academy/data.js','js/academy/academy.js','js/academy/lessons-extra.js','js/academy/patterns.js','js/academy/scenarios.js',
'js/news/sessions-events.js','js/news/morning.js',
'js/workspace/routine.js','js/workspace/performance.js','js/workspace/publish.js','js/workspace/protect.js','js/workspace/experiments.js','js/workspace/lab.js','js/workspace/report.js','js/workspace/arena.js','js/workspace/achievements.js',
'js/committee/ai-room.js','js/committee/engine.js','js/committee/skills.js','js/committee/signals-bridge.js','js/committee/six.js','js/committee/desk.js','js/committee/anatomy.js',
'world/index.html','world/css/world.css','world/vendor/three.bundle.js','world/js/ta.js','world/js/data.js','world/js/knowledge.js','world/js/agents.js','world/js/debate.js','world/js/draw.js','world/js/people.js','world/js/scene.js','world/js/rooms.js','world/js/controls.js','world/js/ui.js','world/js/main.js','world/js/roster.js','world/js/learn.js','world/js/evo.js','world/js/talk.js','world/js/audio.js','world/js/specs.js','world/js/mind.js','world/js/chat.js','world/js/council.js','world/js/panels.js','world/js/tour.js','world/js/fx.js','world/js/hypo.js','world/js/live.js','world/js/livedraw.js','world/js/classic.js','world/js/store.js',
'js/app/shell.js','js/app/asset-picker.js','js/app/nav.js','js/app/home.js','js/app/command-palette.js','js/app/pwa.js','js/app/chat.js','js/app/main.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));});

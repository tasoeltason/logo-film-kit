import fs from 'fs';
const s=fs.readFileSync('src/logo.svg','utf8');const LOGO=[...s.matchAll(/<path[^>]*? d="([^"]+)"/g)].map(m=>m[1]);
const logo=(h,c,o=1)=>`<svg viewBox="0 0 911 168" height="${h}" fill="${c}" fill-rule="evenodd" opacity="${o}"><path d="${LOGO[0]}"/><path d="${LOGO[1]}"/></svg>`;
const ic=(d,z=20,w=1.6)=>`<svg width="${z}" height="${z}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
// layout measured from polymarket.com at 393px wide, dark theme
fs.writeFileSync('index.html',`<!doctype html><meta charset=utf-8><title>polymarket.mp4</title>
<style>@font-face{font-family:"Inter Variable";src:url("/node_modules/inter-ui/variable/InterVariable.woff2") format("woff2");font-weight:100 900}</style><link rel=stylesheet href="/node_modules/@fontsource/jetbrains-mono/500.css">
<style>*{box-sizing:border-box}body{margin:0;background:#000;width:1920px;height:1080px;overflow:hidden;position:relative;color:#fff}
#c{position:absolute;inset:0}#stage{position:absolute;inset:0;perspective:2400px}
#phone{position:absolute;left:50%;top:0;width:417px;height:898px;margin-left:-208.5px;border-radius:66px;padding:12px;transform-origin:50% 0;background:linear-gradient(115deg,#aab2c2,#3a4152 16%,#11141d 50%,#565f75 86%,#ccd3e2);box-shadow:0 0 0 1.5px #06070b,0 40px 110px rgba(46,92,255,.32)}
#scr{position:relative;width:393px;height:874px;border-radius:55px;background:#0D0E13;overflow:hidden;font:600 14px/16px "Inter Variable",sans-serif;font-feature-settings:"cv11";letter-spacing:-.09px;box-shadow:0 0 0 4px #000}
#scr>*{position:absolute}.g{color:#B6BAC3}.row{display:flex;align-items:center}
.isl{left:134px;top:11px;width:125px;height:36px;border-radius:18px;background:#000}
.chip{height:32px;border-radius:16px;background:#1C1F27;display:flex;align-items:center;padding:0 13px;font-size:13px;gap:6px}
.btn{top:0;height:48px;width:174px;border-radius:9px;display:flex;align-items:center;justify-content:center;gap:5px;font-size:15px;font-variant-numeric:tabular-nums;position:absolute}.btn i{font-style:normal;opacity:.7}
#yes{left:16px;background:#33782F;box-shadow:inset 0 -4px #286026}#no{left:203px;background:#CC3027;box-shadow:inset 0 -4px #A3261F}
.tab{width:98px;text-align:center;font-size:11px;font-weight:500;display:grid;justify-items:center;gap:6px}
svg{display:block;flex:none}text{font:12px Arial;letter-spacing:0;fill:#A9ADB8}</style>
<canvas id=c width=1920 height=1080></canvas>
<div id=stage><div id=phone><div id=scr>
<div class=isl></div><div style="left:44px;top:22px;font-size:16px">9:41</div>
<svg style="left:295px;top:22px" width=70 height=14 viewBox="0 0 70 14" fill="#fff"><rect x=0 y=8 width=3 height=5 rx=1 /><rect x=5 y=6 width=3 height=7 rx=1 /><rect x=10 y=3 width=3 height=10 rx=1 /><rect x=15 y=0 width=3 height=13 rx=1 /><path d="M24 4.6a11 11 0 0 1 15 0M26.7 7.6a7 7 0 0 1 9.600 0M29.500 10.400a3 3 0 0 1 4 0" fill=none stroke="#fff" stroke-width=2 /><rect x=45.500 y=.5 width=21 height=12 rx=3.500 fill=none stroke="#fff" opacity=.45 /><rect x=47 y=2 width=18 height=9 rx=2 /></svg>
<div style="left:16px;top:68px">${logo(21.5,'#fff')}</div><div style="left:299px;top:62px;width:74px;height:32px;border-radius:10px;background:#3862FF;display:grid;place-items:center">Sign up</div>
<div class="row g" style="left:16px;top:110px;gap:18px;height:40px;white-space:nowrap"><span>Trending</span><span class=row style="gap:7px">${ic('<path d="M10 2v16M13 4l4 1.500v9L13 16M7 5 5 5.700v8.600L7 15M2 7.500v5"/>',18,1.8)}Combos</span><span>Breaking</span><span>New</span><span class=row style="gap:6px"><b style="width:7px;height:7px;border-radius:9px;background:#E5332A"></b>Live</span></div>
<div style="left:0;top:153px;width:393px;height:1px;background:#24272F"></div>
<svg style="left:16px;top:178px" width=40 height=40 viewBox="0 0 40 40"><defs><linearGradient id=ig x1=0 y1=0 x2=1 y2=1><stop stop-color="#5B8BFF"/><stop offset=1 stop-color="#1B3FD6"/></linearGradient></defs><rect width=40 height=40 rx=7 fill="url(#ig)"/><text x=20 y=26.500 text-anchor=middle style="font:800 17px 'Inter Variable';fill:#fff;letter-spacing:-.5px">’27</text></svg>
<div class=g style="left:68px;top:178px;font-weight:540">Culture&nbsp; · &nbsp;New Year</div><div class="row g" style="left:331px;top:176px;gap:7px;color:#fff">${ic('<path d="M10 12.500V3M6.500 6 10 2.500 13.500 6M3.500 11v5h13v-5"/>',19)}${ic('<path d="M5 2.500h10v15l-5-4-5 4z"/>',19)}</div>
<div id=q style="left:68px;top:200px;width:232px;font-size:20px;line-height:24px;letter-spacing:-.2px"></div>
<div class=row style="left:16px;top:270px;gap:8px"><div class=chip>Past ${ic('<path d="m5 8 5 5 5-5"/>',14,2)}</div><div class=chip>Dec 31, 2026</div><div class=chip style="background:#EEEFF1;color:#0D0E13">Dec 31, 2027</div></div>
<div class=row style="left:16px;top:327px;gap:12px"><span id=pct style="font-size:20px;line-height:24px;letter-spacing:0;color:#3862FF;font-variant-numeric:tabular-nums"></span><span id=up style="color:#3FA13B;font-size:12px"></span></div><div style="left:246px;top:328px">${logo(23.5,'#fff',.2)}</div>
<svg style="left:0;top:372px;overflow:visible" width=393 height=250><g stroke="#fff" stroke-opacity=.2 stroke-dasharray="1 4">${[0,1,2,3,4].map(i=>`<path d="M16 ${14+i*52}.5H338"/>`).join('')}</g>${[100,75,50,25,0].map((v,i)=>`<text x=346 y=${18+i*52}>${v}%</text>`).join('')}
<rect x=20 y=196 width=143 height=17 rx=6 fill="#262932"/><text x=26 y=208.500 style="font:600 11px 'Inter Variable';fill:#B6BAC3">Source: Polymarket.com</text><text x=22 y=240>Jan</text><text x=283 y=240>Dec</text>
<path id=ln fill=none stroke="#3D94F6" stroke-width=1.9 stroke-linejoin=round /><circle id=halo r=8.500 fill="#3D94F6" opacity=.35 /><circle id=dot r=4 fill="#3D94F6"/></svg>
<div style="left:16px;top:632px;font-size:13px;font-weight:500">$2,027,000 Vol.</div><div class="row g" style="left:160px;top:630px;gap:13px"><span>1H</span><span>1D</span><span>1W</span><span>1M</span><span style="color:#fff">MAX</span>${ic('<path d="M3 5h3l8 10h3M3 15h3l2.500-3M11.500 8 14 5h3M15 3l2 2-2 2M15 13l2 2-2 2"/>',18,1.5)}${ic('<circle cx=10 cy=10 r=2.500 /><path d="M10 2.500v2M10 15.500v2M2.500 10h2M15.500 10h2M4.700 4.700l1.400 1.400M13.900 13.900l1.400 1.400M4.700 15.300l1.400-1.400M13.900 6.100l1.400-1.400"/>',18,1.5)}</div>
<div class=row style="left:16px;top:670px;width:361px;height:72px;border-radius:15px;background:#1C1F27;padding:0 18px;font-size:16px;justify-content:space-between">Order Book ${ic('<path d="m4 7.500 6 6 6-6"/>',18,1.8)}</div>
<div style="left:0;top:716px;width:393px;height:158px;background:#0D0E13;border-top:1px solid #24272F"><div style="position:absolute;left:0;top:16px;width:393px"><div class=btn id=yes></div><div class=btn id=no></div></div>
<div class="row g" style="position:absolute;top:79px;left:0;width:393px;border-top:1px solid #24272F;padding-top:12px"><div class=tab style="color:#fff">${ic('<path d="M5 16a8 8 0 1 1 10 0M7.500 12.500l5-5"/><circle cx=7.700 cy=8 r=.6 /><circle cx=12.300 cy=12 r=.6 />',20,1.9)}Predict</div><div class=tab>${ic('<path d="M4 4v3M4 13v3M10 2v4M10 11v3M16 5v3M16 14v3"/><rect x=2.500 y=7 width=3 height=6 rx=1 /><rect x=8.500 y=6 width=3 height=5 rx=1 /><rect x=14.500 y=8 width=3 height=6 rx=1 />')}Perps</div><div class=tab>${ic('<circle cx=9 cy=9 r=6 /><path d="m13.500 13.500 4 4"/>')}Search</div><div class=tab>${ic('<path d="M3 5h14M3 10h14M3 15h14"/>')}More</div></div>
<div style="position:absolute;left:129px;top:145px;width:135px;height:5px;border-radius:3px;background:#fff"></div></div>
</div></div></div>
<script>window.LOGO=${JSON.stringify(LOGO)}</script><script type=module src="/src/film.js"></script>`);

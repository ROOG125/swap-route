// 換電導航（試用）：讀取已排定之換電路線，提供地圖導航、岔路放大圖及語音
{const rad=Math.PI/180,$=i=>document.getElementById(i),V='https://valhalla1.openstreetmap.de/',wait=t=>new Promise(r=>setTimeout(r,t)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const dec=s=>{let i=0,a=0,b=0,o=[];while(i<s.length)for(const k of[0,1]){let r=0,h=0,c;do{c=s.charCodeAt(i++)-63;r|=(c&31)<<h;h+=5}while(c>31);r=r&1?~(r>>1):r>>1;if(k){b+=r;o.push([a/1e6,b/1e6])}else a+=r}return o};
const far1=(a,b)=>Math.hypot((a[1]-b[1])*Math.cos(a[0]*rad),a[0]-b[0])*111.2,brn=(a,b)=>(Math.atan2((b[1]-a[1])*Math.cos(a[0]*rad),b[0]-a[0])/rad+360)%360,gap=(a,b)=>Math.abs((a-b+540)%360-180);
const get=async(u,o={},ms=30000)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{...o,signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}};
const EXP=/高架|快速|高速|國道|環東|匝道|交流道/;
// 路段依序累計里程；岔路為可駛入且方向相近之另一道路
function trail(T){const P=[],K=[],E=[];let d=0;for(const t of T){const s=dec(t.shape),at=[];s.forEach((p,i)=>{if(i)d+=far1(s[i-1],p);at.push(d);if(!P.length||i){P.push(p);K.push(d)}});for(const e of t.edges)E.push({a:at[e.begin_shape_index]??d,b:at[e.end_shape_index]??d,n:e.names||[],br:!!e.bridge,h0:e.begin_heading,h1:e.end_heading,x:(e.end_node?.intersecting_edges||[]).filter(x=>/^(road|ramp|turn_channel)$/.test(x.use)&&/^(forward|both)$/.test(x.driveability)).map(x=>x.begin_heading)})}
  const F=[];E.forEach((e,i)=>{const n=E[i+1];if(!n)return;const h=e.x.filter(x=>gap(x,n.h0)>=4&&gap(x,n.h0)<=55&&gap(x,e.h1)<=50&&gap(n.h0,e.h1)<=50);if(h.length)F.push({k:e.b,h})});return{P,K,E,F}}
const spot=(R,k)=>{let i=R.K.findIndex(x=>x>=k);if(i<1)return R.P[i<0?R.P.length-1:0];const t=(k-R.K[i-1])/(R.K[i]-R.K[i-1]||1);return[0,1].map(j=>R.P[i-1][j]+t*(R.P[i][j]-R.P[i-1][j]))};
const nearest=(R,p,lo=0,hi=1e9)=>{let b={d:9,k:0,h:0};for(let i=1;i<R.P.length;i++){if(R.K[i]<lo||R.K[i-1]>hi)continue;const a=R.P[i-1],c=R.P[i],x=Math.cos(a[0]*rad),u=(c[1]-a[1])*x,v=c[0]-a[0],w=(p[1]-a[1])*x,z=p[0]-a[0],t=Math.max(0,Math.min(1,(u*w+v*z)/(u*u+v*v||1))),d=Math.hypot(w-t*u,z-t*v)*111.2;if(d<b.d)b={d,k:R.K[i-1]+t*(R.K[i]-R.K[i-1]),h:brn(a,c)}}return b};
function detect(R,ways){const out=[],on=k=>R.E.some(e=>e.br&&k>=e.a-.005&&k<=e.b+.005),G=[];
  for(const e of R.E)if(e.br){const g=G.at(-1);if(g&&e.a-g.b<=.06){g.b=e.b;g.e.push(e)}else G.push({a:e.a,b:e.b,e:[e]})}
  // 路線旁之其他橋樑：同向並行、不在路線上，且起點位於岔路之後
  const J=new Map(),ky=p=>p[0].toFixed(6)+','+p[1].toFixed(6);for(const w of ways)J.set(ky(w.g.at(-1)),1);
  const S=[];for(const w of ways){const g=w.g,q0=nearest(R,g[0]),q1=nearest(R,g.at(-1));if(q0.d>.06&&q1.d>.06)continue;if(q1.k-q0.k<.02)continue;if(q0.d>.06||J.has(ky(g[0])))continue;let l=0,m=0,big=0;for(let i=1;i<g.length;i++){const L=far1(g[i-1],g[i]),n=Math.max(1,Math.ceil(L/.02)),h=brn(g[i-1],g[i]);l+=L;for(let j=0;j<n;j++){const t=(j+.5)/n,p=[0,1].map(z=>g[i-1][z]+t*(g[i][z]-g[i-1][z])),q=nearest(R,p,q0.k-.05,q0.k+l+.4);if(q.d<=.045&&gap(q.h,h)<=30&&!on(q.k)){m+=L/n;big=Math.max(big,q.d)}}}
    S.push({k:q0.k,p:g[0],m,big,n:w.n,same:m<.03&&on(q0.k+.02)&&q0.d<.004})}
  const fork=(k,p,fwd=.03)=>R.F.filter(f=>f.k>=k-.35&&f.k<=k+fwd&&(!p||f.h.some(h=>far1(spot(R,f.k),p)<.03||gap(h,brn(spot(R,f.k),p))<=45))).at(-1);
  for(const g of G){const len=g.b-g.a,f=fork(g.a);if(!f||len<.08)continue;const nm=[...g.e].sort((x,y)=>(y.b-y.a)-(x.b-x.a)).map(e=>e.n.find(n=>/橋$/.test(n))).find(Boolean),ex=R.E.some(e=>e.b>f.k&&e.a<g.b+.05&&e.n.some(n=>EXP.test(n)));
    const two=S.some(s=>!s.same&&s.m<.03&&s.k>f.k-.02&&s.k<g.a+.2&&s.n&&nm&&s.n!==nm);out.push({k:f.k,t:ex?'前方有高架，機車請看路牌':two?'前方有橋，請看路牌':'請上'+(nm||'橋'),u:ex||two?0:1})}
  // 橋上途中之下橋岔路：岔路前後均在同一段橋上；另一側為同名橋樑者，兩側皆可通行，不提醒
  for(const g of G)for(const f of R.F){if(f.k<g.a+.05||g.b-f.k<.08||out.some(o=>Math.abs(o.k-f.k)<.12))continue;const n=g.e.filter(e=>e.b>f.k-.3&&e.a<f.k+.3).flatMap(e=>e.n),p=spot(R,f.k);if(ways.some(w=>w.n&&n.includes(w.n)&&far1(w.g[0],p)<.03&&f.h.some(h=>gap(h,brn(w.g[0],w.g[1]))<4)))continue;const ex=n.some(x=>EXP.test(x));out.push({k:f.k,t:ex?'前方有高架，機車請看路牌':'請繼續走橋上，不要下橋',u:ex?0:1})}
  for(const s of S){if(s.m<.07||s.big<.004)continue;const f=fork(s.k,s.p);if(!f||out.some(o=>Math.abs(o.k-f.k)<.12))continue;out.push({k:f.k,t:'請走橋下，不要上橋',u:-1,n:s.n})}
  out.sort((a,b)=>a.k-b.k);return out.filter((o,i)=>!i||o.k-out[i-1].k>.12||o.t!==out[i-1].t).map(o=>({...o,p:spot(R,o.k)}))}
const tell=t=>$('what').textContent=t,m10=d=>d<1?Math.max(10,Math.round(d*100)*10)+' 公尺':d.toFixed(1)+' 公里';
// 轉彎種類：文字與箭頭
const U='M12 21V4M5 11l7-7 7 7',RT='M5 21v-8a4 4 0 0 1 4-4h11M14 3l6 6-6 6',LT='M19 21v-8a4 4 0 0 0-4-4H4M10 3L4 9l6 6',SR='M7 21v-7L17 5M9 4h9v9',SL='M17 21v-7L7 5M15 4H6v9',UT='M18 21V9a5 5 0 0 0-10 0v11M3 15l5 5 5-5';
const TURN={9:['靠右前方行駛',SR],10:['右轉',RT],11:['向右後方急轉',RT],12:['迴轉',UT],13:['迴轉',UT],14:['向左後方急轉',LT],15:['左轉',LT],16:['靠左前方行駛',SL],18:['走右側匝道',SR],19:['走左側匝道',SL],20:['走右側出口',SR],21:['走左側出口',SL],23:['靠右行駛',SR],24:['靠左行駛',SL],26:['進入圓環',RT],37:['靠右匯入',SR],38:['靠左匯入',SL]};
const FAST=/國道|快速|^(61|62|64|65|66|68|72|74|76|78|82|84|86|88)$/;
let N=null,map,mini,dot,on=0,sim=0,k=0,v=0,said={},lost=0,lock=null,watch=null,shown=null,last=null,hdg=null;
async function plan(){const L=store.get('swap-last');if(!L?.stops)throw Error('尚無排定的換電路線，請先於「換電路線規劃」排站。');
  let S=null;try{const r=await(await caches.open('swap-data')).match('latest.json');S=r&&(await r.json()).list}catch{}if(!S?.length)S=await(await fetch('stations.json')).json();
  const near=a=>S.reduce((x,s)=>far1([a.p,a.q],[s.p,s.q])<far1([a.p,a.q],[x.p,x.q])?s:x),crowd=s=>S.map(x=>far1([s.p,s.q],[x.p,x.q])).sort((a,b)=>a-b).slice(0,9).reduce((a,b)=>a+b,0),mid=([c,d])=>{const l=S.filter(s=>s.c===c&&s.d===d),o=l.find(s=>s.n.includes('公所'));return o||(l.length<5?l.reduce((x,s)=>crowd(s)<crowd(x)?s:x):near({p:l.reduce((a,s)=>a+s.p,0)/l.length,q:l.reduce((a,s)=>a+s.q,0)/l.length}))},c=/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/.exec(L.addr||'');
  let g=null;try{g=await new Promise((r,j)=>navigator.geolocation.getCurrentPosition(p=>r({p:p.coords.latitude,q:p.coords.longitude}),j,{timeout:8000,maximumAge:60000}))}catch{}
  const T=L.stops.map(i=>S.find(s=>s.id===i)).filter(Boolean),f=mid(L.f),e=c?near({p:+c[1],q:+c[2]}):mid(L.t),b=g?near(g):null,a=b&&far1([b.p,b.q],[f.p,f.q])<27?b:f;
  return[a,...T,e].filter((n,i,l)=>!i||n.id!==l[i-1].id)}
const TR={costing:'motorcycle',shape_match:'walk_or_snap',filters:{action:'include',attributes:['shape','edge.names','edge.bridge','edge.use','edge.begin_heading','edge.end_heading','edge.begin_shape_index','edge.end_shape_index','node.intersecting_edge.begin_heading','node.intersecting_edge.driveability','node.intersecting_edge.use']}};
const trace=o=>get(V+'trace_attributes',{method:'POST',body:JSON.stringify({...o,...TR})});
const turns=(l,base)=>{let c=0;const E=[],D=dec(l.shape).reduce((a,p,j,s)=>j?a+far1(s[j-1],p):0,0),m0=D/(l.maneuvers.reduce((a,m)=>a+m.length,0)||1);for(const m of l.maneuvers){if(TURN[m.type])E.push({k:base+Math.min(c*m0,D-.001),y:m.type,n:(m.begin_street_names||m.street_names||[]).find(x=>/[^\d]/.test(x))||''});c+=m.length}const z=l.maneuvers.at(-1).type;return{E,D,z:z===5?'右側':z===6?'左側':''}};
async function under(R,say){const W=new Map(),pts=[];let e=-1;for(const f of R.F)for(const x of[.08,.2]){const j=Math.floor((f.k+x)/.06)*.06;if(j>e){e=j;pts.push(spot(R,j))}}
  try{for(let i=0;i<pts.length;i+=25){say(`查詢橋下道路中（${Math.round(i/pts.length*100)}%）…`);for(const l of await get(V+'locate',{method:'POST',body:JSON.stringify({locations:pts.slice(i,i+25).map(p=>({lat:+p[0].toFixed(5),lon:+p[1].toFixed(5),radius:50})),costing:'motor_scooter',verbose:true})}))for(const x of l.edges||[])if(x.edge?.bridge){const g=dec(x.edge_info.shape);if(x.edge.forward===false)g.reverse();W.set(x.edge_id.value,{g,n:(x.edge_info.names||[]).find(n=>/橋$/.test(n))||''})}await wait(1100)}}catch{}
  return[...W.values()]}
async function build(Q){const id='3'+Q.map(s=>s.id).join(),old=store.get('swap-nav');if(old?.id===id)return old;const go=(c,l,m=5)=>get(V+'route?json='+encodeURIComponent(JSON.stringify({locations:l.map(n=>({lat:n.p,lon:n.q})),costing:c,costing_options:{[c]:{use_highways:0,use_tolls:0,use_ferry:0,maneuver_penalty:m}}})));
  const legs=[],alt={P:[],K:[]};let d=0;for(let i=0;i<Q.length-1;i+=9){tell('規劃機車路線中…');const l=Q.slice(i,i+10);let r;try{r=await go('motorcycle',l)}catch{await wait(1500);r=await go('motorcycle',l)}await wait(1100);let u=null;try{u=await go('motorcycle',l,90);await wait(1100)}catch{}const n=g=>g.maneuvers.filter(m=>TURN[m.type]).length;legs.push(...r.trip.legs.map((g,j)=>{const w=u?.trip.legs[j];return w&&n(w)<=n(g)-3&&w.summary.length<=g.summary.length*1.2?w:g}));try{for(const x of(await go('motor_scooter',l)).trip.legs)for(const p of dec(x.shape)){if(alt.P.length)d+=far1(alt.P.at(-1),p);alt.P.push(p);alt.K.push(d)}}catch{}await wait(1100)}
 
  const T=[];for(let i=0;i<legs.length;i++){tell(`核對橋樑與岔路中（${i+1}／${legs.length}）…`);T.push(await trace({encoded_polyline:legs[i].shape}));await wait(1100)}
  const R=trail(T),W=await under(R,tell);
  const B=detect(R,W).map(b=>b.u&&alt.P.length&&![.08,.12,.16].every(x=>nearest(alt,spot(R,b.k+x)).d<.003)?{...b,t:'前方有橋，請看路牌',u:0}:b);
  // 依各段起點里程換算轉彎及換電站位置
  const E=[];let base=0;legs.forEach((l,i)=>{const t=turns(l,base);E.push(...t.E);base+=t.D;E.push({k:base,s:i+1,e:i===legs.length-1,n:Q[i+1].n,z:t.z})});
  const q=R.K.at(-1)/base;E.forEach(x=>x.k*=q);for(const b of B)E.push({k:b.k,t:b.t,u:b.u});E.sort((a,b)=>a.k-b.k);
  const fast=R.E.filter(x=>x.n.some(n=>FAST.test(n))).reduce((a,x)=>a+x.b-x.a,0),o={id,P:R.P.map(p=>p.map(x=>+x.toFixed(6))),K:R.K.map(x=>+x.toFixed(4)),E,fast,Q:Q.map(s=>({n:s.n,p:s.p,q:s.q}))};store.set('swap-nav',o);return o}
// 語音：依序播報
let voice=null;const talk=t=>{if(!('speechSynthesis'in window))return;voice=voice||speechSynthesis.getVoices().find(x=>/zh[-_]TW/i.test(x.lang));const u=new SpeechSynthesisUtterance(t);u.lang='zh-TW';if(voice)u.voice=voice;u.rate=1.05;speechSynthesis.speak(u);(window.spoken=window.spoken||[]).push(t)};
const word=x=>x.t||(x.s?(x.e?'抵達終點附近的':'抵達換電站')+x.n+(x.z?'，在'+x.z:''):TURN[x.y][0]+(x.n?'，進入'+x.n:''));
const geo=P=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:P.map(p=>[p[1],p[0]])}});
function style(m,w){for(const l of m.getStyle().layers)if(l.type==='symbol'&&JSON.stringify(l.layout?.['text-field']||'').includes('name'))m.setLayoutProperty(l.id,'text-field',['coalesce',['get','name:zh-Hant'],['get','name'],['get','name:zh']]);
  m.addSource('way',{type:'geojson',data:geo(N.P)});const Y=m.getStyle().layers;for(const l of Y)if(l.type==='fill-extrusion')m.setLayoutProperty(l.id,'visibility','none');const top=Y[Y.findLastIndex(l=>l.type!=='symbol')+1]?.id;m.addLayer({id:'way0',type:'line',source:'way',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':w+5}},top);m.addLayer({id:'way',type:'line',source:'way',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#1a73e8','line-width':w}},top)}
function maps(){new ResizeObserver(()=>document.body.style.setProperty('--b',$('bot').offsetHeight+'px')).observe($('bot'));const o={style:'https://tiles.openfreemap.org/styles/liberty',attributionControl:{compact:true}},c=N.P[0];map=new maplibregl.Map({...o,container:'map',center:[c[1],c[0]],zoom:12});mini=new maplibregl.Map({...o,container:'zoom',center:[c[1],c[0]],zoom:17,pitch:55,interactive:false,attributionControl:false});
  map.on('load',()=>{style(map,8);N.Q.forEach((s,i)=>{const e=document.createElement('div');e.textContent=i?i===N.Q.length-1?'終':i:'起';e.style.cssText='width:30px;height:30px;border-radius:50%;background:#ffd21f;border:3px solid #14202b;font-weight:700;text-align:center;line-height:24px';new maplibregl.Marker({element:e}).setLngLat([s.q,s.p]).addTo(map)});whole()});mini.on('load',()=>style(mini,14));
  const e=document.createElement('div');e.innerHTML='<svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="21" fill="#fff" stroke="#1a73e8" stroke-width="2"/><path d="M23 7l11 28-11-7-11 7z" fill="#1a73e8"/></svg>';dot=new maplibregl.Marker({element:e,rotationAlignment:'map',pitchAlignment:'map'})}
const whole=()=>{if(!map)return;const b=new maplibregl.LngLatBounds;N.P.forEach(p=>b.extend([p[1],p[0]]));map.fitBounds(b,{padding:{top:$('top').offsetHeight+30,bottom:$('bot').offsetHeight+45,left:40,right:40},pitch:0,bearing:0,duration:0})};
// 岔路放大圖：以岔路為中心，沿行進方向顯示
function card(x){if(shown===x)return;shown=x;$('card').className=x?x.u>0?'':x.u<0?'down':'ask':'off';if(!x)return;$('cs').textContent=x.u>0?'↑':x.u<0?'↓':'！';$('cx').textContent=x.t;if(!mini)return;const p=spot(N,x.k+.06),h=brn(spot(N,x.k-.05),spot(N,x.k+.12));mini.resize();mini.jumpTo({center:[p[1],p[0]],bearing:h,zoom:17,pitch:55})}
const key=x=>x.k.toFixed(4)+(x.t||x.y||'s');
// 偏離路線：由目前位置重新規劃至下一站，其後沿用原路線。出發地 2 公里內不傳送位置
let full=null,ses=0,home=null,busy=0,next=0,gapT=20000;
const swapTo=M=>{N=M;for(const m of[map,mini])m?.getSource?.('way')?.setData(geo(N.P))};
async function reroute(p,h){const O=N,me=ses,x0=O.E.find(x=>x.s&&x.k>k+.02);if(!x0)return;busy=1;gapT=Date.now()-next<60000?Math.min(60000,gapT*1.5):20000;next=Date.now()+gapT;try{
  const to=O.Q.length===2||x0.e?O.Q.at(-1):O.Q[x0.s],r=await get(V+'route',{method:'POST',body:JSON.stringify({locations:[{lat:+p[0].toFixed(5),lon:+p[1].toFixed(5),...(h==null?{}:{heading:Math.round(h)%360,heading_tolerance:60})},{lat:to.p,lon:to.q}],costing:'motorcycle',costing_options:{motorcycle:{use_highways:0,use_tolls:0,use_ferry:0,maneuver_penalty:90}}})},12000);
  if(!on||me!==ses||!lost)return;const l=r.trip.legs[0],P=dec(l.shape),K=[0];for(let i=1;i<P.length;i++)K.push(K[i-1]+far1(P[i-1],P[i]));const D=K.at(-1),t=turns(l,0),off=D-x0.k;
  O.K.forEach((q,i)=>{if(q>x0.k+.001){P.push(O.P[i]);K.push(q+off)}});
  const M={...O,P,K,E:[...t.E,{...x0,k:D,z:t.z},...O.E.filter(x=>x!==x0&&x.k>x0.k+.001).map(x=>({...x,k:x.k+off}))]};
  swapTo(M);k=0;lost=0;said={...Object.fromEntries(Object.entries(said).filter(([q])=>q[0]==='v')),joined:1,last:Date.now()};card(null);talk('路線已更新');
  // 新路段之橋樑於背景查詢；未核對輕型機車通行，故上橋處僅提醒看路牌
  (async()=>{try{const i=K.findIndex(q=>q>=.15),S=P.slice(i,K.findIndex(q=>q>=D-1e-6)+1);if(i<0||S.length<2)return;await wait(1100);const R=trail([await trace({shape:S.map(a=>({lat:a[0],lon:a[1]}))})]);await wait(1100);const B=detect(R,await under(R,()=>{}));if(N!==M)return;
    for(const b of B){const n=nearest(M,b.p,0,D);if(n.d<.03&&n.k>k+.05)M.E.push({k:n.k,...(b.u>0?{t:'前方有橋，請看路牌',u:0}:{t:b.t,u:b.u})})}M.E.sort((a,b)=>a.k-b.k)}catch{}})()
 }catch{if(on&&me===ses&&lost){next=Date.now()+30000;if(!said.fail){said.fail=1;talk('無法重新規劃路線，請停車後改用 Google 地圖')}}}finally{busy=0}}
// 比對路線位置：兼顧距離、行進方向與先後順序，避免進出同一道路時錯認
function match(p,h,s,all){let b={d:9,k:0,h:0,c:99};const go=h!=null&&s>=8,st=N.E.find(x=>x.s&&x.k>k+.02&&!said['v'+x.n])?.k??1e9;for(let i=1;i<N.P.length;i++){if(!all&&(N.K[i]<k-.15||N.K[i-1]>k+.8))continue;const a=N.P[i-1],c=N.P[i],x=Math.cos(a[0]*rad),u=(c[1]-a[1])*x,v=c[0]-a[0],w=(p[1]-a[1])*x,z=p[0]-a[0],t=Math.max(0,Math.min(1,(u*w+v*z)/(u*u+v*v||1))),d=Math.hypot(w-t*u,z-t*v)*111.2;if(d-.2>b.c)continue;const q=N.K[i-1]+t*(N.K[i]-N.K[i-1]),y=brn(a,c),rev=go&&gap(y,h)>120,e=d+(rev?.1:0)+(said.joined?(q<k?Math.min(.05,(k-q)*.5):Math.min(.03,(q-k)*.05))+(q>st+.02?.03:0):0);if(e<b.c)b={d,k:q,h:y,c:e,rev}}return b}
let still=0,moved=0;
function step(p,s,h,acc=0){ // p 位置、s 時速、h 行進方向、acc 定位誤差（公尺）
  const now=Date.now(),k0=k;for(const x of N.E)if(x.s&&!said['v'+x.n]){const q=N.Q.find(q=>q.n===x.n);if(q&&far1(p,[q.p,q.q])<.12)said['v'+x.n]=1}
  let n=match(p,h,s);if(n.d>.045||n.rev){const a=match(p,h,s,1);if(a.d<=.045&&!a.rev||n.d>.045)n=a}
  const ok=n.d<=.045&&!n.rev;if(ok){k=n.k;lost=0;last=p}else lost++;
  const c=ok?spot(N,k):p,b=ok&&(h==null||s<8)?n.h:h??0;if(hdg===null||s>=5||sim)hdg=b;if(map)dot.setLngLat([c[1],c[0]]).setRotation(hdg).addTo(map)&&map.easeTo({center:[c[1],c[0]],bearing:hdg,pitch:55,zoom:s>60?15.6:16.6,offset:[0,120],duration:sim?200:900,easing:t=>t});
  if(s<5)still||=now;else if(s>8){moved=still&&now-still>=20000?1:moved;still=0}
  if(!ok){card(null);if(lost<3)return;const S=N.E.find(x=>x.s&&said['v'+x.n]&&N.Q.some(q=>q.n===x.n&&far1(p,[q.p,q.q])<.15));if(S){$('dist').textContent='換電站附近';tell(S.n);return}$('arw').setAttribute('d',n.rev?UT:U);$('dist').textContent=n.rev?'行駛方向相反':'不在路線上';const out=!sim&&home&&far1(home,p)>2,J=said.joined;if(!said.off&&(J||lost>20&&s>8)){said.off=1;talk(n.rev?'行駛方向與路線相反':J?'已偏離路線':'尚未進入路線')}
    if(out&&!busy&&s>8&&lost>(n.rev?5:J?3:20)&&(n.rev||n.d>Math.max(.06,acc/1000+.03))&&now>next){if(navigator.onLine)reroute(p,h);else if(!said.fail){said.fail=1;talk('目前沒有網路，無法重新規劃路線')}}
    tell(busy?'重新規劃路線中…':n.rev?'請於安全處迴轉':'距路線 '+m10(n.d)+(J?'，請於安全處迴轉或改用 Google 地圖':'，請先騎往路線'));return}
  if(said.off){said.off=said.fail=0;talk(said.joined?'已回到路線':'已進入路線')}
  if(said.joined&&k-k0>.05&&now-said.last<30000)for(const x of N.E)if(x.s&&!x.e&&x.k>k0&&x.k<k-.02&&!said['v'+x.n]){said['v'+x.n]=1;talk('已駛過'+x.n+'，如需換電請迴轉')}
  said.joined=1;said.last=now;
  const A=N.E.map((x,i)=>({x,i,d:x.k-k})).filter(o=>o.d>-.015),a=A[0];if(!a){done();return}
  const far=Math.max(.3,Math.min(.6,s*12/3600)),close=Math.max(.06,s*5/3600);
  // 停車 20 秒以上再出發時，重報下一個動作
  if(moved){moved=0;const u=A.find(o=>!(o.x.s&&said['v'+o.x.n])),f=u&&key(u.x);if(u&&u.d<.25&&said[f+'b'])said[f+'b']=0;else if(u&&!said[f+'b']&&N.E.some(x=>x.s&&x.k<=k+.05&&x.k>k-.3)){said[f+'a']=u.d<.4?1:said[f+'a'];talk('繼續導航，前方'+m10(u.d).replace(/ /g,'')+'，'+word(u.x))}}
  for(const[i,o]of A.slice(0,3).entries()){const f=key(o.x),near=o.x.t?Math.max(.12,close):close,z=A[i+1];if(o.d<=near&&!said[f+'b']){said[f+'b']=said[f+'a']=1;const c=z&&z.x.k-o.x.k<.15&&!o.x.s&&!said[key(z.x)+'b'];if(c)said[key(z.x)+'a']=1;talk(word(o.x)+(c?'，接著'+word(z.x):''));if(o.x.e){const m=ses;setTimeout(()=>m===ses&&done(),4000)}}else if(o.d<=far&&!said[f+'a']&&(!i||A.slice(0,i).every(q=>said[key(q.x)+'b']||o.x.k-q.x.k<.03))){said[f+'a']=1;if(o.d>near+.08)talk('前方'+m10(o.d).replace(/ /g,'')+'，'+word(o.x))}}
  const br=A.find(o=>o.x.t&&o.d<.4);card(br?br.x:null);
  $('arw').setAttribute('d',a.x.y?TURN[a.x.y][1]:a.x.u<0?'M12 3v17M5 13l7 7 7-7':U);$('dist').textContent=m10(Math.max(0,a.d));tell(word(a.x));
  const st=A.find(o=>o.x.s);$('next').textContent=st?(st.x.e?'終點附近：':'下一站：')+st.x.n:'';$('info').textContent=(st?'尚餘 '+m10(Math.max(0,st.d))+'　':'')+'時速 '+Math.round(s)+'　全程尚餘 '+m10(N.K.at(-1)-k)}
const awake=async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch{}};
function run(s){if(on)return;on=1;ses++;full=N;next=0;sim=s;said={};shown=null;hdg=null;lost=0;k=0;still=moved=0;window.spoken=[];speechSynthesis?.cancel();talk(s?'開始模擬行駛':'開始導航');awake();for(const b of['go','sim','see'])$(b).hidden=true;$('stop').hidden=false;
  if(s){let x=0;const f=()=>{if(!on)return;x+=window.leap||.012;if(x>=N.K.at(-1))x=N.K.at(-1);step(spot(N,x),45,null);if(on)watch=setTimeout(f,window.tick||250)};f()}
  else{fixT=Date.now();old=[];run1=1;locate();guard(ses)}}
let fixT=0,old=[],weak=0,run1=1;
const locate=()=>watch=navigator.geolocation.watchPosition(({coords:c})=>{if(!on)return;weak=c.accuracy>80;if(weak)return;const p=[c.latitude,c.longitude],t=Date.now();home??=p;fixT=t;old=old.filter(o=>t-o.t<6000);let v=c.speed,h=c.speed>1.5&&c.heading>=0?c.heading:null;const o=old.find(o=>t-o.t>=2500);if(v==null||v<0){const d=o?far1(o.p,p):0;v=d>.012?d*1e6/(t-o.t):0;if(d>.02)h=brn(o.p,p)}old.push({t,p});run1=v*3.6>8;if(said.gps){said.gps=0;talk('定位已恢復')}step(p,v*3.6,h,c.accuracy)},e=>tell(e.code===1?'請允許使用位置':'無法取得位置，請稍候…'),{enableHighAccuracy:true,maximumAge:1000,timeout:20000});
const guard=m=>setTimeout(()=>{if(!on||m!==ses)return;const g=Date.now()-fixT;if(g>10000&&(run1||weak)){card(null);$('dist').textContent=weak?'定位訊號不佳':'定位中斷';tell('等待定位訊號，請依路牌行駛');if(g>20000&&!said.gps){said.gps=1;talk('定位訊號中斷')}}guard(m)},5000);
function done(){if(!on)return;on=0;sim?clearTimeout(watch):navigator.geolocation.clearWatch(watch);lock?.release?.();lock=null;ses++;card(null);dot?.remove();$('stop').hidden=true;if(N!==full)swapTo(full);ready()}
function ready(){const t=N.E.filter(x=>x.y).length,b=N.E.filter(x=>x.t).length;$('dist').textContent=`全程 ${N.K.at(-1).toFixed(0)} 公里`;tell(`轉彎 ${t} 次，橋樑提醒 ${b} 處`);const S=[0,...N.E.filter(x=>x.s).map(x=>x.k)],far=Math.max(...S.slice(1).map((x,i)=>x-S[i])),lim=store.get('swap-last')?.range;$('next').textContent=(N.Q.length>2?`途經換電站 ${N.Q.length-2} 站`:'途中無須換電')+`，單段最長 ${far.toFixed(0)} 公里`;$('info').innerHTML=(far>lim*.8?'<span class="bad">單段里程已逾設定滿電里程之八成，請留意電量。</span><br>':'')+(N.fast>.3?`<span class="bad">路線含快速公路名稱之路段 ${N.fast.toFixed(1)} 公里，請先檢視路線，並以路牌為準。</span><br>`:'')+'導航期間請保持本頁開啟；測速請搭配神盾。<br>偏離或尚未進入路線時，將傳送當時位置至 OpenStreetMap 道路服務以重新規劃；出發地 2 公里內不傳送。';for(const x of['go','sim','see'])$(x).hidden=false;whole()}
$('go').onclick=()=>run(0);$('sim').onclick=()=>run(1);$('stop').onclick=done;
$('see').onclick=()=>{$('list').innerHTML='<button id="x" class="p" style="width:100%">關閉</button><ol style="padding-left:28px">'+N.E.map(x=>`<li>${esc(word(x))}<div style="color:#50616f;font-size:14px">約 ${x.k.toFixed(1)} 公里處</div></li>`).join('')+'</ol>';$('list').hidden=false;$('x').onclick=()=>$('list').hidden=true};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on){awake();if(!sim&&Date.now()-fixT>8000){navigator.geolocation.clearWatch(watch);locate()}}});
(async()=>{try{const Q=await plan();if(Q.length<2)throw Error('路線過短，無須導航。');N=await build(Q);try{maps()}catch{map=mini=dot=null;$('map').innerHTML='<p style="margin:0;padding:120px 16px;text-align:center">此裝置無法顯示地圖，文字及語音仍可使用。</p>'}ready()}catch(e){tell(/[一-龥]/.test(e.message)?e.message:'路線載入失敗，請確認網路後重新開啟本頁。')}})()}

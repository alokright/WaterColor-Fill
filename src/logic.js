(function(){
const NAMES={coral:'coral',yellow:'yellow',green:'green',blue:'blue',violet:'violet',brown:'brown',blank:'grey'};
const PAL={
  paint:{coral:'#E8604C',yellow:'#F2B632',green:'#3FA66B',blue:'#3D8BE0',violet:'#8B5BD6',brown:'#A0673C',blank:'#A9A294',rope:'#EFEBDF',hidden:'#4F4C46',wrap:'#C9C4B6'},
  lights:{coral:'#FF5A4A',yellow:'#FFC53D',green:'#3EE08A',blue:'#38C6FF',violet:'#FF5FC8',brown:'#FFF1D6',blank:'#7C86A8',rope:'#C3CAE6',hidden:'#39437A',wrap:'#8E9AD0'}
};
PAL.canvas=PAL.paint;
const REG=['coral','yellow','green','blue','violet','brown'];
let ROWY=560, BB=null; const isNew=()=>theme==='canvas', VH=867, BOARD={x0:16,x1:374,y0:92,y1:514}, CANVAS={x:12,y:608,w:366,h:250};
const svg=document.getElementById('board'), NS='http://www.w3.org/2000/svg';
let S, LV, T, BLOCK, theme='canvas', ends={}, mids={}, secOf={}, fillList=[], linkIdx={}, pending=null, hintTimer=null, dimHeld=false, showNext=true, WIN={s:1,tx:0,ty:190,w:300,h:300}, B={s:1,tx:0,ty:50}, PIC={s:.42,tx:113,ty:624};

// A slot shows a colour and takes any track of that colour. Every track you clear is
// restored in the picture, and a part floods with colour once all of its tracks are back.
function openSlot(k){
  if(S.queue.length){const c=S.queue.shift(),i=S.ptr[c]||0; S.ptr[c]=i+1; S.slots[k]={c,need:LV.sections[c][i].need,n:0,items:[]};}
  else S.slots[k]=null;
}
function slotFor(c){return S.slots.findIndex(o=>o&&o.c===c&&o.n<o.need);}
function partDone(c,k){return LV.sections[c][k].tracks.every(t=>S.inked.has(t));}
function reset(){
  LV=LEVELS[+document.getElementById('level').value||0]; T=LV.T; BLOCK=LV.BLOCK; ends={}; mids={};
  const p=document.createElementNS(NS,'path'); svg.appendChild(p);
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const t in T){p.setAttribute('d',T[t].d);const L=p.getTotalLength(),a=p.getPointAtLength(0),b=p.getPointAtLength(L),m=p.getPointAtLength(L/2);
    ends[t]=[{x:a.x,y:a.y},{x:b.x,y:b.y}]; mids[t]={x:m.x,y:m.y};
    try{const bb=p.getBBox(); x0=Math.min(x0,bb.x);y0=Math.min(y0,bb.y);x1=Math.max(x1,bb.x+bb.width);y1=Math.max(y1,bb.y+bb.height);}catch(e){}}
  BB=x1>x0?{x0,y0,x1,y1}:null; layout();
  fillList=[]; linkIdx={}; let li=0; for(const t in T){const k=T[t].link; if(k&&linkIdx[t]===undefined){linkIdx[t]=linkIdx[k]=li++;}}
  secOf={};
  for(const c in LV.sections) LV.sections[c].forEach((s,k)=>{ s.tracks.forEach(t=>secOf[t]=k); if(!s.fill) return; p.setAttribute('d',s.fill); let a=0; try{const bb=p.getBBox(); a=bb.width*bb.height;}catch(e){} fillList.push({c,k,d:s.fill,a}); });
  fillList.sort((x,y)=>y.a-x.a);
  p.remove();
  S={cleared:new Set(),slots:new Array(LV.open).fill(null),queue:LV.queue.slice(),ptr:{},inked:new Set(),spare:new Array(LV.spare).fill(null),gap:null,secDone:{},busy:false,status:'play',flash:null,wake:null,fx:null,overflow:null,hint:false,maxSpare:0};
  for(let k=0;k<LV.open;k++) openSlot(k);
  pending=null; devHeader(); hud(); render(); clearTimeout(hintTimer); TIPS.forLevel(LV,armHint);
  try{localStorage.setItem('stitch.level',String(LV.num));}catch(e){}
}
// Canvas theme fits the board and the picture to their areas; the earlier themes keep their fixed layout.
function layout(){
  ROWY=isNew()?560:592; B={s:1,tx:0,ty:50}; PIC={s:.42,tx:195-195*.42,ty:624};
  if(!BB) return;
  const bw=BB.x1-BB.x0,bh=BB.y1-BB.y0,cx=(BB.x0+BB.x1)/2,cy=(BB.y0+BB.y1)/2;
  const sc=Math.min(300/(bw+24),340/(bh+24),1.3); WIN={s:sc,tx:195-cx*sc,ty:468-cy*sc,w:bw*sc,h:bh*sc};
  if(!isNew()) return;
  const sb=Math.min((BOARD.x1-BOARD.x0-30)/bw,(BOARD.y1-BOARD.y0-30)/bh,1.12); B={s:sb,tx:195-cx*sb,ty:(BOARD.y0+BOARD.y1)/2-cy*sb};
  const sp=Math.min((CANVAS.w-52)/bw,(CANVAS.h-52)/bh,1.1); PIC={s:sp,tx:195-cx*sp,ty:CANVAS.y+CANVAS.h/2-cy*sp};
}
function devHeader(){
  const d=LV.diff,el=document.getElementById('dev');
  let pips=''; for(let i=1;i<=10;i++) pips+=`<i class="${i<=d?'on':''}"></i>`;
  const chip=(k,v)=>`<span class="chip"><b>${k}</b> ${v}</span>`;
  const specials=[]; let nb=0,nt=0,nm=0,nl=0; for(const t in T){const v=T[t]; if(v.c==='blank')nb++; if(v.thick)nt++; if(v.mystery)nm++; if(v.link)nl++;}
  if(nb)specials.push(nb+' blank'); if(nt)specials.push(nt+' thick'); if(nm)specials.push(nm+' mystery'); if(nl)specials.push((nl/2)+' linked pairs');
  const legend=[]; if(nb)legend.push('Grey rope tracks have no colour: tap to remove them, no slot is used.'); if(nt)legend.push('Thick tracks with ringed beads carry two beads.'); if(nm)legend.push('Dark wrapped tracks hide their colour until nothing holds them.'); if(nl)legend.push('Tracks with the same badge are linked: one tap clears both, and both must be free.');
  const needs=[...new Set(Object.values(LV.sections).flat().map(s=>s.need))].sort().join(', ');
  el.innerHTML=`<div class="devtop"><span class="lvl">LEVEL ${LV.num}</span><span class="dname">${LV.name}</span><span class="diff">DIFFICULTY ${d} / 10</span></div>
  <div class="bar" role="img" aria-label="Difficulty ${d} of 10">${pips}</div>
  <div class="chips">${chip('Set',LV.cat)}${chip('Colours',LV.colours)}${chip('Tracks',LV.tracks)}${chip('Outlined slots',LV.open)}${chip('Spare slots',LV.spare)}${chip('Beads per slot',needs)}${chip('Order',LV.order)}${specials.length?chip('Special',specials.join(', ')):''}</div>
  <div class="chips">${chip('Careful script wins',LV.scriptWin+'%')}${chip('Planner script wins',LV.plannerWin+'%')}${chip('Random taps win',LV.randomWin+'%')}${chip('One more slot adds',(LV.rescueGain>=0?'+':'')+LV.rescueGain+' pts')}</div>
  <p class="test"><b>Testing:</b> ${LV.test}</p>${legend.length?`<p class="test"><b>How to read it:</b> ${legend.join(' ')}</p>`:''}`;
}
function hud(){
  const d=LV.diff,tag=document.getElementById('hudTag');
  document.getElementById('hudLevel').textContent='Level '+LV.num;
  tag.textContent=(d<=2?'Easy':d<=4?'Normal':d<=6?'Hard':d<=8?'Very hard':'Extreme')+' \u00b7 D'+d;
  tag.className='htag'+(d>=7?' vhard':(d>=5?' hard':''));
  document.getElementById('phone').setAttribute('data-theme',theme);
}
function progress(){
  let total=0; for(const t in T) if(T[t].c!=='blank') total++; const done=S.inked.size;
  const pct=total?Math.round(100*done/total):0; document.getElementById('progFill').style.width=pct+'%'; document.getElementById('prog').setAttribute('aria-valuenow',pct);
}
function armHint(){clearTimeout(hintTimer);hintTimer=setTimeout(()=>{if(S.status==='play'){S.hint=true;if(!S.busy){S.fx=null;S.wake=null;render();}}},10000);}
function isFree(t){return (BLOCK[t]||[]).every(b=>S.cleared.has(b));}
function tappable(t){return isFree(t)&&(!T[t].link||S.cleared.has(T[t].link)||isFree(T[t].link));}
function isWanted(t){return tappable(t)&&(T[t].c==='blank'||slotFor(T[t].c)>=0);}
function shown(t){return (T[t].mystery&&!isFree(t))?'hidden':T[t].c;}
function fxc(kind,v){return S.fx&&S.fx[kind]===v;}

// ---------- sound and haptics (synthesised, no asset files) ----------
const FX=(function(){
  let ctx=null,sound=true,haptic=true,combo=0;
  try{sound=localStorage.getItem('stitch.sound')!=='0';haptic=localStorage.getItem('stitch.haptic')!=='0';}catch(e){}
  function ac(){ if(!sound) return null;
    try{ if(!ctx){const C=window.AudioContext||window.webkitAudioContext; if(!C) return null; ctx=new C();} if(ctx.state==='suspended') ctx.resume(); return ctx; }catch(e){return null;} }
  function tone(f,d,type,vol,when,slide){ const c=ac(); if(!c) return;
    try{ const t=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain(); o.type=type||'sine'; o.frequency.setValueAtTime(f,t);
      if(slide) o.frequency.exponentialRampToValueAtTime(slide,t+d);
      g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol||.15,t+.008); g.gain.exponentialRampToValueAtTime(0.0001,t+d);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+d+.03); }catch(e){} }
  function buzz(p){ if(!haptic) return; try{ if(navigator.vibrate) navigator.vibrate(p); }catch(e){} }
  const semi=n=>Math.pow(2,n/12), STEPS=[0,2,4,7,9,12,14,16,19,21,24];
  return {
    get sound(){return sound;}, get haptic(){return haptic;},
    setSound(v){sound=v;try{localStorage.setItem('stitch.sound',v?'1':'0');}catch(e){} if(v) this.ui();},
    setHaptic(v){haptic=v;try{localStorage.setItem('stitch.haptic',v?'1':'0');}catch(e){} if(v) buzz(10);},
    ui(){tone(620,.04,'sine',.07); buzz(5);},
    tap(){tone(880,.05,'sine',.10); buzz(6);},
    blocked(){combo=0; tone(160,.14,'square',.06,0,95); tone(110,.13,'triangle',.13,.02); buzz([10,35,10]);},
    land(){combo=Math.min(combo+1,STEPS.length-1); tone(523.25*semi(STEPS[combo]),.13,'triangle',.16); buzz(8);},
    spare(){combo=0; tone(196,.14,'sine',.18,0,150); buzz(12);},
    hop(){tone(740,.06,'sine',.09); buzz(5);},
    charge(){tone(659,.09,'triangle',.12); tone(880,.12,'triangle',.12,.07);},
    fill(){tone(392,.26,'sine',.14,0,784); [0,4,7,12].forEach((n,i)=>tone(784*semi(n),.15,'sine',.06,.08+i*.05)); buzz(16);},
    poof(){tone(320,.11,'sine',.07,0,640); buzz(5);},
    win(){[0,4,7,12,16].forEach((n,i)=>tone(523.25*semi(n),.3,'triangle',.14,i*.09)); buzz([15,40,25]);},
    lose(){tone(330,.22,'triangle',.14,0,220); tone(220,.32,'triangle',.14,.18,147); buzz([30,40,30]);}
  };
})();
// ---------- feature popups ----------
const TIPS=(function(){
  const C={coral:'#E8604C',yellow:'#F2B632',blue:'#3D8BE0',violet:'#8B5BD6',green:'#3FA66B',grey:'#A9A294',rope:'#EFEBDF',dark:'#4F4C46',wrap:'#C9C4B6',ink:'#2B2924'};
  const bead=(x,y,c,r)=>`<circle cx="${x}" cy="${y}" r="${r||9}" fill="${c}"/><circle cx="${x-3}" cy="${y-3}" r="${(r||9)*.28}" fill="#fff" opacity=".7"/>`;
  const line=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w||7}" stroke-linecap="round"/>`;
  const dk=h=>{const n=parseInt(h.slice(1),16),c=v=>Math.round(v*.76).toString(16).padStart(2,'0');return '#'+c(n>>16)+c(n>>8&255)+c(n&255);};
  const slot=(x,c,n,f)=>{const w=n*24+20;let o=`<rect x="${x}" y="54" width="${w}" height="40" rx="20" fill="${dk(c)}"/><rect x="${x}" y="51" width="${w}" height="40" rx="20" fill="${c}"/>`;for(let i=0;i<n;i++){const px=x+w/2+(i-(n-1)/2)*24;o+=i<(f||0)?`<circle cx="${px}" cy="71" r="9.5" fill="#fff"/><circle cx="${px}" cy="71" r="5.7" fill="${c}"/>`:`<circle cx="${px}" cy="71" r="9.5" fill="${dk(c)}"/><circle cx="${px}" cy="72.6" r="7.8" fill="#fff"/>`;}return o;};
  const spare=(x,c)=>`<rect x="${x+5}" y="61" width="26" height="26" rx="8" fill="#CDD1DE"/><rect x="${x+5}" y="58" width="26" height="26" rx="8" fill="#F3F4F8" stroke="#C5C9D6" stroke-width="2"/>`+(c?bead(x+18,71,c,8.5):'');
  const pal=`<rect x="4" y="43" width="232" height="60" rx="20" fill="#CDD1DE"/><rect x="4" y="39" width="232" height="60" rx="20" fill="#fff"/>`;
  const arrow=(x0,y0,x1,y1)=>`<path d="M${x0} ${y0} L${x1} ${y1}" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 6" fill="none"/><path d="M${x1} ${y1} l-7 -3 m7 3 l-3 -7" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round" fill="none"/>`;
  const svg=x=>`<svg viewBox="0 0 240 110" role="img" aria-hidden="true">${x}</svg>`;
  const badge=(x,y)=>`<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${C.ink}" stroke-width="2.2"/><path d="M${x} ${y-5} L${x+5} ${y+4} L${x-5} ${y+4} Z" fill="${C.ink}"/>`;
  const D={
    tap:{t:'Tap a track',x:'Tap a track and its two beads roll together. They fly to the slot of the same colour in the tray.',a:svg(line('M30 30 Q80 5 130 30',C.coral)+bead(30,30,C.coral)+bead(130,30,C.coral)+arrow(120,42,150,58)+slot(140,C.coral,2,1))},
    held:{t:'Held tracks',x:'A bead sitting on another track holds it in place. Clear the track that owns the bead first.',a:svg(line('M30 70 L210 70',C.yellow)+bead(30,70,C.yellow)+bead(210,70,C.yellow)+line('M120 70 L120 20',C.blue)+bead(120,70,C.blue)+bead(120,20,C.blue)+`<circle cx="120" cy="70" r="15" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-dasharray="3 5"/>`)},
    spare:{t:'Spare slots',x:'A colour that is not needed yet waits in a small square slot. If every one is full, the level ends.',a:svg(pal+slot(14,C.coral,2,0)+spare(104,C.blue)+spare(146,C.violet)+spare(188,null)+`<rect x="190" y="55" width="32" height="32" rx="10" fill="none" stroke="#E8483A" stroke-width="3"/>`+line('M40 24 Q70 6 100 24',C.blue)+bead(40,24,C.blue)+bead(100,24,C.blue)+arrow(98,34,116,50))},
    rope:{t:'Rope',x:'Grey rope has no colour. Tap it to remove it. It does not use any space in the tray.',a:svg(line('M30 60 Q80 15 130 60 Q170 95 210 55',C.grey,9)+`<path d="M30 60 Q80 15 130 60 Q170 95 210 55" fill="none" stroke="${C.rope}" stroke-width="3.4" stroke-dasharray="5 6"/>`+`<circle cx="30" cy="60" r="10" fill="${C.grey}"/><circle cx="30" cy="60" r="5.5" fill="none" stroke="${C.rope}" stroke-width="2.2"/><circle cx="210" cy="55" r="10" fill="${C.grey}"/><circle cx="210" cy="55" r="5.5" fill="none" stroke="${C.rope}" stroke-width="2.2"/>`)},
    thick:{t:'Thick tracks',x:'A thick track with ringed beads carries two beads. It fills two places at once.',a:svg(line('M26 30 Q70 5 114 30',C.yellow,13)+bead(26,30,C.yellow,12)+bead(114,30,C.yellow,12)+`<circle cx="26" cy="30" r="4.2" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="114" cy="30" r="4.2" fill="none" stroke="#fff" stroke-width="1.8"/>`+arrow(112,46,140,58)+slot(136,C.yellow,2,2))},
    bigslots:{t:'One, two or three beads',x:'A colour can ask for one, two or three beads. Count the holes in the slot.',a:svg(pal+slot(12,C.violet,1,0)+slot(60,C.blue,2,0)+slot(134,C.coral,3,1)+`<text x="120" y="32" text-anchor="middle" font-size="22" font-weight="800" fill="${C.ink}" font-family="system-ui,sans-serif">1 \u00b7 2 \u00b7 3</text>`)},
    oneslot:{t:'One colour at a time',x:'This level asks for one colour at a time. Everything else has to wait in the spare slots.',a:svg(pal+slot(22,C.green,2,0)+spare(104,null)+spare(146,null)+spare(188,null))},
    fewspare:{t:'Fewer spare slots',x:'This level has only two spare slots. Plan which colours you can afford to hold.',a:svg(pal+slot(14,C.coral,2,0)+slot(84,C.blue,2,0)+spare(160,null)+spare(202,null))},
    wrapped:{t:'Wrapped tracks',x:'A wrapped track hides its colour while something holds it. Free it to see what it is.',a:svg(line('M20 40 Q55 12 90 40',C.dark,8)+`<path d="M20 40 Q55 12 90 40" fill="none" stroke="${C.wrap}" stroke-width="2" stroke-dasharray="1 13" stroke-linecap="round"/>`+[20,90].map(x=>`<circle cx="${x}" cy="40" r="10" fill="${C.dark}"/><path d="M${x-10} 40 H${x+10} M${x} 30 V50" stroke="${C.wrap}" stroke-width="2.4"/>`).join('')+arrow(104,40,134,40)+line('M150 40 Q185 12 220 40',C.violet)+bead(150,40,C.violet)+bead(220,40,C.violet))},
    linked:{t:'Linked tracks',x:'Tracks with the same badge are linked. Tap one and both clear, so both must be free.',a:svg(line('M20 34 Q60 8 100 34',C.coral)+bead(20,34,C.coral)+bead(100,34,C.coral)+badge(60,21)+line('M140 80 Q180 54 220 80',C.blue)+bead(140,80,C.blue)+bead(220,80,C.blue)+badge(180,67))}
  };
  // Fixed by level: the popup shows every time that level is opened (not when the same level is retried).
  const AT={1:['tap'],2:['held'],3:['spare'],11:['rope'],13:['fewspare'],15:['thick'],17:['bigslots'],19:['oneslot'],21:['wrapped'],23:['linked']};
  try{localStorage.removeItem('stitch.tips');}catch(e){}
  let last=null,queue=[],open=false,done=null;
  const el=id=>document.getElementById(id);
  function show(){
    const k=queue[0],d=D[k]; el('tipTitle').textContent=d.t; el('tipText').textContent=d.x; el('tipArt').innerHTML=d.a;
    el('tipTag').textContent=(k==='tap'||k==='held'||k==='spare')?'HOW TO PLAY':'NEW';
    el('tipCount').textContent=queue.length>1?('1 of '+queue.length):''; el('tip').classList.add('on'); open=true; try{el('tipOk').focus();}catch(e){}
  }
  function next(){
    queue.shift();
    if(queue.length) show(); else { el('tip').classList.remove('on'); open=false; if(done) done(); }
  }
  return {
    get open(){return open;},
    init(){el('tipOk').addEventListener('click',()=>{FX.ui();next();});},
    forLevel(lv,cb){
      const retry=last===lv.num; last=lv.num;
      queue=retry?[]:(AT[lv.num]||[]).slice(); done=cb; el('tip').classList.remove('on'); open=false;
      if(queue.length) show(); else if(cb) cb();
    }
  };
})();
// ---------- beads ----------
function beadInner(c,r,on){
  const P=PAL[theme];
  if(c==='blank') return `<g opacity="${on===false?.6:1}"><circle r="${r}" fill="${P.blank}"/><circle r="${r*.55}" fill="none" stroke="${P.rope}" stroke-width="2.2"/><circle r="${r*.18}" fill="${P.rope}"/></g>`;
  if(c==='hidden') return `<circle r="${r}" fill="${P.hidden}"/><path d="M${-r} 0 H${r} M0 ${-r} V${r}" stroke="${P.wrap}" stroke-width="2.4"/><circle r="${r*.3}" fill="${P.wrap}"/>`;
  if(theme!=='lights') return on===false?`<circle r="${r}" fill="${P[c]}" opacity=".45"/><circle r="${r}" fill="none" stroke="${P[c]}" stroke-width="1.5"/>`
    :`<ellipse cx="0" cy="${r*.35}" rx="${r*.95}" ry="${r*.8}" fill="#000" opacity=".12"/><circle r="${r}" fill="${P[c]}"/><circle cx="${-r*.3}" cy="${-r*.32}" r="${r*.28}" fill="#fff" opacity=".7"/>`;
  return on===false?`<circle r="${r-1}" fill="#2B3556" stroke="${P[c]}" stroke-width="1.5" opacity=".9"/>`
    :`<circle r="${r-.5}" fill="${P[c]}" filter="url(#glow)"/><circle cx="${-r*.3}" cy="${-r*.3}" r="${r*.26}" fill="#fff"/>`;
}
// ---------- slot row ----------
const BLOBS={};
function blob(cx,cy,rx,ry,seed,j,n){
  const key=[rx,ry,seed,j,n].join(','); let pts=BLOBS[key];
  if(!pts){ let v=seed*9301+49297; const rnd=()=>{v=(v*9301+49297)%233280;return v/233280;}; pts=[];
    for(let i=0;i<n;i++){const a=2*Math.PI*i/n,k=1+(rnd()*2-1)*j; pts.push([rx*k*Math.cos(a),ry*k*Math.sin(a)]);} BLOBS[key]=pts; }
  const m=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],f=p=>(cx+p[0]).toFixed(1)+' '+(cy+p[1]).toFixed(1); let d='M'+f(m(pts[n-1],pts[0]));
  for(let i=0;i<n;i++) d+=' Q'+f(pts[i])+' '+f(m(pts[i],pts[(i+1)%n]));
  return d+' Z';
}
const NEXTX=[58,32];
function slotGeoC(){
  const cap=S.spare.length,needs=S.slots.map(s=>s?s.need:2);
  const tries=[[94,30,24,8,32],[94,24,18,6,32],[94,24,18,6,27],[70,22,16,5,27]]; let pick=tries[3];
  for(const t of tries){ const tot=needs.reduce((a,n)=>a+n*t[1]+t[2],0)+t[3]*(needs.length-1); if(t[0]+tot<=370-cap*t[4]-4){pick=t;break;} }
  const [x0,sp,pad,gap,step]=pick,size=step-6,h=[],o=[]; let x=x0;
  for(let i=0;i<cap;i++) h.push({x:370-size/2-(cap-1-i)*step,w:size,r:size/2});
  needs.forEach(n=>{const w=n*sp+pad;o.push({x:x+w/2,w,need:n,sp,pr:sp>=30?12:(sp>=24?10.5:9.5)});x+=w+gap;});
  return {o,h,div:x0-10};
}
function pipPos(k,i){const g=slotGeo().o[k];return [g.x+(i-(g.need-1)/2)*g.sp,ROWY];}
function heldPos(i){const g=slotGeo().h[i];return [g.x,ROWY+(isNew()?0:1)];}
function shade(hex,f){const n=parseInt(hex.slice(1),16),c=v=>Math.max(0,Math.min(255,Math.round(v*f)));return '#'+[c(n>>16),c(n>>8&255),c(n&255)].map(v=>v.toString(16).padStart(2,'0')).join('');}
function rowC(){
  const P=PAL[theme],dark=theme==='lights',G=slotGeo(),y=ROWY,H=72,t=y-H/2,D=G.div;
  const base=dark?'#1B2548':'#FFFFFF',edge=dark?'#0A0F28':'#CDD1DE',comp=dark?'#131B3C':'#ECEEF4',line=dark?'#2C3866':'#DDE0EA',cell=dark?'#0E1533':'#F3F4F8',cellE=dark?'#070B20':'#CDD1DE',cellL=dark?'#3A456B':'#C5C9D6';
  let o=`<rect x="12" y="${t+5}" width="366" height="${H}" rx="24" fill="${edge}"/><rect x="12" y="${t}" width="366" height="${H}" rx="24" fill="${base}"/>`;
  o+=`<path d="M36 ${t} H${D} V${t+H} H36 A24 24 0 0 1 12 ${t+H-24} V${t+24} A24 24 0 0 1 36 ${t} Z" fill="${comp}"/><path d="M${D} ${t} V${t+H}" stroke="${line}" stroke-width="2.5"/>`;
  // upcoming colours wait in the left compartment
  const one=D<70,nx=S.queue.slice(0,one?1:2),op=S.fx&&S.fx.opened!==undefined,NP=one?[[(12+D)/2,y-2,13]]:[[NEXTX[0],y-2,15],[NEXTX[1],y+5,10]]; let dabs='';
  for(let i=nx.length-1;i>=0;i--){ const [nxp,nyp,r]=NP[i],col=showNext?P[nx[i]]:(dark?'#3A456B':'#C9CDDA');
    dabs+=`<g opacity="${i?.55:1}">`+(i?'':`<circle cx="${nxp}" cy="${nyp+2.5}" r="${r}" fill="${showNext?shade(col,.76):(dark?'#2A3355':'#B4B9C9')}"/>`)+`<circle cx="${nxp}" cy="${nyp}" r="${r}" fill="${col}"/>`;
    if(!showNext) dabs+=`<text x="${nxp}" y="${nyp+r*.36}" text-anchor="middle" font-size="${r}" font-weight="800" fill="${dark?'#AEB8DC':'#4A4F5E'}" font-family="system-ui,sans-serif">?</text>`;
    dabs+='</g>'; }
  o+=`<g class="${op&&nx.length?'shift':''}">${dabs}</g>`;
  S.slots.forEach((s,k)=>{ if(S.gap===k) s=null;
    const g=G.o[k],h=52,x=g.x-g.w/2;
    if(!s){o+=`<rect x="${x}" y="${y-h/2}" width="${g.w}" height="${h}" rx="${h/2}" fill="none" stroke="${line}" stroke-width="2.5" stroke-dasharray="3 7" stroke-linecap="round"/>`;return;}
    const cls=fxc('opened',k)?'pour':(fxc('charge',k)?'charge':(fxc('land','o'+k)?'wob':'')),dk=shade(P[s.c],.76);
    o+=`<g class="${cls==='pour'&&k?'pourlift':''}" style="--lift:-34px"><g class="${cls}" style="--dx:${(NP[0][0]-g.x).toFixed(0)}px"><rect x="${x}" y="${y-h/2+4}" width="${g.w}" height="${h}" rx="${h/2}" fill="${dk}"/><rect x="${x}" y="${y-h/2}" width="${g.w}" height="${h}" rx="${h/2}" fill="${P[s.c]}"${dark?' filter="url(#glow)"':''}/>`;
    for(let i=0;i<s.need;i++){const [px,py]=pipPos(k,i),r=g.pr;
      o+= i<s.n ? `<g transform="translate(${px} ${py})"><g class="${fxc('land','o'+k)&&i===s.n-1?'land':''}"><circle r="${r}" fill="#fff"/><circle r="${r*.6}" fill="${P[s.c]}"/></g></g>`
                : `<circle cx="${px}" cy="${py}" r="${r}" fill="${dk}"/><circle cx="${px}" cy="${py+2}" r="${r-2}" fill="${dark?'#0E1533':'#fff'}"/>`;}
    o+='</g></g>';
  });
  const empty=S.spare.filter(h=>!h).length;
  G.h.forEach((g,i)=>{
    const c=S.spare[i]?S.spare[i].c:null,last=!c&&empty===1,r=g.r,rr=r*.6;
    o+=`<rect x="${g.x-r}" y="${y-r+3}" width="${2*r}" height="${2*r}" rx="${rr}" fill="${cellE}"/><rect class="${last?'warn':(fxc('lift',i)?'wob':'')}" x="${g.x-r}" y="${y-r}" width="${2*r}" height="${2*r}" rx="${rr}" fill="${last?(dark?'#3A1622':'#FDEBE8'):cell}" stroke="${last?'#E8483A':cellL}" stroke-width="${last?3:2}"/>`;
    if(fxc('land','h'+i)) o+=`<circle class="rip" cx="${g.x}" cy="${y}" r="${r}" fill="none" stroke="${c?P[c]:'#fff'}" stroke-width="2.5"/>`;
    if(c) o+=`<g transform="translate(${g.x} ${y})"><g class="${fxc('land','h'+i)?'land':''}">${beadInner(c,r-4)}</g></g>`;
  });
  return o;
}
// earlier themes: the palette row
const NEXTP=[36,57];
function slotGeoP(){
  const cap=S.spare.length,sr=cap>3?11:13,step=2*sr+5,hs=370-cap*step,h=[];
  for(let i=0;i<cap;i++) h.push({x:hs+sr+2.5+i*step,w:2*sr,r:sr});
  const needs=S.slots.map(s=>s?s.need:2); let sp=26,pad=22,gap=8;
  const tot=()=>needs.reduce((a,n)=>a+n*sp+pad,0)+gap*(needs.length-1);
  if(80+tot()>hs-4){sp=21;pad=18;gap=5;}
  const o=[];let x=80;
  needs.forEach(n=>{const w=n*sp+pad;o.push({x:x+w/2,w,need:n,sp});x+=w+gap;});
  return {o,h};
}
function rowP(){
  const P=PAL[theme],dark=theme==='lights',G=slotGeo();
  const base=dark?'#1B2548':'#F0E4CC',edge=dark?'#0C1230':'#D8C7A6',well=dark?'#0E1533':'#FAF3E3',wellE=dark?'#070B20':'#D2C09C';
  let o=`<path d="${blob(195,ROWY+5,184,38,7,.05,12)}" fill="${edge}"/><path d="${blob(195,ROWY,184,38,7,.05,12)}" fill="${base}"/>`;
  // next colours: two dabs of paint at the left edge
  const nx=S.queue.slice(0,2),op=S.fx&&S.fx.opened!==undefined; let dabs='';
  for(let i=nx.length-1;i>=0;i--){ const r=10-i*2.5;
    dabs+=`<path d="${blob(NEXTP[i],ROWY,r,r*.92,40+i,.16,9)}" fill="${showNext?P[nx[i]]:(dark?'#3A456B':'#D5CFC2')}" opacity="${1-.4*i}"/>`;
    if(!showNext) dabs+=`<text x="${NEXTP[i]}" y="${ROWY+4.5-i*.5}" text-anchor="middle" font-size="${13-i*2}" font-weight="700" fill="${dark?'#AEB8DC':'#5E5A52'}" font-family="system-ui,sans-serif">?</text>`; }
  o+=`<g class="${op&&nx.length?'shift':''}" style="--sh:21px">${dabs}</g>`;
  S.slots.forEach((s,k)=>{ if(S.gap===k) s=null;
    const g=G.o[k],rx=g.w/2,ry=g.need===1?26:30;
    if(!s){o+=`<path d="${blob(g.x,ROWY,rx-4,ry-4,11+k,.09,9)}" fill="${wellE}" opacity=".35"/>`;return;}
    const cls=fxc('opened',k)?'pour':(fxc('charge',k)?'charge':(fxc('land','o'+k)?'wob':''));
    o+=`<g class="${cls}" style="--dx:${(NEXTP[0]-g.x).toFixed(0)}px"><path d="${blob(g.x,ROWY,rx,ry,11+k,.09,9)}" fill="${P[s.c]}"/><path class="gloss" d="${blob(g.x-rx*.16,ROWY-ry*.3,rx*.6,ry*.26,5+k,.2,9)}" fill="#fff" opacity=".18"/>`;
    for(let i=0;i<s.need;i++){const [px,py]=pipPos(k,i);
      o+= i<s.n ? `<g transform="translate(${px} ${py})"><g class="${fxc('land','o'+k)&&i===s.n-1?'land':''}"><circle r="11" fill="#fff"/><circle r="7" fill="${P[s.c]}"/><circle cx="-2.2" cy="-2.2" r="2" fill="#fff" opacity=".7"/></g></g>`
                : `<circle cx="${px}" cy="${py}" r="10.5" fill="#000" opacity=".28"/><circle cx="${px}" cy="${py+1.5}" r="9" fill="#fff" opacity=".92"/>`;}
    o+='</g>';
  });
  const empty=S.spare.filter(h=>!h).length;
  G.h.forEach((g,i)=>{
    const c=S.spare[i]?S.spare[i].c:null,last=!c&&empty===1,y=ROWY;
    o+=`<circle cx="${g.x}" cy="${y}" r="${g.r}" fill="${wellE}"/><circle cx="${g.x}" cy="${y+1.5}" r="${g.r-1}" fill="${well}"/>`;
    if(last) o+=`<circle class="warn" cx="${g.x}" cy="${y+.5}" r="${g.r+3}" fill="none" stroke="#E8483A" stroke-width="3"/>`;
    if(fxc('land','h'+i)) o+=`<circle class="rip" cx="${g.x}" cy="${y+1}" r="${g.r}" fill="none" stroke="${c?P[c]:'#fff'}" stroke-width="2.5"/>`;
    if(c) o+=`<g transform="translate(${g.x} ${y+1})"><g class="${fxc('land','h'+i)?'land':''}">${beadInner(c,g.r-3)}</g></g>`;
  });
  return o;
}
function slotGeo(){return isNew()?slotGeoC():slotGeoP();}
function row(){return isNew()?rowC():rowP();}
// the picture sits on a canvas that fills everything under the tray
function canvasFrame(x,y,w,h,cls){
  const dark=theme==='lights';
  return `<g class="${cls||''}"><rect x="${x}" y="${y+5}" width="${w}" height="${h}" rx="14" fill="${dark?'#070B20':'#CFC3A8'}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${dark?'#2C3866':'#E9DFCA'}"/>`
    +`<rect x="${x+8}" y="${y+8}" width="${w-16}" height="${h-16}" rx="8" fill="${dark?'#0B1030':'#FFFDF7'}"/><rect x="${x+8}" y="${y+8}" width="${w-16}" height="${h-16}" rx="8" fill="url(#cnv)"/></g>`;
}
// ---------- picture ----------
function picture(big){
  const P=PAL[theme],dark=theme==='lights',tx=big?WIN.tx:PIC.tx,ty=big?WIN.ty:PIC.ty,s=big?WIN.s:PIC.s;
  let o=`<g transform="translate(${tx} ${ty}) scale(${s})">`,top='';
  const fc=S.fx&&S.fx.filled,fk=S.fx&&S.fx.sec,R=x=>`<g clip-path="url(#reveal)">${x}</g>`,grey=dark?'#2C3A63':'#C9C6BD';
  if(fc){const ip=S.fx.local;o+=`<clipPath id="reveal"><circle id="revealC" cx="${ip[0]}" cy="${ip[1]}" r="0"/></clipPath>`;}
  for(const f of fillList){ const done=partDone(f.c,f.k), fresh=done&&!!fc&&S.fx.parts.includes(f.c+':'+f.k);
    if(dark){ if(done){const e=`<path d="${f.d}" fill="${P[f.c]}" opacity=".2"/>`; o+=fresh?R(e):e;} }
    else { if(fresh) o+=`<path d="${f.d}" fill="#FFFFFF"/>`+R(`<path d="${f.d}" fill="${P[f.c]}" opacity=".92"/>`); else o+=`<path d="${f.d}" fill="${done?P[f.c]:'#FFFFFF'}" opacity="${done?.92:1}"/>`; }
  }
  const openCol={}; S.slots.forEach(sl=>{ if(sl&&sl.n<sl.need) openCol[sl.c]=1; });
  for(const t in T){ const c=T[t].c,d=T[t].d,w=T[t].thick?(isNew()?10:9):(isNew()?6:5);
    if(c==='blank'){ o+=`<path d="${d}" fill="none" stroke="${grey}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`; continue; }
    const done=S.inked.has(t),fresh=done&&!!fc&&S.fx.tracks.has(t),ink=done&&S.fx&&S.fx.inking&&S.fx.inking.has(t),ex=ink?' pathLength="100" class="drawin"':'';
    if(done){
      const e=dark?`<path${ex} d="${d}" fill="none" stroke="${P[c]}" stroke-width="${w+3}" stroke-linecap="round" opacity=".55" filter="url(#glow)"/><path${ex} d="${d}" fill="none" stroke="${P[c]}" stroke-width="${w-1}" stroke-linecap="round"/>`
                  :`<path${ex} d="${d}" fill="none" stroke="${P[c]}" stroke-width="${w+2}" stroke-linecap="round" stroke-linejoin="round"/>`;
      if(fresh||ink) o+=`<path d="${d}" fill="none" stroke="${grey}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
      top+=fresh?R(e):e;
    } else {
      o+=`<path d="${d}" fill="none" stroke="${grey}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
      if(openCol[c]) top+=`<path d="${d}" fill="none" stroke="${P[c]}" stroke-width="5" stroke-dasharray="4 12" stroke-linecap="round"/>`;
    }
  }
  return o+top+'</g>';
}
function sectionCentre(c,k){const ts=LV.sections[c][k].tracks;let x=0,y=0;ts.forEach(t=>{x+=mids[t].x;y+=mids[t].y;});return [x/ts.length,y/ts.length];}
function impactFx(){
  if(!S.fx||!S.fx.impact) return '';
  const [x,y]=S.fx.impact,P=PAL[theme],c=S.fx.filled;let o=`<g transform="translate(${x} ${y})"><circle class="ring" r="12" fill="none" stroke="${P[c]}" stroke-width="3"/>`;
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.3,d=26+(i%3)*9;o+=`<circle class="spark" style="--dx:${(Math.cos(a)*d).toFixed(1)}px;--dy:${(Math.sin(a)*d).toFixed(1)}px" r="${i%2?2.6:3.6}" fill="${i%3?P[c]:(theme==='lights'?'#fff':'#FFD76A')}"/>`;}
  return o+'</g>';
}
// ---------- board ----------
function tangle(){
  const P=PAL[theme],dark=theme==='lights',N=isNew();let o='',beads='',hits='',links='';
  const rank=t=>(S.hint&&isWanted(t))?2:(tappable(t)?1:0);
  const left=Object.keys(T).filter(t=>!S.cleared.has(t)).sort((a,b)=>rank(a)-rank(b));
  for(const t of left){
    const c=shown(t),d=T[t].d,r=rank(t),v=(r===0&&!dimHeld)?1:r,wk=S.wake&&S.wake.includes(t)?'wake':'',thick=T[t].thick,w=thick?(N?16:13):(N?10:7),plain=(c==='blank'||c==='hidden');
    if(c==='blank'){
      if(r===2) o+=`<path class="breathe" data-glowp="${t}" d="${d}" fill="none" stroke="${P.blank}" stroke-width="22" stroke-linecap="round" opacity=".3"/>`;
      o+=`<path class="${wk}" data-path="${t}" d="${d}" fill="none" stroke="${P.blank}" stroke-width="${N?11:9}" stroke-linecap="round" stroke-linejoin="round" opacity="${v?1:.5}"/>`;
      o+=`<path data-glowp="${t}" d="${d}" fill="none" stroke="${P.rope}" stroke-width="3.4" stroke-dasharray="5 6" opacity="${v?1:.5}"/>`;
    } else if(c==='hidden'){
      o+=`<path data-path="${t}" d="${d}" fill="none" stroke="${P.hidden}" stroke-width="${N?10:8}" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>`;
      o+=`<path data-glowp="${t}" d="${d}" fill="none" stroke="${P.wrap}" stroke-width="2" stroke-dasharray="1 13" stroke-linecap="round" opacity=".9"/>`;
    } else if(!dark){
      if(r===2) o+=`<path class="breathe" data-glowp="${t}" d="${d}" fill="none" stroke="${P[c]}" stroke-width="${w+13}" stroke-linecap="round" opacity=".3"/>`;
      o+=`<path class="${wk}" data-path="${t}" d="${d}" fill="none" stroke="${P[c]}" stroke-width="${r===2?w+1.5:w}" stroke-linecap="round" stroke-linejoin="round" opacity="${v?1:.26}"/>`;
    } else {
      if(v) o+=`<path class="${r===2?'breathe':''}" data-glowp="${t}" d="${d}" fill="none" stroke="${P[c]}" stroke-width="${(r===2?9:6)+(thick?5:0)}" stroke-linecap="round" opacity="${r===2?.6:.34}" filter="url(#glow)"/>`;
      o+=`<path class="${wk}" data-path="${t}" d="${d}" fill="none" stroke="${v===2?'#57B884':(v===1?'#4FA574':'#3F5C68')}" stroke-width="${thick?6:3}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    const lk=T[t].link;
    if(lk&&!S.cleared.has(lk)){ const q=mids[t],i=linkIdx[t]||0,ink=dark?'#0E1630':'#2B2924',bg=dark?'#F2F4FF':'#FFFFFF';
      const shape=[`<circle r="4.6" fill="${ink}"/>`,`<path d="M0 -5.6 L5.4 4.2 L-5.4 4.2 Z" fill="${ink}"/>`,`<rect x="-4.4" y="-4.4" width="8.8" height="8.8" fill="${ink}"/>`,`<path d="M-5 0 H5 M0 -5 V5" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`][i%4];
      links+=`<g transform="translate(${q.x} ${q.y})"><g class="linkb" style="animation-delay:${(i%4)*-.4}s"><circle r="11.5" fill="${bg}" stroke="${ink}" stroke-width="2.4"/>${shape}</g></g>`; }
    const state=r===2?'wanted':(r===1?'free':'held');
    hits+=`<path class="hit" data-t="${t}" d="${d}" fill="none" stroke="transparent" stroke-width="26" stroke-linecap="round" pointer-events="stroke" tabindex="0" role="button" aria-label="${c==='hidden'?'hidden':NAMES[c]}${thick?' thick':''}${lk?' linked':''} track, ${state}"/>`;
    const e=ends[t];
    for(let i=0;i<2;i++) beads+=`<g data-bead="${t}" data-t="${t}" transform="translate(${e[i].x} ${e[i].y})" style="cursor:pointer">${beadInner(c,thick?(N?14:12):(N?11.5:9),v>0)}${thick&&!plain?`<circle r="5" fill="none" stroke="#fff" stroke-width="2" opacity=".9"/>`:''}</g>`;
  }
  let fl='';
  if(S.flash) for(const b of S.flash) if(!S.cleared.has(b)) for(const p of ends[b])
    fl+=`<circle class="pulse" cx="${p.x}" cy="${p.y}" r="${N?12:9}" fill="none" stroke="${dark?'#ffffff':'#1d1c1a'}" stroke-width="3"/>`;
  return `<g id="tangle" transform="translate(${B.tx} ${B.ty}) scale(${B.s})">${o}${links}${hits}${beads}${fl}</g>`;
}
function stars(){let o='',s=5;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<46;i++) o+=`<circle cx="${8+r()*374}" cy="${8+r()*850}" r="${.7+r()*.6}" fill="#fff" opacity="${.25+r()*.35}"/>`;return o;}
function confetti(){let o='',s=11;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;},P=PAL[theme];
  for(let i=0;i<34;i++){const x=14+r()*362,y=90+r()*660; if(x>50&&x<340&&y>270&&y<660) continue;
    o+=`<circle class="grow" style="animation-delay:${(r()*.35).toFixed(2)}s" cx="${x}" cy="${y}" r="${3+r()*3}" fill="${P[REG[i%6]]}" ${theme==='lights'?'filter="url(#glow)"':''}/>`;}
  return o;}
function render(){
  const dark=theme==='lights';
  let o='<defs><filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    +`<pattern id="cnv" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 .5H5M.5 0V5" stroke="${dark?'#8E9AD0':'#8A7A5C'}" stroke-width="1" opacity="${dark?.05:.07}"/></pattern><pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#C9CDDA"/></pattern></defs>`;
  o+=`<rect width="390" height="${VH}" fill="${dark?'#0E1630':(isNew()?'#F6F7FB':'#FBFAF6')}"/>`+(dark?stars():(isNew()?`<rect width="390" height="${VH}" fill="url(#dots)" opacity=".6"/>`:''));
  if(S.status==='won') o+=(isNew()?canvasFrame(195-WIN.w/2-34,468-WIN.h/2-34,WIN.w+68,WIN.h+68,'fadein'):'')+`<g id="winpic">${picture(true)}</g>`+confetti();
  else o+=tangle()+row()+(isNew()?canvasFrame(CANVAS.x,CANVAS.y,CANVAS.w,CANVAS.h):'')+`<g class="${S.fx&&S.fx.filled?'bump':''}">${picture(false)}</g>`+impactFx();
  svg.innerHTML=o;
  svg.setAttribute('data-open',S.slots.filter(x=>x&&x.n<x.need).map(x=>x.c).join(','));
  svg.setAttribute('data-want',S.status==='play'?Object.keys(T).filter(t=>!S.cleared.has(t)&&isWanted(t)).join(','):'');
  svg.setAttribute('data-busy',S.busy?'1':'0'); progress();
  const ov=document.getElementById('over'),extra=S.spare.length>LV.spare,last=(+document.getElementById('level').value)>=LEVELS.length-1;
  ov.classList.toggle('on',S.status!=='play'); ov.setAttribute('data-state',S.status);
  if(S.status!=='play'){
    const used=S.maxSpare,n=S.status==='lost'?0:(extra?1:(used===0?3:(used<=2?2:1)));
    const star=f=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 6 6.5.8-4.8 4.5 1.3 6.5L12 17.2 6.2 20.4l1.3-6.5L2.7 9.4l6.5-.8z" fill="${f?'#F2B632':'none'}" stroke="${f?'#C48E1D':'currentColor'}" stroke-width="1.6" stroke-linejoin="round" opacity="${f?1:.35}"/></svg>`;
    document.getElementById('overKicker').textContent='LEVEL '+LV.num;
    document.getElementById('overTitle').textContent=S.status==='won'?'Complete!':'Out of space';
    const st=document.getElementById('stars'); st.innerHTML=S.status==='won'?star(n>=1)+star(n>=2)+star(n>=3):''; st.setAttribute('aria-label',S.status==='won'?n+' of 3 stars':'');
    document.getElementById('overText').textContent=S.status==='won'?(extra?'Finished with an extra slot':(used===0?'Clean finish: no spare slots used':('Spare slots used: '+used+' of '+LV.spare))):'Every spare slot is full';
    document.getElementById('rescue').style.display=(S.status==='lost'&&!extra)?'':'none';
    document.getElementById('again').style.display=S.status==='lost'?'':'none';
  }
  document.getElementById('nextLv').style.display=(S.status==='won'&&!last)?'':'none';
}
// ---------- motion ----------
let SPD=1;
const reduce=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
const easeIO=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
const easeOut=k=>1-Math.pow(1-k,3);
function anim(ms,step,ez){ez=ez||easeIO;return new Promise(res=>{
  if(reduce()){step(1);res();return;}
  ms*=SPD; const t0=performance.now();(function f(now){const k=Math.min(1,Math.max(0,(now-t0)/ms));step(ez(k));k<1?requestAnimationFrame(f):res();})(t0);});}
const wait=ms=>new Promise(r=>setTimeout(r,reduce()?0:ms*SPD));
function drop(c,from,to,ms,r){
  const g=document.createElementNS(NS,'g'); g.innerHTML=beadInner(c,r||14); svg.appendChild(g);
  const tr=document.createElementNS(NS,'path'); tr.setAttribute('fill','none'); tr.setAttribute('stroke',PAL[theme][c]); tr.setAttribute('stroke-width','9'); tr.setAttribute('stroke-linecap','round'); tr.setAttribute('opacity','.3'); svg.insertBefore(tr,g);
  const ang=Math.atan2(to[1]-from[1],to[0]-from[0])*180/Math.PI-90; let px=from[0],py=from[1];
  return anim(ms,k=>{const lift=k<.22?-Math.sin(k/.22*Math.PI)*9:0,e=k<.22?0:Math.pow((k-.22)/.78,2.2);
    const x=from[0]+(to[0]-from[0])*e,y=from[1]+(to[1]-from[1])*e+lift,st=1+e*.45,sq=k<.22?1+Math.sin(k/.22*Math.PI)*.18:1/Math.sqrt(st);
    g.setAttribute('transform',`translate(${x} ${y}) rotate(${ang}) scale(${sq} ${k<.22?1/sq:st})`); tr.setAttribute('d',`M${px} ${py} L${x} ${y}`); px+=(x-px)*.3; py+=(y-py)*.3;},k=>k).then(()=>{g.remove();tr.remove();});
}
function fly(c,from,to,ms,arc,opt){
  const g=document.createElementNS(NS,'g'); g.innerHTML=beadInner(c,11); svg.appendChild(g);
  const tr=document.createElementNS(NS,'path'); tr.setAttribute('fill','none'); tr.setAttribute('stroke',PAL[theme][c]); tr.setAttribute('stroke-width','4'); tr.setAttribute('stroke-linecap','round'); tr.setAttribute('opacity',opt&&opt.trail===false?'0':'.35'); svg.insertBefore(tr,g);
  let px=from[0],py=from[1];
  return anim(ms,k=>{const x=from[0]+(to[0]-from[0])*k,y=from[1]+(to[1]-from[1])*k-Math.sin(k*Math.PI)*arc,s=1+Math.sin(k*Math.PI)*(arc?(arc>44?.3:.18):0);
    g.setAttribute('transform',`translate(${x} ${y}) scale(${s})`); tr.setAttribute('d',`M${px} ${py} L${x} ${y}`); px+=(x-px)*.35; py+=(y-py)*.35;},easeOut).then(()=>{g.remove();tr.remove();});
}
function poof(c,at){
  const g=document.createElementNS(NS,'circle'); g.setAttribute('cx',at[0]); g.setAttribute('cy',at[1]); g.setAttribute('fill','none'); g.setAttribute('stroke',PAL[theme][c]); g.setAttribute('stroke-width','3'); svg.appendChild(g);
  return anim(260,k=>{g.setAttribute('r',(8+k*20).toFixed(1)); g.setAttribute('opacity',(1-k).toFixed(2));},easeOut).then(()=>g.remove());
}
// ---------- rules ----------
async function settle(){
  let again=true;
  while(again){ again=false;
    for(let k=0;k<S.slots.length;k++){ const o=S.slots[k];
      if(o&&o.n>=o.need){ again=true; await wait(90);
        const c=o.c,items=o.items.slice(),from=[],to=[]; let lx=0,ly=0;
        items.forEach((t,i)=>{from.push(pipPos(k,i)); to.push([PIC.tx+mids[t].x*PIC.s,PIC.ty+mids[t].y*PIC.s]); lx+=mids[t].x; ly+=mids[t].y;});
        const loc=[lx/items.length,ly/items.length],hit=[PIC.tx+loc[0]*PIC.s,PIC.ty+loc[1]*PIC.s];
        S.fx={charge:k}; S.wake=null; render(); FX.charge(); await wait(200);
        // 1. the slot empties and each bead falls, one after the other, to its own line
        o.n=0; o.items=[]; S.gap=k; S.fx=null; render();
        await Promise.all(items.map((t,i)=>wait(i*90).then(()=>drop(c,from[i],to[i],400,11))));
        // 2. those lines draw in along their length
        const before=new Set(); for(const cc in LV.sections) LV.sections[cc].forEach((sc,q)=>{ if(partDone(cc,q)) before.add(cc+':'+q); });
        items.forEach(t=>S.inked.add(t));
        const parts=[]; for(const cc in LV.sections) LV.sections[cc].forEach((sc,q)=>{ if(partDone(cc,q)&&!before.has(cc+':'+q)) parts.push(cc+':'+q); });
        S.fx={inking:new Set(items)}; render(); FX.fill(); await wait(340);
        // 3. a finished part floods with colour
        if(parts.length){ S.fx={filled:c,tracks:new Set(),parts,local:loc}; render();
          const rc=svg.querySelector('#revealC'); if(rc) await anim(460,q=>rc.setAttribute('r',(q*560).toFixed(1)),easeOut); else await wait(260); }
        await wait(60);
        // 4. only then does the next colour slide in from the waiting compartment
        S.gap=null; openSlot(k); S.fx={opened:k}; render(); if(S.slots[k]) { FX.ui(); await wait(520); } else await wait(120);
      }
    }
    for(let k=0;k<S.slots.length;k++){ const o=S.slots[k]; if(!o||o.n>=o.need) continue;
      const i=S.spare.findIndex(b=>b&&b.c===o.c);
      if(i>=0){ again=true; const b=S.spare[i]; S.spare[i]=null; S.fx={lift:i}; S.wake=null; render(); await wait(70);
        await fly(b.c,heldPos(i),pipPos(k,o.n),420,48); o.items.push(b.t); o.n++; S.fx={land:'o'+k}; FX.hop(); render(); await wait(200); }
    }
  }
}
// places beads one by one; returns false if a bead had nowhere to go
async function place(beads,from){
  while(beads.length){
    const b=beads[0],c=b.c,k=slotFor(c);
    if(k>=0){ const o=S.slots[k]; await fly(c,from,pipPos(k,o.n),330,40); o.items.push(b.t); o.n++; S.fx={land:'o'+k}; FX.land(); }
    else { const i=S.spare.indexOf(null);
      if(i<0){ const hp=heldPos(S.spare.length-1); await fly(c,from,[hp[0],hp[1]-46],330,40); S.overflow={beads:beads.slice(),from:[hp[0],hp[1]-46]}; S.status='lost'; FX.lose(); return false; }
      await fly(c,from,heldPos(i),330,40); S.spare[i]={c,t:b.t}; S.fx={land:'h'+i}; FX.spare(); S.maxSpare=Math.max(S.maxSpare,S.spare.filter(Boolean).length); }
    beads.shift(); render(); await settle();
  }
  return true;
}
function finish(){
  if(S.status==='play'&&S.cleared.size===Object.keys(T).length&&S.slots.every(o=>!o)){S.status='won';S.fx=null;S.wake=null;FX.win();}
  S.busy=false; if(S.status!=='play') render(); else svg.setAttribute('data-busy','0');
  if(S.status==='won'){ const g=svg.querySelector('#winpic > g');
    if(g) anim(700,k=>{const e=1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2),sc=PIC.s+(WIN.s-PIC.s)*e,tx=PIC.tx+(WIN.tx-PIC.tx)*e,ty=PIC.ty+(WIN.ty-PIC.ty)*e; g.setAttribute('transform',`translate(${tx} ${ty}) scale(${sc})`);},k=>k); }
  if(S.status==='play') armHint();
  if(pending!=null&&S.status==='play'){const p=pending;pending=null;tap(p);} else pending=null;
}
async function tap(t){
  if(TIPS.open||S.status!=='play'||S.cleared.has(t)) return;
  if(S.busy){pending=t;return;}
  clearTimeout(hintTimer); S.hint=false;
  const lk=T[t].link&&!S.cleared.has(T[t].link)?T[t].link:null;
  if(!tappable(t)){
    FX.blocked();
    let bl=(BLOCK[t]||[]).filter(b=>!S.cleared.has(b)); if(lk) bl=bl.concat((BLOCK[lk]||[]).filter(b=>!S.cleared.has(b)));
    S.flash=bl; S.fx=null; S.wake=null; S.busy=true; render();
    const mine=svg.querySelectorAll(`[data-bead="${t}"]`),pe=svg.querySelector(`[data-path="${t}"]`),L=pe.getTotalLength();
    await anim(300,k=>{const s=Math.sin(k*Math.PI)*Math.min(18,L*.14),a=pe.getPointAtLength(s),b=pe.getPointAtLength(L-s);
      mine[0].setAttribute('transform',`translate(${a.x} ${a.y})`);mine[1].setAttribute('transform',`translate(${b.x} ${b.y})`);},k=>k);
    setTimeout(()=>{if(S.flash){S.flash=null; if(!S.busy&&S.status==='play') render();}},450);
    finish(); return;
  }
  FX.tap();
  S.busy=true; S.flash=null; S.fx=null; S.wake=null; if(S.hint===false) render(); svg.setAttribute('data-busy','1');
  const group=lk?[t,lk]:[t],tg=svg.querySelector('#tangle'),parts=[];
  for(const g of group){ const pe=svg.querySelector(`[data-path="${g}"]`),gl=[...svg.querySelectorAll(`[data-glowp="${g}"]`)],bs=svg.querySelectorAll(`[data-bead="${g}"]`);
    bs.forEach(b=>tg.appendChild(b)); gl.forEach(x=>x.classList.remove('breathe')); parts.push({g,pe,gl,bs,L:pe.getTotalLength()}); }
  const Lmax=Math.max(...parts.map(p=>p.L)),dur=Math.max(230,Math.min(540,170+Lmax*.95));
  await anim(dur,k=>{ for(const p of parts){ const s=k*p.L/2,a=p.pe.getPointAtLength(s),b=p.pe.getPointAtLength(p.L-s),da=`0 ${s} ${Math.max(0,p.L-2*s)} ${p.L}`,sc=1+Math.sin(k*Math.PI)*.12;
    p.pe.setAttribute('stroke-dasharray',da); p.gl.forEach(x=>x.setAttribute('stroke-dasharray',da));
    p.bs[0].setAttribute('transform',`translate(${a.x} ${a.y}) scale(${sc})`);p.bs[1].setAttribute('transform',`translate(${b.x} ${b.y}) scale(${sc})`);} });
  const before=new Set(Object.keys(T).filter(x=>!S.cleared.has(x)&&tappable(x)));
  const jobs=parts.map(p=>{const m=p.pe.getPointAtLength(p.L/2); p.pe.remove(); p.gl.forEach(x=>x.remove()); p.bs.forEach(b=>b.remove()); return {g:p.g,from:[m.x*B.s+B.tx,m.y*B.s+B.ty]};});
  for(const j of jobs) S.cleared.add(j.g);
  let ok=true;
  for(const j of jobs){ const c=T[j.g].c;
    if(c==='blank'){ FX.poof(); await poof('blank',j.from); continue; }
    const bd={c,t:j.g}; ok=await place(T[j.g].thick?[bd,{c,t:j.g}]:[bd],j.from);
    if(!ok){ // keep any beads still waiting from the linked partner
      const rest=jobs.slice(jobs.indexOf(j)+1).filter(x=>T[x.g].c!=='blank').flatMap(x=>{const q={c:T[x.g].c,t:x.g};return T[x.g].thick?[q,{c:q.c,t:q.t}]:[q];});
      S.overflow.beads=S.overflow.beads.concat(rest); break; }
  }
  if(ok){ S.wake=Object.keys(T).filter(x=>!S.cleared.has(x)&&tappable(x)&&!before.has(x)); S.fx=S.fx&&S.fx.land?S.fx:null; render(); }
  if(!ok) pending=null;
  finish();
}
svg.addEventListener('click',e=>{const el=e.target.closest('[data-t]'); if(el) tap(el.getAttribute('data-t'));});
svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const el=e.target.closest('[data-t]'); if(el){e.preventDefault();tap(el.getAttribute('data-t'));}}});
document.getElementById('theme').addEventListener('change',e=>{theme=e.target.value; try{localStorage.setItem('stitch.theme',theme);}catch(x){} layout(); hud(); if(!S.busy) render();});
document.getElementById('level').addEventListener('change',reset);
document.getElementById('restart').addEventListener('click',reset);
document.getElementById('again').addEventListener('click',reset);
document.getElementById('rescue').addEventListener('click',async()=>{const ov=S.overflow;S.overflow=null;S.spare.push(null);S.status='play';S.busy=true;S.fx=null;render();await place(ov.beads,ov.from);finish();});
document.getElementById('level').innerHTML=LEVELS.map((l,i)=>`<option value="${i}">${l.num}. ${l.name} · ${l.cat} · D${l.diff}</option>`).join('');
document.getElementById('nextLv').addEventListener('click',()=>{const el=document.getElementById('level'); el.value=String(Math.min(LEVELS.length-1,(+el.value)+1)); reset();});
const drawer=document.getElementById('drawer');
document.getElementById('menuBtn').addEventListener('click',()=>drawer.classList.add('on'));
document.getElementById('closeDrawer').addEventListener('click',()=>drawer.classList.remove('on'));
document.getElementById('level').addEventListener('change',()=>drawer.classList.remove('on'));
const sndBox=document.getElementById('soundOn'),hapBox=document.getElementById('hapticOn');
sndBox.checked=FX.sound; hapBox.checked=FX.haptic;
sndBox.addEventListener('change',()=>FX.setSound(sndBox.checked));
hapBox.addEventListener('change',()=>FX.setHaptic(hapBox.checked));
for(const id of ['menuBtn','closeDrawer','restart','again','nextLv','rescue','hintBtn']) document.getElementById(id).addEventListener('click',()=>FX.ui());
TIPS.init();
const spdSel=document.getElementById('speed'),phoneEl=document.getElementById('phone');
function setSpeed(v){SPD=+v||1; phoneEl.style.setProperty('--spd',String(SPD)); spdSel.value=String(SPD);}
try{setSpeed(localStorage.getItem('stitch.speed')||1);}catch(e){setSpeed(1);}
spdSel.addEventListener('change',()=>{setSpeed(spdSel.value);try{localStorage.setItem('stitch.speed',String(SPD));}catch(e){}});
const nextBox=document.getElementById('nextOn');
try{showNext=localStorage.getItem('stitch.next')!=='0';}catch(e){}
nextBox.addEventListener('change',()=>{showNext=nextBox.checked;try{localStorage.setItem('stitch.next',showNext?'1':'0');}catch(e){} if(S&&!S.busy) render();});
const dimBox=document.getElementById('dimHeld');
try{dimHeld=localStorage.getItem('stitch.dim')==='1';}catch(e){}
dimBox.addEventListener('change',()=>{dimHeld=dimBox.checked;try{localStorage.setItem('stitch.dim',dimHeld?'1':'0');}catch(e){} if(S&&!S.busy) render();});
document.getElementById('hintBtn').addEventListener('click',()=>{if(S.status!=='play')return;clearTimeout(hintTimer);S.hint=true;if(!S.busy){S.fx=null;S.wake=null;render();}});
(function(){ // start level and theme from the address, else the last level played
  let n=null,q=null; try{q=new URLSearchParams(location.search);}catch(e){}
  if(q&&q.get('level')) n=parseInt(q.get('level'),10);
  if(n==null||isNaN(n)){try{n=parseInt(localStorage.getItem('stitch.level')||'1',10);}catch(e){n=1;}}
  const i=LEVELS.findIndex(l=>l.num===n); document.getElementById('level').value=String(i<0?0:i);
  let th=null; try{th=localStorage.getItem('stitch.theme');}catch(x){} if(q&&q.get('theme')) th=q.get('theme');
  if(th==='lights'||th==='paint'||th==='canvas') theme=th; document.getElementById('theme').value=theme;
  if(q&&q.get('dim')) dimHeld=q.get('dim')==='1';
  if(q&&q.get('next')) showNext=q.get('next')!=='0';
  nextBox.checked=showNext;
  dimBox.checked=dimHeld;
  if(q&&q.get('dev')==='1') drawer.classList.add('on');
})();
reset();
})();

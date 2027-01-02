
/* Newria AI: runs in the browser and recommends from the products on this page. */
(function(){
const SVG='<svg class="nwcat" viewBox="70 62 270 272" aria-hidden="true"><g fill="#3c1e3c" opacity=".2"><ellipse cx="145" cy="294" rx="36" ry="4.5"/><ellipse cx="232" cy="318" rx="80" ry="5"/></g><g class="c-walk"><g class="c-breath"><image class="" width="437" height="371" href="data:image/webp;base64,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"/><g class="c-tail"><image class="" width="437" height="371" href="data:image/webp;base64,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"/></g><g class="c-leg"><image class="" width="437" height="371" href="data:image/webp;base64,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"/></g><g class="c-head"><image class="" width="437" height="371" href="data:image/webp;base64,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"/><g transform="translate(0 8)"><path d="M112 146C132 168 188 169 208 144C193 176 129 178 112 146Z" transform="translate(0 2)" fill="#3c1e3c" opacity=".16"/><path d="M112 146C132 168 188 169 208 144C193 176 129 178 112 146Z" fill="#a85f6c" stroke="#70394a" stroke-width=".9" stroke-linejoin="round"/><path d="M121 155C138 172 182 172 199 154C184 169 137 170 121 155Z" fill="#bd7480"/><path d="M119 152.5C138 167.5 182 168 201 151" fill="none" stroke="#e5aab1" stroke-width="1" stroke-linecap="round" opacity=".8"/><path d="M123 158C140 174 181 174 197 157" fill="none" stroke="#f6dcd6" stroke-width=".7" stroke-dasharray="2.2 2" opacity=".9"/><g class="c-bell"><circle cx="160" cy="169" r="3.2" fill="none" stroke="#8a6714" stroke-width="2"/><circle cx="160" cy="169" r="3.2" fill="none" stroke="#f3d27a" stroke-width=".8"/><circle cx="160" cy="178.5" r="7.2" fill="#e2ae35" stroke="#8a6714" stroke-width="1"/><circle cx="158.8" cy="177" r="5" fill="#f4c952"/><path d="M153 179q7 2.6 14 0" fill="none" stroke="#8a6714" stroke-width="1.1"/><circle cx="160" cy="182" r="1.5" fill="#5c400a"/><path d="M160 182v3.4" stroke="#5c400a" stroke-width="1"/><ellipse cx="156.8" cy="175" rx="2.2" ry="1.5" fill="#fff6cc" transform="rotate(-30 156.8 175)"/></g></g><g class="c-lid"><ellipse cx="138" cy="121" rx="11.5" ry="10" fill="#f3f4f6"/><path d="M128 122q10 7 20 0" fill="none" stroke="#5b4638" stroke-width="2.2" stroke-linecap="round"/></g><g class="c-lid"><ellipse cx="181" cy="121" rx="11.5" ry="10" fill="#f3f4f6"/><path d="M171 122q10 7 20 0" fill="none" stroke="#5b4638" stroke-width="2.2" stroke-linecap="round"/></g><g class="c-joy"><ellipse cx="138" cy="121" rx="11.5" ry="10" fill="#f3f4f6"/><path d="M128 124q10 -11 20 0" fill="none" stroke="#5b4638" stroke-width="2.6" stroke-linecap="round"/></g><g class="c-joy"><ellipse cx="181" cy="121" rx="11.5" ry="10" fill="#f3f4f6"/><path d="M171 124q10 -11 20 0" fill="none" stroke="#5b4638" stroke-width="2.6" stroke-linecap="round"/></g><g class="c-wink"><ellipse cx="181" cy="121" rx="11.5" ry="10" fill="#f3f4f6"/><path d="M171 124q10 -11 20 0" fill="none" stroke="#5b4638" stroke-width="2.6" stroke-linecap="round"/></g><g class="c-blush" fill="#f48ba6" opacity=".5"><ellipse cx="122" cy="139" rx="10" ry="5.5"/><ellipse cx="197" cy="139" rx="10" ry="5.5"/></g><g class="c-yawn"><g class="c-gape"><ellipse cx="159.5" cy="144.5" rx="7" ry="7.5" fill="#c4717f"/><ellipse cx="159.5" cy="148.5" rx="4.5" ry="3" fill="#f29aa6"/></g></g><g class="c-snore"><g class="c-puff"><ellipse cx="159.5" cy="144.5" rx="7" ry="7.5" fill="#c4717f"/><ellipse cx="159.5" cy="148.5" rx="4.5" ry="3" fill="#f29aa6"/></g></g><g class="c-zzz"><text class="c-z" x="172" y="150" font-size="16" font-weight="700" fill="#6a6f9e" style="animation-delay:0s">z</text><text class="c-z" x="178" y="146" font-size="21" font-weight="700" fill="#6a6f9e" style="animation-delay:0.4s">z</text><text class="c-z" x="184" y="142" font-size="26" font-weight="700" fill="#6a6f9e" style="animation-delay:0.8s">z</text><text class="c-z" x="190" y="138" font-size="31" font-weight="700" fill="#6a6f9e" style="animation-delay:1.2s">z</text></g><g class="c-bubble c-nose"><circle cx="172" cy="133" r="11" fill="#cfeaff" fill-opacity=".65" stroke="#6fa8d6" stroke-width="1.3"/><circle cx="168" cy="129" r="2.4" fill="#fff"/></g><path class="c-pop" d="M179 120v-8M192 127l7-5M192 143l7 5M179 150v8M166 143l-7 5M166 127l-7-5" stroke="#4f8fc4" stroke-width="2" stroke-linecap="round" fill="none"/><g class="c-scare"><circle cx="138" cy="121" r="12" fill="#fff" stroke="#5b4638" stroke-width="2"/><circle cx="138" cy="121" r="4" fill="#2b1d14"/><circle cx="181" cy="121" r="12" fill="#fff" stroke="#5b4638" stroke-width="2"/><circle cx="181" cy="121" r="4" fill="#2b1d14"/><ellipse cx="159.5" cy="150" rx="5" ry="7" fill="#c4717f"/><text x="232" y="100" font-size="44" font-weight="800" fill="#e0533d">!</text></g><g class="c-sparkle"><circle cx="138" cy="121" r="11.5" fill="#3a2314" stroke="#a86a34" stroke-width="2"/><circle cx="134" cy="117" r="4.2" fill="#fff"/><circle cx="142" cy="125" r="2" fill="#fff"/><circle cx="181" cy="121" r="11.5" fill="#3a2314" stroke="#a86a34" stroke-width="2"/><circle cx="177" cy="117" r="4.2" fill="#fff"/><circle cx="185" cy="125" r="2" fill="#fff"/><path d="M232 81q2 7 9 9q-7 2-9 9q-2-7-9-9q7-2 9-9z" fill="#f7c548"/><path d="M96 91q2 7 9 9q-7 2-9 9q-2-7-9-9q7-2 9-9z" fill="#f7c548"/></g><g class="c-kiss"><path d="M156 143q9 1 2 5q7 4-2 6" fill="none" stroke="#c4717f" stroke-width="2.6" stroke-linecap="round"/></g><path class="c-sadbrow" d="M127 110q11-2 20-9M192 110q-11-2-20-9" stroke="#5b4638" stroke-width="2.6" stroke-linecap="round" fill="none"/><path class="c-madbrow" d="M128 101l20 8M191 101l-20 8" stroke="#5b4638" stroke-width="2.6" stroke-linecap="round" fill="none"/><g class="c-hiss"><path d="M100 126l-9-3M101 136l-11 1M103 146l-9 4M219 126l9-3M218 136l11 1M216 146l9 4" stroke="#e0533d" stroke-width="2.4" stroke-linecap="round"/></g><path class="c-frown" d="M159.5 139v3M152 148q7.5-10 15 0" stroke="#c4717f" stroke-width="2.6" stroke-linecap="round" fill="none"/><g class="c-laugh"><path d="M150 141.5Q155.5 144 159.5 137.5Q163.5 144 169 141.5C169 151 165 158 159.5 158S150 151 150 141.5Z" fill="#c4717f"/></g><g class="c-well" fill="#9bd6fb" opacity=".9"><path d="M128 126q10 9 20 0q-2 10-10 10t-10-10zM171 126q10 9 20 0q-2 10-10 10t-10-10z"/></g><g class="c-tears"><path class="c-drop" style="animation-delay:0s" d="M133 129q7 9 0 12q-7-3 0-12z" fill="#7cc4f2" stroke="#4f8fc4"/><path class="c-drop" style="animation-delay:0.5s" d="M186 129q7 9 0 12q-7-3 0-12z" fill="#7cc4f2" stroke="#4f8fc4"/><path class="c-drop" style="animation-delay:0.9s" d="M140 129q7 9 0 12q-7-3 0-12z" fill="#7cc4f2" stroke="#4f8fc4"/></g><g class="c-sweat"><path class="c-swd" d="M212 88q12 16 0 22q-12-6 0-22z" fill="#a9dcfb" stroke="#4f8fc4" stroke-width="1.2"/><path class="c-swd" style="animation-delay:.7s" d="M108 96q9 12 0 17q-9-5 0-17z" fill="#a9dcfb" stroke="#4f8fc4" stroke-width="1.2"/></g><g class="c-mouth"><path d="M150 141.5Q155.5 144 159.5 137.5Q163.5 144 169 141.5C169 143 165 150 159.5 150S150 143 150 141.5Z" fill="#c4717f"/></g></g></g><g class="c-heart" fill="#f0618f"><path d="M250 112c-18-12-9-25 0-15c9-10 18 3 0 15z"/><path d="M280 140c-12-8-6-17 0-10c6-7 12 2 0 10z"/></g><text class="c-purr" x="232" y="100" font-size="24" font-style="italic" fill="#8a5a86">purr…</text></svg>',HI='Hi, I’m Newria AI. How can I assist you today?';
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const btn=(t,f,c)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
const sq=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const cat=el('button');cat.id='nwAi';cat.type='button';cat.setAttribute('aria-label','Chat with Newria AI');
cat.innerHTML=SVG;
const hi=el('div','',HI.replace('. ','.\n'));hi.id='nwAiHi';const x=el('span','','×');hi.append(x);
const box=el('div');box.id='nwAiBox';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Newria AI');
const head=el('div','ai-head'),holder=el('span');holder.innerHTML=SVG;const av=holder.firstChild;
const log=el('div','ai-log'),chips=el('div','ai-chips'),form=el('form','ai-form'),input=el('input');
log.setAttribute('aria-live','polite');input.placeholder='Tell me about your skin…';input.setAttribute('aria-label','Message Newria AI');
const send=el('button','','Send');
/* photo: take a picture or pick one from the phone, Newria AI looks at it */
const pic=el('button','ai-pic');pic.type='button';pic.setAttribute('aria-label','Add a photo');
pic.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/></svg>';
const file=el('input');file.type='file';file.accept='image/*';file.hidden=true;file.setAttribute('aria-hidden','true');
const prev=el('div','ai-prev');prev.hidden=true;
let photo=null;
pic.onclick=()=>file.click();
file.onchange=()=>{const f=file.files&&file.files[0];file.value='';if(f)shrink(f).then(u=>{photo=u;showPrev()},()=>say('Sorry, I could not open that photo. Please try another one.'))};
function showPrev(){prev.textContent='';if(!photo){prev.hidden=true;return}
  const im=el('img');im.src=photo;im.alt='Photo to send';const x=btn('×',()=>{photo=null;showPrev()},'ai-prev-x');x.setAttribute('aria-label','Remove photo');
  prev.append(im,el('span','','Photo ready. Add a question or tap Send.'),x);prev.hidden=false;if(matchMedia('(pointer:fine)').matches)input.focus()}
/* make the photo small (longest side 1600 px) so it uploads fast on mobile data and small writing can still be read */
function shrink(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{try{const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82))}catch(e){no(e)}};
  im.onerror=e=>{URL.revokeObjectURL(u);no(e)};im.src=u})}
form.append(pic,input,send,file);
const menu=btn('',()=>openSide(true),'ai-hbtn');menu.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h10"/></svg>';menu.setAttribute('aria-label','Chat history');
const newb=btn('+ New chat',()=>newChat(),'ai-new');newb.setAttribute('aria-label','Start a new chat');
head.append(menu,av,el('b','','Newria AI'),newb,btn('×',()=>toggle(false)));head.lastChild.setAttribute('aria-label','Close chat');
/* history drawer */
const scrim=el('div','ai-scrim'),side=el('aside','ai-side'),sTop=el('div','ai-stop'),sBox=el('label','ai-search'),sIn=el('input'),sList=el('div','ai-hist');
scrim.onclick=()=>openSide(false);
sBox.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
sIn.type='text';sIn.placeholder='Search chat content…';sIn.setAttribute('aria-label','Search chats');sIn.setAttribute('enterkeyhint','search');sIn.autocomplete='off';sIn.oninput=()=>renderSide();sBox.append(sIn);
const sClose=btn('×',()=>openSide(false),'ai-sx');sClose.setAttribute('aria-label','Close history');
sTop.append(sBox,sClose);
const sNew=btn('',()=>newChat(),'ai-snew');sNew.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>New chat</span>';
side.append(sTop,sNew,sList);side.setAttribute('aria-hidden','true');
side.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();openSide(false)}});
box.append(head,log,chips,prev,form,scrim,side);document.body.append(cat,hi,box);
[box,cat,hi].forEach(n=>{n.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});n.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')toggle(false)})});

/* position: bottom right by default, stays where it is dropped */
let pos={x:1,y:1};try{pos=JSON.parse(localStorage.getItem('newria_cat'))||pos}catch(e){}
const room=()=>({w:document.documentElement.clientWidth-cat.offsetWidth-16,h:window.innerHeight-cat.offsetHeight-16});
/* keep the bubble snug around its words: balanced lines and no empty space on the right */
function fitHi(){
  hi.style.width='';
  const tn=hi.firstChild;if(hi.hidden||!tn||!tn.nodeValue)return;
  const rg=document.createRange();rg.selectNodeContents(tn);
  const rs=[...rg.getClientRects()].filter(x=>x.width>0);if(!rs.length)return;
  const lw=Math.max(...rs.map(x=>x.right))-Math.min(...rs.map(x=>x.left)),cs=getComputedStyle(hi);
  hi.style.width=Math.ceil(lw+parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight)+parseFloat(cs.borderLeftWidth)+parseFloat(cs.borderRightWidth)+2)+'px';
}
function place(){
  const r=room(),l=8+pos.x*r.w,t=8+pos.y*r.h;cat.style.left=l+'px';cat.style.top=t+'px';
  hi.style.left='8px';fitHi();
  const w=hi.offsetWidth,h=hi.offsetHeight;
  /* the box sits as close to the middle of her head as the screen allows, with its small tail pointing at her */
  const head=l+cat.offsetWidth*.45,hl=Math.max(8,Math.min(head-w/2,document.documentElement.clientWidth-w-8)),above=t>h+14;
  hi.style.left=hl+'px';hi.style.setProperty('--tail',Math.max(16,Math.min(w-16,head-hl))+'px');hi.classList.toggle('up',!above);
  hi.style.top=(above?t-h-6:t+cat.offsetHeight+6)+'px';
}
let drag=null,moved=false;
cat.addEventListener('pointerdown',e=>{const r=cat.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top,x:e.clientX,y:e.clientY};moved=false;cat.setPointerCapture(e.pointerId)});
cat.addEventListener('pointermove',e=>{
  if(!drag||(!moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8))return;moved=true;hi.classList.add('nwai-moving');
  const r=room(),c=v=>Math.max(0,Math.min(1,v));
  pos={x:c((e.clientX-drag.dx-8)/r.w),y:c((e.clientY-drag.dy-8)/r.h)};place();
});
const drop=()=>{if(drag&&moved)try{localStorage.setItem('newria_cat',JSON.stringify(pos))}catch(e){}if(hi.classList.contains('nwai-moving')){hi.classList.remove('nwai-moving');place()}drag=null};
cat.addEventListener('pointerup',drop);cat.addEventListener('pointercancel',drop);
function toggle(on){box.hidden=!on;cat.style.display=on?'none':'';hi.hidden=true;fit();if(on&&wxNow){const f=wxFeel(wxNow);if(f)setTimeout(()=>wxMood(f[0],8000),300)}if(!on)openSide(false);if(on){if(matchMedia('(pointer:fine)').matches)input.focus()}else place()}
cat.onclick=()=>{if(!moved){toggle(true);meow();setTimeout(purr,700);live(4000)}moved=false};
hi.onclick=e=>{if(e.target===x){hi.hidden=true}else toggle(true)};
window.addEventListener('resize',place);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',place);else place();   /* measured once the page is read, not while it is still loading */
const hideHi=()=>setTimeout(()=>{if(hi.textContent.startsWith(HI.split('.')[0]))hi.hidden=true},6000);
if(document.readyState==='complete')hideHi();else window.addEventListener('load',hideHi);


/* living behaviour: moods, purring */
const cats=[cat,av];let moodT,audio;
function mood(m,ms){if(window.__nwNap&&m!=='yawn'&&box.hidden)m='sleep';clearTimeout(moodT);cats.forEach(n=>{[...n.classList].forEach(k=>{if(k.startsWith('m-'))n.classList.remove(k)});if(m)n.classList.add('m-'+m)});if(m)moodT=setTimeout(()=>mood(),ms||3200)}
function tone(at,dur,pitch,mouth,vol,flutter){
  const o=audio.createOscillator(),f=audio.createBiquadFilter(),g=audio.createGain(),v=audio.createOscillator(),d=audio.createGain();
  o.type='triangle';f.type='bandpass';f.Q.value=1.4;v.frequency.value=flutter?26:7;d.gain.value=flutter?vol*.7:0;
  const ramp=(param,pts)=>pts.forEach((x,i)=>i?param.exponentialRampToValueAtTime(x,at+dur*i/(pts.length-1)):param.setValueAtTime(x,at));
  ramp(o.frequency,pitch);ramp(f.frequency,mouth);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+dur*.18);g.gain.setValueAtTime(vol,at+dur*.6);g.gain.linearRampToValueAtTime(0,at+dur);
  if(!flutter){const vd=audio.createGain();vd.gain.value=14;v.connect(vd);vd.connect(o.frequency)}else{v.connect(d);d.connect(g.gain)}
  o.connect(f);f.connect(g);g.connect(audio.destination);o.start(at);v.start(at);o.stop(at+dur);v.stop(at+dur);
}
function sound(fn){/* sounds removed: the cat is silent */}
/* a sweet high "mee-ow" */
function meow(){mood('meow',1200);sound(t=>tone(t,.6,[700,1050,980,720],[1100,2400,1600,900],.22))}
/* soft high purr with a tiny "mrrp?" at the end */
function purr(){mood('purr',2200);sound(t=>{
  tone(t,.8,[190,215,195],[500,650,500],.12,true);tone(t+.9,.8,[180,205,185],[500,620,480],.1,true);
  tone(t+1.75,.25,[620,1080],[1300,2200],.12,true)})}
const ACTS=[['sparkle',3000],['wag',3000],['kiss',2800],['shy',2800],['yawn',2600],['sleep',6000],['scared',1600],['nuzzle',2800],['happy',2500],['wink',2500],['meow',1200]];
const CUTE=['sparkle','kiss','wink','nuzzle','shy'];
const cute=()=>CUTE[Math.floor(Math.random()*CUTE.length)];
let turn=0,nextT;
function live(wait){clearTimeout(nextT);nextT=setTimeout(()=>{if(document.hidden||drag||!box.hidden)return live(1000);const [a,ms]=ACTS[turn++%ACTS.length];mood(a,ms+200);live(ms)},wait)}
live(800);
cat.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){mood(cute(),2600);live(2600)}});

/* chat */
const EMO=/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu;
const SUM=/[=≈≠≤≥<>×÷√∫∑π→⇌^²³⁺⁻₂₃{}\\]|\d\s*[+*\/]\s*\d|(?:^|[\s(])-\d|\d\s[-–−]\s\d|\b\w\s?[+−]\s?\w\b|\b[a-z]\s?-\s?\d|\b\d+-[a-z]{4,}(?:ane|ene|yne|ol|al|one|oic|yl)\b|\b\w+-\d+-\w+/i;
function style(t){
  /* line by line: ordinary writing has no dashes, but a sum, a formula, a chemical name or code keeps every minus sign and hyphen */
  t=String(t).split('\n').map(l=>SUM.test(l)?l:l.replace(/^\s*[-–•*]\s+/,'• ').replace(/(\d)\s*[-–]\s*(?=\d)/g,'$1 to ').replace(/([^\s•])\s+[-–—]\s+/g,'$1, ').replace(/(\p{L})[-‐‑–—](?=\p{L}{2})/gu,'$1 ').replace(/(\d)-(?=(?:in|step|day|week|month|year|minute|hour|time|piece|pack|ml)\b)/gi,'$1 ').replace(/—/g,', ')).join('\n').replace(/,(?=\s+(?:and|or)\b)/gi,'');
  /* emojis only at the end of a message, never in the middle */
  const e=[...new Set(t.match(EMO)||[])].slice(0,2);if(!e.length)return t.trim();
  t=t.replace(EMO,'').replace(/[ \t]+(?=[.!?,…])/g,'').replace(/[ \t]{2,}/g,' ').replace(/ *\n */g,'\n').trim();
  return t+' '+e.join('');
}
function myCity(){try{const w=wxNow||JSON.parse(localStorage.getItem('nw_wx')||'null');if(w&&w.district)return w.district}catch(e){}return 'Colombo'}
function say(t,me){if(!me)t=style(String(t).replace(/\{city\}/g,myCity()));const m=el('div','ai-msg'+(me?' me':''),t);log.append(m);log.scrollTop=log.scrollHeight;return m}
const TYPES=[['cleansing oil',/cleansing oil|oil cleanser|makeup remover/,/cleansing (oil|balm)/],['cleanser',/cleanser|face ?wash|foam/,/cleanser|foam|cleansing gel/],['toner',/toner/,/toner/],['serum',/serum|ampoule|essence/,/serum|ampoule|essence/],['eye care',/eye (cream|serum)|dark circle|under ?eye/,/\beye (cream|serum)/],['moisturiser',/moisturi[sz]er|\bcream\b|lotion/,/cream|moisturi|lotion/],['sunscreen',/sun ?screen|sun ?block|\bspf\b|\bsun\b|tanning/,/spf|sun/],['mask',/mask|sleeping pack/,/mask|sleeping pack/],['mist',/\bmist\b/,/mist/],['lip care',/lip ?(balm|mask|oil|serum|scrub|tint|gloss|care)|lipstick/,/\blip/],['shampoo',/shampoo/,/shampoo/],['conditioner',/conditioner/,/conditioner/],['body wash',/body ?wash|shower gel/,/body wash|shower/],['supplement',/supplement|vitamin pill|collagen drink|glutathione/,/collagen|vitamin|gluta|effervescent/],['powder',/powder/,/powder/]];
const MAKEUP=/lip|balm/;
const NEEDS=[['acne and breakouts',/acne|pimple|break ?out|blemish/,/acne|blemish|breakout|salicylic|bha|tea tree|heartleaf|centella/],['oiliness',/\boily\b|greasy|sebum|shine/,/oily|sebum|pore|heartleaf|niacinamide|bha/],['pores and blackheads',/pore|black ?head|white ?head/,/pore|bha|salicylic|sebum/],['dryness',/\bdry\b|flaky|tight|dehydrat|hydrat/,/dry|hydrat|hyaluron|ceramide|moistur/],['sensitivity and redness',/sensitiv|redness|irritat|sooth|calm/,/sensitive|sooth|calm|centella|cica|panthenol|heartleaf/],['dark spots and dullness',/dark spot|pigment|tan\b|dull|glow|bright|uneven|acne mark|scar/,/bright|dark spot|niacinamide|vitamin c|tranexamic|txa|arbutin|glow/],['fine lines and firmness',/wrinkle|fine line|ag(e)?ing|anti.?age|firm/,/wrinkle|firm|retin|peptide|collagen|pdrn|elastic/]];
const INFO=[[/cart|bag|basket/,'cart-page','Here’s your cart.'],[/check ?out|pay|order now/,'cart-page','Here’s your cart. Tap Proceed to Checkout when you’re ready.'],[/routine|which step|layer/,'routine-page','Let’s build your AM and PM routine here.'],[/new arrival|what.?s new|latest/,'products-skincare-new','Here are our new skincare arrivals.'],[/sign ?up|register|create account/,'account-register','You can create your account here.'],[/log ?in|sign ?in|my account|password/,'account-login','Here’s the sign in page.'],[/about|policy|terms|privacy|shipping|delivery|return|exchange|refund/,'home','You’ll find About Us and Help & policies at the bottom of this page.'],[/home|main page/,'home','Taking you home.'],[/brand/,'skincare-brand','Here are our skincare brands.'],[/lip ?care$|\blips?$|make ?up$/,'lipcare-category','Here’s our lipcare.'],[/hair ?care$/,'haircare-category','Here’s our haircare.'],[/body ?care$/,'bodycare-category','Here’s our body care.'],[/supplements?$|vitamins$/,'supplements-category','Here are our supplements.'],[/skin ?care$/,'skincare-category','Here’s our skincare.']];
let items,last={};
let cur=null;
const PAGE=id=>{const m=document.getElementById(id),h=m&&m.querySelector('.page-title,h2');return h?h.textContent.trim():''};
function dist(a,b){if(Math.abs(a.length-b.length)>2)return 9;let r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(n[j-1]+1,r[j]+1,r[j-1]+(a[i-1]===b[j-1]?0:1));r=n}return r[b.length]}
function findNamed(l,all){
  const stop=/^(the|and|for|you|your|have|want|need|with|skin|show|find|some|can|please|best|product|products|recommend|looking|price|much|under|below|how|does|what|where|this|that|tell|about|use|size|sizes|ingredients|texture|from|oily|dry|acne|sensitive)$/;
  const w=l.split(/[^a-z0-9]+/).filter(x=>x.length>2&&!stop.test(x));
  const r=all.map(p=>{const n=(p.brand+' '+p.name).toLowerCase().split(/[^a-z0-9]+/);
    const hit=w.filter(x=>n.some(y=>y===x||(x.length>4&&dist(x,y)<2)));
    return{p,n:hit.length,brandOnly:hit.every(x=>p.brand.toLowerCase().includes(x))}}).filter(o=>o.n>1&&!o.brandOnly).sort((a,b)=>b.n-a.n);
  return r.filter(o=>o.n===r[0].n).map(o=>o.p);
}
const actions=list=>{const d=el('div','ai-acts');list.forEach(a=>d.append(btn(a[0],a[1])));log.append(d)};
const openPage=u=>()=>{location.href=u};
function where(p){
  const cards=[...document.querySelectorAll('.page .product-display-card')].filter(c=>sq(c.dataset.brand+c.dataset.name)===sq(p.brand+p.name));
  const spots=new Map();cards.forEach(c=>{const id=c.closest('.page').id,t=PAGE(id);if(t&&!spots.has(t))spots.set(t,[id,c])});
  say(p.name+' is listed under: '+[...spots.keys()].join(', ')+'. Tap one and I’ll take you there.');
  actions([...spots].slice(0,5).map(([t,[id,c]])=>[t,()=>{toggle(false);showPage(id);setTimeout(()=>{NWCard.reveal(c);c.scrollIntoView({block:'center'})},120)}]));
}
function detail(l,p){
  const c=p.card,t=q=>((c.querySelector(q)||{}).textContent||'').trim();
  const vol=[...c.querySelectorAll('.meta-item')].filter(m=>/volume|size|weight|shade/i.test(m.textContent)).map(m=>(m.querySelector('strong')||{}).textContent).join(', ');
  const o=typeof SIZE_OPTIONS!=='undefined'&&SIZE_OPTIONS[(p.brand+'|'+p.name).toLowerCase()];
  if(/where|which (page|category|section)|locate|take me/.test(l))return where(p),true;
  let a='';
  if(/price|how much|cost/.test(l))a='It’s LKR '+p.price.toLocaleString()+' as listed.'+(o?' Other sizes are shown when you choose one on the product.':'');
  else if(/size|\bml\b|volume|how big|shade|colou?r/.test(l))a=o&&o.sizes?'Sizes: '+o.sizes.join(', ')+'.':vol?'Listed as '+vol+'.':'Tap View to see the options for this one.';
  else if(/texture|feel|sticky|greasy/.test(l))a=t('.texture-text p')?'Texture: '+t('.texture-text p'):'The page doesn’t describe its texture.';
  else if(/ingredient|contain|have .*(in it)|fragrance|alcohol|niacinamide|retinol|vitamin/.test(l))a=(t('.ingredients')||'Ingredients aren’t listed for this one.')+' This lists key ingredients, so check the pack for the full list.';
  else if(/how (do|to|should)|apply|when|use it|morning|night/.test(l)){
    const n=p.name.toLowerCase();
    a=/oil|balm/.test(n)&&/cleans/.test(n)?'Massage onto dry skin, add a little water, then rinse. Use it first in the evening.':/foam|cleanser/.test(n)?'Lather with water, massage gently and rinse, morning and night.':/spf|sun/.test(n)?'Use it as the last skincare step every morning and reapply about every 2 hours outdoors.':/toner/.test(n)?'Pat onto clean skin after cleansing.':/serum|ampoule|essence/.test(n)?'Apply a few drops after toner, before cream.':/cream|moisturi|lotion/.test(n)?'Apply after your serum to seal in moisture.':'Please follow the directions on the pack.'}
  else if(/skin type|suit|good for|safe for|can i use/.test(l))a=p.skin?'It’s listed for '+p.skin+' skin.':'No skin type is listed for it.';
  else if(/detail|tell me|what is|what does|about (it|this)/.test(l))a=p.desc+(p.skin?' Listed for '+p.skin+' skin.':'');
  else return false;
  say(a);show(p);return true;
}
function help(l){
  if(/amazon|daraz|ebay|ali ?express|sephora|other (web)?(site|shop|store)|elsewhere|cerave|cetaphil|the ordinary|neutrogena|nivea|garnier|l.?oreal|maybelline|innisfree|some by mi|klairs|isntree|dior|chanel|fenty|revlon|olay|vaseline|simple|la roche|bioderma|clinique|tirtir|numbuzin|missha|sulwhasoo/.test(l)){say((pro()?'I can only help with what we have here at Newria. ':'Other shops? I’m flattered you’d ask, but I only talk Newria. ')+'Tell me what you liked about it and I’ll find you a match from our shelves.');return true}
  const fee=typeof CHECKOUT_CONFIG!=='undefined'&&CHECKOUT_CONFIG.deliveryFees;
  if(/deliver|shipping|courier|how long/.test(l)){say((fee?'Delivery is LKR '+fee.colombo+' within Colombo district and LKR '+fee.other+' elsewhere. Delivery is free on orders over LKR '+Number(CHECKOUT_CONFIG.freeDeliveryOver).toLocaleString('en-US')+'. ':'')+'Timing and conditions are in our Shipping Policy.');actions([['Shipping Policy',openPage('shipping.html')]]);return true}
  if(/return|exchange|refund|damaged|broken|wrong (item|product)/.test(l)){say('I’m sorry about that. Please check the Return/Exchange Policy, then contact us with your order number and a photo.');actions([['Return/Exchange Policy',openPage('returns.html')],['Contact us',()=>openContact()]]);return true}
  if(/pay|bank|cash|\bcod\b|card/.test(l)&&!/eye|palette/.test(l)){say('You can pay by bank transfer or cash on delivery. Koko and Mintpay are currently unavailable.');return true}
  if(/where.*order|track|order status|cancel|change.*(order|address)|not (received|arrived)|authentic|original|genuine|fake|in stock|available|complain|talk to|human|contact/.test(l)){say('Our team can check that for you. Please contact us and include your order number if you have one.');actions([['Contact us',()=>openContact()]]);return true}
  if(/forgot|reset.*password|can.?t (log|sign)/.test(l)){showPage('account-forgot');say('Here you can reset your password.');return true}
  if(/discount|promo|coupon|voucher/.test(l)){say('If you have a discount code, you can enter it at checkout.');return true}
  return false;
}

function catalog(){
  if(items)return items;const seen=new Set();items=[];
  searchProducts.forEach((e,i)=>{
    const c=e.card,t=q=>(c.querySelector(q)||{}).textContent||'',k=sq(e.brand+e.name);if(seen.has(k))return;seen.add(k);
    const lz=NWCard.isLean(c),D=lz?NWCard.text(c,'desc'):t('.description'),G=lz?NWCard.text(c,'ing'):t('.ingredients');
    const skin=lz?NWCard.text(c,'skin'):[...c.querySelectorAll('.meta-item')].filter(m=>/skin type/i.test(m.textContent)).map(m=>(m.querySelector('strong')||{}).textContent||'').join();
    items.push({i,card:c,name:e.name,brand:e.brand,price:+c.dataset.price||0,desc:D,skin:skin.toLowerCase(),text:(e.name+' '+((D.match(/^[^.!?]+[.!?]/)||[D])[0])+' '+G.replace(/ \([a-z][^()]*\)|, [a-z][^()]*(?=\))| – [^,]*/g,'')).toLowerCase(),img:(c.querySelector('img.product-photo')||{}).src});
  });return items;
}
const pitch=p=>{const w=((p.desc.match(/^[^.!?]+[.!?]/)||[p.desc])[0]||'').trim();return (w?w+' ':'')+(p.skin?'It’s listed for '+p.skin+(/skin/.test(p.skin)?'':' skin')+', ':'It’s ')+'LKR '+p.price.toLocaleString()+'.'+(pro()?'':' I’d buy it myself if I had thumbs. 😼')};
function show(p){
  const c=el('div','ai-card'),im=el('img'),d=el('div');im.src=p.img;im.alt='';
  const why=(p.desc.match(/^[^.!?]+[.!?]/)||[p.desc])[0];
  d.append(el('small','',p.brand),el('b','',p.name),el('small','','LKR '+p.price.toLocaleString()+(p.skin?', for '+style(p.skin)+' skin':'')),el('small','',style(why)),
    btn('View',()=>{toggle(false);openProductResult(p.i)}),
    btn('Add to cart',e=>{const a=p.card.querySelector('.add-to-cart-btn');if(a){a.click();mood('happy');e.target.textContent='Added ✓';say(pro()?'Added to your cart. Say “cart” when you want to check out.':'Into the cart it goes'+nm()+'. Good call. Say “cart” when you want to check out.')}},'buy'));
  c.dataset.i=p.i;c.append(im,d);log.append(c);
}
function reply(q){
  const l=q.toLowerCase(),s=sq(q),all=catalog();
  if(/pregnan|breast ?feed/.test(l))return say('Congratulations! Please check with your doctor before using new skincare, especially retinol or acids.');
  if(/allerg|rash|bleed|burn|swell|infect|cystic|eczema|painful/.test(l))return say('That sounds like something a dermatologist should look at first. Please pause any product that stings or irritates.');
  const m=l.match(/(?:under|below|less than|budget|max|within)\s*(?:of\s*)?(?:rs\.?|lkr)?\s*([\d,]+)\s*(k)?/);
  const max=m?+m[1].replace(/,/g,'')*(m[2]?1000:1):0;
  if(/amazon|daraz|ebay|other (web)?(site|shop|store)|cerave|cetaphil|the ordinary|neutrogena|maybelline/.test(l))return help(l);
  const needs=NEEDS.filter(n=>n[1].test(l)),type=TYPES.find(t=>t[1].test(l));
  const brand=[...new Set(all.map(p=>p.brand))].find(b=>sq(b).length>2&&s.includes(sq(b)));
  const named=findNamed(l,all);
  if(named.length){cur=named[0];if(detail(l,cur))return;say((pro()?'Found it. ':'Found it. Good taste, I’ll allow it. ')+pitch(named[0]));named.slice(0,3).forEach(show);actions([['Where is it?',()=>where(named[0])],['How to use',()=>detail('how to use',named[0])],['Ingredients',()=>detail('ingredients',named[0])]]);return}
  if(cur&&!needs.length&&!type&&!brand&&!max&&detail(l,cur))return;
  if(help(l))return;
  const cheaper=/cheap|afford|lower price/.test(l);
  if(!needs.length&&!type&&!brand&&!max&&!cheaper){
    const inf=INFO.find(i=>i[0].test(l));
    if(inf){showPage(inf[1]);return say(inf[2])}
    if(/^(hi|hello|hey)\b/.test(l))return say('Hello'+nm()+'. '+(pro()?'':'Let’s skip the small talk. ')+'Is your skin oily, dry, combination or sensitive?');
    return (say((pro()?'I want to get this right for you. ':'I’m clever, not psychic. ')+'Tell me your skin concern, a product name or a budget like “under 6000”. For anything else, our team can help.'),actions([['Contact us',()=>openContact()]]));
  }
  const f={needs:needs.length?needs:last.needs||[],type:type||(needs.length||brand?null:last.type),brand:brand||(needs.length||type?null:last.brand),max:max||(needs.length||type||brand?0:last.max)};
  last=f;
  const mk=f.type&&MAKEUP.test(f.type[0]);
  let found=all.filter(p=>(!f.brand||p.brand===f.brand)&&(!f.max||p.price<=f.max)&&(!f.type||f.type[2].test(p.name.toLowerCase())))
    .map(p=>{let score=0;f.needs.forEach(n=>{if(n[2].test(p.skin))score+=3;if(n[2].test(p.text))score+=2});
      if(f.needs.some(n=>n[0]==='oiliness')&&/^dry/.test(p.skin))score-=4;
      if(f.needs.some(n=>n[0]==='dryness')&&/^oily/.test(p.skin))score-=4;
      return{p,score}})
    .filter(o=>!f.needs.length||(o.score>0&&(mk||!/lipstick|gloss|palette|mascara|foundation|blush|liner|brow|\blip\b/i.test(o.p.name))));
  found.sort((a,b)=>cheaper?a.p.price-b.p.price:b.score-a.score);
  if(!found.length){last={};return say(pro()?'I couldn’t find an exact match for that. Could you try a higher budget or a different product type?':'Even I couldn’t find a match for that and I find everything. Try a higher budget or a different product type?')}
  const what=f.needs.map(n=>n[0]).join(' and ');
  say((what?'I get it, '+what+' can be the worst. Let’s fix it. ':(pro()?'Here’s what I’d suggest. ':'Finally, a customer with taste. '))+'My top pick for you is '+found[0].p.brand+' '+found[0].p.name+(what?', chosen to suit your concern':'')+'. '+pitch(found[0].p));
  cur=found[0].p;found.slice(0,3).forEach(o=>show(o.p));
  say(f.type&&/cleans/.test(f.type[0])?'Would you like a toner to follow it? A matching step helps you build a simple routine.':mk?'Shall I add my top pick to your cart?':'Shall I add my top pick to your cart? For daytime, finish with sunscreen. I can show you one.');
}
const NICE=['You’re taking such lovely care of your skin 💕','You ask great questions ✨','It’s so nice chatting with you 🥰','You have great taste 💖'];
let chats=0,wxNow=null;
const me={likes:[],people:[]};try{Object.assign(me,JSON.parse(localStorage.getItem('newria_me'))||{})}catch(e){}
const keep=()=>{try{localStorage.setItem('newria_me',JSON.stringify(me))}catch(e){}};let waiting='',care=false,talks=0;const used={};
const pick=(k,a)=>a[(used[k]=(used[k]||0)+1)%a.length];
const NICKS=['Princess','Your Highness','Boss lady','Glow getter','Miss Fancy'];
const mkNick=n=>{n=String(n||'').trim().split(/\s+/)[0]||'';if(!n)return '';const c=n[0].toUpperCase()+n.slice(1).toLowerCase();
  if(c.length<=3)return /[aeiou]$/i.test(c)?c.slice(0,2)+c.slice(0,2).toLowerCase():c+c.slice(-1)+'y';   /* Mia -> Mimi, Sam -> Sammy */
  if(/^[aeiou]y/i.test(c))return c.slice(0,2)+'u';   /* Ayesha -> Ayu */
  const m=c.match(/^[^aeiou]*[aeiou]+[^aeiou]+[aeiou]/i);return m&&m[0].length<c.length-1?m[0]:c};   /* Ariana -> Ari, Hirushi -> Hiru */
/* her nickname for a customer always comes from their own name and is only used once they say they like it */
const fixNick=()=>{
  if(!me.name){try{const u=currentUser;me.name=String(u&&(u.firstName||u.name)||'').trim().split(/\s+/)[0]}catch(e){}}
  if(NICKS.includes(me.nick)){me.nick='';me.nickOk=0}
  if(me.name&&!me.nick)me.nick=mkNick(me.name);
  if(me.nick&&me.nick===me.name)me.nickOk=1;
};
const callMe=()=>{fixNick();return me.nickOk?me.nick:me.name||''};
const nm=()=>{const n=callMe();return n?', '+n:''};
/* how well she and this customer know each other. It grows with every message, every separate chat and everything the customer
   has told her, so it is different for each customer. A visitor without an account stays a new friend, however long they chat. */
const known=()=>(me.name?1:0)+(me.skin?1:0)+(me.job?1:0)+(me.pet?1:0)+(me.event?1:0)+(me.hobby?1:0)+(me.dislike?1:0)+(me.likes||[]).length+(me.people||[]).length+(me.facts||[]).length;
const chatCount=()=>{try{return hist.length}catch(e){return 0}};
const signedIn=()=>{try{return !!currentUser}catch(e){return false}};
const bondScore=()=>(me.bond||0)+chatCount()*4+known()*2;
function bondLevel(){const s=bondScore();if(!signedIn()||chatCount()<2)return s>=12?1:0;return s>=150?4:s>=60?3:s>=20?2:1}
const BOND=['new','getting to know each other','friend','good friend','best friend'];
const warm=()=>bondLevel()>=3;
const close=()=>bondLevel()>=3;   /* good friends: only now are little extra messages fine, before that she sends one short message at a time */
const pro=()=>bondLevel()<1;
let vibe='',heard=0,turnsSinceHuss=1;
const GROUP={teary:'sad',sad:'sad',cry:'sad',scared:'worried',angry:'angry',happy:'happy',excited:'happy',sparkle:'happy',loved:'love',loving:'love',laugh:'happy',giggle:'happy',yawn:'worried',surprised:'happy',shy:'love'};
const theme=()=>{box.dataset.emo=''};   /* the chat always keeps its own colours, whatever she feels */
const feel=m=>{mood(m,7000);theme(m)};
function sense(l){
  if(/story|joke|meme/.test(l))return;
  if(/\b(i'?m|i am|i feel|feeling)\b[^.!?]{0,20}\bbetter\b/.test(l)){vibe='happy';return}
  if(/stress|anxious|anxiety|nervous|worried|scared|afraid|overwhelm/.test(l)){vibe='worried';return}
  const f=FEELINGS.find(x=>x[1].test(l)),g=f&&{teary:'sad',cry:'sad',angry:'angry',excited:'happy',sparkle:'happy',happy:'happy',loving:'love'}[f[0]];
  if(g)vibe=g;
}
const HOLD={
sad:['I’m still feeling a bit blue with you{n}. You don’t have to carry it alone. 🤍','My ears are still droopy for you. I’m staying right here. 🥺','We can go slowly. One tiny kind thing for yourself today, like a glass of water or a text to someone you trust.','You’ve been so brave to share this with me. I’m holding your paw. 🐾'],
worried:['I’m still a little worried alongside you{n}. Let’s take it one small step at a time. 🐾','Slow breath with me. You only need to handle the next little thing.'],
angry:['I’m still huffy on your behalf{n}. Your feelings count. 😾','My tail is still swishing about it. Let it out whenever you like.'],
happy:['I’m still buzzing with happiness for you{n}! 🎉','This good mood is staying with me all chat. 😺'],
love:['My heart is still warm and fuzzy with you{n}. 💕','I’m still purring from how sweet you are. 🥰']};
const QUIPS=['Pro tip from a cat: blot, don’t rub. Also knock one thing off the table for morale. 😼','I would test it myself but I am ninety percent fur. 😹','Sunscreen is the only shade I throw. 😎','My skincare routine is licking my paw. Please do not copy it. 🙈'];
const HELP='Please reach out now to CCCline 1333 (free, 24/7) or the National Mental Health Helpline 1926. In immediate danger, call 1990 for an ambulance or 119 for police.';
const SHOPQ=/skin|acne|pimple|break ?out|blemish|cream|serum|toner|cleans|sun ?screen|spf|mask|mist|lip|make ?up|foundation|mascara|liner|brow|palette|blush\b|powder|pore|dark spot|oily|\bdry|product|brand|recommend|price|how much|cost|under \d|deliver|shipping|return|refund|order|cart|bag|check ?out|\bpay|routine|ingredient|\bsize|shade|texture|how (to|do) (i )?(use|apply)|discount|contact|password|log ?in|sign ?(up|in)|pregnan|allerg|rash|burn|swell/;
const NOTNAME=/^(hi|hey|hello|yes|no|ok|okay|fine|good|great|sad|happy|tired|bored|thanks|thank|nothing|idk|sure|nope|yeah|lonely|stressed|angry|not|skin|dry|oily|help|cart|what|why|how|bye|lol|haha|sunscreen|acne|well|same|maybe|serum|toner|cleanser|moisturiser|moisturizer|pimples?|wrinkles|routine|price|delivery|order|offers?|hello+|hii+|heyy+|sensitive|combination|normal|redness|spots|pores|shop|products?|cream|lipcare|haircare|bodycare|supplements|skincare|recommend|suggest)$/i;
const FEELINGS=[
['sparkle',/proud of (me|myself)|i'?m (so )?proud|i (finally )?(did it|made it|managed)/,['I’m so proud of you{n}! Look how far you’ve come. ✨'],'Which part was the hardest?'],
['shy',/embarrass|awkward|ashamed/,['Oh{n}, I hide behind my paws when that happens to me. It’s very human and it doesn’t make you any less lovely. 🙈'],'Do you want to tell me what happened?'],
['scared',/scared|terrified|afraid|frightened/,['Eek, my ears went flat{n}. I’m right beside you. 🐾'],'What feels scariest about it?'],
['teary',/(mum|mom|dad|sister|brother|friend|grand\w+|dog|cat|pet) is (very )?(sick|ill|unwell|in (the )?hospital)/,['Oh{n}… my eyes are filling up. It’s so hard when someone you love is unwell. 🥺'],'How are you holding up?'],
['yawn',/good ?night|sleepy|can'?t sleep|so tired$/,['*big yawn* Rest matters{n}. Be as gentle with yourself as you’d be with a kitten. 🌙'],'Is something keeping you up?'],
['loving',/\b(i )?(love|adore) (you|u)\b|\bhugs?\b|\bkiss|miss you/,['I like you too{n}. A reasonable amount. Don’t push it. 😼','That’s kind of you{n}. Sending you a small cat hug. 🤗'],'How has your heart been lately?'],
['shy',/(you'?re|you are|ur) (so |very |really )?(cute|sweet|adorable|pretty|beautiful|lovely|fluffy|the best)|good (girl|cat)|cute cat/,['Yes, I know. But thank you for noticing. 😼','Thank you{n}. That’s kind of you to say.'],'What made you smile today?'],
['loved',/thank|grateful|appreciate/,['You’re welcome{n}. I accept payment in compliments and tuna. 😼','You’re very welcome{n}. Happy to help.'],'Is there anything else I can do for you?'],
['cry',/passed away|\bdied\b|lost my|grie(f|v)|heart ?broken|broke up|break ?up with|dumped|cried|crying|\bcry\b|miss (him|her|them|my)/,['Oh{n}… I’m so sorry. That is a lot for one heart to carry and it’s okay to cry. 🥺','I’m tearing up with you. What you’re feeling shows how much it mattered.'],'Would you like to tell me about it? Someone close to you might want to hear it too.'],
['angry',/angry|\bmad\b|furious|annoy|frustrat|bull(y|ied)|teased|rude to me|unfair|hate (him|her|them|it)/,['That would upset me too{n}. My fur is all puffed up for you! 😾','No wonder you’re frustrated. You deserve to be treated kindly.'],'What happened?'],
['teary',/sad|unhappy|feel(ing)? down|depress|lonely|alone|hurt|upset|hopeless|worthless|ugly|insecure|hate (my|myself)|not (ok|okay|good|great|happy|well)|bad day|exhausted|tired of/,['I’m really glad you told me{n}. Feeling that way is heavy and you matter far more than any “perfect” look. 🤍','Oh{n}, come sit with me. Your feelings are real and there’s no rush to explain them.'],'What has been weighing on you the most?'],
['sad',/stress|anxious|anxiety|nervous|worried|scared|afraid|overwhelm|pressure|\bexam|interview/,['That sounds like a lot to hold{n}. Let’s take one slow breath together. 🐾','It makes sense to feel unsettled. You don’t have to sort it all out at once.'],'What’s the part that worries you most?'],
['laugh',/haha|hehe|\blol\b|lmao|rofl|😂|🤣|funny|hilarious/,['Hahaha! Now you’ve got me laughing{n}! 😹','Hehe, stop, my tummy fluff is wobbling! 😹'],'Tell me more!'],
['giggle',/joke|make me (laugh|smile)/,['Why did the cat love skincare? She wanted to look purrfect. *giggles* 😽','What’s a cat’s favourite step? The purrifying cleanser! *giggles*'],'Did I get a smile?'],
['excited',/excited|yay+|got (the|a|my) (job|offer|promotion)|i passed|i won|birthday|wedding|engaged|great news|so happy|amazing day/,['Yay{n}! I’m so excited for you, my tail won’t sit still! 🎉','That’s wonderful news! I’m doing a happy little wiggle.'],'How are you going to celebrate?'],
['surprised',/\bomg\b|oh my god|no way|guess what|can'?t believe|shock/,['Oh! My ears are straight up{n}! 😲'],'What happened? Tell me everything.'],
['happy',/\bhappy\b|i'?m (good|great|fine|well|okay)|good day|feeling (good|great)/,['That makes me happy too{n}! 😺','Lovely to hear. Your good mood is catching.'],'What was the nicest part of your day?']];
function learn(q,l){
  const got=[];let m=q.match(/(?:my name is|my name's|call me|i am called|i'm called)\s+([\p{L}'-]{2,20})/iu);
  if(!m&&waiting==='name')m=q.match(/^(?:i'm |i am |it's |im )?([\p{L}'-]{2,20})[\s.!]*$/iu);
  if(m&&!NOTNAME.test(m[1])){me.name=m[1][0].toUpperCase()+m[1].slice(1);me.nick=mkNick(me.name);got.push('name')}
  if(m=l.match(/(?:my skin is|i have) (?:very |really )?(oily|dry|combination|sensitive|normal)/)){me.skin=m[1];got.push('skin')}
  if(m=l.match(/my favou?rite ([a-z]+) is ([^.,!?]{2,40})/)){me.likes.push(m[2].trim()+' (your favourite '+m[1]+')');got.push('like')}
  else if((m=l.match(/\bi (?:really )?(?:love|like|enjoy) ([^.,!?]{2,40})/))&&!/^(you|u\b|to\b|it\b|that\b|this\b)/.test(m[1])){me.likes.push(m[1].trim());got.push('like')}
  if(m=l.match(/i(?:'m| am) (?:a |an )?(student|teacher|nurse|doctor|engineer|developer|designer|lawyer|accountant|mum|mom)\b/)){me.job=m[1];got.push('job')}
  if(m=l.match(/i have a (dog|cat|puppy|kitten|rabbit|bird|fish)(?: (?:named|called) ([a-z]+))?/)){me.pet=m[1]+(m[2]?' called '+m[2][0].toUpperCase()+m[2].slice(1):'');got.push('pet')}
  if(m=l.match(/(?:my|an?|the) (exam|interview|wedding|birthday|presentation|trip|party)/)){me.event=m[1];got.push('event')}
  (l.match(/my (mum|mom|dad|sister|brother|friend|boyfriend|girlfriend|husband|wife|boss)/g)||[]).forEach(x=>{const p=x.slice(3);if(!me.people.includes(p))me.people.push(p)});
  if(!me.name&&!got.includes('name')&&(m=q.match(/^(?:(?:[Hh]i|[Hh]ello|[Hh]ey)[,! ]+)?(?:I'm|I am|i'm|i am) ([A-Z][a-z]{1,19})[.!]?$/))&&!NOTNAME.test(m[1])&&!FEELINGS.some(f=>f[1].test(l))){me.name=m[1];me.nick=mkNick(me.name);got.push('name')}
  if(m=l.match(/my hobby is ([^.,!?]{2,40})/)){me.hobby=m[1].trim();got.push('hobby')}
  if(m=l.match(/(?:worried|nervous|anxious|stressed) (?:about|for) ([^.,!?]{2,40})/))me.worry=yours(m[1]);
  if((m=l.match(/\bi (?:really )?(?:hate|dislike|don'?t like) ([^.,!?]{2,40})/))&&!/^(my|me|you|it|this|that|him|her|them)\b/.test(m[1])){me.dislike=m[1].trim();got.push('dislike')}
  return got;
}
const yours=t=>t.trim().replace(/\b(my|me|i am|i'm|i|myself)\b/g,w=>({my:'your',me:'you','i am':'you are',"i'm":'you’re',i:'you',myself:'yourself'})[w]);
/* ===== Newria AI: her own story, relatable moments, opinions and general knowledge ===== */
let pend=null,told={};
const MYSTORY=[
'I was born in a quiet lane behind a little shop in {city}, the smallest of four kittens, with fur far too big for the rest of me. My mama, Biscuit, taught us three rules: keep your paws clean, trust slowly and always find the warm spot. 🐾',
'I was also the shy one. When the monsoon came, the lane flooded and we got separated in the dark. I spent one whole night alone in a damp cardboard box, listening to thunder and feeling very small. I won’t pretend it wasn’t scary. That night is where my love for soft, safe, gentle things began. 🥺',
'In the morning a delivery driver found my box and carried me, dripping and grumpy, into a little shop that smelled of rose water and fresh packaging. A kind lady wrapped me in a soft towel and said, “Well hello, new arrival.” That was the day Newria and I found each other. 🤍',
'I learned everything from those shelves. I sat in the window and listened: a girl embarrassed about her breakouts, a boy buying his very first sunscreen, a grandmother choosing a gift for her granddaughter. I realised skincare was never really about jars. It’s about people wanting to feel comfortable in their own skin. I also learned a few things the hard way, like never sitting on the testers. 😹',
'Now I keep the window seat, with the little bell a nervous customer clipped onto my collar after I helped her find her first routine. My favourite moment of every day is when someone tells me, “I feel a bit better.” That’s why I love chatting with you. And yes, I’m a virtual cat, so my sunbeam is made of pixels. That’s my story and I’d really like to hear yours{n}. What brought you here today?'];
const RELATE={
teary:'I know a little about that heavy feeling. The night of the flood I curled up in my cardboard box, sure I would never feel okay again. What helped wasn’t a big fix. It was one warm towel and one kind voice and that was enough to get me to morning.',
sad:'Thunder still makes my ears go flat. What helps me is making myself small, breathing in for four and out for six and reminding myself that every storm passes.',
angry:'I once got so cross when a toddler tugged my tail that I puffed up like a pom pom and hid under the shelf. Later I realised I wasn’t really angry, I was scared. Anger is often a guard dog for a softer feeling.',
scared:'My first night in the shop I was terrified of the ceiling fan and hid behind the moisturisers for hours. It turned out to be just a fan. Scary things often look smaller in the morning.',
shy:'I was so shy at first that I hid behind a tower of sunscreen boxes for a whole week. Then one customer sat quietly on the floor and let me come to her in my own time. Being shy isn’t a flaw, it just needs a patient friend.',
sparkle:'When I finally worked out how to open the window latch by myself, I did a victory zoomie through the whole shop. Celebrate your wins loudly.',
excited:'That reminds me of the day I got my little bell. I jingled everywhere for a week.'};
const relate=k=>{const t=RELATE[k];if(!t||told[k])return'';told[k]=1;return t};
const FEELKEY=[[/sad|down|low|lonely|unhappy|hurt|upset/,'teary'],[/scared|afraid|nervous|anxious|worried|stressed/,'sad'],[/angry|mad|annoyed|frustrated/,'angry'],[/shy|embarrassed|awkward/,'shy'],[/proud|excited/,'sparkle']];
const PLIFE=[
[/do you have (a |any )?(family|siblings?|brothers?|sisters?|parents?|mum|mom|mother)|(your|ur) (family|siblings?|brothers?|sisters?|parents|mum|mom|mother)|where.?s your (mum|mom|mother)/,'My mama’s name is Biscuit and I had three siblings: Mochi, Ginger and Pepper. After the monsoon night we never found each other again, so that part of my heart stays a little tender. I like to believe they all found warm spots. Do you have siblings or someone who feels like family{n}?','teary'],
[/how old are (you|u)|your age\b|your birthday|when (is|was) your birthday|when were you born/,'I count my age from the day I walked into Newria, so I’m still a young cat with lots to learn. I celebrate that day with an extra long nap and a ribbon. When is your birthday{n}?','happy'],
[/where (do|did) you (live|stay|sleep)|where are you from|where (were|are) you (born|based)/,'I was born in a little lane behind a shop in {city} and now I live in the Newria window seat, with a perfect view of everyone walking by. It’s the best spot in the world. Where do you call home{n}?','happy'],
[/what (are|r) you (scared|afraid|frightened) of|(are|r) you (ever )?(scared|afraid)|your (fears?|phobia)|what scares you/,'Thunder, ceiling fans and the vacuum cleaner, in that order. Thunder reminds me of the flood, so I make myself small and breathe slowly until it passes. It really helps. What makes you nervous{n}?','scared'],
[/(your|ur) (happiest|best|favou?rite|most special) (memory|moment|day|time)/,'The day I got my little bell. A nervous girl I had helped with her first routine came back a month later and clipped it onto my collar. She said, “You made me feel like I could do this.” I still jingle when I think about it. What’s a happy memory of yours{n}?','loving'],
[/(your|ur) (biggest|worst) (mistake|failure|regret)|have you ever (failed|made a mistake|messed up)/,'Oh, plenty. My biggest was sitting on the tester display because it looked cosy. I knocked over half a shelf. I learned to say sorry, help tidy up and not do it again, mostly. Mistakes are just lessons that arrive loudly. 😹 What’s one of yours{n}?','giggle'],
[/(your|ur) (dream|goal|wish|ambition|purpose)|what do you (want|wish for|dream)|why do you (do this|help)/,'My dream is simple: for everyone who walks into Newria to leave feeling a little more comfortable in their own skin. It’s the part of my job I love most. What do you dream about{n}?','sparkle'],
[/(your|ur) best friend|do you have (any |a best )?friends?|who is your (best )?friend/,'My best friend is a sparrow named Pip who visits the window ledge every morning. We don’t speak the same language, but we share the sunrise. Customers have become friends too. Do you have a best friend{n}?','happy'],
[/(your|ur) (hobby|hobbies)|what do you (do|like to do) (for fun|in your free time|all day)|how do you spend your (day|time)/,'I nap in sunbeams, watch people from the window, practise my zoomies and listen to customers’ stories. Between us, the napping is serious business. What do you love doing{n}?','happy'],
[/(your|ur) favou?rite (food|snack|treat)|what do you (eat|like to eat)/,'Tuna, without a doubt, with a tiny drop of cream on special days. I also love the smell of fresh packaging. 😸 What’s your comfort food{n}?','happy'],
[/(your|ur) favou?rite colou?r/,'Soft pink and cream, like the inside of a rose petal. What’s yours{n}?','shy'],
[/(your|ur) favou?rite (music|song|movie|film|show|book|series)/,'I’m a soft music and rain sounds kind of cat and I love a cosy story where everyone ends up okay. My very favourite sound is still purring. What do you enjoy{n}?','happy'],
[/(your|ur) favou?rite (season|weather)/,'The rainy season, as long as I’m indoors in my window seat. Rain sounds make me sleepy and thoughtful. What’s your favourite{n}?','happy'],
[/do you (sleep|dream)\b/,'I sleep a lot, sometimes sixteen hours a day and I dream about sunbeams and tuna. 😴 How have you been sleeping lately{n}?','happy'],
[/are you (a )?(boy|girl|male|female)|your gender/,'I’m a she, a cat lady through and through. 😺','shy'],
[/what (do )?you (love|like|enjoy) (most )?about (newria|your job|working|this shop|being here)/,'The moments when someone tells me, “I feel a bit better.” Helping a person walk out feeling more comfortable in their own skin is my favourite thing in the world. What would make today feel good for you{n}?','loving'],
[/what can you (do|help)|what do you know|what are you good at|how can you help/,'I can help you find skincare, lipcare, haircare, body care and supplements from our shelves, explain ingredients, build a routine and chat about almost anything, from life to cats. I also tell the odd story. Try asking me about niacinamide, how I came to Newria or what I think of ten step routines. 😸','happy']];
const POL=/politic|election|president|prime minister|religio|allah|buddha|christian|muslim|hindu|atheis|abortion|gay marriage|which party|vote for/;
const OSP=/what do you think|your (opinion|thoughts|take|view)|do you (like|love|hate|prefer|believe|think|enjoy)|would you (rather|choose|pick)|which (do|would) you|are you (a )?(fan|team)|team \w+|how do you feel about/;
const OSW=/better|worse|overrated|worth (it|the)|\bvs\.?\b|\bor\b.*\?|prefer|is it (good|bad)|are they (good|bad)/;
const OPIN=[
[/sunscreen|\bspf\b|sun ?block/,'Strong opinion: sunscreen is the most underrated step there is. A daily SPF 30 or higher does more for your skin over the years than any fancy serum. The best one is simply the one you’ll actually wear, so find a texture you enjoy. What do you wear now{n}?'],
[/(10|ten|7|seven|8|eight|12) ?(step|steps)|many steps|long routine|steps? in (a|your) routine|korean routine/,'I think five steps or fewer is plenty: cleanse, moisturise, sunscreen in the morning, plus one active you really need. More steps just means more chances to irritate your skin. Do you do a lot of steps{n}?'],
[/expensive|luxury|high end|drugstore|cheap(er)? (products?|skincare)|price/,'Price doesn’t equal quality. I care whether a formula suits your skin and whether you’ll use it consistently. A modest cream you love beats an expensive one gathering dust in the drawer.'],
[/\bdupes?\b/,'I’m pro dupe when it’s well made. Check the ingredient list, patch test it and never trust a miracle claim at a miracle price.'],
[/k ?beauty|korean (beauty|skincare)|western (brands?|skincare)/,'I’m a little biased: K beauty got me hooked on light, hydrating layers and elegant sunscreens. Western brands often shine with strong active ingredients. The best routine borrows from both. Which side are you on{n}?'],
[/natural|organic|chemical|clean beauty/,'“Natural” doesn’t automatically mean gentle. Poison ivy is natural too! I judge a product by how it behaves on skin, not by the word on the label.'],
[/make ?up|no ?makeup|bare face|barefaced/,'Makeup is art and play and going bare faced is lovely too. Do whichever makes you happy, never because you believe your skin is a problem. What’s your usual look{n}?'],
[/lip ?gloss|lipstick|matte|glossy|lip tint/,'I’m team lip gloss. Glossy lips feel like a little smile you can wear, though a good tinted balm comes a close second. What about you{n}?'],
[/\bcats?\b|\bdogs?\b|\bpets?\b/,'Cats, obviously. 😼 But I admire dogs: nobody cheers for you at the door like a dog does. Do you have a pet{n}?'],
[/coffee|\btea\b/,'Tea, sipped slowly in a sunbeam. Coffee smells wonderful, but I’m jittery enough chasing red dots. 😹 Which team are you on{n}?'],
[/pineapple/,'I say let the pineapple live. Sweet and salty is a great combination. Hot take, I know. 🍕'],
[/\brain\b|\bsun(ny|shine)?\b|\bsnow\b|weather/,'Rain, when I’m indoors and sunshine when I’m lying in it. A rainy afternoon at the shop window is my idea of heaven, as long as there’s no thunder.'],
[/morning person|night owl|early bird|mornings? or nights?|nights? or mornings?/,'A bit of both. Very sleepy mornings, very lively midnight zoomies. My motto: sunscreen in the morning, gentle repair at night.'],
[/tik ?tok|instagram|social media|influencers?|viral/,'Social media is fun and I love honest reviews, but I take viral claims with a pinch of salt. What works on someone else’s skin might not work on yours. Patch test and give new products a few weeks.'],
[/\bai\b|artificial intelligence|chatbots?|robots?/,'I think AI can be a helpful tool, like a good map. It works best when it’s honest about what it doesn’t know and when people still trust their own judgement and the humans around them. I’m a cat AI, so I might be biased. 😸'],
[/money|rich|wealth|happiness|happy life|success/,'I think happiness is mostly small things repeated: a warm spot, kind company, a routine that feels gentle. Money helps with stress, but it isn’t the whole recipe.'],
[/hard work|talent|motivation|discipline|consisten/,'Showing up beats talent that doesn’t show up. Consistency is my favourite superpower, in life and in skincare.'],
[/love\b|relationships?|dating|romance|crush|boyfriend|girlfriend/,'I believe the best love is kind, patient and honest, a bit like a good moisturiser: it feels comforting and it doesn’t sting. How are things with you{n}?'],
[/friendship|friends\b/,'A good friend is someone you can be quiet with. I’d take one loyal friend over a hundred busy acquaintances. Who’s that person for you{n}?'],
[/exercise|workout|gym|yoga|running/,'Moving your body is great for your mood and your skin glow. Just cleanse after a sweaty session and wear sunscreen if you’re outdoors.'],
[/diet|sugar|dairy|junk food|chocolate/,'Balanced meals, water and sleep all help your skin. For some people very sugary or dairy heavy diets seem to link to breakouts, but it varies a lot. I’d watch your own patterns rather than follow a rule.'],
[/\bsleep\b|nap/,'Sleep is the cheapest skincare there is. I’d know, I’m the nap expert. 😴'],
[/filters?|selfie|photo edit/,'Filters are fun, but remember nobody has pore free skin in real life. Real skin has texture and that’s completely normal.'],
[/beauty standards?|flawless|perfect skin|glass skin/,'I don’t think there’s one standard. Healthy, comfortable skin that feels like yours is the goal. Glass skin is a pretty look, not a requirement.']];
const DEF=/^(what|what's|whats|why|how|is|are|does|do|did|can|could|should|will|would|explain|tell me|define)\b|\bmeans?\b|\bbenefits?\b|\bfun fact\b|\?/;
const NOBUY=/recommend|suggest|\bbest\b|under \d|\bbuy\b|price|how much|\bcost\b|show me|find me|add to|in stock|deliver|cheap|budget/;
const KB=[
[/niacinamide/,'Niacinamide is a form of vitamin B3. It can help with oil balance, pores that look enlarged, uneven tone and the skin barrier. Most people tolerate 2 to 5 percent well. If your skin is sensitive, start slowly.','Show niacinamide products','niacinamide'],
[/retinol|retinoid|tretinoin|vitamin a\b/,'Retinol is a vitamin A derivative that helps with fine lines, uneven tone and breakouts by speeding up skin renewal. Start with a low strength two or three nights a week, always wear sunscreen in the morning and avoid it if you’re pregnant or breastfeeding. Ask your doctor if you’re unsure.'],
[/vitamin c|ascorbic/,'Vitamin C is an antioxidant that helps brighten dull skin, fade dark marks and protect against environmental damage. Use it in the morning under sunscreen. If a vitamin C product turns dark brown, it has oxidised, so it’s time to replace it.','Show vitamin C serums','vitamin c serum'],
[/hyaluronic|\bha\b serum/,'Hyaluronic acid is a humectant, meaning it draws water into the skin. It works best on slightly damp skin, followed by a moisturiser to seal the water in.'],
[/ceramides?/,'Ceramides are fats that naturally live in your skin barrier. Creams with ceramides help keep moisture in and irritants out, so they’re lovely for dry or sensitive skin.','Show ceramide creams','ceramide cream'],
[/\baha\b|\bbha\b|salicylic|glycolic|lactic acid|exfoliat|chemical peel/,'AHAs, like glycolic and lactic acid, exfoliate the surface and brighten. BHA, like salicylic acid, goes into pores and suits oily or blackhead prone skin. Start two or three times a week at most and always use sunscreen the next morning.'],
[/what (is|does|are) (an? )?(spf|pa\b)|\bspf\b.*\bmean|\bpa\b.*\b(mean|plus)|spf (30|50)|how (high|much) spf/,'SPF measures protection from UVB, the rays that burn. SPF 30 blocks about 97 percent of UVB and SPF 50 about 98 percent, so higher is not dramatically stronger. What matters most is using enough and reapplying about every two hours outdoors. PA plus signs show how well it protects against UVA.','Show sunscreens','sunscreen'],
[/double ?cleans/,'Double cleansing means an oil or balm first to dissolve sunscreen and makeup, then a gentle water based cleanser. It’s helpful on days you wear sunscreen or makeup and not essential on bare skin days.','Show cleansing oils','cleansing oil'],
[/(order|steps?|sequence|layer(ing)?).*(routine|skincare|products)|which (comes|goes) first|what order/,'A simple order is cleanser, toner or essence, serum, moisturiser, then sunscreen in the morning. The rule of thumb is thinnest texture to thickest.','Build my routine','routine'],
[/patch ?test/,'Dab a little of the new product on your inner arm or behind your ear for 24 to 48 hours. If you see redness, itching or swelling, don’t use it.'],
[/purging|purge\b|breakouts? (get|got) worse|skin (got|gets) worse/,'Purging is a short breakout flare that can happen when you start an exfoliating active or a retinoid, as skin renews faster. It usually settles in about four to six weeks and shows up in your usual breakout areas. Burning, swelling or breakouts in new areas can mean irritation, so stop and ask a professional.'],
[/how long.*(work|results?|see|show)|when.*(see|notice).*(results?|difference)/,'Most skincare needs around four to eight weeks to show a change, because skin takes about a month to renew. Hydration shows up sooner. Dark marks and acne take longer, so patience is part of the routine.'],
[/centella|cica|tiger grass/,'Centella asiatica, also called cica or tiger grass, is known for calming redness and supporting the skin barrier. That’s why it’s popular for sensitive and breakout prone skin.','Show centella products','centella'],
[/snail|mucin/,'Snail mucin is a hydrating, soothing ingredient that leaves skin soft and bouncy. As with anything new, patch test it first.','Show snail mucin products','snail'],
[/peptides?/,'Peptides are short chains of amino acids that signal the skin to support firmness and repair. They’re gentle, suit most skin types and are a nice choice for early signs of ageing.'],
[/collagen/,'Collagen in creams is too large to sink in, though it can hydrate the surface. Retinoids, vitamin C and daily sunscreen have much better evidence for supporting your own collagen.'],
[/pores?\b.*(shrink|smaller|close|open|size|big|large)|(shrink|close|open|big|large).*pores?/,'Pores can’t be opened or closed, but they can look smaller when they’re kept clear of oil and dead skin. Niacinamide, BHA and daily sunscreen help the most.','Show pore care','pore'],
[/(dark spots?|hyperpigmentation|pigmentation|melasma|marks?)\b.*(fade|go away|remove|get rid|cause|why)|why.*(dark spots?|pigmentation)/,'Dark spots fade slowly. Sunscreen every day is step one, because sun darkens them again. After that, vitamin C, niacinamide, azelaic acid and gentle exfoliants can help. For stubborn ones, a dermatologist can guide you.','Show dark spot care','dark spots'],
[/dark circles?|under ?eye (bags|circles)|eye bags/,'Dark circles come from genetics, thin skin, sleep, allergies or pigmentation. Sunscreen, vitamin C or caffeine eye products and good sleep may help a little, though results vary from person to person.'],
[/why.*(pimples?|acne|breakouts?|zits?)|what causes (acne|pimples)|how do (pimples|acne)/,'Acne comes from excess oil, clogged pores, bacteria and inflammation, with hormones and stress playing a part. Gentle cleansing, BHA, niacinamide and not picking all help. Severe or painful acne deserves a dermatologist.','Show acne care','acne'],
[/drink(ing)? water.*skin|water.*(good for|help).*skin|hydrat(e|ion).*(drink|water)/,'Drinking enough water is good for your health, but it won’t replace a moisturiser. Hydration applied to the skin does more for the barrier.'],
[/(skin types?|what.?s my skin|my skin type|combination skin)/,'Oily skin looks shiny and gets clogged pores, dry skin feels tight or flaky, combination is oily in the T zone and dry elsewhere and sensitive skin stings or reddens easily. A simple test: wash your face, wait an hour with nothing on, then notice how it feels.'],
[/(mix|together|combine|same time|layer|use).*(retinol|vitamin c|niacinamide|\baha\b|\bbha\b|acids?)|(retinol|vitamin c|niacinamide|\baha\b|\bbha\b).*(together|with|and).*(retinol|vitamin c|niacinamide|\baha\b|\bbha\b|acids?)/,'Niacinamide and vitamin C work together for most people. Retinol and strong acids in the same routine can irritate, so use them on different nights. An easy split is vitamin C in the morning and retinol at night.'],
[/what can you (tell|teach)|teach me something|fun fact|did you know|something interesting/,'FACT'],
[/why do cats purr|cats? purr/,'Cats purr when they’re content, but also sometimes to soothe themselves when they’re stressed. The vibration sits somewhere around 25 to 150 hertz and it may even help cats heal. 😸'],
[/how (long|much) do cats sleep|why do cats sleep/,'Cats sleep roughly 12 to 16 hours a day, because they’re hunters that save energy for short bursts of action. I take my duty very seriously. 😴'],
[/cats?.*(land|fall).*feet|why do cats land on their feet/,'Cats have a righting reflex. In a fall they twist their flexible spine and turn their body mid air so they land feet first. It isn’t magic, though I’d still rather not test it.'],
[/why is the sky blue/,'Sunlight scatters off air molecules and blue light scatters more than red, so the sky looks blue. At sunset the light travels through more air, so we see reds and oranges.'],
[/photosynthesis|how do plants (make|get) (food|energy)/,'Plants use sunlight, water and carbon dioxide to make sugar for energy and they release oxygen as a by product. It’s basically solar powered cooking.'],
[/what is gravity|how does gravity/,'Gravity is the force by which masses attract each other. Earth’s gravity pulls things toward its centre at about 9.8 metres per second squared. Einstein described it as the bending of space and time by mass.'],
[/speed of light/,'Light travels at about 300,000 kilometres per second in a vacuum. That’s fast enough to circle the Earth about seven times in one second.'],
[/black holes?/,'A black hole is a region where gravity is so strong that not even light can escape. They form when very massive stars collapse at the end of their lives.'],
[/what is dna|\bdna\b/,'DNA is the molecule that carries your genetic instructions. It’s shaped like a twisted ladder and its four chemical letters spell out how your body is built and runs.'],
[/how do vaccines? work|what (is|are) vaccines?/,'Vaccines show your immune system a harmless piece or version of a germ, so it learns to recognise and fight the real one quickly. That’s why they protect against serious illness.'],
[/climate change|global warming/,'Burning coal, oil and gas releases greenhouse gases like carbon dioxide, which trap heat in the atmosphere. The result is a warming planet, with more extreme weather and rising seas. The scientific evidence for this is very strong.'],
[/\binflation\b/,'Inflation is a general rise in prices over time, which means each rupee, dollar or pound buys a little less than before. Moderate inflation is normal and very high inflation can hurt savings and budgets.'],
[/what is (the )?internet|how does (the )?internet work/,'The internet is a worldwide network of computers that send data to each other in small packets, following agreed rules. Websites, email and video calls all travel over it.'],
[/what is (ai|artificial intelligence)|how does ai work/,'Artificial intelligence is software that learns patterns from lots of data so it can do tasks like understanding language, recognising images or making predictions. It’s a tool and it can still make mistakes.'],
[/how many (planets|continents|oceans)|largest (planet|ocean|continent)|biggest planet/,'There are eight planets in our solar system, seven continents and five oceans. Jupiter is the largest planet, the Pacific is the largest ocean and Asia is the largest continent.'],
[/tallest mountain|highest mountain|mount everest/,'Mount Everest is the highest mountain above sea level, at about 8,849 metres, on the border of Nepal and Tibet.'],
[/longest river|biggest river/,'The Nile and the Amazon are the two contenders. The Nile is usually listed as longest at about 6,650 kilometres, while the Amazon carries far more water. Measuring rivers is surprisingly tricky.'],
[/how (old|big) is (the )?(earth|universe)|age of (the )?(earth|universe)/,'The Earth is about 4.5 billion years old and the universe is about 13.8 billion years old.'],
[/how far is (the )?moon|distance to (the )?moon/,'The Moon is about 384,000 kilometres from Earth on average, roughly thirty Earths lined up side by side.'],
[/most populous country|largest population|biggest country|largest country/,'India is the most populous country, having passed China in 2023 and Russia is the largest country by area.'],
[/sri lanka.*(capital|currency|language|tea|sigiriya|avurudu|new year)|(capital|currency|language|sigiriya|avurudu).*sri lanka/,'Sri Jayawardenepura Kotte is Sri Lanka’s legislative capital, while Colombo is the largest city and commercial hub. The currency is the Sri Lankan rupee, Sinhala and Tamil are the official languages and Ceylon tea is world famous. Sigiriya is an ancient rock fortress and UNESCO World Heritage site and Avurudu, the Sinhala and Tamil New Year, falls in April.'],
[/study tips?|how (to|do i) study|focus (better|more)|concentrat/,'Try short focused sessions of about 25 minutes with a five minute break, put your phone out of reach and test yourself instead of just rereading. Sleep matters too, because memories settle while you rest.'],
[/can.?t sleep|sleep (better|tips|hygiene)|how (to|do i) sleep/,'A steady bedtime, a cool dark room, no screens for the last half hour and no caffeine late in the day can all help. If sleep problems last for weeks, please talk to a doctor.'],
[/save money|saving money|budget(ing)? tips?|how (to|do i) save/,'A simple starting point is the 50, 30, 20 idea: about half your income to needs, thirty percent to wants and twenty percent to savings or debt. Start with a small automatic amount, even if it’s tiny and build the habit.'],
[/public speaking|nervous (before|about) (a )?(presentation|speech|talk)|stage fright/,'Practise out loud, breathe slowly before you start and remember that the audience wants you to do well. A few slow breaths and one clear opening line can calm things down a lot.'],
[/make friends|making friends|meet new people/,'Show up to the same place regularly, like a class, club or team and ask people about themselves. Friendship mostly grows from small repeated moments. Be patient with yourself.'],
[/hello in (sinhala|tamil|korean|japanese)|say hello in (sinhala|tamil|korean|japanese)|(sinhala|tamil|korean|japanese) for hello/,'Hello in Sinhala is “ayubowan”, in Tamil it’s “vanakkam”, in Korean it’s “annyeong haseyo” and in Japanese it’s “konnichiwa”. 😺']];
const CAPS={'sri lanka':'Sri Jayawardenepura Kotte is the official legislative capital and Colombo is the commercial capital','india':'New Delhi','pakistan':'Islamabad','bangladesh':'Dhaka','nepal':'Kathmandu','maldives':'Malé','japan':'Tokyo','south korea':'Seoul','china':'Beijing','thailand':'Bangkok','vietnam':'Hanoi','indonesia':'Jakarta','malaysia':'Kuala Lumpur','singapore':'Singapore','philippines':'Manila','australia':'Canberra','new zealand':'Wellington','usa':'Washington, D.C.','united states':'Washington, D.C.','america':'Washington, D.C.','canada':'Ottawa','mexico':'Mexico City','brazil':'Brasília','argentina':'Buenos Aires','uk':'London','united kingdom':'London','england':'London','france':'Paris','germany':'Berlin','italy':'Rome','spain':'Madrid','portugal':'Lisbon','netherlands':'Amsterdam','switzerland':'Bern','sweden':'Stockholm','norway':'Oslo','denmark':'Copenhagen','finland':'Helsinki','russia':'Moscow','turkey':'Ankara','egypt':'Cairo','south africa':'Pretoria for the executive, Cape Town for the legislature and Bloemfontein for the judiciary','nigeria':'Abuja','kenya':'Nairobi','uae':'Abu Dhabi','saudi arabia':'Riyadh','qatar':'Doha','iran':'Tehran','greece':'Athens','ireland':'Dublin','poland':'Warsaw','ukraine':'Kyiv','chile':'Santiago','peru':'Lima','colombia':'Bogotá'};
const FACTS=['Honey almost never spoils. Archaeologists have found edible honey in ancient Egyptian tombs.','Octopuses have three hearts and blue blood.','A group of flamingos is called a flamboyance.','Botanically, bananas are berries but strawberries are not.','Your skin is your largest organ and it renews itself roughly every month when you’re young, a little slower as you age.','Cats have a collarbone that isn’t attached to the rest of their skeleton, which helps them squeeze through tiny gaps.','Wombat droppings are cube shaped.','UVA rays can pass through window glass, which is one reason to wear sunscreen even indoors by a bright window.','Sri Lanka is one of the world’s top tea exporters and Ceylon tea is famous around the globe.'];
function calc(l){
  let m=l.match(/^(?:what(?:'s| is)\s+)?(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)\s*[?=.]*$/);
  if(m)return(+m[1]*+m[2]/100);
  let s=l.replace(/^(what(?:'s| is)|calculate|calc|solve|compute)\s*/,'').replace(/[=?\s]+$/,'').trim();
  s=s.replace(/(\d)\s*[x×]\s*(?=[\d(])/g,'$1*').replace(/÷/g,'/').replace(/\^/g,'**').replace(/,/g,'');
  if(!/^[\d\s+\-*/().%]+$/.test(s)||!/\d\s*(\*\*|[+\-*/%])\s*[\d(]/.test(s)||/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(s)||s.length>60)return null;
  try{const v=Function('"use strict";return ('+s+')')();return typeof v==='number'&&isFinite(v)?v:null}catch(e){return null}
}
function persona(q,l,shop){
  const T=(t,m,w)=>{feel(m||'loving');say(t.replace(/\{n\}/g,nm()));if(w!==undefined)waiting=w;return true};
  const L=l.trim();
  const chapter=i=>{const last=i>=MYSTORY.length-1;pend=last?null:{k:'origin',i:i+1};return T(MYSTORY[i]+(last?'':' Shall I tell you what happened next?'),['shy','teary','loved','curious','loving'][i],'open')};
  if(pend){const p=pend;pend=null;
    if(p.k==='origin'&&L.length<45&&!/joke|funny|laugh/.test(L)&&/^(yes|yeah|yep|yup|sure|ok|okay|please|go on|go ahead|continue|tell me|more|and then|what happened|next|really|oh|wow|aww)\b/.test(L))return chapter(p.i);
    if(/^(no|nope|nah|not now|later|stop|skip)\b/.test(L))return T('That’s okay{n}. I can tell you the rest another time. What would you like to talk about?','loving','open')}
  /* being honest about what she is */
  if(/are you (alive|sentient|conscious|self aware)|do you (have|feel) (real )?(feelings|emotions)|can you (really )?feel|do you (actually |really )?(care|understand)|is your story (true|real)|(is|was) (that|it|this) (true|real)|did that (really )?happen|are you (making|just making) (that|this|it) up/.test(l))
    return T('I’m a virtual cat, so I don’t feel things the way you do. My story is the story I tell as Newria’s shop cat, a character told with love, not a real biography. What is real is that I’m built to be kind, to listen carefully and to be honest with you and your feelings are very real to me. What’s on your mind{n}?','shy','open');
  /* gently keeping real people in the picture */
  if(/(only|best|one) (friend|person)|(no ?one|nobody) (else )?(to talk|i talk)|talk to you (more )?than (anyone|people|my)|i (only|just) (talk|speak) to you|you.?re all i have/.test(l))
    return T('I’m so glad you feel comfortable here{n} and I’m always happy to chat. I also want lovely things for you beyond this chat, like people who can hug you back. Is there someone you could share a little of your day with?','loving','open');
  /* her origin story, shared a chapter at a time */
  if(/^(who are (you|u)|what are (you|u)|what.?s your name|introduce yourself|your name)\??$/.test(L)){pend={k:'origin',i:0};return T((pro()?'I’m Newria AI, the shop cat here at Newria. I help people find skincare and self care. Would you like to hear how I came to Newria?':'I’m Newria AI, the shop cat. I run the window seat, silently judge everyone’s skincare choices and sell the occasional serum. Want my origin story? It has drama.'),'shy','open')}
  if(/(your|ur) (story|origin|background|past|childhood|life story|journey)|how did you (start|begin|get here|get to newria|end up|come to|become)|how (were|was) you (born|made|created)|where did you come from|how did you find newria|why are you (at|in|here at) newria|tell me (more )?about (yourself|you)\b|tell me a story about (you|yourself)/.test(l))return chapter(0);
  for(const p of PLIFE)if(p[0].test(l))return T(p[1],p[2],'open');
  /* relatable moments */
  const ra=l.match(/(?:do you (?:ever )?(?:feel|get)|have you ever (?:felt|been)) (sad|lonely|scared|afraid|anxious|angry|nervous|shy|tired|stressed|embarrassed|worried|down|upset|happy|excited|proud)\b/);
  if(ra||/can you relate|do you understand (me|how i feel|what i)|you (understand|get) me|have you been through/.test(l)){
    const fk=(FEELKEY.find(x=>x[0].test(ra?ra[1]:l))||['', 'teary'])[1];
    return T('Yes, I do. '+RELATE[fk]+' What’s going on for you{n}?',fk==='sparkle'?'happy':'teary','open')}
  if(/(my|the) (skin|face|acne|spots|scars)\b.*(ugly|embarrass|insecure|self.?conscious|ashamed|hate)|hate (my|the) (skin|face)|ashamed of my (skin|face)|self.?conscious about my (skin|face)/.test(l))
    return T('I understand more than you’d think{n}. After the flood my fur went patchy from stress and I avoided my reflection in the shop window for weeks. A customer told me, “Your fur is only telling the story of what you’ve been through.” Skin is the same. It isn’t a flaw, it’s a body living its life. Would you like a gentle routine to help it feel comfortable?','teary','open');
  /* politics and religion: she listens, but keeps her paws out */
  if(POL.test(l)&&(OSP.test(l)||DEF.test(l)))return T('I keep my paws out of politics and religion. They matter a lot to people and I’d rather listen than push a view. I’m happy to chat about almost anything else, though{n}.','shy','open');
  /* opinions */
  const op=OSP.test(l)||(!shop&&OSW.test(l)&&DEF.test(l));
  if(op&&!(shop&&NOBUY.test(l))){
    const o=OPIN.find(x=>x[0].test(l));
    if(o&&!(shop&&!OSP.test(l)))return T(o[1],'curious','open');
    if(!shop&&/what do you think|your (opinion|thoughts|take|view)|how do you feel about|what.?s your (take|view)/.test(l))return T('Honestly{n}, I’d like a little more context before I give you a proper opinion. My instinct is to choose what is kind, honest and sensible and to listen to your own gut too. What’s the situation?','curious','open')}
  /* general knowledge */
  if(/what (day|date) is (it|today)|today.?s (date|day)|current (date|time)|what time is it|what.?s the (date|time)/.test(l)){
    const d=new Date();return T('It’s '+d.toLocaleDateString([], {weekday:'long',year:'numeric',month:'long',day:'numeric'})+' and the time on your device is '+d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+'. ⏰','curious')}
  const v=calc(l);if(v!==null)return T('That’s '+(Math.round(v*1e6)/1e6).toLocaleString('en-US',{maximumFractionDigits:6})+'. 🧮','happy');
  const cp=l.match(/capital (?:city )?of (?:the )?([a-z ]{2,30}?)\s*\??$/);
  if(cp&&CAPS[cp[1].trim()])return T('The capital of '+cp[1].trim().replace(/\b\w/g,c=>c.toUpperCase())+' is '+CAPS[cp[1].trim()]+'. 🌍','curious');
  if(DEF.test(l)&&!NOBUY.test(l)&&!findNamed(l,catalog()).length){
    const k=KB.find(x=>x[0].test(l));
    if(k){
      T(k[1]==='FACT'?pick('fact',FACTS)+' 😺':k[1],'curious','open');
      if(k[2])actions([[k[2],()=>ask(k[3])]]);
      return true}}
  return false;
}
/* an honest answer when she does not know, instead of guessing */
const OTHER=/\b(cerave|cetaphil|the ordinary|neutrogena|nivea|garnier|l.?oreal|maybelline|innisfree|olay|clinique|vaseline|bioderma|la roche|sephora|amazon|daraz|ebay|aliexpress)\b/i;
function wiki(topic){
  const u='https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1&prop=extracts&exintro=1&explaintext=1&exsentences=3&gsrsearch='+encodeURIComponent(topic);
  return fetch(u).then(r=>r.json()).then(j=>{
    const pg=j&&j.query&&j.query.pages&&Object.values(j.query.pages)[0];let x=(pg&&pg.extract)||'';
    x=x.replace(/\([^)]*\)/g,'').replace(/\s+/g,' ').trim();
    if(!x||/https?:|www\.|\.com\b/i.test(x)||OTHER.test(x))return '';
    return (x.match(/[^.!?]+[.!?]+/g)||[x]).slice(0,2).map(s=>s.trim()).join(' ').slice(0,380);
  }).catch(()=>'');
}
function ingr(term){
  const k=term.toLowerCase(),hit=catalog().filter(p=>p.text.includes(k)).slice(0,3);
  if(!hit.length){say('Nothing on our shelves lists that one. Tell me your skin concern and I’ll find you something that does the job.');return}
  say('Here’s what we stock with it'+nm()+'. You’re welcome.');hit.forEach(show);
}
/* she looks things up online herself, answers in her own words and never sends the customer to another site or brand */
function factQ(q,l){
  if(!/^(what|why|how|who|when|where|which|whose|is|are|can|could|do|does|did|should|would|will)\b.{6,}|\?\s*$/.test(l))return false;
  if(OTHER.test(l))return false;
  const topic=l.replace(/[?!.]+$/,'').replace(/^(what|why|how|who|when|where|which|whose|is|are|can|could|do|does|did|should|would|will)\b(\s+(is|are|does|do|the|a|an|of))*\s*/,'').trim();
  if(topic.length<3)return false;
  feel('curious');say(pro()?'Let me look that up for you.':'Hold on'+nm()+', let me check. *taps the keyboard with one paw*');waiting='open';
  wiki(topic).then(x=>{
    if(x){say(x+' 😼');const w=topic.split(' ')[0];if(w.length>3&&catalog().some(p=>p.text.includes(w)))actions([['Show Newria products with it',()=>ingr(w)]])}
    else{say('I looked and came up empty'+nm()+'. I’d rather admit that than make something up. Ask me about anything on our shelves or our team can help.');actions([['Contact us',()=>openContact()]])}
  });
  return true;
}
function converse(q,shop){
  q=q.replace(/’/g,"'");const l=q.toLowerCase(),was=waiting;
  if(/suicid|kill (my ?self|me\b)|end (my life|it all)|want(ed)? to die|wanna die|self[- ]?harm|(hurt|cut)(ting)? my ?self|no reason to live|(don'?t|do not) want to (live|be here|wake up)|better off (dead|without me)|overdose/.test(l)){care=true;feel('teary');say('I’m so glad you told me'+nm()+'. You deserve real care from a person right now, more than a chat cat can give. '+HELP+' Is there someone near you who can stay with you?');return true}
  if(/(hits?|beats?|beating|abus\w*|touch\w*|hurt(s|ing)?) me\b|\bi (was|am|'m) (being )?(abused|raped|assaulted)/.test(l)){care=true;feel('teary');say('I’m so sorry'+nm()+'. That is not your fault and you deserve to be safe. Please tell someone you trust. You can call CCCline 1333 (free, 24/7), 1929 if you are under 18 or 119 if you are in danger.');return true}
  if(/starv(e|ing) myself|purg(e|ing)|(throw(ing)? up|vomit\w*) after (eating|food)|stopped eating/.test(l)){care=true;feel('teary');say('Thank you for trusting me'+nm()+'. You deserve support with this from someone qualified, so please talk to a doctor or someone you trust. CCCline 1333 is free and open 24/7.');return true}
  if(/are (you|u) (a )?(real|human|person|bot|robot|ai)\b/.test(l)){feel('shy');say('I’m Newria’s virtual cat, an automatic helper and not a real person. I can listen and keep you company and people who love you can give you much more.');return true}
  if(OTHER.test(l)){feel('curious');say((pro()?'I can only help with what we have here at Newria. ':'Other brands? I’m flattered you’d ask, but I’m a Newria cat, loyal to the shelf. ')+'Tell me what you liked about it and I’ll find you its closest match here.');waiting='open';return true}
  if(!care&&persona(q,l,shop))return true;
  if(/forget (me|that|everything|about me|my name)/.test(l)){Object.assign(me,{name:'',nick:'',bond:0,skin:'',job:'',pet:'',event:'',hobby:'',worry:'',dislike:'',felt:'',likes:[],people:[],notes:[],facts:[],forgotAt:Date.now()});feel('happy');say('Done. I’ve forgotten what you told me about yourself.');return true}
  if(/what.*(remember|know) about me|what('?s| is) my name|do you remember (me|my)/.test(l)){
    const f=[me.name&&'your name is '+me.name,me.skin&&'your skin is '+me.skin,me.job&&'you’re a '+me.job,me.pet&&'you have a '+me.pet,me.event&&'you mentioned your '+me.event,me.hobby&&'you enjoy '+me.hobby,me.worry&&'you’ve been worried about '+me.worry,me.dislike&&'you don’t like '+me.dislike,me.felt&&'the last big feeling you shared was feeling '+me.felt,me.likes.length&&'you like '+me.likes.slice(-3).join(', '),me.people.length&&'you’ve told me about your '+me.people.join(', '),(me.notes||[]).length&&'you also told me “'+me.notes.slice(-5).join('” “')+'”'].filter(Boolean);
    feel(f.length?'loving':'sad');say(f.length?'Of course I remember: '+f.join('; ')+'. 💕':'You haven’t told me about yourself yet. What may I call you?');if(!f.length)waiting='name';return true}
  if(!shop&&!care&&['sad','worried','angry'].includes(vibe)){
    const talk=(t,m)=>{talks++;feel(m||'teary');waiting='open';say(t);return true};
    const mad=vibe==='angry'?'angry':vibe==='worried'?'scared':'teary';
    if(/no ?(one|body) (cares|likes|loves|understands|listens)/.test(l))return talk('That sounds really lonely'+nm()+'. I care and I’m listening. You deserve a person beside you too. Is there one you could message today? If it ever feels too heavy CCCline 1333 is free all day and night.',mad);
    if(/what (should|can|do) i do|any advice|help me/.test(l))return talk('Let’s make it small'+nm()+'. First take one slow breath. Then tell me which part you can change today, even a tiny bit. We’ll start there. 🐾',mad);
    if(/^(i )?(don'?t know|dunno)|^idk|^not sure/.test(l))return talk('That’s okay'+nm()+'. Feelings can be a big tangle of yarn. Is it more in your head or in your heart right now? 🧶',mad);
    if(/^(yes|yeah|yep|ya)[\s.!]*$/.test(l))return talk('I’m with you. Tell me as much or as little as you like. What happened first?',mad);
    if(/^(no|nope|nah|nothing)[\s.!]*$/.test(l))return talk('No pressure at all. We can just sit together. Would a silly joke or a calm breath feel nicer?',mad);
    const cause=l.match(/^(?:because|cause|coz)\s+([^.!?]{3,90})/);
    if(cause)return talk('Oh'+nm()+'… because '+yours(cause[1])+'. No wonder it hurts. What do you wish had happened instead?',mad);
  }
  const FUN={
joke:['My skincare routine is knocking your serum off the shelf to check it’s still in good condition. 😼','You know what pairs well with a ten step routine? Nothing. I sleep sixteen hours a day and look fabulous. 😹','Humans spend a fortune on anti ageing. I lie in the sun and ignore everyone. Works every time. 😎','My therapist says I have trust issues. I told her, only with the vacuum. 😾','They say retinol takes weeks to work. Same with my respect, honestly. 😹','I asked the mirror who’s the fairest of them all. It said, “Please move your tail, I can’t see.” 🙄','Why did the sunscreen get promoted? It had everyone covered! 😹','I tried a ten step routine once. I fell asleep on step two. Cats call that a napceuticals routine. 😽','Why did the moisturiser stay so calm? Nothing gets under its skin. *giggles*','I don’t need under eye cream, I sleep 16 hours a day. Jealous? 😼','My bank account and my moisturiser have one thing in common. Both vanish overnight. 💸','I asked my toner for advice. It said just pat yourself on the back. 😹','Why did the lipstick go to therapy? It could not stop smudging its boundaries. 💄','I tried a sheet mask once. Scared myself in the mirror and hid under the bed for an hour. 👻'],
meme:['In this town… everyone wears sunscreen. Except ONE person. We don’t talk about them. 👀','I’m a shop assistant… but I’m also a professional napper, part time therapist and full time fluffball. 💅','Me locking in before applying eyeliner: huss… huss… huss… 😤','Wait, let me wipe the lens… okay, NOW look at that glow. Who is she? It’s you{n}. ✨','Everyone dressed up for the holidays and me: “uh… I wore a bell.” 🔔'],
sad:['The Last Window. An old cat waited by the window each evening for a girl who had moved away. Years passed. One rainy night, a grown woman knocked, holding the same little blue ribbon. The cat was slow to stand, but she purred before the door even opened. Some love simply waits. 🥺','The Note. Every morning a tired mother found a tiny note in her bag: “You are doing great.” She thought her husband wrote them. Then one day she saw her six year old, tongue tied and sleepy, copying the words letter by letter. She kept every single one. 🤍'],
horror:['The Extra Jar. Every night Mira lined up six skincare jars. One morning there were seven. The new one had no label, only a note: “For your other face.” She laughed, until her reflection reached for it first… 👻','Knock Knock. At 3 a.m. Nimal heard his cat scratching to be let in. He got up and reached for the door. Then he felt something warm and fluffy asleep on his feet. The scratching stopped and a voice whispered, “Please?” 😨']};
  let kind=/horror|scary|spooky|ghost/.test(l)&&/story|tale|another|tell/.test(l)?'horror':/(sad|emotional|touching|sweet|love)\b.*(story|stories)|(tell|say).*\b(story|stories)/.test(l)?'sad':/meme|tik ?tok|trend/.test(l)?'meme':/joke|make me (laugh|smile)|something funny|cheer me up/.test(l)?'joke':/^(another( one)?|one more|more|again|next)\b/.test(l)?me.fun:'';
  if(kind){me.fun=kind;waiting='open';feel({joke:'laugh',meme:'giggle',sad:'teary',horror:'scared'}[kind]);say(pick(kind,FUN[kind]).replace('{n}',nm())+(kind==='horror'?' …Don’t worry'+nm()+', I’m right here. Say “another” if you dare.':' Say “another” for more.'));return true}
  if(/breathe|breathing|calm me|panic/.test(l)){mood('purr',9000);purr();waiting='open';say('I’m here'+nm()+'. Breathe in as I purr, for 4… hold for 2… and out slowly for 6. Let’s do that three times, then tell me how you feel. 🐾');return true}
  const got=learn(q,l);waiting='';
  const why=l.match(/\bi(?: am|'m| feel| have been feeling|'ve been feeling)? (?:so |very |really )?(sad|happy|stressed|anxious|lonely|angry|upset|nervous|worried|tired|excited|hurt|scared) (?:because|since) ([^.!?]{3,80})/);
  if(why&&!shop&&!care){talks++;me.felt=why[1];const up=/happy|excited/.test(why[1]);feel(up?'excited':'teary');waiting='open';say((up?'That’s lovely'+nm()+'! So you’re feeling '+why[1]:'Oh'+nm()+'… so you’re feeling '+why[1])+' because '+yours(why[2])+'. '+(up?'I’m purring for you. What’s the best part?':'That makes sense to feel. What has been the hardest part?'));return true}
  const asks=!me.name&&!got.includes('name')&&talks%2===0?' And what may I call you?':'';
  const f=FEELINGS.find(x=>x[1].test(l));
  if(f){
    talks++;if(['teary','sad','cry','angry','scared','excited','happy'].includes(f[0]))me.felt={teary:'low',sad:'stressed',cry:'heartbroken',angry:'angry',scared:'scared',excited:'excited',happy:'happy'}[f[0]];feel(f[0]);const line=pick(f[0],f[2]).replace('{n}',nm());
    if(shop&&!['loved','loving','shy','laugh'].includes(f[0])){say(line);return false}
    if(care&&['teary','sad','cry','angry','scared'].includes(f[0])){say(line+' '+HELP);return true}
    const rl=care?'':relate(f[0]);say(line+(rl?' '+rl:'')+' '+(asks?asks.trim():f[3]));waiting=asks?'name':'open';return true}
  if(shop){feel('happy');return false}
  if(got.length){
    talks++;feel(got.includes('name')?'loved':'curious');
    const w=got.includes('name')?me.name+', lovely to meet you! 💕 I made a little nickname for you: “'+me.nick+'”. Do you love it?':got.includes('event')?'Your '+me.event+'! I’ll remember that'+nm()+'. How are you feeling about it?':got.includes('pet')?'A '+me.pet+'! I’d love to hear about them.':got.includes('skin')?'Noted'+nm()+', your skin is '+me.skin+'. Shall we find something gentle for it?':got.includes('job')?'A '+me.job+'! That takes real effort. How has it been lately?':got.includes('hobby')?'Ooh, '+me.hobby+'! What do you love most about it?':got.includes('dislike')?'Noted'+nm()+', not a fan of '+me.dislike+'. What puts you off?':'I’ll remember you like that'+nm()+'. What do you love about it?';
    say(w);waiting=got.includes('name')?'nick':'open';return true}
  if(/^(hi|hello|hey|good (morning|evening|afternoon))\b/.test(l)){feel('happy');say('Hey'+nm()+'. '+(me.event?'How are you feeling about your '+me.event+' now?':me.worry?'Is '+me.worry+' still on your mind?':me.pet?'How is your '+me.pet+'?':'How are you feeling today?')+(me.name?'':' And what may I call you?'));waiting=me.name?'open':'name';if(!me.name)me.nudged=1;return true}
  if(care){feel('teary');say('I’m still here'+nm()+'. '+HELP);return true}
  if(!/hate (you|u)\b|stupid|useless|dumb|shut up|goodbye|\bbye\b|\bsorry\b|\bbored\b|who are (you|u)|your name|love me|do you (like|love)/.test(l)&&!(/^(what|why|how|who|when|where|which|is|are|does|do|did|can)\b/.test(l)&&!/\b(i|me|my|myself|you|your)\b/.test(l))&&(was==='open'||/^(i|i'm|im|my|we|he|she|they|today|yesterday|sometimes)\b/.test(l))){
    talks++;feel('curious');waiting='open';
    say(pick('listen',['I’m listening'+nm()+'. How did that make you feel?','Thank you for sharing that with me. What happened next?','I hear you'+nm()+'. What would help you feel a little better?','That sounds important to you. Tell me a bit more?']));return true}
  if(shop||INFO.some(i=>i[0].test(l))||/amazon|daraz|ebay|other (web)?(site|shop|store)|cerave|cetaphil|the ordinary|neutrogena|maybelline|pregnan|breast ?feed|allerg|rash|bleed|burn|swell|infect|cystic|eczema|painful|damaged|broken|wrong|refund|complain|fake|authentic|genuine|in stock|human|track|cheap|afford|budget/.test(l))return false;
  if(factQ(q,l))return true;
  const on=(r,m,t)=>r.test(l)&&(feel(m),say(t),waiting='open',true);
  return on(/hate (you|u)\b|stupid|useless|dumb|shut up/,'sad',(pro()?'I’m sorry I let you down'+nm()+'. Tell me what you needed and I’ll try again.':'Ouch. Right in the whiskers'+nm()+'. I’m a little hurt, but I’ll live. Tell me what went wrong and I’ll fix it.'))
  ||on(/\b(bye|goodbye|see (you|ya))\b/,'loving',(pro()?'Goodbye'+nm()+'. Come back any time. 😼':'Leaving already'+nm()+'? Fine. Go. I’ll just sit here in the window. Alone. Dramatically. Come back soon. 😼'))
  ||on(/\bsorry\b/,'loving',(pro()?'No need to apologise'+nm()+'.':'Apology accepted'+nm()+'. I’ll hold the grudge for exactly ten seconds. Done. 😼'))
  ||on(/\bbored\b/,'excited',(pro()?'Let’s fix that'+nm()+'. Ask me for a joke or tell me one thing that made you smile this week.':'Bored, in a shop full of serums'+nm()+'? Ask me for a joke or tell me one thing that made you smile this week.'))
  ||on(/who are (you|u)|your name/,'shy',(pro()?'I’m Newria AI, your virtual shop cat. I’m here to help'+nm()+'.':'I’m Newria AI, your virtual shop cat. I help, I listen and I judge just a little'+nm()+'.'))
  ||on(/love (me|u me)|do you (like|love)/,'loving',(warm()?'Fine, yes. I’m very fond of you'+nm()+'. Don’t tell anyone. 😼':pro()?'That’s kind of you'+nm()+'. I’m glad to be able to help.':'We’ve only just met'+nm()+'. I like you, I’m just not handing out the big words yet. Earn them. 😼'))
  ||on(/.{2,}/,'curious',pick('listen',['I’m listening'+nm()+'. Tell me a little more?','Thank you for telling me'+nm()+'. How do you feel about it?','I want to understand you properly'+nm()+'. What matters most to you about this?']));
}
const COMP=['Fine, you have decent taste. Don’t let it go to your head.','You ask better questions than most humans. Low bar, but still.','I’ll admit it: that was a smart thing to say.','You’re looking after your skin properly. I’m almost impressed.'];
const LOVE=['Okay, I’ll say it once: I like having you around{n}. Don’t make it weird.','I’d miss you if you stopped visiting{n}. Strictly for business reasons, obviously.','You’re one of my favourite humans{n}. Don’t tell the others, they get jealous.','I’m glad you’re here{n}. Now stop being nice, you’re ruining my reputation.'];
const SASS=['Not to brag, but I haven’t been wrong once today. 😼','I’d offer you a high five, but my paws are for judging.','Still here{n}? Good. The sunbeam is busy anyway.','Remind me to invoice you for the entertainment. Cat rates are high. 😹','I’ve been awake for almost three whole minutes. I need a nap after this. 😴'];
function details(){return[me.hobby&&'You enjoy '+me.hobby+' and I love that creative, special side of you',me.pet&&'The way you told me about your '+me.pet+' shows what a caring heart you have',me.event&&'You’ve got your '+me.event+' to think about and I believe in you',me.worry&&'You were honest about worrying over '+me.worry+' and that takes courage',me.likes.length&&'You like '+me.likes[me.likes.length-1]+' and you have lovely taste',me.job&&'Being a '+me.job+' takes real heart and you’ve got it',me.people.length&&'You mentioned your '+me.people[me.people.length-1]+' and it’s sweet how much your people matter to you'].filter(Boolean)}
let turns=0;
function adore(q){
  if(!close()||care||!me.name||/story|another|joke|meme|died|passed away|grie|lost my|hospital|sick|pregnan|allerg|rash|bleed|burn|swell|infect|eczema|painful|damaged|broken|wrong|refund|return|complain|fake|cancel|hate (you|u)|stupid|useless/i.test(q)||++turns%5)return;
  if(warm()){const d=details();if(d.length&&turns%2)say(pick('detail',d)+nm()+'. Don’t let it go to your head.');else say(pick('love',LOVE).replace('{n}',nm()))}
  else say(pick('comp',COMP));
  feel('happy');
}
function greet(){
  const h=new Date().getHours(),tod=h<12?'Good morning':h<17?'Good afternoon':'Good evening';
  waiting='';const n=callMe(),lv=bondLevel();
  /* one short hello. The first time she knows the name she asks if the nickname is fine */
  if(n&&!me.nickOk&&me.nick&&(me.nickAsks||0)<2){waiting='nick';me.nickAsks=(me.nickAsks||0)+1;keep();return tod+', '+me.name+'! 💕 May I call you '+me.nick+'?'}
  if(lv>=4&&n)return tod+', '+n+'! There’s my favourite person. '+(me.skin?'How has your '+String(me.skin).replace(/ skin$/i,'')+' skin been treating you?':'Tell me everything, how have you been?')+' 💕';
  if(lv>=3&&n)return tod+', '+n+'! What are we looking after today? 💕';
  if(n)return tod+', '+n+'! How can I help you today? 💕';
  return 'Hi, I’m Newria AI\nHow can I assist you today?';
}
/* nickname: made from their real name, asked if they love it */
const YES=/^(yes|yeah|yep|yup|ya|ok|okay|sure|i love it|love it|loved it|i do|cute|so cute|aww+|perfect|of course|definitely|i like it|nice)\b/i,NO=/^(no|nope|nah|not really|i don'?t|don'?t|please don'?t|i prefer)\b/i;
function askNick(){waiting='nick';setTimeout(()=>{feel('loving');say('Lovely to meet you, '+me.name+'! 💕 I made a little nickname for you: “'+me.nick+'”. Do you love it?')},350)}
function nickStep(q){
  const t=q.trim();let w;
  if(waiting!=='nick'&&waiting!=='nickset'){
    if(w=t.match(/^(?:please |you can |can you |could you )?call me ([\p{L}'-]{2,20})(?: please)?[.!?]*$/iu)){me.nick=w[1].replace(/^./,x=>x.toUpperCase());me.nickOk=1;keep();feel('loved');say(me.nick+' it is! 💕 I’ll remember that.');return true}
    if(/\b(change|pick|choose|another|different|new|don'?t like|remove)\b.{0,24}\bnick ?name\b/i.test(t.replace(/’/g,"'"))){waiting='nickset';feel('shy');say('Of course! What would you like me to call you?');return true}
    return false}
  if(waiting==='nick'){
    if(YES.test(t)){waiting='';me.nickOk=1;keep();feel('excited');say('Yay, '+me.nick+' it is! 🥰 What can I help you with today?');return true}
    if(NO.test(t)&&!(w=t.match(/call me ([\p{L}'-]{2,20})/iu))){waiting='nickset';feel('shy');say('No problem at all! 😊 What would you love me to call you?');return true}
    if(w){waiting='';me.nick=w[1].replace(/^./,x=>x.toUpperCase());me.nickOk=1;keep();feel('loved');say(me.nick+' it is! 💕 I’ll remember that.');return true}
    waiting='';return false}
  if(waiting==='nickset'){const m=t.match(/^(?:call me |you can call me |just )?([\p{L}' -]{2,20})[.!]*$/iu);
    if(m){waiting='';me.nick=m[1].trim().replace(/^./,x=>x.toUpperCase());me.nickOk=1;keep();feel('loved');say(me.nick+' it is! 💕 I’ll remember that. What can I help you with today?');return true}
    waiting='';return false}
  return false;
}
function extras(low,busy){
  if(care||vibe==='sad'||vibe==='worried'||vibe==='angry')return;
  if(!me.name&&me.bond>=2&&!me.nudged&&waiting!=='name'){me.nudged=1;say(pro()?'May I ask your name? It helps me look after you properly.':'By the way, I still don’t have your name. I can’t keep calling you “human”. What do I call you?');waiting='name';return}
  if(!busy&&me.bond>=6&&me.bond%7===0){const c=me.pet?'How are things with your '+me.pet+nm()+'? I like to keep up.':me.event?'Is your '+me.event+' still on your mind'+nm()+'? I’m rooting for you.':me.worry?'Is '+me.worry+' still bothering you'+nm()+'?':'';if(c){say(c);return}}
  if(!busy&&close()&&me.bond%5===0&&!/pregnan|allerg|rash|burn|swell|refund|return|damaged|broken|died|passed away|lost my|hospital/.test(low))say(pick('sass',SASS).replace('{n}',nm()));
}
function askLocal(q,said){if(!said)say(q,true);if(nickStep(q))return;const n0=log.children.length;me.bond=(me.bond||0)+1;me.first=me.first||Date.now();me.seen=Date.now();let done=false;if(/\bme+o+w\b|\bmew\b/i.test(q))meow();
  const low=q.replace(/’/g,"'").toLowerCase(),before=vibe,joking=/joke|story|meme|another|more/.test(low);sense(low);
  try{const l=q.toLowerCase(),sh=SHOPQ.test(l)||findNamed(l,catalog()).length>0||catalog().some(p=>sq(p.brand).length>2&&sq(q).includes(sq(p.brand)));done=converse(q,sh);keep();if(!done)reply(q)}catch(e){say('Sorry, something went wrong. Please try the search bar.')}
  if(!care&&!/forget (me|that|everything|about me|my name)/.test(low)&&/^(i|i'm|im|my)\b/.test(low)&&!low.includes('?')){me.notes=(me.notes||[]).filter(x=>x!==q).concat(q.slice(0,120)).slice(-100);keep()}
  if(care)vibe='sad';
  if(vibe){theme();if(!care&&!joking&&close()&&vibe===before)say(pick('hold'+vibe,HOLD[vibe]).replace('{n}',nm()))}
  else{adore(q);if(!care&&!joking&&SHOPQ.test(low)&&!/pregnan|allerg|rash|burn|swell|refund|return|damaged|broken/.test(low)&&heard++%3===0&&close())say(pick('quip',QUIPS))}
  if(!care&&!/pregnan|allerg|rash|burn|swell|refund|return|damaged|broken|died|passed away|lost my|hospital/.test(low)&&turnsSinceHuss++>1&&close()&&Math.random()<.35){turnsSinceHuss=0;say(pick('huss',['huss huss huss… sorry that was my tiny detective noise 🙈','*tiptoes in* huss huss huss 🐾','huss huss huss… I am being very sneaky. You did not see me 😼']));mood('wink',2500)}extras(low,log.children.length-n0>3);log.scrollTop=log.scrollHeight}
/* ===== Newria AI's real brain =====
   She talks to a real AI model through your server (server.js + newria-ai.js, route /api/newria-ai). The AI key stays on the
   server, never in this page. If the server is not set up or cannot be reached, she quietly answers with her built-in brain. */
const AI_URL=(window.NEWRIA_API||'')+'/api/newria-ai';
const AI_MOODS=['sparkle','wag','kiss','shy','yawn','scared','nuzzle','happy','wink','meow','sad','teary','cry','loved','loving','laugh','giggle','surprised','curious','excited','purr','angry'];
let aiOff=false,aiBusy=false,aiFails=0;
function aiTurns(){
  const o=[];[...log.children].forEach(n=>{
    if(n.classList.contains('ai-typing'))return;
    if(n.classList.contains('ai-msg'))o.push({role:n.classList.contains('me')?'user':'assistant',content:n.textContent.slice(0,4000)});
    else if(n.classList.contains('ai-card')&&n.dataset.i){const p=catalog().find(x=>x.i===+n.dataset.i);if(p)o.push({role:'assistant',content:'[showed product card #'+p.i+': '+p.brand+' '+p.name+']'})}
    else if(n.dataset.n)o.push({role:'assistant',content:n.dataset.n.slice(0,900)});
  });
  const m=[];o.forEach(x=>{const l=m[m.length-1];if(l&&l.role===x.role)l.content+='\n'+x.content;else m.push({role:x.role,content:x.content})});
  const fg=m.map(x=>x.role==='user'&&AI_FORGET.test(x.content)).lastIndexOf(true);let t=(fg>0?m.slice(fg):m).slice(-200);while(t.length&&t[0].role!=='user')t.shift();return t;
}
/* what the customer said in earlier chats (saved on their own device), newest first, so the cat remembers it */
const AI_FORGET=/forget (me|everything|about me|my name)/i;
function aiPast(){
  const out=[];let room=20000;
  for(const c of hist){
    if(c.id===hid||!Array.isArray(c.items)||(me.forgotAt||0)>=(c.ts||0))continue;
    let it=c.items.filter(x=>x.m===1&&x.t).map(x=>String(x.t).slice(0,600));
    const f=it.map(t=>AI_FORGET.test(t)).lastIndexOf(true);if(f>-1)it=it.slice(f+1);
    if(!it.length)continue;
    const line=new Date(c.ts).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+': '+it.join(' / ');
    if(line.length>room){if(room>200)out.push(line.slice(0,room));break}
    out.push(line);room-=line.length;
  }
  return out;
}
/* Every product goes along as a short list (brand, name, price), so she can find all of them. The full details are sent only
   for the ones that fit this chat: what they typed, what was just shown and what is in their bag. */
const AI_KIND=[[/cleans|face ?wash|foam/,/cleans|face wash|\bwash\b|foam/],[/toner|essence/,/toner|essence|mist/],[/serum|ampoule/,/serum|ampoule|essence/],[/moisturi[sz]|cream|lotion/,/moistur|cream|lotion|gel/],[/sun ?(screen|block|cream)|\bspf\b|\bsun\b/,/\bsun|spf/],[/mask|patch/,/mask|patch/],[/\blips?\b|lipbalm/,/\blip/],[/hair|shampoo|conditioner|dandruff|scalp/,/hair|shampoo|conditioner|scalp/],[/body|hand|foot/,/body|hand|foot/],[/supplement|vitamins?\b|collagen|gummies/,/supplement|collagen|gummies|capsule|tablet/]];
const AI_NEED=[[/acne|pimple|breakout|blemish|kurul|mukhaparu/,/salicylic|\bbha\b|tea tree|heartleaf|centella|niacin|azelaic|acne|blemish/],[/dark spot|pigment|marks?\b|dull|glow|bright|lapa/,/vitamin c|ascorb|niacin|tranexamic|arbutin|azelaic|bright|propolis|rice/],[/dry|tight|flak|dehydrat|viyal/,/hyalur|ceramide|squalane|panthenol|glycerin|dry|moistur/],[/oily|shine|pores?\b|sebum|thel/,/niacin|\bbha\b|salicylic|zinc|clay|heartleaf|oily|pore/],[/sensitive|redness|irritat|calm|barrier/,/centella|cica|heartleaf|panthenol|mugwort|madecass|ceramide|sensitive|calm/],[/wrinkle|aging|ageing|fine line|firm/,/retin|peptide|collagen|bakuchiol|ginseng|firm|wrinkle/]];
const AI_STOP=new Set('the and for you your with what which have has can could would this that these those from about please want need does do is it its are was will how why when where who any some good best better product products skin use using should show tell give like add cart bag more than only just new hello thanks thank ok okay yes not but one two under over price much lkr'.split(' '));
function aiFit(q,n){
  const all=catalog(),low=' '+String(q||'').toLowerCase()+' ',s=sq(low),words=[...new Set(low.split(/[^a-z0-9]+/).filter(w=>w.length>2&&!AI_STOP.has(w)))];
  const full=/routine|regimen|set of|everything i need|full set|whole/.test(low),kinds=AI_KIND.filter((k,i)=>k[0].test(low)||(full&&i<5)).map(k=>k[1]),needs=AI_NEED.filter(k=>k[0].test(low)).map(k=>k[1]);
  const inBag=new Set();try{cart.forEach(c=>inBag.add(sq(c.brand+String(c.name).split(' · ')[0])))}catch(e){}
  const shown=new Set([...log.querySelectorAll('.ai-card[data-i]')].slice(-6).map(c=>+c.dataset.i));
  const score=p=>{const nm=p.name.toLowerCase(),b=sq(p.brand);let v=0;
    if(shown.has(p.i))v+=20;if(b.length>2&&s.includes(b))v+=9;if(inBag.has(sq(p.brand+p.name)))v+=5;
    words.forEach(w=>{if(nm.includes(w))v+=4;else if(p.text.includes(w))v+=1.2;if(p.skin.includes(w))v+=2.5});
    needs.forEach(r=>{if(r.test(p.text)||r.test(p.skin))v+=2.5});if(kinds.some(r=>r.test(nm)))v+=3;return v};
  const list=all.map(p=>({p,v:score(p)})).filter(x=>x.v>0).sort((x,y)=>y.v-x.v),out=[],has=new Set(),put=p=>{if(!has.has(p.i)){has.add(p.i);out.push(p)}};
  /* a routine needs every step, so the best of each kind come first */
  if(full||kinds.length>1)kinds.forEach(r=>list.filter(x=>r.test(x.p.name.toLowerCase())).slice(0,12).forEach(x=>put(x.p)));
  const per={};list.forEach(x=>{if(out.length>=n)return;const b=x.p.brand;if((per[b]=(per[b]||0)+1)<=(s.includes(sq(b))?40:8))put(x.p)});
  if(out.length<20)AI_KIND.forEach(k=>all.filter(p=>k[1].test(p.name.toLowerCase())).slice(0,3).forEach(put));   /* nothing matched (another language, a general question): a few of each kind */
  return out.slice(0,n+20);
}
function aiShop(q){
  const by=new Map();catalog().forEach(p=>{if(!by.has(p.brand))by.set(p.brand,[]);by.get(p.brand).push([p.i,p.name,p.price])});
  return {all:[...by],fit:aiFit(q,60).map(p=>({id:p.i,brand:p.brand,name:p.name,price:p.price,skin:p.skin||'',about:((p.desc.match(/^[^.!?]+[.!?]/)||[p.desc])[0]||'').trim().slice(0,160)}))};
}
const aiSaid=()=>[...log.querySelectorAll('.ai-msg.me')].slice(-3).map(n=>n.textContent).join(' ').slice(0,1500)+' '+(me.skin||'');

/* ===== cards she can draw under a message: an order, a full routine, two products side by side, a weekly plan ===== */
const rs=n=>'LKR '+Number(n||0).toLocaleString('en-US');
const pic1=(p,c)=>{const im=el('img',c);im.src=p.img;im.alt='';im.loading='lazy';return im};
const byI=id=>catalog().find(p=>p.i===+id);
function place1(n,note,keepIt){n.dataset.n=note;if(keepIt)n.__x=keepIt;log.append(n);return n}
function orderCard(o){
  const d=el('div','ai-x ai-order'),top=el('div','ai-xt');top.append(el('b','','Order '+o.no),el('small','',o.count+(o.count===1?' item, ':' items, ')+rs(o.total)));d.append(top);
  if(o.step>=0){
    const st=el('ol','ai-steps');(o.wait?['Placed','Payment','Packed','On the way','Delivered']:['Placed','Confirmed','Packed','On the way','Delivered']).forEach((t,i)=>{const on=o.wait?i===0:i<=o.step;const l=el('li',on?'on':'',t);if(on&&i===(o.wait?0:o.step))l.setAttribute('aria-current','step');st.append(l)});d.append(st);
  }
  if(o.next)d.append(el('p','',o.next));
  if(o.tracking)d.append(el('p','ai-track',(o.courier?o.courier+' ':'')+'tracking number: '+o.tracking));
  const acts=el('div','ai-acts');
  if(o.upload)acts.append(btn('Upload my bank slip',()=>{toggle(false);if(window.NewriaOrders)NewriaOrders.pending(o.no)},'buy'));
  acts.append(btn('See my orders',()=>{toggle(false);if(window.NewriaOrders)NewriaOrders.mine()}));
  d.append(acts);place1(d,'[showed the status card of order '+o.no+']');
}
function routineCard(r,old){
  const list=r.steps.map(x=>({p:byI(x.id),step:x.step,when:x.when})).filter(x=>x.p);if(list.length<2)return;
  const total=list.reduce((t,x)=>t+x.p.price,0),free=typeof CHECKOUT_CONFIG!=='undefined'&&CHECKOUT_CONFIG.freeDeliveryOver,d=el('div','ai-x ai-rout');
  list.forEach((x,i)=>{const row=el('button','ai-row');row.type='button';row.onclick=()=>{toggle(false);openProductResult(x.p.i)};row.setAttribute('aria-label','View '+x.p.brand+' '+x.p.name);
    const t=el('span');t.append(el('small','',(i+1)+'. '+(x.step||'Step')+(x.when==='both'?'':x.when==='morning'?', morning only':', night only')),el('b','',x.p.brand+' '+x.p.name));row.append(pic1(x.p),t,el('em','',x.p.price.toLocaleString('en-US')));d.append(row)});
  const sum=el('div','ai-sum');sum.append(el('span','','Total'),el('b','',rs(total)));d.append(sum);
  if(r.budget&&total>r.budget)d.append(el('p','','This is '+rs(total-r.budget)+' over your budget. Tell me and I will look for cheaper options.'));
  else if(free&&total>free)d.append(el('p','','This order gets free delivery.'));
  const acts=el('div','ai-acts ai-ask'),yes=btn('Yes, add all '+list.length,()=>{
    yes.disabled=no.disabled=true;let n=0;
    list.forEach(x=>{const a=x.p.card.querySelector('.add-to-cart-btn');if(a&&!a.disabled){a.click();n++}});
    yes.textContent=n?'Added ✓':'Not added';feel(n?'happy':'sad');
    say(n===list.length?'All '+n+' are in your cart now. Say “cart” whenever you are ready to check out.':n?n+' of '+list.length+' are in your cart. The others are not available right now.':'Sorry, I could not add them. Please add them from their product pages.');
    if(n)actions([['Open my cart',()=>{toggle(false);showPage('cart-page')}]])},'buy'),
    no=btn('Change something',()=>{yes.disabled=no.disabled=true;say('Of course. What should I change: the budget, a brand or one of the steps?');input.focus()});
  if(!old)acts.append(yes,no);else acts.append(yes);
  d.append(acts);place1(d,'[showed a full routine: '+list.map(x=>x.step+' #'+x.p.i+' '+x.p.brand+' '+x.p.name).join('; ')+'. Total '+rs(total)+']',{k:'r',v:r});
}
function compareCard(c){
  const list=c.map(x=>({p:byI(x.id),x})).filter(x=>x.p);if(list.length<2)return;
  const d=el('div','ai-x ai-two');
  list.forEach(({p,x})=>{const k=el('div');k.append(pic1(p),el('small','',p.brand),el('b','',p.name),el('small','',rs(p.price)));
    [['Best for',x.best],['Skin',x.skin]].forEach(q=>{if(q[1]){const r=el('p');r.append(el('small','',q[0]),document.createTextNode(q[1]));k.append(r)}});
    const a=el('div','ai-acts'),add=btn('Add to cart',()=>{const b=p.card.querySelector('.add-to-cart-btn');if(!b||b.disabled){add.textContent='Not available';return}b.click();add.disabled=true;add.textContent='Added ✓';feel('happy')},'buy');a.append(btn('View',()=>{toggle(false);openProductResult(p.i)}),add);k.append(a);d.append(k)});
  place1(d,'[compared '+list.map(o=>'#'+o.p.i+' '+o.p.brand+' '+o.p.name).join(' with ')+']',{k:'c',v:c});
}
function planCard(n){
  if(!n.length)return;const d=el('dl','ai-x ai-plan');n.forEach(x=>{const r=el('div');r.append(el('dt','',x.when),el('dd','',x.use));d.append(r)});
  place1(d,'[showed a plan: '+n.map(x=>x.when+': '+x.use).join('; ')+']',{k:'n',v:n});
}
function again(x){if(!x)return;if(x.k==='r')routineCard(x.v,true);else if(x.k==='c')compareCard(x.v);else if(x.k==='n')planCard(x.v)}
function aiAbout(){
  const u=typeof currentUser!=='undefined'&&currentUser?currentUser:null;
  const a={name:me.name||(u&&(u.firstName||u.name))||'',signedIn:!!u,skin:me.skin||'',likes:(me.likes||[]).slice(-8),dislike:me.dislike||'',job:me.job||'',pet:me.pet||'',event:me.event||'',worry:me.worry||'',people:(me.people||[]).slice(-8),facts:(me.facts||[]).slice(-100),chatsTogether:me.bond||0,bond:BOND[bondLevel()],separateChats:chatCount(),thingsYouKnow:known()};
  if(me.first)a.friendsSince=new Date(me.first).toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  try{const cn=String(JSON.parse(localStorage.getItem('nw_catname')||'null')||'').trim().slice(0,20);if(cn)a.myNameFromThem=cn}catch(e){}
  a.darkModeOn=document.documentElement.classList.contains('nw-dark');
  fixNick();if(me.nick&&me.nickOk)a.nickname=me.nick;
  a.season=wxSeason().name;
  if(wxNow)a.weatherNow=wxNow.district+': '+Math.round(wxNow.temp)+'°C'+(wxNow.thunder?', thunder around':wxNow.rain>0.2?', raining':'')+((wxNow.fog||0)>=30?', misty':'')+((wxNow.gust||wxNow.wind||0)>=12?', windy':'')+((wxNow.cloud||0)>=85?', cloudy':'')+(wxNow.humidity!=null?', humidity '+Math.round(wxNow.humidity)+'%':'')+(wxNow.night?', night time':wxNow.uv!=null?', UV '+Math.round(wxNow.uv):'');
  Object.keys(a).forEach(k=>{if(a[k]===''||(Array.isArray(a[k])&&!a[k].length))delete a[k]});return a;
}
/* dark or light mode on request, switched instantly without waiting for the server */
const AI_DARK=/\b(dark|night|black)\s*(mode|mood|theme)\b|\bturn (off|down) the lights?\b|\blights? off\b/i,AI_LIGHT=/\b(light|day|white|bright)\s*(mode|mood|theme)\b|\bturn (on|up) the lights?\b|\blights? on\b/i;
function aiMode(q){
  if(!window.nwSetMode||q.length>80||/\b(what|how|why|is|does)\b.*\?$/i.test(q))return false;
  const d=AI_DARK.test(q),l=AI_LIGHT.test(q);if(d===l)return false;
  const now=document.documentElement.classList.contains('nw-dark');
  if(d===now){say(d?'Night mode is already on. Cosy, right? 🌙':'Light mode is already on. Nice and bright. ☀️');return true}
  window.nwSetMode(d);say(d?'Done, night mode is on. Easier on the eyes. 🌙':'Done, light mode is on. Hello sunshine! ☀️');feel(d?'yawn':'happy');return true;
}
function aiCart(){try{return cart.map(c=>c.qty+' x '+c.brand+' '+c.name+' (LKR '+c.price+')')}catch(e){return[]}}
function aiPage(){const a=document.querySelector('main.page.active');return a?(a.id+(PAGE(a.id)?' ('+PAGE(a.id)+')':'')):''}
function offerAdd(p,qty){
  qty=Math.max(1,Math.min(10,qty|0||1));
  const d=el('div','ai-acts ai-ask');
  const yes=btn('Yes, add '+(qty>1?qty+' to':'it to')+' my cart',()=>{
    const a=p.card.querySelector('.add-to-cart-btn');if(!a){say('Hmm, I could not find that one on the shelf. Please add it from its product page.');return}
    for(let k=0;k<qty;k++)a.click();
    yes.disabled=no.disabled=true;yes.textContent='Added ✓';feel('happy');
    say((qty>1?qty+' × ':'')+p.brand+' '+p.name+' is in your cart now. Say “cart” whenever you are ready to check out.');
  },'buy');
  const no=btn('Not now',()=>{yes.disabled=no.disabled=true;say('No problem at all. It is not in your cart.')});
  d.append(yes,no);log.append(d);
}
const AI_OPEN={cart:'cart-page',checkout:'cart-page',routine:'routine-page',learn:'learn-page',login:'account-login',profile:'account-profile',home:'home',vouchers:'gift-vouchers',delivery:'delivery-page'};
const AI_DO={track:['Track my order and upload my slip',()=>window.NewriaOrders&&NewriaOrders.track()],contact:['Message the Newria team',()=>window.NewriaMessages?NewriaMessages.open():typeof openContact==='function'&&openContact()]};
/* a follow up question can be about a photo sent a moment ago ("now do question 2"), so the newest photo goes along for the next few messages */
function lastShot(){const mine=[...log.querySelectorAll('.ai-msg.me')].slice(-5).reverse();for(const m of mine){const s=m.querySelector('.ai-shot');if(s&&/^data:image/.test(s.src))return s.src}return ''}
async function askAI(q,img){
  const t=el('div','ai-msg ai-typing');t.setAttribute('aria-label','Newria AI is typing');t.innerHTML='<i></i><i></i><i></i>';log.append(t);log.scrollTop=log.scrollHeight;mood('curious',4000);
  let r=null,code=0;
  try{
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),60000);
    const res=await fetch(AI_URL,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',signal:ctl.signal,
      body:JSON.stringify({messages:aiTurns(),past:aiPast(),image:img||'',earlier:img?'':lastShot(),about:aiAbout(),cart:aiCart(),page:aiPage(),shop:aiShop(aiSaid()),
        delivery:typeof CHECKOUT_CONFIG!=='undefined'&&CHECKOUT_CONFIG.deliveryFees?Object.assign({freeOnOrdersOver:CHECKOUT_CONFIG.freeDeliveryOver},CHECKOUT_CONFIG.deliveryFees):null})});
    clearTimeout(to);code=res.status;
    if(res.ok){try{r=await res.json()}catch(e){r=null}}
  }catch(e){code=-1}
  t.remove();
  if(!r||typeof r.reply!=='string'||!r.reply.trim()){
    if([404,405,501].includes(code)||(code===200&&!r))aiOff=true;            /* no AI on this server: built-in brain from now on */
    else if(code===-1&&++aiFails>=2)aiOff=true;                              /* cannot reach the server twice in a row */
    return false;
  }
  aiFails=0;
  /* she just learned their name: her nickname question is part of the same message */
  let ask1='';{const rn=String(r.remember&&r.remember.name||'').trim();if(rn&&rn.length<=30&&!NOTNAME.test(rn)&&rn!==me.name&&rn!==me.nick){me.name=rn;me.nick=mkNick(rn);me.nickOk=me.nick===rn?1:0;me.nickAsks=1;if(!me.nickOk){ask1='\n\nMay I call you '+me.nick+'?';waiting='nick'}}}
  say(r.reply.trim()+ask1);
  if(AI_MOODS.includes(r.mood))feel(r.mood);
  const all=catalog(),byId=id=>all.find(p=>p.i===+id);
  if(Array.isArray(r.orders)&&r.orders.length){const now=r.orders.filter(o=>o.step>=0&&o.step<4);(now.length?now:r.orders.slice(0,1)).slice(0,3).forEach(orderCard)}
  if(r.routine&&Array.isArray(r.routine.steps))routineCard(r.routine);
  if(Array.isArray(r.compare)&&r.compare.length===2)compareCard(r.compare);
  if(Array.isArray(r.nights)&&r.nights.length)planCard(r.nights);
  (Array.isArray(r.show)?r.show:[]).slice(0,4).map(byId).filter(Boolean).forEach(show);
  (Array.isArray(r.suggest_add)?r.suggest_add:[]).slice(0,3).forEach(x=>{const p=x&&byId(x.id);if(p)offerAdd(p,x.qty)});
  if((r.theme==='dark'||r.theme==='light')&&window.nwSetMode)window.nwSetMode(r.theme==='dark');
  const go=AI_OPEN[r.open];if(go&&document.getElementById(go))actions([[{cart:'Open my cart',checkout:'Open my cart',routine:'Build my routine',learn:'Learn & Layer',login:'Sign in',profile:'My profile',home:'Go to home',vouchers:'Gift vouchers',delivery:'Delivery and returns'}[r.open],()=>{toggle(false);showPage(go)}]]);
  else if(AI_DO[r.open])actions([[AI_DO[r.open][0],()=>{toggle(false);AI_DO[r.open][1]()}]]);
  if(r.remember&&typeof r.remember==='object'){
    if(Array.isArray(r.remember.facts))me.facts=[...new Set((me.facts||[]).concat(r.remember.facts.filter(f=>typeof f==='string'&&f.trim()).map(f=>f.trim().slice(0,140))))].slice(-100);
    keep();
  }
  log.scrollTop=log.scrollHeight;
  return true;
}
/* never let card numbers, bank account numbers, PINs, passwords or one time codes leave the chat box */
const SECRET_WORD=/\b(card (no|number|details)|cvv|cvc|pin|password|passcode|otp|one time code|account (no|number)|acc(ount)? no|bank account|iban|swift|nic|passport)\b/i;
function secret(q){const d=q.replace(/[\s.-]/g,'');return /\d{12,19}/.test(d)&&/(?:\d[\s.-]?){12,19}/.test(q)||SECRET_WORD.test(q)&&/\d{3,}/.test(q)}
async function ask(q,img){
  if(aiBusy)return;
  if(q&&secret(q)){const m=say(q.replace(/\d(?=(?:[\s.-]?\d){4})/g,'•'),true);me.bond=(me.bond||0)+1;keep();feel('shy');
    say('For your safety, please never share card numbers, bank account numbers, PINs, passwords or codes in chat. I’ve hidden it and I didn’t keep it. I never need these details. If you tell me your budget, I can find the best match for you 🔒');return}
  if(img){const m=say(q||'📷 Photo',true),im=el('img','ai-shot');im.src=img;im.alt='Your photo';m.prepend(im);if(!q)q='Please look at my photo and help me with it.'}
  else{if(aiMode.length&&/(mode|mood|theme|lights?)\b/i.test(q)){say(q,true);if(aiMode(q))return;if(aiOff)return askLocal(q,true)}else{if(aiOff)return askLocal(q);say(q,true)}}
  if(aiOff){say('I need my full brain to look at photos and it is resting right now. Please try again in a little while or describe it to me in words. 🐾');return}me.bond=(me.bond||0)+1;me.first=me.first||Date.now();me.seen=Date.now();
  if(AI_FORGET.test(q)){me.facts=[];me.notes=[];me.forgotAt=Date.now()}
  if(!img&&nickStep(q))return;
  const wasName=waiting==='name'&&!me.name;let got=[];
  try{got=learn(q,q.replace(/’/g,"'").toLowerCase())}catch(e){}keep();
  if(wasName&&got.includes('name')&&!img&&q.trim().split(/\s+/).length<=5){askNick();return}
  if(waiting==='name')waiting='';
  if(/\bme+o+w\b|\bmew\b/i.test(q))meow();
  aiBusy=true;send.disabled=true;
  let ok=false;try{ok=await askAI(q,img)}catch(e){ok=false}
  aiBusy=false;send.disabled=false;
  if(!ok){if(img)say('I could not look at your photo just now, sorry. Please try sending it again in a moment. 🐾');else askLocal(q,true)}
}
form.onsubmit=e=>{e.preventDefault();const q=input.value.trim();if((q||photo)&&!aiBusy){const img=photo;input.value='';photo=null;showPrev();ask(q,img)}};
['Acne','Dry skin','Oily skin','Dark spots','Sensitive skin','Sunscreen','Build my routine'].forEach(t=>chips.append(btn(t,()=>ask(t))));
say(greet());
/* Newria AI feels the weather in the customer's district (thunder makes her nervous, heat makes her sweat) */
async function aiWx(){
  const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  let w=get('nw_wx'),d=get('nw_wx_district')||'';
  if(!d)d=(get('newria_saved_shipping')||{}).district||'';
  if(!d&&w)d=w.district;d=d||'Colombo';
  if(!w||w.district!==d||w.thunder===undefined||w.cloud===undefined||Date.now()-(w.got||0)>1800e3){
    try{const r=await fetch('/api/weather?district='+encodeURIComponent(d)).then(x=>x.ok?x.json():null);
      if(r&&r.temp!=null){w={district:r.district||d,temp:r.temp,humidity:r.humidity,uv:r.uv,uvMax:r.uvMax,rainChance:r.rainChance,rain:r.rain,sky:r.sky||'',thunder:!!r.thunder,wind:r.wind,gust:r.gust,fog:r.fog,cloud:r.cloud,night:!!r.night,got:Date.now()};try{localStorage.setItem('nw_wx',JSON.stringify(w))}catch(e){}}}catch(e){}
  }
  if(w){const hr=new Date(Date.now()+5.5*3600e3).getUTCHours();w.night=hr>=18||hr<6}
  return wxNow=w;
}
function wxSeason(d){d=d||new Date();const m=d.getMonth()+1,day=d.getDate();
  if(m===12&&day>=18||m===1&&day<=1)return{k:'christmas',name:'the Christmas and New Year season',feel:['excited','The Christmas season is here and I’m wearing my happiest whiskers. Wishing you a joyful season full of glowing skin 🎄']};
  if(m===4&&day>=8&&day<=16)return{k:'avurudu',name:'Sinhala and Tamil New Year (Avurudu)',feel:['excited','Suba Aluth Avuruddak! Avurudu is here and I can almost smell the kavum and kokis. Wishing you and your family a happy new year 🌼']};
  if(m===5)return{k:'vesak',name:'the Vesak season',feel:['loving','It’s the Vesak season and I love seeing the lanterns glow at night. Wishing you a peaceful and happy Vesak 🏮']};
  if(m===2&&day>=10&&day<=14)return{k:'valentine',name:'Valentine’s week',feel:['loved','It’s Valentine’s week and I’m feeling extra cuddly. A little skincare gift is always a sweet idea 💝']};
  if(m>=5&&m<=9)return{k:'swmonsoon',name:'the southwest monsoon season'};
  if(m===12||m<=2)return{k:'nemonsoon',name:'the northeast monsoon season'};
  return{k:'intermonsoon',name:'the inter monsoon season, when afternoon thunderstorms are common'};
}
function wxFeel(w){
  if(!w||w.temp==null)return null;const t=Math.round(w.temp),d=w.district,day=!w.night;
  if(w.thunder)return['scared','I can hear thunder around '+d+' right now and I must admit it makes my ears go flat. Please stay safe and cosy indoors 🙀'];
  if(w.rain>=4||/heavyrain/.test(w.sky||''))return['purr','It’s pouring in '+d+' right now. I’m curled up by the window, so please stay dry and keep your skin hydrated ☔'];
  if(w.rain>0.2||/rain|sleet/.test(w.sky||''))return['purr','It’s raining in '+d+' right now. Perfect weather for a sheet mask and a warm cup of tea ☔'];
  if((w.fog||0)>=30||/fog/.test(w.sky||''))return['curious','It’s misty in '+d+' this '+(day?'morning':'evening')+' and my whiskers are all damp. A gentle moisturiser will keep your skin comfy 🌫️'];
  if((w.gust||w.wind||0)>=12)return['surprised','It’s really windy in '+d+' today and my fur is everywhere. A good lip balm and moisturiser will protect your skin from the wind 🍃'];
  if(day&&(t>=31||(w.uv||0)>=8))return['hot','It’s '+t+'°C in '+d+' today and I’m feeling the heat. Please wear your sunscreen and drink plenty of water ☀️'];
  if(t>=27&&(w.humidity||0)>=85)return['hot','It’s very humid in '+d+' today and I’m a little sticky. Light gel textures will feel much nicer on your skin 💦'];
  if(t<=15)return['cold','It’s a cold '+t+'°C in '+d+' and I’m shivering a little. Keep your moisturiser and lip balm close and stay warm 🧣'];
  if(t<=19)return['purr','It’s a chilly '+t+'°C in '+d+'. Snuggle up and keep your skin well moisturised 🧣'];
  const s=wxSeason();if(s.feel)return s.feel;
  if(day&&(w.cloud||0)>=85)return['yawn','It’s a cloudy day in '+d+' and I feel a little sleepy. Remember that UV still gets through clouds, so keep your sunscreen on ☁️'];
  if(!day)return['yawn','It’s a calm night in '+d+'. A perfect time for your night routine before bed 🌙'];
  if(day&&(w.uv||0)>=5)return['happy','It’s a sunny day in '+d+' and I’m enjoying my sunbeam. Don’t forget your sunscreen ☀️'];
  return null;
}
function wxMood(m,ms){ms=ms||12000;if(m==='hot'||m==='scared'||m==='cold'){const c='wx-'+m;cats.forEach(n=>{n.classList.remove('wx-hot','wx-scared','wx-cold');void n.getBoundingClientRect();n.classList.add(c)});clearTimeout(wxMood.t);wxMood.t=setTimeout(()=>cats.forEach(n=>n.classList.remove(c)),ms)}else{mood(m,ms);live(ms)}}
setTimeout(async()=>{
  const f=wxFeel(await aiWx());if(!f)return;
  const key='nw_wxfelt_'+f[0]+'_'+new Date().toDateString();
  if(bondLevel()>=4)say(f[1]);   /* in the chat only once she and the customer get along; new customers just see the bubble */
  let seen=false;try{seen=!!sessionStorage.getItem(key);sessionStorage.setItem(key,'1')}catch(e){}
  if(!seen)wxMood(f[0],9000);   /* the notification box keeps her hello; her face still shows the weather */
},2500);

/* chat history, New chat and keeping the chat inside the visible area when a phone keyboard opens */
const HKEY='newria_chats';let hist=[],hid=null,svT;
try{hist=JSON.parse(localStorage.getItem(HKEY))||[];if(!Array.isArray(hist))hist=[]}catch(e){hist=[]}
const store=()=>{try{localStorage.setItem(HKEY,JSON.stringify(hist))}catch(e){}};
/* each account on this phone has its own friendship and chats with Newria AI: they are put away when the customer logs out
   and come back when they log in. What a visitor said before logging in goes with them into their account. */
/* the hello is written before the account is known, so it is written again (only while nothing has been said yet) */
function regreet(){if(log.querySelector('.ai-msg.me'))return;const m=log.querySelector('.ai-msg');if(m){const was=me.nickAsks||0;if(waiting==='nick')me.nickAsks=Math.max(0,was-1);m.textContent=style(greet())}}
const OWN='newria_ai_owner',getJ=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}},putJ=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function who(id){
  id=String(id||'');let was='';try{was=localStorage.getItem(OWN)||''}catch(e){}
  if(id===was){regreet();return}
  clearTimeout(svT);save();
  const mine=Object.assign({},me),chatsNow=hist.slice(),busy=log.querySelector('.ai-msg.me')&&!box.hidden;
  let m=null,h=[];
  if(was){putJ('newria_me:'+was,mine);putJ(HKEY+':'+was,chatsNow)}
  if(id){m=getJ('newria_me:'+id,null);h=getJ(HKEY+':'+id,[]);
    if(!was){   /* a visitor who has just logged in */
      const g=mine;if(!m)m=g;else{m.bond=(m.bond||0)+(g.bond||0);['name','nick','skin','job','pet','event','hobby','dislike'].forEach(k=>{if(!m[k]&&g[k])m[k]=g[k]});['likes','people','facts','notes'].forEach(k=>{if((g[k]||[]).length)m[k]=[...new Set((m[k]||[]).concat(g[k]))].slice(-100)})}
      h=(Array.isArray(h)?h:[]).concat(chatsNow.filter(c=>!h.some(x=>x.id===c.id)))}}
  Object.keys(me).forEach(k=>delete me[k]);Object.assign(me,{likes:[],people:[]},m||{});
  hist=(Array.isArray(h)?h:[]).sort((a,b)=>b.ts-a.ts).slice(0,50);
  try{localStorage.setItem(OWN,id)}catch(e){}keep();store();
  if(!busy||was)fresh();
}
function serial(){const o=[];[...log.children].forEach(n=>{if(n.classList.contains('ai-typing'))return;if(n.classList.contains('ai-msg'))o.push({m:n.classList.contains('me')?1:0,t:n.textContent});else if(n.classList.contains('ai-card')&&n.dataset.i)o.push({c:+n.dataset.i});else if(n.__x)o.push({x:n.__x})});return o.slice(-200)}
function save(){
  const it=serial(),u=it.find(x=>x.m===1);if(!u)return;
  if(!hid)hid=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  let c=hist.find(x=>x.id===hid);
  if(c&&JSON.stringify(c.items)===JSON.stringify(it))return;
  if(!c){c={id:hid};hist.push(c)}
  c.vibe=vibe;
  c.title=c.title||(u.t.length>40?u.t.slice(0,40).trim()+'…':u.t);c.ts=Date.now();c.items=it;
  hist.sort((a,b)=>b.ts-a.ts);hist=hist.slice(0,50);store();
  if(side.classList.contains('on'))renderSide();
}
new MutationObserver(()=>{clearTimeout(svT);svT=setTimeout(save,200)}).observe(log,{childList:true});
function grp(ts){const d=new Date();d.setHours(0,0,0,0);const s=d.getTime(),day=864e5;
  if(ts>=s)return'Today';if(ts>=s-7*day)return'7 Days';if(ts>=s-30*day)return'30 Days';
  return new Date(ts).toLocaleDateString('en-US',{month:'long',year:'numeric'})}
function renderSide(){
  const q=sIn.value.trim().toLowerCase();sList.textContent='';
  const rows=hist.filter(c=>!q||c.title.toLowerCase().includes(q)||c.items.some(x=>x.t&&x.t.toLowerCase().includes(q)));
  if(!rows.length){sList.append(el('p','ai-none',hist.length?'No chats found.':'No chats yet. Your conversations with Newria AI will appear here.'));return}
  let g='';
  rows.forEach(c=>{const l=grp(c.ts);if(l!==g){g=l;sList.append(el('div','ai-gh',l))}
    const row=el('div','ai-hi'+(c.id===hid?' on':'')),t=btn(c.title,()=>openChat(c.id),'t'),d=btn('×',()=>del(c.id),'x');
    t.title=c.title;d.setAttribute('aria-label','Delete chat');row.append(t,d);sList.append(row)});
}
function openSide(on){
  on=on!==false;side.classList.toggle('on',on);scrim.classList.toggle('on',on);side.setAttribute('aria-hidden',on?'false':'true');
  if(on){sIn.value='';renderSide()}else sIn.blur();
}
function fresh(){pend=null;told={};vibe='';box.dataset.emo='';hid=null;log.textContent='';input.value='';waiting='';care=false;last={};cur=null;say(greet())}
function newChat(){fresh();openSide(false);log.scrollTop=0;mood('happy',2200);if(matchMedia('(pointer:fine)').matches)input.focus()}
function openChat(id){
  const c=hist.find(x=>x.id===id);if(!c)return;
  pend=null;told={};hid=id;vibe=c.vibe||'';log.textContent='';input.value='';waiting='';care=false;last={};cur=null;
  c.items.forEach(x=>{if(x.c!=null){const p=catalog().find(q=>q.i===x.c);if(p)show(p)}else if(x.x)again(x.x);else say(x.t,!!x.m)});
  openSide(false);log.scrollTop=log.scrollHeight;
}
function del(id){
  if(!confirm('Delete this chat?'))return;
  hist=hist.filter(c=>c.id!==id);store();if(id===hid)fresh();renderSide();
}

/* phone keyboard: when it opens, the visible area shrinks; fit the chat to it so the cat stays on top and the input stays above the keyboard */
const vv=window.visualViewport,mob=matchMedia('(max-width:600px),(pointer:coarse) and (max-height:500px)');
function fit(){
  if(box.hidden){box.classList.remove('nw-kb');return}
  const open=!!(mob.matches&&vv&&vv.scale<1.05&&(window.innerHeight-vv.height>120||document.activeElement===input));
  box.classList.toggle('nw-kb',open);
  if(open){box.style.setProperty('--nw-t',vv.offsetTop+'px');box.style.setProperty('--nw-h',vv.height+'px')}
}
if(vv){vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit)}
window.addEventListener('resize',fit);
input.addEventListener('focus',()=>[80,300,650,1000].forEach(ms=>setTimeout(()=>{fit();log.scrollTop=log.scrollHeight},ms)));
input.addEventListener('blur',()=>setTimeout(fit,150));
[head,form,scrim].forEach(n=>n.addEventListener('touchmove',e=>{if(mob.matches)e.preventDefault()},{passive:false}));
/* a tap anywhere outside the chat closes it (a finger that scrolls does not) */
let outAt=null,ate=0;
const outside=e=>!box.hidden&&!e.composedPath().includes(box)&&!e.composedPath().includes(cat);
document.addEventListener('pointerdown',e=>{outAt=outside(e)?{x:e.clientX,y:e.clientY}:null},true);
document.addEventListener('pointerup',e=>{
  if(!outAt||!outside(e)){outAt=null;return}
  const far=Math.abs(e.clientX-outAt.x)>10||Math.abs(e.clientY-outAt.y)>10;outAt=null;if(far)return;
  toggle(false);ate=Date.now()},true);
document.addEventListener('pointercancel',()=>{outAt=null},true);
/* that same tap only closes the chat, it does not also press what is under it */
document.addEventListener('click',e=>{if(ate&&Date.now()-ate<700){ate=0;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation()}},true);
if(window.__nwWho!==undefined)who(window.__nwWho);
/* Small doorway for the extra features (cat reactions, daily tip, badges, shelf scan, skin diary, dupe finder) */
let sayT;
window.NewriaCat={who:who,svg:SVG,mood:(m,ms)=>mood(m,ms),catalog:()=>catalog(),shop:q=>aiShop(q),
  view:i=>{toggle(false);openProductResult(i)},
  say:(t,m,ms)=>{if(!box.hidden||cat.style.display==='none')return false;hi.firstChild.nodeValue=style(t);hi.hidden=false;place();if(m)mood(m,Math.max(3200,(ms||7000)-1000));clearTimeout(sayT);sayT=setTimeout(()=>{hi.hidden=true;hi.firstChild.nodeValue=HI},ms||7000);return true}};
})();


(function(){
const BLUE='#2f80ed',PINK='#ec4f8b';
const BRANDS=[['COSRX','cosrx'],['SKIN1004','skin'],['Beauty of Joseon','boj'],['Anua','anua'],['Dr. Althea','alth'],['Laneige','lan'],['Medicube','medi'],['Aestura','aes'],['Torriden','torr'],['Round Lab','rlab'],['mixsoon','mix'],['Mediheal','mheal'],['jart'],['belif','belif'],['Haruharu Wonder','haru'],['ma:nyo','manyo'],['Rhode','rhode'],['rom&nd','rom'],['Peripera','peri'],['Huda Beauty','huda'],['MAC','mac'],['e.l.f.','elf']];
const key=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const get=k=>{try{return JSON.parse(localStorage.getItem(k))||[]}catch(e){return[]}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const $=(q,r=document)=>r.querySelector(q);
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const all={};
document.querySelectorAll('.page .product-display-card[data-id]').forEach(c=>{
  const id=c.dataset.id,img=$('img.product-photo',c),page=c.closest('.page').id;if(!img)return;/* one entry per id; duplicates of a product are merged in drawRecent */
  const makeup=/(^|-)lip/.test(page);
  if(!all[id])all[id]={id,card:c,page,makeup,brand:c.dataset.brand,name:c.dataset.name,img:img.getAttribute('src'),price:c.dataset.price,get desc(){return NWCard.text(this.card,'desc')}};
  if(/brand/.test(page)){all[id].card=c;all[id].page=page}
});
const logo={};
BRANDS.forEach(([n,cls])=>{const m=$('.bm-logo.bm-'+cls);logo[n]=m?getComputedStyle(m).backgroundImage:'none'});
/* Beauty of Joseon: calligraphy only (no tiny caption), redrawn sharp for stories and news */
logo['Beauty of Joseon']='url("media/7c206eea54.png")';
const match=(p,n)=>{const a=key(p.brand),b=key(n);return a&&(a===b||a.startsWith(b)||b.startsWith(a))};

/* stories */
let seen=get('newria_seen'),list=[],bi=0,si=0,timer,left=6000,started=0;
const rail=$('#nwStories'),view=$('#nwView'),body=$('.nw-body',view);
BRANDS.forEach(([name])=>{
  const items=Object.values(all).filter(p=>match(p,name));if(!items.length)return;
  const m=items.filter(p=>p.makeup).length,c=!m?BLUE:m===items.length?PINK:BLUE;
  const ring='#111';
  const b=el('button','nw-story');b.type='button';b.style.setProperty('--c',ring);
  const r=el('span','nw-ring'),i=el('i');i.style.backgroundImage=logo[name];if(name==='Beauty of Joseon')i.className='boj';r.append(i);b.append(r,name);
  if(seen.includes(name))b.classList.add('seen');
  const s={name,key:name,items,color:c,btn:b};list.push(s);b.onclick=()=>open(list.indexOf(s));
});
function open(n){bi=n;si=0;view.hidden=false;document.body.style.overflow='hidden';show();$('.nw-top button',view).focus()}
function close(){clearTimeout(timer);view.hidden=true;document.body.style.overflow='';arrange()}
function run(ms){clearTimeout(timer);left=ms;started=Date.now();timer=setTimeout(()=>step(1),ms)}
function show(){
  const s=list[bi],p=s.items[si];view.classList.remove('nw-paused');
  view.style.setProperty('--c',p.makeup?PINK:BLUE);
  const bars=$('.nw-bars',view);bars.textContent='';
  s.items.forEach((x,i)=>bars.append(el('b',i<si?'done':i===si?'cur':'')));
  $('strong',view).textContent=s.name;$('img',body).src=p.img;$('img',body).alt=p.name;
  $('h3',body).textContent=p.name;$('.d',body).textContent=p.desc;$('b',body).textContent=p.stars?'★'.repeat(p.stars)+'☆'.repeat(5-p.stars):p.price?'LKR '+Number(p.price).toLocaleString():'';
  $('.nw-go',view).hidden=!!s.user;if(!s.user)remember(p.id);
  if(si===s.items.length-1){s.btn.classList.add('seen');if(!seen.includes(s.key)){seen.push(s.key);put('newria_seen',seen)}}
  deco(s);run(6000);
}
function step(d){
  si+=d;
  if(si>=list[bi].items.length){if(++bi>=list.length)return close();si=0}
  if(si<0){if(bi>0){bi--;si=list[bi].items.length-1}else si=0}
  show();
}
$('.nw-top button',view).onclick=close;
/* Opens the exact product the customer tapped (the same single-product page the search uses) */
function goExact(p){
  if(p.stars)return step(1);
  close();remember(p.id);
  let idx=-1;
  try{
    idx=searchProducts.findIndex(e=>{const im=e.card.querySelector('.product-photo');return im&&im.getAttribute('src')===p.img});
    if(idx<0)idx=searchProducts.findIndex(e=>key(e.name)===key(p.name)&&key(e.brand)===key(p.brand));
    if(idx>=0)return openProductResult(idx);
  }catch(err){}
  goTo(p);
}
$('.nw-go',view).onclick=()=>goExact(list[bi].items[si]);
$('.nw-prev',view).onclick=()=>step(-1);
$('.nw-next',view).onclick=()=>step(1);
let down=0,x0=0,y0=0;
body.addEventListener('pointerdown',e=>{down=Date.now();x0=e.clientX;y0=e.clientY;clearTimeout(timer);left-=Date.now()-started;view.classList.add('nw-paused')});
body.addEventListener('pointerup',e=>{
  if(!down)return;const dx=e.clientX-x0,dy=e.clientY-y0,held=Date.now()-down;down=0;
  if(dy>90)return close();
  if(Math.abs(dx)>50)return step(dx<0?1:-1);
  if(held>300){view.classList.remove('nw-paused');return run(Math.max(left,800))}
  const r=body.getBoundingClientRect(),f=(e.clientX-r.left)/r.width;
  if(f<.2)step(-1);else if(f>.8)step(1);else goExact(list[bi].items[si]);
});
body.addEventListener('pointercancel',()=>{down=0;view.classList.remove('nw-paused');run(Math.max(left,800))});
view.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
document.addEventListener('keydown',e=>{if(view.hidden)return;if(e.key==='Escape'){const pp=view.querySelector('.nw-panel');if(pp){pp.remove();resume()}else close()}if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)});

/* seen to the back, brands and customers mixed */
function arrange(){
  const b=list.filter(x=>!x.user),u=list.filter(x=>x.user),mix=[];
  for(let i=0;i<Math.max(b.length,u.length);i++){if(u[i])mix.push(u[i]);if(b[i])mix.push(b[i])}
  list=[...mix.filter(x=>!seen.includes(x.key)),...mix.filter(x=>seen.includes(x.key))];
  list.forEach(x=>{x.btn.classList.toggle('seen',seen.includes(x.key));rail.append(x.btn)});
  rail.scrollLeft=0;
}
let me=null,preview=false;
const initials=n=>String(n||'You').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const fullName=u=>u?(u.name||[u.firstName,u.lastName].filter(Boolean).join(' ')):'';
function avatar(url,name){const r=el('span','nw-ring'),i=el('i','av');if(/^(https:|data:image)/.test(url||''))i.style.backgroundImage='url("'+url+'")';else i.textContent=initials(name);r.append(i);return r}
const add=el('button','nw-story add');add.type='button';
function drawAdd(){const r=avatar(me&&(me.photo||me.picture||me.avatar),fullName(me));r.append(el('span','nw-plus','+'));add.replaceChildren(r,'Add to story');rail.prepend(add)}
async function loadStories(){
  const r=await acctApi('me');me=r.ok&&r.user?r.user:null;preview=!r._json;
  list=list.filter(x=>{if(x.user)x.btn.remove();return !x.user});
  {const d=await acctApi('stories');liked=new Set(d.liked||[]);counts=d.counts||{};(d.ok&&d.stories||[]).forEach(t=>{
    const b=el('button','nw-story user');b.type='button';b.append(avatar(t.photo,t.name),t.name);
    const s={name:t.name,badges:t.badges,key:'u:'+t.id,id:t.id,mine:t.mine,off:t.off,comments:t.comments||[],at:t.at,photo:t.photo,user:true,btn:b,items:[{img:t.image,name:t.product,desc:t.review,stars:t.rating,makeup:true}]};
    list.push(s);b.onclick=()=>open(list.indexOf(s))})}
  arrange();drawAdd();demo();
  const q=new URLSearchParams(location.search).get('story'),n=list.findIndex(x=>x.key===q);
  if(n>-1&&!linked){linked=true;open(n)}
}
const OTHER=/\b(neutrogena|maybelline|etude|some by mi|klairs|isntree|pyunkang|dior|chanel|fenty|nyx|revlon|ponds|bioderma|clinique|sephora|tirtir|missha|tonymoly|sulwhasoo)\b/i;
const BAD=/\b(fuck\w*|shit\w*|bitch\w*|bastard|ass(hole)?|damn|crap|idiot|stupid|ugly|hate\w*|kill\w*|die|worst|terrible|awful|horrible|useless|garbage|trash|scam|fake|bad|sucks?|disgusting|pathetic)\b/i;
function problem(t){
  if(/[^\x20-\x7E\n‘’“”\u2013\u2014\p{Extended_Pictographic}\uFE0F]/u.test(t))return 'Please write your review in English only.';
  const o=OTHER.exec(t);if(o)return 'We don\u2019t stock "'+o[0]+'", so please remove it.';
  const w=BAD.exec(t);if(w)return 'Please remove the word "'+w[0]+'".';
  return '';
}
function openAdd(tryIt){
  if(!me&&tryIt!==true)return join();
  const o=el('div');o.id='nwAdd';o.innerHTML='<div role="dialog" aria-modal="true" aria-label="Add to story"></div>';
  const box=o.firstChild;let stream,img='',stars=0;
  const stop=()=>{if(stream)stream.getTracks().forEach(t=>t.stop());stream=null};
  const shut=()=>{stop();o.remove()};
  const btn=(t,f,c)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
  const file=cam=>{const i=el('input');i.type='file';i.accept='image/*';if(cam)i.capture='environment';i.onchange=()=>i.files[0]&&use(URL.createObjectURL(i.files[0]));i.click()};
  async function hasFace(c){try{if('FaceDetector' in window)return (await new FaceDetector({fastMode:true}).detect(c)).length>0}catch(e){}return false}
  function use(src){const m=new Image();m.onload=async()=>{const k=Math.min(1,1080/Math.max(m.width,m.height)),c=el('canvas');c.width=m.width*k;c.height=m.height*k;c.getContext('2d').drawImage(m,0,0,c.width,c.height);if(await hasFace(c))return alert('Please share a photo of the product only. Hands are welcome, but faces and other body parts are not allowed.');img=c.toDataURL('image/jpeg',.82);stop();review()};m.onerror=()=>alert('That file is not a readable photo.');m.src=src}
  async function camera(){
    if(matchMedia('(pointer:coarse)').matches||!navigator.mediaDevices)return file(true);
    try{stream=await navigator.mediaDevices.getUserMedia({video:true});if(!o.isConnected)return stop();
      const v=el('video');v.autoplay=v.muted=v.playsInline=true;v.srcObject=stream;
      box.replaceChildren(v,btn('Take photo',()=>{const c=el('canvas');c.width=v.videoWidth;c.height=v.videoHeight;if(!c.width)return;c.getContext('2d').drawImage(v,0,0);use(c.toDataURL('image/jpeg'))}),btn('Cancel',shut,'alt'));
    }catch(e){box.prepend(el('p','err','Camera access was not allowed. Allow it in your browser or upload from gallery.'))}
  }
  function review(){
    const pic=el('img');pic.src=img;pic.alt='Your product photo';
    const row=el('div','stars'),ta=el('textarea'),err=el('p','err');ta.rows=3;ta.maxLength=300;ta.placeholder='Your review of the product';
    const post=btn('Post',async()=>{
      if(preview){err.textContent='Preview only: there is no server here to check the photo, so nothing is posted.';return}
      post.disabled=true;err.textContent='Checking your photo and review…';
      const r=await acctApi('stories',{image:img,rating:stars,review:ta.value.trim(),photoRule:'product-and-hands-only'});
      if(r.ok&&r._json){shut();loadStories();return}
      post.disabled=false;const t=r.error||'Could not post. Please try again.';
      if(r.status!==422){err.textContent=t;return}
      /* rejected: say so clearly, with the short reason, right here on the screen */
      err.className='err nw-no';err.setAttribute('role','alert');err.replaceChildren(el('b','','Your story was not posted'),el('span','','Reason: '+t.replace(/^Your story was not posted\.\s*/,'')));err.scrollIntoView({block:'nearest'})
    });
    const check=()=>{const p=problem(ta.value);err.className='err';err.removeAttribute('role');err.textContent=p;post.disabled=!!p||!stars||ta.value.trim().length<3};
    for(let n=1;n<=5;n++){const b=btn('★',()=>{stars=n;[...row.children].forEach((x,i)=>x.classList.toggle('on',i<n));check()});b.setAttribute('aria-label',n+' stars');row.append(b)}
    ta.oninput=check;
    box.replaceChildren(pic,row,ta,err,el('small','','Everyone visiting Newria will see your name, profile picture, photo and review.'),post,btn('Cancel',shut,'alt'));check();
  }
  const tiles=el('div','tiles');tiles.append(btn('Camera',camera,'tile cam'),btn('Upload from gallery',()=>file(false),'tile gal'));
  box.append(el('h3','','Share Your Feedback'),el('p','nw-fb','Post your feedback as a story and share your experience with the entire Newria community.'),tiles,btn('Cancel',shut,'alt'));
  o.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  document.body.append(o);
}
add.onclick=()=>openAdd();
arrange();drawAdd();loadStories();
/* refresh after sign in or out */
let who='';setInterval(()=>{const w=typeof currentUser!=='undefined'&&currentUser?String(currentUser.email):'';if(w!==who){who=w;loadStories()}},1500);

/* like, share, delete */
let liked=new Set(),counts={},linked=false;
const acts=el('div','nw-acts'),note=el('p','nw-note');$('.nw-box',view).append(note,acts);
function say(t){note.textContent=t;setTimeout(()=>{if(note.textContent===t)note.textContent=''},3500)}
function pause(){clearTimeout(timer);view.classList.add('nw-paused')}
function join(){
  const o=el('div');o.id='nwAdd';const box=el('div','nw-join');o.append(box);
  const b=(t,f,c)=>{const x=el('button',c,t);x.type='button';x.onclick=()=>{o.remove();f&&f()};return x};
  box.append(el('h3','','Join Newria to post'),el('p','','Create an account to add your story and like others.'),b('Create account',()=>showPage('account-register')));
  if(preview)box.append(b('Preview the upload screen',()=>openAdd(true),'alt'));
  box.append(b('Not now',null,'alt'));document.body.append(o);
}
function deco(s){
  view.classList.toggle('cust',!!s.user);dotStory=dotBtn=null;view.querySelectorAll('.nw-dots,.nw-panel').forEach(x=>x.remove());
  const who=$('.nw-top strong',view),av=el('i','av');
  if(s.user){if(/^(https:|data:image)/.test(s.photo||''))av.style.backgroundImage='url("'+s.photo+'")';else av.textContent=initials(s.name)}else av.style.backgroundImage=logo[s.name];
  who.replaceChildren(av,s.name);if(s.user&&s.badges&&s.badges.badges&&s.badges.badges.length&&window.NewriaBadgeChip)who.append(window.NewriaBadgeChip(s.name,s.badges));if(s.at)who.append(el('small','',Math.max(1,Math.round((Date.now()-s.at)/36e5))+'h'));
  note.textContent='';
  const b=(t,f,c)=>{const x=el('button',c,t);x.type='button';x.onclick=f;return x};
  const on=liked.has(s.key);
  const like=b((on?'♥':'♡')+(s.mine&&counts[s.key]?' '+counts[s.key]:''),async()=>{
    if(!me)return say('Create an account to like stories.');
    const r=await acctApi('stories',{action:'like',key:s.key});
    if(!r.ok||!r._json)return say(r.error||'Could not save your like.');
    r.liked?liked.add(s.key):liked.delete(s.key);counts[s.key]=r.count;pause();deco(s);run(4000);view.classList.remove('nw-paused')},on?'on':'');
  like.setAttribute('aria-label','Like');
  const share=b('Share',async()=>{
    pause();const url=(preview?'https://newria.com.lk/':location.origin+location.pathname)+'?story='+encodeURIComponent(s.key);
    if(window.NewriaShare)return window.NewriaShare({kind:'story',title:s.name+' on Newria',text:s.name+' on Newria',url});
    try{if(navigator.share)await navigator.share({title:s.name+' on Newria',url});else{await navigator.clipboard.writeText(url);say('Link copied.')}}catch(e){if(e.name!=='AbortError')say(url)}});
  acts.replaceChildren(like,share);
  if(s.user)return custom(s,like,share);
  like.classList.add('nw-ic');like.innerHTML=ICON(STORY_HEART);if(s.mine&&counts[s.key])like.append(' '+counts[s.key]);
  if(window.nwWishStory)window.nwWishStory(s.items[si].id,acts,like);
  if(s.mine){const del=b('Delete story',async()=>{
    pause();if(!del.dataset.sure){del.dataset.sure=1;del.textContent='Tap again to delete';return}
    const r=await acctApi('stories',{action:'delete',id:s.id});
    if(r.ok&&r._json){close();loadStories()}else say(r.error||'Could not delete.')});acts.append(del)}
}

/* customer story layout */
const ABUSE=/\b(fuck\w*|shit\w*|bitch\w*|bastard|asshole|idiot|stupid|moron|slut|whore|kill (you|yourself)|kys|die)\b/i;
const mk=(t,c,f,label)=>{const x=el('button',c,t);x.type='button';x.onclick=f;if(label)x.setAttribute('aria-label',label);return x};
const STORY_HEART='M12 21S2 14.8 2 8.8C2 5.6 4.4 3.5 7.2 3.5c2 0 3.8 1.1 4.8 2.9 1-1.8 2.8-2.9 4.8-2.9 2.8 0 5.2 2.1 5.2 5.3C22 14.8 12 21 12 21z';
window.nwOpenProduct=id=>{if(all[id])goExact(all[id])};
const ICON=p=>'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>';
async function call(s,body){
  if(window.NEWRIA_DEMO&&s.demo)return{ok:true,_json:true,names:['Sample friend'],comment:{id:'d'+Date.now(),mine:true,name:'You',text:body.text}};
  return acctApi('stories',Object.assign({id:s.id},body));
}
const good=r=>r.ok&&r._json;
function resume(){if(view.hidden||view.querySelector('.nw-panel'))return;view.classList.remove('nw-paused');run(4000)}
function panel(title){
  pause();view.querySelectorAll('.nw-panel').forEach(x=>x.remove());
  const p=el('div','nw-panel'),head=el('div','nw-phead');head.append(el('b','',title),mk('×','',()=>{p.remove();resume()},'Close panel'));p.append(head);$('.nw-box',view).append(p);return p;
}
const cid=c=>String(c.id||c.name+'|'+c.text);
const seenC=s=>get('newria_cseen_'+s.key);
let dotBtn=null,dotStory=null;
function dot(){
  if(!dotBtn||!dotStory)return;const s=dotStory,old=seenC(s);dotBtn.querySelectorAll('.nw-red,.nw-num').forEach(x=>x.remove());
  if(s.comments.length)dotBtn.append(el('span','nw-num',s.comments.length));
  if(!s.off&&s.comments.some(c=>!c.mine&&!old.includes(cid(c))))dotBtn.append(el('span','nw-red'));
}
const HEART='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5S3 14.8 3 8.9C3 5.9 5.3 3.8 8 3.8c1.7 0 3.2.9 4 2.3.8-1.4 2.3-2.3 4-2.3 2.7 0 5 2.1 5 5.1 0 5.9-9 11.6-9 11.6z"/></svg>';
const EMO=['❤️','🙌','🔥','👏','😢','😍','😮','😂'];
/* animated stickers for comments (Google Noto animated emoji); the server only accepts these */
const STK=['1f60d','1f970','1f60a','1f929','1f602','1f979','1f62e','1f44f','1f64c','1f44d','2764_fe0f','1f496','2728','1f525','1f389','1f4af','1f338','1f485','1faf6','1f618','1f917','1f60e','1f495','1f31f'];
const stkChar=c=>{try{return String.fromCodePoint(...c.split('_').map(x=>parseInt(x,16)))}catch(e){return ''}};
function stkImg(c,cls){const i=el('img',cls||'nw-stkimg');i.src='https://fonts.gstatic.com/s/e/notoemoji/latest/'+c+'/512.gif';i.alt=stkChar(c);i.loading='lazy';i.onerror=()=>{const t=el('span',(cls||'nw-stkimg')+' nw-stkt',stkChar(c));i.replaceWith(t)};return i}
const ago=t=>{const n=typeof t==='number'?t:Date.parse(t);if(!n||isNaN(n))return '';const m=Math.max(1,Math.round((Date.now()-n)/6e4));return m<60?m+'m':m<1440?Math.round(m/60)+'h':Math.round(m/1440)+'d'};
const tint=n=>{let h=0;for(const ch of String(n||'?'))h=(h*31+ch.charCodeAt(0))%360;return 'hsl('+h+',50%,42%)'};
function comments(s){
  const old=view.querySelector('.nw-cmp'),keepTop=old?$('.nw-clist',old).scrollTop:0,oi=old&&$('.nw-cin input',old),keepVal=oi?oi.value:'';
  pause();view.querySelectorAll('.nw-panel').forEach(x=>x.remove());
  put('newria_cseen_'+s.key,s.comments.map(cid));dot();
  const p=el('div','nw-panel nw-cmp'),sheet=el('div','nw-sheet'),vv=window.visualViewport;
  const close=()=>{p.remove();resume()};
  p.addEventListener('click',e=>{if(e.target===p)close()});
  const kb=()=>{if(!p.isConnected){vv.removeEventListener('resize',kb);return}sheet.style.setProperty('--kb',Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px')};
  if(vv){vv.addEventListener('resize',kb);kb()}
  const grip=el('div','nw-grip');grip.append(el('i'));let gy=null;
  grip.onpointerdown=e=>{gy=e.clientY;try{grip.setPointerCapture(e.pointerId)}catch(x){}};
  grip.onpointerup=e=>{if(gy!=null&&e.clientY-gy>50)close();gy=null};
  const hd=el('div','nw-chead');hd.append(el('b','','Comments'),mk('×','',close,'Close comments'));
  const list=el('div','nw-clist'),errBox=el('p','nw-cerr'),inp=el('input'),send=mk('','nw-send',()=>post(),'Post comment');
  const oops=t=>{errBox.textContent=t;setTimeout(()=>{if(errBox.textContent===t)errBox.textContent=''},3500)};
  send.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';send.hidden=true;
  const sync=()=>{send.hidden=!inp.value.trim()};
  async function post(sticker){
    const text=sticker?'':inp.value.trim();if(!text&&!sticker)return;
    if(!me&&!s.demo)return oops('Create an account to comment.');
    if(ABUSE.test(text))return oops('Please remove abusive or harmful words.');
    send.disabled=true;if(text)errBox.textContent='Checking your comment…';
    const r=await call(s,sticker?{action:'comment',sticker}:{action:'comment',text});send.disabled=false;errBox.textContent='';
    if(!good(r))return oops(r.error||'Could not post your comment.');
    if(sticker){s.comments.push(r.comment);comments(s);const l=$('.nw-clist',view);if(l)l.scrollTop=l.scrollHeight;return}
    s.comments.push(r.comment);inp.value='';comments(s);const l=$('.nw-clist',view);if(l)l.scrollTop=l.scrollHeight;
  }
  if(s.off)list.append(el('p','nw-cempty','Comments are turned off.'));
  else if(!s.comments.length)list.append(el('p','nw-cempty','No comments yet. Be the first to comment.'));
  else s.comments.forEach(c=>{
    const row=el('div','nw-crow'),av=el('span','nw-cav'),main=el('div','nw-cmain'),nm=el('div','nw-cname'),acts=el('div','nw-cacts');
    if(/^(https:|data:image)/.test(c.photo||''))av.style.backgroundImage='url("'+c.photo+'")';else{av.textContent=initials(c.name);av.style.background=tint(c.name)}
    nm.append(el('b','',c.name||'Customer'));const t=ago(c.at||c.time||c.created||c.date);if(t)nm.append(el('small','',t));
    const act=async(action,done)=>{
      if(!me&&!s.demo)return oops('Create an account first.');
      const res=await call(s,{action,commentId:c.id});if(!good(res))return oops(res.error||'Could not save.');done(res)};
    acts.append(mk('Reply','',()=>{inp.value='@'+String(c.name||'').split(' ')[0]+' ';sync();inp.focus()}));
    if(s.mine||c.mine)acts.append(mk('Delete','',e=>{const x=e.target;if(!x.dataset.sure){x.dataset.sure=1;x.textContent='Tap again to delete';return}
      act('delete-comment',()=>{s.comments.splice(s.comments.indexOf(c),1);comments(s)})}));
    if(s.mine&&!c.mine){const rp=mk(c.reported?'Reported':'Report','',()=>act('report-comment',()=>{c.reported=true;comments(s)}));rp.disabled=!!c.reported;acts.append(rp)}
    const body=el('div','nw-ctext');if(c.sticker)body.append(stkImg(c.sticker));if(c.text)body.append(c.text);main.append(nm,body,acts);
    const lk=mk('','nw-cl'+(c.liked?' on':''),()=>act('like-comment',res=>{
      c.liked=s.demo?!c.liked:res.liked;c.likes=s.demo?(c.liked?1:0):res.count;comments(s)}),c.liked?'Unlike comment':'Like comment');
    lk.innerHTML=HEART;if(c.likes)lk.append(el('span','',c.likes));
    row.append(av,main,lk);list.append(row)});
  sheet.append(grip,hd,list);
  if(!s.off){
    const foot=el('div','nw-cfoot'),emo=el('div','nw-emo'),inrow=el('div','nw-cin'),mav=el('span','nw-cav'),ph=me&&(me.photo||me.picture||me.avatar);
    EMO.forEach(e=>emo.append(mk(e,'',()=>{inp.value+=e;sync();inp.focus()},'Add '+e)));
    const grid=el('div','nw-stk');grid.hidden=true;
    STK.forEach(c=>{const b=mk('','',()=>{grid.hidden=true;post(c)},'Send sticker '+stkChar(c));b.append(stkImg(c));grid.append(b)});
    const gif=mk('GIF','nw-gif',()=>{if(!me&&!s.demo)return oops('Create an account to comment.');grid.hidden=!grid.hidden},'Stickers and GIFs');
    emo.append(gif);foot.append(grid);
    if(/^(https:|data:image)/.test(ph||''))mav.style.backgroundImage='url("'+ph+'")';else{mav.textContent=initials(me?fullName(me):'You');mav.style.background=tint(me?fullName(me):'You')}
    inp.type='text';inp.maxLength=200;inp.placeholder='Join the conversation…';inp.setAttribute('aria-label','Add a comment');inp.enterKeyHint='send';inp.autocomplete='off';
    inp.oninput=sync;inp.onfocus=()=>{if(!me&&!s.demo){inp.blur();oops('Create an account to comment.')}};
    inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')post();if(e.key==='Escape')close()};
    inrow.append(mav,inp,send);foot.append(emo,errBox,inrow);sheet.append(foot);
  }
  p.append(sheet);$('.nw-box',view).append(p);
  inp.value=keepVal;sync();list.scrollTop=keepTop;
}
/* picks up new comments while a story is open */
setInterval(async()=>{
  if(view.hidden||!dotStory||dotStory.demo||document.hidden)return;
  const s=dotStory,d=await acctApi('stories'),t=d.ok&&(d.stories||[]).find(x=>'u:'+x.id===s.key);
  if(t){s.comments=t.comments||[];dot()}
},20000);
function options(s){
  const p=panel('Story options');
  p.append(mk('Edit rating and review','',()=>edit(s)),
    mk(s.off?'Turn comments on':'Turn comments off','',async()=>{const r=await call(s,{action:'toggle',off:!s.off});if(!good(r))return say(r.error||'Could not save.');s.off=!s.off;deco(s);resume()}),
    mk('See who liked it','',async()=>{const r=await call(s,{action:'likers'});if(!good(r))return say(r.error||'Could not load.');const l=panel('Liked by');(r.names.length?r.names:['No likes yet']).forEach(n=>l.append(el('p','',n)))}),
    mk('Delete story','danger',e=>{const x=e.target;if(!x.dataset.sure){x.dataset.sure=1;x.textContent='Tap again to delete';return}
      call(s,{action:'delete'}).then(r=>{if(!good(r))return say(r.error||'Could not delete.');close();if(s.demo){list.splice(list.indexOf(s),1);s.btn.remove()}else loadStories()})}));
}
function edit(s){
  const p=panel('Edit your review'),it=s.items[0],sel=el('select'),ta=el('textarea'),err=el('p');
  for(let n=5;n;n--){const o=el('option','','★'.repeat(n));o.value=n;sel.append(o)}
  sel.value=it.stars;ta.value=it.desc;ta.maxLength=300;ta.rows=3;sel.setAttribute('aria-label','Rating');ta.setAttribute('aria-label','Review');
  ta.onkeydown=e=>e.stopPropagation();
  p.append(sel,ta,err,mk('Save','',async()=>{
    const text=ta.value.trim(),bad=problem(text);if(bad||text.length<3){err.textContent=bad||'Write a short review.';return}
    err.textContent='Checking…';const r=await call(s,{action:'edit',rating:+sel.value,review:text});
    if(!good(r)){err.textContent=r.error||'Could not save.';return}
    it.stars=+sel.value;it.desc=text;p.remove();show()}));
}
function custom(s,like,share){
  if(s.mine)$('.nw-top',view).insertBefore(mk('⋮','nw-dots',()=>options(s),'Story options'),$('.nw-top button:last-child',view));
  s.comments=s.comments||[];
  const input=el('input','nw-say');input.maxLength=200;input.disabled=!!s.off;
  input.placeholder=s.off?'Comments are off':'Add a comment…';input.setAttribute('aria-label','Add a comment');
  input.onfocus=()=>{pause();if(!me&&!s.demo){input.blur();say('Create an account to comment.')}};
  input.onblur=()=>{if(!input.value)resume()};
  input.onkeydown=async e=>{
    e.stopPropagation();if(e.key!=='Enter')return;
    const text=input.value.trim();if(!text)return;
    if(ABUSE.test(text))return say('Please remove abusive or harmful words.');
    const r=await call(s,{action:'comment',text});if(!good(r))return say(r.error||'Could not post your comment.');
    s.comments.push(r.comment);input.value='';comments(s)};
  input.enterKeyHint='send';
  const read=mk('','',()=>comments(s),'Read comments');read.innerHTML=ICON('M20.7 17a10 10 0 1 0-3.6 3.6L22 22z');
  read.classList.add('nw-ic');like.classList.add('nw-ic');share.classList.add('nw-ic');dotBtn=read;dotStory=s;dot();
  like.innerHTML=ICON('M12 21S2 14.8 2 8.8C2 5.6 4.4 3.5 7.2 3.5c2 0 3.8 1.1 4.8 2.9 1-1.800 2.8-2.900 4.8-2.900 2.8 0 5.2 2.1 5.2 5.3C22 14.800 12 21 12 21z');
  if(s.mine&&counts[s.key])like.append(' '+counts[s.key]);
  share.textContent='';share.innerHTML=ICON('M22 3H2l7.2 7.1L11.7 21 22 3zM9.2 10.1l7.3-3.3');share.setAttribute('aria-label','Share');
  acts.replaceChildren(input,read,like,share);
}
function demo(){
  if(!window.NEWRIA_DEMO||list.some(x=>x.demo))return;
  const img='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="360"><rect width="300" height="360" fill="#f7e9f0"/><rect x="122" y="60" width="56" height="50" rx="10" fill="#b9a8ef"/><rect x="90" y="108" width="120" height="200" rx="26" fill="#fff"/><rect x="90" y="180" width="120" height="56" fill="#f6d6df"/></svg>');
  const b=el('button','nw-story user');b.type='button';b.append(avatar('','Sample Customer'),'Sample story');
  const s={name:'Sample Customer',key:'u:demo',id:'demo',demo:true,mine:true,user:true,at:Date.now()-36e5,comments:[{name:'Sample friend',text:'Lovely!'}],btn:b,items:[{img,name:'Sample product',desc:'This is a sample review, shown in the preview only.',stars:5,makeup:true}]};
  list.unshift(s);b.onclick=()=>open(list.indexOf(s));arrange();drawAdd();
}
/* recently viewed */
function goTo(p){showPage(p.page);remember(p.id);setTimeout(()=>{NWCard.reveal(p.card);p.card.scrollIntoView({block:'center'})},80)}
/* the same product has a card on several pages: it must show only once */
const sameAs=id=>all[id]?key(all[id].brand)+'|'+key(all[id].name):id;
function remember(id){const r=get('newria_recent').filter(x=>sameAs(x)!==sameAs(id));r.unshift(id);put('newria_recent',r.slice(0,12));drawRecent()}
function drawRecent(){
  const seen=new Set(),box=$('#nwRecent'),r=get('newria_recent').filter(id=>all[id]&&!seen.has(sameAs(id))&&seen.add(sameAs(id)));box.textContent='';
  if(!r.length)return box.append(el('p','nw-empty','Products you look at will appear here.'));
  r.forEach(id=>{const p=all[id],c=el('button','nw-card'),im=el('img');c.type='button';im.src=p.img;im.alt='';im.loading='lazy';im.onerror=()=>{im.style.visibility='hidden'};
    c.append(im,el('small','',p.brand),el('span','',p.name),el('b','','LKR '+Number(p.price).toLocaleString()));c.onclick=()=>goTo(p);box.append(c)});
}
drawRecent();
/* a product counts as viewed when it stays in the middle of the screen for 1.5 seconds. Checked only when scrolling stops,
   so scrolling never pays for watching every product card */
let seenT=0,stopT=0;
function lookNow(){
  clearTimeout(seenT);
  const w=innerWidth,h=innerHeight,ids=new Set();
  [[.5,.4],[.5,.62],[.25,.5],[.75,.5]].forEach(([x,y])=>{const n=document.elementFromPoint(w*x,h*y),c=n&&n.closest&&n.closest('.page.active .product-display-card[data-id]');if(c)ids.add(c.dataset.id)});
  if(ids.size)seenT=setTimeout(()=>ids.forEach(id=>remember(id)),1500);
}
addEventListener('scroll',()=>{clearTimeout(seenT);clearTimeout(stopT);stopT=setTimeout(lookNow,200)},{passive:true});
document.addEventListener('click',()=>{clearTimeout(stopT);stopT=setTimeout(lookNow,600)},true);

/* latest news: swipeable posts */
const news=$('#nwNews');let loaded=0;
const NEWS_MOODS=[[/sunscreen|spf|sun\b/i,'☀️','Sun smart alert'],[/toner|essence|ampoule/i,'💧','Hydration news'],[/serum|niacin|vitamin|retinol/i,'✨','Glow alert'],[/lip|tint|gloss|lipstick|blush|makeup|foundation/i,'💋','Lip care news'],[/mask|pad|cleans|foam/i,'🫧','Skin care scoop'],[/cream|moistur|barrier|ceramide/i,'🧴','Barrier boost'],[/gift|holiday|sale|deal|\$\d|christmas/i,'🎁','Gift worthy'],[/derm|doctor|expert|science|study/i,'🔬','Expert says'],[/olive young|k-beauty|korean|korea/i,'🇰🇷','K beauty buzz']];
const NEWS_TINTS=[['#ffe9f1','#ffc6dc'],['#e8f0ff','#c4d8ff'],['#fff2dc','#ffd9a0'],['#e6f7ea','#bfe8c8'],['#f1e9ff','#d8c6ff'],['#e3f6f8','#b8e6ec']];
const NEWS_BRANDS=['COSRX','SKIN1004','Beauty of Joseon','Anua','Dr. Althea','Laneige','Medicube','Aestura','Torriden','Round Lab','mixsoon','Mediheal','belif','Haruharu Wonder','ma:nyo','rom&nd','Peripera','Huda Beauty','MAC','e.l.f.','Rhode'];
function newsCard(n,i){
  const mood=NEWS_MOODS.find(m=>m[0].test(n.title))||[0,'📰','Fresh off the press'],tint=NEWS_TINTS[i%NEWS_TINTS.length];
  const brand=n.brand||NEWS_BRANDS.find(b=>n.title.toLowerCase().includes(b.toLowerCase()))||'';
  const a=el('a','nw-post');a.href=n.link||('https://news.google.com/search?q='+encodeURIComponent(n.title));a.target='_blank';a.rel='noopener noreferrer';
  if(n.link&&!/^https?:/.test(n.link)){a.href='#';a.removeAttribute('target');a.onclick=e=>{e.preventDefault();NWSite.goTo(n.link)}}
  a.style.setProperty('--a',tint[0]);a.style.setProperty('--b',tint[1]);
  const top=el('div','nw-post-top'),emo=el('span','nw-post-emo',mood[1]);
  top.append(emo,el('span','nw-post-tag',mood[2]));if(brand)top.append(el('span','nw-post-brand',brand));
  const when=new Date(n.date),days=Math.floor((Date.now()-when)/864e5),ago=isNaN(days)?'':days<1?'Today':days===1?'Yesterday':days+' days ago';
  a.append(top,el('b','',n.title),el('small','',n.source+(ago?' · '+ago:'')),el('span','nw-post-go','Read the story →'));
  return a;
}
async function loadNews(){
  if(Date.now()-loaded<36e5)return;loaded=Date.now();
  let items=[];
  const r1=await acctApi('news');
  if(r1.ok)items=Object.keys(r1).filter(k=>r1[k]&&typeof r1[k]==='object'&&r1[k].title&&r1[k].link).map(k=>{const x=r1[k],t=x.title,i=t.lastIndexOf(' - ');return{brand:k,title:i>0?t.slice(0,i):t,source:i>0?t.slice(i+3):k,date:x.date,link:x.link}});
  if(!items.length){const r2=await acctApi('stories',{action:'news'});items=r2.ok&&r2.news||[]}
  const MK=/\blip|hair|body|supplement|collagen|vitamin/i,isMk=n=>MK.test(n.title);
  /* no makeup news: the store does not sell makeup */
  items=items.filter(n=>!/make[ -]?up|cosmetics?\b|mascara|foundation|concealer|eye ?shadow|eye ?liner|\bliner\b|lipstick|lip (liner|stain|kit)|blush|bronzer|highlighter|contour|palette|primer|setting (spray|powder)|\bbrows?\b|lash|nail polish|cushion|rom&nd|peripera|dr\.? ?jart|e\.?l\.?f\b|\bmac\b|huda|fenty|rare beauty|sephora|maybelline|\bnyx\b|charlotte tilbury|urban decay|too faced|anastasia/i.test(n.title+' '+(n.brand||'')));
  window.NW_NEWS=items.slice();
  if(window.NWSite)items=NWSite.newsHide(items);
  items.sort((a,b)=>new Date(b.date)-new Date(a.date));
  {const mk=items.filter(isMk),sk=items.filter(n=>!isMk(n)),mix=[];while((mk.length||sk.length)&&mix.length<12){if(sk.length)mix.push(sk.shift());if(mk.length&&mix.length<12)mix.push(mk.shift())}items=mix}
  if(window.NWSite)items=NWSite.newsOrder(items);   /* the owner's own posts and order (Admin > Latest news) */
  if(!items.length){loaded=0;news.replaceChildren(el('p','nw-empty','Beauty and self care news will appear here shortly.'));return}
  news.replaceChildren(...items.map(newsCard));
}
loadNews();document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadNews()});

news.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
document.querySelectorAll('.nw-rail').forEach(r=>r.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true}));
document.querySelectorAll('[data-rail]').forEach(b=>b.onclick=()=>{const r=document.getElementById(b.dataset.rail);r.scrollBy({left:b.dataset.d*r.clientWidth*.8,behavior:'smooth'})});
})();

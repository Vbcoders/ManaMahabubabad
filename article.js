const firebaseConfig={apiKey:'AIzaSyD1OSuBIx13ZXlxfispoGNjm-E0yZiuIio',authDomain:'chat-fe97c.firebaseapp.com',databaseURL:'https://chat-fe97c-default-rtdb.firebaseio.com',projectId:'chat-fe97c',storageBucket:'chat-fe97c.firebasestorage.app',messagingSenderId:'577320453917',appId:'1:577320453917:web:9a9d34cc088d0053ad03f4',measurementId:'G-H09PJFVCTT'};
const $=s=>document.querySelector(s);
function dateText(v){const d=v?.toDate?v.toDate():v?.seconds?new Date(v.seconds*1000):null;return d?d.toLocaleString('te-IN',{dateStyle:'medium',timeStyle:'short'}):'తాజా వార్త'}
function safeImage(v){const s=String(v||'');return /^https:\/\/[^\s"'<>]+$/i.test(s)||/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(s)?s:''}
function showError(msg){const el=$('#articleState');el.hidden=false;el.textContent=msg}
function visitorKey(){let id=localStorage.getItem('cityspot-visitor-id');if(!id){id=crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);localStorage.setItem('cityspot-visitor-id',id)}return id}
async function recordArticleView(id,fallback){try{const r=await fetch('/.netlify/functions/count-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({newsId:id,visitorId:visitorKey()})});if(!r.ok)throw new Error('View counter unavailable');const data=await r.json();return Number(data.views)||0}catch(e){console.warn('CitySpot view count:',e);return Math.max(0,Number(fallback)||0)}}
async function init(){
 const params=new URLSearchParams(location.search);const pathMatch=location.pathname.match(/^\\/news\\/([A-Za-z0-9_-]+)\\/?$/);const id=params.get('id')||pathMatch?.[1];
 if(!id||!/^[A-Za-z0-9_-]{5,150}$/.test(id)){showError('ఈ వార్త లింక్ సరైనది కాదు.');return}
 // /news/:id is server-rendered; avoid a second Firestore request.
 const preTitle=$('#articleTitle')?.textContent?.trim(),preContent=$('#articleContent')?.textContent?.trim();
 if(preTitle&&preContent){
   const image=$('#articleImage');
   const views=await recordArticleView(id,0);
   $('#articleMeta').textContent+=' • 👁 '+views.toLocaleString('en-IN')+' వీక్షణలు';
   const n={id,title:preTitle,content:preContent,category:$('#articleCategory')?.textContent||'',imageUrl:image?.src||'',views};
   $('#shareArticle').onclick=()=>{if(typeof window.drawShare==='function')window.drawShare(n);$('#articleShareModal').classList.add('open')};
   $('#closeArticleShare').onclick=()=>$('#articleShareModal').classList.remove('open');
   $('#articleShareModal').addEventListener('click',e=>{if(e.target.id==='articleShareModal')e.currentTarget.classList.remove('open')});
   $('#downloadArticleShare').onclick=()=>{const c=$('#shareCanvas'),a=document.createElement('a');a.download='CitySpot-News.png';a.href=c.toDataURL('image/png');a.click()};
   $('#nativeArticleShare').onclick=async()=>{const c=$('#shareCanvas'),url=location.href;if(!navigator.share){try{await navigator.clipboard.writeText(url)}catch(e){}return}c.toBlob(async blob=>{try{const file=new File([blob],'CitySpot-News.png',{type:'image/png'});const data={title:preTitle,text:preTitle+'\\n\\nCitySpot\\n'+url,files:[file]};if(navigator.canShare&&!navigator.canShare({files:[file]}))delete data.files;await navigator.share(data)}catch(e){if(e.name!=='AbortError')console.error('Share failed',e)}},'image/png')};
   return;
 }
 try{
  const articleResponse=await Promise.race([
   fetch('/.netlify/functions/render-public?mode=article-data&id='+encodeURIComponent(id),{cache:'no-store',headers:{'accept':'application/json'}}),
   new Promise((_,reject)=>setTimeout(()=>reject(new Error('News request timed out')),15000))
  ]);
  if(!articleResponse.ok){
   if(articleResponse.status===404){showError('ఈ వార్త అందుబాటులో లేదు లేదా ఇంకా ప్రచురించబడలేదు.');return}
   throw new Error('Article service unavailable ('+articleResponse.status+')');
  }
  const n=await articleResponse.json();
  if(!n||!n.id){showError('ఈ వార్త అందుబాటులో లేదు లేదా ఇంకా ప్రచురించబడలేదు.');return}
  const title=String(n.title||'CitySpot News'),content=String(n.content||'');
  n.views=await recordArticleView(id,n.views);
  document.title=title+' | CitySpot';
  const img=safeImage(n.imageData||n.imageUrl);
  $('meta[name="description"]').content=content.slice(0,155)||'మహబూబాబాద్ జిల్లా తాజా వార్తలు.';
  $('link[rel="canonical"]').href=location.href;
  $('meta[property="og:title"]')?.setAttribute('content',title);
  $('meta[property="og:description"]')?.setAttribute('content',content.slice(0,155));
  if(img){let ogImage=$('meta[property="og:image"]');if(!ogImage){ogImage=document.createElement('meta');ogImage.setAttribute('property','og:image');document.head.appendChild(ogImage)}ogImage.setAttribute('content',img)}
  $('#articleTitle').textContent=title;$('#articleCategory').textContent=n.category||'మహబూబాబాద్';
  $('#articleMeta').textContent=dateText(n.createdAt)+' • '+String(n.location||'మహబూబాబాద్')+' • 👁 '+n.views.toLocaleString('en-IN')+' వీక్షణలు';
  $('#articleContent').textContent=content;
  if(img){$('#articleImage').src=img;$('#articleImage').alt=title;$('#articleImage').hidden=false}
  const publishedDate=n.createdAt?.toDate?n.createdAt.toDate():n.createdAt?.seconds?new Date(n.createdAt.seconds*1000):null;
  const articleSchema={"@context":"https://schema.org","@type":"NewsArticle","headline":title,"articleBody":content,"inLanguage":"te-IN","datePublished":publishedDate?publishedDate.toISOString():undefined,"author":{"@type":"Organization","name":"CitySpot"},"publisher":{"@type":"Organization","name":"CitySpot"},"mainEntityOfPage":location.href};
  if(img)articleSchema.image=[img];
  const schemaTag=document.createElement('script');schemaTag.type='application/ld+json';schemaTag.textContent=JSON.stringify(articleSchema);document.head.appendChild(schemaTag);
  $('#articleState').hidden=true;$('#articleDetail').hidden=false;
  $('#shareArticle').onclick=()=>{if(typeof window.drawShare==='function')window.drawShare(n);$('#articleShareModal').classList.add('open')};
  $('#closeArticleShare').onclick=()=>$('#articleShareModal').classList.remove('open');
  $('#articleShareModal').addEventListener('click',e=>{if(e.target.id==='articleShareModal')e.currentTarget.classList.remove('open')});
  $('#downloadArticleShare').onclick=()=>{const c=$('#shareCanvas'),a=document.createElement('a');a.download='CitySpot-News.png';a.href=c.toDataURL('image/png');a.click()};
  $('#nativeArticleShare').onclick=async()=>{const c=$('#shareCanvas'),url=location.href;if(!navigator.share){try{await navigator.clipboard.writeText(url);$('#nativeArticleShare').textContent='లింక్ కాపీ అయింది'}catch(e){}return}c.toBlob(async blob=>{try{const file=new File([blob],'CitySpot-News.png',{type:'image/png'});const data={title:String(n.title||'CitySpot News')+'\n\nCitySpot\n'+url,text:String(n.title||'CitySpot News')+'\n\nCitySpot\n'+url,files:[file]};if(navigator.canShare&&!navigator.canShare({files:[file]}))delete data.files;await navigator.share(data)}catch(e){if(e.name!=='AbortError')console.error('Share failed',e)}},'image/png')};
  // Related stories are optional; the main article must remain visible if this section is unavailable.
  try{
   const relatedResponse=await fetch('/.netlify/functions/render-public?mode=home',{cache:'no-store'});
   if(relatedResponse.ok){/* Homepage content is independent of the article render. */}
  }catch(relatedError){console.warn('Related stories unavailable:',relatedError)}
 }catch(e){console.error('CitySpot article load failed:',e);showError(e.message==='News request timed out'?'వార్త లోడ్ కావడానికి ఎక్కువ సమయం పడుతోంది. ఇంటర్నెట్ కనెక్షన్‌ను పరిశీలించి మళ్లీ ప్రయత్నించండి.':'వార్తను లోడ్ చేయలేకపోయాం. దయచేసి మళ్లీ ప్రయత్నించండి.')}
}
document.addEventListener('DOMContentLoaded',init);

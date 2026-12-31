const $=s=>document.querySelector(s);
function showError(msg){const el=$('#articleState');el.hidden=false;el.textContent=msg;$('#articleDetail').hidden=true}
function visitorKey(){let id=localStorage.getItem('cityspot-visitor-id');if(!id){id=crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);localStorage.setItem('cityspot-visitor-id',id)}return id}
async function recordArticleView(id,fallback){try{const r=await fetch('/.netlify/functions/count-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({newsId:id,visitorId:visitorKey()}),signal:AbortSignal.timeout(4000)});if(!r.ok)throw new Error('counter');const data=await r.json();return Number(data.views)||0}catch(e){return Math.max(0,Number(fallback)||0)}}
function setupShare(n){
 $('#shareArticle').onclick=()=>{if(typeof window.drawShare==='function')window.drawShare(n);$('#articleShareModal').classList.add('open')};
 $('#closeArticleShare').onclick=()=>$('#articleShareModal').classList.remove('open');
 $('#articleShareModal').addEventListener('click',e=>{if(e.target.id==='articleShareModal')e.currentTarget.classList.remove('open')});
 $('#downloadArticleShare').onclick=()=>{const c=$('#shareCanvas'),a=document.createElement('a');a.download='CitySpot-News.png';a.href=c.toDataURL('image/png');a.click()};
 $('#nativeArticleShare').onclick=async()=>{const url=location.href,text=String(n.title||'CitySpot News')+'\\n\\nCitySpot\\n'+url;if(!navigator.share){try{await navigator.clipboard.writeText(url);$('#nativeArticleShare').textContent='లింక్ కాపీ అయింది'}catch(e){}return}$('#shareCanvas').toBlob(async blob=>{try{const file=new File([blob],'CitySpot-News.png',{type:'image/png'});const data={title:n.title,text,files:[file]};if(!navigator.canShare||!navigator.canShare({files:[file]}))delete data.files;await navigator.share(data)}catch(e){if(e.name!=='AbortError')console.error(e)}},'image/png')};
}
async function init(){
 const pathMatch=location.pathname.match(/^\\/news\\/([A-Za-z0-9_-]+)\\/?$/);
 const id=new URLSearchParams(location.search).get('id')||pathMatch?.[1];
 if(!id||!/^[A-Za-z0-9_-]{5,150}$/.test(id)){showError('ఈ వార్త లింక్ సరైనది కాదు.');return}
 // Server-rendered /news/:id pages already contain the article. Do not fetch it again.
 const preTitle=$('#articleTitle')?.textContent?.trim();
 const preContent=$('#articleContent')?.textContent?.trim();
 if(preTitle && preContent && !$('#articleDetail').hidden){
   const image=$('#articleImage');
   const n={id,title:preTitle,content:preContent,category:$('#articleCategory')?.textContent?.trim()||'జిల్లా వార్తలు',imageUrl:image&&!image.hidden?image.src:'',views:0};
   const views=await recordArticleView(id,0);
   $('#articleMeta').textContent+=' • 👁 '+views.toLocaleString('en-IN')+' వీక్షణలు';
   setupShare(n);
   return;
 }
 try{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  let response;
  try{response=await fetch('/.netlify/functions/render-public?mode=article-data&id='+encodeURIComponent(id),{cache:'no-store',signal:controller.signal})}finally{clearTimeout(timer)}
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||'వార్తను పొందలేకపోయాం');
  const n={...data};n.views=await recordArticleView(id,n.views);
  document.title=n.title+' | CitySpot';
  const desc=document.querySelector('meta[name="description"]');if(desc)desc.content=n.content.slice(0,155);
  const canonical=document.querySelector('link[rel="canonical"]');if(canonical)canonical.href=location.href;
  const ogTitle=document.querySelector('meta[property="og:title"]');if(ogTitle)ogTitle.content=n.title;
  const ogDesc=document.querySelector('meta[property="og:description"]');if(ogDesc)ogDesc.content=n.content.slice(0,155);
  $('#articleTitle').textContent=n.title;$('#articleCategory').textContent=n.category||'జిల్లా వార్తలు';
  const d=n.createdAt?.seconds?new Date(n.createdAt.seconds*1000):null;
  $('#articleMeta').textContent=(d?d.toLocaleString('te-IN',{dateStyle:'medium',timeStyle:'short'}):'తాజా వార్త')+' • '+(n.location||'మహబూబాబాద్')+' • 👁 '+n.views.toLocaleString('en-IN')+' వీక్షణలు';
  $('#articleContent').textContent=n.content||'';
  if(n.imageUrl){$('#articleImage').src=n.imageUrl;$('#articleImage').alt=n.title;$('#articleImage').hidden=false;const og=document.querySelector('meta[property="og:image"]');if(og)og.content=n.imageUrl;n.imageData=n.imageUrl}
  $('#articleState').hidden=true;$('#articleDetail').hidden=false;setupShare(n);
 }catch(e){console.error('CitySpot article request failed:',e);showError(e.name==='AbortError'?'వార్త లోడ్ కావడానికి ఎక్కువ సమయం పడుతోంది. మళ్లీ ప్రయత్నించండి.':(e.message||'వార్తను లోడ్ చేయలేకపోయాం.'))}
}
document.addEventListener('DOMContentLoaded',init);

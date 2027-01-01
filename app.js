const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const firebaseConfig={apiKey:'AIzaSyD1OSuBIx13ZXlxfispoGNjm-E0yZiuIio',authDomain:'chat-fe97c.firebaseapp.com',databaseURL:'https://chat-fe97c-default-rtdb.firebaseio.com',projectId:'chat-fe97c',storageBucket:'chat-fe97c.firebasestorage.app',messagingSenderId:'577320453917',appId:'1:577320453917:web:9a9d34cc088d0053ad03f4',measurementId:'G-H09PJFVCTT'};
let auth=null,db=null,firebaseReady=false,currentNews=null,currentTitle='CitySpot News',newsCropper=null,croppedNewsImage=null,phoneConfirmation=null,phoneRecaptcha=null,reporterProfile=null;
const toast=m=>{const t=$('#toast');if(t){t.textContent=m;t.classList.add('show');clearTimeout(window.__toast);window.__toast=setTimeout(()=>t.classList.remove('show'),2600)}else console.log(m)};
function openModal(id){const e=$('#'+id);if(e)e.classList.add('open')}
function closeModal(e){const m=e.target.closest('.modal');if(m)m.classList.remove('open')}
function safe(s){return String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]))}
function dateValue(v){return v?.toDate?v.toDate():v?.seconds?new Date(v.seconds*1000):null}
function formatDate(v){const d=dateValue(v);return d?d.toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'ఇప్పుడే'}
function imageOf(n){return n?.imageData||n?.imageUrl||''}
function viewLabel(n){return '👁 '+Math.max(0,Number(n?.views)||0).toLocaleString('en-IN')+' views'}
function loadScript(src){return new Promise((ok,bad)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>bad(new Error('Firebase SDK failed'));document.head.appendChild(s)})}
async function getReporterControl(u){const byUid=await db.collection('reporterControls').doc(u.uid).get();if(byUid.exists)return byUid.data();const emailKey='email_'+encodeURIComponent(String(u.email||'').toLowerCase());if(u.email){const byEmail=await db.collection('reporterControls').doc(emailKey).get();if(byEmail.exists)return byEmail.data()}return {status:'active'}}
async function ensureReporterAccess(u){const c=await getReporterControl(u),s=c.status||'active';if(s==='hold')return {allowed:true,hold:true};if(s==='blocked'||s==='removed'){if(auth?.currentUser)await auth.signOut();$('#reporterDashboard')?.remove();$('#dashboardBtn')?.remove();toast('Reporter access is blocked. Contact admin.');return {allowed:false,hold:false}}return {allowed:true,hold:false}}
async function initFirebase(){try{await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js');await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js');if(!firebase.apps.length)firebase.initializeApp(firebaseConfig);auth=firebase.auth();db=firebase.firestore();await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);firebaseReady=true;auth.onAuthStateChanged(async u=>{if(u){try{const profileSnap=await db.collection('reporterProfiles').doc(u.uid).get();reporterProfile=profileSnap.exists?profileSnap.data():(reporterProfile||null);const a=await ensureReporterAccess(u);if(a.allowed){localStorage.setItem('mm-auth-state','signed-in');addDashboardButton(u)}}catch(e){console.error(e);await auth.signOut();toast('Account access verification failed.')}}else{reporterProfile=null;localStorage.removeItem('mm-auth-state');$('#dashboardBtn')?.remove()}});loadPublishedNews()}catch(e){console.error(e);toast('Firebase connection failed. Please refresh.')}}
function applyTheme(){document.body.classList.toggle('dark',localStorage.getItem('mm-dark')==='true');const b=$('#themeBtn');if(b)b.textContent=document.body.classList.contains('dark')?'☀️':'🌙'}
function setupUI(){const now=new Date();if($('#today'))$('#today').textContent=new Intl.DateTimeFormat('te-IN',{dateStyle:'full'}).format(now);if($('#year'))$('#year').textContent=now.getFullYear();applyTheme();$('#themeBtn')?.addEventListener('click',()=>{const dark=!document.body.classList.contains('dark');document.body.classList.toggle('dark',dark);localStorage.setItem('mm-dark',dark?'true':'false');applyTheme()});$('#menuBtn')?.addEventListener('click',()=>$('#navLinks')?.classList.toggle('open'));$$('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open')}));$$('[data-close]').forEach(b=>b.addEventListener('click',e=>e.target.closest('.modal')?.classList.remove('open')));$('#reporterBtn')?.addEventListener('click',()=>{if(auth?.currentUser)showReporterDashboard(auth.currentUser);else openModal('loginModal')});$('#reporterBtn2')?.addEventListener('click',()=>{if(auth?.currentUser)showReporterDashboard(auth.currentUser);else openModal('loginModal')});$('#loginBtn')?.addEventListener('click',sendReporterCode);$('#verifyOtpBtn')?.addEventListener('click',verifyReporterCode);$('#saveReporterDetailsBtn')?.addEventListener('click',saveReporterDetails);$('#searchBtn')?.addEventListener('click',searchNews);$('#notifyBtn')?.addEventListener('click',()=>{if(window.ManaPush?.enableNotifications)window.ManaPush.enableNotifications();else toast('Notifications are loading. Please try again.');});$('#copyLink')?.addEventListener('click',copyLink);$('#downloadShare')?.addEventListener('click',downloadShare);$('#nativeShare')?.addEventListener('click',nativeShare);bindStaticCards()}
function bindStaticCards(){$$('.nav a').forEach(a=>a.addEventListener('click',()=>$('#navLinks')?.classList.remove('open')))}
function openStaticArticle(title='మహబూబాబాద్ జిల్లా ప్రజలకు తాజా స్థానిక సమాచారం',content='మహబూబాబాద్ జిల్లాలో జరుగుతున్న ముఖ్యమైన పరిణామాలు, ప్రజలకు సంబంధించిన అంశాలు, స్థానిక కార్యక్రమాలు మరియు తాజా సమాచారాన్ని మన మహబూబాబాద్ మీ ముందుకు తీసుకువస్తోంది.'){currentNews={title,content,imageUrl:''};currentTitle=title;$('#modalTitle').textContent=title;const body=$('#modalBody');if(body)body.innerHTML='<p>'+safe(content)+'</p><div class="meta">CitySpot • మహబూబాబాద్</div>';openModal('articleModal')}
function normalizedPhone(v){let p=String(v||'').trim().replace(/[^0-9+]/g,'');if(p.startsWith('00'))p='+'+p.slice(2);if(/^[0-9]{10}$/.test(p))p='+91'+p;else if(/^91[0-9]{10}$/.test(p))p='+'+p;const digits=p.startsWith('+')?p.slice(1):'';if(!p.startsWith('+')||!/^[1-9][0-9]{7,14}$/.test(digits))throw new Error('Enter a valid mobile number with country code, e.g. +919876543210.');return p}
async function sendReporterCode(){if(!firebaseReady){toast('Firebase loading. Please wait.');return}const phoneField=$('#reporterPhone'),name=String($('#reporterName')?.value||'').trim(),email=String($('#reporterEmail')?.value||'').trim();let phone;try{phone=normalizedPhone(phoneField?.value)}catch(e){toast(e.message);return}if(name.length>0&&name.length<2){toast('Enter your full name.');return}if(email&&(!email.toLowerCase().endsWith('@gmail.com')||!email.split('@')[0])){toast('Enter a valid Gmail address.');return}try{const b=$('#loginBtn');b.disabled=true;b.textContent='Sending code…';if(phoneRecaptcha){try{phoneRecaptcha.clear()}catch(e){}phoneRecaptcha=null}phoneRecaptcha=new firebase.auth.RecaptchaVerifier('recaptcha-container',{size:'invisible'});await phoneRecaptcha.render();phoneConfirmation=await auth.signInWithPhoneNumber(phone,phoneRecaptcha);$('#otpPanel').hidden=false;$('#reporterOtp').focus();toast('Verification code sent to '+phone)}catch(e){console.error('Phone OTP send failed',e);toast(e.code==='auth/operation-not-allowed'?'Phone sign-in is not enabled in Firebase Console.':e.code==='auth/too-many-requests'?'Too many attempts. Try later.':e.message||'Could not send verification code.')}finally{const b=$('#loginBtn');if(b){b.disabled=false;b.textContent='Send verification code'}}}
async function saveReporterDetails(){const u=auth?.currentUser;if(!u){toast('Please verify your mobile number first.');return}const name=String($('#reporterName')?.value||'').trim(),email=String($('#reporterEmail')?.value||'').trim();if(name.length<2||name.length>45){toast('Enter your full name (2–45 characters).');return}if(!email.toLowerCase().endsWith('@gmail.com')||!email.split('@')[0]){toast('Enter a valid Gmail address.');return}const b=$('#saveReporterDetailsBtn');b.disabled=true;try{const profile={name,email,phone:u.phoneNumber||'',createdAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()};await db.collection('reporterProfiles').doc(u.uid).set(profile);reporterProfile=profile;const access=await ensureReporterAccess(u);if(!access.allowed)return;$('#profileCompletionPanel').hidden=true;$('#loginModal')?.classList.remove('open');toast('Reporter registration completed.');showReporterDashboard(u)}catch(e){console.error(e);toast(e.message||'Could not save reporter details.')}finally{b.disabled=false}}
async function verifyReporterCode(){if(!phoneConfirmation){toast('First request a verification code.');return}const code=String($('#reporterOtp')?.value||'').trim();if(!/^\\d{6}$/.test(code)){toast('Enter the 6-digit verification code.');return}const b=$('#verifyOtpBtn');b.disabled=true;try{const result=await phoneConfirmation.confirm(code),u=result.user;const ref=db.collection('reporterProfiles').doc(u.uid),snap=await ref.get();let profile;if(snap.exists){profile=snap.data();}else{const name=String($('#reporterName')?.value||'').trim(),email=String($('#reporterEmail')?.value||'').trim();if(name.length<2||!email){$('#otpPanel').hidden=true;$('#profileCompletionPanel').hidden=false;toast('OTP verified. Enter your name and Gmail to finish reporter registration.');return}profile={name,email,phone:u.phoneNumber||'',createdAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()};await ref.set(profile)}reporterProfile=profile;const access=await ensureReporterAccess(u);if(!access.allowed)return;$('#loginModal')?.classList.remove('open');$('#otpPanel').hidden=true;$('#reporterOtp').value='';phoneConfirmation=null;toast(access.hold?'Reporter account is on hold.':'Mobile number verified. Welcome to CitySpot.');showReporterDashboard(u)}catch(e){console.error('Phone OTP verification failed',e);toast(e.code==='auth/invalid-verification-code'?'Incorrect verification code.':e.code==='auth/code-expired'?'Code expired. Request a new code.':e.message||'Verification failed.')}finally{b.disabled=false}}
function addDashboardButton(u){const box=$('.header-actions');if(!box)return;let b=$('#dashboardBtn');if(!b){b=document.createElement('button');b.id='dashboardBtn';b.className='reporter-btn dashboard-header-btn';box.appendChild(b)}b.textContent='Reporter Dashboard';b.onclick=()=>showReporterDashboard(auth.currentUser)}
async function showReporterDashboard(u){if(!u){openModal('loginModal');return}const a=await ensureReporterAccess(u);if(!a.allowed)return;let m=$('#reporterDashboard');if(!m){m=document.createElement('div');m.id='reporterDashboard';m.className='modal open reporter-dashboard-modal';m.innerHTML=`<div class="modal-card reporter-dashboard-card"><button class="close" id="dashClose">×</button><div class="dashboard-head"><div><span class="eyebrow">REPORTER CENTER</span><h2>Reporter Dashboard</h2><p id="reporterIdentity" class="meta"></p></div><div class="dashboard-avatar">మ</div></div><div class="dashboard-stats"><div><strong id="statTotal">0</strong><span>Total</span></div><div><strong id="statPending">0</strong><span>Under Review</span></div><div><strong id="statPublished">0</strong><span>Published</span></div><div><strong id="statRejected">0</strong><span>Rejected</span></div></div><div class="dashboard-tabs"><button class="dash-tab active" data-tab="submitTab">+ Submit News</button><button class="dash-tab" data-tab="myNewsTab">My News</button><button class="dash-tab" data-tab="profileTab">Profile</button></div><section id="submitTab" class="dash-panel active"><div class="panel-title"><div><span class="eyebrow">NEWSROOM</span><h3>వార్త పంపండి</h3></div><span class="status-pill">● Online</span></div><form id="newsForm" class="reporter-form"><label>వార్త శీర్షిక<input id="newsTitle" required placeholder="వార్త శీర్షికను నమోదు చేయండి"></label><div class="form-two"><label>వర్గం<select id="newsCategory"><option>మహబూబాబాద్</option><option>తెలంగాణ</option><option>రాజకీయాలు</option><option>క్రైమ్</option><option>విద్య</option><option>ఉద్యోగాలు</option><option>క్రీడలు</option><option>ఈవెంట్స్</option></select></label><label>ప్రదేశం<input id="newsLocation" required placeholder="వార్త జరిగిన ప్రదేశం"></label></div><label>వార్త వివరాలు<textarea id="newsContent" required rows="8" placeholder="వార్త పూర్తి వివరాలను ఇక్కడ రాయండి..."></textarea></label><div class="translate-tools"><button class="ghost-btn translate-btn" type="button" id="translateTelugu">🌐 తెలుగులోకి ఆటో ట్రాన్స్‌లేట్</button><span id="translateStatus" class="meta" aria-live="polite">Englishలో రాసిన వార్తను తెలుగులోకి మార్చడానికి నొక్కండి.</span></div><label class="upload-box"><span>📷 News image</span><input id="newsImage" type="file" accept="image/jpeg,image/png,image/webp"><small>JPG / PNG / WebP • Max 2 MB. Image is compressed before Firestore.</small></label><div class="form-actions"><button class="reporter-btn" type="submit" id="submitNews">Submit for Approval →</button><button class="ghost-btn" type="button" id="clearNews">Clear</button></div><p id="uploadStatus" class="meta"></p></form></section><section id="myNewsTab" class="dash-panel"><div class="panel-title"><div><span class="eyebrow">MY STORIES</span><h3>నా వార్తలు</h3></div><button class="ghost-btn" id="refreshNews">↻ Refresh</button></div><div id="myNewsList" class="my-news-list"></div></section><section id="profileTab" class="dash-panel"><div class="panel-title"><div><span class="eyebrow">REPORTER PROFILE</span><h3>నా ప్రొఫైల్</h3></div></div><div class="profile-card"><div class="profile-avatar">మ</div><div><strong id="profileName"></strong><p id="profileEmail"></p><span class="verified-badge">✓ Firebase verified</span></div></div><label class="reporter-display-name">Public reporter name<input id="reporterPublicName" maxlength="45" placeholder="Name shown below your news"><small>This name will be visible to readers on your published stories.</small></label><button class="reporter-btn" id="saveReporterName" type="button">Save public name</button><p id="reporterNameStatus" class="meta" aria-live="polite"></p><div class="location-card"><span>📍</span><div><strong>Reporter Location</strong><p>Location is captured when you submit a story.</p></div></div><button class="ghost-btn" id="logoutBtn">Logout from Reporter Account</button></section></div>`;document.body.appendChild(m);setupReporterImageCrop();$('#dashClose').onclick=()=>m.remove();m.addEventListener('click',e=>{if(e.target===m)m.remove()});$$('.dash-tab').forEach(t=>t.onclick=()=>{const id=t.dataset.tab;$$('.dash-tab').forEach(x=>x.classList.remove('active'));t.classList.add('active');$$('.dash-panel').forEach(x=>x.classList.remove('active'));$('#'+id)?.classList.add('active')});$('#newsForm').onsubmit=submitNews;$('#translateTelugu').onclick=translateNewsToTelugu;$('#clearNews').onclick=()=>{$('#newsForm').reset();$('#translateStatus').textContent='';};$('#refreshNews').onclick=()=>loadReporterNews(u);$('#logoutBtn').onclick=async()=>{await auth.signOut();m.remove();toast('Logged out successfully')}}reporterProfile=reporterProfile||{};$('#reporterIdentity').textContent=(reporterProfile.name||u.displayName||'Reporter')+' • '+(reporterProfile.phone||u.phoneNumber||'');$('#profileName').textContent=reporterProfile.name||u.displayName||'Reporter';$('#profileEmail').textContent=reporterProfile.email||u.email||'';if(a.hold){if(!$('#holdNotice')){const n=document.createElement('p');n.id='holdNotice';n.textContent='Your reporter account is on hold. New news submissions are disabled.';$('#submitTab')?.prepend(n)}$('#newsForm')?.querySelectorAll('input,textarea,select,button').forEach(x=>x.disabled=true)}else{$('#holdNotice')?.remove();$('#newsForm')?.querySelectorAll('input,textarea,select,button').forEach(x=>x.disabled=false)}$('#reporterPublicName').value=reporterProfile.name||u.displayName||localStorage.getItem('cityspot-reporter-name-'+u.uid)||'Reporter';$('#saveReporterName').onclick=()=>saveReporterPublicName(u);loadReporterNews(u)}
async function saveReporterPublicName(u){
 const field=$('#reporterPublicName'),status=$('#reporterNameStatus'),button=$('#saveReporterName');
 const name=String(field?.value||'').trim();
 if(!name||name.length<2){toast('Please enter a name with at least 2 characters');return}
 if(name.length>45){toast('Name must be 45 characters or fewer');return}
 button.disabled=true;status.textContent='Saving public name...';
 try{
  await u.updateProfile({displayName:name});await db.collection('reporterProfiles').doc(u.uid).set({name,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});if(reporterProfile)reporterProfile.name=name;
  const snap=await db.collection('news').where('reporterUid','==',u.uid).get();
  const docs=snap.docs;
  for(let i=0;i<docs.length;i+=450){
   const batch=db.batch();docs.slice(i,i+450).forEach(doc=>batch.update(doc.ref,{reporterName:name}));await batch.commit();
  }
  localStorage.setItem('cityspot-reporter-name-'+u.uid,name);
  $('#profileName').textContent=name;$('#reporterIdentity').textContent=name+' • '+(u.email||'');
  status.textContent='Public name saved and updated on your existing stories.';toast('Reporter name updated successfully');
 }catch(error){console.error(error);status.textContent='Could not save public name.';toast(error.message||'Name update failed')}
 finally{button.disabled=false}
}

async function loadReporterNews(u){const list=$('#myNewsList');if(!list||!db)return;list.innerHTML='<div class="empty-state">వార్తలను లోడ్ చేస్తున్నాం...</div>';try{const s=await db.collection('news').where('reporterUid','==',u.uid).get(),rows=[];s.forEach(d=>rows.push({id:d.id,...d.data()}));rows.sort((a,b)=>(dateValue(b.createdAt)?.getTime()||0)-(dateValue(a.createdAt)?.getTime()||0));let p=0,pu=0,r=0;rows.forEach(n=>{if(n.rejected||n.status==='Rejected')r++;else if(n.published||n.status==='Published')pu++;else p++});$('#statTotal').textContent=rows.length;$('#statPending').textContent=p;$('#statPublished').textContent=pu;$('#statRejected').textContent=r;if(!rows.length){list.innerHTML='<div class="empty-state"><strong>ఇంకా వార్తలు లేవు</strong><p>మీ మొదటి వార్తను Submit News ద్వారా పంపండి.</p></div>';return}list.innerHTML=rows.map(n=>{const st=n.rejected||n.status==='Rejected'?'Rejected':n.published||n.status==='Published'?'Published':'Under Review';const img=imageOf(n);return `<article class="my-news-item"><div class="my-news-image">${img?`<img src="${img}" alt="">`:'NEWS'}</div><div class="my-news-body"><div class="my-news-top"><span class="tag">${safe(n.category||'News')}</span><span class="news-status ${st.toLowerCase().replace(' ','-')}">${st}</span></div><h4>${safe(n.title)}</h4><p>${safe((n.content||'').slice(0,150))}</p><div class="meta">${safe(n.location||'')} • ${formatDate(n.createdAt)}</div></div></article>`}).join('')}catch(e){console.error(e);list.innerHTML='<div class="empty-state">Firestore error. Check your Firestore rules.</div>'}}
function setupReporterImageCrop(){
  const input=$('#newsImage');if(!input||input.dataset.cropReady)return;input.dataset.cropReady='1';
  const modal=document.createElement('div');modal.id='reporterCropModal';modal.className='reporter-crop-modal';modal.innerHTML='<div class="reporter-crop-panel"><div class="reporter-crop-head"><div><span class="eyebrow">IMAGE EDITOR</span><h3>వార్త ఫోటోను సరిచేయండి</h3><p>ఫోటోను జరిపి, జూమ్ చేసి సరైన భాగాన్ని ఎంచుకోండి.</p></div><button type="button" class="reporter-crop-close" aria-label="Close">×</button></div><div class="reporter-crop-stage"><img id="reporterCropImage" alt="Crop news image"></div><div class="reporter-crop-actions"><button type="button" class="ghost-btn" id="cropCancel">Cancel</button><button type="button" class="primary-btn" id="cropApply">Use cropped image</button></div></div>';
  document.body.appendChild(modal);
  const image=$('#reporterCropImage'),close=()=>{modal.classList.remove('open');if(newsCropper){newsCropper.destroy();newsCropper=null;}};
  input.addEventListener('change',()=>{
    const file=input.files?.[0];if(!file)return;
    if(!/^image\/(jpeg|png|webp)$/.test(file.type)){toast('JPG, PNG లేదా WebP image మాత్రమే ఎంచుకోండి');input.value='';return;}
    const reader=new FileReader();reader.onload=()=>{image.src=reader.result;modal.classList.add('open');if(newsCropper)newsCropper.destroy();if(window.Cropper){newsCropper=new Cropper(image,{viewMode:1,dragMode:'move',aspectRatio:16/9,autoCropArea:.92,background:false,responsive:true,restore:false,checkOrientation:true, guides:true,center:true,highlight:true,zoomOnWheel:true,zoomOnTouch:true});}else{toast('Image crop tool load కాలేదు. మళ్లీ refresh చేయండి');close();}};reader.readAsDataURL(file);
  });
  $('#cropCancel').onclick=close;$('.reporter-crop-close').onclick=close;
  $('#cropApply').onclick=()=>{
    if(!newsCropper)return;
    const button=$('#cropApply');button.disabled=true;button.textContent='Preparing...';
    try{
      const canvas=newsCropper.getCroppedCanvas({width:1200,height:675,imageSmoothingEnabled:true,imageSmoothingQuality:'high'});
      canvas.toBlob(blob=>{
        if(blob){croppedNewsImage=new File([blob],'cityspot-news-cropped.jpg',{type:'image/jpeg'});let preview=$('#cropResultPreview');if(!preview){preview=document.createElement('div');preview.id='cropResultPreview';preview.className='crop-result-preview';input.closest('.upload-box')?.appendChild(preview);}preview.innerHTML='<img alt="Cropped news image preview"><span>✓ Cropped image ready</span><button type="button" id="editCropAgain" class="ghost-btn">Crop again</button>';preview.querySelector('img').src=URL.createObjectURL(blob);$('#editCropAgain').onclick=()=>{input.dispatchEvent(new Event('change'));};toast('Cropped image ready to upload');close();}
        else toast('Could not crop this image. Please try again.');
        button.disabled=false;button.textContent='Use cropped image';
      },'image/jpeg',.9);
    }catch(error){console.error(error);toast('Image crop failed');button.disabled=false;button.textContent='Use cropped image';}
  };
}

function compressImage(file){return new Promise((resolve,reject)=>{if(!file)return resolve('');if(file.size>2*1024*1024)return reject(new Error('Image must be below 2 MB'));if(!/^image\/(jpeg|png|webp)$/.test(file.type))return reject(new Error('Only JPG, PNG and WebP are allowed'));const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const scale=Math.min(1,1000/im.width),c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d',{alpha:false}).drawImage(im,0,0,c.width,c.height);let q=.72;const go=()=>c.toBlob(b=>{if(!b)return reject(new Error('Image compression failed'));if(b.size>700000&&q>.42){q-=.08;return go()}if(b.size>700000)return reject(new Error('Image is still too large; choose a smaller image'));const rr=new FileReader();rr.onload=()=>resolve(rr.result);rr.onerror=()=>reject(new Error('Image encoding failed'));rr.readAsDataURL(b)},'image/jpeg',q);go()};im.onerror=()=>reject(new Error('Invalid image'));im.src=r.result};r.onerror=()=>reject(new Error('Could not read image'));r.readAsDataURL(file)})}

async function translateChunkToTelugu(text){
  const response=await fetch('/.netlify/functions/translate-telugu',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({text})
  });
  let data={};
  try{data=await response.json()}catch(e){}
  if(!response.ok)throw new Error(data.error||'Translation service is temporarily unavailable.');
  if(!data.translated)throw new Error('Translation returned empty text.');
  return data.translated;
}
async function translateTextToTelugu(text){
  const chunks=[];
  let remaining=String(text||'').trim();
  while(remaining.length){
    if(remaining.length<=1600){chunks.push(remaining);break;}
    let cut=remaining.lastIndexOf(' ',1600);
    if(cut<700)cut=1600;
    chunks.push(remaining.slice(0,cut));
    remaining=remaining.slice(cut).trim();
  }
  const translated=[];
  for(const chunk of chunks)translated.push(await translateChunkToTelugu(chunk));
  return translated.join(' ');
}
async function translateNewsToTelugu(){
  const title=$('#newsTitle'),content=$('#newsContent'),button=$('#translateTelugu'),status=$('#translateStatus');
  if(!title?.value.trim()&&!content?.value.trim()){toast('ముందుగా వార్త శీర్షిక లేదా వివరాలు నమోదు చేయండి');return;}
  button.disabled=true;button.textContent='⏳ Translating...';status.textContent='వార్తను తెలుగులోకి మారుస్తున్నాం. దయచేసి వేచి ఉండండి...';
  try{
    if(title.value.trim())title.value=await translateTextToTelugu(title.value);
    if(content.value.trim())content.value=await translateTextToTelugu(content.value);
    status.textContent='✓ తెలుగు అనువాదం పూర్తయింది. ప్రచురించే ముందు అనువాదాన్ని ఒకసారి సరిచూడండి.';
    toast('వార్త తెలుగులోకి మార్చబడింది');
  }catch(error){
    console.error('Telugu translation failed:',error);
    status.textContent='అనువాదం సాధ్యపడలేదు. ఇంటర్నెట్ కనెక్షన్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.';
    toast('Translation failed. Please try again.');
  }finally{button.disabled=false;button.textContent='🌐 తెలుగులోకి ఆటో ట్రాన్స్‌లేట్';}
}

async function submitNews(e){e.preventDefault();const u=auth?.currentUser;if(!u){toast('Please login first');return}const access=await ensureReporterAccess(u);if(!access.allowed)return;if(access.hold){toast('Your reporter account is on hold. New submissions are disabled.');return}const b=$('#submitNews'),s=$('#uploadStatus');b.disabled=true;try{let img='';const f=croppedNewsImage||$('#newsImage').files?.[0];if(f){s.textContent='Compressing cropped image...';img=await compressImage(f)}s.textContent='Saving news to Firestore...';const loc=await new Promise(resolve=>{if(!navigator.geolocation)return resolve({permission:'unsupported'});navigator.geolocation.getCurrentPosition(p=>resolve({permission:'granted',latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy:Math.round(p.coords.accuracy)}),()=>resolve({permission:'denied'}),{timeout:7000,maximumAge:300000})});await db.collection('news').add({title:$('#newsTitle').value.trim(),content:$('#newsContent').value.trim(),category:$('#newsCategory').value,location:$('#newsLocation').value.trim(),imageData:img,imageUrl:'',published:false,rejected:false,status:'UnderReview',reporterUid:u.uid,reporterEmail:reporterProfile?.email||u.email||'',reporterPhone:u.phoneNumber||reporterProfile?.phone||'',reporterName:($('#reporterPublicName')?.value.trim()||reporterProfile?.name||u.displayName||'Reporter'),reporterLocation:loc,createdAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()});e.target.reset();croppedNewsImage=null;const cropPreview=$('#cropResultPreview');if(cropPreview)cropPreview.hidden=true;s.textContent='News sent for admin approval.';toast('వార్త Admin approval కోసం పంపబడింది');loadReporterNews(u)}catch(err){console.error(err);s.textContent='';toast(err.message||'News save failed')}finally{b.disabled=false}}
function safeNewsImage(value){
  const s=String(value||'');
  if(/^https:\/\/[^\s"'<>]+$/i.test(s))return s;
  if(/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(s))return s;
  return '';
}
function newsCardMarkup(n,compact=false){
  const img=safeNewsImage(imageOf(n)),title=safe(n.title||''),category=safe(n.category||'జిల్లా వార్తలు'),date=formatDate(n.createdAt),place=safe(n.location||'మహబూబాబాద్'),views=viewLabel(n);
  if(compact)return '<article class="mini-card news-card"><div class="mini-image" style="background-image:'+(img?"url('"+safe(img)+"')":'linear-gradient(135deg,#eee5d9,#d9c8b8)')+'"></div><div><span class="tag">'+category+'</span><h3>'+title+'</h3><div class="meta">'+date+' • '+place+' • '+views+'</div><a class="text-link" href="/news/'+encodeURIComponent(n.id)+'">పూర్తి వార్త →</a></div></article>';
  return '<article class="story news-card"><div class="story-image" style="background-image:'+(img?"url('"+safe(img)+"')":'linear-gradient(135deg,#eee5d9,#d9c8b8)')+'" role="img" aria-label="'+title+'"></div><div class="story-content"><span class="tag">'+category+'</span><h3>'+title+'</h3><p>'+safe((n.content||'').slice(0,220))+'</p><div class="meta">'+date+' • '+place+' • '+views+'</div><a class="text-link" href="/news/'+encodeURIComponent(n.id)+'">పూర్తి వార్త చదవండి →</a></div></article>';
}
function bindNewsCards(){}

function renderCategoryFeed(id,rows,emptyText){
  const el=$('#'+id);if(!el)return;
  const items=rows.slice(0,3),section=el.closest('.category-section');
  if(section)section.hidden=!items.length;
  el.hidden=!items.length;
  el.innerHTML=items.map(n=>newsCardMarkup(n,true)).join('');
  bindNewsCards(el,items);
}
function renderPublic(rows){
  const list=$('#newsList');
  if(list){
    const items=rows.slice(0,15);
    list.innerHTML=items.length?items.map(n=>newsCardMarkup(n,false)).join(''):'<div class="empty-state"><strong>ఇంకా వార్తలు ప్రచురించలేదు</strong><p>కొత్త కథనాలు ప్రచురించిన వెంటనే ఇక్కడ కనిపిస్తాయి.</p></div>';
    bindNewsCards(list,items);
  }
  const featured=rows.slice(1,4),featuredEl=$('#featuredList');
  if(featuredEl){featuredEl.hidden=!featured.length;featuredEl.innerHTML=featured.map(n=>newsCardMarkup(n,true)).join('');bindNewsCards(featuredEl,featured);}
  const picks=$('#sidebarPicks');
  if(picks){picks.innerHTML=rows.slice(0,5).map((n,i)=>'<button class="pick-link" type="button" data-pick="'+i+'"><span>'+(i+1)+'</span>'+safe(n.title||'')+'</button>').join('');const widget=picks.closest('.widget');if(widget)widget.hidden=!rows.length;}
  if(picks)picks.querySelectorAll('[data-pick]').forEach((b,i)=>b.addEventListener('click',()=>{if(rows[i]?.id)location.href='/news/'+encodeURIComponent(rows[i].id)}));
  const category=n=>String(n.category||'').trim().toLowerCase();
  renderCategoryFeed('politicsNews',rows.filter(n=>['రాజకీయాలు','politics'].includes(category(n))),'ఇంకా రాజకీయ వార్తలు ప్రచురించలేదు.');
  renderCategoryFeed('educationNews',rows.filter(n=>['విద్య','education'].includes(category(n))),'ఇంకా విద్యా వార్తలు ప్రచురించలేదు.');
  renderCategoryFeed('jobsNews',rows.filter(n=>['ఉద్యోగాలు','jobs','careers'].includes(category(n))),'ఇంకా ఉద్యోగ వార్తలు ప్రచురించలేదు.');
  renderCategoryFeed('districtNews',rows.filter(n=>['మహబూబాబాద్','జిల్లా','తెలంగాణ','district'].includes(category(n))),'ఇంకా జిల్లా వార్తలు ప్రచురించలేదు.');
}
function renderHero(n){
  const h=$('.lead-card');if(!h||!n)return;
  const img=safeNewsImage(imageOf(n)),im=h.querySelector('.hero-image');
  if(im){im.style.backgroundImage=img?'url("'+img+'")':'linear-gradient(135deg,#6f151b,#bd3439 58%,#e7a56d)';im.style.backgroundSize='cover';im.style.backgroundPosition='center'}
  h.querySelector('.tag').textContent=n.category||'మహబూబాబాద్';
  h.querySelector('h2').textContent=n.title||'';
  h.querySelector('p').textContent=(n.content||'').slice(0,240);
  h.querySelector('.meta').textContent=formatDate(n.createdAt)+' • '+(n.location||'మహబూబాబాద్')+' • '+viewLabel(n);
  const openLink=h.querySelector('[data-open]');if(openLink){openLink.href='/news/'+encodeURIComponent(n.id||'');openLink.onclick=null;}
  h.querySelector('[data-share]').onclick=()=>{currentNews=n;currentTitle=n.title||currentTitle;drawShare(n);openModal('shareModal')};
}
async function loadPublishedNews(){
  if(!db)return;
  try{
    const s=await db.collection('news').where('published','==',true).get(),rows=[];
    s.forEach(d=>rows.push({id:d.id,...d.data()}));
    rows.sort((a,b)=>(dateValue(b.createdAt)?.getTime()||0)-(dateValue(a.createdAt)?.getTime()||0));
    renderPublic(rows);
    if(rows.length)renderHero(rows[0]);
    else{
      const h=$('.lead-card');
      if(h){h.querySelector('h2').textContent='మహబూబాబాద్ తాజా వార్తలు';h.querySelector('p').textContent='మా బృందం పరిశీలించి ప్రచురించిన వార్తలు త్వరలో ఇక్కడ కనిపిస్తాయి.';h.querySelector('.hero-image').style.backgroundImage='linear-gradient(135deg,#6f151b,#bd3439 58%,#e7a56d)';h.querySelector('[data-open]').removeAttribute('href');h.querySelector('[data-open]').onclick=null;h.querySelector('[data-share]').disabled=true}
    }
  }catch(e){console.error('Published news:',e);const list=$('#newsList');if(list)list.innerHTML='<div class="empty-state">వార్తలను లోడ్ చేయలేకపోయాం. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.</div>'}
}
function openFirestoreArticle(n){currentNews=n;currentTitle=n.title||'CitySpot News';$('#modalTitle').textContent=n.title||'';const body=$('#modalBody');if(body){const img=imageOf(n);body.innerHTML=(img?`<img src="${img}" style="width:100%;max-height:420px;object-fit:cover;border-radius:16px" alt="">`:'')+`<p>${safe(n.content||'')}</p><div class="meta">${safe(n.location||'Mahabubabad')} • ${formatDate(n.createdAt)} • ${safe(n.reporterName||'Reporter')}</div>`}openModal('articleModal')}
function searchNews(){const q=prompt('ఏ వార్త వెతకాలి?');if(!q)return;let n=0;$$('.news-card').forEach(c=>{const ok=c.innerText.toLowerCase().includes(q.toLowerCase());c.style.display=ok?'':'none';if(ok)n++});toast(n+' వార్తలు కనిపించాయి')}
function enableNotifications(){if(!('Notification'in window)){toast('Browser notifications are not supported');return}Notification.requestPermission().then(p=>toast(p==='granted'?'Notifications enabled':'Permission not granted'))}
function drawShare(n){const c=$('#shareCanvas');if(!c)return;const x=c.getContext('2d');x.fillStyle='#f8f5ec';x.fillRect(0,0,c.width,c.height);x.fillStyle='#171717';x.fillRect(0,0,c.width,110);x.fillStyle='#fff';x.font='800 30px Arial';x.fillText('CITYSPOT',55,70);x.fillStyle='#b91c1c';x.fillRect(55,145,140,8);x.fillStyle='#171717';x.font='800 58px Georgia';wrap(x,n.title||currentTitle,55,245,970,72,4);const img=imageOf(n);if(img){const im=new Image();im.onload=()=>{x.drawImage(im,55,560,970,350);shareText(x,n)};im.onerror=()=>shareText(x,n);im.src=img}else shareText(x,n)}
function shareText(x,n){x.fillStyle='#222';x.font='400 28px Arial';wrap(x,n.content||'మహబూబాబాద్ తాజా వార్తలు',55,990,970,42,6);x.fillStyle='#777';x.font='22px Arial';x.fillText('CitySpot • '+new Date().toLocaleDateString('en-IN'),55,1280);x.fillText(location.href,55,1320)}
function wrap(x,t,px,py,max,lh,lines){const words=String(t).split(/\s+/),out=[];let line='';for(const w of words){const test=line?line+' '+w:w;if(x.measureText(test).width>max&&line){out.push(line);line=w;if(out.length===lines)break}else line=test}if(line&&out.length<lines)out.push(line);out.forEach((v,i)=>x.fillText(v,px,py+i*lh))}
function downloadShare(){const c=$('#shareCanvas');if(!c)return;const a=document.createElement('a');a.download='CitySpot-News.png';a.href=c.toDataURL('image/png');a.click()}
async function nativeShare(){const c=$('#shareCanvas');if(!c)return;if(!navigator.share){return copyLink()}const url=currentNews?.id?location.origin+'/news/'+encodeURIComponent(currentNews.id):location.href;c.toBlob(async b=>{try{const file=new File([b],'CitySpot-News.png',{type:'image/png'});const shareCaption=String(currentNews?.title||currentTitle||'CitySpot News')+'\n\nCitySpot\n'+url;const data={title:String(currentNews?.title||currentTitle||'CitySpot News'),text:shareCaption,files:[file]};if(navigator.canShare&&!navigator.canShare({files:[file]})){delete data.files}await navigator.share(data)}catch(e){if(e.name!=='AbortError')console.error('Share failed',e)}},'image/png')}
async function copyLink(){try{await navigator.clipboard.writeText(location.href);toast('News link copied')}catch(e){toast('Copy failed')}}
window.addEventListener('error',e=>console.error('CitySpot error:',e.error||e.message));
document.addEventListener('DOMContentLoaded',()=>{setupUI();initFirebase()});

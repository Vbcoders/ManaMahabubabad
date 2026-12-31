/* CitySpot — admin push composer */
(function(){
  const esc=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
  const imageOf=n=>n?.imageData||n?.imageUrl||'';
  let current=null;
  const css=document.createElement('style');css.textContent=`.push-news{background:#7f1d1d!important;color:#fff!important;border:0!important;padding:10px 14px!important;border-radius:9px!important;cursor:pointer!important;font-weight:800!important}.push-overlay{position:fixed;inset:0;z-index:9999;background:#000b;display:grid;place-items:center;padding:16px}.push-modal{width:min(650px,100%);max-height:94vh;overflow:auto;padding:28px;background:var(--card,#fff);border:1px solid var(--line,#ddd);border-radius:20px;box-shadow:0 25px 90px #0008;position:relative}.push-modal h2{font-family:'Playfair Display',serif;font-size:30px;margin:4px 0}.push-modal label{display:block;font-size:12px;font-weight:800;margin:14px 0}.push-modal input,.push-modal textarea{display:block;width:100%;margin-top:6px;padding:12px;border:1px solid var(--line,#ddd);border-radius:10px;background:var(--card,#fff);color:var(--ink,#171717)}.push-close{position:absolute;right:13px;top:9px;border:0;background:transparent;color:var(--muted,#777);font-size:30px}.push-kicker{color:#b91c1c;font-size:11px;font-weight:900;letter-spacing:1.4px}.push-upload{display:block!important;width:100%;padding:12px;border:1px dashed var(--line,#bbb);border-radius:10px;background:var(--soft,#f4f1ea);color:var(--ink,#171717)}.push-preview{display:grid;grid-template-columns:150px 1fr;gap:16px;padding:14px;border:1px solid var(--line,#ddd);border-radius:14px;background:var(--soft,#f4f1ea);margin-top:15px}.push-preview-image{height:150px;border-radius:10px;background:#ddd;display:grid;place-items:center;overflow:hidden;font-weight:900;color:#777}.push-preview-image img{width:100%;height:100%;object-fit:cover}.push-preview h3{font-family:'Playfair Display',serif;font-size:20px;line-height:1.25;margin:5px 0}.push-preview p{color:var(--muted,#777);font-size:12px;line-height:1.5}.push-meta{color:var(--muted,#777);font-size:11px;margin-top:9px}.push-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:18px}.push-send{background:#b91c1c!important;color:#fff!important}.push-send:disabled{opacity:.6}@media(max-width:600px){.push-modal{padding:20px}.push-preview{grid-template-columns:1fr}.push-preview-image{height:190px}.push-actions{flex-direction:column-reverse}.push-actions button{width:100%}}`;document.head.appendChild(css);
  function addButtons(){
    document.querySelectorAll('#newsList .news-item').forEach(item=>{
      const status=item.querySelector('.status.published');
      if(!status||item.querySelector('[data-push-news]'))return;
      const id=item.querySelector('[data-action][data-id]')?.dataset?.id;
      if(!id)return;
      const actions=item.querySelector('.actions');
      if(!actions)return;
      const b=document.createElement('button');
      b.type='button';b.className='push-news';b.dataset.pushNews=id;b.textContent='🔔 Push Notification';
      actions.appendChild(b);
    });
  }
  async function openComposer(id){
    if(typeof db==='undefined'||!db){alert('Admin Firebase is still loading.');return}
    try{const snap=await db.collection('news').doc(id).get();if(!snap.exists){alert('News not found.');return}current={id,snap,...snap.data()};let modal=document.querySelector('#pushComposer');if(!modal){modal=document.createElement('div');modal.id='pushComposer';modal.className='push-overlay';modal.innerHTML=`<div class="push-modal card"><button class="push-close" type="button">×</button><div class="push-kicker">BREAKING NEWS ALERT</div><h2>Push News Notification</h2><p class="meta">Select a published story, edit the notification heading and message, preview the news image and send it to subscribed readers.</p><label>Notification Heading<input id="pushHeading" maxlength="90" placeholder="Short news headline (max 90 characters)"></label><label>Short Notification Message<textarea id="pushBody" rows="2" maxlength="115" placeholder="One-line summary (max 115 characters)"></textarea></label><label>Notification Image <span style="color:#15803d">• Automatic</span><input class="push-upload" id="pushImageFile" type="file" accept="image/jpeg,image/png,image/webp"><small id="pushImageHelp" style="display:block;color:var(--muted,#777);font-weight:400;margin-top:5px">CitySpot uses a compact headline and short summary, with this news photo shown as the notification image where Android supports it. Upload a different image to override it.</small></label><div class="push-preview"><div class="push-preview-image" id="pushImagePreview">NEWS</div><div><span class="tag">CitySpot</span><h3 id="pushPreviewTitle"></h3><p id="pushPreviewBody"></p></div></div><div class="push-meta" id="pushNewsMeta"></div><div class="push-actions"><button class="btn ghost" id="pushCancel" type="button">Cancel</button><button class="btn push-send" id="pushSend" type="button">🔔 Send Notification</button></div><div id="pushStatus" class="message"></div></div>`;document.body.appendChild(modal);modal.querySelector('.push-close').onclick=()=>modal.remove();modal.querySelector('#pushCancel').onclick=()=>modal.remove();modal.addEventListener('click',e=>{if(e.target===modal)modal.remove()});modal.querySelector('#pushHeading').addEventListener('input',syncPreview);modal.querySelector('#pushBody').addEventListener('input',syncPreview);modal.querySelector('#pushImageFile').addEventListener('change',previewUpload);modal.querySelector('#pushSend').onclick=send}
      modal.style.display='grid';const heading=modal.querySelector('#pushHeading'),body=modal.querySelector('#pushBody');heading.value=(current.title||'').trim().slice(0,90);body.value=(current.content||'').replace(/\s+/g,' ').trim().slice(0,115)||'పూర్తి వార్త చదవడానికి నోటిఫికేషన్‌ను ట్యాప్ చేయండి.';const image=imageOf(current),preview=modal.querySelector('#pushImagePreview');preview.innerHTML=image?`<img src="${esc(image)}" alt="News image">`:'<span>NO NEWS IMAGE</span>';modal.querySelector('#pushImageFile').value='';modal.querySelector('#pushNewsMeta').textContent=(current.category||'News')+' • '+(current.location||'మహబూబాబాద్');syncPreview();
    }catch(e){console.error(e);alert('Could not open notification composer: '+(e.message||'Firestore error'))}
  }
  function previewUpload(){const m=document.querySelector('#pushComposer'),file=m?.querySelector('#pushImageFile')?.files?.[0];if(!m)return;const preview=m.querySelector('#pushImagePreview');if(!file){const image=imageOf(current);preview.innerHTML=image?`<img src="${esc(image)}" alt="News image">`:'<span>NO NEWS IMAGE</span>';m.querySelector('#pushImageHelp').textContent='The published news image will be used automatically. Upload another image only to override it.';return}if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){m.querySelector('#pushImageHelp').textContent='Choose JPG, PNG or WebP under 10 MB.';m.querySelector('#pushImageFile').value='';preview.innerHTML='<span>INVALID IMAGE</span>';return}preview.innerHTML='';const img=document.createElement('img');img.src=URL.createObjectURL(file);preview.appendChild(img);m.querySelector('#pushImageHelp').textContent=file.name+' • '+(file.size/1024/1024).toFixed(2)+' MB';}
  function syncPreview(){const m=document.querySelector('#pushComposer');if(!m)return;m.querySelector('#pushPreviewTitle').textContent=m.querySelector('#pushHeading').value;m.querySelector('#pushPreviewBody').textContent=m.querySelector('#pushBody').value}
  async function send(){
    const m=document.querySelector('#pushComposer');if(!m||!current)return;
    const button=m.querySelector('#pushSend'),status=m.querySelector('#pushStatus');
    const title=m.querySelector('#pushHeading').value.trim().slice(0,90),body=m.querySelector('#pushBody').value.trim().replace(/\s+/g,' ').slice(0,115);
    const file=m.querySelector('#pushImageFile')?.files?.[0];
    if(file&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)){status.className='message bad';status.textContent='Choose JPG, PNG or WebP under 10 MB.';return}
    if(!title||!body){status.className='message bad';status.textContent='Notification heading and message are required.';return}
    if(!auth?.currentUser){status.className='message bad';status.textContent='Please sign in again.';return}
    button.disabled=true;button.textContent='Sending…';
    try{
      const token=await auth.currentUser.getIdToken(true);let uploadedImageUrl='';
      if(file){
        status.textContent='Uploading your custom notification image…';
        const form=new FormData();form.append('image',file);form.append('newsId',current.id);
        const up=await fetch('/.netlify/functions/upload-notification-image',{method:'POST',headers:{'Authorization':'Bearer '+token},body:form});
        const upResult=await up.json().catch(()=>({}));
        if(!up.ok)throw Error(upResult.error||('Image upload failed ('+up.status+')'));
        uploadedImageUrl=upResult.imageUrl||'';if(!uploadedImageUrl)throw Error('Image upload did not return a public image URL.');
      }else{status.textContent='Using the published news image…'}
      status.textContent='Sending notification…';
      const response=await fetch('/.netlify/functions/send-notification',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({newsId:current.id,title,body,imageUrl:uploadedImageUrl,url:location.origin+'/?news='+encodeURIComponent(current.id)})});
      const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||('Server error '+response.status));
      status.className='message good';status.textContent='Sent to '+(result.successCount||0)+' device(s).'+(result.failureCount?' '+result.failureCount+' failed.':'');
      button.textContent='✓ Sent';setTimeout(()=>m.remove(),1600);
    }catch(e){console.error(e);status.className='message bad';status.textContent='Send failed: '+e.message;button.disabled=false;button.textContent='🔔 Send Notification'}
  }
  function init(){
    const list=document.querySelector('#newsList');
    if(list)new MutationObserver(addButtons).observe(list,{childList:true,subtree:true});
    addButtons();
    document.addEventListener('click',e=>{const b=e.target.closest('[data-push-news]');if(b)openComposer(b.dataset.pushNews)});
    setTimeout(addButtons,500);setTimeout(addButtons,1500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

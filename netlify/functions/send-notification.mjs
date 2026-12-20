import admin from 'firebase-admin';
import {randomUUID} from 'node:crypto';

const siteUrl=process.env.SITE_URL||'https://mahabubabad.netlify.app';
const supabaseUrl=process.env.SUPABASE_URL||'https://gpfrxtlmweecxqqeozne.supabase.co';
const bucket='news-notification-images';
const headers={'Access-Control-Allow-Origin':siteUrl,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json'};
const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
function getAdmin(){
  const raw=process.env.FIREBASE_SERVICE_ACCOUNT;
  if(!raw)throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured in Netlify');
  if(!admin.apps.length){let key;try{key=JSON.parse(raw)}catch{throw new Error('FIREBASE_SERVICE_ACCOUNT must contain the complete service-account JSON')}admin.initializeApp({credential:admin.credential.cert(key)});}
  return admin;
}
function parseNewsImage(dataUrl){
  const match=String(dataUrl||'').match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if(!match)return null;
  const type=match[1].toLowerCase(),bytes=Buffer.from(match[2],'base64');
  const valid=type==='image/jpeg'?bytes.length>3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff:
    type==='image/png'?bytes.length>8&&bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47:
    bytes.length>12&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
  if(!valid||bytes.length>5*1024*1024)return null;
  return {type,bytes,ext:type==='image/jpeg'?'jpg':type==='image/png'?'png':'webp'};
}
async function storeNewsImage(dataUrl,newsId,secret){
  const parsed=parseNewsImage(dataUrl);
  if(!parsed)throw new Error('The published story image is not a usable JPG, PNG or WebP. Upload a custom notification image instead.');
  const path='news/'+newsId+'/auto-'+Date.now()+'-'+randomUUID()+'.'+parsed.ext;
  const endpoint=supabaseUrl.replace(/\/$/,'')+'/storage/v1/object/'+bucket+'/'+path.split('/').map(encodeURIComponent).join('/');
  const uploaded=await fetch(endpoint,{method:'POST',headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':parsed.type,'x-upsert':'false'},body:parsed.bytes});
  if(!uploaded.ok){const detail=await uploaded.text();console.error('Supabase news-image upload error:',uploaded.status,detail);throw new Error('Could not prepare the news image for push notifications. Check Supabase Storage settings.');}
  return supabaseUrl.replace(/\/$/,'')+'/storage/v1/object/public/'+bucket+'/'+path.split('/').map(encodeURIComponent).join('/');
}
export default async request=>{
  if(request.method==='OPTIONS')return new Response('',{status:204,headers});
  if(request.method!=='POST')return reply(405,{error:'Method not allowed'});
  try{
    const a=getAdmin(),authHeader=request.headers.get('authorization')||'';
    if(!authHeader.startsWith('Bearer '))return reply(401,{error:'Admin login required'});
    const user=await a.auth().verifyIdToken(authHeader.slice(7));
    const allowed=(process.env.PUSH_ADMIN_EMAIL||'vikasvikas3339@gmail.com').toLowerCase();
    if((user.email||'').toLowerCase()!==allowed)return reply(403,{error:'This account is not allowed to send notifications'});
    const input=await request.json(),newsId=String(input.newsId||'').trim(),title=String(input.title||'').trim().slice(0,120),body=String(input.body||'').trim().slice(0,180);
    if(!/^[A-Za-z0-9_-]{1,120}$/.test(newsId))return reply(400,{error:'A valid news story is required'});
    if(!title||!body)return reply(400,{error:'Notification title and message are required'});
    const db=a.firestore();let imageUrl=String(input.imageUrl||'').trim();
    if(imageUrl){
      let image;try{image=new URL(imageUrl)}catch{return reply(400,{error:'Notification image URL is invalid'})}
      if(image.protocol!=='https:'||image.origin!==new URL(supabaseUrl).origin||!image.pathname.startsWith('/storage/v1/object/public/'+bucket+'/admin/'))return reply(400,{error:'Custom image must be uploaded using the admin image uploader'});
    }else{
      const story=await db.collection('news').doc(newsId).get();
      if(!story.exists)return reply(404,{error:'News story not found'});
      const news=story.data()||{},secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
      if(!secret)return reply(500,{error:'SUPABASE_SERVICE_ROLE_KEY is missing in Netlify environment variables'});
      if(String(news.imageData||'').startsWith('data:image/'))imageUrl=await storeNewsImage(news.imageData,newsId,secret);
      else if(/^https:\/\//i.test(String(news.imageUrl||'')))imageUrl=String(news.imageUrl).trim();
      else return reply(400,{error:'This news story has no usable image. Upload a custom notification image to continue.'});
    }
    const base=new URL(siteUrl),target=new URL(input.url||'/',base);
    if(target.protocol!=='https:'||target.origin!==base.origin)return reply(400,{error:'Notification URL must belong to this website'});
    const snap=await db.collection('notificationTokens').get(),docs=snap.docs.filter(d=>typeof d.get('token')==='string'&&d.get('token').length>20);
    if(!docs.length)return reply(200,{successCount:0,failureCount:0,message:'No subscribed devices yet'});
    let successCount=0,failureCount=0;const invalid=[];
    for(let i=0;i<docs.length;i+=500){
      const batch=docs.slice(i,i+500),tokens=batch.map(d=>d.get('token'));
      const result=await a.messaging().sendEachForMulticast({tokens,notification:{title,body,image:imageUrl},data:{title,body,url:target.toString(),newsId},webpush:{fcmOptions:{link:target.toString()},notification:{icon:base.origin+'/notification-icon.svg',image:imageUrl}}});
      successCount+=result.successCount;failureCount+=result.failureCount;
      result.responses.forEach((r,j)=>{if(!r.success&&['messaging/registration-token-not-registered','messaging/invalid-registration-token'].includes(r.error?.code))invalid.push(batch[j].ref)});
    }
    if(invalid.length){const batch=db.batch();invalid.forEach(ref=>batch.delete(ref));await batch.commit()}
    await db.collection('pushNotifications').add({newsId,title,body,imageUrl,url:target.toString(),createdAt:admin.firestore.FieldValue.serverTimestamp(),createdBy:user.email,status:'Sent',successCount,failureCount});
    return reply(200,{successCount,failureCount,imageSource:input.imageUrl?'custom':'news'});
  }catch(error){console.error('send-notification:',error);return reply(500,{error:error.message||'Notification send failed'})}
};

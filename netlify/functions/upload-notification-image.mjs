import admin from 'firebase-admin';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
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
function extension(type){return type==='image/jpeg'?'jpg':type==='image/png'?'png':type==='image/webp'?'webp':null}
function validImage(bytes,type){
  if(type==='image/jpeg')return bytes.length>3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
  if(type==='image/png')return bytes.length>8&&bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47;
  if(type==='image/webp')return bytes.length>12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
  return false;
}
export default async request=>{
  if(request.method==='OPTIONS')return new Response('',{status:204,headers});
  if(request.method!=='POST')return reply(405,{error:'Method not allowed'});
  try{
    const a=getAdmin(),authHeader=request.headers.get('authorization')||'';
    if(!authHeader.startsWith('Bearer '))return reply(401,{error:'Admin login required'});
    const user=await a.auth().verifyIdToken(authHeader.slice(7));
    const allowed=(process.env.PUSH_ADMIN_EMAIL||'vikasvikas3339@gmail.com').toLowerCase();
    if((user.email||'').toLowerCase()!==allowed)return reply(403,{error:'This account is not allowed to upload notification images'});
    const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
    if(!secret)return reply(500,{error:'SUPABASE_SERVICE_ROLE_KEY is missing in Netlify environment variables'});
    const form=await request.formData(),file=form.get('image'),newsId=String(form.get('newsId')||'');
    if(!file||typeof file.arrayBuffer!=='function')return reply(400,{error:'Select a news image before sending'});
    if(!/^[A-Za-z0-9_-]{1,120}$/.test(newsId))return reply(400,{error:'Invalid news ID'});
    if(file.size<1||file.size>10*1024*1024)return reply(400,{error:'Image must be smaller than 10 MB'});
    const type=file.type||'',ext=extension(type);
    if(!ext)return reply(400,{error:'Only JPG, PNG and WebP images are allowed'});
    const bytes=Buffer.from(await file.arrayBuffer());
    if(!validImage(bytes,type))return reply(400,{error:'The selected file is not a valid '+type+' image'});
    const meta=await sharp(bytes,{limitInputPixels:40000000}).metadata();
    if(!['jpeg','png','webp'].includes(meta.format)||!meta.width||!meta.height)return reply(400,{error:'The selected file is not a valid supported image'});
    let compressed=await sharp(bytes,{limitInputPixels:40000000}).rotate().resize({width:1200,height:1200,fit:'inside',withoutEnlargement:true}).jpeg({quality:72,mozjpeg:true,progressive:true}).toBuffer();
    for(const quality of [62,52,42]){
      if(compressed.length<=300*1024)break;
      compressed=await sharp(bytes,{limitInputPixels:40000000}).rotate().resize({width:1000,height:1000,fit:'inside',withoutEnlargement:true}).jpeg({quality,mozjpeg:true,progressive:true}).toBuffer();
    }
    if(compressed.length>450*1024)return reply(400,{error:'Could not compress this image enough for push notifications. Please choose another image.'});
    const objectPath='admin/'+newsId+'/'+Date.now()+'-'+randomUUID()+'.jpg';
    const endpoint=supabaseUrl.replace(/\\/$/,'')+'/storage/v1/object/'+bucket+'/'+objectPath.split('/').map(encodeURIComponent).join('/');
    const uploaded=await fetch(endpoint,{method:'POST',headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'image/jpeg','x-upsert':'false'},body:compressed});
    if(!uploaded.ok){const detail=await uploaded.text();console.error('Supabase Storage upload error:',uploaded.status,detail);return reply(502,{error:'Supabase compressed image upload failed. Check the Supabase secret key and bucket settings.'})}
    const imageUrl=supabaseUrl.replace(/\\/$/,'')+'/storage/v1/object/public/'+bucket+'/'+objectPath.split('/').map(encodeURIComponent).join('/');
    return reply(200,{imageUrl,compressedBytes:compressed.length,format:'jpeg'});
    return reply(200,{imageUrl});
  }catch(error){console.error('upload-notification-image:',error);return reply(500,{error:error.message||'Image upload failed'})}
};

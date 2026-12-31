import admin from 'firebase-admin';
import {createHash} from 'node:crypto';

const siteUrl=process.env.SITE_URL||'https://mahabubabad.netlify.app';
const headers={'Access-Control-Allow-Origin':siteUrl,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json'};
const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
function getAdmin(){
  const raw=process.env.FIREBASE_SERVICE_ACCOUNT;
  if(!raw)throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured in Netlify');
  if(!admin.apps.length)admin.initializeApp({credential:admin.credential.cert(JSON.parse(raw))});
  return admin;
}
export default async request=>{
  if(request.method==='OPTIONS')return new Response('',{status:204,headers});
  if(request.method!=='POST')return reply(405,{error:'Method not allowed'});
  try{
    const {newsId,visitorId}=await request.json();
    if(typeof newsId!=='string'||!/^[A-Za-z0-9_-]{5,150}$/.test(newsId))return reply(400,{error:'Invalid news ID'});
    if(typeof visitorId!=='string'||visitorId.length<16||visitorId.length>100)return reply(400,{error:'Invalid visitor ID'});
    const a=getAdmin(),db=a.firestore(),storyRef=db.collection('news').doc(newsId);
    const day=new Date().toISOString().slice(0,10);
    const digest=createHash('sha256').update(newsId+'|'+visitorId+'|'+day).digest('hex');
    const eventRef=db.collection('newsViewEvents').doc(digest);
    const result=await db.runTransaction(async tx=>{
      const [story,event]=await Promise.all([tx.get(storyRef),tx.get(eventRef)]);
      if(!story.exists||story.get('published')!==true)throw new Error('Published news not found');
      const current=Math.max(0,Number(story.get('views')||0));
      if(event.exists)return {views:current,counted:false};
      tx.create(eventRef,{newsId,createdAt:admin.firestore.FieldValue.serverTimestamp()});
      tx.update(storyRef,{views:admin.firestore.FieldValue.increment(1)});
      return {views:current+1,counted:true};
    });
    return reply(200,{success:true,views:result.views,counted:result.counted});
  }catch(error){
    console.error('count-view:',error);
    return reply(error.message==='Published news not found'?404:500,{error:error.message||'Could not count view'});
  }
};

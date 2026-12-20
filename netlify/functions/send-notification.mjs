import admin from 'firebase-admin';
const siteUrl = process.env.SITE_URL || 'https://mahabubabad.netlify.app';
const headers = {'Access-Control-Allow-Origin':siteUrl,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json'};
const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
function getAdmin(){
  const raw=process.env.FIREBASE_SERVICE_ACCOUNT;
  if(!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured in Netlify');
  if(!admin.apps.length){
    let key;
    try{key=JSON.parse(raw)}catch{throw new Error('FIREBASE_SERVICE_ACCOUNT must contain the complete service-account JSON')}
    admin.initializeApp({credential:admin.credential.cert(key)});
  }
  return admin;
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
    const input=await request.json(),title=String(input.title||'').trim().slice(0,120),body=String(input.body||'').trim().slice(0,180);
    if(!title||!body)return reply(400,{error:'Notification title and message are required'});
    const base=new URL(siteUrl),target=new URL(input.url||'/',base);
    if(target.protocol!=='https:'||target.origin!==base.origin)return reply(400,{error:'Notification URL must belong to this website'});
    const db=a.firestore(),snap=await db.collection('notificationTokens').get();
    const docs=snap.docs.filter(d=>typeof d.get('token')==='string'&&d.get('token').length>20);
    if(!docs.length)return reply(200,{successCount:0,failureCount:0,message:'No subscribed devices yet'});
    let successCount=0,failureCount=0;const invalid=[];
    for(let i=0;i<docs.length;i+=500){
      const batch=docs.slice(i,i+500),tokens=batch.map(d=>d.get('token'));
      const result=await a.messaging().sendEachForMulticast({tokens,notification:{title,body},data:{title,body,url:target.toString(),newsId:String(input.newsId||'')},webpush:{fcmOptions:{link:target.toString()},notification:{icon:base.origin+'/notification-icon.svg'}}});
      successCount+=result.successCount;failureCount+=result.failureCount;
      result.responses.forEach((r,j)=>{if(!r.success&&['messaging/registration-token-not-registered','messaging/invalid-registration-token'].includes(r.error?.code))invalid.push(batch[j].ref)});
    }
    if(invalid.length){const batch=db.batch();invalid.forEach(ref=>batch.delete(ref));await batch.commit()}
    await db.collection('pushNotifications').add({newsId:String(input.newsId||''),title,body,url:target.toString(),createdAt:admin.firestore.FieldValue.serverTimestamp(),createdBy:user.email,status:'Sent',successCount,failureCount});
    return reply(200,{successCount,failureCount});
  }catch(error){console.error('send-notification:',error);return reply(500,{error:error.message||'Notification send failed'})}
};

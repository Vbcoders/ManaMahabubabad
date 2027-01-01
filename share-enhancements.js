/* CitySpot — screenshot-inspired 9:16 news share image */
(function(){
  const W=1080,H=1920,SCALE=2,NAVY='#102447',RED='#d9273b',INK='#102447',CREAM='#fffdf8',MUTED='#77736d';
  function wrap(ctx,value,maxWidth,maxLines){
    const words=String(value||'').trim().split(/\\s+/).filter(Boolean),lines=[];let line='';
    for(const word of words){
      const test=line?line+' '+word:word;
      if(ctx.measureText(test).width>maxWidth&&line){
        lines.push(line);line=word;
        if(lines.length>=maxLines){lines[lines.length-1]=lines[lines.length-1].replace(/[.…]+$/,'')+'…';return lines;}
      }else line=test;
    }
    if(line&&lines.length<maxLines)lines.push(line);
    return lines;
  }
  function drawLines(ctx,lines,x,y,lh){lines.forEach((line,i)=>ctx.fillText(line,x,y+i*lh));}
  function formatDate(v){
    const d=v?.toDate?v.toDate():v?.seconds?new Date(v.seconds*1000):v?new Date(v):new Date();
    return Number.isNaN(d.getTime())?new Date().toLocaleDateString('en-GB'):d.toLocaleDateString('en-GB');
  }
  window.drawShare=async function(n){
    const canvas=document.getElementById('shareCanvas');if(!canvas)return;
    canvas.width=W*SCALE;canvas.height=H*SCALE;
    const ctx=canvas.getContext('2d');ctx.setTransform(SCALE,0,0,SCALE,0,0);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    try{await document.fonts.ready}catch(e){}
    ctx.fillStyle=CREAM;ctx.fillRect(0,0,W,H);
    const photoY=0,photoH=620;
    function drawFallback(){
      const g=ctx.createLinearGradient(0,0,W,photoH);g.addColorStop(0,'#102447');g.addColorStop(1,'#294c76');
      ctx.fillStyle=g;ctx.fillRect(0,0,W,photoH);
      ctx.fillStyle='#fff';ctx.font='800 54px Arial,sans-serif';ctx.textAlign='center';ctx.fillText('CITYSPOT NEWS',W/2,photoH/2);ctx.textAlign='left';
    }
    function finish(){
      const title=String(n?.title||'తాజా వార్తలు').replace(/\\s+/g,' ').trim();
      const summary=String(n?.content||'').replace(/\\s+/g,' ').trim();
      const category=String(n?.category||'మహబూబాబాద్');
      const reporter=String(n?.reporterName||n?.authorName||'Reporter').trim();
      const email=String(n?.reporterEmail||'').trim();
      ctx.fillStyle=CREAM;ctx.fillRect(0,photoH,W,H-photoH);
      // CitySpot wordmark is deliberately printed above the location/category line.
      ctx.fillStyle=NAVY;ctx.font='700 58px Georgia,serif';ctx.fillText('City',54,710);
      const cityWidth=ctx.measureText('City').width;
      ctx.fillStyle=RED;ctx.font='700 58px Georgia,serif';ctx.fillText('Spot',54+cityWidth-2,710);
      ctx.fillStyle=RED;ctx.fillRect(54,738,972,3);
      // Category and views occupy the same row; no Published status.
      ctx.fillStyle=RED;ctx.font='800 34px "Noto Sans Telugu",Arial,sans-serif';ctx.fillText(category,56,805);
      const views=Math.max(0,Number(n?.views)||0).toLocaleString('en-IN')+' views';
      ctx.font='800 27px Arial,sans-serif';const vw=ctx.measureText(views).width+62;
      ctx.fillStyle='#e1f7e8';ctx.beginPath();ctx.roundRect(W-56-vw,756,vw,66,33);ctx.fill();
      ctx.fillStyle='#17623a';ctx.fillText(views,W-56-vw+31,799);
      ctx.fillStyle=INK;ctx.font='800 54px "Noto Sans Telugu",Arial,sans-serif';
      const titleLines=wrap(ctx,title,968,4),titleTop=895,titleLH=76;
      drawLines(ctx,titleLines,56,titleTop,titleLH);
      const summaryTop=titleTop+titleLines.length*titleLH+30;
      ctx.fillStyle='#77736d';ctx.font='500 38px "Noto Sans Telugu",Arial,sans-serif';
      const reporterBlock=220,summaryLH=62;
      const maxSummary=Math.max(1,Math.min(10,Math.floor((H-summaryTop-reporterBlock)/summaryLH)));
      const summaryLines=wrap(ctx,summary,968,maxSummary);
      drawLines(ctx,summaryLines,58,summaryTop,summaryLH);
      const reporterY=Math.min(H-205,summaryTop+summaryLines.length*summaryLH+62);
      ctx.fillStyle='#77736d';ctx.font='500 27px Arial,sans-serif';ctx.fillText('Reporter:',58,reporterY);
      const labelW=ctx.measureText('Reporter: ').width;
      ctx.fillStyle='#343434';ctx.font='800 29px Arial,sans-serif';ctx.fillText(reporter,58+labelW,reporterY);
      if(email){
        const nameW=ctx.measureText(reporter).width;
        ctx.fillStyle='#77736d';ctx.font='500 25px Arial,sans-serif';ctx.fillText(' • '+email,58+labelW+nameW+8,reporterY);
      }
      ctx.fillStyle=MUTED;ctx.font='600 24px Arial,sans-serif';
      ctx.fillText('mahabubabad.netlify.app',58,H-72);
    }
    const src=String(n?.imageData||n?.imageUrl||'');
    if(src){
      const photo=new Image();photo.crossOrigin='anonymous';
      photo.onload=()=>{
        const iw=photo.naturalWidth||photo.width,ih=photo.naturalHeight||photo.height;
        const scale=Math.max(W/iw,photoH/ih),dw=iw*scale,dh=ih*scale;
        ctx.save();ctx.beginPath();ctx.rect(0,photoY,W,photoH);ctx.clip();
        ctx.drawImage(photo,(W-dw)/2,photoY+(photoH-dh)/2,dw,dh);ctx.restore();finish();
      };
      photo.onerror=()=>{drawFallback();finish();};photo.src=src;
    }else{drawFallback();finish();}
  };
})();
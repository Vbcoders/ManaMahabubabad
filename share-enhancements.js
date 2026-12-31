/* CitySpot — high-resolution 9:16 Telugu news share poster */
(function(){
  const W=1080,H=1920,SCALE=2,NAVY='#071d46',RED='#e51d35',INK='#102653',CREAM='#f4f1ea',MUTED='#5d6470';
  function makeLines(ctx,value,maxWidth,maxLines){
    const words=String(value||'').trim().split(/\s+/).filter(Boolean);
    const lines=[];let line='';
    for(const word of words){
      const test=line?line+' '+word:word;
      if(ctx.measureText(test).width>maxWidth&&line){
        lines.push(line);line=word;
        if(lines.length>=maxLines){lines[lines.length-1]+='…';return lines;}
      }else line=test;
    }
    if(line&&lines.length<maxLines)lines.push(line);
    if(line&&lines.length===maxLines&&words.length>0)lines[lines.length-1]=lines[lines.length-1].replace(/[.…]+$/,'')+'…';
    return lines;
  }
  function paintLines(ctx,lines,x,y,lineHeight){
    lines.forEach((line,i)=>ctx.fillText(line,x,y+i*lineHeight));
  }
  function newsDate(value){
    const d=value?.toDate?value.toDate():value?.seconds?new Date(value.seconds*1000):value?new Date(value):new Date();
    return Number.isNaN(d.getTime())?new Date().toLocaleDateString('en-GB'):d.toLocaleDateString('en-GB');
  }
  window.drawShare=async function(n){
    const canvas=document.getElementById('shareCanvas');
    if(!canvas)return;
    // Render at 2x resolution for sharper Telugu glyphs and photos in shared PNG files.
    canvas.width=W*SCALE;canvas.height=H*SCALE;
    const ctx=canvas.getContext('2d');
    ctx.setTransform(SCALE,0,0,SCALE,0,0);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    try{await document.fonts.ready}catch(e){}
    ctx.fillStyle=CREAM;ctx.fillRect(0,0,W,H);

    const headerH=142;
    ctx.fillStyle=NAVY;ctx.fillRect(0,0,W,headerH);
    const mark=new Image();mark.src='/cityspot-emblem.svg?v=20270101-brand';
    try{await mark.decode();ctx.drawImage(mark,28,14,112,112)}catch(e){}
    ctx.fillStyle='#fff';ctx.font='900 62px Arial,sans-serif';ctx.fillText('CitySpot',154,82);
    ctx.fillStyle='#f4d66a';ctx.font='800 19px Arial,sans-serif';ctx.fillText('YOUR CITY. YOUR NEWS.',158,113);
    ctx.fillStyle=RED;ctx.beginPath();ctx.moveTo(704,24);ctx.lineTo(1020,24);ctx.lineTo(990,116);ctx.lineTo(674,116);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff';ctx.font='800 35px "Noto Sans Telugu",Arial,sans-serif';ctx.textAlign='center';
    ctx.fillText(String(n?.category||'తాజా వార్తలు'),846,82);ctx.textAlign='left';

    const photoY=headerH,photoH=730;
    function drawPhotoFallback(){
      ctx.fillStyle='#dce5f0';ctx.fillRect(0,photoY,W,photoH);
      ctx.fillStyle=NAVY;ctx.font='700 34px Arial,sans-serif';ctx.textAlign='center';
      ctx.fillText('CITYSPOT NEWS',W/2,photoY+photoH/2);ctx.textAlign='left';
    }
    function finish(){
      const title=String(n?.title||'తాజా వార్తలు').replace(/\s+/g,' ').trim();
      const summary=String(n?.content||'మీ నగరానికి సంబంధించిన తాజా వార్తలు.').replace(/\s+/g,' ').trim();
      const panelY=photoY+photoH;
      ctx.fillStyle=CREAM;ctx.fillRect(0,panelY,W,H-panelY);

      ctx.fillStyle=RED;ctx.fillRect(52,panelY+28,76,6);
      ctx.fillStyle=INK;ctx.font='900 54px "Noto Sans Telugu",Arial,sans-serif';
      const titleLines=makeLines(ctx,title,972,4);
      const titleTop=panelY+100,titleLineHeight=66;
      paintLines(ctx,titleLines,54,titleTop,titleLineHeight);

      // Larger story text, with the available height calculated before drawing the details.
      const summaryTop=titleTop+titleLines.length*titleLineHeight+24;
      const summaryLineHeight=52;
      const reservedForDetails=405;
      const summaryMax=Math.max(1,Math.min(7,Math.floor((H-summaryTop-reservedForDetails)/summaryLineHeight)));
      ctx.fillStyle='#303846';ctx.font='700 34px "Noto Sans Telugu",Arial,sans-serif';
      const summaryLines=makeLines(ctx,summary,964,summaryMax);
      paintLines(ctx,summaryLines,58,summaryTop,summaryLineHeight);

      // Reading order: views immediately after the final content line, date next, then red CTA.
      const viewsY=summaryTop+summaryLines.length*summaryLineHeight+44;
      ctx.fillStyle=INK;ctx.font='800 30px Arial,sans-serif';
      ctx.fillText('◉  '+Math.max(0,Number(n?.views)||0).toLocaleString('en-IN')+' views',58,viewsY);

      const dateY=viewsY+112;
      ctx.fillStyle=MUTED;ctx.font='700 29px Arial,sans-serif';
      ctx.fillText(newsDate(n?.createdAt),58,dateY);

      const ctaY=dateY+48;
      ctx.fillStyle=RED;ctx.beginPath();ctx.roundRect(48,ctaY,520,88,44);ctx.fill();
      ctx.fillStyle='#fff';ctx.font='900 34px Arial,sans-serif';
      ctx.fillText('››  READ FULL NEWS',88,ctaY+57);

      ctx.fillStyle=MUTED;ctx.font='600 23px Arial,sans-serif';
      ctx.fillText('CITYSPOT  •  '+(location.host||'CitySpot'),52,ctaY+132);
    }

    const image=String(n?.imageData||n?.imageUrl||'');
    if(image){
      const photo=new Image();photo.crossOrigin='anonymous';
      photo.onload=function(){
        const iw=photo.naturalWidth||photo.width,ih=photo.naturalHeight||photo.height;
        const scale=Math.max(W/iw,photoH/ih),dw=iw*scale,dh=ih*scale;
        ctx.save();ctx.beginPath();ctx.rect(0,photoY,W,photoH);ctx.clip();
        ctx.drawImage(photo,(W-dw)/2,photoY+(photoH-dh)/2,dw,dh);ctx.restore();
        finish();
      };
      photo.onerror=function(){drawPhotoFallback();finish();};
      photo.src=image;
    }else{drawPhotoFallback();finish();}
  };
})();
/* CitySpot — 9:16 share poster, fitted Telugu text and compact cream footer */
(function(){
  const W=1080,H=1920,NAVY='#071d46',RED='#e51d35',INK='#102653',CREAM='#f4f1ea',MUTED='#5d6470';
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
  window.drawShare=async function(n){
    const canvas=document.getElementById('shareCanvas');
    if(!canvas)return;
    canvas.width=W;canvas.height=H;
    const ctx=canvas.getContext('2d');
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
      const footerY=1600;
      ctx.fillStyle=CREAM;ctx.fillRect(0,panelY,W,footerY-panelY);
      ctx.fillStyle=RED;ctx.fillRect(52,panelY+28,76,6);

      // Limit headline to a measured area and reserve the remaining height for summary.
      ctx.fillStyle=INK;ctx.font='900 52px "Noto Sans Telugu",Arial,sans-serif';
      const titleLines=makeLines(ctx,title,972,4);
      const titleTop=panelY+103,titleLineHeight=62;
      paintLines(ctx,titleLines,54,titleTop,titleLineHeight);

      const summaryTop=titleTop+titleLines.length*titleLineHeight+24;
      const summaryLineHeight=42;
      const summaryRoom=footerY-summaryTop-38;
      const summaryMax=Math.max(1,Math.min(6,Math.floor(summaryRoom/summaryLineHeight)));
      ctx.fillStyle='#303846';ctx.font='600 28px "Noto Sans Telugu",Arial,sans-serif';
      const summaryLines=makeLines(ctx,summary,964,summaryMax);
      paintLines(ctx,summaryLines,58,summaryTop,summaryLineHeight);

      // Compact cream footer with only a fine separator.
      ctx.fillStyle=CREAM;ctx.fillRect(0,footerY,W,H-footerY);
      ctx.fillStyle=RED;ctx.fillRect(0,footerY, W,3);
      ctx.fillStyle=RED;ctx.beginPath();ctx.roundRect(48,footerY+34,470,76,38);ctx.fill();
      ctx.fillStyle='#fff';ctx.font='900 29px Arial,sans-serif';ctx.fillText('››  READ FULL NEWS',78,footerY+83);
      ctx.fillStyle=INK;ctx.font='800 27px Arial,sans-serif';
      ctx.fillText(Math.max(0,Number(n?.views)||0).toLocaleString('en-IN')+' views',580,footerY+82);
      ctx.fillStyle=MUTED;ctx.font='600 23px Arial,sans-serif';
      ctx.fillText('CITYSPOT  •  '+(location.host||'CitySpot'),52,footerY+166);
      ctx.textAlign='right';ctx.fillText(new Date().toLocaleDateString('en-IN'),1028,footerY+166);ctx.textAlign='left';
      ctx.fillStyle='#d6d0c4';ctx.fillRect(52,H-42,976,1);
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
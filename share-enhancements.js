/* CitySpot — compact, photo-led 4:5 news share artwork */
(function(){
  const W=1080,H=1350,NAVY='#071d46',RED='#e51d35',INK='#102653',YELLOW='#ffd42a';
  function storyUrl(n){
    return n?.id ? location.origin+'/article.html?id='+encodeURIComponent(n.id) : location.href;
  }
  function makeLines(ctx,value,maxWidth,maxLines){
    const words=String(value||'').trim().split(/\\s+/).filter(Boolean);
    const lines=[];let line='';
    for(const word of words){
      const test=line?line+' '+word:word;
      if(ctx.measureText(test).width>maxWidth&&line){
        lines.push(line);line=word;
        if(lines.length===maxLines){lines[lines.length-1]+='…';return lines;}
      }else line=test;
    }
    if(line&&lines.length<maxLines)lines.push(line);
    if(lines.length===maxLines&&words.length&&ctx.measureText(lines[lines.length-1]).width>maxWidth){
      lines[lines.length-1]=lines[lines.length-1].slice(0,-1)+'…';
    }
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

    // Brand strip
    ctx.fillStyle=NAVY;ctx.fillRect(0,0,W,124);
    const mark=new Image();mark.src='/cityspot-emblem.svg?v=20270101-brand';
    try{await mark.decode();ctx.drawImage(mark,30,10,104,104)}catch(e){}
    ctx.fillStyle='#fff';ctx.font='900 58px Arial,sans-serif';ctx.fillText('CitySpot',150,72);
    ctx.fillStyle=YELLOW;ctx.font='800 18px Arial,sans-serif';ctx.fillText('YOUR CITY. YOUR NEWS.',154,101);
    ctx.fillStyle=RED;ctx.beginPath();ctx.moveTo(700,20);ctx.lineTo(1018,20);ctx.lineTo(990,104);ctx.lineTo(672,104);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff';ctx.font='800 34px "Noto Sans Telugu",Arial,sans-serif';ctx.textAlign='center';
    ctx.fillText(String(n?.category||'తాజా వార్తలు'),845,76);ctx.textAlign='left';

    const title=String(n?.title||'తాజా వార్తలు').replace(/\\s+/g,' ').trim();
    const summary=String(n?.content||'మీ నగరానికి సంబంధించిన తాజా వార్తలు.').replace(/\\s+/g,' ').trim();
    ctx.font='900 58px "Noto Sans Telugu",Arial,sans-serif';
    const titleLines=makeLines(ctx,title,972,3);
    ctx.font='600 29px "Noto Sans Telugu",Arial,sans-serif';
    const summaryLines=makeLines(ctx,summary,964,2);
    const titleHeight=titleLines.length*68;
    const summaryHeight=summaryLines.length*43;
    const footerY=1092;
    const textTop=124+Math.max(500,Math.min(650,footerY-124-titleHeight-summaryHeight-104));
    const photoY=124,photoH=textTop-photoY;
    const titleY=textTop+74;
    const summaryY=titleY+titleHeight+18;

    function drawPhotoFallback(){
      ctx.fillStyle='#dce5f0';ctx.fillRect(0,photoY,W,photoH);
      ctx.fillStyle=NAVY;ctx.font='700 32px Arial,sans-serif';ctx.textAlign='center';
      ctx.fillText('CITYSPOT NEWS',W/2,photoY+photoH/2);ctx.textAlign='left';
    }
    function finish(){
      // Clean white story area; text now wraps instead of running off the edge.
      ctx.fillStyle='#fff';ctx.fillRect(0,textTop,W,footerY-textTop);
      ctx.fillStyle=INK;ctx.font='900 58px "Noto Sans Telugu",Arial,sans-serif';
      paintLines(ctx,titleLines,54,titleY,68);
      ctx.fillStyle='#263650';ctx.font='600 29px "Noto Sans Telugu",Arial,sans-serif';
      paintLines(ctx,summaryLines,58,summaryY,43);

      // Compact navy footer
      ctx.fillStyle=NAVY;ctx.fillRect(0,footerY,W,H-footerY);
      ctx.fillStyle=RED;ctx.fillRect(0,footerY,W,8);
      ctx.fillStyle=RED;ctx.beginPath();ctx.roundRect(42,footerY+30,500,82,41);ctx.fill();
      ctx.fillStyle='#fff';ctx.font='900 32px Arial,sans-serif';ctx.fillText('››  READ FULL NEWS',76,footerY+84);
      ctx.fillStyle='#fff';ctx.font='700 27px Arial,sans-serif';
      ctx.fillText('◉  '+Math.max(0,Number(n?.views)||0).toLocaleString('en-IN')+' views',600,footerY+83);
      ctx.fillStyle='#dce6f6';ctx.font='600 25px Arial,sans-serif';
      ctx.fillText('CITYSPOT  •  '+(location.host||'CitySpot'),48,footerY+160);
      ctx.textAlign='right';ctx.fillText(new Date().toLocaleDateString('en-IN'),1030,footerY+160);ctx.textAlign='left';
      ctx.fillStyle=YELLOW;ctx.fillRect(48,H-42,984,4);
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
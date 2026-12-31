/* CitySpot — compact 4:5 photo-led news share artwork */
(function(){
  const W=1080,H=1350,NAVY='#071d46',RED='#e51d35',INK='#102653',PAPER='#ffffff',YELLOW='#ffd42a';
  function storyUrl(n){
    return n?.id ? location.origin+'/article.html?id='+encodeURIComponent(n.id) : location.href;
  }
  function wrap(ctx,value,x,y,maxWidth,lineHeight,maxLines){
    const words=String(value||'').trim().split(/\\s+/),lines=[];
    let line='';
    for(const word of words){
      const test=line?line+' '+word:word;
      if(ctx.measureText(test).width>maxWidth&&line){
        lines.push(line);line=word;
        if(lines.length>=maxLines)break;
      }else line=test;
    }
    if(line&&lines.length<maxLines)lines.push(line);
    lines.forEach((v,i)=>ctx.fillText(v,x,y+i*lineHeight));
    return lines.length;
  }
  window.drawShare=async function(n){
    const canvas=document.getElementById('shareCanvas');
    if(!canvas)return;
    canvas.width=W;canvas.height=H;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';

    // Brand header
    ctx.fillStyle=NAVY;ctx.fillRect(0,0,W,132);
    const mark=new Image();mark.src='/cityspot-emblem.svg?v=20270101-brand';
    try{await mark.decode();ctx.drawImage(mark,34,13,105,105)}catch(e){}
    ctx.fillStyle='#fff';ctx.font='900 58px Arial,sans-serif';ctx.fillText('CitySpot',158,77);
    ctx.fillStyle=YELLOW;ctx.font='800 18px Arial,sans-serif';ctx.fillText('YOUR CITY. YOUR NEWS.',162,106);
    ctx.fillStyle=RED;ctx.beginPath();ctx.moveTo(700,24);ctx.lineTo(1018,24);ctx.lineTo(990,105);ctx.lineTo(672,105);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff';ctx.font='800 34px Arial,"Noto Sans Telugu",sans-serif';ctx.textAlign='center';
    ctx.fillText(String(n?.category||'తాజా వార్తలు'),845,77);ctx.textAlign='left';

    // Large article photo: approximately 39% of the full poster
    const photoX=0,photoY=132,photoW=W,photoH=525;
    const image=String(n?.imageData||n?.imageUrl||'');
    function drawPhotoFallback(){
      ctx.fillStyle='#dce5f0';ctx.fillRect(photoX,photoY,photoW,photoH);
      ctx.fillStyle=NAVY;ctx.font='700 32px Arial,sans-serif';ctx.textAlign='center';
      ctx.fillText('CITYSPOT NEWS',W/2,photoY+photoH/2);ctx.textAlign='left';
    }
    function finish(){
      // Headline and short summary
      const title=String(n?.title||'తాజా వార్తలు');
      ctx.fillStyle=INK;ctx.font='900 58px Arial,"Noto Sans Telugu",sans-serif';
      const titleLines=wrap(ctx,title,54,728,972,67,3);
      const summaryY=728+titleLines*67+28;
      ctx.fillStyle='#263650';ctx.font='600 29px Arial,"Noto Sans Telugu",sans-serif';
      wrap(ctx,n?.content||'మీ నగరానికి సంబంధించిన తాజా వార్తలు.',58,summaryY,964,42,2);

      // Compact information footer
      const footerY=1092;
      ctx.fillStyle=NAVY;ctx.fillRect(0,footerY,W,H-footerY);
      ctx.fillStyle=RED;ctx.fillRect(0,footerY, W,8);
      ctx.fillStyle=RED;ctx.beginPath();ctx.roundRect(42,footerY+34,500,82,41);ctx.fill();
      ctx.fillStyle='#fff';ctx.font='900 32px Arial,sans-serif';ctx.fillText('››  READ FULL NEWS',76,footerY+88);
      ctx.fillStyle='#fff';ctx.font='700 27px Arial,sans-serif';
      ctx.fillText('◉  '+Math.max(0,Number(n?.views)||0).toLocaleString('en-IN')+' views',600,footerY+87);
      ctx.fillStyle='#dce6f6';ctx.font='600 25px Arial,sans-serif';
      const url=location.host||'CitySpot';
      ctx.fillText('cityspot  •  '+url,48,footerY+163);
      ctx.textAlign='right';ctx.fillText(new Date().toLocaleDateString('en-IN'),1030,footerY+163);ctx.textAlign='left';
      ctx.fillStyle=YELLOW;ctx.fillRect(48,H-42,984,4);
    }
    if(image){
      const photo=new Image();photo.crossOrigin='anonymous';
      photo.onload=function(){
        const iw=photo.naturalWidth||photo.width,ih=photo.naturalHeight||photo.height;
        const scale=Math.max(photoW/iw,photoH/ih),dw=iw*scale,dh=ih*scale;
        ctx.save();ctx.beginPath();ctx.rect(photoX,photoY,photoW,photoH);ctx.clip();
        ctx.drawImage(photo,(photoW-dw)/2,photoY+(photoH-dh)/2,dw,dh);ctx.restore();
        finish();
      };
      photo.onerror=function(){drawPhotoFallback();finish();};
      photo.src=image;
    }else{drawPhotoFallback();finish();}
  };
})();
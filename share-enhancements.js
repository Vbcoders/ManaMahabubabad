/* ManaMahabubabad — portrait news share: photo first, headline directly below */
(function(){
  const W=1080,H=1920,INK='#202633',SLATE='#4c5669',RED='#a51f2b',PAPER='#ffffff';
  function storyUrl(n){return n?.id?location.origin+'/article.html?id='+encodeURIComponent(n.id):location.href;}
  window.drawShare=function(n){
    const c=document.getElementById('shareCanvas');if(!c)return;
    c.width=W;c.height=H;
    const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
    x.fillStyle=PAPER;x.fillRect(0,0,W,H);
    x.fillStyle=SLATE;x.fillRect(0,0,W,142);
    x.fillStyle='#fff';x.font='800 48px Arial,sans-serif';x.fillText('ManaMahabubabad',54,66);
    x.font='500 25px Arial,"Noto Sans Telugu",sans-serif';x.fillText('మన జిల్లా • మన వార్తలు',56,111);
    const imageX=42,imageY=174,imageW=996,imageH=1040;
    const img=String(n?.imageData||n?.imageUrl||'');
    function finish(){
      x.fillStyle=RED;x.fillRect(54,1250,104,8);
      x.fillStyle='#6b7280';x.font='700 23px Arial,"Noto Sans Telugu",sans-serif';
      x.fillText(String(n?.category||'మహబూబాబాద్').toUpperCase(),54,1302);
      x.fillStyle=INK;x.font='800 47px Arial,"Noto Sans Telugu",sans-serif';
      wrap(x,n?.title||'మహబూబాబాద్ తాజా వార్తలు',54,1372,972,62,3);
      x.fillStyle='#f1f2f4';x.fillRect(0,1640,W,280);
      x.fillStyle=INK;x.font='800 34px Arial,sans-serif';x.fillText('ManaMahabubabad',54,1702);
      x.fillStyle='#263c70';x.font='600 25px Arial,sans-serif';
      wrap(x,'Read full news: '+storyUrl(n),54,1760,970,38,2);
      x.fillStyle='#697080';x.font='22px Arial,sans-serif';x.fillText(new Date().toLocaleDateString('en-IN'),54,1885);
    }
    function drawPhoto(im){
      if(im){
        const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;
        const scale=Math.max(imageW/iw,imageH/ih),dw=iw*scale,dh=ih*scale;
        x.save();x.beginPath();x.roundRect(imageX,imageY,imageW,imageH,18);x.clip();
        x.drawImage(im,imageX+(imageW-dw)/2,imageY+(imageH-dh)/2,dw,dh);x.restore();
      }else{x.fillStyle='#e8eaf0';x.fillRect(imageX,imageY,imageW,imageH);}
      finish();
    }
    if(img){const im=new Image();im.crossOrigin='anonymous';im.onload=()=>drawPhoto(im);im.onerror=()=>drawPhoto(null);im.src=img;}
    else drawPhoto(null);
  };
  function wrap(x,text,px,py,maxWidth,lineHeight,maxLines){
    const words=String(text||'').split(/\s+/),lines=[];let line='';
    for(const word of words){const test=line?line+' '+word:word;
      if(x.measureText(test).width>maxWidth&&line){lines.push(line);line=word;if(lines.length>=maxLines)break;}
      else line=test;
    }
    if(line&&lines.length<maxLines)lines.push(line);
    lines.forEach((v,i)=>x.fillText(v,px,py+i*lineHeight));return lines.length;
  }
})();
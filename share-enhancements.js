/* ManaMahabubabad — full-screen portrait news share artwork */
(function(){
  const W=1080,H=1920,INK='#202633',SLATE='#4c5669',RED='#a51f2b',PAPER='#ffffff';
  function storyUrl(n){
    return n?.id ? location.origin+'/article.html?id='+encodeURIComponent(n.id) : location.href;
  }
  window.drawShare=function(n){
    const c=document.getElementById('shareCanvas'); if(!c)return;
    c.width=W;c.height=H;
    const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
    x.fillStyle=PAPER;x.fillRect(0,0,W,H);
    // Brand masthead
    x.fillStyle=SLATE;x.fillRect(0,0,W,174);
    x.fillStyle='#fff';x.font='800 54px Arial,sans-serif';x.fillText('Mahabubabad',58,82);
    x.font='500 28px Arial,"Noto Sans Telugu",sans-serif';x.fillText('మన జిల్లా • మన వార్తలు',60,132);
    // Category and title
    x.fillStyle=RED;x.fillRect(58,218,116,9);
    x.fillStyle='#6b7280';x.font='700 25px Arial,"Noto Sans Telugu",sans-serif';
    x.fillText(String(n?.category||'మహబూబాబాద్').toUpperCase(),58,282);
    x.fillStyle=INK;x.font='800 59px Arial,"Noto Sans Telugu",sans-serif';
    const titleLines=wrap(x,n?.title||'మహబూబాబాద్ తాజా వార్తలు',58,375,964,78,4);
    const imageTop=Math.max(510,375+titleLines*78+48),imageHeight=Math.min(900, H-imageTop-410);
    const img=String(n?.imageData||n?.imageUrl||'');
    function finish(){
      // Short excerpt below the news photo
      x.fillStyle=INK;x.font='400 31px Arial,"Noto Sans Telugu",sans-serif';
      wrap(x,n?.content||'మహబూబాబాద్ జిల్లా తాజా వార్తలు.',58,imageTop+imageHeight+70,964,49,3);
      const footerY=H-245;
      x.fillStyle='#f1f2f4';x.fillRect(0,footerY,W,245);
      x.fillStyle=RED;x.fillRect(58,footerY+40,9,112);
      x.fillStyle=INK;x.font='800 27px Arial,sans-serif';x.fillText('READ FULL NEWS',90,footerY+76);
      x.font='600 27px Arial,sans-serif';x.fillStyle='#263c70';
      wrap(x,storyUrl(n),90,footerY+124,900,38,2);
      x.fillStyle='#697080';x.font='22px Arial,sans-serif';
      x.fillText('ManaMahabubabad • '+new Date().toLocaleDateString('en-IN'),58,H-28);
    }
    if(img){
      const im=new Image();im.crossOrigin='anonymous';
      im.onload=()=>{
        const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;
        const scale=Math.max(W-116>0?964/iw:1,imageHeight/ih),dw=iw*scale,dh=ih*scale;
        x.save();x.beginPath();x.roundRect(58,imageTop,964,imageHeight,18);x.clip();
        x.drawImage(im,58+(964-dw)/2,imageTop+(imageHeight-dh)/2,dw,dh);x.restore();finish();
      };
      im.onerror=()=>{x.fillStyle='#e8eaf0';x.fillRect(58,imageTop,964,imageHeight);finish()};
      im.src=img;
    }else{x.fillStyle='#e8eaf0';x.fillRect(58,imageTop,964,imageHeight);finish()}
  };
  function wrap(x,text,px,py,maxWidth,lineHeight,maxLines){
    const words=String(text||'').split(/\s+/),lines=[];let line='';
    for(const word of words){const test=line?line+' '+word:word;
      if(x.measureText(test).width>maxWidth&&line){lines.push(line);line=word;if(lines.length>=maxLines)break}
      else line=test;
    }
    if(line&&lines.length<maxLines)lines.push(line);
    lines.forEach((v,i)=>x.fillText(v,px,py+i*lineHeight));
    return lines.length;
  }
})();
/* CitySpot — branded full-screen portrait news share artwork */
(function(){
  const W=1080,H=1920,NAVY='#0b1e42',RED='#e31b32',INK='#17233a',PAPER='#ffffff';
  function storyUrl(n){return n?.id?location.origin+'/article.html?id='+encodeURIComponent(n.id):location.href}
  function wrap(x,text,px,py,maxWidth,lineHeight,maxLines){
    const words=String(text||'').split(/\s+/),lines=[];let line='';
    for(const word of words){const test=line?line+' '+word:word;if(x.measureText(test).width>maxWidth&&line){lines.push(line);line=word;if(lines.length>=maxLines)break}else line=test}
    if(line&&lines.length<maxLines)lines.push(line);lines.forEach((v,i)=>x.fillText(v,px,py+i*lineHeight));return lines.length;
  }
  window.drawShare=function(n){
    const c=document.getElementById('shareCanvas');if(!c)return;c.width=W;c.height=H;
    const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
    x.fillStyle=PAPER;x.fillRect(0,0,W,H);x.fillStyle=NAVY;x.fillRect(0,0,W,188);
    x.save();x.lineWidth=12;x.strokeStyle='#fff';x.beginPath();x.arc(94,88,43,.55*Math.PI,1.45*Math.PI);x.stroke();
    x.fillStyle=RED;x.beginPath();x.moveTo(94,39);x.bezierCurveTo(70,39,57,56,57,77);x.bezierCurveTo(57,105,94,139,94,139);x.bezierCurveTo(94,139,131,105,131,77);x.bezierCurveTo(131,56,118,39,94,39);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(94,76,12,0,Math.PI*2);x.fill();
    x.fillStyle='#fff';x.font='900 66px Arial,sans-serif';x.fillText('City',158,93);
    const cityWidth=x.measureText('City').width;x.fillStyle=RED;x.fillText('Spot',158+cityWidth+10,93);
    x.fillStyle='#dce7f7';x.font='700 23px Arial,sans-serif';x.fillText('YOUR CITY. YOUR NEWS.',162,143);
    x.fillStyle=RED;x.fillRect(0,188,W,9);x.fillStyle=RED;x.fillRect(58,238,120,9);
    x.fillStyle='#64748b';x.font='700 25px Arial,"Noto Sans Telugu",sans-serif';x.fillText(String(n?.category||'తాజా వార్తలు').toUpperCase(),58,304);
    x.fillStyle=INK;x.font='800 58px Arial,"Noto Sans Telugu",sans-serif';
    const titleLines=wrap(x,n?.title||'తాజా వార్తలు',58,398,964,78,4);
    const imageTop=Math.max(520,398+titleLines*78+40),imageHeight=Math.min(850,H-imageTop-570);
    const img=String(n?.imageData||n?.imageUrl||'');
    function finish(){
      x.fillStyle=INK;x.font='400 31px Arial,"Noto Sans Telugu",sans-serif';
      wrap(x,n?.content||'మీ నగరానికి సంబంధించిన తాజా వార్తలు.',58,imageTop+imageHeight+65,964,49,3);
      const fy=H-245;x.fillStyle='#f1f4f8';x.fillRect(0,fy,W,245);x.fillStyle=RED;x.fillRect(58,fy+40,9,112);
      x.fillStyle=NAVY;x.font='800 27px Arial,sans-serif';x.fillText('READ FULL NEWS',90,fy+76);
      x.font='600 27px Arial,sans-serif';wrap(x,storyUrl(n),90,fy+124,900,38,2);
      x.fillStyle=NAVY;x.font='800 24px Arial,sans-serif';x.fillText('CitySpot',58,H-28);
      x.fillStyle='#697080';x.font='22px Arial,sans-serif';x.fillText(' • '+new Date().toLocaleDateString('en-IN'),178,H-28);
    }
    if(img){const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,scale=Math.max(964/iw,imageHeight/ih),dw=iw*scale,dh=ih*scale;x.save();x.beginPath();x.roundRect(58,imageTop,964,imageHeight,18);x.clip();x.drawImage(im,58+(964-dw)/2,imageTop+(imageHeight-dh)/2,dw,dh);x.restore();finish()};im.onerror=()=>{x.fillStyle='#e8edf4';x.fillRect(58,imageTop,964,imageHeight);finish()};im.src=img}else{x.fillStyle='#e8edf4';x.fillRect(58,imageTop,964,imageHeight);finish()}
  };
})();
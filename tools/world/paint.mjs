// Pixel art brushes used at bake time only. Tile coordinates are in a 400-unit square.
export function paint({shades,mask}){
 let state=17
 const r=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const cvs=document.createElement('canvas'),c=cvs.getContext('2d')
 const tile=384
 cvs.width=cvs.height=tile*4
 const fill=(colour)=>c.fillStyle=colour
 const shade=(x,y,w,h,a,col)=>{
  c.beginPath();c.ellipse(x,y,w,h,a,0,6.284);fill(col);c.fill()
 }
 const line=(x,y,u,v,w,col)=>{
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 function leaf(x,y,a,l,w,col){
  c.save();c.translate(x,y);c.rotate(a);c.beginPath()
  c.moveTo(0,0);c.quadraticCurveTo(l*.39,-w,l,0)
  c.quadraticCurveTo(l*.51,w*.53,0,0);fill(col);c.fill();c.restore()
 }
 const olive=['#262e21','#35462a','#526128','#768432','#a4ad40','#d5cd61','#ebe290']
 const mint=['#1d2c24','#283f2e','#3d5631','#52733d','#78964a','#a8bb65','#ded580']
 const pine=['#162a2c','#264238','#335849','#56775c','#789567']
 const pick=(cols,n)=>cols[Math.max(0,Math.min(cols.length-1,Math.floor(n)))]
 function crown(x,y,rad,colors,light=0,blossom=false){
  shade(x,y,rad*.78,rad*.54,0,pick(colors,1+light))
  for(let i=0;i<105;i++){
   const a=r()*6.28,t=Math.sqrt(r()),dx=t*Math.cos(a),dy=t*Math.sin(a)
   const wx=x+dx*rad,wy=y+dy*rad*.73
   const level=light+1.6-dx*.97-dy*1.88+r()*1.43
   shade(wx,wy,rad*(.1+r()*.19),rad*.16,r()*2,pick(colors,level-.73))
   for(let j=0;j<10;j++){
    const b=r()*6.284,k=r()*rad*.28,xx=k*Math.cos(b),yy=k*Math.sin(b)
    const l=level-yy/rad*4+r()*1.7-.53
    shade(wx+xx,wy+yy,rad*(.05+r()*.105),rad*.046,r()*3.1,blossom&&l>4.1?'#fff1cd':pick(colors,l))
   }
  }
 }
 function oak(x,y,size,white=false){
  c.save();c.translate(x,y);c.scale(size,size)
  line(0,0,-5,-214,24,'#50402b')
  for(let i=0;i<16;i++){
   const a=6.28*i/16,dx=115*Math.sin(a),dy=-214+69*Math.cos(a)
   line(-4,-109,dx,dy,8,'#4c3723')
  }
  for(let i=0;i<21;i++){
   const a=i*.79,dx=Math.sin(a)*(124-i*4),dy=-202+68*Math.cos(a)-i*2.2
   crown(dx,dy,44+r()*24,mint,-.64-dx*.004-(dy+220)*.009,white)
  }
  c.restore()
 }
 function fir(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  line(0,0,0,-342,6,'#443e2b')
  for(let i=0;i<185;i++){
   const u=i/185,dy=-41-u*308,w=(1-u)*67+3
   const dx=(i%2?-1:1)*w*(.45+r()*.61)
   line(0,dy,dx,dy+18,4,pick(pine,r()*2))
   for(let j=0;j<14;j++){
    const t=j/14
    leaf(dx*t,dy+18*t,-1.5+dx*.013,8+r()*16,8,pick(pine,1+r()*2.5+(dx<0?.46:0)))
   }
  }
  c.restore()
 }
 function flower(x,y,n){
  const gold=n===9,scale=gold?1:.21+r()*.21
  c.save();c.translate(x,y);c.rotate(r()*.5-.25);c.scale(scale,scale*(.72+r()*.39))
  for(let j=0;j<23;j++){
   const a=j*6.28/23
   const col=n===6?['#ded8c8','#fff5d7','#ffffed']:['#ed8c12','#ffbd19','#ffde48']
   leaf(0,0,a,44+r()*17,17+r()*8,col[j%3])
  }
  shade(0,0,26,24,0,gold?'#713915':n===6?'#eda638':'#d66f16')
  if(gold){
   shade(0,0,18,16,0,'#38291f')
   for(let j=0;j<75;j++){const a=r()*6.28,t=r()*20;shade(Math.sin(a)*t,Math.cos(a)*t,1.8,1.5,0,'#ac6322')}
  }
  c.restore()
 }
 for(let n=0;n<16;n++){
  c.save();c.translate(n%4*tile,Math.floor(n/4)*tile);c.scale(tile/400,tile/400)
  c.beginPath();c.rect(4,4,392,392);c.clip()
  if(n<2){
   for(let j=0;j<16;j++){
    const a=j*.89
    const x=198+(124-j*4)*Math.cos(a),y=211+(91-j*2)*Math.sin(a)
    line(196,261,x,y,6,'#483424')
    crown(x,y,46+r()*32,n?mint:olive,(185-y)*.008)
   }
  }else if(n===2||n===12)oak(201,398,1,n===12)
  else if(n===3)fir(202,396,1.08)
  else if(n===14)for(const x of [198,292,102,158,236,68,335])fir(x,399,.55+r()*.38)
  else if(n===11||n===13){
   for(let i=0;i<17;i++){
    if(n===13)crown(204+Math.sin(i*1.69)*(58-i*3),340-i*16,62-i*1.4,mint,i*.085-.63)
    else crown(66+r()*265,325+Math.cos(i*1.3)*42-i*6.9,45+r()*36,olive,i*.087-.8)
   }
  }else if(n===15){
   for(let i=0;i<14;i++){
    const x=18+r()*324,h=170+r()*190
    line(x,0,x+12,h,3,'#594529')
    for(let j=0;j<22;j++)leaf(x+12*j/22,h*j/22,j%2?.86:2.14,31+r()*22,19,pick(olive,r()*4+1))
   }
  }else{
   const colors=['#444828','#697025','#8e952c','#b2ab3e','#c8be54','#e0cd6b']
   for(let i=0;i<(n===9?20:185);i++){
    const x=57+r()*277,h=(.22+r()*.78)*(n===10?315:n===5?359:n===4?276:173)
    const dx=(x-200)*.28+36*(r()-.5)
    const gradient=c.createLinearGradient(x,397,x+dx,396-h)
    gradient.addColorStop(0,'#434121');gradient.addColorStop(.48,pick(colors,r()*3+1))
    gradient.addColorStop(1,pick(colors,r()*3+3))
    c.beginPath();c.moveTo(x,399);c.quadraticCurveTo(x+dx*.15,389-h*.68,x+dx,397-h)
    c.quadraticCurveTo(x+dx*.18+7,393-h*.85,x+6+r()*7,399);fill(gradient);c.fill()
    if(n===5&&r()<.39)leaf(x+dx,397-h,-1.41+dx*.007,28+r()*23,8,'#edd085')
   }
   if(n>5)for(let i=0;i<(n===9?3:n===10?11:17);i++){
    const x=n===9?89+i*111:35+r()*318,y=n===9?[144,81,188][i]:62+r()*223
    const bottom=x+(201-x)*.46
    line(bottom,398,x,y,n===9?11:4,n===9?'#596123':'#71752d')
    for(let j=1;j<6;j++){
     const t=j/6
     leaf(bottom*(1-t)+x*t,395*(1-t)+y*t,j%2?-.65:3.95,n===9?85:44,n===9?52:17,pick(mint,2+r()*3))
    }
    if(n===10)shade(x,y,5,31,.027,'#844821')
    else if(n===7)for(let j=0;j<11;j++)shade(x+Math.sin(j*4)*6,y+j*7,5+j*.48,7,.4,j%3?'#9471c3':'#c798e6')
    else flower(x,y,n)
   }
  }
  c.restore()
 }
 const save=(q=.88)=>cvs.toDataURL('image/webp',q).split(',')[1]
 const flora=save()
 cvs.width=1024;cvs.height=1536
 fill('#fff');c.fillRect(0,0,1024,1536)
 for(const [x,s,w,amount] of shades){
  const cx=(x-mask.west)*4,cy=(s-mask.south)*4
  const dot=(dx,dy,sw,sh,opacity)=>{
   c.save();c.translate(cx+dx,cy+dy);c.scale(sw,sh)
   const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(0,0,0,'+opacity+')');g.addColorStop(1,'rgba(0,0,0,0)')
   fill(g);c.fillRect(-1,-1,2,2);c.restore()
  }
  dot(0,0,w*5,w*4,amount)
  dot(w*5,-w*3,w*6,w*4,amount)
  if(w>4&&amount>.45)for(let i=0;i<410;i++)dot(w*(2+r()*9),w*(-6.1+5*r()),.4+r()*2.5,.5+r()*2.4,r()*.83)
  if(w>4&&amount>.4)for(let i=0;i<74;i++)dot(w*(4+r()*7),w*(-7+7*r()),1+r()*w,1+r()*w,r()*.75)
 }
 const ao=save(.94)
 cvs.width=cvs.height=768
 fill('#aeaeae');c.fillRect(0,0,768,768)
 for(let i=0;i<39500;i++){
  const x=r()*768,y=r()*768,w=1+r()**9*12
  const v=Math.floor(71+r()*170),a=r()*3.14
  shade(x,y,w,w*(.36+r()*.52),a,'rgba('+v+','+v+','+v+',.46)')
  if(w>6&&i%3===0){
   shade(x+2,y+2,w*.84,w*.57,a,'#735947')
   shade(x,y,w*.83,w*.54,a,'#ba9c7f')
   shade(x-1,y-2,w*.71,w*.36,a,'#e6cfac')
  }
 }
 const grit=save(.8)
 return {flora,ao,grit}
}

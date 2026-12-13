import * as T from 'three'
const {Vector3:V,Color:C}=T
const point=([x,y,f])=>new V(x,y,-f)
const clamp=x=>Math.min(1,Math.max(0,x))
const ramp=(a,b,x)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v)}
const gauss=x=>Math.exp(-x*x)
let seed=611
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const brown=0x402118,black=0x221515,thread=0xe5ab6c,gold=0xd99f4c
export function sculpt(surface,part){
 const group=new T.Group(),bones=[],lookup={},batches={}
 group.name='Sienna'
 function joint(name,parent,x,y,f){
  const b=new T.Bone()
  b.name=name
  const p=point([x,y,f])
  b.userData.bindPoint=p.toArray()
  b.position.copy(p)
  if(parent)b.position.sub(new V().fromArray(lookup[parent].userData.bindPoint))
  ;(lookup[parent]||group).add(b)
  b.userData.joint=bones.length
  bones.push(b);lookup[name]=b
 }
 joint('Spine','',0,1.20,0)
 joint('Pelvis','Spine',0,1.19,-.34)
 joint('Ribs','Spine',0,1.05,.08)
 joint('Withers','Spine',0,1.365,.32)
 joint('Neck','Withers',0,1.355,.597)
 joint('Crest','Neck',0,1.595,.824)
 joint('Skull','Crest',0,1.701,1.063)
 joint('Forelock','Skull',0,1.828,1.089)
 joint('ManeA','Crest',0,1.78,.969)
 joint('ManeB','Neck',0,1.675,.721)
 joint('ManeC','Withers',0,1.49,.395)
 joint('Jaw','Skull',0,1.58,1.119)
 joint('Tail','Pelvis',0,1.294,-.796)
 joint('Switch','Tail',0,.905,-1.014)
 joint('Saddle','Spine',0,1.523,-.008)
 joint('RiderEye','Saddle',0,2.35,0)
 for(const s of [-1,1]){
  const k=s<0?'L':'R'
  joint('Ear'+k,'Skull',s*.087,1.798,1.052)
  joint('Eye'+k,'Skull',s*.154,1.71,1.257)
  joint('Nostril'+k,'Skull',s*.088,1.392,1.539)
  joint('Bit'+k,'Skull',s*.113,1.329,1.457)
  joint('Stirrup'+k,'Saddle',s*.345,.815,.071)
  joint('Hand'+k,'Saddle',s*.283,1.762,.74)
  for(const fore of [true,false]){
   const id=k+(fore?'F':'H')
   const limb=(name,parent,y,f)=>joint(id+name,parent,s*(fore?.175:.185),y,f)
   limb('Upper',fore?'Withers':'Pelvis',fore?1.114:1.244,fore?.651:-.583)
   limb('Lower',id+'Upper',fore?.864:.859,fore?.451:-.413)
   limb('Cannon',id+'Lower',fore?.534:.535,fore?.535:-.782)
   limb('Pastern',id+'Cannon',.21,fore?.513:-.752)
   limb('Hoof',id+'Pastern',.078,fore?.598:-.668)
   limb('Sole',id+'Hoof',0,fore?.598:-.668)
  }
 }
 function weight(x,y,f,i){
  const k=x<0?'L':'R',fore=f>0,id=k+(fore?'F':'H')
  const split=(n,m,a)=>({[n]:1-a,[m]:a})
  // The barrel and the moving muscle envelopes overlap under the scapula and haunch.
  if(part[i]){
   const leg=ramp(fore?1.123:1.216,fore?.88:.91,y)
   if(y<.158)return split(id+'Hoof',id+'Pastern',ramp(.088,.151,y))
   if(y<.32)return split(id+'Pastern',id+'Cannon',ramp(.166,.249,y))
   if(y<.632)return split(id+'Cannon',id+'Lower',ramp(.46,.603,y))
   if(leg>.001){
    const a=ramp(.683,.888,y)
    const fixed=1-leg
    const rear=ramp(-.10,-.54,f)
    const front=ramp(.11,.5,f)
    return {[id+'Lower']:leg*(1-a),[id+'Upper']:leg*a,Spine:fixed*(1-rear-front),[fore?'Withers':'Pelvis']:fixed*(front+rear)}
   }
  }
  if(f>.885){
   const jaw=ramp(1.96,1.828,y+.37*f)*ramp(1.11,1.36,f)
   const a=ramp(.889,1.116,f)
   return {Crest:1-a,Skull:a*(1-jaw),Jaw:a*jaw}
  }
  if(f>.36){
   const n=ramp(.48,.71,f+(y-1.42)*.18)*ramp(1.11,1.429,y)
   const a=ramp(1.409,1.7,y)
   return {Neck:n*(1-a),Crest:n*a,Withers:1-n}
  }
  if(f<-.085)return split('Spine','Pelvis',ramp(-.085,-.496,f))
  if(f>.13)return split('Spine','Withers',ramp(.13,.36,f))
  return split('Spine','Ribs',ramp(1.42,.9,y)*ramp(-.09,.015,f)*ramp(.14,.08,f))
 }
 function coat(x,y,f){
  const a=Math.abs(x)
  const dark=new C(0x32211e),honey=new C(0xe9b06c)
  let c=new C(0xb77542).lerp(honey,.29+.14*Math.sin(f*4)+.084*Math.sin(y*17+f*9))
  if(y<.93){
   c.lerp(new C(0xedbf88),ramp(.94,.66,y)*ramp(.5,.18,Math.abs(f)))
   const bar=Math.sin(y*124+f*14+Math.sin(x*46)*.45)
   c.lerp(dark,ramp(.789,.38,y)*(.96+.04*Math.cos(f*64)))
   c.lerp(dark,.52*ramp(.49,.62,y)*ramp(.806,.705,y)*ramp(.45,.95,bar))
  }
  c.lerp(dark,.88*ramp(1.3,1.43,y)*ramp(.042,.01,a)*ramp(.48,.23,f))
  c.lerp(new C(0x70432b),.42*ramp(.61,.85,f)*ramp(1.44,1.67,y))
  if(f>.97){
   const eye=gauss((f-1.256)/.074)*gauss((y-1.71)/.062)
   c.lerp(new C(0x20181a),eye*.94)
   c.lerp(new C(0x382a29),ramp(1.31,1.54,f)*ramp(1.55,1.394,y))
   c.lerp(new C(0x473332),ramp(1.46,1.285,y)*ramp(1.22,1.42,f))
   const blaze=gauss((x+.008*Math.sin(y*48))/.024)*gauss((y-1.726)/.044)
   c.lerp(new C(0xffebc4),ramp(1.176,1.3,f)*ramp(.21,.48,blaze))
  }
  // Occlusion under the belly, chest and the overhang of the mane.
  const shade=1-.26*ramp(.945,.665,y)*ramp(.28,.05,a)*ramp(.56,.19,Math.abs(f))
  const roots=gauss((y-1.265-.552*f)/.109)*ramp(.26,.48,f)*ramp(1.18,1.01,f)
  c.lerp(new C(0x42231c),.42*roots)
  return c.multiplyScalar(shade).multiplyScalar(.928+.075*random()+.05*Math.cos(37*f+y*23)*Math.sin(x*32+8*y))
 }
 // Combine by surface response. Skin, hair, leather, metal and wet corneas share one skeleton.
 function add(g,mat,col,weights){
  const a=batches[mat]??={p:[],i:[],c:[],j:[],w:[],u:[]}
  const pos=g.attributes.position,uv=g.attributes.uv
  const base=a.p.length/3
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const c=typeof col==='function'?col(x,y,-z,i):new C(col)
   const links=typeof weights==='function'?weights(x,y,-z,i):{[weights]:1}
   const valid=Object.entries(links).filter(v=>v[1]>0)
   const total=valid.reduce((sum,[,v])=>sum+v,0)
   if(!total||valid.length>4)throw Error('invalid skin')
   for(let k=0;k<4;k++){
    a.j.push(k<valid.length?lookup[valid[k][0]].userData.joint:0)
    a.w.push(k<valid.length?valid[k][1]/total:0)
   }
   a.p.push(x,y,z)
   a.c.push(c.r,c.g,c.b)
   a.u.push(uv?.getX(i)||0,uv?.getY(i)||0)
  }
  if(g.index)for(const idx of g.index.array)a.i.push(base+idx)
  else for(let i=0;i<pos.count;i++)a.i.push(base+i)
 }
 function oval(pos,radii,mat,col,bone,rx=0,ry=0,n=10,m=6){
  const g=new T.SphereGeometry(1,n,m).scale(...radii).rotateX(rx).rotateY(ry)
  add(g.translate(...point(pos).toArray()),mat,col,bone)
 }
 function path(pts,r,mat,col,bone,n=9,m=5,flatten=1,end=1){
  const curve=new T.CatmullRomCurve3(pts.map(point))
  const g=new T.TubeGeometry(curve,n,r,m,false)
  const a=g.attributes.position
  const v=new V()
  for(let i=0;i<=n;i++){
   const p=curve.getPointAt(i/n)
   for(let j=0;j<=m;j++){
    const k=i*(m+1)+j
    v.fromBufferAttribute(a,k).sub(p).multiplyScalar(1+(end-1)*(i/n)**2)
    v.y*=flatten;v.add(p)
    a.setXYZ(k,v.x,v.y,v.z)
   }
  }
  add(g,mat,col,bone)
 }
 // A narrow convex ribbon with the UV axis following each lock. A few short
 // flyaways share the same material. The back edge tapers out before the tip.
 function lock(pts,r,col,bone,n=12){
  const curve=new T.CatmullRomCurve3(pts.map(point))
  const p=[],uv=[],idx=[]
  const seed=random()*.95,s=pts[2][0]>0?1:-1
  for(let i=0;i<=n;i++){
   const t=i/n,center=curve.getPointAt(t),axis=curve.getTangentAt(t)
   const span=new V(0,-.42,1).cross(axis).cross(axis).normalize()
   const normal=new V().crossVectors(axis,span).normalize()
   const w=r*(.19+.81*Math.sin(Math.PI*t)**.44)*(1-.98*t**4)
   for(let j=-1;j<=1;j++){
    const v=center.clone().addScaledVector(span,j*w).addScaledVector(normal,s*(1-j*j)*w*.28)
    p.push(v.x,v.y,v.z)
    uv.push(t,seed+(j+1)*.067)
    const a=p.length/3-1
    if(i&&j>-1)idx.push(a-4,a-3,a,a-4,a,a-1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  add(g,'Hair',(x,y,f,i)=>new C(col).multiplyScalar(i%3===1?1.16:.81),bone)
 }
 function rings(rows,n,mat,col,bone){
  const p=[],idx=[],uv=[]
  for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
   const [x,y,f,w,r]=rows[j],angle=i*2*Math.PI/n
   p.push(x+w*Math.cos(angle),y,-f-r*Math.sin(angle))
   uv.push(i/n,j/(rows.length-1))
   const k=j*n+i,l=j*n+(i+1)%n
   if(j)idx.push(k-n,l-n,k,k,l-n,l)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  add(g,mat,col,bone)
 }
 add(surface,'Hide',coat,weight)
 for(const s of [-1,1]){
  const k=s<0?'L':'R'
  for(const fore of [true,false]){
   const id=k+(fore?'F':'H'),x=s*(fore?.175:.185),f=fore?.598:-.668
   rings([[x,.001,f,.003,.003],[x,.001,f+.015,.065,.086],[x,.013,f+.016,.068,.086],
     [x,.08,f-.011,.055,.063],[x,.104,f-.023,.052,.058],[x,.111,f-.023,.041,.038]],
    14,'Horn',(a,b,c,i)=>new C(b<.01?0x201a1a:b>.09?0x463228:0x635244).multiplyScalar(.84+.24*Math.sin(i*8.1)),id+'Hoof')
  }
  const ear='Ear'+k
  rings([[s*.086,1.769,1.052,.036,.032],[s*.086,1.815,1.058,.046,.041],
    [s*.1,1.859,1.073,.05,.037],[s*.112,1.914,1.087,.047,.031],
    [s*.121,1.965,1.103,.033,.023],[s*.129,2.004,1.125,.014,.013],
    [s*.132,2.016,1.14,.002,.002]],16,'Hide',(x,y,f,i)=>{
     const color=new C(0xb46b38).lerp(new C(0x2a1714),ramp(1.821,2.01,y))
     return color.lerp(new C(0x26181a),ramp(.046,.008,Math.abs(x)-.067)*.4)
    },ear)
  oval([s*.109,1.914,1.111],[.036,.088,.013],'Hide',0x52302a,ear,-.24)
  for(let j=0;j<10;j++){
   const t=j/10
   path([[s*(.071+t*.063),1.87,1.11],[s*(.074+t*.061),1.916+random()*.04,1.13]],
    .002,'Hair',0xe0b381,ear,2,3,1,.03)
  }
  // Orbit, eyelid margins, limbal ring, pupil and a tiny corneal highlight.
  const eye='Eye'+k,nose='Nostril'+k
  oval([s*.145,1.71,1.257],[.015,.018,.034],'Glass',0x291617,eye,0,.24*s,12,7)
  oval([s*.155,1.71,1.264],[.007,.014,.020],'Glass',0x693519,eye,0,.25*s,8,5)
  oval([s*.16,1.71,1.266],[.003,.005,.015],'Glass',0x090811,eye)
  oval([s*.162,1.717,1.27],[.0026,.0033,.0044],'Glass',0xf6e7cb,eye,0,0,6,4)
  for(const v of [-1,1])path([[s*.144,1.706,1.222],[s*.157,1.71+v*.018,1.248],[s*.149,1.712+v*.012,1.274],[s*.135,1.707,1.295]],.005,'Hide',0x39221d,eye,9,4)
  path([[s*.141,1.721,1.213],[s*.152,1.744,1.24],[s*.137,1.747,1.272],[s*.115,1.725,1.304]], .006,'Hide',0x71452d,'Skull',10,5,1,.3)
  for(let j=0;j<9;j++){
   const t=j/8
   path([[s*(.156-.008*t),1.727,1.236+.036*t],[s*(.173-.009*t),1.736-t*.007,1.233+.039*t]],.001,'Hair',0x231815,eye,2,3,1,.1)
  }
  oval([s*.09,1.392,1.54],[.017,.026,.041],'Horn',0x150f12,nose,-.53,s*.574)
  path([[s*.097,1.361,1.54],[s*.109,1.393,1.516],[s*.097,1.42,1.532],[s*.072,1.404,1.57],[s*.06,1.371,1.57]],.008,'Hide',0x694839,nose,12,5,1,.3)
  path([[s*.09,1.331,1.433],[s*.095,1.31,1.47],[s*.081,1.289,1.503],[s*.048,1.285,1.531],[0,1.286,1.538]],.005,'Horn',0x251818,'Jaw',10,4)
  for(let j=0;j<8;j++){
   const t=j/8
   path([[s*.078,1.31+t*.037,1.486],[s*(.113+.03*random()),1.286+t*.04,1.528+random()*.044]],.00078,'Hair',0x987b61,'Jaw',2,3,1,.06)
  }
 }
 // Flow from the whorl between the ears to the withers.
 path([[0,1.8,1.062],[0,1.81,.971],[0,1.716,.764],[0,1.568,.513],[0,1.453,.332]],.072,'Hair',0x261916,(x,y,f)=>weight(x,y,f,-1),14,8,1.27,.18)
 const locks=[0x24191a,0x271917,0x39231f,0x241715,0x392624,0x51352b]
 for(let i=0;i<93;i++){
  const t=i/93, f=1.078-.745*t
  const y=1.834-.377*t+.023*Math.sin(t*6.1)
  const s=random()<.82?1:-1
  const w=s*(.142+.145*t)*(.58+random()*.46)
  const r=.018+random()*.02,a=random()*.042
  const links=(x,y,f,j)=>{
   const v=ramp(.11,.62,t),u=ramp(.58,.98,t)
   return {ManeA:1-v,ManeB:v*(1-u),ManeC:u*v}
  }
  const pts=[[0,y-.046,f],[w*.18,y+.044+a,f-.046],[w*.71,y+.023+a,f-.122],
    [w,y-.071,f-.158-random()*.044],[w*1.05,y-.14-random()*.17,f-.236-random()*.084]]
  lock(pts,r,locks[i%6],links)
  if(i%2===0)lock(pts.map(([x,y,f])=>[x+s*.008,y+r*.5,f-.014]),.003,i%6?0x684332:0x8b6146,links,8)
 }
 for(let i=0;i<14;i++){
  const x=random()*.109-.054
  path([[x*.34,1.797,1.09],[x,1.836,1.141],[x+.024,1.80,1.237],[x-.02,1.739-random()*.068,1.355]],.009+random()*.008,'Hair',locks[i%5],'Forelock',6,4,1,.013)
 }
 for(let i=0;i<33;i++){
  const x=random()*.226-.113,a=random()*.18
  const hair=(x,y)=>({Tail:ramp(.68,1.02,y),Switch:ramp(1.02,.68,y)})
  path([[x*.39,1.277,-.738],[x*.74,1.34,-.953],[x,1.137,-.989-a*.34],
    [x*.84+.035,.722,-1.014-a*.55],[x*1.34-.02,.285+random()*.33,-1.086-a]],
   .021+random()*.023,'Hair',locks[i%5],hair,8,4,1,.086)
 }
 // Oiled leather headstall, rolled edges, brass conchos and curb rings.
 for(const s of [-1,1]){
  const k=s<0?'L':'R',bit='Bit'+k
  function strap(points,r=.014){
   path(points,r,'Leather',brown,'Skull',13,6)
   path(points.map(([x,y,f])=>[x+s*r*.84,y+.003,f-.003]),.00175,'Leather',thread,'Skull',13,3)
  }
  strap([[0,1.809,.994],[s*.104,1.781,.988],[s*.142,1.733,1.066],[s*.16,1.635,1.136],[s*.157,1.536,1.211],[s*.111,1.413,1.36],[s*.114,1.334,1.455]],.017)
  strap([[s*.139,1.736,1.067],[s*.13,1.762,1.18],[s*.096,1.79,1.239],[s*.059,1.795,1.248],[0,1.799,1.254]],.013)
  strap([[0,1.512,1.469],[s*.074,1.479,1.445],[s*.104,1.416,1.397],[s*.091,1.364,1.337],[0,1.318,1.305]],.014)
  strap([[s*.136,1.716,1.05],[s*.144,1.631,1.06],[s*.134,1.487,1.109],[s*.104,1.421,1.165],[0,1.407,1.191]],.009)
  for(const [x,y,f,r] of [[.113,1.329,1.457,.038],[.16,1.63,1.144,.022],[.141,1.737,1.075,.024]]){
   add(new T.TorusGeometry(r,.004,4,12).rotateY(1.55).translate(s*x,y,-f),'Brass',gold,r> .03?bit:'Skull')
  }
  oval([s*.149,1.744,1.075],[.007,.019,.019],'Brass',gold,'Skull')
  // Brass rosettes at the poll catch the light in the saddle view.
  oval([s*.121,1.762,.988],[.009,.022,.022],'Brass',gold,'Skull',0,0,9,6)
  oval([s*.123,1.761,.979],[.012,.013,.012],'Leather',0x8d3119,'Skull',0,0,7,5)
  for(let j=0;j<7;j++)oval([s*.17,1.635+j*.012,1.14-j*.008],[.003,.002,.002],'Brass',thread,'Skull',0,0,5,3)
 }
 // Contoured wool pad and saddle skirts wrap around the barrel.
 function skirt(length,width,up,color,mat){
  const p=[],idx=[]
  for(let i=0;i<=14;i++)for(let j=0;j<=12;j++){
   const u=i/7-1,v=j/6-1
   const angle=u*width
   const x=.355*Math.sin(angle),y=1.056+.394*Math.cos(angle)+up+.04*v*v
   const f=v*length*(1-.054*u**6)-.03
   p.push(x,y,-f)
   const a=i*13+j
   if(i&&j)idx.push(a-14,a-1,a,a-14,a,a-13)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx)
  add(g,mat,color,'Saddle')
 }
 skirt(.388,1.186,.02,(x,y,f,i)=>new C(i%13===0||i%13===12||Math.abs(x)>.321?0xe3ae63:0x8d241e),'Felt')
 skirt(.33,1.014,.051,0x522918,'Leather')
 oval([0,1.493,-.014],[.206,.079,.337],'Leather',brown,'Saddle')
 oval([0,1.546,-.266],[.212,.093,.068],'Leather',0x743b21,'Saddle',.45)
 oval([0,1.565,.233],[.202,.072,.067],'Leather',0x743b21,'Saddle')
 for(const s of [-1,1]){
  const k=s<0?'L':'R'
  const strap=[[s*.14,1.55,.172],[s*.296,1.366,.11],[s*.357,1.107,.078],[s*.345,.895,.07]]
  path(strap,.032,'Leather',0x683319,'Saddle',8,5)
  path(strap.map(([x,y,f])=>[x+s*.027,y,f+.012]),.0024,'Leather',thread,'Saddle',8,3)
  path([[s*.215,1.421,.214],[s*.331,1.173,.196],[s*.334,.971,.186],[s*.22,.758,.189],[0,.647,.192]], .039,'Leather',brown,'Saddle',12,6)
  path([[s*.345,.909,.07],[s*.345,.868,.14],[s*.345,.764,.15],[s*.345,.753,-.021],[s*.345,.876,.004],[s*.345,.909,.07]],.012,'Brass',gold,'Stirrup'+k,12,5)
  oval([s*.319,1.315,.099],[.013,.032,.032],'Brass',gold,'Saddle')
 }
 const parameters={Hide:[.62,0],Hair:[.49,0],Leather:[.54,.07],Horn:[.71,0],Felt:[.91,0],Brass:[.31,.65],Glass:[.14,.12]}
 group.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(bones)
 let total=0
 for(const [name,b] of Object.entries(batches)){
  const g=new T.BufferGeometry(),[roughness,metalness]=parameters[name]
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(b.c.map(c=>Math.round(clamp(c)*255)),3,true))
  g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(b.j,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(b.w,4))
  g.setIndex(b.i);g.computeVertexNormals()
  const nn=g.attributes.normal
  for(let i=0;i<nn.count;i++){
   if(!nn.getX(i)&&!nn.getY(i)&&!nn.getZ(i))nn.setXYZ(i,0,1,0)
  }
  if(name==='Hide'){
   const v=new V(),hint=new V()
   for(let i=0;i<part.length;i++){
    if(!part[i])continue
    v.fromBufferAttribute(g.attributes.position,i)
    const t=ramp(.692,.922,v.y)
    if(!t)continue
    hint.set(v.x*3.9,(v.y-1.11)*2.8,(v.z-(v.z<0?-.456:.591))*2.4).normalize()
    v.fromBufferAttribute(nn,i).lerp(hint,t*.84).normalize()
    nn.setXYZ(i,v.x,v.y,v.z)
   }
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide})
  mat.name=name
  const mesh=new T.SkinnedMesh(g,mat)
  mesh.name='Mare_'+name
  group.add(mesh)
  mesh.bind(skeleton)
  total+=b.i.length/3
  console.log(name,b.i.length/3)
 }
 console.log('mare triangles',total,'bones',bones.length)
 return {group,lookup,bones}
}

import * as T from 'three'

// Profiles in millimetres, in a right hand's frame. X is the back of the
// glove, Y runs up the knuckles, -Z points towards the bit. Mirror at the wrist.
type Ring=[x:number,y:number,z:number,radius:number,depth:number,shade:number,material?:number]
const hide=0,welt=1,sleeve=2,braid=3,brass=4
const kits=[
 [0x985532,0x532819,0x2c625c,0x93d1b7],
 [0xad6032,0x622f20,0xb4512e,0xffbd57],
 [0x633950,0x351f35,0x344994,0xffe2a1]
]
const up=new T.Vector3(0,1,0),across=new T.Vector3(1,0,0)

export function ridingGlove(side:number,short=false){
 const position:number[]=[],index:number[]=[],tones:number[]=[],shades:number[]=[]
 // Middle/ring contact, thumb/index lock, little finger, forearm bend.
 const flex:number[][]=[[],[],[],[]]
 // Sweep elliptical rings along each digit. The crease at each joint and
 // darker sides of the fingers remain readable even in soft skylight.
 function sweep(rings:Ring[],n:number,axis=up,bend?:T.Vector3,channel=0){
  const centers=rings.map(([x,y,z])=>new T.Vector3(x,y,z))
  const u=axis.clone(),v=new T.Vector3(),tangent=new T.Vector3()
  const first=position.length/3
  for(let i=0;i<rings.length;i++){
   const [x,y,z,a,b,shade,tone=hide]=rings[i]
   tangent.subVectors(centers[Math.min(i+1,rings.length-1)],centers[Math.max(0,i-1)]).normalize()
   v.crossVectors(tangent,u).normalize()
   u.crossVectors(v,tangent).normalize()
   const k=position.length/3
   const weight=i/(rings.length-1)
   for(let j=0;j<n;j++){
    const angle=j*2*Math.PI/n,c=Math.cos(angle),s=Math.sin(angle)
    const r=a*c,d=b*s
    position.push((x+u.x*r+v.x*d)*.001,(y+u.y*r+v.y*d)*.001,(z+u.z*r+v.z*d)*.001)
    const w=weight*weight*.001
    for(let k=0;k<flex.length;k++){
     if(bend&&channel===k)flex[k].push(bend.x*w,bend.y*w,bend.z*w)
     else if(k===3&&tone===sleeve&&!short){
      const lever=Math.max(0,z-155)*.001
      flex[k].push(-.17*lever,-.21*lever,.05*lever)
     }else flex[k].push(0,0,0)
    }
    tones.push(tone)
    shades.push(shade*(bend?1.08-.64*c*c:1+.11*c))
    if(i){
     const l=k+j,m=k+(j+1)%n
     index.push(l-n,m-n,l,m-n,m,l)
    }
   }
  }
  const last=position.length/3-n
  for(let j=1;j<n-1;j++)index.push(first,first+j+1,first+j,last,last+j,last+j+1)
 }

 // Heel, palm pad and the tapered back of the metacarpals.
 sweep([
  [17,0,-44,36,13,.63],[19,1,-37,46,23,.97],[16,0,-20,52,29,1.15],
  [11,-1,-4,54,34,1.12],[10,-1,10,54,37,1.02],[6,-2,22,51,38,.96],[5,-3,43,48,40,.82],
  [7,-5,59,45,41,.73],[10,-6,85,45,43,.68]
 ],12)
 // Four different lengths, with the little finger lower and more tightly curled.
 for(let i=0;i<4;i++){
  const y=[40,13,-14,-39][i],z=[0,-4,0,10][i],r=[15,15.4,14.5,12.6][i]
  sweep([
   [15,y*.77,20+z,r*.8,10,.72],[24,y*.96,1+z,r,15,.99],
   [27,y,-30+z,r,17,1.05],[22,y,-48+z,r,16,1.24],
   [10,y,-55+z,r*.89,13,.83],[-4,y,-56+z,r,15,1.05],[-19,y,-52+z,r,14,1.13],
   [-29,y,-43+z,r*.89,12,.77],[-33,y,-30+z,r*.97,13,.99],
   [-32,y,-17+z,r*.86,12,.82],[-27,y,-10+z,6,7,.46]
  ],7,up,new T.Vector3(7+2*i,i===3?6:1,-7),i===0?1:i===3?2:0)
 }
 // Opposing thumb starts at the thenar pad and presses the folded leather
 // against the index. Its tip stays distinct from the curled fingertips.
 sweep([
  [-6,9,36,22,20,.68],[-21,21,24,23,20,.91],[-33,35,11,21,19,1.08],
  [-40,48,-3,18,19,1.15],[-39,56,-18,17,17,.89],[-32,60,-34,17,17,1.2],
  [-20,60,-47,16,16,1.32],[-8,58,-53,13,13,1.16],[-2,55,-56,6,6,.82]
 ],9,across,new T.Vector3(5,-9,3),1)

 // Extended gauntlet, rolled keeper, contrasting cuff and gathered shirt.
 const cuff:Ring[]=[
  [6,-4,50,48,43,.55,welt],[7,-4,55,50,46,1.13],[8,-5,64,49,45,.85],
  [9,-5,66,51,47,.7,welt],[10,-5,70,52,48,1.3,welt],[13,-6,89,53,49,1.21,welt],
  [14,-6,91,52,47,.62,welt],[15,-6,94,52,49,1.03],[17,-7,107,55,51,1.16],
  [17,-7,111,56,53,.6,welt],[17,-8,114,59,55,.64,sleeve],[17,-8,119,60,56,1.1,sleeve],
  [17,-9,123,60,56,1.15,braid],[17,-9,129,60,56,1.2,braid],
  [17,-9,131,60,56,1,sleeve],[17,-10,141,61,57,.91,sleeve],
  [17,-10,144,62,58,1,braid],[17,-10,147,62,58,1,braid],
  [17,-11,149,61,57,.62,sleeve],[16,-12,157,69,62,1.16,sleeve],
  [14,-14,172,68,65,.72,sleeve],[11,-18,193,74,67,1.07,sleeve],
  [-2,-30,297,79,72,.93,sleeve],[-40,-60,522,90,85,.89,sleeve],[-121,-87,820,101,91,.75,sleeve]
 ]
 const cuffStart=tones.length
 sweep(short?cuff.slice(0,11):cuff,10)
 // A burnished press stud on the keeper, with a raised rolled rim.
 sweep([
  [10,41,79,13,13,.54,welt],[10,47,79,13,13,.75,brass],[10,49,79,11,11,1.35,brass],
  [10,50,79,8,8,.72,brass],[10,52,79,6,6,1.45,brass]
 ],8,across)

 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setIndex(index);g.computeVertexNormals()
 g.morphTargetsRelative=true
 g.morphAttributes.position=flex.map(values=>new T.Float32BufferAttribute(values,3))
 const colors=new T.Float32BufferAttribute(new Float32Array(tones.length*3),3)
 g.setAttribute('color',colors)
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.68}))
 // Use the unbent glove coordinates so the saddle stitches move with the wrist.
 mesh.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 leatherPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nleatherPos=position*1000.;')
  shader.fragmentShader='varying vec3 leatherPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 g=leatherPos;
   float around=atan(g.x-11.,g.y+6.);
   float keeper=abs(g.z+.14*(g.x-11.)-.04*(g.y+6.)-78.);
   float line=abs(keeper-7.2);
   float aa=max(.35,fwidth(line)*.5);
   float thread=(1.-smoothstep(.2,.96+aa,line))*smoothstep(-.72,-.08,cos(around*32.));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.53,.24),thread*.80);
  `)
 }
 mesh.scale.x=side
 mesh.castShadow=mesh.receiveShadow=true
 mesh.name='Riding glove'
 let style=-1,scarlet=false
 function dress(outfit:number,wear=false){
  if(style===outfit&&wear===scarlet)return
  scarlet=wear
  style=outfit
  const palette=[...kits[style],0xfab95b].map(hex=>new T.Color(hex))
  const red=new T.Color(0xd73729),cream=new T.Color(0xffe9be)
  for(let i=0;i<tones.length;i++){
   const c=wear&&tones[i]===braid?red:wear&&tones[i]===sleeve&&i<cuffStart+180?cream:palette[tones[i]],k=shades[i]
   colors.setXYZ(i,c.r*k,c.g*k,c.b*k)
  }
  colors.needsUpdate=true
 }
 dress(0)
 function squeeze(amount:number,pinch=.6+.28*amount,little=amount,flexion=0){
  const weights=mesh.morphTargetInfluences!
  weights[0]=amount;weights[1]=pinch;weights[2]=little;weights[3]=flexion
 }
 return {mesh,dress,squeeze}
}

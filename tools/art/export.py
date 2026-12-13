"""Build the original dun mare. Run from Wildrein using Python with NumPy and Node.
The optional --blend pass also writes a fresh editable Blender file from the raw GLB.
"""
from pathlib import Path
import os, sys, subprocess, shutil
import numpy as np
root=Path(__file__).resolve().parents[2]
os.chdir(root)
out=Path('assets-src/mustang')
for path in [out,Path('review/P02'),Path('public/packs/mustang')]:path.mkdir(exist_ok=True,parents=True)

# Implicit sculpture in (right, up, forward). Dimensions are in metres.
step=.011
axes=[np.arange(a,b,step,dtype=np.float32) for a,b in [(-.49,.49),(-.04,2.03),(-1.23,1.74)]]
field=np.full([len(a) for a in axes],1,np.float32)
def region(bounds):
    cuts=tuple(slice(int(np.searchsorted(a,lo)),int(np.searchsorted(a,hi))) for a,(lo,hi) in zip(axes,bounds))
    x,y,f=[a[c] for c,a in zip(cuts,axes)]
    return field[cuts],x[:,None,None],y[None,:,None],f[None,None,:]
def fuse(vol,d,k):
    h=np.maximum(0,k-np.abs(vol-d))
    vol[:]=np.minimum(vol,d)-h*h/(4*k)
def muscle(x,y,f,rx,ry,rf,tilt=0,blend=.041):
    size=max(ry,rf)+blend*1.4
    m,X,Y,F=region([(x-rx-blend*1.4,x+rx+blend*1.4),(y-size,y+size),(f-size,f+size)])
    c,s=np.cos(tilt),np.sin(tilt)
    v=(Y-y)*c+(F-f)*s
    u=(F-f)*c-(Y-y)*s
    d=(np.sqrt(((X-x)/rx)**2+(v/ry)**2+(u/rf)**2)-1)*min(rx,ry,rf)
    fuse(m,d,blend)

def loft(sections,k=.04,axis='vertical',side=0):
    # station, lateral centre, sagittal centre, transverse and sagittal radii
    rows=np.asarray(sections)
    lo,hi=rows[:,0].min(),rows[:,0].max()
    b=rows[:,2]-rows[:,4];t=rows[:,2]+rows[:,4]
    a=rows[:,1]*side
    bounds=[(min(a-rows[:,3])-.14,max(a+rows[:,3])+.14),(lo-.14,hi+.14),(b.min()-.14,t.max()+.14)]
    if axis=='spine':bounds[1:]=bounds[1:][::-1]
    if axis=='face':bounds[1:]=[(1.08,1.98),(.74,1.76)]
    m,X,Y,F=region(bounds)
    v,u=Y,F
    if axis=='spine':v,u=F,Y
    if axis=='face':
        v=(F-1.087)*.686-(Y-1.741)*.728
        u=(F-1.087)*.728+(Y-1.741)*.686
    cx,cu,w,r=[np.interp(v,rows[:,0],column).astype('f') for column in rows.T[1:]]
    d=(np.sqrt(((X-side*cx)/w)**2+((u-cu)/r)**2)-1)*np.minimum(w,r)
    fuse(m,np.maximum(d,np.maximum(lo-v,v-hi)),k)

pieces=[]
def sculpt():
    loft([(-.939,0,1.146,.045,.054),(-.92,0,1.153,.128,.158),(-.88,0,1.159,.207,.231),
       (-.80,0,1.163,.265,.292),(-.69,0,1.187,.303,.31),(-.58,0,1.202,.313,.308),
       (-.43,0,1.19,.281,.289),(-.29,0,1.119,.258,.314),(-.16,0,1.084,.288,.344),
       (.01,0,1.054,.328,.371),(.18,0,1.057,.334,.399),(.35,0,1.074,.309,.428),
       (.475,0,1.085,.279,.405),(.62,0,1.066,.245,.345),(.744,0,1.076,.174,.245),
       (.791,0,1.10,.073,.157),(.812,0,1.13,.02,.052)],.065,'spine')
    loft([(1.018,0,.573,.177,.19),(1.198,0,.569,.218,.30),(1.34,0,.609,.222,.33),
          (1.426,0,.64,.209,.354),(1.514,0,.72,.177,.308),(1.607,0,.798,.148,.255),
          (1.691,0,.879,.124,.202),(1.758,0,.96,.111,.163),(1.809,0,1.014,.093,.109),
          (1.842,0,1.043,.033,.05)],.084)
    loft([(-.111,0,-.033,.053,.044),(-.064,0,-.023,.095,.104),(.00,0,-.019,.13,.145),
          (.077,0,-.012,.152,.177),(.147,0,-.019,.142,.188),(.192,0,-.029,.132,.19),
          (.224,0,-.031,.124,.18),(.287,0,-.022,.097,.147),(.358,0,-.013,.09,.132),
          (.435,0,-.003,.081,.122),(.511,0,.006,.094,.118),(.553,0,.011,.10,.105),
          (.592,0,.01,.095,.094),(.62,0,.016,.079,.075),(.638,0,.019,.04,.045),
          (.646,0,.024,.014,.025)],.044,'face')
    for s in (-1,1):
        # Scapula, deltoid, triceps, haunch, gluteus, biceps femoris, gaskin.
        muscle(.173*s,1.18,.487,.135,.307,.211,-.49,.043)
        muscle(.146*s,1.033,.645,.136,.20,.135,.36,.047)
        muscle(.198*s,1.025,.414,.114,.204,.14,-.23,.045)
        muscle(.172*s,1.162,-.624,.159,.329,.28,.21,.062)
        muscle(.202*s,1.008,-.705,.116,.289,.156,-.28,.046)
        muscle(.20*s,1.073,-.486,.123,.276,.16,-.31,.046)
        # Neck ridge, jugular channel, jaw, orbit and muzzle.
        muscle(.137*s,1.417,.764,.073,.281,.084,.785,.047)
        muscle(.092*s,1.592,1.081,.055,.128,.125,.13,.024)
        muscle(.105*s,1.714,1.243,.048,.061,.077,.38,.032)
        muscle(.063*s,1.401,1.51,.045,.062,.057,.61,.017)
        muscle(.037*s,1.285,1.422,.046,.046,.068,.43,.022)
    surface(0)
    field.fill(1)
    for s in (-1,1):
        loft([(.062,.172,.589,.031,.041),(.112,.172,.574,.048,.054),(.16,.173,.54,.043,.047),
              (.206,.174,.511,.052,.059),(.24,.174,.511,.045,.048),(.295,.175,.519,.032,.044),
              (.425,.177,.528,.035,.043),(.495,.179,.537,.04,.043),(.534,.181,.535,.048,.055),
              (.57,.182,.528,.047,.057),(.618,.186,.524,.048,.059),(.695,.191,.503,.071,.086),
              (.77,.192,.478,.088,.112),(.85,.187,.451,.09,.125),(.95,.166,.462,.104,.155),
              (1.03,.155,.504,.108,.135),(1.101,.15,.542,.077,.093),(1.163,.139,.547,.027,.034)],.036,side=s)
        loft([(.063,.181,-.676,.032,.039),(.117,.181,-.699,.047,.051),(.172,.183,-.74,.041,.046),
              (.215,.182,-.755,.051,.06),(.259,.184,-.76,.04,.046),(.404,.186,-.772,.033,.047),
              (.468,.187,-.78,.043,.05),(.524,.189,-.786,.053,.065),(.577,.192,-.772,.052,.081),
              (.635,.197,-.716,.062,.087),(.72,.208,-.642,.085,.127),(.814,.217,-.562,.098,.163),
              (.86,.218,-.506,.111,.185),(.943,.209,-.54,.117,.212),(1.066,.187,-.601,.126,.188),
              (1.16,.168,-.638,.093,.116),(1.223,.158,-.629,.035,.035)],.043,side=s)
        muscle(.194*s,.588,-.816,.038,.064,.043,-.25,.017)
        muscle(.214*s,.86,-.385,.08,.104,.092,.035,.032)
        muscle(.177*s,.857,.359,.066,.114,.069,-.16,.026)
        muscle(.195*s,.361,.487,.013,.114,.011,-.04,.009)
        muscle(.199*s,.376,-.805,.015,.123,.012,-.1,.009)

def surface(limb):
    # One vertex per sign-changing cell, placed at the average edge crossing.
    ins=field<0
    corners=np.array(np.unravel_index(np.arange(8),(2,2,2))).T
    lo=ins[:-1,:-1,:-1]
    crossing=np.zeros_like(lo)
    for d in corners[1:]:
        crossing|=lo!=ins[tuple(slice(i,i+n) for i,n in zip(d,lo.shape))]
    cells=np.array(np.where(crossing)).T
    ids=np.zeros(field.shape,np.int32)-1
    ids[tuple(cells.T)]=np.arange(len(cells))
    avg=np.zeros_like(cells,dtype=float)
    total=np.zeros((len(cells),1))
    faces=[]
    for dim in range(3):
        forward=np.eye(3,dtype=int)[dim]
        for c in corners[corners[:,dim]==0]:
            u=field[tuple((cells+c).T)];v=field[tuple((cells+c+forward).T)]
            active=(u<0)!=(v<0)
            avg[active]+=c+forward*(u[active]/(u[active]-v[active]))[:,None]
            total[active]+=1
            if not np.any(c):
                edge=cells[active]
                a=np.roll(forward,1); b=np.roll(forward,2)
                q=np.stack([ids[tuple((edge+t).T)] for t in [0,-a,-a-b,-b]],1)
                q[u[active]<0]=q[u[active]<0,::-1] # mirror sagittal axis into -Z
                faces.extend([q[:,[0,1,2]],q[:,[0,2,3]]])
    loc=(cells+avg/total)*step+[a[0] for a in axes]
    loc[:,2]*=-1
    tri=np.concatenate(faces)
    assert np.min(tri)>=0
    # Short Laplacian pass removes stair-stepping but preserves tendon landmarks.
    source=tri.ravel();dest=tri[:,[1,2,0]].ravel()
    cnt=np.bincount(source)
    for _ in range(3):
        mean=np.stack([np.bincount(source,weights=loc[dest,i])/cnt for i in range(3)],1)
        loc+=.44*(mean-loc)
    pieces.append((loc,tri,limb))
    print('source surface',len(loc),'vertices',len(tri),'triangles')

if '--reuse' not in sys.argv:
    sculpt()
    surface(1)
    np.concatenate([v for v,_,_ in pieces]).astype('<f4').tofile(out/'surface.f32')
    np.concatenate([pieces[0][1],pieces[1][1]+len(pieces[0][0])]).astype('<u4').tofile(out/'surface.u32')
    (out/'surface.count').write_text(str(len(pieces[0][0])))
subprocess.run(['node','tools/art/bake.mjs']+sys.argv[1:],check=True)
if '--blend' in sys.argv:
    blender=shutil.which('blender') or os.getenv('BLENDER_EXE') or r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
    subprocess.run([blender,'--background','--factory-startup','--disable-autoexec','--python-exit-code','1',
                    '--python',str(root/'tools/art/master.py')],check=True)

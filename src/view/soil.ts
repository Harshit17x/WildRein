// Linear albedo at the contact point. Render the path and its airborne soil from the same samples.
export const valleyClay=`
   vec2 xz=p.xz;
   vec3 soil=texture2D(grit,xz*.155).rgb;
   float broad=texture2D(grit,xz*.032).g-.675;
   float shade=pow(texture2D(shadeTex,shadowUv(p)).r,1.9);
   float fringe=(soil.r-.66)*.98+broad*1.68;
   float d=abs(road.x+.145*sin(p.z*.32)+fringe*.29);
   float main=1.-smoothstep(-.83,.65,d-road.y+fringe);
   float detour=(1.-smoothstep(1.15,1.99,abs(d-road.z)+fringe))*road.w;
   float weight=max(main,detour);
   float lane=(1.-smoothstep(.105,.54,abs(d-1.21-.13*cos(p.z*.72)+fringe*.19)))*main;
   vec3 clay=mix(vec3(.52,.312,.195),vec3(.786,.552,.327),.22+lane*.37+broad*1.14);
   clay*=.44+soil*.83;
   clay*=1.-.34*smoothstep(2.1,3.8,d);
`

export const raceClay=`
   vec3 soil=texture2D(grit,local.xz*.155).rgb;
   float grain=texture2D(grit,local.xz*.028).g-.65;
   float d=abs(road.x+.153*sin(.34*road.y)+.11*grain);
   float margin=1.-smoothstep(-.52,.66,d-road.z+grain*1.72+soil.r-.68);
   float lane=1.-smoothstep(.18,.59,abs(mod(d+.15,3.)-1.5));
   vec3 clay=mix(vec3(.45,.22,.117),vec3(.81,.52,.292),.4+.47*lane+grain*.63);
   float wheel=pow(max(0.,cos(road.x*15.+sin(road.y*.81))),13.);
   clay*=.47+soil*.82-.034*wheel;
   float soilPatch=texture2D(grit,local.xz*.064).g;
   float shade=1.-.28*smoothstep(.52,.85,soilPatch)*smoothstep(2.,6.,d);
   shade*=1.-.24*smoothstep(5.4,8.,d)*(1.-smoothstep(8.,13.,d));
   shade*=1.-.16*smoothstep(.3,.9,sin(road.y*.56+road.x*.43))*smoothstep(3.,6.,d);
`

export const shoreClay=`
   vec3 grain=texture2D(grit,loc.xy*.143).rgb;
   float stain=texture2D(grit,loc.xy*.034).g-.64;
   float d=min(loc.z,loc.y*.96)+1.85*stain+.62*(grain.r-.67);
   vec3 path=vec3(.59,.329,.191)*(.79+.17*cos(d*3.)+.37*stain);
`

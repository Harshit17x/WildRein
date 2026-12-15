import * as T from 'three'
import type {Maps} from './valley/assets.ts'

// The painting covers the unreachable alpine range. All nearer hills move in parallax.
export function horizon(scene:T.Scene,maps:Maps){
 const sky=new T.Mesh(new T.SphereGeometry(705,48,20),new T.ShaderMaterial({
  uniforms:{image:{value:maps.alpine}},
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`uniform sampler2D image;varying vec3 ray;
   void main(){
    vec3 d=normalize(ray);
    float az=atan(d.x,-d.z);
    float h=asin(clamp(d.y,-1.,1.));
    // Fold the mirrored panorama before sampling. The two bearings at the
    // southern seam now share the same UV and mip derivatives.
    float u=1.-abs(mod(az*.31830989+.698,2.)-1.);
    vec2 coords=vec2(u,.234+h*1.20);
    vec3 c=texture2D(image,coords).rgb;
    c=mix(c,vec3(.15,.43,.74),smoothstep(.74,1.25,h));
    vec3 sun=normalize(vec3(-.543,.351,-.95));
    float r=length(d-sun);
    c=mix(c,vec3(1.,.871,.736),.28*exp(-1.67*r));
    c+=vec3(1.,.72,.38)*(.16*exp(-r*3.55)+.6*exp(-12.*r)+.56*(1.-smoothstep(.024,.027,r)));
    gl_FragColor=vec4(c,1.);
   }`
 }))
 sky.frustumCulled=false
 sky.renderOrder=20
 scene.add(sky)
 return sky
}

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function mountCastleScene(host: HTMLDivElement) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  host.append(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-5.6,5.6,4,-4,.1,60);
  camera.position.set(9,7,12);camera.lookAt(.3,1.65,0);
  scene.add(new THREE.HemisphereLight(0xf1e7dd,0x26313d,1.65));
  const sun=new THREE.DirectionalLight(0xffe3cc,3.2);sun.position.set(-3,9,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:30});sun.shadow.bias=-.0005;sun.shadow.normalBias=.025;scene.add(sun);
  const rim=new THREE.DirectionalLight(0xb7c6d0,1.2);rim.position.set(5,5,-6);scene.add(rim);
  const geometry=new RoundedBoxGeometry(1,1,1,2,.06);
  const materials: THREE.Material[]=[];const geometries: THREE.BufferGeometry[]=[geometry];
  const mat=(color:number,roughness=.8,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});materials.push(m);return m;};
  // Every fixed, carried, and newly placed brick shares TripTrail's sunset orange.
  const stone=mat(0xff6b4a),darkStone=mat(0x9d4131),wood=mat(0x49342d),metal=mat(0x59646b,.55,.35),navy=mat(0x202b37),trouser=mat(0x43515a),boot=mat(0x273039),skin=mat(0xd5a17a),helmet=mat(0xe9b45d,.5),vest=mat(0x496a6c),reflective=mat(0xe8d6b4),shirt=mat(0xb9a691),glove=mat(0xc7b9a1);
  const box=(parent:THREE.Object3D,material:THREE.Material,size:number[],position:number[])=>{const m=new THREE.Mesh(geometry,material);m.scale.set(size[0],size[1],size[2]);m.position.set(position[0],position[1],position[2]);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
  const sphere=(parent:THREE.Object3D,material:THREE.Material,radius:number,position:number[],scale=[1,1,1])=>{const g=new THREE.SphereGeometry(radius,20,14);geometries.push(g);const m=new THREE.Mesh(g,material);m.position.set(position[0],position[1],position[2]);m.scale.set(scale[0],scale[1],scale[2]);m.castShadow=true;parent.add(m);return m;};
  const cylinder=new THREE.CylinderGeometry(1,1,1,12);geometries.push(cylinder);
  const rod=(parent:THREE.Object3D,material:THREE.Material,radius:number)=>{const m=new THREE.Mesh(cylinder,material);m.castShadow=true;m.userData.radius=radius;parent.add(m);return m;};
  const between=(mesh:THREE.Mesh,a:THREE.Vector3,b:THREE.Vector3)=>{mesh.position.copy(a).add(b).multiplyScalar(.5);const d=b.clone().sub(a);mesh.scale.set(mesh.userData.radius,d.length(),mesh.userData.radius);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());};
  box(scene,navy,[8.4,.24,4.6],[.25,-.2,0]);box(scene,mat(0x465059),[6.8,.16,2.7],[0,-.04,-.55]);
  // Existing lower courses form a recognisable castle. Every new block is laid by the mason.
  const targets:THREE.Vector3[]=[];
  const masonry=(x:number,y:number,z:number,pending=false)=>{if(pending){targets.push(new THREE.Vector3(x,y,z));return;}box(scene,stone,[.49,.24,.42],[x,y,z]);};
  for(let row=0;row<10;row++)for(let col=1;col<8;col++){if(row<6&&col>=3&&col<=5)continue;masonry(-2+col*.51,.18+row*.26,0,row>=8);}
  for(const center of [-2.55,2.55]){
    for(let row=0;row<13;row++)for(let col=0;col<3;col++){masonry(center+(col-1)*.51,.18+row*.26,.08,row>=11);masonry(center+(col-1)*.51,.18+row*.26,-1);}
    for(let row=0;row<13;row++)for(const x of [center-.51,center+.51])masonry(x,.18+row*.26,-.46);
    for(const x of [center-.51,center+.51])masonry(x,3.56,-1);
  }
  for(const center of [-2.55,2.55])for(const x of [center-.51,center+.51])targets.push(new THREE.Vector3(x,3.56,.08));
  targets.sort((a,b)=>a.y-b.y||a.x-b.x);
  const gate=mat(0x332724),iron=mat(0x303b43,.5,.5);
  for(let n=0;n<7;n++)box(scene,gate,[.19,1.39,.13],[-.65+n*.215,.73,-.13]);
  for(const y of [.38,1.05])box(scene,iron,[1.49,.065,.04],[0,y,-.045]);for(const x of [-.25,.25])sphere(scene,reflective,.045,[x,.76,0]);
  for(const x of [-2.55,2.55])for(const y of [1.1,2.28]){box(scene,navy,[.22,.57,.025],[x,y,.299]);for(const dx of [-.15,.15])box(scene,darkStone,[.06,.64,.07],[x+dx,y,.315]);for(const dy of [-.32,.32])box(scene,stone,[.35,.07,.08],[x,y+dy,.315]);}
  const platform=new THREE.Group();scene.add(platform);
  for(let n=0;n<5;n++)box(platform,wood,[8,.08,.14],[.35,-.04,.42+n*.16]);
  for(const z of [.45,1.1])box(platform,metal,[8,.1,.1],[.35,-.12,z]);
  for(const x of [-3.65,4.15]){box(scene,metal,[.07,3.5,.07],[x,1.6,1.13]);box(scene,metal,[.34,.08,.4],[x,-.03,1.13]);}
  box(platform,wood,[.75,.07,.55],[3.8,.08,.55]);box(platform,stone,[.49,.24,.42],[3.8,.23,.55]);
  for(const x of [3.72,4.04])box(scene,wood,[.06,2.55,.07],[x,1.08,1.8]);for(let n=0;n<9;n++)box(scene,wood,[.38,.04,.07],[3.88,.05+n*.27,1.8]);
  const pail=rod(scene,metal,.19);between(pail,new THREE.Vector3(3.25,0,1.85),new THREE.Vector3(3.25,.35,1.85));
  const builder=new THREE.Group();scene.add(builder);
  box(builder,shirt,[.45,.54,.29],[0,1.17,0]);
  for(const z of [-.17,.17]){box(builder,vest,[.47,.45,.045],[0,1.2,z]);for(const x of [-.15,.15])box(builder,reflective,[.045,.44,.02],[x,1.2,z*1.23]);box(builder,reflective,[.47,.04,.02],[0,1.1,z*1.23]);}
  box(builder,boot,[.49,.09,.34],[0,.91,0]);box(builder,wood,[.14,.2,.11],[.27,.86,.08]);box(builder,metal,[.035,.25,.035],[.28,.95,.09]);box(builder,metal,[.15,.045,.05],[.28,1.06,.09]);
  sphere(builder,skin,.19,[0,1.63,0],[.86,1.12,.88]);sphere(builder,skin,.055,[0,1.64,-.17],[.65,.65,1]);for(const x of [-.085,.085])sphere(builder,navy,.013,[x,1.68,-.154]);
  sphere(builder,helmet,.215,[0,1.79,0],[1,.65,1]);box(builder,helmet,[.49,.045,.49],[0,1.76,0]);box(builder,reflective,[.025,.045,.32],[0,1.92,0]);
  const legs=[-1,1].map(side=>({side,upper:rod(builder,trouser,.085),lower:rod(builder,trouser,.075),foot:box(builder,boot,[.18,.13,.32],[side*.13,.1,-.05])}));
  const arms=[-1,1].map(side=>({side,upper:rod(scene,shirt,.075),lower:rod(scene,skin,.06),hand:sphere(scene,glove,.075,[0,0,0])}));
  const placed=targets.map(p=>{const m=box(scene,stone,[.49,.24,.42],p.toArray());m.visible=false;return m;});
  const moving=box(scene,stone,[.49,.24,.42],[0,0,0]);
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const step=2.9,duration=targets.length*step;let request=0,disposed=false;const start=performance.now();
  const smooth=(v:number)=>{const t=THREE.MathUtils.clamp(v,0,1);return t*t*(3-2*t);};
  const animate=(now:number)=>{
    if(disposed)return;
    const elapsed=Math.max(0,(now-start)/1000),time=preference.matches?duration+1:elapsed%(duration+7),finished=time>=duration;
    const index=Math.min(targets.length-1,Math.floor(time/step)),phase=finished?1:(time%step)/step;
    const target=targets[index],previous=targets[Math.max(0,index-1)];
    const lift=THREE.MathUtils.lerp(Math.max(0,previous.y-1.2),Math.max(0,target.y-1.2),smooth(phase/.12));platform.position.y=lift;
    const arrival=smooth((phase-.16)/.32),returning=smooth((phase-.82)/.18);
    const x=finished?3.45:THREE.MathUtils.lerp(THREE.MathUtils.lerp(3.45,target.x+.5,arrival),3.45,returning);builder.position.set(x,lift+.02,.94);
    const walking=(phase>.16&&phase<.48)||phase>.82;
    for(const leg of legs){const swing=walking&&!finished?Math.sin(elapsed*13)*.19*leg.side:0;const hip=new THREE.Vector3(leg.side*.13,.89,0),knee=new THREE.Vector3(leg.side*.13,.49,swing*.6),foot=new THREE.Vector3(leg.side*.13,.14,swing);between(leg.upper,hip,knee);between(leg.lower,knee,foot);leg.foot.position.z=swing-.055;}
    const handoff=smooth((phase-.48)/.24),pickup=smooth(phase/.16);
    const carry=new THREE.Vector3(x-.3,lift+1.38,.51),supply=new THREE.Vector3(3.8,lift+.52,.55);
    moving.position.copy(supply).lerp(carry,pickup).lerp(target,handoff);moving.visible=!finished&&phase<.72;
    placed.forEach((m,i)=>{m.visible=finished||i<index||(i===index&&phase>=.72);});
    for(const arm of arms){const shoulder=new THREE.Vector3(x+arm.side*.26,lift+1.39,.94),rest=new THREE.Vector3(x+arm.side*.31,lift+.96,.77);const hand=moving.position.clone().add(new THREE.Vector3(arm.side*.21,-.075,.12));if(phase>=.72||finished)hand.copy(target).add(new THREE.Vector3(arm.side*.21,-.075,.12)).lerp(rest,smooth((phase-.72)/.1));const elbow=shoulder.clone().lerp(hand,.5).add(new THREE.Vector3(arm.side*.09,-.17,.14));between(arm.upper,shoulder,elbow);between(arm.lower,elbow,hand);arm.hand.position.copy(hand);}
    renderer.render(scene,camera);request=requestAnimationFrame(animate);
  };
  const resize=()=>{const width=host.clientWidth,height=host.clientHeight;renderer.setSize(width,height,false);const aspect=width/Math.max(1,height);const half=Math.max(3.5,4.8/aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(host);resize();request=requestAnimationFrame(animate);
  return ()=>{disposed=true;cancelAnimationFrame(request);observer.disconnect();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();};
}

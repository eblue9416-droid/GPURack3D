// Metres, +Y up, facing -Z. The swivel group rotates without moving the wheels.
function createErgonomicChair(T,{position=[0,0,0],yaw=0,unitsPerMeter=1,accent=0x44baa9}={}){
 const root=new T.Group(),swivel=new T.Group()
 root.name='Ergonomic chair';swivel.name='Swivel'
 root.position.set(...position);root.rotation.y=yaw;root.scale.setScalar(unitsPerMeter)
 root.add(swivel)
 const v=(...args)=>new T.Vector3(...args)
 const material=(color,metalness=.08,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const frame=material(0x303944),rubber=material(0x131920),cloth=material(0x354554,0,.9)
 const alloy=material(0x9cabb7,.56,.29),trim=material(accent,.28)
 function part(parent,geo,mat,x=0,y=0,z=0){
  const mesh=new T.Mesh(geo,mat)
  mesh.position.set(x,y,z);parent.add(mesh)
  return mesh
 }
 function cushion(x,y,z,w,h,d,r,mat){
  const geo=new T.BoxGeometry(w,h,d,10,8,10)
  const coords=geo.attributes.position
  const limit=v(w/2-r,h/2-r,d/2-r),min=limit.clone().negate()
  for(let i=0;i<coords.count;i++){
   const p=v().fromBufferAttribute(coords,i),c=p.clone().clamp(min,limit)
   p.sub(c).setLength(r).add(c)
   coords.setXYZ(i,p.x,p.y,p.z)
  }
  geo.computeVertexNormals()
  return part(swivel,geo,mat,x,y,z)
 }
 function rail(parent,points,r,mat,closed=false){
  const path=new T.CatmullRomCurve3(points.map(p=>v(...p)),closed)
  return part(parent,new T.TubeGeometry(path,points.length*5,r,8,closed),mat)
 }
 const cylinder=(parent,x,y,z,r,h,mat)=>part(parent,new T.CylinderGeometry(r,r,h,20),mat,x,y,z)
 const shade=part(root,new T.CircleGeometry(.365,40),new T.MeshBasicMaterial({color:0x030810,transparent:true,opacity:.24,depthWrite:false}),0,.004,0)
 shade.rotation.x=-Math.PI/2;shade.raycast=()=>{}
 for(let i=0;i<5;i++){
  const leg=new T.Group();root.add(leg);leg.rotation.y=i*Math.PI*2/5
  rail(leg,[[0,.135,0],[.12,.12,0],[.26,.088,0],[.316,.082,0]],.019,alloy)
  cylinder(leg,.315,.065,0,.016,.055,frame)
  for(const s of [-1,1]){
   cylinder(leg,.315,.031,s*.014,.031,.021,rubber).rotation.x=Math.PI/2
   cylinder(leg,.315,.031,s*.025,.014,.003,alloy).rotation.x=Math.PI/2
  }
 }
 cylinder(root,0,.137,0,.051,.065,frame)
 cylinder(root,0,.219,0,.033,.18,frame)
 cylinder(root,0,.34,0,.023,.13,alloy)
 cylinder(root,0,.305,0,.034,.009,trim)
 cushion(0,.392,0,.22,.064,.21,.023,frame)
 cushion(0,.422,0,.469,.036,.449,.017,rubber)
 const seat=cushion(0,.462,-.01,.494,.077,.48,.037,cloth)
 const pos=seat.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i)
  pos.setY(i,pos.getY(i)+.018*(x/.25)**2-.024*Math.max(0,-z/.24)**5)
 }
 seat.geometry.computeVertexNormals()
 rail(swivel,[[.08,.39,0],[.23,.38,-.035],[.253,.377,-.09]],.007,alloy)
 cushion(.253,.377,-.098,.038,.018,.075,.008,rubber)
 // Shaped, perforated textile with a flexible perimeter and lumbar support.
 const weave=document.createElement('canvas');weave.width=weave.height=16
 const ctx=weave.getContext('2d')
 ctx.fillStyle='#425465';ctx.fillRect(0,0,16,16)
 ctx.clearRect(3,3,9,10);ctx.fillStyle='#697888';ctx.fillRect(0,0,2,16)
 const map=new T.CanvasTexture(weave);map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(82,100);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const net=new T.MeshStandardMaterial({map,side:T.DoubleSide,transparent:true,opacity:.93,roughness:.86})
 const back=(u,q)=>[u*(.198+.045*Math.sin(Math.PI*q*.9)-.033*q**10),.54+.524*q-.029*u**6*q**5+.022*u**6*(1-q)**5,.219+.102*q-.049*Math.sin(Math.PI*q*1.6)-.048*u*u]
 const geo=new T.PlaneGeometry(1,1,24,32),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)geo.attributes.position.setXYZ(i,...back(uv.getX(i)*2-1,uv.getY(i)))
 geo.computeVertexNormals();part(swivel,geo,net)
 const outline=[]
 for(let i=0;i<16;i++)outline.push(back(-1+i/8,0))
 for(let i=0;i<24;i++)outline.push(back(1,i/24))
 for(let i=0;i<16;i++)outline.push(back(1-i/8,1))
 for(let i=0;i<24;i++)outline.push(back(-1,1-i/24))
 rail(swivel,outline,.015,frame,true)
 rail(swivel,[[0,.39,.06],[0,.405,.245],[0,.5,.299],[0,.702,.282]],.029,frame)
 for(const s of [-1,1]){
  rail(swivel,[[0,.623,.288],[s*.068,.719,.299],[s*.186,.825,.295],back(s,.66)],.014,alloy)
  rail(swivel,[[s*.162,.41,0],[s*.264,.435,0],[s*.276,.577,0]],.02,frame)
  cylinder(swivel,s*.276,.604,0,.015,.101,alloy)
  cushion(s*.276,.661,-.028,.076,.035,.252,.017,rubber)
  cushion(s*.276,.573,0,.046,.009,.043,.004,trim)
 }
 cushion(0,.661,.224,.344,.088,.046,.022,frame)
 cushion(0,.666,.256,.082,.031,.032,.015,trim)
 rail(swivel,[[0,1.032,.352],[0,1.121,.355],[0,1.166,.3]],.018,alloy)
 cushion(0,1.161,.28,.295,.125,.075,.036,cloth).rotation.x=-.17
 return {root,swivel}
}

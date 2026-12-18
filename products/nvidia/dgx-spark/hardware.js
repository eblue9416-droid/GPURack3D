// Local dimensions use 10 scene units per metre.
function hardware({T,box,group,reuse,t}){
 const black=0x101416,brass=0xb49a72,steel=0x919494
 function print(g,x,y,z,w,h,txt,color='#d6dce3',angle=0){
  const mat=reuse('text'+txt+color,()=>{
   const el=document.createElement('canvas');el.width=768;el.height=128
   const c=el.getContext('2d');c.fillStyle=color;c.font='bold 95px Arial';c.textAlign='center'
   c.fillText(txt,384,97,750)
   const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
   return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  })
  const o=box(g,x,y,z,w,h,.0005,mat);o.rotation.x=angle;return o
 }
 // Seeded cellular texture for the porous metal face and the woven intake screens.
 function surface(foam){
  return reuse('surface'+foam,()=>{
   const el=document.createElement('canvas');el.width=1536;el.height=foam?288:448
   const c=el.getContext('2d')
   let seed=123
   const rand=()=>((seed=seed*16807%2147483647)/2147483647)
   c.fillStyle=foam?'#836646':'#161613';c.fillRect(0,0,el.width,el.height)
   if(foam){
    const pitch=8
    const rows=Array.from({length:40},(_,j)=>Array.from({length:197},(_,i)=>[(i-1+rand()*.84)*pitch,(j-1+rand()*.84)*pitch]))
    for(let y=1;y<39;y++)for(let x=1;x<196;x++){
     const [a,b]=rows[y][x],r=2+rand()*3.4
     c.fillStyle=['#40301d','#665037','#897051','#ac8f6f'][Math.floor(rand()*4)]
     c.beginPath()
     for(let j=0;j<6;j++){
      const theta=j*Math.PI/3+rand()*.42,rr=r*(.6+rand()*.6)
      c.lineTo(a+rr*Math.cos(theta),b+rr*Math.sin(theta))
     }
     c.closePath();c.fill();c.strokeStyle=rand()>.35?'#d4b98c':'#ffe0a5';c.lineWidth=.6+rand()*1.25;c.stroke()
     c.fillStyle='#fff1bf';c.fillRect(a-r,b,1.6,1)
    }
   }else{
    c.fillStyle='#675847'
    for(let j=0;j<el.height;j+=4)for(let i=0;i<el.width;i+=4)c.fillRect(i+j%8/2,j,2,1.6)
   }
   const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
   return new T.MeshStandardMaterial({map,bumpMap:foam?map:null,bumpScale:.001,roughness:.67})
  })
 }
 function badge(g){
  const mat=reuse('sparkBadge',()=>{
   const el=document.createElement('canvas');el.width=768;el.height=130
   const c=el.getContext('2d')
   c.fillStyle='#edece6';c.font='900 117px Arial';c.fillText('NVIDIA',188,108,574)
   c.fillRect(72,3,102,123)
   c.fillStyle='#22221e';c.beginPath();c.moveTo(72,20);c.quadraticCurveTo(127,17,167,57);c.lineTo(135,76);c.quadraticCurveTo(104,46,72,48);c.fill()
   c.fillStyle='#edece6';c.strokeStyle=c.fillStyle;c.lineWidth=11
   c.beginPath();c.moveTo(73,24);c.quadraticCurveTo(34,24,6,59);c.quadraticCurveTo(29,100,74,105);c.stroke()
   c.beginPath();c.moveTo(73,48);c.lineTo(42,59);c.lineTo(73,87);c.fill()
   c.fillStyle='#21211d';c.beginPath();c.moveTo(72,58);c.quadraticCurveTo(99,54,122,78);c.lineTo(145,72);c.quadraticCurveTo(108,110,72,103);c.fill()
   const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
   return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  })
  const logo=box(g,0,.089,.750,.245,.041,.0004,mat)
  logo.rotation.x=-.11
 }
 function body(g){
  const shell=reuse('anodized',()=>new T.MeshStandardMaterial({color:0xd1b78f,roughness:.49,metalness:.24}))
  // A continuous cover with rounded side rails. The front inserts sit between the rails.
  box(g,0,.27,0,1.5,.47,1.462,shell,.022)
  for(const x of [-.728,.728])box(g,x,.27,0,.044,.466,1.496,shell,.012)
  box(g,0,.273,.736,1.414,.444,.009,surface(false))
  box(g,0,.495,.737,1.43,.020,.026,shell,.006)
  box(g,0,.044,.737,1.43,.018,.026,shell,.006)
  box(g,0,.269,.745,1.413,.269,.01,surface(true))
  for(const y of [.135,.404])box(g,0,y,.744,1.41,.004,.012,brass)
  box(g,0,.089,.744,.30,.066,.009,0x181917,.004)
  badge(g)
  box(g,0,.27,-.733,1.42,.442,.004,surface(false))
  const fins=new T.InstancedMesh(reuse('fin',()=>new T.BoxGeometry(.004,.429,.008)),reuse('finBrass',()=>new T.MeshStandardMaterial({color:0xcab08a})),93)
  for(let i=0;i<93;i++)fins.setMatrixAt(i,new T.Matrix4().makeTranslation(-.69+i*.015,.27,-.739))
  g.add(fins)
  box(g,0,.147,-.744,1.306,.202,.01,shell,.005)
  // The removable magnetic foot covers the fastened chassis, not an open PCB.
  box(g,0,.034,0,1.38,.015,1.33,shell,.007)
  box(g,0,.025,.631,1.34,.009,.142,surface(false))
  box(g,0,.022,-.583,.89,.012,.087,black,.005)
  for(const x of [-.62,0,.62])for(const z of [-.52,.46]){
   const screw=new T.Mesh(reuse('screw',()=>new T.CylinderGeometry(.025,.025,.009,24)),reuse('screwMat',()=>new T.MeshStandardMaterial({color:steel})))
   screw.position.set(x,.022,z);g.add(screw)
   box(g,x,.017,z,.026,.002,.006,black)
   box(g,x,.017,z,.006,.002,.026,black)
  }
  for(const x of [-.60,.60])for(const z of [-.38,.32])box(g,x,.023,z,.064,.009,.115,steel)
  for(const [i,s] of ['NVIDIA','DGX Spark','P4242  •  48V DC','Wi-Fi    CE    FCC'].entries())
   print(g,0,.024,.13-i*.09,.54,.068,s,'#393630',Math.PI/2)
  const foot=group(g);foot.name='foot'
  const pad=reuse('magneticPad',()=>{
   const shape=new T.Shape()
   const w=.693,h=.59,r=.033
   shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r)
   shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h)
   shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r)
   shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h)
   return new T.ExtrudeGeometry(shape,{depth:.011,bevelSize:.004,bevelThickness:.003,bevelSegments:3})
  })
  const sole=new T.Mesh(pad,reuse('softTouch',()=>new T.MeshStandardMaterial({color:0x262626,roughness:.89})))
  sole.position.set(0,.003,-.045);sole.rotation.x=-Math.PI/2;foot.add(sole)
  box(foot,0,.016,-.045,1.36,.008,1.19,0x333439)
  foot.userData.tip=t('Magnetic non-slip base','磁吸防滑底盖')
 }
 function ports(g){
  const recess=0x161513
  function port(x,y,w,h,txt,r=.002){
   const m=box(g,x,y,-.750,w,h,.003,recess,r)
   m.userData.tip=txt
   return m
  }
  box(g,.585,.16,-.74,.038,.094,.027,recess,.013).userData.tip=t('Power button','开关')
  box(g,.585,.16,-.745,.027,.081,.023,brass,.011)
  for(let i=0;i<4;i++){
   const x=.51-i*.075
   const label=i?'USB-C '+i:'USB-C · '+t('Power','电源')
   // Round ends in the plane of the port, with a recessed contact tongue.
   const m=box(g,x,.16,-.744,.043,.098,.026,recess,.013)
   m.userData.tip=label
   box(g,x,.16,-.758,.008,.064,.003,steel).userData.tip=label
   if(!i)print(g,x,.087,-.753,.064,.024,'⎓','#372f24').rotation.y=Math.PI
  }
  port(.125,.16,.147,.055,'HDMI 2.1a')
  for(const s of [-1,1]){
   const clip=reuse('clip'+s,()=>new T.BufferGeometry())
   if(!clip.attributes.position)clip.setAttribute('position',new T.Float32BufferAttribute([.125+s*.074,.132,-.753,.125+s*.074,.151,-.753,.125+s*.054,.132,-.753],3))
   clip.computeVertexNormals()
   const corner=new T.Mesh(clip,reuse('hdmiBevel',()=>new T.MeshStandardMaterial({color:0xd1b78f,side:T.DoubleSide})))
   g.add(corner)
  }
  box(g,.125,.162,-.753,.111,.009,.004,steel)
  print(g,.125,.088,-.753,.123,.029,'HDMI','#30281f').rotation.y=Math.PI
  port(-.085,.156,.131,.098,'RJ45 · 10 GbE')
  port(-.085,.208,.060,.025,'RJ45 · 10 GbE')
  for(let i=0;i<8;i++)box(g,-.13+i*.013,.129,-.753,.006,.025,.004,brass)
  for(const x of [-.135,-.035])box(g,x,.196,-.754,.021,.012,.005,0x897852)
  box(g,-.408,.16,-.752,.382,.112,.009,steel,.004)
  for(let i=0;i<2;i++){
   const x=-.313-i*.19,label='ConnectX-7 · QSFP '+i
   port(x,.16,.17,.084,label).position.z=-.758
   box(g,x,.142,-.761,.151,.009,.004,0x988870).userData.tip=label
   for(let k=0;k<6;k++)box(g,x-.065+k*.026,.202,-.76,.012,.007,.004,0x4d4d4a)
  }
  print(g,-.408,.086,-.753,.119,.026,'QSFP','#30281f').rotation.y=Math.PI
 }
 function network(g,sn){
  const w=sn?4.28:4.4,d=sn?5.59:2.04,h=sn?.44:.43
  g.userData.device=sn?'SN3700':'XS716T'
  box(g,0,h/2,0,w,h,d,sn?0x3d444b:0x7b8289,.014)
  box(g,0,h/2,d/2,w,.422,.035,sn?0x161b20:0x424953)
  const z=d/2+.024
  for(let j=0;j<(sn?32:16);j++){
   const x=sn?-1.98+Math.floor(j/2)*.219:-1.47+j*.195,y=sn?(j%2?.128:.31):.195
   box(g,x,y,z,sn?.209:.171,sn?.132:.148,.056,steel)
   box(g,x,y,z+.03,sn?.18:.141,sn?.092:.116,.012,black).userData.tip=g.userData.device+' · '+(sn?'QSFP56 ':'RJ45 ')+(j+1)
   box(g,x,y-.022,z+.038,sn?.15:.091,.009,.005,brass)
   box(g,x-.065,y+.072,z+.034,.022,.012,.008,0x86c55b)
   print(g,x,sn?(j%2?.039:.403):.323,z+.043,.132,.034,String(j+1))
  }
  if(sn){
   for(const x of [1.64,1.86])box(g,x,.18,z,.163,.153,.05,black)
   print(g,1.79,.354,z+.019,.63,.065,'SN3700')
   for(let i=0;i<4;i++){
    const x=-1.02+i*.68
    box(g,x,.22,-d/2,.65,.4,.055,surface(false))
    box(g,x,.21,-d/2-.04,.058,.31,.034,0x4394c6)
   }
   for(const x of [-1.8,1.8])box(g,x,.22,-d/2,.56,.363,.04,surface(false))
  }else{
   print(g,-1.88,.25,z+.01,.5,.09,'NETGEAR')
   print(g,-1.88,.14,z+.01,.45,.055,'XS716T')
   for(const y of [.135,.30])box(g,1.77,y,z,.20,.113,.063,black)
   box(g,2.01,.22,z,.092,.162,.035,black)
  }
  for(const x of sn?[-1.87,1.87]:[-1.91]){
   box(g,x,.215,-d/2-.032,.27,.194,.045,black,.02)
   for(const dx of [-.072,0,.072])box(g,x+dx,dx?.23:.18,-d/2-.06,.016,.05,.014,steel)
  }
  for(const side of [-1,1])for(let i=0;i<24;i++)box(g,side*w/2,.216,-d/2+.18+i*.052,.004,.236,.023,black)
 }
 function adapter(g,i){
  g.userData={device:'Delta ADP-240LB B',power:true,tip:'SP–0'+(i+1)+' · Delta ADP-240LB B · 48 V / 5 A'}
  const graphite=0x28282b
  box(g,0,.20,0,.746,.38,1.56,graphite,.065)
  box(g,0,.186,0,.748,.016,1.557,black,.008)
  for(const x of [-.29,.29])for(const z of [-.64,.64])box(g,x,.014,z,.085,.028,.17,black,.013)
  box(g,0,.008,0,.46,.006,1.13,0x393939)
  for(const [j,txt] of ['DELTA','ADP-240LB B','AC ADAPTER','48 V     5 A','240 W   USB-C','CE     FCC'].entries())
   print(g,0,.004,.37-j*.145,.398,.072,txt,'#c6c6c6',Math.PI/2)
  const round=(x,y,z,r,len,color)=>{
   const geo=reuse('barrel'+r+'-'+len,()=>new T.CylinderGeometry(r,r,len,24))
   const m=new T.Mesh(geo,reuse(color,()=>new T.MeshStandardMaterial({color})))
   m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);return m
  }
  for(const [x,y] of [[-.062,.171],[.062,.171],[0,.264]]){
   round(x,y,-.78,.073,.02,0x09090a).userData.tip='IEC C6'
   round(x,y,-.802,.015,.038,steel)
  }
  for(let j=0;j<7;j++)round(-.185,.21,.796+j*.022,.065-j*.004,.019,black)
  round(-.185,.21,.93,.034,.098,black).userData.tip='USB-C PD · 240 W'
  box(g,.164,.21,.781,.043,.043,.008,0x121212,.004)
 }
 return {body,ports,network,adapter}
}

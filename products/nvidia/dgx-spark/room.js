function buildRoom({T,V,root,group,box,ink,units,lines,star,t,node,hw,screen,chair,oak}){
 const room=group(root),desk=group(root),services=group(root)
 const navy=0x182532,metal=0x425768,black=0x10161d
 const glow=c=>new T.MeshBasicMaterial({color:c})
 const mint=glow(0x77f6d6),white=glow(0xd9f4ff)
 office({group,room,box,white,mint,metal,navy,ink,oak})
 // Bench, supports, cable tray and stool
 box(desk,1,-.18,-1.22,19.4,.36,12.34,0x475968,.1)
 box(desk,1,-.26,4.94,19.1,.04,.04,mint)
 for(const x of [-8,10]){
  for(const z of [-5.5,4.2])box(room,x,-3.8,z,.48,6.9,.5,navy)
  box(room,x,-7,0,.75,.3,10,metal)
 }
 box(room,1,-2,-5.5,18,.5,.7,navy)
 room.add(chair)
 chair.userData={tip:t('Sit at the workstation','坐到电脑前'),browser:true}
 const pc=group(desk,7.1,0,-.9)
 pc.userData={tip:t('Sit at the workstation','坐到电脑前'),browser:true}
 box(pc,0,.08,0,2.1,.16,1.3,navy,.07)
 box(pc,0,1,-.28,.46,2,.28,metal)
 box(pc,0,2.32,0,5.32,3.18,.26,black,.12)
 box(pc,0,2.33,.14,5.09,2.94,.04,screen.material)
 for(const [offset,end,label] of [[-.7,-.4,'Keyboard'],[.7,1.98,'Mouse']]){
  const path=cablePath(T,[V(offset,.92,-.14),V(offset,.92,-.47),V(offset,.25,-.47),V(offset*1.7,.24,-.47),V(offset*1.7,.12,.68),V(end,.08,end<0?2.34:2.54)],.075)
  const cord=new T.Mesh(new T.TubeGeometry(path,32,.028,6,false),glow(black))
  cord.userData={tip:label,color:black};pc.add(cord);lines.push(cord)
 }
 box(pc,-.4,.09,3,3.4,.18,1.24,black,.07)
 for(let i=0;i<12;i++)for(let j=0;j<4;j++)box(pc,-1.88+i*.27,.2,2.58+j*.26,.235,.09,.215,metal)
 box(pc,1.98,.15,3,.56,.3,.91,navy,.14)
 // Management switch and power distribution
 const mg=group(services,0,0,-6.1)
 mg.userData.tip='NETGEAR XS716T · 16 × 10GBASE-T'
 hw.network(mg,false)
 const colors={display:0x202534,power:0xffac58,lan:0xba98ff}
 function cable(kind,label,points,index){
  const tube=new T.TubeGeometry(Array.isArray(points)?cablePath(T,points):points,144,.025,7,false)
  const m=new T.Mesh(tube,new T.MeshStandardMaterial({color:colors[kind],roughness:.58}))
  m.userData={kind,tip:label,index,color:colors[kind]}
  lines.push(m);root.add(m)
 }
 for(const s of [-1,1]){
  const x=s<0?-7.85:5.12
  const pdu=box(services,x,.21,-1,.55,.42,8.65,black,.055)
  pdu.userData.tip='PDU '+(s<0?'A':'B')
  for(let j=0;j<7;j++)box(services,x,.43,2.5-j*1.14,.32,.06,.5,metal)
  box(services,x,.43,3,.23,.05,.1,mint)
  box(room,x,1,-20.7,.75,.85,.2,metal)
  cable('power',pdu.userData.tip+' · AC',[V(x,.22,-5.3),V(x,.25,-5.86),V(x,.26,-7.88),V(x,-7.15,-7.88),V(x,-7.15,-20.36),V(x,1,-20.36),V(x,1,-20.6)])
 }
 const outlet=(x,j)=>V(x,.49,2.5-j*1.14)
 // Raised cable comb above the rear row, with clear space for the plugs.
 if(star){
  for(const x of [-3.8,3.8])box(services,x,1.16,-2.12,.06,.74,.07,metal)
  box(services,0,1.522,-2.12,7.65,.052,.113,navy)
  for(let n=-6;n<=6;n++)box(services,n*.55,1.59,-2.12,.027,.102,.085,metal)
 }
 const adapters=[]
 units.forEach((u,i)=>{
  const side=u.position.x<0||u.position.x===0&&i%2===0?-1:1
  const px=side<0?-7.85:5.12
  const j=units.slice(0,i).filter((g,k)=>(g.position.x<0||g.position.x===0&&k%2===0?-1:1)===side).length
  const z=3.48-j*2.65,x=side<0?-6.23:4.41
  const adapter=group(services,x,0,z)
  hw.adapter(adapter,i);adapters.push(adapter)
  box(adapter,0,.205,-.929,.23,.194,.29,black,.038).userData.kind='power'
  const port=(x,z)=>u.localToWorld(V(x,.16,z))
  const feed=port(.51,-1.095),net=port(-.085,-1.25)
  for(const [offset,kind] of [[.51,'power'],[-.085,'lan']]){
   const plug=box(u,offset,.16,-.825,kind==='lan'?.112:.05,.076,.15,colors[kind])
   plug.userData.kind=kind;plug.userData.tip=node(i)+(kind==='lan'?' · RJ45':' · USB-C PD')
  }
  const rail=side<0?-5.1:4.04
  const high=u.position.y+.93+.065*j
  const exit=z+1.35
  cable('power',adapter.userData.tip,[port(.51,-.9),feed,feed.clone().setY(high),
   V(rail,high,feed.z),V(rail,.62,exit-.35),V(x-.185,.48,exit),V(x-.185,.21,exit),V(x-.185,.21,z+.97)],i)
  cable('power',node(i)+' · PDU '+(side<0?'A':'B')+(j+1),[V(x,.21,z-1.065),V(x,.51,z-1.26),V(px,.57,z-1.26),V(px,.7,2.5-j*1.14),outlet(px,j)],i)
  const sx=-1.47+i*.195
  const lane=1.617+.008*i
  const combX=net.x*.53+sx*.47
  const lead=star?[
   ...(u.position.y>0?[V(net.x,1.22,-1.55)]:[V(net.x,.46,1.39),V(net.x*.78+combX*.22,.91,.73),V(combX,1.16,-.75)]),
   V(combX,lane,-2.12),V(sx,1.45,-3.96),V(sx,.72,-4.5)
  ]:[V(net.x,.94,net.z),V(sx,.69,-3.28)]
  cable('lan',node(i)+' · RJ45 → XS716T / '+(i+1),patchLead(T,[
   port(-.085,-.91),net,...lead,V(sx,.195,-4.88),V(sx,.195,-5.02)]),i)
 })
 const trunk=[V(-4.8,-2.56,-2.48),V(-4.8,-2.5,-6.47)]
 cable('lan','Workstation → XS716T / 16',[V(-4.8,-2.56,-1.74),...trunk,V(-3,-2.5,-7.95),V(-3,.47,-7.95),V(-3,.51,-5),V(-2.61,.85,-4.26),V(1.455,.98,-4.22),V(1.455,.195,-4.78),V(1.455,.195,-5.02)])
 cable('power','Workstation → PDU A5',[V(-5.46,-6.48,-1.74),V(-5.46,-6.48,-3.2),V(-6.99,-3.3,-7.99),V(-6.99,.62,-7.99),V(-7.49,.58,-5.7),V(-7.85,.91,-2.07),outlet(-7.85,4)])
 cable('display','Workstation → DisplayPort',[V(-4.5,-4.25,-1.74),V(-4.5,-4.25,-2.6),V(-3,-2.66,-6.2),V(6.65,-2.68,-6.2),V(6.65,-1.6,-7.98),V(6.65,.44,-7.98),V(6.65,.16,-2.1),V(6.65,1.3,-1.5),V(6.65,1.3,-1.05)])
 cable('power','Monitor → PDU B7',[V(7.65,1,-1.05),V(7.65,.33,-4),V(5.12,.82,-4.1),outlet(5.12,6)])
 cable('power','XS716T → PDU A7',[V(-1.91,.215,-7.17),V(-1.91,.215,-7.32),V(-2.45,.26,-7.32),V(-4,.51,-5.91),V(-7.85,.75,-5),outlet(-7.85,6)])
 if(star){
  cable('lan','SN3700 MGMT → XS716T / 15',[V(1.64,.18,1.1),V(1.64,.18,1.42),V(2.48,.36,1.42),V(2.48,.36,-4.71),V(1.26,.195,-4.76),V(1.26,.195,-5.02)])
  for(const [x,side] of [[-7.85,'A'],[5.12,'B']])cable('power','SN3700 → PDU '+side+'6',[V(Math.sign(x)*1.87,.23,-4.59),V(Math.sign(x)*1.87,.23,-4.78),V(Math.sign(x)*2.4,.6,-4.78),V(x,.72,-4.78),V(x,.72,-3.2),outlet(x,5)])
 }
 return {room,desk,services,mg,pc,chair,adapters}
}

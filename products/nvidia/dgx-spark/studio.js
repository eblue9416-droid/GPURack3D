// Persistent furnishings, independent of cluster reconfiguration.
function studio({T,group,box,V,t,render}){
 const root=new T.Group(),actions=[]
 const dark=0x1e2731,wood=0x976143,brass=0xb98b56,cream=0xe9dec8
 const glow=color=>new T.MeshBasicMaterial({color})
 function mesh(parent,geo,material,x,y,z){
  const obj=new T.Mesh(geo,material.isMaterial?material:new T.MeshStandardMaterial({color:material}))
  obj.position.set(x,y,z);parent.add(obj);return obj
 }
 function cyl(g,x,y,z,r,h,c,b=r){
  return mesh(g,new T.CylinderGeometry(r,b,h,32),c,x,y,z)
 }
 function rod(g,p,q,r,c){
  const v=V(...p),w=V(...q),m=cyl(g,...v.clone().lerp(w,.5).toArray(),r,v.distanceTo(w),c)
  m.quaternion.setFromUnitVectors(V(0,1,0),w.sub(v).normalize());return m
 }
 function art(g,x,y,z,w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=Math.round(1536*h/w)
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const obj=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
  obj.redraw=()=>{ctx.save();paint(ctx,canvas.width,canvas.height);ctx.restore();map.needsUpdate=true}
  obj.redraw();return obj
 }
 function action(g,tip,fn){g.userData={tip,activate:fn};actions.push(g)}
 function plant(x,y,z,s){
  const g=group(root,x,y,z);g.scale.setScalar(s)
  cyl(g,0,.66,0,.84,1.32,0xc47650,.65);cyl(g,0,1.3,0,.9,.17,0xd58a62)
  cyl(g,0,1.395,0,.8,.03,0x473327)
  for(let i=0;i<19;i++){
   const a=i*2.4,r=.28+i*.062,h=4.8-i*.145
   const p=[Math.cos(a)*r,h,Math.sin(a)*r]
   rod(g,[0,1.3,0],p,.022,0x41654a)
   const leaf=mesh(g,new T.SphereGeometry(1,10,8),[0x457854,0x729c59,0x305c42][i%3],...p)
   leaf.scale.set(.35,.94,.098);leaf.rotation.order='YXZ';leaf.rotation.set(.6+i*.04,Math.PI/2-a,0)
  }
 }
 plant(-16,-7.26,-14,2.23);plant(16,-7.26,-15,1.52);plant(-9,-.9,18,.86)
 // Rear wall, marker tray and editable planning board.
 const clock=group(root,-6,8.6,20.33);clock.rotation.y=Math.PI
 const face=art(clock,0,0,0,5,5,(c,w,h)=>{
  c.translate(w/2,h/2)
  c.fillStyle='#273544';c.beginPath();c.arc(0,0,751,0,7);c.fill()
  c.fillStyle='#f8ebd4';c.beginPath();c.arc(0,0,695,0,7);c.fill()
  c.fillStyle='#2a363e'
  for(let i=0;i<60;i++){c.fillRect(-6,-643,12,i%5?28:70);c.rotate(Math.PI/30)}
  const now=new Date()
  for(const [angle,len,thick] of [[(now.getHours()+now.getMinutes()/60)*Math.PI/6,360,50],[now.getMinutes()*Math.PI/30,530,30]]){
   c.save();c.rotate(angle);c.fillRect(-thick/2,-len,thick,len+40);c.restore()
  }
 })
 face.material.transparent=true;setInterval(()=>{face.redraw();render()},60000)
 const board=group(root,-1,6.4,-20.23)
 box(board,0,0,0,19.5,10.15,.32,0x414852,.12)
 let note=''
 try{note=localStorage.getItem('spark-board')||''}catch{}
 const diagram=art(board,0,0,.175,19.08,9.72,(c,w,h)=>{
  c.fillStyle='#f3f3e9';c.fillRect(0,0,w,h)
  c.fillStyle='#223e54';c.font='bold 58px system-ui';c.fillText('SPARK   /   Lab notes',78,97)
  c.font='32px monospace';c.fillStyle='#477783';c.fillText(count+' × GB10   •   '+count*128+' GB',1000,87)
  c.strokeStyle='#61848b';c.lineWidth=4;c.beginPath();c.moveTo(65,135);c.lineTo(1465,135);c.stroke()
  const point=i=>[460+305*Math.cos(i*Math.PI*2/count),458+213*Math.sin(i*Math.PI*2/count)]
  const tag=([x,y],s,color)=>{
   c.fillStyle='#f3f3e9';c.strokeStyle=color;c.lineWidth=5;c.beginPath();c.roundRect(x-64,y-30,128,60,10);c.fill();c.stroke()
   c.font='bold 29px monospace';c.fillStyle=color;c.textAlign='center';c.fillText(s,x,y+10)
  }
  for(const l of links){
   c.beginPath();c.strokeStyle='#21847a';c.moveTo(...point(l.i));c.lineTo(...(mode==='star'?[460,458]:point(l.next)));c.stroke()
  }
  if(mode==='star')tag([460,458],'SN3700','#216d6b')
  for(let i=0;i<count;i++)tag(point(i),node(i),'#2a5481')
  c.textAlign='left';c.fillStyle='#bd4f33';c.font='bold 35px system-ui';c.fillText(t('Today','今日计划'),920,227)
  c.fillStyle='#243b53';c.font='32px system-ui'
  let row=0
  for(const line of (note||t('01   Check 200 GbE links\n02   Run NCCL tests\n03   Compare tokens/s','01   检查 200 GbE 链路\n02   运行 NCCL 测试\n03   对比每秒生成速度')).split('\n')){
   let part=''
   for(const char of line){if(c.measureText(part+char).width>510){if(row<7)c.fillText(part,920,310+row++*59);part=''}part+=char}
   if(row<7)c.fillText(part,920,310+row++*59)
  }
 })
 box(board,0,-5,.37,16,.12,.55,dark)
 for(let i=0;i<3;i++)rod(board,[i*1.7,-4.85,.39],[i*1.7+1.4,-4.85,.39],.083,[0x305597,0xc44f3a,0x268678][i])
 action(board,t('Edit whiteboard','编辑白板'),()=>{})
 // Side wall framed landscape print and a low walnut shelf.
 const print=group(root,21.63,6,-2);print.rotation.y=-Math.PI/2
 box(print,0,0,0,14.6,9,.26,wood)
 art(print,0,0,.14,14.1,8.5,(c,w,h)=>{
  c.fillStyle='#efd4ac';c.fillRect(0,0,w,h);c.fillStyle='#df7344';c.beginPath();c.arc(1040,290,166,0,7);c.fill()
  for(let i=0;i<4;i++){
   c.fillStyle=['#ad8770','#68807a','#325361','#192f3c'][i]
   c.beginPath();c.moveTo(0,h)
   for(let x=0;x<=w+5;x+=5)c.lineTo(x,420+115*i+89*Math.sin(x*.006+i)+42*Math.cos(x*.015)+9*Math.sin(x*.073))
   c.lineTo(w,h);c.fill()
  }
 })
 for(const x of [-13.6,12.8]){
  box(root,x,1,-18.99,6,.29,3,wood)
  for(let i=0;i<6;i++)box(root,x-2.2+i*.61,2.54,-19.1,.55,2.8,1.89,[0x994c39,0x284956,0x68816d,cream][i%4])
  plant(x+1.91,1.16,-18.7,.52)
 }
 // Height-adjustable desk light and warm pool of light.
 const lamp=group(root,9.8,0,-2.5)
 cyl(lamp,0,.09,0,.69,.18,dark)
 rod(lamp,[0,.14,0],[.19,3.24,-.68],.076,brass)
 rod(lamp,[.19,3.24,-.68],[-.84,5.1,.51],.083,dark)
 cyl(lamp,-.84,4.87,.51,.31,.53,0xe0b366,.68)
 const bulb=glow(0xffdea5);cyl(lamp,-.84,4.59,.51,.63,.03,bulb)
 const warm=new T.PointLight(0xffbb75,27,12,1.8)
 warm.position.set(-.84,4.34,.62);lamp.add(warm)
 action(lamp,t('Toggle desk lamp','开关台灯'),()=>{
  warm.visible=!warm.visible;bulb.color.set(warm.visible?0xffdea5:0x55493a);render()
 })
 const mug=group(root,9.91,0,3.73)
 cyl(mug,0,.044,0,.59,.07,wood);cyl(mug,0,.512,0,.41,.87,0xdcd3bd,.35)
 cyl(mug,0,.951,0,.361,.01,0x482819)
 mesh(mug,new T.TorusGeometry(.224,.052,10,24),cream,.42,.53,0)
 const book=group(root,-4.82,0,3.5);book.rotation.y=-.09
 box(book,0,.06,0,1.4,.12,2,0x233f48,.042)
 box(book,0,.128,0,1.32,.032,1.93,cream)
 for(let i=0;i<8;i++)box(book,0,.146,-.68+i*.17,1.12,.004,.009,0x91a8aa)
 rod(book,[-.18,.195,.85],[.48,.195,-.36],.043,brass)
 return {root,actions,board,diagram,save(value){note=value;try{localStorage.setItem('spark-board',note)}catch{}diagram.redraw();render()},note:()=>note}
}
function buildTower({T,root,group,box,render,t}){
 const tower=group(root,-4.91,-7.26,.84)
 const black=0x121820,graphite=0x283342
 const led=new T.MeshBasicMaterial({color:0x76dfda})
 for(const x of [-1,1])for(const z of [-2,2])box(tower,x,.105,z,.35,.21,.55,black)
 box(tower,0,.72,0,2.45,1.13,5.15,black,.08)
 box(tower,0,5.47,0,2.45,.21,5.15,graphite,.055)
 box(tower,-1.17,3.2,0,.12,4.38,5.1,graphite)
 box(tower,0,3.19,-2.51,2.44,4.38,.14,black)
 box(tower,0,2.87,2.52,2.45,5.34,.12,graphite,.04)
 box(tower,1.19,3.28,0,.046,4.16,4.91,new T.MeshPhysicalMaterial({color:0x7994a7,transparent:true,opacity:.19,roughness:.14,depthWrite:false}))
 box(tower,-1.02,3.46,-.54,.17,3.54,3.21,0x13282a)
 for(let i=0;i<4;i++)box(tower,-.78,3.91,.14+i*.142,.3,1.64,.09,i%2?graphite:led)
 for(let i=0;i<2;i++){
  box(tower,.01,1.67+i*.601,-.57,1.97,.48,3.73,graphite,.05)
  box(tower,1.007,1.72+i*.601,-.57,.024,.05,3.32,led)
 }
 for(let i=0;i<20;i++)box(tower,0,5.585,-2+i*.205,1.98,.024,.083,black)
 for(const y of [1.18,2.8,4.42]){
  const fan=group(tower,0,y,2.61)
  const ring=new T.Mesh(new T.TorusGeometry(.671,.027,8,48),led)
  fan.add(ring)
  for(let i=0;i<9;i++){
   const g=group(fan);g.rotation.z=i*Math.PI*2/9
   box(g,0,.385,0,.224,.55,.066,black,.03).rotation.z=.38
  }
  box(fan,0,0,.052,.32,.32,.09,graphite,.04)
 }
 for(let i=-11;i<=11;i++)box(tower,i*.095,2.8,2.72,.022,4.89,.048,black)
 for(let i=0;i<3;i++)box(tower,-.77+i*.23,5.34,2.59,.135,.063,.046,black)
 box(tower,.82,5.34,2.59,.129,.078,.036,led)
 const fill=new T.PointLight(0x77dfee,3,5)
 fill.position.set(.54,3.62,.92);tower.add(fill)
 tower.userData={tip:t('Workstation · Toggle case lighting','工作站主机 · 开关机箱灯'),activate(){
  fill.visible=!fill.visible;led.color.set(fill.visible?0x76dfda:0x343a41);render()
 }}
 return tower
}

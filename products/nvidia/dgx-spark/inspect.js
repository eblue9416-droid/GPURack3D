function inspection({T,scene,canvas,group,render,cam,controls,t,restore}){
 const pivot=group(scene)
 let flight=null,animating=false,pending=null
 let item=null,foot=null,drag=null,removed=false
 const panel=$('exam')
 const active=()=>!!item
 function pose(side){
  if(animating){pending=side;return}
  pivot.rotation.set(0,0,0)
  if(side==='back'||side==='front'){
   const w=foot?1.5:item.userData.power?1.54:item.userData.device==='SN3700'?4.28:4.4
   cam.zoom=Math.min(3.4,(cam.right-cam.left)/w*.82)
   cam.updateProjectionMatrix()
  }
  if(side==='back')pivot.rotation.y=Math.PI
  if(side==='base')pivot.rotation.x=-Math.PI/2
  if(side==='top')pivot.rotation.x=Math.PI/2
  if(side==='angle')pivot.rotation.set(.35,-.44,0)
  render()
 }
 function fit(){
  const aspect=canvas.clientWidth/canvas.clientHeight
  const extent=foot||item.userData.power?2.28:item.userData.device==='SN3700'?7.5:5.5
  const h=extent*Math.max(1.12,1.06/aspect)
  cam.left=-h*aspect/2;cam.right=-cam.left;cam.top=h*.51;cam.bottom=cam.top-h
  cam.position.set(0,0,15);cam.lookAt(0,0,0);cam.updateProjectionMatrix()
 }
 function cover(show){
  removed=show
  foot.position.set(show?1.55:0,show?-.24:0,0)
  item.position.x=show?-.775:0
  item.scale.setScalar(show?.63:1)
  item.position.x*=item.scale.x;item.position.y=-.2525*item.scale.y
  $('cover').textContent=show?t('Install base','装回底盖'):t('Remove base','拆下底盖')
  $('part').textContent=show?t('Magnetic pad removed · antenna, fasteners and model markings','磁吸防滑盖已拆下 · 天线、紧固螺丝与型号铭牌'):t('Drag to rotate · scroll to zoom','拖动旋转 · 滚轮缩放')
  cam.zoom=1;cam.updateProjectionMatrix();pose('base')
 }
 function show(source,name,view,backdrop){
  if(item)pivot.remove(item)
  item=source.clone();item.rotation.set(0,0,0);item.position.set(0,-.22,0)
  item.traverse(m=>{m.receiveShadow=m.castShadow=false;if(m.userData.kind)m.visible=false})
  if(source.userData.power){
   const path=new T.CatmullRomCurve3([[-.185,.21,.97],[-.19,.21,1.11],[-.49,.21,1.17],[-.68,.21,.91],[-.69,.21,.18],[-.68,.21,-.3]].map(p=>new T.Vector3(...p)))
   const cord=new T.Mesh(new T.TubeGeometry(path,48,.026,10,false),new T.MeshStandardMaterial({color:0x252428}))
   cord.name='fixedLead';item.add(cord)
   for(const [z,w,h,d,color] of [[-.39,.116,.071,.20,0x252428],[-.53,.084,.029,.08,0x96989b]]){
    const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
    part.name='fixedLead';part.position.set(-.68,.21,z);part.userData.tip='USB-C PD · 240 W';item.add(part)
   }
  }
  pivot.add(item);foot=item.getObjectByName('foot')
  $('device').textContent=name
  $('cover').hidden=!foot
  $('part').textContent=t('Drag to rotate · scroll to zoom','拖动旋转 · 滚轮缩放')
  panel.hidden=true
  controls.enabled=false;cam.zoom=1;fit()
  if(foot)cover(false)
  else if(source.userData.power)$('part').textContent=t('IEC C6 input · Fixed USB-C · 48 V / 5 A · 240 W','IEC C6 梅花输入 · 固定 USB-C 输出 · 48 V / 5 A · 240 W')
  else $('part').textContent=(source.userData.device==='SN3700'?'428 × 559 × 44 mm · 32 QSFP56':'440 × 204 × 43 mm · 16 RJ45 · 2 combo SFP+')+t(' · Drag to rotate',' · 拖动旋转')
  pose('angle')
  const center=new T.Vector3(0,foot?.2525:.22,0).applyMatrix4(source.matrixWorld)
  const depth=-center.clone().applyMatrix4(view.matrixWorldInverse).z
  const projected=center.project(view)
  const height=cam.top-cam.bottom
  const frameHeight=view.isPerspectiveCamera?2*Math.max(.3,depth)*Math.tan(T.MathUtils.degToRad(view.fov/2))/view.zoom:(view.top-view.bottom)/view.zoom
  const origin=new T.Vector3(T.MathUtils.clamp(projected.x,-1,1)*cam.right,(T.MathUtils.clamp(projected.y,-1,1)+.02)*height/2,0)
  const orientation=view.quaternion.clone().invert().multiply(source.getWorldQuaternion(new T.Quaternion()))
  flight={origin,orientation,ratio:T.MathUtils.clamp(height/frameHeight,.035,1),backdrop}
  fly(false)
 }
 function fly(reverse){
  canvas.classList.add('in-flight')
  animating=true;panel.hidden=true;drag=null;$('tip').hidden=true
  const {origin,orientation,ratio,backdrop}=flight
  const angle=pivot.quaternion.clone(),zoom=cam.zoom
  tween(reverse?420:570,u=>{
   const a=reverse?1-u:u
   pivot.position.copy(origin).multiplyScalar(1-a)
   pivot.position.y+=Math.sin(a*Math.PI)*(cam.top-cam.bottom)*.09
   pivot.scale.setScalar(T.MathUtils.lerp(ratio,1,a))
   pivot.quaternion.slerpQuaternions(orientation,angle,a)
   cam.zoom=T.MathUtils.lerp(1,zoom,a);cam.updateProjectionMatrix()
   backdrop.style.opacity=String(1-a)
   render()
  },()=>{
   animating=false
   canvas.classList.remove('in-flight')
   if(reverse){backdrop.remove();flight=null;dispose();return}
   panel.hidden=false
   const action=pending;pending=null
   if(action==='close')close()
   else if(action)pose(action)
  })
 }
 function close(){
  if(!item)return
  if(animating){pending='close';return}
  if(removed&&foot)cover(false)
  fly(true)
 }
 function dispose(){
  pending=null;pivot.position.set(0,0,0);pivot.scale.setScalar(1)
  item.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.name==='fixedLead'){m.geometry.dispose();m.material.dispose()}});pivot.remove(item);item=null;foot=null;drag=null;panel.hidden=true;restore()
 }
 $('put').onclick=close
 $('cover').onclick=()=>cover(!removed)
 for(const el of panel.querySelectorAll('[data-pose]'))el.onclick=()=>{cam.zoom=1;cam.updateProjectionMatrix();pose(el.dataset.pose)}
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&item&&!$('browser').open){e.stopImmediatePropagation();close()}})
 canvas.addEventListener('pointerdown',e=>{
  if(!item||animating)return
  $('tip').hidden=true;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]
 })
 canvas.addEventListener('pointermove',e=>{
  if(!drag||!item||animating)return
  pivot.rotateOnWorldAxis(new T.Vector3(0,1,0),(e.clientX-drag[0])*.01)
  pivot.rotateOnWorldAxis(new T.Vector3(1,0,0),(e.clientY-drag[1])*.01)
  drag=[e.clientX,e.clientY];render()
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 canvas.addEventListener('wheel',e=>{
  if(!item||animating)return
  e.preventDefault();cam.zoom=T.MathUtils.clamp(cam.zoom*Math.exp(-e.deltaY*.001),.6,6);cam.updateProjectionMatrix();render()
 },{passive:false})
 return {active,show,close,fit,pose,pivot}
}

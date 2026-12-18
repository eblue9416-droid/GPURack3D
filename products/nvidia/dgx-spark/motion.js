// Both transitions use the same clock and respect the system motion setting.
function tween(ms,paint,finish){
 const start=performance.now()
 function frame(now){
  const u=Math.min(1,Math.max(0,(now-start)/ms))
  paint(u*u*(3-2*u))
  if(u<1)requestAnimationFrame(frame)
  else finish()
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){paint(1);finish()}
 else requestAnimationFrame(frame)
}
function workstation({T,canvas,eye,render,walk,controls,session,focusView,current,t}){
 let saved=null,moving=false
 const dock=$('seat')
 function sit(){
  if(saved)return
  saved={position:eye.position.clone(),rotation:eye.rotation.clone(),zoom:eye.zoom,view:current()}
  session.release()
  if(saved.view!=='room')focusView('room')
  walk.clear();controls.enabled=false
  document.body.classList.add('atdesk')
  $('tip').hidden=true
  animate(false)
 }
 function animate(leave){
  moving=true;dock.hidden=true
  const from=saved.position,to=new T.Vector3(7.1,4.48,7.48)
  const start=new T.Quaternion().setFromEuler(saved.rotation)
  const end=leave?eye.quaternion.clone():new T.Quaternion().setFromEuler(new T.Euler(-.254,0,0,'YXZ'))
  const fovZoom=Math.max(.56,Math.min(1.72,eye.aspect*1.32))
  tween(880,u=>{
   const a=leave?1-u:u
   // Approach over the chair back before lowering to seated eye height.
   const glide=1-(1-a)**2,drop=a*a*(3-2*a)
   eye.position.lerpVectors(from,to,glide)
   eye.position.y=T.MathUtils.lerp(from.y,to.y,drop)+Math.sin(a*Math.PI)*.65
   eye.quaternion.slerpQuaternions(start,end,glide)
   eye.zoom=T.MathUtils.lerp(saved.zoom,fovZoom,a*a)
   eye.updateProjectionMatrix();render()
  },()=>{
   moving=false
   if(leave){
    eye.rotation.copy(saved.rotation)
    const view=saved.view;saved=null
    document.body.classList.remove('atdesk')
    focusView(view);session.resume()
   }else dock.hidden=false
  })
 }
 let drag=null,shifted=false
 function look(yaw,pitch){
  eye.rotation.set(T.MathUtils.clamp(pitch,-.62,.11),T.MathUtils.clamp(yaw,-.57,.57),0,'YXZ');render()
 }
 $('lookHelp').textContent=t('Drag or use arrows to look','拖动或用方向键转头')
 $('centerView').title=t('Center view','视角回正')
 $('centerView').onclick=()=>look(0,-.254)
 canvas.addEventListener('pointerdown',e=>{
  if(!saved||moving||$('browser').open)return
  canvas.setPointerCapture(e.pointerId)
  drag=[e.clientX,e.clientY,eye.rotation.y,eye.rotation.x];shifted=false
 })
 canvas.addEventListener('pointermove',e=>{
  if(!drag||moving)return
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
  shifted=shifted||Math.hypot(dx,dy)>4
  if(shifted)look(drag[2]-dx*.003,drag[3]-dy*.003)
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 function stand(){if(saved&&!moving)animate(true)}
 $('pc').onclick=sit
 $('read').onclick=()=>openGuide()
 $('stand').onclick=stand
 window.addEventListener('keydown',e=>{
  if(!saved||$('browser').open)return
  if(!moving&&e.code.startsWith('Arrow')){
   e.preventDefault()
   look(eye.rotation.y+((e.code==='ArrowLeft')-(e.code==='ArrowRight'))*.04,eye.rotation.x+((e.code==='ArrowUp')-(e.code==='ArrowDown'))*.035)
   return
  }
  if(e.repeat)return
  if(moving)return
  if(e.key==='Escape'){e.preventDefault();stand()}
  else if(e.code==='KeyE'){e.preventDefault();openGuide()}
 })
 return {sit,dragged:()=>shifted,active:()=>!!saved,click(){if(!moving)openGuide()}}
}

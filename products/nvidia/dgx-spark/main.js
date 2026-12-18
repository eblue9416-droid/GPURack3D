const $=id=>document.getElementById(id)
let zh=false
try{zh=localStorage.getItem('gpu-lang')?.startsWith('zh')}catch{}
const t=(en,cn)=>zh?cn:en
document.documentElement.lang=t('en','zh-CN')
const labels={
 pick:['Inspect Spark','拿起 Spark'],front:['Front','正面'],backio:['Ports','接口'],topside:['Top','顶部'],underside:['Bottom','底部'],put:['Put back · Esc','放回 · Esc'],
 room:['Walk','漫游'],pc:['Sit at PC','坐到电脑前'],read:['E · Firefox','E · 打开 Firefox'],stand:['Esc · Stand up','Esc · 起身'],pw:['Power','供电'],mgmt:['LAN','管理网'],
 back:['← Labs','← 实验室'],nodes:['DGX Spark · Nodes','DGX Spark · 节点数量'],
 iso:['Cluster','集群视角'],rear:['Rear I/O','背部接口'],network:['01 / INTERCONNECT','01 / 互连网络'],
 infer:['02 / INFERENCE','02 / 推理规划'],wiring:['Cable map & hardware','布线表与硬件规格'],
 ml:['Model','模型'],pl:['Weight format','权重精度'],cl:['Context · tokens','上下文 · tokens'],batch:['Sequences','并发序列'],
 hint:['Hover or tap to inspect · Drag to orbit · Scroll to zoom','悬停或点按查看 · 拖动旋转 · 滚轮缩放'],
 method:['Calculation & limits','计算方式与限制'],
 notes:['Decimal GB. Weights = total parameters × bits / 8, plus 10% for quantized weights. BF16 KV = 2 × layers × KV heads × 128 × tokens × sequences × 2 bytes. Reserve 20% per node for OS and runtime. Ideal even sharding only. Memory is separate. Check runtime, parallelism, KV replication and quantization support before deployment.','按十进制 GB 估算。权重 = 总参数 × 位宽 / 8，量化另加 10%。BF16 KV = 2 × 层数 × KV 头数 × 128 × 上下文 × 并发 × 2 字节。单机为系统与运行时预留 20%。按理想均匀分片估算，各机内存独立，实际部署需验证框架、并行策略、KV 复制与量化支持。']
}
for(const [k,v] of Object.entries(labels))$(k).textContent=t(...v)
$('reset').ariaLabel=t('Reset camera','重置镜头')
let count=8,mode='star',draw=()=>{},focusView=()=>{},links=[]
const names={solo:t('Standalone','单机'),pair:t('Direct','双机直连'),ring:t('Ring','环形直连'),star:t('Switched','交换机星形')}
const models=[
 ['Qwen/Qwen3-8B',8.2,36,8],['Qwen/Qwen3-32B',32.8,64,8],
 ['Qwen/Qwen3-235B-A22B-Instruct-2507',235,94,4],
 ['meta-llama/Llama-3.1-405B-Instruct',405,126,8]]
models.forEach(([path],i)=>$('model').add(new Option(path.split('/')[1],i)))
$('model').value=2
$('bits').value=8
function estimate(){
 const bits=+$('bits').value
 $('num').textContent=$('seq').value
 const [path,p,l,h]=models[$('model').value]
 $('card').href='https://huggingface.co/'+path
 const weights=p*bits/8*(bits===16?1:1.1),kv=4*l*h*128*$('ctx').value*$('seq').value/1e9
 const total=weights+kv,budget=128*.8,min=Math.ceil(total/budget)
 const row=(a,b)=>'<div>'+a+'<strong>'+b+'</strong></div>'
 const gb=n=>n.toFixed(1)+' GB'
 const ok=min<=count
 $('result').innerHTML='<strong style="color:'+(ok?'#76e6cf':'#ffae82')+'">'+(ok?t('Within memory budget','在预算内'):t('Over memory budget','超出内存预算'))+'</strong>'+
 row(t('Weights','权重')+' · '+p+'B',gb(weights))+row('KV · BF16',gb(kv))+
 row(t('Total','合计'),gb(total))+
 '<meter max="'+budget+'" value="'+total/count+'"></meter>'+
 row(t('Per node / budget','单机占用 / 预算'),gb(total/count)+' / 102.4 GB')+
 row(t('Minimum by memory','理论最少节点'),min)+
 '<small>'+t('Even sharding assumed · capacity only','假定均匀分片 · 仅估算容量')+'</small>'
}
document.querySelector('aside').oninput=estimate
function buttons(id,choices,current,fn){
 $(id).replaceChildren(...choices.map(v=>{
 const b=document.createElement('button')
 b.textContent=names[v]||v
 b.setAttribute('aria-pressed',v===current)
 b.onclick=()=>fn(v)
 return b
 }))
}
const node=i=>'SP–0'+(i+1)
function update(){
 const options=count===1?['solo']:count===2?['pair','star']:count<=4?['ring','star']:['star']
 if(!options.includes(mode))mode=options[0]
 buttons('counts',[1,2,3,4,5,6,7,8],count,n=>{count=n;update()})
 buttons('modes',options,mode,v=>{mode=v;update()})
 const star=mode==='star'
 links=Array.from({length:star||mode==='ring'?count:count-1},(_,i)=>{
 const next=(i+1)%count,port=mode==='pair'?0:1
 return {i,next,port,label:node(i)+' / P0  ↔  '+(star?'SN3700 / '+(4*i+1):node(next)+' / P'+port)}
 })
 $('title').textContent=star?'NVIDIA Spectrum-2 SN3700':names[mode]
 $('stats').textContent=count+' × NVIDIA GB10 · '+count*128+' GB '+t('aggregate','合计')+'\n'+(star?count+' / 32 QSFP56 · ':'')+(links.length?links.length+' × 200 GbE '+t('links','链路'):'128 GB LPDDR5x')
 $('map').textContent=links.map(l=>l.label).join('\n')
 $('hardware').textContent='DGX Spark · 150 × 150 × 50.5 mm · ConnectX-7\n'+t('Power button · USB-C power · 3 USB-C · HDMI 2.1a · 10 GbE · 2 QSFP. 240 W USB-C adapters · XS716T management LAN · A/B power strips. Wiring schematic only.','开关 · USB-C 电源 · 3 个 USB-C · HDMI 2.1a · 万兆网口 · 双 QSFP。240 W USB-C 适配器 · XS716T 管理网 · A/B 插排。布线为示意。')+(star?t(' SN3700 is an illustrative choice. Verify 200G cable compatibility.',' SN3700 为示例选型，需验证 200G 线缆兼容性。'):'')
 estimate();draw()
}
update()
async function start(){
 const T=await import('three')
 const {OrbitControls}=await import('three/addons/controls/OrbitControls.js')
 const {RoundedBoxGeometry}=await import('three/addons/geometries/RoundedBoxGeometry.js')
 const stage=$('stage'),renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 const canvas=renderer.domElement
 stage.append(canvas)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,5,-5,.01,120)
 const controls=new OrbitControls(cam,canvas)
 controls.enablePan=false; controls.maxPolarAngle=1.54;controls.minZoom=.45;controls.maxZoom=7
 let hw
 const eye=new T.PerspectiveCamera(65,1,.04,110)
 let session,seat,walking=true,exam,walk,sw=null
 const render=()=>{
  renderer.render(scene,walking?eye:cam)
  if(session?.free()&&walking)aim(false)
 }
 controls.addEventListener('change',render)
 scene.add(new T.HemisphereLight(0xfff7ef,0x879cb8,1.65))
 const light=new T.DirectionalLight(0xffeed5,2.25)
 light.position.set(-5,9,4);scene.add(light)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 light.castShadow=true;light.position.set(-10,18,5)
 Object.assign(light.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.1,far:55})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.012;light.shadow.bias=-.00012
 const grid=new T.GridHelper(60,120,0x385160,0x314655)
 grid.material.transparent=true;grid.material.opacity=.32;grid.visible=false
 const V=(...p)=>new T.Vector3(...p)
 function group(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 const {root:chair}=createErgonomicChair(T,{position:[7.1,-7.267,7.85],unitsPerMeter:10})
 const cache=new Map()
 const oak=Array.from({length:3},(_,i)=>{
  const tile=document.createElement('canvas');tile.width=192;tile.height=1536
  const c=tile.getContext('2d')
  c.fillStyle=['#91745a','#a58468','#96795d'][i];c.fillRect(0,0,192,1536)
  let seed=92+i
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let j=0;j<900;j++){
   const x=rand()*192,y=rand()*1536
   c.strokeStyle=j%2?'#54281625':'#fff4d41c';c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+4,y-100,x-5,y-290,x,y-550);c.stroke()
  }
  for(let y=80+127*i;y<1536;y+=440)c.fillRect(0,y,192,1.5)
  const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshStandardMaterial({map,roughness:.68})
 })
 const studioArgs={T,group,box,V,t,render}
 const decor=studio(studioArgs)
 decor.actions.push(buildTower({...studioArgs,root:decor.root}))
 const boardDialog=$('whiteboard')
 $('boardtitle').textContent=t('Lab notes · saved locally','白板计划 · 保存在本机')
 $('savenote').textContent=t('Save','保存')
 $('cancelnote').textContent=t('Cancel','取消')
 $('cancelnote').onclick=()=>boardDialog.close()
 $('editboard').onsubmit=e=>{e.preventDefault();decor.save($('note').value.trim());boardDialog.close()}
 decor.board.userData.activate=()=>{
  session.release();$('note').value=decor.note();boardDialog.showModal()
 }
 boardDialog.onclose=()=>session.resume()
 const screen=desktop(T)
 setInterval(()=>{screen.tick();if(walking)render()},60000)
 hw=hardware({T,box,group,reuse,t})
 function reuse(key,make){if(!cache.has(key))cache.set(key,make());return cache.get(key)}
 function box(g,x,y,z,w,h,d,c,r=0){
  const geometry=reuse([w,h,d,r].join(),()=>r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d))
  const mat=typeof c==='object'?c:reuse(c,()=>new T.MeshStandardMaterial({color:c,metalness:.33,roughness:.46}))
  const m=new T.Mesh(geometry,mat);g.add(m);m.position.set(x,y,z);return m
 }
 function ink(text,grille=false){
  return reuse('ink'+text,()=>{
   const el=document.createElement('canvas');el.width=768;el.height=grille?240:144
   const ctx=el.getContext('2d')
   if(grille){
    ctx.fillStyle='#473522';ctx.fillRect(0,0,768,240)
    ctx.strokeStyle='#d8b580';ctx.lineWidth=3
    for(let x=-40;x<820;x+=10){
     ctx.beginPath()
     for(let y=0;y<=240;y+=3)ctx.lineTo(x+13*Math.sin(y*.033+x*.022),y)
     ctx.stroke()
    }
   }
   ctx.fillStyle=grille?'#19150e':['SN3700','XS716T','SPARK  /  01','DGX SPARK'].includes(text)?'#b8dadf':'#4a3827';ctx.font='bold 92px monospace';ctx.textAlign='center'
   ctx.fillText(text,384,grille?148:106)
   const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   return new T.MeshBasicMaterial({map,transparent:true})
  })
 }
 const dark=0x10151a,gold=0xcbab78
 let lab,overview=true,root,units=[],lines=[],rear=false,targets=[]
 function spark(x,z,i){
  const g=group(root,x,0,z);units.push(g)
  g.userData.tip=node(i)+' · NVIDIA DGX Spark\nGB10 · 128 GB\n'+links.filter(a=>a.i===i||(mode!=='star'&&a.next===i)).map(a=>a.label).join('\n')
  hw.body(g)
  hw.ports(g)
  return g
 }
 function fit(){
  const aspect=stage.clientWidth/stage.clientHeight
  renderer.setSize(stage.clientWidth,stage.clientHeight)
  eye.aspect=aspect;eye.updateProjectionMatrix()
  if(exam?.active()){exam.fit();cam.updateProjectionMatrix();render();return}
  const span=13.8
  const h=Math.max(span*1.08,span*1.08/aspect)
  cam.left=-h*aspect/2;cam.right=-cam.left;cam.top=h*.59;cam.bottom=cam.top-h
  cam.updateProjectionMatrix();render()
 }
 function filter(){
  for(const m of targets)if(m.userData.kind&&m.userData.kind!=="display")m.visible=!rear&&$(m.userData.kind).checked
  render()
 }
 $('layers').onchange=filter
 walk=walkControl({T,canvas,eye,render,active:()=>walking&&session?.running(),canDrag:()=>!session?.free()})
 let lastView='room'
 exam=inspection({T,scene,canvas,group,render,cam,controls,t,restore:()=>{
  root.visible=true
  document.querySelector('.panel').hidden=$('views').hidden=false
  focusView(lastView);session?.resume()
 }})
 function take(source){
  if(exam.active()||seat?.active())return
  const view=(walking?eye:cam).clone()
  view.updateMatrixWorld()
  source.visible=false;renderer.render(scene,view)
  const backdrop=document.createElement('canvas')
  backdrop.width=canvas.width;backdrop.height=canvas.height
  backdrop.getContext('2d').drawImage(canvas,0,0)
  backdrop.className='pickup-room';canvas.before(backdrop)
  source.visible=true
  session.release();walk.clear();walking=false;root.visible=false
  tip.hidden=true;$('pad').hidden=true
  document.querySelector('.panel').hidden=$('views').hidden=true
  $('hint').textContent=t('Visual inspection · cables hidden · Esc to return','外观检查 · 暂时隐藏线缆 · 按 Esc 放回')
  exam.show(source,source.userData.device||node(units.indexOf(source))+' · DGX Spark',view,backdrop)
 }
 $('nvs').onclick=()=>take(sw)
 $('psu').onclick=()=>take(lab.adapters[0])
 $('net').onclick=()=>take(lab.mg)
 $('pick').onclick=()=>take(units[0])
 focusView=value=>{
  if(value==='rear'){take(units[0]);exam.pose('back');return}
  lastView=value;overview=walking=value==='room';rear=false
  walk.clear();controls.enabled=!walking
  lab.room.visible=walking;$('pad').hidden=!walking
  tip.hidden=true;renderer.shadowMap.needsUpdate=true
  $('hint').textContent=walking?t('WASD to walk · Drag to look · Click hardware to inspect','WASD 走动 · 拖动转头 · 点击设备拿起查看'):t(...labels.hint)
  controls.target.set(-.55,0,-.65);cam.position.copy(controls.target).add(V(2,21,10))
  cam.zoom=1;controls.update();fit();filter()
  for(const id of ['room','iso','rear'])$(id).setAttribute('aria-pressed',id===value)
 }
 for(const id of ['room','iso','rear'])$(id).onclick=()=>focusView(id)
 $('reset').onclick=()=>{walk.reset();focusView('room')}
 new ResizeObserver(fit).observe(stage)
 draw=()=>{
  if(exam.active())exam.close()
  if(root){root.traverse(m=>{if(m.isInstancedMesh)m.dispose()});scene.remove(root)}
  sw=null;$('nvs').hidden=mode!=='star'
  for(const m of lines){m.geometry.dispose();m.material.dispose()}
  units=[];lines=[];targets=[];root=group(scene);$('tip').hidden=true
  const star=mode==='star',cols=Math.ceil(count/2)
  for(let i=0;i<count;i++){
   const back=i>=cols,n=back?count-cols:cols
   if(star){
    const g=spark(((i%cols)-(n-1)/2)*2,back?-2.95:2.95,i)
    if(back){g.rotation.y=Math.PI;g.position.y=.79}
   }else if(count<=2)spark((i-(count-1)/2)*2,0,i)
   else{
    const a=i*2*Math.PI/count
    spark(Math.sin(a)*2,Math.cos(a)*2,i).rotation.y=a
   }
  }
  if(star){
   sw=group(root,0,0,-1.745)
   sw.userData.tip='NVIDIA Spectrum-2 SN3700 · 32 × QSFP56'
   hw.network(sw,true)
   box(root,0,.74,-2.95,7.85,.10,1.68,0x536979)
   for(const x of [-3.83,3.83])box(root,x,.35,-2.95,.11,.7,1.63,0x3c4956)
  }
  const jack=(i,j)=>units[i].localToWorld(V(-.313-.19*j,.16,-.76))
  for(const l of links){
   const a=jack(l.i,0),b=star?V(-1.98+l.i*.438,.31,1.13):jack(l.next,l.port)
   const out=(i,p)=>p.clone().add(V(0,0,-.29).applyQuaternion(units[i].quaternion))
   const c=out(l.i,a),d=star?b.clone().add(V(0,0,.24)):out(l.next,b)
   const height=star&&l.i>=cols?1.17+.036*(l.i-cols):.56+.033*l.i
   const mid=c.clone().lerp(d,.5).setY(height)
   const arch=star&&l.i>=cols?
    [c.clone().lerp(d,.22).setY(height),mid.clone().setY(.69+.045*(l.i-cols)),c.clone().lerp(d,.81).setY(.76)]:
    [mid]
   const path=patchLead(T,[a,c,...arch,d,b])
   const m=new T.Mesh(new T.TubeGeometry(path,96,.027,8,false),new T.MeshBasicMaterial({color:l.i<cols?0x60ead0:0x71baff}))
   m.userData.tip=l.label+' · 200 GbE';m.userData.kind="fabric";m.userData.link=l;lines.push(m);root.add(m)
   for(const [p,q] of [[a,c],[b,d]]){
    const plug=box(root,p.x,p.y,p.z,.144,.075,.17,0x495968)
    plug.userData.kind="fabric";plug.lookAt(q);plug.translateZ(.06);plug.userData.tip=m.userData.tip
   }
  }
  lab=buildRoom({T,V,root,group,box,ink,units,lines,star,t,node,hw,screen,chair,oak})
  lab.room.add(decor.root);decor.diagram.redraw()
  root.traverse(m=>{
   if(!m.isMesh)return
   targets.push(m)
   const size=m.geometry.parameters
   if(size?.width>0.26&&size.width<21&&size.height<9&&size.depth<13)m.castShadow=true
   m.receiveShadow=!!(size?.width>.2&&size.depth>.18)
  })
  renderer.shadowMap.needsUpdate=true
  focusView(overview?'room':'iso')
 }
 const ray=new T.Raycaster(),tip=$('tip')
 function aim(use){
  ray.setFromCamera({x:0,y:0},eye)
  const objects=[...decor.actions,...units,...lab.adapters,lab.mg,lab.pc,lab.chair]
  if(sw)objects.push(sw)
  let obj=ray.intersectObjects(objects,true).find(h=>h.object.visible)?.object
  while(obj&&!objects.includes(obj))obj=obj.parent
  $('aim').hidden=!obj
  $('crosshair').classList.toggle('active',!!obj)
  if(!obj)return
  if(obj.userData.activate){
   $('aim').textContent='E · '+obj.userData.tip
   if(use)obj.userData.activate()
   return
  }
  const pc=obj===lab.pc||obj===lab.chair
  $('aim').textContent='E  ·  '+(pc?t('Sit at PC','坐到电脑前'):t('Inspect ','拿起 ')+(obj.userData.device||node(units.indexOf(obj))))
  if(use){
   if(pc)seat.sit()
   else take(obj)
  }
 }
 function inspect(e){
  const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
  ray.setFromCamera({x:x/rect.width*2-1,y:1-y/rect.height*2},walking?eye:cam)
  if(seat?.active()){
   if(seat.dragged())return
   if(e.type==='click'&&ray.intersectObject(lab.pc,true).length)seat.click()
   return
  }
  if(exam.active()){
   const hit=ray.intersectObject(exam.pivot,true).find(h=>h.object.visible&&h.object.userData.tip)
   tip.hidden=!hit
   if(hit){
    tip.textContent=hit.object.userData.tip
    tip.style.left=Math.max(0,Math.min(x+12,rect.width-tip.offsetWidth))+'px'
    tip.style.top=Math.max(0,y-tip.offsetHeight-8)+'px'
   }
   return
  }
  let obj=ray.intersectObjects(targets.filter(m=>{for(let o=m;o;o=o.parent)if(!o.visible)return false;return true}),false)[0]?.object
  let device=obj
  while(device&&!units.includes(device)&&!device.userData.device)device=device.parent
  if(device&&e.type==='click'){take(device);return}
  while(obj&&!obj.userData.tip)obj=obj.parent
  canvas.style.cursor=device||obj?.userData.activate||obj?.userData.browser?'pointer':'grab'
  if(obj?.userData.activate&&e.type==='click'){tip.hidden=true;obj.userData.activate();return}
  if(obj?.userData.browser&&e.type==='click'){seat.sit();return}
  tip.hidden=!obj
  if(obj){
   tip.textContent=obj.userData.tip
   tip.style.left=Math.max(4,Math.min(x+14,rect.width-tip.offsetWidth-6))+'px'
   tip.style.top=Math.max(4,Math.min(y+14,rect.height-tip.offsetHeight-6))+'px'
  }
  lines.forEach(m=>{const l=m.userData.link
   if(!l){m.material.color.set(obj&&(obj===m||obj===units[m.userData.index])?0xffe59c:m.userData.color);return}
   m.material.color.set(obj&&(obj===m||obj===units[l.i]||(mode!=='star'&&obj===units[l.next]))?0xffe59c:l.i<Math.ceil(count/2)?0x60ead0:0x71baff)})
  render()
 }
 canvas.onpointermove=e=>{if(!e.buttons&&!session?.free())inspect(e)}
 let startPoint=null
 canvas.addEventListener('pointerdown',e=>{startPoint=[e.clientX,e.clientY]})
 canvas.onclick=e=>{if(session?.free())return session.center();if(startPoint&&Math.hypot(e.clientX-startPoint[0],e.clientY-startPoint[1])<5)inspect(e)}
 canvas.onpointerleave=()=>{tip.hidden=true;for(const m of lines)m.material.color.set(m.userData.color??(m.userData.link.i<Math.ceil(count/2)?0x60ead0:0x71baff));render()}
 draw()
 session=entry({canvas,eye,render,focusView,walk,aim,walking:()=>walking,exam,fit})
 seat=workstation({T,canvas,eye,render,walk,controls,session,focusView,current:()=>lastView,t})
}
start().catch(e=>{$('loading3d').textContent=$('error').textContent;console.error(e)})

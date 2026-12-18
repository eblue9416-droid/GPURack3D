// Render the desktop on the monitor itself, including the clickable launcher.
function desktop(T){
 const el=document.createElement('canvas');el.width=1280;el.height=740
 const c=el.getContext('2d')
 const gradient=c.createLinearGradient(1150,0,120,720)
 for(const [s,color] of [[0,'#220b37'],[.45,'#542054'],[.76,'#902147'],[1,'#e85420']])gradient.addColorStop(s,color)
 c.fillStyle=gradient;c.fillRect(0,0,1280,740)
 function poly(points,fill,stroke){
  c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath()
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}
 }
 // Faceted numbat motif
 c.save();c.translate(710,367)
 for(let i=0;i<9;i++){
  c.rotate(2*Math.PI/9)
  poly([[0,-295],[194,-220],[0,-182],[-100,-245]],'#e885b00a','#ffdfed20')
 }
 const outline=[[201,41],[86,2],[49,-63],[15,-105],[-29,-104],[-58,-136],[-66,-83],[-139,-61],[-232,23],[-142,9],[-72,49],[-62,112],[-11,130],[32,92],[100,110],[185,73]]
 poly(outline,'#ff9a981b','#ffc2ae99')
 for(const [i,j] of [[1,12],[2,9],[3,12],[5,10],[6,13],[7,10],[1,11],[2,14],[3,10],[9,12],[10,13],[13,15],[0,14]])poly([outline[i],outline[j]],null,'#ffc2ae66')
 c.restore()
 function label(str,x,y,size=20){c.fillStyle='white';c.font='500 '+size+'px Ubuntu,system-ui';c.fillText(str,x,y)}
 function circle(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 c.fillStyle='#17131a';c.fillRect(0,0,1280,40);label('Activities',20,27,18)
 label('◉   ◀   ⏻',1164,27,18)
 c.fillStyle='#211421dd';c.fillRect(0,40,74,700)
 circle(37,85,25,'#ff7438');circle(39,89,17,'#7433c1');circle(44,87,11,'#43197e')
 poly([[12,80],[17,57],[28,72],[36,79],[24,96]],'#ffbc29')
 c.fillStyle='#db6632';c.fillRect(16,141,42,31);c.fillStyle='#e5e0db';c.fillRect(16,148,42,24)
 c.fillStyle='#14131b';c.fillRect(15,203,44,36);label('>_',23,228,19)
 for(let i=0;i<9;i++)circle(24+i%3*13,681+Math.floor(i/3)*13,3,'white')
 label('Ubuntu 24.04 LTS',999,697,26)
 label('Firefox  ·  GPURack3D',95,94,22)
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 function tick(){
  c.fillStyle='#17131a';c.fillRect(526,0,300,40)
  label(new Date().toLocaleString(t('en-US','zh-CN'),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}),560,27,18)
  map.needsUpdate=true
 }
 tick()
 return {material:new T.MeshBasicMaterial({map}),tick}
}
function clusterPage(view){
 const el=$('lesson')
 const title=(a,b)=>'<h2>'+t(a,b)+'</h2>'
 const model=$('model').selectedOptions[0].text
 const summary=t('Simulation · local wiring and capacity only. No live telemetry.','模拟环境 · 仅显示本地布线与容量，未连接真实设备。')
 const star=mode==='star'
 const nodes=Array.from({length:count},(_,i)=>i)
 const stats=[[t('Nodes','节点'),count],[t('Memory','总内存'),count*128+' GB'],['200 GbE',links.length+' '+t('links','条链路')]]
 let html='<small>'+summary+'</small>'
 if(view===4){
  html+=title('Network topology','网络拓扑')+'<p>'+names[mode]+' · '+(star?'SN3700 · ':'')+'NETGEAR XS716T</p>'
  const point=i=>count===1?[300,125]:[300+214*Math.cos(i*2*Math.PI/count),133+99*Math.sin(i*2*Math.PI/count)]
  const line=(a,b)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="#65dcd3" stroke-width="3"/>'
  const tile=([x,y],name)=>'<g transform="translate('+x+' '+y+')"><rect x="-42" y="-16" width="84" height="32" rx="7" fill="#223546" stroke="#628497"/><text y="5" fill="white" font-size="15" text-anchor="middle">'+name+'</text></g>'
  html+='<svg viewBox="0 0 600 266" width="100%" role="img" aria-label="200 GbE">'+links.map(l=>line(point(l.i),star?[300,133]:point(l.next))).join('')+(star?tile([300,133],'SN3700'):'')+nodes.map(i=>tile(point(i),node(i))).join('')+'</svg>'
  html+='<pre>'+links.map(l=>l.label).join('\n')+(links.length?'':t('No cluster links','单机无互连'))+'</pre>'
  html+='<p>'+t('Management · XS716T ports 1–','管理网 · XS716T 端口 1–')+count+(star?' · 15 → SN3700':'')+' · 16 → PC</p>'
 }else{
  html+=title('Cluster status','集群状态')+'<div class="metrics">'+stats.map(([k,v])=>'<div>'+k+'<br><b>'+v+'</b></div>').join('')+'</div>'
  html+='<table><thead><tr><th>'+t('Node','节点')+'</th><th>'+t('Example IP','示例 IP')+'</th><th>XS716T</th><th>QSFP</th></tr></thead><tbody>'+nodes.map(i=>'<tr><td>'+node(i)+'</td><td>192.168.50.'+(11+i)+'</td><td>P'+(i+1)+'</td><td>'+links.filter(l=>l.i===i||(!star&&l.next===i)).length+' / 2</td></tr>').join('')+'</tbody></table>'
  html+='<p>GB10 · 128 GB × '+count+' · Delta ADP-240LB B × '+count+'</p>'
  html+=title('Inference estimate','推理估算')+'<p>'+model+' · '+$('bits').selectedOptions[0].text+' · '+$('ctx').value+' tokens × '+$('seq').value+'</p><div class="estimate">'+$('result').innerHTML+'</div>'
 }
 el.innerHTML=html;el.querySelectorAll('.estimate strong').forEach(n=>n.style.color=n.style.color?'#135b52':'')
}

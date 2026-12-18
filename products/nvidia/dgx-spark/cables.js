// Span between supports. A quadratic sag profile approximates a shallow
// hanging cable. Keep plug ends straight and limit droop near the table.
function cablePath(T,points,radius=.54){
 const path=new T.CurvePath()
 function span(a,b,terminal){
  const length=Math.hypot(a.x-b.x,a.z-b.z)
  const floor=Math.min(a.y,b.y)<0?-7.19:.54
  const drop=terminal?0:Math.min(length*.115,Math.max(0,Math.min(a.y,b.y)-floor),.38)
  if(drop<.018||length<.6){path.add(new T.LineCurve3(a,b));return}
  const mid=a.clone().lerp(b,.5);mid.y-=2*drop
  path.add(new T.QuadraticBezierCurve3(a,mid,b))
 }
 let prev=points[0]
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1]
  const ab=b.distanceTo(a),bc=b.distanceTo(c)
  if(Math.min(ab,bc)<1e-6)continue
  const start=b.clone().lerp(a,Math.min(radius/ab,.48))
  const end=b.clone().lerp(c,Math.min(radius/bc,.48))
  span(prev,start,i===1)
  path.add(new T.QuadraticBezierCurve3(start,b,end))
  prev=end
 }
 span(prev,points.at(-1),true)
 return path
}
// Tangent-continuous, flexible patch leads. The ends follow the actual ports.
function patchLead(T,points){
 return new T.CatmullRomCurve3(points,false,'centripetal')
}

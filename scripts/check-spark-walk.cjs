// Exercise the same spawn, collision checks and input handlers as the browser.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/../products/nvidia/dgx-spark/office.js','utf8')
const listeners={}
let frame
const {walkControl}=vm.runInNewContext(source+'\n;({walkControl})',{
 window:{addEventListener:(key,fn)=>listeners[key]=fn},
 performance:{now:()=>0},requestAnimationFrame:fn=>{frame=fn;return 1},
 $:()=>({children:[],open:false})
})
class Vector3{
 constructor(x,y,z){this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z})}
 normalize(){return this} // Single-key unit vectors only.
 multiplyScalar(n){this.x*=n;this.z*=n;return this}
 applyAxisAngle(_,angle){assert.equal(angle,0);return this}
}
const eye={position:new Vector3(),rotation:new Vector3(),updateProjectionMatrix(){}}
const walk=walkControl({T:{Vector3},canvas:{addEventListener(){}},eye,render(){},active:()=>true})
for(const [code,axis,sign] of [['KeyW','z',-1],['KeyS','z',1],['KeyA','x',-1],['KeyD','x',1]]){
 walk.reset()
 const before=eye.position[axis]
 listeners.keydown({code,target:{matches:()=>false},preventDefault(){}})
 frame(16)
 listeners.keyup({code})
 frame(32)
 assert.ok((eye.position[axis]-before)*sign>0,code+' blocked at spawn')
}
console.log('Spark spawn: W A S D passed')

const {dest,outputs}=require('./build.cjs')
const http=require('node:http'),path=require('node:path'),fs=require('node:fs'),{execFile}=require('node:child_process')
const files=new Map()
for(const file of outputs){
 files.set('/'+file,file)
 if(file.endsWith('.html'))files.set('/'+file.slice(0,-5),file)
}
files.set('/','index.html')
function serve(req,res){
 const p=files.get(req.url.split('?')[0])
 if(!p)return res.writeHead(404).end()
 const data=fs.readFileSync(path.join(dest,p))
 res.writeHead(200,{'Content-Type':({'.jpg':'image/jpeg','.xml':'application/xml','.txt':'text/plain; charset=utf-8'})[path.extname(p)]||'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(data)
}
if(process.argv.includes('--check')){
 for(const url of [...files.keys(),'/rubin?tour=tray'])serve({url},{writeHead(n){if(n!==200)throw Error(url)},end(data){if(!data.length)throw Error(url)}})
 console.log('Checked',new Set(files.values()).size,'files and tour route in memory')
}else{
 const server=http.createServer(serve)
 server.on('error',e=>{if(e.code==='EADDRINUSE'){server.listen(0,'127.0.0.1');return}console.error(e.message);process.exitCode=1})
 server.on('listening',()=>{
 const url='http://127.0.0.1:'+server.address().port+'/'
 console.log(url,'按 Ctrl+C 停止预览')
 http.get(url,r=>{if(r.statusCode===200)execFile('/usr/bin/open',[url],e=>{if(e)console.log('请在浏览器打开',url)});r.resume()})
 })
 server.listen(8790,'127.0.0.1')
}

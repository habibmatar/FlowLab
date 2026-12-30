// Optional single-file distribution. No package installation.
const fs=require('node:fs')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
let page=read('index.html').replace(/<link rel="stylesheet" href="style\.css(?:\?v=[\w.-]+)?">/,()=>'<style>'+read('style.css')+'</style>')
page=page.replace(/<script src="([\w.]+)(?:\?v=[\w.-]+)?"><\/script>/g,(_,f)=>'<script>\n'+read(f).replace(/<\/script/gi,'<\\/script')+'\n</script>')
fs.writeFileSync('FlowLab.html',page+'\n<!--\n'+read('LICENSE')+'\n-->\n')

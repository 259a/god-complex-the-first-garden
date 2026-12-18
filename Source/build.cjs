const fs=require('fs')
fs.mkdirSync('Tests',{recursive:true})
if(!fs.readFileSync('shell.html','utf8').includes('/*GAME*/'))throw Error('Invalid template')
let code=require('esbuild').buildSync({entryPoints:['game.js'],bundle:true,minify:true,write:false,legalComments:'none'}).outputFiles[0].text
fs.writeFileSync('../God Complex.html',fs.readFileSync('shell.html','utf8').replace('/*ATLAS*/',()=>fs.readFileSync('atlas.css','utf8')).replace('/*GAME*/',()=>code.replaceAll('</script','<\\/script'))+'\n<!--'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'-->')


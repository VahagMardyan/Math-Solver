importScripts('pyodide.js')
async function init(){
 const py=await loadPyodide({indexURL:new URL('.',location.href).href})
 await py.loadPackage(['mpmath','sympy'])
 py.runPython(await (await fetch('mathcore.py?steps=desc',{cache:'no-store'})).text())
 const solve=py.globals.get('solve_input'), sample=py.globals.get('sample')
 onmessage=({data:d})=>{
  try{
   if(d.view)postMessage({view:d.view,points:JSON.parse(sample(d.text,d.lo,d.hi,d.count,d.unit))})
   else postMessage(JSON.parse(solve(JSON.stringify(d))))
  }catch(error){console.error(String(error));postMessage({error:'invalid'})}
 }
 postMessage({ready:true})
}
init().catch(e=>postMessage({error:'failed'}))

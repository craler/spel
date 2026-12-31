'use strict';
// Makes lund.html out of index.html: the same page with the scripts of Lund in between the others. Run it when index.html has changed: node lund/bygg.js
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),page=fs.readFileSync(path.join(root,'index.html'),'utf8'),v=page.match(/js\/core\.js\?v=(\w+)/)[1];
// Each script of Lund and the one that it comes right after. (null: before all of them)
const after={egen:null,karta:'plan',plan:'plan',kanda:'plan',domkyrkan:'plan',husen:'plan',city:'city',walkers:'traffic',traffic:'traffic',mark:'shaders',hus:'pad',streck:'pad',saker:'pad'};
const tag=(dir,name)=>'<script src="./'+dir+'/'+name+'.js?v='+v+'"></script>';
function swap(s,from,to){if(s.split(from).length!==2)throw Error('Once, please: '+from);return s.replace(from,()=>to);}
let out=page;
for(const [name,at] of Object.entries(after).reverse()){const old=tag('js',at||'core');out=swap(out,old,at?old+tag('lund',name):tag('lund',name)+old);}
out=swap(out,'<title>Duv-Diarré • Kornhalls spelhörna</title>','<title>Duv-Diarré i Lund • Kornhalls spelhörna</title><meta name="robots" content="noindex">');
out=swap(out,'<small id="place">Kornhalls spelhörna</small>','<small id="place">Lund, provbana</small>');
out=swap(out,'<button id="ringgo"','<button hidden id="ringgo"');
module.exports=out;if(require.main===module)fs.writeFileSync(path.join(root,'lund.html'),out);

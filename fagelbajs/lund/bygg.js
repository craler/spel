'use strict';
// Makes lund.html out of index.html: the same page with the scripts of Lund in between the others. Run it when index.html has changed: node lund/bygg.js
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),page=fs.readFileSync(path.join(root,'index.html'),'utf8'),v=page.match(/js\/core\.js\?v=(\w+)/)[1];
// Each script of Lund and the one that it comes right after. (null: before all of them)
const after={egen:null,karta:'plan',plan:'plan',kanda:'plan',domkyrkan:'plan',husen:'plan',spar:'plan',city:'city',walkers:'traffic',traffic:'traffic',backar:'shaders',mark:'shaders',cyklister:'shaders',mossa:'shaders',vaderljus:'shaders',fasad:'pad',hus:'pad',streck:'pad',saker:'pad',tag:'pad',verkstad:'pad',bok:'pad',ral:'pad',sparvagn:'pad',student:'pad',torg:'pad',tivoli:'pad',park:'pad',kyrkan:'pad',original:'pad',cyklar:'pad',storkar:'pad',fika:'pad',kajor:'pad',ljudbild:'pad',flock:'pad',finn:'pad',vader:'pad',blom:'pad',backvy:'pad',vykort:'main',uppdrag:'main',bokvy:'main',fyrverkeri:'main',post:'main',skyltar:'main',priser:'main',bild:'main',tidning:'main'};
const tag=(dir,name)=>'<script src="./'+dir+'/'+name+'.js?v='+v+'"></script>';
function swap(s,from,to){if(s.split(from).length!==2)throw Error('Once, please: '+from);return s.replace(from,()=>to);}
let out=page;
for(const [name,at] of Object.entries(after).reverse()){const old=tag('js',at||'core');out=swap(out,old,at?old+tag('lund',name):tag('lund',name)+old);}
out=swap(out,'<title>Duv-Diarré • Kornhalls spelhörna</title>','<title>Duv-Diarré i Lund • Kornhalls spelhörna</title><meta name="robots" content="noindex">');
out=swap(out,'<small id="place">Kornhalls spelhörna</small>','<small id="place">Lund, provbana</small>');
// (The ring course follows streets that are not here: its place in the menu goes to the postcard, lund/uppdrag.js.) And where the map comes from has to stand on the page.
out=swap(out,'<meta name="robots" content="noindex">','<meta name="robots" content="noindex"><style>#kartdata{position:fixed;z-index:9;left:0;right:0;bottom:0;margin:0;padding:1px 8px calc(1px + env(safe-area-inset-bottom));font:10px/1.35 system-ui,sans-serif;text-align:center;color:#fff;background:#0007}#kartdata a{color:inherit}body:not(.menu) #kartdata,body.paus #kartdata{display:none}</style>');
out=swap(out,'<div id="overlay">','<p id="kartdata">Ortofoto och Markhöjdmodell © Lantmäteriet, bearbetade, <a href="https://creativecommons.org/licenses/by/4.0/deed.sv" target="_blank" rel="noopener">CC BY 4.0</a> · Karta © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, Overture Maps Foundation</p>\n<div id="overlay">');
module.exports=out;if(require.main===module)fs.writeFileSync(path.join(root,'lund.html'),out);

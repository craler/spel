'use strict';
// Lund is a game of its own beside the ordinary one: what is remembered here is kept apart, and nothing from here ever reaches the shared high scores. This comes before every other script.
(()=>{
 const real=(()=>{try{return window.localStorage;}catch{return null;}})(),own=key=>String(key).replace(/^fagelbajs\./,'fagelbajs.lund.'),fresh=/\.(scores|best|goals|unfinished|flights|ringar|season)$/;
 // A setting, the wardrobe and so on start out as they are in the ordinary game, and are changed only here after that.
 const kept={getItem(key){if(!real)return null;const v=real.getItem(own(key));return v!==null||fresh.test(key)?v:real.getItem(key);},setItem(key,value){if(real)real.setItem(own(key),value);},removeItem(key){if(real)real.removeItem(own(key));}};
 Object.defineProperty(window,'localStorage',{value:kept,configurable:true});
 const send=window.fetch.bind(window);window.fetch=(url,...rest)=>/supabase/.test(String(url&&url.url||url))?Promise.reject(new Error('Lund has a list of its own')):send(url,...rest);
})();

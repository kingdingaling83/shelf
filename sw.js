"use strict";
// Keeps the last copy for when there's no signal, & sends anything waiting once it's back.
const C="shelf-4",FILES=["./","data.bin","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>Promise.all(FILES.map(f=>fetch(f,{cache:"no-store"}).then(r=>r.ok&&c.put(f,r)).catch(()=>{})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
const name=e.request.mode==="navigate"?"./":u.pathname.split("/").pop()||"./";if(!FILES.includes(name))return;e.respondWith(fresh(name))});
async function fresh(name){const c=await caches.open(C),old=await c.match(name);try{const stop=new AbortController(),t=setTimeout(()=>stop.abort(),old?5000:30000),r=await fetch(name,{cache:"no-store",signal:stop.signal});const body=await r.blob();clearTimeout(t);if(!r.ok)throw 0;const keep=new Response(body,{headers:{"content-type":r.headers.get("content-type")||""}});await c.put(name,keep.clone());return keep}
catch(_){if(old){const h=new Headers(old.headers);h.set("x-saved","1");return new Response(await old.blob(),{headers:h})}return Response.error()}}
self.addEventListener("sync",e=>{if(e.tag==="out")e.waitUntil(flush())});
function idb(mode,fn){return new Promise((ok,no)=>{const o=indexedDB.open("shelf",1);o.onupgradeneeded=()=>o.result.createObjectStore("k");o.onerror=()=>no(o.error);o.onsuccess=()=>{const t=o.result.transaction("k",mode),r=fn(t.objectStore("k"));t.oncomplete=()=>{o.result.close();ok(r&&r.result)};t.onerror=()=>{o.result.close();no(t.error)}}})}
const b2=b=>{let s="";for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s)},b1=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function mk(m){return crypto.subtle.importKey("raw",b1(m.k),"AES-GCM",false,["encrypt","decrypt"])}
async function post(m,x){const iv=crypto.getRandomValues(new Uint8Array(12)),t=new TextEncoder(),c=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:t.encode("in")},await mk(m),t.encode(JSON.stringify({i:x.id,k:x.k||"r",b:x.body})))),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);const r=await fetch(m.u+"/in",{method:"POST",headers:{authorization:"Bearer "+m.t},body:b2(o)});if(!r.ok)throw Error("later")}
const range=IDBKeyRange.bound("out:","out:\uffff");
async function flush(){await navigator.locks.request("out",async()=>{const m=await idb("readonly",s=>s.get("mail"));if(!m)return;for(const x of await idb("readonly",s=>s.getAll(range))){await post(m,x);await idb("readwrite",s=>s.delete(x.key));if(x.add)await idb("readwrite",s=>s.put({...x,sent:Date.now()},"sent:"+x.id))}})}

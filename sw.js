const cacheName='pechadas-'+self.registration.scope+'-v2'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','app.mjs','model.mjs','style.css','manifest.webmanifest','180.png','192.png','512.png'])))
self.onactivate=e=>e.waitUntil((async()=>{
 for(const name of await caches.keys()){
 if(name.startsWith('pechadas-'+self.registration.scope+'-v')&&name!==cacheName)await caches.delete(name)
 }
 await self.clients.claim()
})())
self.onfetch=e=>{
 if(e.request.method==='GET') e.respondWith(caches.open(cacheName).then(async c=>
 (await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
}

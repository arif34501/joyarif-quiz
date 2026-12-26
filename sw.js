/* JoyAriF: network first, cache for offline */
var CACHE = "joyarif-v2";
var FILES = ["./", "index.html", "quiz-1-my-quiz.html", "quiz-2-freelancing.html",
  "quiz-3-vocabulary-topics.html", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll(FILES.map(function(f){ return new Request(f, {cache:"reload"}); }));
  }).then(function(){ return self.skipWaiting(); }));
});

/* remove old saved pages of this app only (localStorage history is not touched) */
self.addEventListener("activate", function(e){
  var scope = self.registration.scope;
  e.waitUntil(caches.keys().then(function(names){
    return Promise.all(names.filter(function(n){ return n !== CACHE; }).map(function(n){
      return caches.open(n).then(function(c){
        return c.keys().then(function(reqs){
          return Promise.all(reqs.filter(function(r){ return r.url.indexOf(scope) === 0; })
            .map(function(r){ return c.delete(r); }));
        });
      });
    }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET" || req.url.indexOf(self.registration.scope) !== 0) return;
  e.respondWith(
    fetch(req.url, {cache:"no-cache"}).then(function(res){
      if(res.ok){
        var copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(function(c){ return c.put(req.url, copy); }));
      }
      return res;
    }).catch(function(){
      return caches.open(CACHE).then(function(c){
        return c.match(req.url, {ignoreSearch:true}).then(function(r){ return r || Response.error(); });
      });
    })
  );
});

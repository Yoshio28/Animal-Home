(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.getElementById('year').textContent = new Date().getFullYear();

  /* Navbar fijo: borde al bajar, menú en celular y sección activa */
  var nav = document.querySelector('.nav'), menuBtn = document.getElementById('menu-btn'), links = document.getElementById('nav-links');
  function onScrollNav(){ nav.classList.toggle('scrolled', window.scrollY > 8); }
  onScrollNav(); window.addEventListener('scroll', onScrollNav, { passive: true });
  function closeMenu(){ links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function(){ var o = links.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', String(o)); });
  links.addEventListener('click', function(e){ if(e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', function(e){ if(!nav.contains(e.target)) closeMenu(); });
  if('IntersectionObserver' in window){
    var navLinks = [].slice.call(links.querySelectorAll('a[href^="#"]'));
    var secIO = new IntersectionObserver(function(es){
      es.forEach(function(en){
        if(!en.isIntersecting) return;
        navLinks.forEach(function(a){ a.setAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id ? 'true' : 'false'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function(a){ var sec = document.querySelector(a.getAttribute('href')); if(sec) secIO.observe(sec); });
  }

  /* Animación de temporada: el <head> fija data-season; aquí solo se describe la escena */
  var sceneTitle = document.getElementById('scene-title');
  var SCENES = {
    christmas: 'Ilustración animada: un perro y un gato felices con gorro de Navidad dentro de una casita con luces, mientras cae la nieve',
    winter: 'Ilustración animada: un perro y un gato felices con bufanda dentro de una casita, mientras cae la nieve',
    valentine: 'Ilustración animada de San Valentín: un perro con diadema de corazones y un gato con moño en una casita, con globos y corazones',
    spring: 'Ilustración animada: un perro con corona de flores y un gato con moño dentro de una casita, con mariposas y pétalos',
    summer: 'Ilustración animada: un perro con lentes de sol y collar de flores y un gato con sombrero de paja en una casita junto a la playa',
    autumn: 'Ilustración animada: un perro con bufanda y un gato con boina dentro de una casita, mientras caen hojas de otoño',
    halloween: 'Ilustración animada de Halloween: un perro con sombrero de bruja y un gato con cuernitos en una casita, con fantasmitas, murciélagos y calabazas'
  };
  var season = document.documentElement.getAttribute('data-season');
  if(sceneTitle && SCENES[season]) sceneTitle.textContent = SCENES[season];

  /* Horario: día actual y estado, en hora de Hermosillo (UTC-7, sin horario de verano) */
  var H = (window.AH_CONFIG || {}).hours || {0:[],1:[],2:[],3:[],4:[],5:[],6:[]};
  var now = new Date(Date.now() - 7*3600e3);
  var day = now.getUTCDay(), h = now.getUTCHours() + now.getUTCMinutes()/60;
  var row = document.querySelector('#hours tr[data-day="'+day+'"]');
  if(row){
    row.classList.add('today');
    var b = document.createElement('span'); b.className = 'badge'; b.textContent = 'Hoy';
    row.querySelector('th').appendChild(b);
  }
  var open = H[day].some(function(r){ return h >= r[0] && h < r[1]; });
  var st = document.getElementById('status'), tx = document.getElementById('status-text');
  if(open){ st.classList.add('open'); var end = H[day].filter(function(r){return h>=r[0]&&h<r[1];})[0][1]; tx.textContent = 'Abierto ahora · hasta las ' + end + ':00'; }
  else {
    var next = H[day].filter(function(r){ return h < r[0]; })[0];
    if(next){ tx.textContent = 'Cerrado ahora · abre hoy a las ' + next[0] + ':00'; }
    else { var tm = H[(day + 1) % 7][0]; tx.textContent = tm ? 'Cerrado ahora · abre mañana a las ' + tm[0] + ':00' : 'Cerrado ahora'; }
  }

  /* Reveals */
  var els = [].slice.call(document.querySelectorAll('.reveal'));
  if(reduce.matches || !('IntersectionObserver' in window)){ els.forEach(function(e){ e.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, {rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(e){ io.observe(e); });
  }

  /* Parallax: solo transform translate3d, rAF + IntersectionObserver */
  var layers = [].slice.call(document.querySelectorAll('[data-depth]'));
  var active = new Set(), ticking = false;
  function strength(){ return window.innerWidth < 760 ? 0.55 : 1; }
  function update(){
    ticking = false;
    if(reduce.matches) return;
    var vh = window.innerHeight, k = strength();
    active.forEach(function(el){
      var d = parseFloat(el.dataset.depth) * k, off;
      if(el.closest('.hero')){ off = window.scrollY * d; }
      else { var host = el.parentElement.getBoundingClientRect(); off = (host.top + host.height/2 - vh/2) * d; }
      el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
    });
  }
  function req(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }
  if('IntersectionObserver' in window){
    var pio = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(e.isIntersecting){ active.add(e.target); e.target.style.willChange = 'transform'; }
        else { active.delete(e.target); e.target.style.willChange = ''; }
      });
      req();
    });
    layers.forEach(function(l){ pio.observe(l); });
  }
  window.addEventListener('scroll', req, {passive:true});
  window.addEventListener('touchmove', req, {passive:true});
  window.addEventListener('resize', req);
  function onReduce(){ if(reduce.matches) layers.forEach(function(l){ l.style.transform = ''; }); else req(); }
  if(reduce.addEventListener) reduce.addEventListener('change', onReduce); else if(reduce.addListener) reduce.addListener(onReduce);

  /* ===== Datos administrables: promociones, servicios y accesorios (ver assets/store.js) ===== */
  var Store = window.AHStore, CFG = window.AH_CONFIG || {};
  var WA = 'https://wa.me/' + (CFG.whatsapp || '526622164455') + '?text=';
  var plist = document.getElementById('promo-list'), empty = document.getElementById('promo-empty');
  var slist = document.getElementById('serv-list');
  var strip = document.getElementById('admin-strip');
  var waIcon = document.querySelector('.btn-wa svg').outerHTML;
  var icons = {};
  [].forEach.call(slist.querySelectorAll('.card[data-id]'), function(c){ var i = c.querySelector('.ico'); if(i) icons[c.dataset.id] = i.outerHTML; });
  var GENERIC = '<svg class="ico" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="25" r="7"/><circle cx="10" cy="16" r="3.5"/><circle cx="16.5" cy="9.5" r="3.5"/><circle cx="23.5" cy="9.5" r="3.5"/><circle cx="30" cy="16" r="3.5"/></svg>';
  var MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  var DIA = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  var money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 2, minimumFractionDigits: 0 });
  var todayH = Store.todayH;
  function fmt(d){ var a = d.split('-'); return (+a[2]) + ' ' + MES[+a[1]-1] + ' ' + a[0]; }
  function fmtLong(d){ return DIA[new Date(d + 'T12:00:00Z').getUTCDay()] + ' ' + fmt(d); }
  function addDays(d, n){ return new Date(Date.parse(d + 'T00:00:00Z') + n*864e5).toISOString().slice(0,10); }
  function isAdmin(){ return Store.isAdmin(); }
  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
  function img(src, alt){ var i = el('img', 'card-img'); i.src = Store.imgSrc(src); i.alt = alt; i.loading = 'lazy'; i.decoding = 'async'; i.width = 640; i.height = 400; return i; }
  function priceEl(v){ var p = el('p', 'price'); p.appendChild(document.createTextNode(money.format(v) + ' ')); p.appendChild(el('small', null, 'MXN')); return p; }
  function waBtn(label, msg, aria, cls, to){
    var w = el('a', cls || 'btn btn-wa'); w.href = (to ? 'https://wa.me/' + to + '?text=' : WA) + encodeURIComponent(msg); w.target = '_blank'; w.rel = 'noopener';
    if(aria) w.setAttribute('aria-label', aria);
    w.innerHTML = waIcon; w.appendChild(document.createTextNode(label)); return w;
  }
  function chip(text, cls){ return el('span', 'chip' + (cls ? ' ' + cls : ''), text); }
  function btn(text, cls, fn, aria){ var b = el('button', cls, text); b.type = 'button'; if(aria) b.setAttribute('aria-label', aria); b.addEventListener('click', fn); return b; }

  /* --- Promociones --- */
  var promos = [];
  function promoCard(pr, admin){
    var a = el('article', 'promo');
    if(pr.image) a.appendChild(img(pr.image, pr.title));
    a.appendChild(el('span', 'badge', 'Promoción'));
    var h = el('h3', null, pr.title);
    if(admin){
      var t = todayH();
      h.appendChild(chip(pr.end < t ? 'Vencida' : pr.start > t ? 'Programada' : 'Activa'));
      if(pr.placeholder) h.appendChild(chip('Precio de ejemplo', 'warn'));
    }
    a.appendChild(h);
    a.appendChild(el('p', null, pr.description || ''));
    if(pr.price != null) a.appendChild(priceEl(pr.price));
    var d = el('p', 'dates');
    d.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
    d.appendChild(document.createTextNode('Válida del ' + fmt(pr.start) + ' al ' + fmt(pr.end)));
    a.appendChild(d);
    a.appendChild(waBtn('Pedir por WhatsApp', 'Hola, Animal Home. Me interesa la promoción "' + pr.title + '". ¿Me pueden dar más información?', 'Pedir por WhatsApp la promoción ' + pr.title));
    if(admin){
      var act = el('div', 'actions');
      act.appendChild(btn('Editar', 'edit', function(){ openPromo(pr); }));
      act.appendChild(btn('Eliminar', 'del', function(){ removePromo(pr); }));
      a.appendChild(act);
    }
    return a;
  }
  function renderPromos(){
    var admin = isAdmin();
    plist.textContent = '';
    promos.slice().sort(function(x, y){ return x.start < y.start ? -1 : x.start > y.start ? 1 : 0; })
      .forEach(function(pr){ plist.appendChild(promoCard(pr, admin)); });
    empty.hidden = promos.length > 0;
  }
  function loadPromos(){
    document.getElementById('admin-bar').hidden = !isAdmin();
    return Store.list('promos')
      .then(function(items){ promos = Array.isArray(items) ? items : []; renderPromos(); })
      .catch(function(e){ if(e.status === 401){ Store.logout(); return load(); } promos = []; renderPromos(); });
  }
  function removePromo(pr){
    if(!window.confirm('¿Eliminar la promoción "' + pr.title + '"?')) return;
    Store.remove('promos', pr.id).then(loadPromos, function(e){ alert(e.message); });
  }

  /* --- Catálogos administrables: servicios y accesorios --- */
  function Catalog(o){
    var c = { o: o, items: null };
    function card(it, admin, i){
      var a = el('article', 'card reveal in' + (i % 4 ? ' d' + (i % 4) : '')); a.dataset.id = it.id;
      if(it.image) a.appendChild(img(it.image, it.title));
      else { var t = document.createElement('template'); t.innerHTML = (o.icons && o.icons[it.id]) || GENERIC; a.appendChild(t.content.firstChild); }
      var h = el('h3', null, it.title);
      if(admin && it.placeholder) h.appendChild(chip('Precio de ejemplo', 'warn'));
      a.appendChild(h);
      a.appendChild(el('p', null, it.description || ''));
      if(it.price != null) a.appendChild(priceEl(it.price));
      a.appendChild(waBtn(o.waLabel, o.waMsg(it.title), o.waLabel + ' por WhatsApp: ' + it.title, 'btn btn-wa sm'));
      if(o.book){ var bk = el('a', 'book-link', 'Agendar cita'); bk.href = '#citas'; bk.dataset.service = it.id; bk.setAttribute('aria-label', 'Agendar cita de ' + it.title); a.appendChild(bk); }
      if(admin){
        var act = el('div', 'actions');
        act.appendChild(btn('Editar', 'edit', function(){ openItem(c, it); }, 'Editar ' + o.noun + ' ' + it.title));
        act.appendChild(btn('Eliminar', 'del', function(){ c.remove(it); }, 'Eliminar ' + o.noun + ' ' + it.title));
        a.appendChild(act);
      }
      return a;
    }
    c.render = function(){
      if(!c.items) return;
      var admin = isAdmin();
      o.list.textContent = '';
      c.items.forEach(function(it, i){ o.list.appendChild(card(it, admin, i)); });
    };
    c.load = function(){
      o.bar.hidden = !isAdmin();
      return Store.list(o.kind)
        .then(function(items){ if(Array.isArray(items)){ c.items = items; c.render(); if(o.onLoad) o.onLoad(items); } })
        .catch(function(){ /* se queda el contenido escrito en el HTML */ });
    };
    c.remove = function(it){
      if(!window.confirm('¿Eliminar ' + o.article + ' ' + o.noun + ' "' + it.title + '"?')) return;
      Store.remove(o.kind, it.id).then(c.load, function(e){ alert(e.message); });
    };
    o.add.addEventListener('click', function(){ openItem(c, null); });
    return c;
  }
  var services = Catalog({ kind: 'services', list: slist, bar: document.getElementById('serv-admin'), add: document.getElementById('add-service'),
    noun: 'servicio', article: 'el', icons: icons, waLabel: 'Preguntar', book: true, onLoad: setServices,
    waMsg: function(t){ return 'Hola, Animal Home. Quiero información sobre: ' + t + '.'; } });
  var products = Catalog({ kind: 'products', list: document.getElementById('prod-list'), bar: document.getElementById('prod-admin'), add: document.getElementById('add-product'),
    noun: 'accesorio', article: 'el', waLabel: 'Preguntar disponibilidad',
    waMsg: function(t){ return 'Hola, Animal Home. ¿Tienen disponible: ' + t + '? Me gustaría saber tallas, colores y precio.'; } });
  var catalogs = [services, products];

  function load(){
    var admin = isAdmin();
    strip.hidden = !admin;
    document.body.classList.toggle('is-admin', admin);
    return Promise.all([loadPromos(), loadOccupied(), loadAgenda(), loadMyths()].concat(catalogs.map(function(c){ return c.load(); })));
  }

  /* ===== Mitos y realidades: pestaña lateral con birrete, panel y video de YouTube ===== */
  var myths = [];
  var mTab = document.getElementById('myth-tab'), mCount = document.getElementById('myth-count');
  var dMyths = document.getElementById('dlg-myths'), mList = document.getElementById('myth-list'), mEmpty = document.getElementById('myth-empty');
  var XICO = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var OKICO = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var YTICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3z"/></svg>';
  function ytThumb(id){ return 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; }
  function ytWatch(m){ return m.vertical ? 'https://www.youtube.com/shorts/' + m.youtube : 'https://www.youtube.com/watch?v=' + m.youtube; }
  function mythCard(m, admin){
    var li = el('li', 'myth');
    var tag = el('span', 'm-tag'); tag.innerHTML = XICO; tag.appendChild(document.createTextNode('Mito')); li.appendChild(tag);
    li.appendChild(el('h3', null, m.title));
    var tr = el('div', 'truth'), st = el('strong'); st.innerHTML = OKICO; st.appendChild(document.createTextNode('Realidad'));
    tr.appendChild(st); tr.appendChild(document.createTextNode(m.description)); li.appendChild(tr);
    // Fachada ligera: solo la miniatura; el reproductor (sin cookies) se carga al tocar.
    var box = el('div', 'yt' + (m.vertical ? ' v' : '')), play = btn('', null, function(){
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + m.youtube + '?autoplay=1&rel=0&playsinline=1';
      f.title = 'Video: ' + m.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      box.textContent = ''; box.appendChild(f);
    }, 'Ver video: ' + m.title);
    var th = el('img'); th.src = ytThumb(m.youtube); th.alt = ''; th.loading = 'lazy'; th.decoding = 'async'; th.width = 480; th.height = 360;
    var pl = el('span', 'play'); pl.innerHTML = PLAY;
    play.appendChild(th); play.appendChild(pl); box.appendChild(play); li.appendChild(box);
    var src = el('a', 'src'); src.href = ytWatch(m); src.target = '_blank'; src.rel = 'noopener'; src.innerHTML = YTICO; src.appendChild(document.createTextNode('Ver en YouTube'));
    li.appendChild(src);
    if(admin){
      var act = el('div', 'actions');
      act.appendChild(btn('Editar', 'edit', function(){ openMyth(m); }, 'Editar mito ' + m.title));
      act.appendChild(btn('Eliminar', 'del', function(){ removeMyth(m); }, 'Eliminar mito ' + m.title));
      li.appendChild(act);
    }
    return li;
  }
  function renderMyths(){
    var admin = isAdmin();
    mList.textContent = '';
    myths.slice().reverse().forEach(function(m){ mList.appendChild(mythCard(m, admin)); }); // los más recientes primero
    mEmpty.hidden = myths.length > 0;
    mEmpty.textContent = admin ? 'Aún no hay mitos publicados. Agrega el primero con el botón de arriba.' : 'Pronto publicaremos mitos y realidades sobre el cuidado de tu mascota.';
    document.getElementById('myth-admin').hidden = !admin;
    mCount.textContent = myths.length;
    mCount.hidden = !myths.length;
    // El público solo ve la pestaña si hay al menos un mito; el administrador siempre.
    mTab.hidden = !(myths.length || admin);
    mTab.setAttribute('aria-label', 'Mitos y realidades' + (myths.length ? ' (' + myths.length + ')' : ''));
  }
  function loadMyths(){
    return Store.list('myths')
      .then(function(items){ myths = Array.isArray(items) ? items : []; renderMyths(); })
      .catch(function(){ myths = []; renderMyths(); });
  }
  function openMyths(){ if(!dMyths.open){ renderMyths(); dMyths.showModal(); } }
  mTab.addEventListener('click', openMyths);
  // Al cerrar el panel se quitan los reproductores para detener el audio.
  dMyths.addEventListener('close', function(){ renderMyths(); });
  dMyths.addEventListener('click', function(e){ if(e.target === dMyths) dMyths.close(); });
  function removeMyth(m){
    if(!window.confirm('¿Eliminar el mito "' + m.title + '"?')) return;
    Store.remove('myths', m.id).then(loadMyths, function(e){ alert(e.message); });
  }

  /* ===== Citas ===== */
  var CC = CFG.citas || {};
  var svcList = [].map.call(slist.querySelectorAll('.card[data-id]'), function(c){
    return { id: c.dataset.id, title: c.querySelector('h3').textContent, duration: +(c.dataset.duration || 30) };
  });
  var occupied = [];
  var book = document.getElementById('book');
  var bService = document.getElementById('b-service'), bDate = document.getElementById('b-date'), bSlots = document.getElementById('b-slots');
  var bNote = document.getElementById('b-slots-note'), bErr = document.getElementById('b-err'), bOk = document.getElementById('b-ok'), bSubmit = document.getElementById('b-submit'), bSum = document.getElementById('b-sum');
  function svc(id){ return svcList.filter(function(s){ return s.id === id; })[0]; }
  function fillServiceSelect(sel, keep){
    var v = keep != null ? keep : sel.value;
    sel.textContent = '';
    svcList.forEach(function(s){ var o = el('option', null, s.title + ' · ' + s.duration + ' min'); o.value = s.id; sel.appendChild(o); });
    if(svc(v)) sel.value = v;
  }
  function setServices(items){
    svcList = items.map(function(s){ return { id: s.id, title: s.title, duration: s.duration || 30 }; });
    fillServiceSelect(bService); fillServiceSelect(document.getElementById('c-service'));
    renderSlots();
  }
  function loadOccupied(){
    return Store.citas.occupied().then(function(o){ occupied = Array.isArray(o) ? o : []; renderSlots(); }, function(){ occupied = []; renderSlots(); });
  }
  // Primer día con horarios libres a partir de hoy
  function firstOpenDay(){
    var d = todayH(), s = svc(bService.value), dur = s ? s.duration : 30;
    for(var i = 0; i <= (CC.daysAhead || 30); i++){
      var x = addDays(d, i);
      if(Store.slots(x, dur, occupied).some(function(z){ return z.free; })) return x;
    }
    return d;
  }
  function renderSlots(){
    if(!bService.value) return;
    var s = svc(bService.value), dur = s ? s.duration : 30;
    if(!bDate.value) bDate.value = firstOpenDay();
    var prev = (book.querySelector('input[name="b-time"]:checked') || {}).value;
    var list = Store.slots(bDate.value, dur, occupied);
    bSlots.textContent = '';
    var free = 0;
    list.forEach(function(z, i){
      var id = 'b-t-' + i, lab = el('label', 'slot' + (z.free ? '' : ' taken'));
      var r = el('input'); r.type = 'radio'; r.name = 'b-time'; r.value = z.time; r.id = id; r.disabled = !z.free;
      if(z.free && z.time === prev) r.checked = true;
      lab.htmlFor = id; lab.appendChild(r); lab.appendChild(document.createTextNode(z.time));
      if(!z.free) lab.setAttribute('aria-label', z.time + ', ocupado');
      bSlots.appendChild(lab); if(z.free) free++;
    });
    bNote.textContent = !list.length ? 'No hay horarios ese día. Elige otra fecha.' :
      !free ? 'Ese día ya no tiene horarios libres. Elige otra fecha.' :
      'Duración aproximada: ' + dur + ' min. Los horarios tachados ya están ocupados.';
    summary();
  }
  function summary(){
    var s = svc(bService.value), t = (book.querySelector('input[name="b-time"]:checked') || {}).value;
    bSum.textContent = s && bDate.value && t ? s.title + ' · ' + fmtLong(bDate.value) + ' a las ' + t : '';
  }
  bService.addEventListener('change', renderSlots);
  bDate.addEventListener('change', renderSlots);
  bSlots.addEventListener('change', summary);
  bDate.min = todayH(); bDate.max = addDays(todayH(), CC.daysAhead || 30);
  document.addEventListener('click', function(e){
    var a = e.target.closest('a.book-link[data-service]');
    if(a && svc(a.dataset.service)){ bService.value = a.dataset.service; renderSlots(); }
  });
  if(Store.citas.canBook){
    document.getElementById('citas-lead').textContent = 'Elige el servicio, el día y la hora. Registramos tu cita y te confirmamos por WhatsApp o llamada.';
    bSubmit.lastChild.textContent = 'Agendar cita';
  }

  function b64url(s){ return btoa(String.fromCharCode.apply(null, new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
  function unb64url(s){ s = s.replace(/-/g,'+').replace(/_/g,'/'); var b = atob(s), a = new Uint8Array(b.length); for(var i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return new TextDecoder().decode(a); }
  function val(id){ return document.getElementById(id).value.trim(); }

  book.addEventListener('submit', function(e){
    e.preventDefault();
    bErr.textContent = ''; bOk.hidden = true;
    var s = svc(bService.value), t = (book.querySelector('input[name="b-time"]:checked') || {}).value;
    if(!t){ bErr.textContent = 'Elige un horario disponible.'; return; }
    var data = { type: 'cita', serviceId: s.id, service: s.title, date: bDate.value, time: t, dur: s.duration, status: 'pendiente',
      owner: val('b-owner'), phone: val('b-phone'), pet: val('b-pet'), species: val('b-species'), notes: val('b-notes'), website: val('b-website') };
    try { Store.readCita(data); } catch(x){ bErr.textContent = x.message; return; }
    var when = fmtLong(data.date) + ' a las ' + data.time;
    if(!Store.citas.canBook){
      var link = location.origin + location.pathname + '#cita=' + b64url(JSON.stringify({ s: data.serviceId, v: data.service, d: data.date, t: data.time, u: data.dur, o: data.owner, p: data.phone, m: data.pet, e: data.species, n: data.notes }));
      var msg = 'Hola, Animal Home. Quiero agendar una cita:\n' +
        '• Servicio: ' + data.service + '\n• Día: ' + when + '\n' +
        '• Mascota: ' + (data.pet || 'sin nombre') + ' (' + data.species + ')\n' +
        '• A nombre de: ' + data.owner + ' · ' + data.phone + (data.notes ? '\n• Notas: ' + data.notes : '') +
        '\n\nPara registrarla en la agenda: ' + link;
      var url = WA + encodeURIComponent(msg);
      window.open(url, '_blank', 'noopener');
      showOk('Te abrimos WhatsApp con tu solicitud para ' + when + '. Envía el mensaje y te confirmamos el horario por ese medio.', url, 'Abrir WhatsApp de nuevo');
      return;
    }
    bSubmit.disabled = true; bErr.textContent = 'Agendando…';
    Store.citas.request(data).then(function(){
      bSubmit.disabled = false; bErr.textContent = '';
      showOk('¡Listo! Registramos tu cita de ' + data.service + ' para ' + when + '. Te confirmaremos por WhatsApp o llamada.',
        WA + encodeURIComponent('Hola, Animal Home. Acabo de agendar ' + data.service + ' para ' + when + ' a nombre de ' + data.owner + '.'), 'Avisar por WhatsApp');
      ['b-notes'].forEach(function(id){ document.getElementById(id).value = ''; });
      loadOccupied();
    }, function(x){ bSubmit.disabled = false; bErr.textContent = x.message; if(x.status === 409) loadOccupied(); });
  });
  function showOk(text, href, label){
    bOk.textContent = '';
    bOk.appendChild(el('p', null, text));
    var a = el('a', 'btn btn-secondary', label); a.href = href; a.target = '_blank'; a.rel = 'noopener';
    bOk.appendChild(a); bOk.hidden = false; bOk.focus();
  }

  /* --- Agenda (administrador) --- */
  var agenda = document.getElementById('agenda'), agDate = document.getElementById('ag-date'), agList = document.getElementById('ag-list');
  var agPending = document.getElementById('ag-pending'), agSum = document.getElementById('ag-sum');
  var citas = [];
  var STLABEL = { 'pendiente': 'Pendiente', 'confirmada': 'Confirmada', 'completada': 'Completada', 'cancelada': 'Cancelada', 'no-asistio': 'No asistió' };
  function endTime(c){ return Store.toTime(Store.toMin(c.time) + c.dur); }
  function waTo(phone){ var d = String(phone || '').replace(/\D/g, ''); if(d.length === 10) d = '52' + d; return d; }
  function citaCard(c){
    var li = el('li', 'ag-item st-' + (c.type === 'bloqueo' ? 'bloqueo' : c.status));
    var tm = el('div', 'ag-time', c.time); tm.appendChild(el('small', null, '–' + endTime(c))); li.appendChild(tm);
    var body = el('div', 'ag-body');
    var what = el('p', 'ag-what'); what.appendChild(el('strong', null, c.type === 'bloqueo' ? 'Horario bloqueado' : c.service));
    if(c.type !== 'bloqueo') what.appendChild(chip(STLABEL[c.status] || c.status, 'st'));
    body.appendChild(what);
    if(c.type !== 'bloqueo'){
      var who = el('p', 'ag-who');
      who.appendChild(document.createTextNode((c.pet ? c.pet + ' (' + c.species + ') · ' : c.species ? c.species + ' · ' : '') + c.owner + ' · '));
      var tel = el('a', null, c.phone); tel.href = 'tel:' + c.phone.replace(/[^\d+]/g, ''); who.appendChild(tel);
      body.appendChild(who);
    }
    if(c.notes) body.appendChild(el('p', 'ag-notes', c.notes));
    var act = el('div', 'ag-actions');
    if(c.type !== 'bloqueo'){
      var sel = el('select'); sel.setAttribute('aria-label', 'Estado de la cita de las ' + c.time);
      Store.STATUS.forEach(function(s){ var o = el('option', null, STLABEL[s]); o.value = s; sel.appendChild(o); });
      sel.value = c.status;
      sel.addEventListener('change', function(){ saveCita(Object.assign({}, c, { status: sel.value }), c.id).catch(function(e){ alert(e.message); sel.value = c.status; }); });
      act.appendChild(sel);
      var msg = c.status === 'cancelada' ?
        'Hola, ' + c.owner + '. Te escribimos de Animal Home sobre la cita de ' + c.service + ' del ' + fmtLong(c.date) + ' a las ' + c.time + ': quedó cancelada. ¿Quieres que la reagendemos?' :
        'Hola, ' + c.owner + '. Te confirmamos tu cita en Animal Home: ' + c.service + (c.pet ? ' para ' + c.pet : '') + ' el ' + fmtLong(c.date) + ' a las ' + c.time + '. Te esperamos en Camelia 534, col. Luis Encinas.';
      act.appendChild(waBtn('WhatsApp', msg, 'Escribir por WhatsApp a ' + c.owner, 'btn btn-wa xs', waTo(c.phone)));
    }
    act.appendChild(btn('Editar', 'edit', function(){ openCita(c); }));
    act.appendChild(btn('Eliminar', 'del', function(){
      if(!confirm('¿Eliminar ' + (c.type === 'bloqueo' ? 'el bloqueo' : 'la cita de ' + c.owner) + ' de las ' + c.time + '?')) return;
      busy(true); Store.citas.remove(c.id).then(loadAgenda, function(e){ busy(false); alert(e.message); });
    }));
    body.appendChild(act); li.appendChild(body);
    return li;
  }
  function busy(on){ agenda.classList.toggle('busy', on); }
  function renderAgenda(){
    var d = agDate.value;
    var day = citas.filter(function(c){ return c.date === d; }).sort(function(a, b){ return a.time < b.time ? -1 : 1; });
    agList.textContent = '';
    day.forEach(function(c){ agList.appendChild(citaCard(c)); });
    if(!day.length) agList.appendChild(el('li', 'ag-empty', 'No hay citas este día.'));
    var n = day.filter(function(c){ return c.type !== 'bloqueo' && c.status !== 'cancelada'; }).length;
    var p = day.filter(function(c){ return c.status === 'pendiente' && c.type !== 'bloqueo'; }).length;
    agSum.textContent = fmtLong(d) + ' · ' + n + (n === 1 ? ' cita' : ' citas') + (p ? ' · ' + p + ' por confirmar' : '');
    var t = todayH();
    var pend = citas.filter(function(c){ return c.type !== 'bloqueo' && c.status === 'pendiente' && c.date >= t; })
      .sort(function(a, b){ return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
    agPending.textContent = '';
    pend.forEach(function(c){
      var li = el('li'), b2 = btn(fmtLong(c.date) + ' · ' + c.time, 'linkish', function(){ agDate.value = c.date; renderAgenda(); agList.scrollIntoView({ block: 'nearest' }); });
      li.appendChild(b2); li.appendChild(document.createTextNode(' — ' + c.service + ' · ' + c.owner)); agPending.appendChild(li);
    });
    if(!pend.length) agPending.appendChild(el('li', 'muted', 'No hay citas pendientes.'));
  }
  function loadAgenda(){
    agenda.hidden = !isAdmin();
    if(!isAdmin()) return Promise.resolve();
    if(!agDate.value) agDate.value = todayH();
    busy(true);
    return Store.citas.list().then(function(list){
      busy(false); citas = Array.isArray(list) ? list : []; renderAgenda();
      occupied = citas.filter(function(c){ return Store.isActive(c) && c.date >= todayH(); }).map(function(c){ return { date: c.date, time: c.time, dur: c.dur }; });
      renderSlots();
    }, function(e){ busy(false); agSum.textContent = e.message; if(e.status === 401){ Store.logout(); load(); } });
  }
  function saveCita(data, id){
    busy(true);
    return Store.citas.save(data, id).then(function(r){ return loadAgenda().then(function(){ return r; }); }, function(e){ busy(false); throw e; });
  }
  document.getElementById('ag-prev').addEventListener('click', function(){ agDate.value = addDays(agDate.value || todayH(), -1); renderAgenda(); });
  document.getElementById('ag-next').addEventListener('click', function(){ agDate.value = addDays(agDate.value || todayH(), 1); renderAgenda(); });
  document.getElementById('ag-today').addEventListener('click', function(){ agDate.value = todayH(); renderAgenda(); });
  agDate.addEventListener('change', function(){ if(agDate.value) renderAgenda(); });
  document.getElementById('ag-new').addEventListener('click', function(){ openCita(null, { type: 'cita', date: agDate.value }); });
  document.getElementById('ag-block').addEventListener('click', function(){ openCita(null, { type: 'bloqueo', date: agDate.value }); });

  /* --- Campo de foto (reutilizable) --- */
  function photoField(prefix){
    var box = document.querySelector('.photo-field[data-prefix="' + prefix + '"]');
    box.innerHTML = '<label for="' + prefix + '-photo">Fotografía <span class="muted">(opcional)</span></label>' +
      '<input id="' + prefix + '-photo" type="file" accept="image/*">' +
      '<div class="preview" hidden><img alt="Vista previa de la foto"><label class="rm"><input type="checkbox"> Quitar foto</label></div>';
    var input = box.querySelector('input[type=file]'), pv = box.querySelector('.preview'), pimg = pv.querySelector('img'), rm = pv.querySelector('.rm input');
    var current = '', objUrl = '';
    input.addEventListener('change', function(){
      if(objUrl) URL.revokeObjectURL(objUrl);
      if(input.files[0]){ objUrl = URL.createObjectURL(input.files[0]); pimg.src = objUrl; pv.hidden = false; rm.checked = false; rm.parentNode.hidden = true; }
      else show(current);
    });
    function show(url){ current = url || ''; input.value = ''; rm.checked = false; rm.parentNode.hidden = false; pv.hidden = !current; if(current) pimg.src = Store.imgSrc(current); }
    return {
      set: show,
      // Devuelve la URL final de la foto: sube la nueva si hay, '' si se quitó, o la actual.
      value: function(){
        if(input.files[0]) return shrink(input.files[0]).then(Store.uploadImage);
        return Promise.resolve(rm.checked ? '' : current);
      }
    };
  }
  function shrink(file){
    return new Promise(function(res, rej){
      var im = new Image(), u = URL.createObjectURL(file);
      im.onload = function(){
        var max = 1400, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function(b){
          if(b && b.type === 'image/webp') return res(b);
          c.toBlob(function(j){ j ? res(j) : rej(new Error('No se pudo procesar la imagen.')); }, 'image/jpeg', .85);
        }, 'image/webp', .82);
      };
      im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error('No se pudo leer la imagen. Usa una foto JPG o PNG.')); };
      im.src = u;
    });
  }

  /* --- Diálogos --- */
  var dLogin = document.getElementById('dlg-login'), dPromo = document.getElementById('dlg-promo'), dItem = document.getElementById('dlg-service'), dCita = document.getElementById('dlg-cita');
  var dMyth = document.getElementById('dlg-myth');
  [dLogin, dPromo, dItem, dCita, dMyth, dMyths].forEach(function(d){
    d.querySelectorAll('[data-close]').forEach(function(b){ b.addEventListener('click', function(){ d.close(); }); });
  });
  var promoPhoto = photoField('p'), itemPhoto = photoField('s');

  // Acceso: contraseña (Netlify) o token de GitHub + clave de la agenda (GitHub Pages)
  [].forEach.call(dLogin.querySelectorAll('[data-backend]'), function(b){
    var on = b.dataset.backend === Store.backend;
    b.hidden = !on;
    [].forEach.call(b.querySelectorAll('input[data-req]'), function(i){ i.required = on; });
  });
  var pendingCita = null;
  function afterLogin(){
    load().then(function(){
      if(pendingCita){ var p = pendingCita; pendingCita = null; openCita(null, p); }
    });
    document.getElementById('citas').scrollIntoView();
  }
  function openLogin(e){
    if(e) e.preventDefault();
    if(isAdmin()){ afterLogin(); return; }
    document.getElementById('login-err').textContent = '';
    dLogin.showModal();
  }
  function readHash(){
    if(location.hash === '#admin') return openLogin();
    if(location.hash === '#mitos'){ history.replaceState(null, '', location.pathname); return openMyths(); }
    if(location.hash.indexOf('#cita=') === 0){
      try {
        var j = JSON.parse(unb64url(location.hash.slice(6)));
        pendingCita = { type: 'cita', serviceId: j.s, service: j.v, date: j.d, time: j.t, dur: j.u, owner: j.o, phone: j.p, pet: j.m, species: j.e, notes: j.n, status: 'confirmada' };
      } catch(x){ pendingCita = null; }
      history.replaceState(null, '', location.pathname);
      if(pendingCita) openLogin();
    }
  }
  document.getElementById('admin-link').addEventListener('click', openLogin);
  window.addEventListener('hashchange', readHash);

  document.getElementById('form-login').addEventListener('submit', function(e){
    e.preventDefault();
    var err = document.getElementById('login-err');
    err.textContent = 'Verificando…';
    Store.login({ password: document.getElementById('pw').value, token: document.getElementById('gh-token').value,
      passphrase: document.getElementById('ag-key').value, remember: document.getElementById('gh-remember').checked })
      .then(function(r){
        dLogin.close(); ['pw', 'gh-token', 'ag-key'].forEach(function(id){ document.getElementById(id).value = ''; });
        if(location.hash === '#admin') history.replaceState(null, '', location.pathname);
        if(r && r.firstTime) alert('Listo. La clave que escribiste quedó como clave de la agenda. Guárdala en un lugar seguro: sin ella no se pueden leer las citas.');
        afterLogin();
      }, function(x){ err.textContent = x.status === 401 && Store.backend === 'netlify' ? 'Contraseña incorrecta.' : x.message; });
  });
  document.getElementById('admin-exit').addEventListener('click', function(){ Store.logout(); citas = []; load(); });

  var editingPromo = null;
  var fStart = document.getElementById('p-start'), fEnd = document.getElementById('p-end');
  function openPromo(pr){
    editingPromo = pr || null;
    document.getElementById('form-promo').reset();
    document.getElementById('promo-err').textContent = '';
    document.getElementById('dlg-promo-title').textContent = pr ? 'Editar promoción' : 'Nueva promoción';
    document.getElementById('promo-save').textContent = pr ? 'Guardar cambios' : 'Guardar promoción';
    document.getElementById('p-title').value = pr ? pr.title : '';
    document.getElementById('p-desc').value = pr ? (pr.description || '') : '';
    document.getElementById('p-price').value = pr && pr.price != null ? pr.price : '';
    fStart.value = pr ? pr.start : todayH(); fEnd.value = pr ? pr.end : ''; fEnd.min = fStart.value;
    promoPhoto.set(pr ? pr.image : '');
    dPromo.showModal();
  }
  document.getElementById('add-promo').addEventListener('click', function(){ openPromo(null); });
  fStart.addEventListener('change', function(){ fEnd.min = fStart.value; if(fEnd.value && fEnd.value < fStart.value) fEnd.value = fStart.value; });
  document.getElementById('form-promo').addEventListener('submit', function(e){
    e.preventDefault();
    var err = document.getElementById('promo-err'), b = document.getElementById('promo-save');
    var data = { title: val('p-title'), description: val('p-desc'), price: val('p-price'), start: fStart.value, end: fEnd.value };
    if(!data.title){ err.textContent = 'Escribe el nombre de la promoción.'; return; }
    if(data.price === ''){ err.textContent = 'Escribe el precio de la promoción.'; return; }
    if(!data.start || !data.end){ err.textContent = 'Indica la fecha de inicio y la de terminación.'; return; }
    if(data.end < data.start){ err.textContent = 'La fecha de terminación no puede ser antes de la de inicio.'; return; }
    b.disabled = true; err.textContent = 'Guardando…';
    promoPhoto.value().then(function(url){
      data.image = url;
      return editingPromo ? Store.update('promos', editingPromo.id, data) : Store.create('promos', data);
    }).then(function(){ b.disabled = false; dPromo.close(); loadPromos(); }, function(e2){ b.disabled = false; err.textContent = e2.message; });
  });

  var editing = { cat: null, item: null };
  var durWrap = document.getElementById('s-dur-wrap');
  function openItem(cat, it){
    editing = { cat: cat, item: it || null };
    var n = cat.o.noun;
    document.getElementById('service-err').textContent = '';
    document.getElementById('dlg-service-title').textContent = (it ? 'Editar ' : 'Nuevo ') + n;
    document.getElementById('s-title-label').textContent = 'Nombre del ' + n;
    document.getElementById('service-save').textContent = it ? 'Guardar cambios' : 'Agregar ' + n;
    document.getElementById('s-title').value = it ? it.title : '';
    document.getElementById('s-desc').value = it ? (it.description || '') : '';
    document.getElementById('s-price').value = it && it.price != null ? it.price : '';
    durWrap.hidden = cat.o.kind !== 'services';
    document.getElementById('s-dur').value = it && it.duration ? it.duration : 30;
    itemPhoto.set(it ? it.image : '');
    dItem.showModal();
  }
  document.getElementById('form-service').addEventListener('submit', function(e){
    e.preventDefault();
    var cat = editing.cat, n = cat.o.noun;
    var err = document.getElementById('service-err'), b = document.getElementById('service-save');
    var data = { title: val('s-title'), description: val('s-desc'), price: val('s-price') };
    if(cat.o.kind === 'services') data.duration = val('s-dur');
    if(!data.title){ err.textContent = 'Escribe el nombre del ' + n + '.'; return; }
    if(data.price === ''){ err.textContent = 'Escribe el precio del ' + n + '.'; return; }
    b.disabled = true; err.textContent = 'Guardando…';
    itemPhoto.value().then(function(url){
      data.image = url;
      return editing.item ? Store.update(cat.o.kind, editing.item.id, data) : Store.create(cat.o.kind, data);
    }).then(function(){ b.disabled = false; dItem.close(); cat.load(); }, function(e2){ b.disabled = false; err.textContent = e2.message; });
  });

  /* --- Diálogo de mito (administrador) --- */
  var editingMyth = null, mYt = document.getElementById('m-yt'), mVert = document.getElementById('m-vertical'), mPrev = document.getElementById('m-preview');
  function previewYt(){
    var id = Store.ytId(mYt.value);
    mPrev.hidden = !id;
    if(id) mPrev.querySelector('img').src = ytThumb(id);
    if(/\/shorts\//.test(mYt.value)) mVert.checked = true;
  }
  mYt.addEventListener('input', previewYt);
  function openMyth(m){
    editingMyth = m || null;
    document.getElementById('myth-err').textContent = '';
    document.getElementById('dlg-myth-title').textContent = m ? 'Editar mito' : 'Nuevo mito';
    document.getElementById('myth-save').textContent = m ? 'Guardar cambios' : 'Agregar mito';
    document.getElementById('m-title').value = m ? m.title : '';
    document.getElementById('m-desc').value = m ? m.description : '';
    mYt.value = m ? ytWatch(m) : '';
    mVert.checked = !!(m && m.vertical);
    previewYt();
    dMyth.showModal();
  }
  document.getElementById('add-myth').addEventListener('click', function(){ openMyth(null); });
  document.getElementById('form-myth').addEventListener('submit', function(e){
    e.preventDefault();
    var err = document.getElementById('myth-err'), b = document.getElementById('myth-save');
    var data = { title: val('m-title'), description: val('m-desc'), youtube: Store.ytId(mYt.value), vertical: mVert.checked };
    if(!data.title){ err.textContent = 'Escribe el mito.'; return; }
    if(!data.description){ err.textContent = 'Escribe la realidad que lo desmiente.'; return; }
    if(!data.youtube){ err.textContent = 'Pega un enlace válido de YouTube (youtube.com, youtu.be o Shorts).'; return; }
    b.disabled = true; err.textContent = 'Guardando…';
    (editingMyth ? Store.update('myths', editingMyth.id, data) : Store.create('myths', data))
      .then(function(){ b.disabled = false; dMyth.close(); return loadMyths(); }, function(e2){ b.disabled = false; err.textContent = e2.message; });
  });

  /* --- Diálogo de cita (administrador) --- */
  var editingCita = null;
  var cType = dCita.querySelectorAll('input[name="c-type"]'), cService = document.getElementById('c-service'), cDate = document.getElementById('c-date');
  var cTime = document.getElementById('c-time'), cDur = document.getElementById('c-dur');
  function cTypeVal(){ return (dCita.querySelector('input[name="c-type"]:checked') || {}).value || 'cita'; }
  function syncType(){
    var t = cTypeVal();
    [].forEach.call(dCita.querySelectorAll('[data-only="cita"]'), function(x){ x.hidden = t !== 'cita'; });
    document.getElementById('c-notes-label').textContent = t === 'cita' ? 'Notas' : 'Motivo (opcional)';
  }
  function fillTimes(keep){
    cTime.textContent = '';
    var d = cDate.value; if(!d) return;
    var hours = (CFG.hours || {})[new Date(d + 'T12:00:00Z').getUTCDay()] || [], step = CC.slotMinutes || 30, dur = +cDur.value || 30;
    var cap = CC.capacity || 1, times = [];
    hours.forEach(function(r){ for(var m = r[0]*60; m < r[1]*60; m += step) times.push(Store.toTime(m)); });
    if(keep && times.indexOf(keep) < 0){ times.push(keep); times.sort(); }
    times.forEach(function(t){
      var s = Store.toMin(t);
      var n = citas.filter(function(c){ return c !== editingCita && Store.isActive(c) && c.date === d && Store.toMin(c.time) < s + dur && s < Store.toMin(c.time) + c.dur; }).length;
      var o = el('option', null, t + (n >= cap ? ' · ocupado' : '')); o.value = t; cTime.appendChild(o);
    });
    if(keep) cTime.value = keep;
    if(!times.length){ var o = el('option', null, 'Cerrado ese día'); o.value = ''; cTime.appendChild(o); }
  }
  function openCita(c, pre){
    editingCita = c || null; var v = c || pre || {};
    document.getElementById('form-cita').reset();
    document.getElementById('cita-err').textContent = '';
    document.getElementById('dlg-cita-title').textContent = c ? (c.type === 'bloqueo' ? 'Editar bloqueo' : 'Editar cita') : (v.type === 'bloqueo' ? 'Bloquear horario' : 'Nueva cita');
    [].forEach.call(cType, function(r){ r.checked = r.value === (v.type || 'cita'); });
    fillServiceSelect(cService);
    if(v.serviceId && svc(v.serviceId)) cService.value = v.serviceId;
    cDate.value = v.date || agDate.value || todayH();
    var s0 = svc(cService.value);
    cDur.value = v.dur || (v.type === 'bloqueo' ? 60 : (s0 ? s0.duration : 30));
    document.getElementById('c-status').value = v.status || 'confirmada';
    document.getElementById('c-owner').value = v.owner || '';
    document.getElementById('c-phone').value = v.phone || '';
    document.getElementById('c-pet').value = v.pet || '';
    document.getElementById('c-species').value = v.species || 'Perro';
    document.getElementById('c-notes').value = v.notes || '';
    fillTimes(v.time);
    syncType();
    document.getElementById('cita-save').textContent = c ? 'Guardar cambios' : 'Guardar en la agenda';
    dCita.showModal();
  }
  [].forEach.call(cType, function(r){ r.addEventListener('change', syncType); });
  cService.addEventListener('change', function(){ var s = svc(cService.value); if(s) cDur.value = s.duration; fillTimes(cTime.value); });
  cDate.addEventListener('change', function(){ fillTimes(cTime.value); });
  cDur.addEventListener('change', function(){ fillTimes(cTime.value); });
  document.getElementById('form-cita').addEventListener('submit', function(e){
    e.preventDefault();
    var err = document.getElementById('cita-err'), b = document.getElementById('cita-save'), t = cTypeVal(), s = svc(cService.value);
    var data = { type: t, serviceId: t === 'cita' && s ? s.id : '', service: t === 'cita' && s ? s.title : 'Horario bloqueado', date: cDate.value, time: cTime.value, dur: cDur.value,
      status: t === 'cita' ? document.getElementById('c-status').value : 'confirmada',
      owner: t === 'cita' ? val('c-owner') : '', phone: t === 'cita' ? val('c-phone') : '', pet: t === 'cita' ? val('c-pet') : '', species: t === 'cita' ? val('c-species') : '', notes: val('c-notes') };
    try { Store.readCita(data); } catch(x){ err.textContent = x.message; return; }
    if(/ocupado$/.test(cTime.options[cTime.selectedIndex].textContent) && !confirm('Ese horario ya está ocupado. ¿Guardar de todos modos?')) return;
    b.disabled = true; err.textContent = 'Guardando…';
    saveCita(data, editingCita && editingCita.id).then(function(){ b.disabled = false; dCita.close(); agDate.value = data.date; renderAgenda(); },
      function(x){ b.disabled = false; err.textContent = x.message; });
  });

  fillServiceSelect(bService);
  renderSlots();
  load();
  readHash();
})();

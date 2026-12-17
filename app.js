"use strict";
const app=document.getElementById('app'),status=document.getElementById('status');
let collection='todos',searchText='',visibleLimit=24,exploreScroll=0,detailOrigin='home',detailPool=[],featuredId=null,puzzleState=null;
let screen='home',group='todos',habitat='todos',detailId=0,helpText='Toca explorar para conocer animales o jugar para divertirte.',question=null,roundToken=0,started=false;
const habitats={sabana:['🌾','Sabana','Savanna'],selva:['🌴','Selva','Rainforest'],bosque:['🌲','Bosque','Forest'],océano:['🌊','Océano','Ocean'],polar:['❄️','Polo','Polar'],granja:['🚜','Granja','Farm'],río:['🏞️','Río y lagos','Rivers'],desierto:['🏜️','Desierto','Desert'],montaña:['⛰️','Montaña','Mountains']};
const foods={plantas:['🌿','Plantas','Plants'],carne:['🐟','Otros animales','Other animals'],todo:['🌿🐟','Plantas y animales','Plants and animals']};
const groups={todos:['🐾','Todos'],mamíferos:['🦁','Mamíferos'],aves:['🦜','Aves'],reptiles:['🐊','Reptiles'],anfibios:['🐸','Anfibios'],peces:['🐠','Peces'],insectos:['🦋','Insectos'],invertebrados:['🐙','Invertebrados']};
const mexicoIds=new Set(animals.filter(a=>RANGE_DATA[a.id][1].includes('MX')).map(a=>a.id));
const collections={
 mexico:{icon:'🇲🇽',es:'México',en:'Mexico',image:60,test:a=>mexicoIds.has(a.id)},
 nuevas:{icon:'✨',es:'Nuevos animales',en:'New animals',image:205,test:a=>a.id>=200},
 granja:{icon:'🚜',es:'En la granja',en:'On the farm',image:38,test:a=>a.habitat==='granja'},
 mar:{icon:'🌊',es:'Bajo el mar',en:'Under the sea',image:63,test:a=>a.habitat==='océano'},
 africa:{icon:'🌾',es:'En la sabana',en:'On the savanna',image:2,test:a=>a.habitat==='sabana'},
 bosque:{icon:'🌲',es:'En el bosque',en:'In the forest',image:19,test:a=>a.habitat==='bosque'},
 sonidos:{icon:'🔊',es:'Con sonido',en:'With sound',image:0,test:a=>sounds.has(a.id)}
};
const moves={camina:['🐾','Camina','Walks'],vuela:['🪽','Vuela','Flies'],nada:['🌊','Nada','Swims'],salta:['🦘','Salta','Hops'],trepa:['🌳','Trepa','Climbs'],repta:['🐍','Repta','Slithers']};
let audio=null, currentSoundId=null;const assets=typeof ASSET_CATALOG==='object'?ASSET_CATALOG:{images:{},sounds:{}};const media=new Map(Object.entries(assets.images||{}).map(([id,m])=>[Number(id),m])), sounds=new Map(Object.entries(assets.sounds||{}).map(([id,m])=>[Number(id),m])), pending=new Set();
let observer=null, queue=new Set(), flushTimer;
const wiki='https://en.wikipedia.org/w/api.php',commons='https://commons.wikimedia.org/w/api.php';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain=s=>{const doc=new DOMParser().parseFromString(s||'','text/html');return doc.body.textContent.trim()};
const query=async(base,params)=>{const u=new URL(base);Object.entries({...params,format:'json',origin:'*'}).forEach(([k,v])=>u.searchParams.set(k,v));const r=await fetch(u,{signal:AbortSignal.timeout(14000)});if(!r.ok)throw new Error('Media unavailable');return r.json()};
const legal=m=>{const id=m?.LicenseShortName?.value||'';return /^(CC BY(?:-SA)? [1234]\.\d(?: [A-Z]{2})?|CC0(?: 1\.0)?|Public domain)$/i.test(id)};
const meta=i=>({url:i.thumburl||i.url,page:i.descriptionurl,author:plain(i.extmetadata?.Artist?.value)||'Wikimedia Commons',license:i.extmetadata?.LicenseShortName?.value,licenseUrl:i.extmetadata?.LicenseUrl?.value});
async function loadMedia(ids){ids=[...new Set(ids)].filter(id=>!media.has(id)&&!pending.has(id));if(!ids.length)return;ids.forEach(id=>pending.add(id));try{
 const selected=ids.map(id=>animals[id]);const data=await query(wiki,{action:'query',prop:'pageimages',piprop:'name',pilicense:'free',redirects:'1',titles:selected.map(a=>a.taxon).join('|')});
 const pages=Object.values(data.query?.pages||{});const normalize=new Map((data.query?.normalized||[]).map(x=>[x.from,x.to]));const redirects=new Map((data.query?.redirects||[]).map(x=>[x.from,x.to]));
 const map=new Map();for(const a of selected){let t=normalize.get(a.taxon)||a.taxon;t=redirects.get(t)||t;const page=pages.find(p=>p.title.toLowerCase()===t.toLowerCase());if(page?.pageimage)map.set(a.id,'File:'+page.pageimage)}
 if(map.size){const result=await query(commons,{action:'query',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'700',titles:[...new Set(map.values())].join('|')});const imgs=Object.values(result.query?.pages||{});map.forEach((title,id)=>{const item=imgs.find(p=>p.title.replace(/_/g,' ')===title.replace(/_/g,' '))?.imageinfo?.[0];if(item&&legal(item.extmetadata))media.set(id,meta(item))})}
 }catch(e){}finally{ids.forEach(id=>{pending.delete(id);if(!media.has(id))media.set(id,null)});hydrate()}
}
function hydrate(){const credits=document.getElementById('pageMediaCredits');if(credits){credits.replaceChildren();const ids=[...new Set([...app.querySelectorAll('[data-animal]')].map(e=>+e.dataset.animal))];ids.forEach(id=>{const m=media.get(id);if(!m)return;const line=document.createElement('div');line.textContent=animals[id].es+' · '+m.author+' · '+m.license+' · WebP, redimensionada · ';const link=document.createElement('a');link.href=m.page;link.target='_blank';link.rel='noopener';link.textContent='Fuente y licencia';line.append(link);credits.append(line)})}document.querySelectorAll('[data-animal]').forEach(el=>{const m=media.get(Number(el.dataset.animal));if(m){const img=el.querySelector('img');if(img&&!img.getAttribute('src')){img.addEventListener('load',()=>{img.hidden=false;el.classList.add('photo-ready')},{once:true});img.addEventListener('error',()=>{img.hidden=true;el.classList.remove('photo-ready');if(m.sourceUrl&&img.getAttribute('src')!==m.sourceUrl){img.addEventListener('load',()=>{img.hidden=false;el.classList.add('photo-ready')},{once:true});img.src=m.sourceUrl}},{once:true});if(el.closest('.detail,.hero,.puzzle-preview'))img.loading='eager';img.src=m.url;img.hidden=false;if(img.complete&&img.naturalWidth)el.classList.add('photo-ready')}}});document.querySelectorAll('[data-credit]').forEach(el=>{let m=media.get(Number(el.dataset.credit));if(m){el.replaceChildren(document.createTextNode('Imagen: '+m.author+' · '+m.license+' · WebP, redimensionada · '));const a=document.createElement('a');a.href=m.page;a.textContent='Fuente';a.target='_blank';a.rel='noopener';el.append(a);if(m.licenseUrl){const l=document.createElement('a');l.href=m.licenseUrl;l.target='_blank';l.rel='noopener';l.textContent=' · Licencia';el.append(l)}}})}
function loadVisible(){hydrate();if(observer)observer.disconnect();const cards=[...app.querySelectorAll('[data-animal]')];function enqueue(id){if(media.has(id)||pending.has(id))return;queue.add(id);clearTimeout(flushTimer);flushTimer=setTimeout(()=>{const ids=[...queue];queue.clear();for(let i=0;i<ids.length;i+=16)loadMedia(ids.slice(i,i+16))},75)}if('IntersectionObserver'in window){observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){enqueue(+e.target.dataset.animal);observer.unobserve(e.target)}})},{rootMargin:'250px'});cards.forEach(x=>observer.observe(x))}else cards.slice(0,40).forEach(x=>enqueue(+x.dataset.animal))}
const photo=(a,extra='')=>'<div class="photo '+extra+'" data-animal="'+a.id+'"><span class="fallback" aria-hidden="true">'+a.emoji+'</span><img alt="'+escape(a.es)+'" loading="lazy" decoding="async"></div>';
const wrap=x=>'<div class="wrap">'+x+'</div>';
const tile=(icon,es,en,action)=>'<button class="tile" data-action="'+action+'"><span class="tile-icon" aria-hidden="true">'+icon+'</span><strong>'+es+'</strong><small>'+en+'</small></button>';
const head=(title,back='home')=>'<div class="subhead"><button class="back" data-action="'+back+'" aria-label="Regresar">←</button><h1>'+title+'</h1></div>';
function refreshSoundControls(){document.querySelectorAll('[data-sound-id]').forEach(btn=>{const isPlaying=audio&&currentSoundId===Number(btn.dataset.soundId)&&!audio.paused;btn.setAttribute('aria-pressed',String(Boolean(isPlaying)));const label=btn.querySelector('.sound-label');if(label)label.textContent=isPlaying?'⏸ Pausar':'▶ Escuchar sonido';const icon=btn.querySelector('.sound-icon');if(icon)icon.textContent=isPlaying?'⏸':'▶';const targetCaption=btn.querySelector('.listen-caption');if(targetCaption)targetCaption.textContent=isPlaying?'Pausar sonido':'Escuchar sonido';})}
function stopSound(){if(audio){audio.pause();audio=null;}currentSoundId=null;refreshSoundControls()}
function stop(){try{speechSynthesis.cancel()}catch{}stopSound()}
function speak(text,lang='es-MX'){stop();status.textContent=text;if(!('speechSynthesis'in window))return;const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=.85;const v=speechSynthesis.getVoices();const voice=v.find(x=>x.lang.toLowerCase()===lang.toLowerCase())||v.find(x=>x.lang.startsWith(lang.split('-')[0]));if(voice)u.voice=voice;speechSynthesis.speak(u)}


let homeQuery='',geoMode='continent',geoRegion='NA',geoCountry='MX',geoLimit=24,geoScroll=0;
const regions={NA:['🌎','Norteamérica','North America','#7bb88a'],SA:['🌎','Sudamérica','South America','#a4c77d'],EU:['🌍','Europa','Europe','#c7b9e0'],AF:['🌍','África','Africa','#eac478'],AS:['🌏','Asia','Asia','#d39e81'],AU:['🌏','Oceanía','Oceania','#86b2cb'],AN:['❄️','Antártida','Antarctica','#f3f7f5']};
const geoNames=new Map(WORLD.map(x=>[x[0],x[1]]));
const countryCodes=[...new Set(Object.values(RANGE_DATA).flatMap(r=>r[1]).concat(WORLD.map(x=>x[0])))];
const countryIntl=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(['es'],{type:'region'}):null;
function countryName(c){try{return geoNames.get(c)||countryIntl?.of(c)||c}catch{return c}}
const countryList=countryCodes.map(c=>[c,countryName(c)]).sort((a,b)=>a[1].localeCompare(b[1],'es'));
function searchScore(a,q){if(!q)return 1;const es=normalizeText(a.es),en=normalizeText(a.en),tax=normalizeText(a.taxon);return es===q||en===q?10:es.startsWith(q)||en.startsWith(q)?8:es.includes(q)||en.includes(q)?5:tax.includes(q)?2:0}
function searchMarkup(origin,value){return '<div class="search-area"><form class="smart-search" data-search="'+origin+'" role="search"><span aria-hidden="true">🔎</span><input id="'+origin+'Search" type="search" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="Busca un animal / Search" aria-label="Buscar animales en español o inglés" aria-controls="'+origin+'Suggestions" aria-autocomplete="list" aria-expanded="false" value="'+escape(value)+'"><button type="submit">Buscar</button></form><div class="search-suggestions" id="'+origin+'Suggestions" hidden></div></div>'}
function hideSuggestions(){app.querySelectorAll('.search-suggestions').forEach(x=>x.hidden=true);app.querySelectorAll('.smart-search input').forEach(x=>x.setAttribute('aria-expanded','false'))}
function showSuggestions(form){const input=form.querySelector('input'),q=normalizeText(input.value.trim()),box=form.parentElement.querySelector('.search-suggestions');const base=form.dataset.search==='explore'?filteredAnimals():animals;const list=q?base.map(a=>[a,searchScore(a,q)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||a[0].id-b[0].id).slice(0,7).map(x=>x[0]):(form.dataset.search==='home'?[0,1,9,34,60,173].map(i=>animals[i]):base.slice(0,6));box.innerHTML='<div class="suggestion-heading">'+(q?'Coincidencias':'Prueba con estos animales')+'</div>'+(list.length?list.map(a=>'<button type="button" class="suggestion" data-action="animal:'+a.id+'"><span class="suggestion-photo">'+(media.get(a.id)?'<img src="'+escape(media.get(a.id).url)+'" alt="" decoding="async">':a.emoji)+'</span><span><strong>'+escape(a.es)+'</strong><small>'+escape(a.en)+'</small></span><span aria-hidden="true" class="suggestion-arrow">›</span></button>').join(''):'<div class="suggestion-empty">No encontramos ese animal.</div>');box.hidden=false;input.setAttribute('aria-expanded','true')}
function geoAnimals(){return animals.filter(a=>RANGE_DATA[a.id][geoMode==='continent'?0:1].includes(geoMode==='continent'?geoRegion:geoCountry))}
function geoResults(){const list=geoAnimals(),name=geoMode==='continent'?regions[geoRegion][1]:countryName(geoCountry);return '<div class="geo-result-head"><h2>'+escape(name)+'</h2><span>'+list.length+' '+(list.length===1?'animal':'animales')+'</span></div>'+(list.length?'<div class="grid animal-grid">'+list.slice(0,geoLimit).map(animalCard).join('')+'</div>':'<div class="empty-state"><span>🐾</span><p>Aún no tenemos ejemplos para este país.</p><button class="primary" data-action="geoMode:continent">Ver continentes</button></div>')+(list.length>geoLimit?'<button class="primary more-animals" data-action="moreGeo">🐾 Ver más animales ↓</button>':'')}
function mapPage(restore=false){nav('map');const mode=geoMode;const paths=WORLD.map(([code,es,en,region,d])=>{const sel=mode==='continent'?region===geoRegion:code===geoCountry;return '<path d="'+d+'" fill="'+(sel?'#f6bc46':regions[region][3])+'" class="'+(sel?'geo-selected':'')+'" data-action="'+(mode==='continent'?'geoRegion:'+region:'geoCountry:'+code)+'"><title>'+escape(es)+'</title></path>'}).join('');render(head('Animales del mundo')+'<section class="map-panel"><div class="map-heading"><div><h2>¿Dónde viven?</h2><p>Toca el mapa para explorar.</p></div><span aria-hidden="true">🧭</span></div><div class="geo-toggle"><button class="'+(mode==='continent'?'selected':'')+'" data-action="geoMode:continent" aria-pressed="'+(mode==='continent')+'">🌎 Continentes</button><button class="'+(mode==='country'?'selected':'')+'" data-action="geoMode:country" aria-pressed="'+(mode==='country')+'">📍 Países</button></div><div class="world-map"><svg viewBox="0 0 1000 500" role="img" aria-label="Mapa del mundo. Selecciona un continente o país con los controles de abajo." xmlns="http://www.w3.org/2000/svg"><g class="map-grid"><path d="M0 125H1000 M0 250H1000 M0 375H1000 M250 0V500 M500 0V500 M750 0V500"/></g><g class="map-land">'+paths+'</g></svg><span class="map-label"><span></span> '+escape(mode==='continent'?regions[geoRegion][1]:countryName(geoCountry))+'</span></div>'+(mode==='continent'?'<div class="region-grid">'+Object.entries(regions).map(([k,v])=>'<button class="region-button '+(k===geoRegion?'selected':'')+'" data-action="geoRegion:'+k+'" aria-pressed="'+(k===geoRegion)+'"><b>'+v[0]+'</b><span><strong>'+v[1]+'</strong><small>'+v[2]+'</small></span></button>').join('')+'</div>':'<div class="country-controls"><button class="mexico-shortcut" data-action="geoCountry:MX">🇲🇽 México</button><label class="country-select"><span>Elegir país</span><select id="geoCountrySelect" aria-label="Elegir país">'+countryList.map(([c,n])=>'<option value="'+escape(c)+'"'+(c===geoCountry?' selected':'')+'>'+escape(n)+'</option>').join('')+'</select></label></div>')+'</section><div id="geoResults">'+geoResults()+'</div><p class="map-credit">Ejemplos educativos de presencia (incluidas costas, migración y animales domésticos), no distribución completa. Mapa: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>, dominio público.</p>');if(restore)requestAnimationFrame(()=>window.scrollTo(0,geoScroll))}

function nav(where){cancelAdvance();screen=where;roundToken++;stop();document.querySelectorAll('footer button').forEach(b=>b.classList.toggle('active',b.id===(where==='detail'?(detailOrigin==='explore'?'explore':detailOrigin==='map'?'map':'home'):where==='game'?'play':where)));window.scrollTo(0,0)}
function render(html){app.innerHTML=wrap(html+'<details class="credit" id="pageCredits"><summary>Créditos de las imágenes</summary><div id="pageMediaCredits"></div></details>');loadVisible();refreshSoundControls()}
function collectionCard(key){const c=collections[key];return '<button class="collection-card" data-action="collection:'+key+'" aria-label="'+escape(c.es+', '+c.en)+'">'+photo(animals[c.image])+'<div class="collection-label"><span aria-hidden="true">'+c.icon+'</span><div><strong>'+escape(c.es)+'</strong><small>'+escape(c.en)+'</small></div></div></button>'}
function home(){nav('home');if(featuredId===null)featuredId=shuffle([0,1,2,9,10,11,13,16,19,24,28,29,31,32,44,49,60,61,63,67,72,78,100,109,150,157,173,182,197].filter(id=>media.has(id)))[0]??0;const f=animals[featuredId];render(searchMarkup('home',homeQuery)+'<section class="hero new-hero"><div><div class="eyebrow">🐾 '+animals.length+' ANIMALES</div><h1>¡Vamos de safari!</h1><p>Descubre el mundo animal en español e inglés.</p><div class="hero-actions"><button class="primary" data-action="explore">🦁 Explorar</button><button class="secondary-light" data-action="surprise">🎲 Sorpresa</button></div></div><button class="hero-animal" data-action="animal:'+f.id+'" aria-label="'+escape(f.es+', '+f.en)+'">'+photo(f)+'<div class="hero-animal-caption"><strong>'+escape(f.es)+'</strong><span>'+escape(f.en)+'</span></div></button></section><div class="quick-actions">'+tile('🔊','Escuchar','Listen','listen')+tile('🎮','Jugar','Play','play')+tile('🌍','Mapa','Map','map')+tile('🌴','Hábitats','Habitats','habitats')+'</div><h2>Explora por mundos</h2><div class="collection-grid">'+['mexico','nuevas','granja','mar','africa','bosque'].map(collectionCard).join('')+'</div>')}
function animalCard(a){return '<button class="animal" data-action="animal:'+a.id+'" aria-label="'+escape(a.es+', '+a.en)+'">'+photo(a)+(sounds.has(a.id)?'<span class="sound-mark" aria-hidden="true">🔊</span>':'')+'<div class="names"><strong>'+escape(a.es)+'</strong><span class="en">'+escape(a.en)+'</span></div></button>'}
const normalizeText=x=>String(x).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function filteredAnimals(){const q=normalizeText(searchText.trim());return animals.filter(a=>(group==='todos'||a.group===group)&&(habitat==='todos'||a.habitat===habitat)&&(collection==='todos'||collections[collection]?.test(a))&&(!q||searchScore(a,q)>0))}
function resultsHtml(){const list=filteredAnimals();return '<div class="result-count">'+list.length+' animales</div><div class="grid animal-grid">'+list.slice(0,visibleLimit).map(animalCard).join('')+'</div>'+(!list.length?'<div class="empty-state">🐾<p>No encontramos ese animal.</p><button class="primary" data-action="clearFilters">Ver todos</button></div>':'')+(list.length>visibleLimit?'<button class="more-animals primary" data-action="moreAnimals">🐾 Ver más animales <span>↓</span></button>':'')}
function updateResults(){const el=document.getElementById('animalResults');if(!el)return;el.innerHTML=resultsHtml();loadVisible()}
function explore(restore=false){nav('explore');const c=collections[collection];render(head(c?c.es:'Descubrir animales')+'<div class="explore-tools">'+searchMarkup('explore',searchText)+'<div class="collection-filters"><button class="collection-filter '+(collection==='todos'?'active':'')+'" data-action="collection:todos">🐾 Todos</button><button class="collection-filter '+(collection==='mexico'?'active':'')+'" data-action="collection:mexico">🇲🇽 México</button><button class="collection-filter '+(collection==='nuevas'?'active':'')+'" data-action="collection:nuevas">✨ Nuevos</button><button class="collection-filter '+(collection==='sonidos'?'active':'')+'" data-action="collection:sonidos">🔊 Sonidos</button></div></div><div class="chips">'+Object.entries(groups).map(([k,v])=>'<button class="chip '+(group===k?'active':'')+'" data-action="group:'+k+'" aria-pressed="'+(group===k)+'"><span class="category-icon">'+v[0]+'</span><span class="category-name">'+v[1]+'</span></button>').join('')+'</div>'+(habitat!=='todos'?'<button class="chip active" data-action="clearHabitat">'+habitats[habitat][0]+' '+habitats[habitat][1]+' ×</button>':'')+'<div id="animalResults">'+resultsHtml()+'</div>');if(restore)requestAnimationFrame(()=>window.scrollTo(0,exploreScroll))}
function resetFilters(){group=habitat=collection='todos';searchText='';visibleLimit=24;exploreScroll=0}
function openDetail(id){detailOrigin=screen;detailPool=(screen==='explore'?filteredAnimals():screen==='map'?geoAnimals():animals).map(a=>a.id);if(screen==='explore')exploreScroll=window.scrollY;if(screen==='map')geoScroll=window.scrollY;detail(id)}
function adjacent(direction){const pool=detailPool.length?detailPool:animals.map(a=>a.id);let index=pool.indexOf(detailId);detail(pool[(index+direction+pool.length)%pool.length])}
function randomInDetail(){const pool=(detailPool.length?detailPool:animals.map(a=>a.id)).filter(id=>id!==detailId);if(pool.length)detail(shuffle(pool)[0])}
function habitatsPage(){nav('habitats');helpText='Toca un lugar para descubrir qué animales pueden vivir allí.';render(head('¿Dónde viven?')+'<div class="grid">'+Object.entries(habitats).map(([k,v])=>tile(...v,'habitat:'+k)).join('')+'</div>')}
function listenPage(){nav('listen');const list=animals.filter(a=>sounds.has(a.id));render(head('Sonidos de animales')+'<p class="section-hint">Toca un animal para escuchar su sonido real.</p><div class="grid sound-grid">'+list.map(a=>'<button class="animal sound-card" data-action="playSound:'+a.id+'" data-sound-id="'+a.id+'" aria-label="Escuchar '+escape(a.es)+'" aria-pressed="false">'+photo(a)+'<span class="sound-icon" aria-hidden="true">▶</span><div class="names"><strong>'+escape(a.es)+'</strong><span class="en">'+escape(a.en)+'</span></div></button>').join('')+'</div>'+(list.length?'':'<p>No hay grabaciones disponibles.</p>')+'<div id="soundMessage" role="status"></div><div class="credit" id="soundCredit" hidden></div>')}
function detail(id){nav('detail');detailId=id;const a=animals[id];const data=[habitats[a.habitat],foods[a.food],moves[a.move]];render(head('Conoce al animal','backDetail')+'<div class="detail">'+photo(a)+'<div class="info"><h1>'+escape(a.es)+'</h1><span class="en">'+escape(a.en)+'</span>'+(mexicoIds.has(id)?'<div class="mexico-note">🇲🇽 Vive o visita México</div>':'')+'<div class="audio-buttons"><button class="audio-btn" data-action="es">🗣️ Español</button><button class="audio-btn" data-action="en">🗣️ English</button></div>'+(sounds.has(id)?'<button class="animal-sound" data-action="sound" data-sound-id="'+id+'" aria-pressed="false"><span class="sound-label">▶ Escuchar sonido</span></button>':'')+'<div id="soundMessage" class="sound-message" role="status"></div><div class="facts">'+data.map(v=>'<div class="fact"><b>'+v[0]+'</b>'+v[1]+'<span class="en">'+v[2]+'</span></div>').join('')+'</div><div class="narration"><div><strong>¿Sabías que…?</strong><p>'+escape(a.fact)+'</p><p class="en">'+escape(a.factEn)+'</p></div></div><button class="where-button" data-action="locateAnimal">🌍 Ver dónde vive</button></div></div><div class="detail-nav"><button data-action="prev" aria-label="Animal anterior">← <span>Anterior</span></button><button data-action="random" aria-label="Animal sorpresa">🎲 <span>Sorpresa</span></button><button data-action="nextAnimal" aria-label="Siguiente animal"><span>Siguiente</span> →</button></div><div class="credit" data-credit="'+id+'"></div><div id="soundCredit" class="credit"></div>')}
function soundError(msg){const el=document.getElementById('soundMessage');if(el)el.textContent=msg;status.textContent=msg}
function showSoundCredit(m){const el=document.getElementById('soundCredit');if(!el)return;el.hidden=screen==='game'&&question?.mode==='soundGame'&&!question.done;el.replaceChildren();const text=document.createTextNode('Audio: '+m.author+' · '+m.license+' · MP3, volumen normalizado · ');const link=document.createElement('a');link.href=m.page;link.textContent='Fuente';link.target='_blank';link.rel='noopener';el.append(text,link);if(m.licenseUrl){const license=document.createElement('a');license.href=m.licenseUrl;license.textContent=' · Licencia';license.target='_blank';license.rel='noopener';el.append(license)}}
function animalSound(a){const m=sounds.get(a.id);if(!m)return;if(audio&&currentSoundId===a.id&&!audio.paused){stopSound();return}stop();soundError('');const player=new Audio(m.url);audio=player;currentSoundId=a.id;player.preload='auto';player.addEventListener('playing',()=>{if(audio===player)refreshSoundControls()});player.addEventListener('ended',()=>{if(audio===player)stopSound()});player.addEventListener('error',()=>{if(audio===player){stopSound();soundError('No se pudo reproducir. Toca para intentar de nuevo.')}});showSoundCredit(m);refreshSoundControls();const play=player.play();if(play)play.catch(()=>{if(audio===player){stopSound();soundError('No se pudo reproducir. Toca para intentar de nuevo.')}})}
// An audio-first play area: temporary rounds only. No scores, accounts or persistent progress.
const games=[
 ['🔊','Escucha y encuentra','Listen & find','find','¿Qué animal escuchas?'],
 ['🇺🇸','Encuentra en inglés','English safari','english','Escucha su nombre en inglés.'],
 ['🎵','Sonido misterioso','Mystery sound','soundGame','Escucha el sonido real y elige el animal.'],
 ['🎴','Memorama','Memory','memory','Voltea dos tarjetas iguales.'],
 ['🧩','Rompecabezas','Puzzle','puzzle','Toca dos piezas para intercambiarlas.'],
 ['🍼','¿Quién es su mamá?','Baby animals','baby','Mira la cría y elige el animal adulto.'],
 ['📏','¿Cuál es más grande?','Animal sizes','size','Toca el animal más grande.'],
 ['🐾','Huellas misteriosas','Animal tracks','tracks','Mira la huella y elige el animal.'],
 ['🌑','¿De quién es la sombra?','Animal shadows','shadow','Identifica la figura del animal.'],
 ['🔎','Detective animal','Animal detective','detective','Mira el detalle y elige el animal.'],
 ['🏡','Lleva al animal a su hogar','Animal homes','homeGame','Elige un lugar donde pueda vivir.'],
 ['🥕','¿Qué come?','Food match','food','Elige qué come este animal.'],
 ['🌍','¿Dónde vive?','Habitat match','habitatGame','Elige dónde vive el animal.'],
 ['🪽','¿Cómo se mueve?','How does it move?','move','Elige cómo se mueve el animal.'],
 ['👀','¿Cuál es diferente?','Odd one out','odd','Toca el animal de un grupo diferente.'],
 ['🦋','¿Qué tipo de animal?','Animal groups','groupGame','Elige el grupo del animal.']
];
const levels=[['🌱','Explorador','2 opciones'],['🐾','Aventurero','3 opciones'],['🦁','Experto','4 opciones']];
let gameLevel=0,gameVoice='es',gameSession=null,advanceTimer=null,gameAudioCtx=null,gameEffects=true,memoryState=null,lastByGame={};
const shuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const familiarIds=[0,1,2,3,4,5,9,11,13,18,19,20,21,22,24,27,28,31,32,34,35,36,37,38,39,40,41,42,43,44,46,47,49,50,51,52,53,55,56,58,60,61,63,64,65,67,68,69,70,71,72,73,74,75,77,82,90,95,97,100,109,113,114,116,121,126,131,135,137,150,173,200,201,202,205,207,222,224];
const trackIds=[35,20,116,51,50,1,22],detailIds=[3,9,2,10,63,72,71,55,58,13];
const shadowArt={1:'🐘',2:'🦒',3:'🦓',22:'🐇',24:'🐻‍❄️',27:'🐬',28:'🐋',31:'🦘',32:'🐨',34:'🐕',35:'🐈',36:'🐎',38:'🐄',39:'🐑',41:'🐖',47:'🦩',49:'🐧',50:'🐓',51:'🦆',53:'🐊',55:'🐢',58:'🐍',63:'🐠',67:'🐙',70:'🦀',72:'🦋',77:'🐪',82:'🦝',115:'🦌'};
const measureSets=[[1,35,22,71],[1,38,35,75],[2,37,22,73],[28,27,63,71],[24,19,21,75],[4,41,35,71],[77,39,22,75],[36,40,21,73],[5,18,22,71],[48,50,45,71],[2,31,35,73],[1,13,32,73]];
const babyIds=Object.keys(GAME_BABIES).map(Number);
const gameName=mode=>games.find(x=>x[3]===mode);
const countChoices=()=>gameLevel+2;
function getGamePool(){const familiar=animals.filter(a=>familiarIds.includes(a.id)&&media.has(a.id));return gameLevel===0?familiar:animals.filter(a=>media.has(a.id))}
function chooseNew(mode,pool){let a=shuffle(pool.filter(x=>x.id!==lastByGame[mode]))[0]||pool[0];if(a)lastByGame[mode]=a.id;return a}
function optionAnimal(a){return {key:a.id,animal:a,text:a.es,en:a.en}}
function differentAnimals(a,pool,n){
 let rest=pool.filter(x=>x.id!==a.id&&x.emoji!==a.emoji);
 if(gameLevel===2){const same=shuffle(rest.filter(x=>x.group===a.group));rest=[...same,...shuffle(rest.filter(x=>x.group!==a.group))]}
 else rest=shuffle(rest);
 const pick=[],seen=new Set([a.emoji]);
 for(const x of rest){if(seen.has(x.emoji))continue;seen.add(x.emoji);pick.push(x);if(pick.length===n)break}
 if(pick.length<n)for(const x of rest){if(pick.includes(x))continue;pick.push(x);if(pick.length===n)break}
 return shuffle([a,...pick]).map(optionAnimal)
}
function gameSettings(){
 return '<section class="play-settings"><div class="settings-head"><span>🎚️ Dificultad</span></div><div class="level-grid">'+levels.map((v,i)=>'<button class="level-button '+(gameLevel===i?'chosen':'')+'" data-action="gameLevel:'+i+'" aria-pressed="'+(gameLevel===i)+'"><b>'+v[0]+'</b><strong>'+v[1]+'</strong><small>'+v[2]+'</small></button>').join('')+'</div><div class="voice-settings"><div><span>🗣️ Nombres</span><small>Pronunciación</small></div><div class="voice-toggle">'+[['es','🇲🇽 ES'],['en','🇺🇸 EN'],['both','ES + EN']].map(([k,label])=>'<button class="'+(gameVoice===k?'chosen':'')+'" data-action="gameVoice:'+k+'" aria-pressed="'+(gameVoice===k)+'">'+label+'</button>').join('')+'</div></div><button class="effects-toggle '+(gameEffects?'chosen':'')+'" data-action="gameEffects" aria-pressed="'+gameEffects+'">'+(gameEffects?'🔔 Efectos de juego':'🔕 Efectos desactivados')+'</button></section>'
}
function menuVisual(g){const m={baby:'media/game/baby-1.webp',tracks:'media/game/track-35.webp',detective:'media/game/detail-3.webp'}[g[3]];if(m)return '<img class="menu-photo" src="'+m+'" alt="" loading="lazy">';if(g[3]==='shadow')return '<span class="menu-shadow">🐘</span>';if(g[3]==='size')return '<span class="menu-size">🐁🐘</span>';return g[0]}
function playPage(){
 nav('play');gameSession=null;question=null;render(head('¡Vamos a jugar!')+gameSettings()+'<div class="game-menu">'+games.filter(g=>g[3]!=='soundGame'||sounds.size>0).map(g=>'<button class="game-tile" data-action="game:'+g[3]+'" aria-label="'+escape(g[1]+' '+g[2])+'"><span class="game-tile-icon">'+menuVisual(g)+'</span><span><strong>'+g[1]+'</strong><small>'+g[2]+'</small></span><span class="game-tile-arrow" aria-hidden="true">›</span></button>').join('')+'</div>')
}
function unlockEffects(){if(!gameEffects)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;gameAudioCtx||=new C();if(gameAudioCtx.state==='suspended')gameAudioCtx.resume().catch(()=>{})}catch(e){}}
function effect(kind){
 if(!gameEffects)return;unlockEffects();if(!gameAudioCtx||gameAudioCtx.state!=='running')return;
 const ac=gameAudioCtx,t=ac.currentTime,notes=kind==='great'?[523.25,659.25,783.99,1046.5]:kind==='right'?[523.25,659.25,783.99]:kind==='retry'?[440,392]:[659.25];
 notes.forEach((freq,i)=>{const osc=ac.createOscillator(),gain=ac.createGain(),start=t+i*.115;osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(kind==='tap'?.035:.075,start+.018);gain.gain.exponentialRampToValueAtTime(.0001,start+.14);osc.connect(gain);gain.connect(ac.destination);osc.start(start);osc.stop(start+.16)})
}
function cancelAdvance(){if(advanceTimer!==null){clearTimeout(advanceTimer);advanceTimer=null}}
function speakParts(parts){
 stop();if(!parts.length)return;status.textContent=parts.map(x=>x[0]).join(' · ');
 if(!('speechSynthesis'in window)||typeof SpeechSynthesisUtterance==='undefined')return;
 try{const voices=speechSynthesis.getVoices();for(const [str,lang] of parts){if(!str)continue;const u=new SpeechSynthesisUtterance(str);u.lang=lang;u.rate=.87;const v=voices.find(x=>x.lang.toLowerCase()===lang.toLowerCase())||voices.find(x=>x.lang.toLowerCase().startsWith(lang.slice(0,2)));if(v)u.voice=v;speechSynthesis.speak(u)}}catch(e){}
}
function choiceParts(o,mode){const es=o.animal?.es||o.text,en=o.animal?.en||o.en||es;if(mode==='english')return gameVoice==='both'?[[en,'en-US'],[es,'es-MX']]:[[en,'en-US']];return gameVoice==='both'?[[es,'es-MX'],[en,'en-US']]:gameVoice==='en'?[[en,'en-US']]:[[es,'es-MX']]}
function pronounceChoice(o,mode){speakParts(choiceParts(o,mode))}
function pronounceAnimal(a,mode){pronounceChoice(optionAnimal(a),mode)}
function progressDots(){if(!gameSession)return '';return '<div class="round-dots" aria-label="'+Math.min(gameSession.completed,3)+' de 3 encuentros completados">'+[0,1,2].map(i=>'<span class="'+(i<gameSession.completed?'filled':i===gameSession.completed?'current':'')+'" aria-hidden="true">'+(i<gameSession.completed?'✓':'●')+'</span>').join('')+'</div>'}
function demoMarkup(mode){
 const illustrations={find:['🗣️','👂','🦁'],english:['🇺🇸','👂','🐝'],soundGame:['🔊','👂','🐕'],memory:['🦁','↔️','🦁'],puzzle:['🧩','↔️','🧩'],baby:['🐣','➡️','🐔'],size:['🐁','↗️','🐘'],tracks:['🐾','➡️','🐈'],shadow:['🌑','➡️','🐘'],detective:['🔎','➡️','🦓'],homeGame:['🐠','➡️','🌊'],food:['🐇','➡️','🌿'],habitatGame:['🐻‍❄️','➡️','❄️'],move:['🦘','➡️','⬆️'],odd:['🐶','🐱','🐟'],groupGame:['🐦','➡️','🪽']};
 const ex=illustrations[mode]||['👀','➡️','👆'];return '<div id="demoPanel" class="demo-panel" hidden><div class="demo-animation" aria-hidden="true">'+ex.map((x,i)=>'<span style="--step:'+i+'">'+x+'</span>').join('')+'</div><p>'+escape(gameName(mode)[4])+'</p><button class="demo-close" data-action="closeDemo" aria-label="Cerrar">✓</button></div>'
}
function helperButton(mode){return '<button class="how-button" data-action="demo:'+mode+'" aria-label="Cómo jugar">💡 <span>¿Cómo jugar?</span></button>'}
function toggleDemo(mode){const p=document.getElementById('demoPanel');if(!p)return;p.hidden=!p.hidden;if(!p.hidden){cancelAdvance();speak(gameName(mode)[4])}else if(question?.done)scheduleNext(question)}
const isListening=mode=>['find','english','soundGame'].includes(mode);
function labelFor(mode,instruction){return isListening(mode)?mode==='english'?'Escucha en inglés':mode==='soundGame'?'¿Quién hace este sonido?':'Escucha y encuentra':instruction}
function startGame(mode){unlockEffects();cancelAdvance();question=null;gameSession={mode,completed:0};round(mode,true)}
function round(mode,autoCue=false){
 nav('game');question=null;
 if(mode==='memory'){memoryGame();return}if(mode==='puzzle'){puzzleGame();return}
 if(!gameSession||gameSession.mode!==mode)gameSession={mode,completed:0};
 const pool=getGamePool(),n=countChoices();let a,options=[],key,instruction='',promptType='animal',asset=null,assetMeta=null,measure=null;
 if(isListening(mode)){
  let source=mode==='soundGame'?animals.filter(x=>sounds.has(x.id)&&media.has(x.id)):pool;
  if(mode==='soundGame'&&gameLevel===0){const familiar=source.filter(x=>familiarIds.includes(x.id));if(familiar.length>=3)source=familiar}
  if(!source.length){playPage();return}
  a=chooseNew(mode,source);key=a.id;options=differentAnimals(a,mode==='soundGame'&&gameLevel===2?animals.filter(x=>sounds.has(x.id)&&media.has(x.id)):pool,n-1);
  instruction=mode==='english'?a.en:mode==='find'?a.es:'Escucha el sonido';promptType='listen';
 }else if(mode==='baby'||mode==='tracks'||mode==='shadow'||mode==='detective'){
  const ids=mode==='baby'?babyIds:mode==='tracks'?trackIds:mode==='shadow'?Object.keys(shadowArt).map(Number):detailIds;
  const subset=ids.map(id=>animals[id]).filter(Boolean);a=chooseNew(mode,subset);key=a.id;options=differentAnimals(a,subset,n-1);
  instruction=gameName(mode)[1];promptType=mode;
  if(mode==='baby'){assetMeta=GAME_BABIES[a.id];asset=assetMeta.url}
  if(mode==='tracks')asset='media/game/track-'+a.id+'.webp';
  if(mode==='detective'){asset='media/game/detail-'+a.id+'.webp';assetMeta=media.get(a.id)}
 }else if(mode==='size'){
  const choices=shuffle(measureSets.filter(s=>s[0]!==lastByGame[mode]))[0]||measureSets[0];lastByGame[mode]=choices[0];a=animals[choices[0]];key=a.id;measure=choices.slice(0,n);options=shuffle(measure.map(id=>optionAnimal(animals[id])));instruction='¿Cuál es más grande?';promptType='size';
 }else if(mode==='odd'){
  const available=['mamíferos','aves','reptiles','anfibios','peces','insectos'].filter(k=>pool.filter(a=>a.group===k).length>=3);
  const [same,different]=shuffle(available);const samePool=pool.filter(a=>a.group===same),unique=[];for(const x of shuffle(samePool))if(!unique.some(y=>y.emoji===x.emoji))unique.push(x);
  const other=chooseNew(mode,pool.filter(a=>a.group===different));a=other;key=a.id;options=shuffle([a,...unique.slice(0,Math.max(2,n-1))]).map(optionAnimal);instruction='¿Cuál es diferente?';promptType='odd';
 }else{
  let dict,prop;
  if(mode==='habitatGame'||mode==='homeGame'){dict=habitats;prop='habitat';instruction=mode==='homeGame'?'Lleva al animal a su hogar':'¿Dónde vive?'}
  else if(mode==='food'){dict=foods;prop='food';instruction='¿Qué come?'}
  else if(mode==='move'){dict=moves;prop='move';instruction='¿Cómo se mueve?'}
  else{dict=groups;prop='group';instruction='¿Qué tipo de animal es?'}
  a=chooseNew(mode,pool.filter(x=>dict[x[prop]]));key=a[prop];const choices=shuffle([key,...shuffle(Object.keys(dict).filter(k=>k!==key&&k!=='todos')).slice(0,n-1)]);
  options=choices.map(k=>({key:k,icon:dict[k][0],text:dict[k][1],en:dict[k][2]||({mamíferos:'Mammals',aves:'Birds',reptiles:'Reptiles',anfibios:'Amphibians',peces:'Fish',insectos:'Insects',invertebrados:'Invertebrates'}[k]||dict[k][1])}))
 }
 question={mode,a,options,key,instruction,promptType,asset,assetMeta,measure,done:false,selected:null};
 drawQuestion();
 if(autoCue&&isListening(mode))questionAudio(true);
}
function cueImage(q){
 if(q.promptType==='animal')return '<div class="challenge-animal">'+photo(q.a,'challenge-photo')+'<div class="challenge-name"><strong>'+escape(q.a.es)+'</strong><small>'+escape(q.a.en)+'</small><button data-action="promptName" class="tiny-listen" aria-label="Pronunciar nombre">🗣️</button></div></div>';
 if(q.promptType==='shadow')return '<div class="mystery-image shadow-stage"><span aria-hidden="true" class="animal-shadow">'+shadowArt[q.a.id]+'</span></div>';
 if(q.asset)return '<div class="mystery-image '+(q.promptType==='tracks'?'track-stage':'')+'"><img src="'+escape(q.asset)+'" alt="'+(q.promptType==='baby'?'Fotografía de una cría':q.promptType==='tracks'?'Ilustración de una huella':'Detalle de un animal')+'" loading="eager"></div>';
 if(q.promptType==='size')return '<div class="mini-cue size-cue" aria-hidden="true"><span>🐁</span><b>↗</b><span>🐘</span></div>';
 if(q.promptType==='odd')return '<div class="mini-cue" aria-hidden="true"><span>🟢</span><span>🟢</span><span>🟠</span></div>';
 return ''
}
function optionMarkup(o,i,q){
 const shown=!o.animal||!isListening(q.mode);
 const opts=o.animal?photo(o.animal,'option-photo'):'<div class="choice-icon '+(o.key==='todo'?'mixed-diet':'')+'"><span>'+o.icon+'</span></div>';
 return '<button class="option choice-card" data-action="answer:'+i+'" aria-label="'+escape(o.text)+'" aria-pressed="false">'+opts+'<span class="choice-mark" aria-hidden="true"></span><span class="option-names '+(shown?'':'concealed')+'"><strong>'+escape(o.text)+'</strong><small>'+escape(o.en||o.animal?.en||'')+'</small></span></button>'
}
function drawQuestion(){
 const q=question,mode=q.mode,game=gameName(mode),audioGame=isListening(mode);
 let prompt=audioGame?'<div class="listen-panel"><button class="listen-target '+(mode==='soundGame'?'real-sound':'voice-target')+'" data-action="questionAudio" '+(mode==='soundGame'?'data-sound-id="'+q.a.id+'" aria-pressed="false"':'')+' aria-label="'+(mode==='soundGame'?'Escuchar sonido del animal':'Escuchar nombre del animal')+'"><span class="listen-glyph">'+(mode==='soundGame'?'🔊':'🗣️')+'</span><span class="listen-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="listen-caption">'+(mode==='soundGame'?'Escuchar sonido':mode==='english'?'English':'Escuchar nombre')+'</span></button></div>':cueImage(q);
 let credit=q.assetMeta?'<details class="credit extra-media"><summary>Crédito de la pista</summary>'+escape(q.assetMeta.author)+' · '+escape(q.assetMeta.license)+(q.promptType==='detective'?' · Detalle recortado':'')+' · <a href="'+escape(q.assetMeta.page)+'" target="_blank" rel="noopener">Fuente</a></details>':q.promptType==='tracks'?'<div class="credit">Huellas ilustrativas simplificadas.</div>':'';
 render(head(game[1],'play')+'<section class="game-box quiz-box"><div class="quiz-toolbar">'+progressDots()+helperButton(mode)+'</div>'+demoMarkup(mode)+'<h2 class="question-title">'+escape(labelFor(mode,q.instruction))+'</h2>'+prompt+'<div class="game-options choice-grid count-'+q.options.length+'">'+q.options.map((o,i)=>optionMarkup(o,i,q)).join('')+'</div><div class="answer-feedback" id="feedback" aria-live="polite"><span class="await-answer" aria-hidden="true">👆</span></div><div id="soundMessage" class="sound-message" role="status"></div><div id="soundCredit" class="credit" hidden></div><div class="round-actions"><button hidden id="more" class="primary next" data-action="newRound">Siguiente →</button><button id="skip" class="skip-round" data-action="newRound" aria-label="Otra pregunta">↻ <span>Otra</span></button></div>'+credit+'</section>');
 // Preload challenge photos so wrong/right taps never wait for remote images.
 if(typeof Image!=='undefined')q.options.filter(o=>o.animal).forEach(o=>{const i=new Image();i.src=media.get(o.animal.id).url})
}
function questionAudio(auto=false){if(!question||screen!=='game'||question.done)return;const q=question;if(q.mode==='soundGame'){animalSound(q.a);return}if(q.mode==='english'){speak(q.a.en,'en-US');return}if(q.mode==='find'){speak(q.a.es,'es-MX');return}speak(q.instruction)}
function updateRoundDots(){const el=app.querySelector('.round-dots');if(el)el.outerHTML=progressDots()}
function scheduleNext(q){
 cancelAdvance();if(!q.done||!gameSession)return;const t=roundToken,after=gameVoice==='both'?4400:3000,start=Date.now();
 const advance=()=>{if(roundToken!==t||question!==q||screen!=='game')return;let talking=false;try{talking=speechSynthesis.speaking||speechSynthesis.pending}catch(e){}if(talking&&Date.now()-start<8500){advanceTimer=setTimeout(advance,350);return}nextRound()};
 advanceTimer=setTimeout(advance,after)
}
function answer(idx){
 const q=question;if(!q||q.done||!q.options[idx])return;unlockEffects();const o=q.options[idx],correct=o.key===q.key;const button=app.querySelector('[data-action="answer:'+idx+'"]');if(!button)return;
 q.selected=idx;const names=button.querySelector('.option-names');if(names)names.classList.remove('concealed');
 // Mark only the selected answer; wrong answers can be tried again without penalty.
 button.classList.remove('retry','bounce');void button.offsetWidth;button.classList.add(correct?'correct':'retry');button.setAttribute('aria-pressed',String(correct));button.querySelector('.choice-mark').textContent=correct?'✓':'↻';
 pronounceChoice(o,q.mode);effect(correct?'right':'retry');
 const feedback=document.getElementById('feedback');feedback.className='answer-feedback '+(correct?'success-feedback':'retry-feedback');
 feedback.innerHTML='<span class="feedback-icon" aria-hidden="true">'+(correct?'✓':'↻')+'</span><span class="feedback-names"><strong>'+escape(o.text)+'</strong><small>'+escape(o.en||o.animal?.en||'')+'</small></span><button class="feedback-listen" data-action="repeatChoice" aria-label="Volver a escuchar el nombre">🗣️</button>';
 status.textContent=(correct?'¡Muy bien! ':'Inténtalo otra vez. ')+o.text;
 if(correct){
  q.done=true;gameSession.completed++;updateRoundDots();
  document.getElementById('skip').hidden=true;document.getElementById('more').hidden=false;document.getElementById('more').textContent=gameSession.completed>=3?'¡Terminar! ✨':'Siguiente →';
  const c=document.getElementById('soundCredit');if(c&&q.mode==='soundGame'&&c.textContent)c.hidden=false;
  if(q.mode==='homeGame'){const selected=button.querySelector('.choice-icon');if(selected){selected.classList.add('arrival');selected.insertAdjacentHTML('beforeend','<span class="arriving-animal">'+escape(q.a.emoji)+'</span>')}}
  if(q.mode==='size'){const list=q.measure||[];feedback.insertAdjacentHTML('beforeend','<div class="size-compare" aria-label="Orden ilustrativo, de mayor a menor; no a escala">'+list.map((id,i)=>'<span style="--bar:'+([100,55,27,11][i])+'%"><img src="'+escape(media.get(id).url)+'" alt="'+escape(animals[id].es)+'"><i></i></span>').join('')+'<small class="scale-note">De mayor a menor · No a escala</small></div>')}
  scheduleNext(q)
 }
}
function nextRound(){cancelAdvance();if(!question)return;const mode=question.mode;if(question.done&&gameSession?.completed>=3){finishGame(mode);return}round(mode,true)}
function confetti(){return '<div class="confetti" aria-hidden="true">'+Array.from({length:20},(_,i)=>'<i style="--x:'+(4+i*4.7)+'%;--delay:'+(i%5*.12)+'s;--spin:'+(i*97%360)+'deg;--c:'+['#fbc34c','#5bb384','#f39563','#8eb6e4','#c7a0de'][i%5]+'"></i>').join('')+'</div>'}
function finishGame(mode){cancelAdvance();nav('game');question=null;effect('great');render(head(gameName(mode)[1],'play')+'<section class="game-box victory-box">'+confetti()+'<span class="victory-icon">🏆</span><h2>¡Lo hiciste!</h2><p>Great job!</p><button class="primary victory-again" data-action="game:'+mode+'">↻ Jugar otra vez</button><button class="secondary-play" data-action="play">🎮 Más juegos</button></section>')}
function memoryGame(){
 const size=[2,4,6][gameLevel];const pool=getGamePool(),pairs=shuffle(pool).filter((a,i,list)=>list.findIndex(x=>x.emoji===a.emoji)===i).slice(0,size);
 memoryState={deck:shuffle([...pairs,...pairs]),flipped:[],matched:new Set(),busy:false,message:'',level:gameLevel};
 if(typeof Image!=='undefined')pairs.forEach(a=>{const img=new Image();img.src=media.get(a.id).url});
 drawMemory()
}
const memoryBack=()=>'<span class="memory-back" aria-hidden="true"><span>🐾</span></span>';
function drawMemory(){
 const m=memoryState;
 render(head('Memorama','play')+'<section class="game-box memory-box"><div class="quiz-toolbar">'+helperButton('memory')+'</div>'+demoMarkup('memory')+'<div class="prompt">Encuentra las parejas</div><div class="memory memory-level-'+m.level+'">'+m.deck.map((a,i)=>'<button class="memory-card" data-action="flip:'+i+'" aria-label="Tarjeta '+(i+1)+'" aria-pressed="false">'+memoryBack()+'</button>').join('')+'</div><div class="memory-feedback" id="memoryFeedback" aria-live="polite"></div><div id="memoryVictory"></div><button class="primary memory-restart" data-action="game:memory">↻ Jugar otra vez</button></section>');updateMemory()
}
function updateMemory(){
 const m=memoryState;if(!m)return;
 app.querySelectorAll('.memory-card').forEach((card,i)=>{
  const matched=m.matched.has(i),visible=matched||m.flipped.includes(i),a=m.deck[i],wasVisible=card.classList.contains('revealed');
  card.classList.toggle('revealed',visible);card.classList.toggle('matched',matched);
  card.setAttribute('aria-label',visible?a.es+', '+a.en:'Tarjeta '+(i+1));card.setAttribute('aria-pressed',String(visible));
  if(wasVisible!==visible){card.innerHTML=visible?photo(a)+'<div class="memory-name"><strong>'+escape(a.es)+'</strong><small>'+escape(a.en)+'</small></div>':memoryBack();const im=card.querySelector('img');if(im)im.loading='eager'}
  if(matched&&!card.querySelector('.match-check'))card.insertAdjacentHTML('beforeend','<span class="match-check" aria-hidden="true">✓</span>')
 });
 const feedback=document.getElementById('memoryFeedback');if(feedback){feedback.textContent=m.message||'';feedback.classList.toggle('has-message',Boolean(m.message))}
 loadVisible();const credits=document.getElementById('pageCredits');if(credits)credits.hidden=!m.flipped.length&&!m.matched.size
}
function flip(i){
 const m=memoryState;if(screen!=='game'||!m||m.busy||i<0||i>=m.deck.length)return;
 if(m.matched.has(i)||m.flipped.includes(i)){pronounceAnimal(m.deck[i],'memory');return}
 m.flipped.push(i);m.message='';updateMemory();pronounceAnimal(m.deck[i],'memory');effect('tap');
 if(m.flipped.length!==2)return;
 const [x,y]=m.flipped,t=roundToken;m.busy=true;
 if(m.deck[x].id===m.deck[y].id){m.matched.add(x);m.matched.add(y);m.flipped=[];m.busy=false;m.message='✓ '+m.deck[x].es+' · '+m.deck[x].en;updateMemory();effect(m.matched.size===m.deck.length?'great':'right');
  if(m.matched.size===m.deck.length){m.message='🏆 ¡Encontraste todas las parejas!';updateMemory();document.getElementById('memoryVictory').innerHTML='<div class="small-victory">'+confetti()+'<span>✨</span></div>'}
 }else{effect('retry');setTimeout(()=>{if(roundToken!==t||memoryState!==m)return;m.flipped=[];m.busy=false;updateMemory()},gameVoice==='both'?2600:1900)}
}
const puzzleIds=[0,1,2,3,9,10,11,13,24,29,31,34,35,44,49,60,63,67,72,78,109,150,157,173,182,197];
function puzzleGame(){
 const pool=puzzleIds.filter(id=>media.has(id)&&id!==puzzleState?.id),id=shuffle(pool)[0]??0,side=gameLevel===2?3:2;let order=Array.from({length:side*side},(_,i)=>i);
 if(gameLevel===0){const [x,y]=shuffle(order).slice(0,2);[order[x],order[y]]=[order[y],order[x]]}else{order=shuffle(order);if(order.every((x,i)=>x===i))[order[0],order[1]]=[order[1],order[0]]}
 puzzleState={id,order,side,selected:null,done:false};drawPuzzle()
}
function drawPuzzle(){const p=puzzleState,a=animals[p.id],m=media.get(p.id);render(head('Rompecabezas','play')+'<section class="game-box puzzle-box"><div class="quiz-toolbar">'+helperButton('puzzle')+'</div>'+demoMarkup('puzzle')+'<div class="puzzle-preview">'+photo(a)+'<div><h2>'+escape(a.es)+'</h2><span class="en">'+escape(a.en)+'</span><button class="mini-name-button" data-action="puzzleName" aria-label="Escuchar nombre">🗣️</button></div></div><div class="puzzle-board" style="--side:'+p.side+';aspect-ratio:'+m.width+'/'+m.height+'">'+p.order.map((n,i)=>'<button class="puzzle-piece '+(p.selected===i?'selected':'')+'" data-action="puzzlePiece:'+i+'" aria-label="Pieza '+(i+1)+'" aria-pressed="'+(p.selected===i)+'" style="background-image:url(&quot;'+escape(m.url)+'&quot;);background-size:'+p.side*100+'% '+p.side*100+'%;background-position:'+((n%p.side)*100/(p.side-1))+'% '+(Math.floor(n/p.side)*100/(p.side-1))+'%"></button>').join('')+'</div><div class="feedback" aria-live="polite">'+(p.done?'<span class="puzzle-success">✓ ¡Lo armaste! ✨</span>'+confetti():'')+'</div><button class="primary" data-action="game:puzzle">'+(p.done?'¡Otro animal! →':'↻ Otro rompecabezas')+'</button></section>')}
function puzzlePiece(i){const p=puzzleState;if(!p||p.done||i<0||i>=p.order.length)return;unlockEffects();if(p.selected===null){p.selected=i;effect('tap');drawPuzzle();return}if(p.selected===i){p.selected=null;drawPuzzle();return}[p.order[p.selected],p.order[i]]=[p.order[i],p.order[p.selected]];p.selected=null;p.done=p.order.every((n,j)=>n===j);drawPuzzle();if(p.done){pronounceAnimal(animals[p.id],'puzzle');effect('great')}else effect('tap')}

function parents(){nav('parents');helpText='Esta es la información para adultos.';render(head('Información y créditos')+'<div class="source-list"><h2>Aprender jugando</h2><p>Animal Quest es un explorador bilingüe sin cuentas, anuncios, puntuaciones persistentes, seguimiento de progreso ni almacenamiento de datos personales. Puedes escuchar los nombres y las preguntas al pulsar el botón de audio, usando las voces del dispositivo cuando están disponibles.</p><p>Las fotografías provienen de Wikimedia Commons. Las grabaciones proceden de Wikimedia Commons y el Servicio Geológico de Estados Unidos (USGS), con sus licencias y créditos. Las imágenes se almacenan en WebP redimensionado. Los sonidos se almacenan en formato MP3, con extractos breves y volumen normalizado. Los juegos pronuncian las selecciones y las consignas auditivas; fuera de los juegos no hay narración automática. Los efectos suaves son opcionales. El nivel y el idioma se mantienen solo en memoria mientras la página está abierta. Los juegos de huellas usan ilustraciones didácticas simplificadas; las fotos de crías y pistas incluyen sus propias atribuciones.</p><p>Si una foto no carga, se muestra un símbolo. Las categorías de hábitat y movimiento son didácticas y no exhaustivas. La colección México reúne especies presentes en territorio mexicano, incluyendo visitantes migratorios y especies marinas; no todas son endémicas. Los datos son breves para prelectores. El mapa usa cartografía de Natural Earth (dominio público). Sus filtros son ejemplos educativos de presencia, no mapas completos de distribución: incluyen visitantes migratorios, animales domésticos y especies marinas asociadas a las costas.</p><p><a href="https://commons.wikimedia.org/wiki/Category:Audio_files_of_animal_sounds" target="_blank" rel="noopener">Sonidos originales y licencias</a> · <a href="https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia" target="_blank" rel="noopener">Licencias de imágenes</a></p><h3>Developed by A.L.</h3></div>')}
function action(s){const [cmd,arg]=s.split(':');switch(cmd){
case'home':home();break;case'explore':resetFilters();explore();break;
case'backDetail':if(detailOrigin==='explore')explore(true);else if(detailOrigin==='home')home();else if(detailOrigin==='map')mapPage(true);else explore();break;
case'map':mapPage();break;
case'geoMode':geoMode=arg;geoLimit=24;mapPage();break;
case'geoRegion':geoMode='continent';geoRegion=arg;geoLimit=24;mapPage();break;
case'geoCountry':geoMode='country';geoCountry=arg;geoLimit=24;mapPage();break;
case'moreGeo':{const y=window.scrollY;geoLimit+=24;document.getElementById('geoResults').innerHTML=geoResults();loadVisible();requestAnimationFrame(()=>window.scrollTo(0,y));break}
case'locateAnimal':geoMode='continent';geoRegion=RANGE_DATA[detailId][0][0];geoLimit=24;mapPage();break;
case'backExplore':explore(true);break;case'play':playPage();break;case'listen':listenPage();break;case'habitats':habitatsPage();break;
case'group':group=arg;visibleLimit=24;explore();break;
case'collection':resetFilters();collection=arg;explore();break;
case'habitat':resetFilters();habitat=arg;explore();break;
case'clearHabitat':habitat='todos';visibleLimit=24;explore();break;
case'clearFilters':resetFilters();explore();break;
case'moreAnimals':{const y=window.scrollY;visibleLimit+=24;updateResults();requestAnimationFrame(()=>window.scrollTo(0,y));break}
case'animal':openDetail(+arg);break;
case'surprise':openDetail(shuffle(animals.filter(a=>a.id!==featuredId))[0].id);break;
case'es':speak(animals[detailId].es);break;case'en':speak(animals[detailId].en,'en-US');break;
case'sound':animalSound(animals[detailId]);break;case'playSound':animalSound(animals[+arg]);break;
case'prev':adjacent(-1);break;case'nextAnimal':adjacent(1);break;case'random':randomInDetail();break;
case'game':startGame(arg);break;case'answer':answer(+arg);break;case'questionAudio':questionAudio();break;
case'gameLevel':gameLevel=Math.max(0,Math.min(2,+arg));playPage();break;case'gameVoice':gameVoice=arg;playPage();break;case'gameEffects':gameEffects=!gameEffects;playPage();break;
case'demo':toggleDemo(arg);break;case'closeDemo':{const el=document.getElementById('demoPanel');if(el)el.hidden=true;stop();if(question?.done)scheduleNext(question);break}
case'promptName':if(question)pronounceAnimal(question.a,question.mode);break;case'puzzleName':if(puzzleState)pronounceAnimal(animals[puzzleState.id],'puzzle');break;
case'repeatChoice':if(question&&question.selected!==null){pronounceChoice(question.options[question.selected],question.mode);if(question.done)scheduleNext(question)}break;
case'newRound':nextRound();break;case'flip':flip(+arg);break;case'puzzlePiece':puzzlePiece(+arg);break;
}}
app.addEventListener('input',e=>{const form=e.target.closest('[data-search]');if(!form)return;if(form.dataset.search==='home')homeQuery=e.target.value;else{searchText=e.target.value;visibleLimit=24;updateResults()}showSuggestions(form)});
app.addEventListener('focusin',e=>{if(e.target.matches('.smart-search input'))showSuggestions(e.target.closest('[data-search]'))});
app.addEventListener('submit',e=>{const form=e.target.closest('[data-search]');if(!form)return;e.preventDefault();const value=form.querySelector('input').value;hideSuggestions();if(form.dataset.search==='home'){resetFilters();searchText=value;explore()}else{searchText=value;updateResults();form.querySelector('input').blur()}});
app.addEventListener('keydown',e=>{const form=e.target.closest('.search-area');if(!form)return;if(e.key==='Escape'){hideSuggestions();return}if(e.key==='ArrowDown'||e.key==='ArrowUp'){const options=[...form.querySelectorAll('.suggestion')];if(!options.length)return;e.preventDefault();const i=options.indexOf(document.activeElement);options[Math.max(0,Math.min(options.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus()}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-area'))hideSuggestions()});
app.addEventListener('change',e=>{if(e.target.id==='geoCountrySelect'){geoCountry=e.target.value;geoLimit=24;mapPage()}});

app.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b)action(b.dataset.action)});
document.getElementById('brand').onclick=home;document.getElementById('home').onclick=home;document.getElementById('explore').onclick=()=>action('explore');document.getElementById('play').onclick=()=>action('play');document.getElementById('parents').onclick=parents;document.getElementById('map').onclick=()=>mapPage();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});

home();

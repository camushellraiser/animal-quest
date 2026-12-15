"use strict";
const app=document.getElementById('app'),status=document.getElementById('status');
let collection='todos',searchText='',visibleLimit=24,exploreScroll=0,detailOrigin='home',detailPool=[],featuredId=null,puzzleState=null;
let screen='home',group='todos',habitat='todos',detailId=0,helpText='Toca explorar para conocer animales o jugar para divertirte.',question=null,roundToken=0,started=false;
const habitats={sabana:['🌾','Sabana','Savanna'],selva:['🌴','Selva','Rainforest'],bosque:['🌲','Bosque','Forest'],océano:['🌊','Océano','Ocean'],polar:['❄️','Polo','Polar'],granja:['🚜','Granja','Farm'],río:['🏞️','Río y lagos','Rivers'],desierto:['🏜️','Desierto','Desert'],montaña:['⛰️','Montaña','Mountains']};
const foods={plantas:['🌿','Plantas','Plants'],carne:['🐟','Otros animales','Other animals'],todo:['🌿','Plantas y animales','Plants and animals']};
const groups={todos:['🐾','Todos'],mamíferos:['🦁','Mamíferos'],aves:['🦜','Aves'],reptiles:['🐊','Reptiles'],anfibios:['🐸','Anfibios'],peces:['🐠','Peces'],insectos:['🦋','Insectos'],invertebrados:['🐙','Invertebrados']};
const mexicoIds=new Set([10,43,45,55,57,58,60,61,72,82,84,116,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175]);
const collections={
 mexico:{icon:'🇲🇽',es:'México',en:'Mexico',image:60,test:a=>mexicoIds.has(a.id)},
 nuevas:{icon:'✨',es:'Nuevos animales',en:'New animals',image:173,test:a=>a.id>=150},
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
function refreshSoundControls(){document.querySelectorAll('[data-sound-id]').forEach(btn=>{const isPlaying=audio&&currentSoundId===Number(btn.dataset.soundId)&&!audio.paused;btn.setAttribute('aria-pressed',String(Boolean(isPlaying)));const label=btn.querySelector('.sound-label');if(label)label.textContent=isPlaying?'⏸ Pausar':'▶ Escuchar sonido';const icon=btn.querySelector('.sound-icon');if(icon)icon.textContent=isPlaying?'⏸':'▶';})}
function stopSound(){if(audio){audio.pause();audio=null;}currentSoundId=null;refreshSoundControls()}
function stop(){try{speechSynthesis.cancel()}catch{}stopSound()}
function speak(text,lang='es-MX'){stop();status.textContent=text;if(!('speechSynthesis'in window))return;const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=.85;const v=speechSynthesis.getVoices();const voice=v.find(x=>x.lang.toLowerCase()===lang.toLowerCase())||v.find(x=>x.lang.startsWith(lang.split('-')[0]));if(voice)u.voice=voice;speechSynthesis.speak(u)}

function nav(where){screen=where;roundToken++;stop();document.querySelectorAll('footer button').forEach(b=>b.classList.toggle('active',b.id===(where==='detail'?(detailOrigin==='explore'?'explore':'home'):where==='game'?'play':where)));window.scrollTo(0,0)}
function render(html){app.innerHTML=wrap(html+'<details class="credit" id="pageCredits"><summary>Créditos de las imágenes</summary><div id="pageMediaCredits"></div></details>');loadVisible();refreshSoundControls()}
function collectionCard(key){const c=collections[key];return '<button class="collection-card" data-action="collection:'+key+'" aria-label="'+escape(c.es+', '+c.en)+'">'+photo(animals[c.image])+'<div class="collection-label"><span aria-hidden="true">'+c.icon+'</span><div><strong>'+escape(c.es)+'</strong><small>'+escape(c.en)+'</small></div></div></button>'}
function home(){nav('home');if(featuredId===null)featuredId=shuffle([0,1,2,9,10,11,13,16,19,24,28,29,31,32,44,49,60,61,63,67,72,78,100,109,150,157,173,182,197].filter(id=>media.has(id)))[0]??0;const f=animals[featuredId];render('<section class="hero new-hero"><div><div class="eyebrow">🐾 '+animals.length+' ANIMALES</div><h1>¡Vamos de safari!</h1><p>Descubre el mundo animal en español e inglés.</p><div class="hero-actions"><button class="primary" data-action="explore">🦁 Explorar</button><button class="secondary-light" data-action="surprise">🎲 Sorpresa</button></div></div><button class="hero-animal" data-action="animal:'+f.id+'" aria-label="'+escape(f.es+', '+f.en)+'">'+photo(f)+'<div class="hero-animal-caption"><strong>'+escape(f.es)+'</strong><span>'+escape(f.en)+'</span></div></button></section><div class="quick-actions">'+tile('🔊','Escuchar','Listen','listen')+tile('🎮','Jugar','Play','play')+tile('🌍','Hábitats','Habitats','habitats')+'</div><h2>Explora por mundos</h2><div class="collection-grid">'+['mexico','nuevas','granja','mar','africa','bosque'].map(collectionCard).join('')+'</div>')}
function animalCard(a){return '<button class="animal" data-action="animal:'+a.id+'" aria-label="'+escape(a.es+', '+a.en)+'">'+photo(a)+(sounds.has(a.id)?'<span class="sound-mark" aria-hidden="true">🔊</span>':'')+'<div class="names"><strong>'+escape(a.es)+'</strong><span class="en">'+escape(a.en)+'</span></div></button>'}
const normalizeText=x=>String(x).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function filteredAnimals(){const q=normalizeText(searchText.trim());return animals.filter(a=>(group==='todos'||a.group===group)&&(habitat==='todos'||a.habitat===habitat)&&(collection==='todos'||collections[collection]?.test(a))&&(!q||normalizeText(a.es+' '+a.en).includes(q)))}
function resultsHtml(){const list=filteredAnimals();return '<div class="result-count">'+list.length+' animales</div><div class="grid animal-grid">'+list.slice(0,visibleLimit).map(animalCard).join('')+'</div>'+(!list.length?'<div class="empty-state">🐾<p>No encontramos ese animal.</p><button class="primary" data-action="clearFilters">Ver todos</button></div>':'')+(list.length>visibleLimit?'<button class="more-animals primary" data-action="moreAnimals">🐾 Ver más animales <span>↓</span></button>':'')}
function updateResults(){const el=document.getElementById('animalResults');if(!el)return;el.innerHTML=resultsHtml();loadVisible()}
function explore(restore=false){nav('explore');const c=collections[collection];render(head(c?c.es:'Descubrir animales')+'<div class="explore-tools"><label class="search-box"><span aria-hidden="true">🔎</span><input id="animalSearch" type="search" autocapitalize="none" autocomplete="off" placeholder="Buscar animal / Search" aria-label="Buscar animales en español o inglés" value="'+escape(searchText)+'"></label><div class="collection-filters"><button class="collection-filter '+(collection==='todos'?'active':'')+'" data-action="collection:todos">🐾 Todos</button><button class="collection-filter '+(collection==='mexico'?'active':'')+'" data-action="collection:mexico">🇲🇽 México</button><button class="collection-filter '+(collection==='nuevas'?'active':'')+'" data-action="collection:nuevas">✨ Nuevos</button><button class="collection-filter '+(collection==='sonidos'?'active':'')+'" data-action="collection:sonidos">🔊 Sonidos</button></div></div><div class="chips">'+Object.entries(groups).map(([k,v])=>'<button class="chip '+(group===k?'active':'')+'" data-action="group:'+k+'" aria-pressed="'+(group===k)+'"><span class="category-icon">'+v[0]+'</span><span class="category-name">'+v[1]+'</span></button>').join('')+'</div>'+(habitat!=='todos'?'<button class="chip active" data-action="clearHabitat">'+habitats[habitat][0]+' '+habitats[habitat][1]+' ×</button>':'')+'<div id="animalResults">'+resultsHtml()+'</div>');if(restore)requestAnimationFrame(()=>window.scrollTo(0,exploreScroll))}
function resetFilters(){group=habitat=collection='todos';searchText='';visibleLimit=24;exploreScroll=0}
function openDetail(id){detailOrigin=screen;detailPool=(screen==='explore'?filteredAnimals():animals).map(a=>a.id);if(screen==='explore')exploreScroll=window.scrollY;detail(id)}
function adjacent(direction){const pool=detailPool.length?detailPool:animals.map(a=>a.id);let index=pool.indexOf(detailId);detail(pool[(index+direction+pool.length)%pool.length])}
function randomInDetail(){const pool=(detailPool.length?detailPool:animals.map(a=>a.id)).filter(id=>id!==detailId);if(pool.length)detail(shuffle(pool)[0])}
function habitatsPage(){nav('habitats');helpText='Toca un lugar para descubrir qué animales pueden vivir allí.';render(head('¿Dónde viven?')+'<div class="grid">'+Object.entries(habitats).map(([k,v])=>tile(...v,'habitat:'+k)).join('')+'</div>')}
function listenPage(){nav('listen');const list=animals.filter(a=>sounds.has(a.id));render(head('Sonidos de animales')+'<p class="section-hint">Toca un animal para escuchar su sonido real.</p><div class="grid sound-grid">'+list.map(a=>'<button class="animal sound-card" data-action="playSound:'+a.id+'" data-sound-id="'+a.id+'" aria-label="Escuchar '+escape(a.es)+'" aria-pressed="false">'+photo(a)+'<span class="sound-icon" aria-hidden="true">▶</span><div class="names"><strong>'+escape(a.es)+'</strong><span class="en">'+escape(a.en)+'</span></div></button>').join('')+'</div>'+(list.length?'':'<p>No hay grabaciones disponibles.</p>')+'<div id="soundMessage" role="status"></div><div class="credit" id="soundCredit" hidden></div>')}
function detail(id){nav('detail');detailId=id;const a=animals[id];const data=[habitats[a.habitat],foods[a.food],moves[a.move]];render(head('Conoce al animal','backDetail')+'<div class="detail">'+photo(a)+'<div class="info"><h1>'+escape(a.es)+'</h1><span class="en">'+escape(a.en)+'</span>'+(mexicoIds.has(id)?'<div class="mexico-note">🇲🇽 Vive o visita México</div>':'')+'<div class="audio-buttons"><button class="audio-btn" data-action="es">🔊 Español</button><button class="audio-btn" data-action="en">🔊 English</button></div>'+(sounds.has(id)?'<button class="animal-sound" data-action="sound" data-sound-id="'+id+'" aria-pressed="false"><span class="sound-label">▶ Escuchar sonido</span></button>':'')+'<div id="soundMessage" class="sound-message" role="status"></div><div class="facts">'+data.map(v=>'<div class="fact"><b>'+v[0]+'</b>'+v[1]+'<span class="en">'+v[2]+'</span></div>').join('')+'</div><div class="narration"><div><strong>¿Sabías que…?</strong><p>'+escape(a.fact)+'</p><p class="en">'+escape(a.factEn)+'</p></div></div></div></div><div class="detail-nav"><button data-action="prev" aria-label="Animal anterior">← <span>Anterior</span></button><button data-action="random" aria-label="Animal sorpresa">🎲 <span>Sorpresa</span></button><button data-action="nextAnimal" aria-label="Siguiente animal"><span>Siguiente</span> →</button></div><div class="credit" data-credit="'+id+'"></div><div id="soundCredit" class="credit"></div>')}
function soundError(msg){const el=document.getElementById('soundMessage');if(el)el.textContent=msg;status.textContent=msg}
function showSoundCredit(m){const el=document.getElementById('soundCredit');if(!el)return;el.hidden=screen==='game'&&question?.mode==='soundGame'&&!question.done;el.replaceChildren();const text=document.createTextNode('Audio: '+m.author+' · '+m.license+' · MP3, volumen normalizado · ');const link=document.createElement('a');link.href=m.page;link.textContent='Fuente';link.target='_blank';link.rel='noopener';el.append(text,link);if(m.licenseUrl){const license=document.createElement('a');license.href=m.licenseUrl;license.textContent=' · Licencia';license.target='_blank';license.rel='noopener';el.append(license)}}
function animalSound(a){const m=sounds.get(a.id);if(!m)return;if(audio&&currentSoundId===a.id&&!audio.paused){stopSound();return}stop();soundError('');const player=new Audio(m.url);audio=player;currentSoundId=a.id;player.preload='auto';player.addEventListener('playing',()=>{if(audio===player)refreshSoundControls()});player.addEventListener('ended',()=>{if(audio===player)stopSound()});player.addEventListener('error',()=>{if(audio===player){stopSound();soundError('No se pudo reproducir. Toca para intentar de nuevo.')}});showSoundCredit(m);refreshSoundControls();const play=player.play();if(play)play.catch(()=>{if(audio===player){stopSound();soundError('No se pudo reproducir. Toca para intentar de nuevo.')}})}
const games=[['🔊','Escucha y encuentra','Listen & find','find'],['🇺🇸','Encuentra en inglés','English safari','english'],['🌍','¿Dónde vive?','Habitat match','habitatGame'],['🥕','¿Qué come?','Food match','food'],['🐾','¿Cómo se mueve?','How does it move?','move'],['🎴','Memorama','Memory','memory'],['🧩','Rompecabezas','Puzzle','puzzle'],['👀','¿Cuál es diferente?','Odd one out','odd'],['♪','Sonido misterioso','Mystery sound','soundGame'],['🦋','¿Qué tipo de animal?','Animal groups','groupGame']];
function playPage(){nav('play');helpText='Elige un juego. No hay prisa. Puedes jugar todas las veces que quieras.';render(head('¡Vamos a jugar!')+'<div class="grid">'+games.filter(g=>g[3]!=='soundGame'||sounds.size>0).map(g=>tile(g[0],g[1],g[2],'game:'+g[3])).join('')+'</div>')}
const shuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let last=-1;
function round(mode){nav('game');if(mode==='memory'){memoryGame();return}if(mode==='puzzle'){puzzleGame();return}if(mode==='odd'){oddGame();return}if(mode==='soundGame'&&!sounds.size){playPage();return}const pool=mode==='soundGame'?animals.filter(a=>sounds.has(a.id)):(['find','english'].includes(mode)?animals.filter(a=>media.has(a.id)&&a.es.length<24):animals);const a=shuffle(pool.filter(a=>a.id!==last))[0]||pool[0];last=a.id;let instruction='',options=[],key,response=a.es;
if(['find','english','soundGame'].includes(mode)){options=shuffle([a,...shuffle(animals.filter(x=>x.id!==a.id&&x.emoji!==a.emoji)).slice(0,2)]).map(x=>({key:x.id,animal:x,text:x.es}));key=a.id;instruction=mode==='english'?'Find the '+a.en.toLowerCase()+'!':mode==='find'?'Encuentra: '+a.es:'Escucha. ¿Qué animal es?'}
else{let dict,prop;if(mode==='habitatGame'){dict=habitats;prop='habitat';instruction='¿Dónde vive este animal?'}else if(mode==='food'){dict=foods;prop='food';instruction='¿Qué come este animal?'}else if(mode==='move'){dict=moves;prop='move';instruction='¿Cómo se mueve este animal?'}else{dict=groups;prop='group';instruction='¿A qué grupo pertenece?'}key=a[prop];options=shuffle([key,...shuffle(Object.keys(dict).filter(x=>x!==key&&x!=='todos')).slice(0,2)]).map(x=>({key:x,icon:dict[x][0],text:dict[x][1]}));response=key}
question={mode,a,options,key,instruction,response,done:false};helpText=instruction;render(head(games.find(g=>g[3]===mode)[1],'play')+'<section class="game-box"><div class="prompt">'+(mode==='find'||mode==='english'?'Escucha y encuentra':instruction)+'</div><button class="primary" data-action="questionAudio"'+(mode==='soundGame'?' data-sound-id="'+a.id+'" aria-pressed="false"':'')+'><span class="sound-label">▶ Escuchar'+(mode==='soundGame'?' sonido':'')+'</span></button>'+(!['find','english','soundGame'].includes(mode)?photo(a,'game-image')+'<h3>'+escape(a.es)+'</h3>':'')+'<div class="game-options">'+options.map((o,i)=>'<button class="option" aria-label="'+escape(o.text)+'" data-action="answer:'+i+'">'+(o.animal?photo(o.animal):'<div class="photo"><span class="fallback">'+o.icon+'</span></div>')+'<strong>'+escape(mode==='find'||mode==='english'||mode==='soundGame'?'':o.text)+'</strong></button>').join('')+'</div><div id="feedback" class="feedback" aria-live="polite"></div><div id="soundMessage" class="sound-message" role="status"></div><div id="soundCredit" class="credit"></div><button hidden id="more" class="primary next" data-action="newRound">¡Otro! →</button><button id="skip" class="back" data-action="newRound" aria-label="Otra pregunta">↻</button></section>');}
function questionAudio(){if(!question||screen!=='game')return;if(question.mode==='soundGame')animalSound(question.a);else speak(question.instruction,question.mode==='english'?'en-US':'es-MX')}
function answer(idx){if(!question||question.done)return;const o=question.options[idx],button=app.querySelector('[data-action="answer:'+idx+'"]'),feedback=document.getElementById('feedback');if(o.key===question.key){question.done=true;const c=document.getElementById('soundCredit');if(c)c.hidden=false;button.classList.add('correct');feedback.textContent=question.mode==='odd'?'¡Muy bien! ✨ '+question.a.es+' pertenece a un grupo diferente.':'¡Muy bien! ✨ '+question.a.es+' · '+question.a.en;document.getElementById('more').hidden=false;document.getElementById('skip').hidden=true;stop()}else{button.classList.add('retry');feedback.textContent='¡Intenta otra vez!';stop()}}
let memoryState=null;
function memoryGame(){
 nav('game');
 const pairs=shuffle(animals.filter(a=>media.has(a.id))).filter((a,i,list)=>list.findIndex(x=>x.emoji===a.emoji)===i).slice(0,4);
 memoryState={deck:shuffle([...pairs,...pairs]),flipped:[],matched:new Set(),busy:false,message:''};
 // Request the four photos ahead of the first tap so each reveal is immediate.
 if(typeof Image!=='undefined')pairs.forEach(a=>{const img=new Image();img.src=media.get(a.id).url});
 helpText='Encuentra dos tarjetas que tengan el mismo animal. Toca las tarjetas para voltearlas.';
 drawMemory();
}
const memoryBack=()=>'<span class="memory-back" aria-hidden="true"><span>🐾</span></span>';
function drawMemory(){
 render(head('Memorama','play')+'<section class="game-box memory-box"><div class="prompt">Encuentra las parejas</div><div class="memory">'+memoryState.deck.map((a,i)=>'<button class="memory-card" data-action="flip:'+i+'" aria-label="Tarjeta '+(i+1)+'" aria-pressed="false">'+memoryBack()+'</button>').join('')+'</div><div class="memory-feedback" id="memoryFeedback" aria-live="polite"></div><button class="primary memory-restart" data-action="game:memory">↻ Jugar otra vez</button></section>');
 updateMemory();
}
function updateMemory(){
 const m=memoryState;
 const cards=app.querySelectorAll('.memory-card');
 cards.forEach((card,i)=>{
  const matched=m.matched.has(i),visible=matched||m.flipped.includes(i),a=m.deck[i];
  const wasVisible=card.classList.contains('revealed');
  card.classList.toggle('revealed',visible);
  card.classList.toggle('matched',matched);
  card.setAttribute('aria-label',visible?a.es+', '+a.en:'Tarjeta '+(i+1));
  card.setAttribute('aria-pressed',String(visible));
  if(matched)card.setAttribute('aria-disabled','true');else card.removeAttribute('aria-disabled');
  // Preserve revealed photos rather than rebuilding all eight cards with each tap.
  if(wasVisible!==visible){
   card.innerHTML=visible?photo(a):memoryBack();
   const im=card.querySelector('img');if(im){im.loading='eager';im.decoding='async'}
  }
  if(matched&&!card.querySelector('.match-check'))card.insertAdjacentHTML('beforeend','<span class="match-check" aria-hidden="true">✓</span>');
 });
 const feedback=document.getElementById('memoryFeedback');
 if(feedback){feedback.textContent=m.matched.size===m.deck.length?'¡Encontraste todas las parejas! ✨':m.message||'';feedback.classList.toggle('has-message',Boolean(feedback.textContent))}
 loadVisible();
 const credits=document.getElementById('pageCredits');if(credits)credits.hidden=!m.flipped.length&&!m.matched.size;
}
function flip(i){
 const m=memoryState;
 if(screen!=='game'||!m||m.busy||m.matched.has(i)||m.flipped.includes(i)||i<0||i>=m.deck.length)return;
 m.flipped.push(i);m.message='';updateMemory();
 if(m.flipped.length!==2)return;
 const [x,y]=m.flipped;
 m.busy=true;
 const t=roundToken,match=m.deck[x].id===m.deck[y].id;
 if(match){
  m.matched.add(x);m.matched.add(y);
  m.flipped=[];m.busy=false;
  m.message='✓ '+m.deck[x].es+' · '+m.deck[x].en;
  status.textContent=m.matched.size===m.deck.length?'¡Encontraste todas las parejas!':'¡Encontraste una pareja!';
  updateMemory();
 }else setTimeout(()=>{
  if(roundToken!==t||memoryState!==m)return;
  m.flipped=[];m.busy=false;updateMemory();
 },1250);
}
function oddGame(){nav('game');const groupsForGame=['mamíferos','aves','reptiles','anfibios','peces','insectos'];const [same,different]=shuffle(groupsForGame);const paired=shuffle(animals.filter(a=>a.group===same&&media.has(a.id))).slice(0,2);const differentAnimal=shuffle(animals.filter(a=>a.group===different&&media.has(a.id)))[0];const choices=shuffle([...paired,differentAnimal]);question={mode:'odd',a:differentAnimal,key:differentAnimal.id,options:choices.map(a=>({key:a.id,text:a.es,animal:a})),instruction:'Dos animales son del mismo grupo. ¿Cuál es diferente?',done:false};render(head('¿Cuál es diferente?','play')+'<section class="game-box"><div class="prompt">Dos del mismo grupo, uno diferente.</div><button class="primary" data-action="questionAudio">🔊 Escuchar pregunta</button><div class="game-options odd-options">'+choices.map((a,i)=>'<button class="option" data-action="answer:'+i+'" aria-label="'+escape(a.es)+'">'+photo(a)+'<strong>'+escape(a.es)+'</strong></button>').join('')+'</div><div id="feedback" class="feedback" aria-live="polite"></div><button hidden id="more" class="primary next" data-action="newRound">¡Otro! →</button><button id="skip" class="back" data-action="newRound" aria-label="Otra pregunta">↻</button></section>')}
const puzzleIds=[0,1,2,3,9,10,11,13,24,29,31,34,35,44,49,60,63,67,72,78,109,150,157,173,182,197];
function puzzleGame(){nav('game');const pool=puzzleIds.filter(id=>media.has(id)&&id!==puzzleState?.id);const id=shuffle(pool)[0]??0;let order=shuffle([0,1,2,3]);if(order.every((x,i)=>x===i))order=[1,0,3,2];puzzleState={id,order,selected:null,done:false};drawPuzzle()}
function drawPuzzle(){const p=puzzleState,a=animals[p.id],m=media.get(p.id);render(head('Rompecabezas','play')+'<section class="game-box puzzle-box"><div class="puzzle-preview">'+photo(a)+'<div><h2>'+escape(a.es)+'</h2><span class="en">'+escape(a.en)+'</span><p>Toca dos piezas para cambiarlas de lugar.</p></div></div><div class="puzzle-board" style="aspect-ratio:'+m.width+'/'+m.height+'">'+p.order.map((n,i)=>'<button class="puzzle-piece '+(p.selected===i?'selected':'')+'" data-action="puzzlePiece:'+i+'" aria-label="Pieza '+(i+1)+'" aria-pressed="'+(p.selected===i)+'" style="background-image:url(&quot;'+escape(m.url)+'&quot;);background-position:'+((n%2)*100)+'% '+(Math.floor(n/2)*100)+'%"></button>').join('')+'</div><div class="feedback" aria-live="polite">'+(p.done?'¡Lo armaste! ✨':'')+'</div><button class="primary" data-action="game:puzzle">'+(p.done?'¡Otro animal! →':'↻ Otro rompecabezas')+'</button></section>')}
function puzzlePiece(index){const p=puzzleState;if(!p||p.done)return;if(p.selected===null){p.selected=index;drawPuzzle();return}if(p.selected===index){p.selected=null;drawPuzzle();return}[p.order[p.selected],p.order[index]]=[p.order[index],p.order[p.selected]];p.selected=null;p.done=p.order.every((n,i)=>n===i);drawPuzzle()}
function parents(){nav('parents');helpText='Esta es la información para adultos.';render(head('Información y créditos')+'<div class="source-list"><h2>Aprender jugando</h2><p>Animal Quest es un explorador bilingüe sin cuentas, anuncios, puntuaciones, seguimiento de progreso ni almacenamiento de datos personales. Puedes escuchar los nombres y las preguntas al pulsar el botón de audio, usando las voces del dispositivo cuando están disponibles.</p><p>Las fotografías provienen de Wikimedia Commons. Las grabaciones proceden de Wikimedia Commons y el Servicio Geológico de Estados Unidos (USGS), con sus licencias y créditos. Las imágenes se almacenan en WebP redimensionado. Los sonidos se almacenan en formato MP3, con extractos breves y volumen normalizado. La aplicación no reproduce ninguna voz automáticamente.</p><p>Si una foto no carga, se muestra un símbolo. Las categorías de hábitat y movimiento son didácticas y no exhaustivas. La colección México reúne especies presentes en territorio mexicano, incluyendo visitantes migratorios y especies marinas; no todas son endémicas. Los datos son breves para prelectores.</p><p><a href="https://commons.wikimedia.org/wiki/Category:Audio_files_of_animal_sounds" target="_blank" rel="noopener">Sonidos originales y licencias</a> · <a href="https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia" target="_blank" rel="noopener">Licencias de imágenes</a></p><h3>Developed by A.L.</h3></div>')}
function action(s){const [cmd,arg]=s.split(':');switch(cmd){
case'home':home();break;case'explore':resetFilters();explore();break;
case'backDetail':if(detailOrigin==='explore')explore(true);else if(detailOrigin==='home')home();else explore();break;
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
case'game':round(arg);break;case'answer':answer(+arg);break;case'questionAudio':questionAudio();break;
case'newRound':round(question.mode);break;case'flip':flip(+arg);break;case'puzzlePiece':puzzlePiece(+arg);break;
}}
app.addEventListener('input',e=>{if(e.target.id==='animalSearch'){searchText=e.target.value;visibleLimit=24;updateResults()}});
app.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b)action(b.dataset.action)});
document.getElementById('brand').onclick=home;document.getElementById('home').onclick=home;document.getElementById('explore').onclick=()=>action('explore');document.getElementById('play').onclick=()=>action('play');document.getElementById('parents').onclick=parents;
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});

home();

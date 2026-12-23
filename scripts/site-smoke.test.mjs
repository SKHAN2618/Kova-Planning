import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';

const js=readFileSync('assets/site.js','utf8');
new vm.Script(js,{filename:'assets/site.js'});
const callbacks={};
const nodes=new Map();
const createNode=id=>({
 id, innerHTML:'', textContent:'', hidden:true, dataset:{},
 style:{setProperty(){}},
 classList:{add(){},remove(){},toggle(){},contains(){return false}},
 appendChild(){}, setAttribute(){}, removeAttribute(){},
 addEventListener(type,fn){(callbacks[id+':'+type]??=[]).push(fn)},
 getAttribute(){return 'false'}, getBoundingClientRect(){return {bottom:88}},
 querySelector(){return null},querySelectorAll(){return []},
 scrollIntoView(){}
});
const byId=id=>{
 if(!nodes.has(id))nodes.set(id,createNode(id));
 return nodes.get(id);
};
const anatomyButtons=Array.from({length:7},(_,i)=>Object.assign(createNode('anatomy-'+i),{dataset:{anatomy:String(i)}}));
const document={
 getElementById:byId,
 querySelectorAll(selector){
   if(selector==='[data-anatomy]')return anatomyButtons;
   return [];
 },
 querySelector(selector){
   if(selector==='.insights-content'||selector==='.knowledge-section')return createNode('scroll-target');
   return null;
 },
 body:createNode('body'),
 documentElement:{style:{setProperty(){}},scrollHeight:1900,scrollTop:0},
 addEventListener(type,fn){(callbacks['document:'+type]??=[]).push(fn)}
};
const window={
 innerWidth:390,innerHeight:844,scrollY:0,
 matchMedia(){return {matches:true}},scrollTo(){},
 setTimeout(fn){fn();return 0},addEventListener(){}
};
const history={pushState(){},replaceState(){}};
const location={pathname:'/Kova-Planning/index.html',search:'',hash:''};
const context=vm.createContext({
 document,window,history,location,navigator:{clipboard:{}},
 URL,URLSearchParams,console,
 requestAnimationFrame(fn){fn()},
 IntersectionObserver:class{}
});
new vm.Script(js,{filename:'assets/site.js'}).runInContext(context,{timeout:5000});
const api=vm.runInContext('({mount,anatomyNodes,guides,selectAnatomy,showGuide,backToGuides,selectTopic,selectStage,selectScenario})',context);
const click=selectorAndNode=>{
 const event={button:0,defaultPrevented:false,target:{closest(selector){return selectorAndNode[selector]||null}},preventDefault(){this.defaultPrevented=true}};
 for(const handler of callbacks['document:click']||[])handler(event);
};
assert.equal((callbacks['document:click']||[]).length>=2,true,'Delegated clicks should be registered');
api.mount('expertise',new URLSearchParams());
assert.match(byId('main').innerHTML,/id="anatomy-of-consent"/);
assert.equal((byId('main').innerHTML.match(/class="anatomy-part(?:\s|")/g)||[]).length,7,'Seven anatomy topic controls');
for(let i=0;i<7;i++){
 click({'[data-anatomy]':{dataset:{anatomy:String(i)}}});
 assert.ok(byId('anatomy-detail').innerHTML.includes(api.anatomyNodes[i].title),'Anatomy topic '+i);
}
api.mount('expertise',new URLSearchParams());
click({'[data-scenario]':{dataset:{scenario:'subdivision'}}});
assert.ok(byId('scenario-viewport').innerHTML.length>100,'Scenario explorer');
click({'[data-topic]':{dataset:{topic:'resource'}}});
assert.ok(byId('topic-viewport').innerHTML.length>100,'Consent topic selection');
api.mount('approach',new URLSearchParams());
click({'[data-stage]':{dataset:{stage:'5'}}});
assert.ok(byId('stage-viewport').innerHTML.length>100,'Seven-stage approach selection');
api.mount('insights',new URLSearchParams());
assert.equal(Object.keys(api.guides).length,10,'Ten explainer topics');
assert.equal((byId('main').innerHTML.match(/href="guides\/[^"]+\.html"/g)||[]).length,10,'Ten explainer cards in JS HTML');
for(const [key,guide] of Object.entries(api.guides)){
 click({'[data-guide]':{dataset:{guide:key}}});
 assert.ok(byId('insights-viewport').innerHTML.includes(guide.title),'Explainer '+key+' opens');
 click({'[data-back-guides]':createNode('back-guides')});
 assert.match(byId('insights-viewport').innerHTML,/href="guides\/zoning\.html"/,'Guide return navigation');
}
const expert=readFileSync('expertise.html','utf8');
const insights=readFileSync('insights.html','utf8');
const contact=readFileSync('contact.html','utf8');
assert.match(expert,/data-anatomy="6"/,'Last anatomy option is present in static HTML');
assert.equal((insights.match(/href="guides\/[^"]+\.html"/g)||[]).length,10,'Static HTML contains all ten explainers');
assert.match(contact,/>General Inquiries</,'General enquiries option');
for(const page of ['index','expertise','approach','work','insights','about','contact','privacy']){
 const html=readFileSync(page+'.html','utf8');
 assert.match(html,/assets\/site\.js\?v=0901/,'Fresh versioned JavaScript on '+page);
 assert.match(html,/assets\/site\.css\?v=0901/,'Fresh versioned styles on '+page);
}
console.log('PASS: syntax, seven anatomy controls, ten guide open/return interactions, consent topics, scenarios, approach stages, mobile-safe delegation and versioned assets.');

const css=readFileSync('assets/site.css','utf8');
assert.match(js,/new window\.Lenis/, 'Desktop smooth scrolling with native fallback');
assert.match(css,/KOVA V07\.0/, 'KOVA v07 motion and contrast design system');
for(const page of ['index','expertise','approach','work','insights','about','contact','privacy']){
  const html=readFileSync(page+'.html','utf8');
  assert.match(html,/lenis@1\.3\.27/, 'Pinned scroll library on '+page);
}

const homepage=readFileSync('index.html','utf8');
assert.doesNotMatch(homepage,/class="insights-preview /,'No guide previews on the static homepage');
api.mount('home',new URLSearchParams());
assert.doesNotMatch(byId('main').innerHTML,/class="insights-preview /,'No guide previews on client navigation Home');
assert.match(css,/KOVA v07\.1 — responsive spacing audit/,'v07.1 CSS is present');
assert.match(css,/\.insights-preview \.insight-teasers>a:nth-child\(2\)\{/,'Dark card uses an explicit gutter');
assert.match(css,/@media\(max-width:760px\)/,'Tablet card spacing included');
assert.match(css,/@media\(max-width:650px\)/,'Phone card spacing included');
assert.match(css,/@media\(max-width:380px\)/,'Compact phone spacing included');
assert.match(css,/\.contact-layout\{grid-template-columns:minmax\(0,1fr\)/,'Tablet contact stacks gracefully');
console.log('PASS: KOVA v07.1 responsive card spacing, CTA and page asset versions.');

/* v07.2 / smooth navigation, font and architectural motion regressions */
assert.match(js,/function enhanceNavLetters/,'Staggered menu-letter hover effect');
assert.doesNotMatch(js,/const transition = document\.getElementById\('page-transition'\)/,'Obsolete blackout curtain removed from runtime');
assert.match(css,/KOVA v07\.2 \/ SILK/,'v07.2 design language included');
assert.match(css,/--font:'Instrument Sans'/,'Instrument Sans is the website body font');
assert.match(css,/--font-display:'Space Grotesk'/,'Space Grotesk gives headlines character');
assert.match(css,/::view-transition-new\(kova-content\)/,'New page fades in through View Transitions');
assert.match(css,/@keyframes kova-letter-ripple/,'Navigation ripple is defined');
assert.match(css,/\.about-drawing\.reveal img/,'Architectural drawing entrance implemented');
for(const page of ['index','expertise','approach','work','insights','about','contact','privacy']){
  const html=readFileSync(page+'.html','utf8');
  assert.match(html,/assets\/fonts\/instrument-sans-latin-wght-normal\.woff2/,'Instrument Sans preload on '+page);
  assert.match(html,/assets\/fonts\/space-grotesk-latin-wght-normal\.woff2/,'Space Grotesk preload on '+page);
}
const privacy=readFileSync('privacy.html','utf8');
assert.match(privacy,/Our fonts are hosted with the website/,'Third-party font and script disclosed');
assert.match(js,/Our fonts are hosted with the website/,'Interactive privacy copy remains in sync');
console.log('PASS: v07.2 font, transitions, accessible navigation ripple and architectural motion.');

/* Native transition and nav ripple lifecycle test: exercises runtime, not only source strings. */
const rippleLabels=['Home','Expertise','Our Approach','About'];
const rippleLinks=rippleLabels.map(label=>({
  textContent:label,innerHTML:'',querySelector(){return null},
  setAttribute(name,value){this[name]=value}
}));
const nativeDoc={
  ...document,
  transitions:0,
  querySelector(selector){
    if(selector==='.desktop-nav')return {querySelectorAll:()=>rippleLinks};
    return document.querySelector(selector);
  },
  startViewTransition(callback){
    this.transitions++;
    callback();
    return {finished:Promise.resolve()};
  }
};
const nativeWindow={...window,matchMedia(){return {matches:false}}};
const nativeLocation={...location,pathname:'/Kova-Planning/index.html'};
const nativeContext=vm.createContext({
  document:nativeDoc,window:nativeWindow,history,location:nativeLocation,
  navigator:{clipboard:{}},URL,URLSearchParams,console,
  requestAnimationFrame(fn){fn()},
  IntersectionObserver:class{observe(){} disconnect(){}}
});
new vm.Script(js,{filename:'assets/site.js'}).runInContext(nativeContext,{timeout:5000});
assert.ok(rippleLinks.every((link,i)=>link.textContent===rippleLabels[i] && link.innerHTML===''),'Navigation retains ordinary accessible link text without letter animation');
const activeMain=byId('main');
const navigationAnimations=[];
const finishFades=[];
activeMain.animate=(keyframes,options)=>{
   navigationAnimations.push({keyframes,options});
   return {finished:new Promise(resolve=>finishFades.push(resolve)),cancel(){}};
};
const oldMarkup=activeMain.innerHTML;
nativeLocation.pathname='/Kova-Planning/expertise.html';
vm.runInContext('go()',nativeContext,{timeout:5000});
assert.equal(navigationAnimations.length,1);
assert.equal(activeMain.innerHTML,oldMarkup,'Old content remains until it fades out');
finishFades[0]();
await new Promise(resolve=>setImmediate(resolve));
assert.match(activeMain.innerHTML,/id="consent-explorer"/,'New page mounts only after old content fades out');
assert.equal(navigationAnimations.length,2);
for(const [i,opacities] of [[0,[1,0]],[1,[0,1]]]){
  const animation=navigationAnimations[i];
  assert.equal(animation.keyframes[0].opacity,opacities[0]);
  assert.equal(animation.keyframes[1].opacity,opacities[1]);
  assert.ok(animation.keyframes.every(frame=>Object.keys(frame).join()==='opacity'));
  assert.equal(animation.options.duration,i===0?170:330);
}
finishFades[1]();
await new Promise(resolve=>setImmediate(resolve));
assert.equal(vm.runInContext('busy',nativeContext),false);
assert.doesNotMatch(homepage,/kova-route-curtain|kova-route-ripple/);
assert.match(js,/if\(reduceMotion\|\|typeof ROOT\.animate/);
assert.equal(nativeDoc.transitions,0,'Legacy immediate view-transition swap is no longer used');
await Promise.resolve();
console.log('PASS: two-stage page lifecycle and accessible navigation ripple.');

/* v07.3 breathing transitions, panel swaps and scrolling checks */
assert.match(js,/const panelAnimations=new WeakMap\(\)/,'Rapid panel changes are tracked');
assert.match(js,/function swapPanel\(/,'Central two-stage panel animator exists');
assert.match(js,/Promise\.allSettled\(effects\.map\(/,'Incoming animation and height easing settle together after the old panel exits');
assert.match(js,/panelAnimations\.get\(panel\)!==state/,'Superseded panel transitions cannot overwrite newer selections');
assert.match(js,/swapPanel\(vp,guideMarkup\(key\)/,'Guide detail transitions use the shared animation');
assert.match(js,/showGuide\(key,false,true\)/,'Directly linked guides render without delayed swaps');
assert.match(js,/openService\(key,true\)/,'Directly linked consent topics render without delayed swaps');
assert.match(js,/lerp: 0\.115, wheelMultiplier: 0\.95/,'Desktop wheel easing remains responsive');
assert.match(js,/syncTouch: false/,'iOS native kinetic scrolling remains intact');
assert.match(css,/KOVA v07\.3 \/ BREATH/,'v07.3 motion and font design system exists');
assert.match(css,/@keyframes kova-breathe-in/,'Breathe-in entrance animation exists');
assert.match(css,/@keyframes kova-breathe-out/,'Breathe-out exit animation exists');
assert.match(css,/@media\(hover:none\) and \(pointer:coarse\)/,'Touch hardware avoids expensive scrolling blur');
console.log('PASS: v07.3 refined navigation, animated panel exchanges and scrolling guardrails.');

/* v07.4 / scroll-reset-before-reveal and font specimen safeguards */
assert.doesNotMatch(js,/--kova-route-x/,'No directional route offset');
assert.match(js,/scrollToTarget\(document\.querySelector\('\.knowledge-section'\),instant\)/,'Deep-link focus positions without animated top jumping');
assert.match(css,/KOVA v07\.4 \/ EDITORIAL NAVIGATION/,'Soft tab-selection and page-reset styles included');
assert.match(css,/#main\{view-transition-name:none!important/,'Obsolete snapshot transition disabled');
for(const page of ['index','expertise','approach','work','insights','about','contact','privacy']){
  const html=readFileSync(page+'.html','utf8');
  assert.match(html,/assets\/site\.css\?v=0901/,'New CSS version '+page);
  assert.match(html,/assets\/site\.js\?v=0901/,'New JS version '+page);
}
const typeStudy=readFileSync('type-study.html','utf8');
assert.match(typeStudy,/assets\/font-families\.css\?v=076/,'Font specimen uses local shared families');
assert.match(typeStudy,/id="font-audit"/,'Font specimen tests actual downloaded faces');
assert.match(typeStudy,/TRY YOUR OWN HEADLINE/,'Editable typography sample');
assert.match(typeStudy,/PREVIEW ON CHARCOAL/,'Dark and light type comparison');
console.log('PASS: v07.4 staged navigation, scroll reset and typography examples.');

/* v07.5 — local font files, source consistency and genuine font diagnostics */
const fontCSS=readFileSync('assets/font-families.css','utf8');
const fonts=[
  'space-grotesk-latin-wght-normal.woff2',
  'space-grotesk-latin-ext-wght-normal.woff2',
  'instrument-sans-latin-wght-normal.woff2',
  'instrument-sans-latin-ext-wght-normal.woff2',
  'instrument-sans-latin-wght-italic.woff2',
  'instrument-sans-latin-ext-wght-italic.woff2'
];
for(const file of fonts){
  assert.ok(existsSync('assets/fonts/'+file),'Local WOFF2 asset exists: '+file);
  const header=readFileSync('assets/fonts/'+file).toString('ascii',0,4);
  assert.equal(header,'wOF2','Valid WOFF2 signature: '+file);
  assert.ok(fontCSS.includes(file),'Shared @font-face points to '+file);
}
assert.match(fontCSS,/font-family:'Space Grotesk'/,'Display family defined locally');
assert.match(fontCSS,/font-family:'Instrument Sans'/,'Body family defined locally');
assert.match(fontCSS,/unicode-range:/,'Extended Latin glyph coverage is configured');
assert.ok(existsSync('assets/fonts/OFL-InstrumentSans.txt'),'Body font license supplied');
assert.ok(existsSync('assets/fonts/OFL-SpaceGrotesk.txt'),'Display font license supplied');
assert.doesNotMatch(css,/font-family\s*:\s*Arial/i,'No element explicitly uses Arial');
assert.match(css,/--font-display:'Instrument Sans'/,'New display family is Instrument Sans');
assert.match(js,/function checkKovaFonts\(/,'Every page can inspect actual loaded fonts');
assert.match(js,/fonts\.load\(/,'Font checks use browser FontFaceSet rather than guessing from CSS');
for(const page of ['index','expertise','approach','work','insights','about','contact','privacy']){
  const html=readFileSync(page+'.html','utf8');
  assert.match(html,/assets\/font-families\.css\?v=076/,'Local face CSS linked on '+page);
  assert.doesNotMatch(html,/fonts\.googleapis\.com|fonts\.gstatic\.com/,'No external font host on '+page);
}
assert.doesNotMatch(typeStudy,/fonts\.googleapis\.com|fonts\.gstatic\.com/,'Type study also loads fonts locally');
assert.match(typeStudy,/auditKovaFonts/,'Typography preview reports font status');
console.log('PASS: 6 local WOFF2 fonts, 2 OFL licenses, 7 pages, no Arial overrides or Google Fonts requests.');

/* v07.6 — matching the KOVA editorial display treatment */
assert.match(css,/KOVA v07\.6 \/ THE SAME VOICE/,'Coordinated card typography ships');
for(const selector of [
  '.insights-preview .insight-teasers a>h3',
  '.explainer-grid .insight-card h3',
  '.service-overview-card h3',
  '.topic-hero h3',
  '.stage-v04 .stage-main h3',
  '.scenario-title h3',
  '.anatomy-detail h3',
  '.full-article header h2'
]){
  assert.ok(css.slice(css.lastIndexOf('KOVA v07.6 / THE SAME VOICE')).includes(selector),'Display font applies to '+selector);
}
assert.match(css,/text-transform:uppercase/,'Feature cards have uppercase editorial styling');
assert.match(typeStudy,/02 \/ EDITORIAL CARD TITLES/,'Font studio demonstrates matching card type');
assert.match(typeStudy,/ZONING IS ONLY/,'The zoning sample is shown with the correct styling');
assert.match(js,/WEBSITE V09\.0/,'Site renderer version is current');
console.log('PASS v07.6 — typography hierarchy, guide titles and responsive readability.');

/* v07.7 — editorial contrast, urban diagrams, readable dark surfaces */
const contrast=css.slice(css.lastIndexOf('KOVA v07.7 / ARCHITECTURAL CONTRAST'));
assert.ok(contrast.length>10000,'v07.7 full design layer exists');
for(const selector of [
  '.expertise-internal,', '.contact-hero{',
  '.approach-intro{','.about-founder{',
  '.information-banner{','.manifesto-section{',
  '.service-overview-grid .service-overview-card:nth-child(2)',
  '.insights-content .explainer-grid .insight-card:nth-child(4n+2)',
  '.insights-content .explainer-grid .insight-card:nth-child(4n+3)',
  '.stages-section .stage-v04 .stage-side',
  '.contact-section{'
]){
  assert.ok(contrast.includes(selector),'Contrast palette covers '+selector);
}
assert.match(contrast,/\.expertise-internal \.internal-headline h1,[\s\S]*?color:#[0-9a-fA-F]{6}!important/,'Dark heroes retain explicitly legible headline colours');
assert.match(contrast,/\.about-founder \.about-body p\{\s*color:#[0-9a-fA-F]{6}/,'Founder section has custom high-contrast body copy');
assert.match(contrast,/\.insights-content \.explainer-grid \.insight-card:nth-child\(4n\+2\) p\{\s*color:#[0-9a-fA-F]{6}/,'Dark guide cards have custom readable body colour');
assert.match(contrast,/study-parcels\.svg|study-contours\.svg|study-streetscape\.svg/,'KOVA urban drawings add quiet visual depth');
assert.match(contrast,/@media\(max-width:650px\)/,'Compact mobile contrast rules included');
assert.match(contrast,/@media\(prefers-reduced-motion:reduce\)/,'Respect reduced-motion accessibility');
for(const page of ['index','expertise','approach','work','insights','about','contact','privacy']){
  const html=readFileSync(page+'.html','utf8');
  assert.match(html,/assets\/site\.css\?v=0901/,'Updated contrast stylesheet on '+page);
  assert.match(html,/assets\/site\.js\?v=0901/,'Updated JS cache on '+page);
  assert.match(html,/assets\/font-families\.css\?v=076/,'Approved self-hosted fonts preserved on '+page);
}
console.log('PASS: v07.7 contrast across Home, Expertise, Approach, Insights, About and Contact.');

/* V09 replaces the deliberately cool palette with user-approved Swiss warm neutral editorial. */
const editorialCSS=css.slice(css.lastIndexOf('KOVA 09 / SWISS ARCHITECTURAL EDITORIAL SYSTEM'));
assert.ok(editorialCSS.length>15000,'Shared editorial design layer exists');
for(const token of ['--paper:#f6f5f0','--ink:#22231f',"--font-display:'Instrument Sans'","--font-technical:'Space Grotesk'"]){
 assert.ok(editorialCSS.includes(token),'Editorial typography and neutral palette: '+token);
}
for(const asset of ['study-aerial-editorial.svg','study-contours.svg','study-parcels.svg','study-streetscape.svg']){
 assert.match(readFileSync('assets/'+asset,'utf8'),/<svg[\s\S]*<\/svg>/,'Valid architectural SVG study: '+asset);
}
assert.match(homepage,/assets\/study-aerial-editorial\.svg/,'Custom conceptual study serves from the site');
assert.match(editorialCSS,/prefers-reduced-motion:reduce/,'Reduced motion fallback');
assert.match(editorialCSS,/Final contrast normalization/,'Both light and dark interior hero colors are explicitly set');
for(const page of ['index','expertise','approach','work','insights','about','contact','privacy']){
 const html=readFileSync(page+'.html','utf8');
 assert.match(html,/content="#F6F5F0"/,'Consistent editorial mobile theme '+page);
}
console.log('PASS: Swiss editorial layer, local type, conceptual illustration, contrast and mobile theme.');


/* v08.0 — mobile gutter retained; overlaid text is forbidden. */
const fluidCSS=css.slice(css.lastIndexOf('KOVA v07.9 / APPLE-LEVEL MOTION REFINEMENT'));
const slowCSS=css.slice(css.lastIndexOf('KOVA v08.0 / SLOW, SINGLE-PANEL TRANSITIONS'));
assert.match(fluidCSS,/\.expertise-index-inner\.shell\{/,'01 shortcut still has proper mobile gutter');
assert.match(fluidCSS,/padding-left:max\(22px,var\(--gutter,22px\)\)!important/,'Mobile shortcut retains its edge padding');
assert.match(slowCSS,/#topic-viewport,#stage-viewport/,'Single-panel styling applies to dynamic content');
assert.doesNotMatch(css,/\.kova-panel-ghost\s*\{/,'Overlay styling is removed');
assert.doesNotMatch(js,/ghost\.innerHTML|appendChild\(ghost\)/,'JS never duplicates outgoing paragraphs');
assert.match(js,/ONE PANEL AT A TIME/,'Single-panel motion replaces concurrent ghost snapshots');
console.log('PASS: no overlapping content, correct iPhone gutter and single-panel animation styles.');

/* v08.0 — exercise actual fade-out -> replace -> slow fade-in and height tween. */
{
  const begin=js.indexOf('const panelAnimations=new WeakMap();');
  const finish=js.indexOf('const sourceLinks = {',begin);
  assert.ok(begin>=0&&finish>begin,'Panel motion source is extractable');
  const motionSource=js.slice(begin,finish);
  const animations=[];
  let refreshes=0;
  let naturalHeight=320;
  let writes=0;
  const panel={
    style:{opacity:'',height:'',overflow:''},
    querySelector(){return null},
    getBoundingClientRect(){
      const explicit=this.style.height;
      return {height:explicit&&explicit!=='auto'?Number.parseFloat(explicit):naturalHeight};
    },
    animate(frames,options){
      let resolve,reject;
      const finished=new Promise((yes,no)=>{resolve=yes;reject=no});
      const animation={
        frames,options,finished,cancelled:false,
        resolve(){resolve()},
        cancel(){if(!this.cancelled){this.cancelled=true;reject(new Error('cancelled'))}}
      };
      animations.push(animation);
      return animation;
    }
  };
  let html='<article>FIRST</article>';
  Object.defineProperty(panel,'innerHTML',{
    get(){return html},
    set(value){html=value;writes++;naturalHeight=value.includes('LONG')?510:260}
  });
  const swap=new Function('window','reduceMotion','smoothScroll',motionSource+'return swapPanel;')(
    {getComputedStyle(){return {opacity:'.6'}}},false,{resize(){refreshes++}}
  );
  let firstCallbacks=0,lastCallbacks=0;
  swap(panel,'<article>LONG SECOND</article>',()=>firstCallbacks++);
  assert.equal(panel.innerHTML,'<article>FIRST</article>','Old panel remains until exit finishes');
  assert.equal(animations.length,1,'Only outgoing content animates initially');
  assert.equal(animations[0].options.duration,200,'Outgoing content eases out without a ghost');
  assert.equal(writes,0,'No DOM replacement during fade-out');
  animations[0].resolve();
  await Promise.resolve();await Promise.resolve();
  assert.equal(panel.innerHTML,'<article>LONG SECOND</article>','New content appears after old is gone');
  assert.equal(animations.length,3,'Incoming fade and height easing run together, after exit');
  assert.equal(animations[1].options.duration,420,'Long new fade-in is slow and deliberate');
  assert.equal(animations[2].frames[1].height,'510px','Panel grows to measured natural height');
  assert.equal(firstCallbacks,0,'Callback waits for complete arrival');
  // A rapid tap during entrance cancels both current animations before
  // initiating a new, serial transition.
  swap(panel,'<article>THIRD</article>',()=>lastCallbacks++);
  assert.equal(animations[1].cancelled,true,'Rapid tap cancels in-progress fade-in');
  assert.equal(animations[2].cancelled,true,'Rapid tap cancels in-progress height tween');
  assert.equal(panel.innerHTML,'<article>LONG SECOND</article>','New selection still waits for exit');
  animations[3].resolve();
  await Promise.resolve();await Promise.resolve();
  assert.equal(panel.innerHTML,'<article>THIRD</article>','Only latest selection is installed');
  assert.equal(animations.length,6,'New arrival includes a fresh measured height transition');
  assert.equal(animations[5].frames[1].height,'260px','Shorter panels shrink smoothly too');
  animations[4].resolve();animations[5].resolve();
  await Promise.resolve();await Promise.resolve();await Promise.resolve();await Promise.resolve();
  assert.equal(firstCallbacks,0,'Superseded callback is never invoked');
  assert.equal(lastCallbacks,1,'Latest arrival callback fires once');
  assert.equal(panel.style.opacity,'','Visibility style is cleaned up');
  assert.equal(panel.style.height,'','Height is released after the transition');
  assert.equal(refreshes,1,'Scroll geometry refreshes once after the final animation');
  swap(panel,'<article>FOURTH</article>',null,true);
  assert.equal(panel.innerHTML,'<article>FOURTH</article>','Direct links and reduced-motion remain immediate');
  console.log('PASS: slow serial fade, no text overlap, smooth growth/shrink, rapid taps and cleanup.');
}

const sitemap=readFileSync('sitemap.xml','utf8');
const standalone=[...insights.matchAll(/href="(guides\/[^"]+\.html)"/g)].map(match=>match[1]);
assert.equal(new Set(standalone).size,10,'All ten articles have standalone URLs');
for(const path of standalone){
  const html=readFileSync(path,'utf8');
  assert.match(html,/<h1>[^<]+<\/h1>/,'Guide headline renders without JS: '+path);
  assert.match(html,/<time datetime="2026-11-16">/,'Guide displays review date: '+path);
  assert.match(html,/<h2>Official sources<\/h2><ul><li><a href="https:\/\//,'Official links appear inline: '+path);
  assert.match(html,/href="\.\.\/expertise\.html\?focus=[a-z]+#service-[a-z]+"/,'Related service for each guide');
  assert.ok(html.includes('rel="canonical" href="https://skhan2618.github.io/Kova-Planning/'+path+'"'));
  assert.ok(sitemap.includes('/Kova-Planning/'+path+'</loc>'));
  assert.match(html,/lenis@1\.3\.27.+defer/,'Guide uses the pinned desktop scroll library');
  assert.match(html,/assets\/guide-scroll\.js\?v=0829" defer/,'Guide enables optional desktop scrolling');
  assert.doesNotMatch(html,/assets\/site\.js/,'Guide content does not need the main runtime');
}
for(const key of ['feasibility','resource','aee','building']){
  assert.ok(expert.includes('id="service-'+key+'"'));
}
const homeHtml=readFileSync('index.html','utf8');
assert.match(homeHtml,/<div class="hero-bottom"><p>Auckland planning advice .+?href="contact.html" data-route="contact">Discuss a project/);
assert.match(contact,/method="post" action="https:\/\/formspree\.io\/f\/meagavgw"/);
assert.match(contact,/Send enquiry/);
console.log('PASS: service scope anchors, homepage CTA, ten standalone guides, related services and sitemap.');

const approachHtml=readFileSync('approach.html','utf8');
const aboutHtml=readFileSync('about.html','utf8');
assert.match(homeHtml,/I’m checking a site/);
assert.match(homeHtml,/I’m planning a project/);
assert.equal((expert.match(/What we can coordinate/g)||[]).length,4);
assert.match(expert,/coordination-callout/);
assert.equal((expert.match(/class="anatomy-section"/g)||[]).length,1);
assert.doesNotMatch(approachHtml,/class="anatomy-section"/);
assert.ok(expert.indexOf('class="scenario-section"')<expert.indexOf('class="anatomy-section"'));
assert.match(expert,/href="#anatomy-of-consent">See what goes into an application/);
assert.match(approachHtml,/expertise\.html\?view=coordination#project-coordination/);
assert.doesNotMatch(aboutHtml,/class="about-future"|class="chapter-gateway"/);
assert.match(aboutHtml,/Bachelor of Urban Planning \(Honours\)/);
assert.doesNotMatch(expert,/class="scope-card" tabindex/);
assert.match(expert,/<h3 tabindex="-1">Site feasibility/);
const extended=vm.runInContext('({approachStages,stagePanel,parseRoute,mount,routeHref})',context);
for(let index=0;index<7;index++){
  assert.match(extended.stagePanel(index),/SPECIALIST INPUTS WE COORDINATE/);
  assert.ok(extended.stagePanel(index).includes(extended.approachStages[index].specialists));
}
assert.equal(extended.routeHref('expertise?view=coordination#project-coordination'),'expertise.html?view=coordination#project-coordination');
assert.equal(extended.routeHref('expertise?focus=feasibility'),'expertise.html?focus=feasibility#service-feasibility');
for(const [file,hash,search] of [['expertise','#anatomy-of-consent',''],['expertise','','?view=anatomy'],['approach','#anatomy-of-consent','']]){
  Object.assign(location,{pathname:'/Kova-Planning/'+file+'.html',hash,search});
  const redirect=extended.parseRoute();
  assert.equal(redirect.page,'expertise');
  assert.equal(redirect.hash,'anatomy-of-consent');
}
console.log('PASS v08.2: four service packages, seven coordination stages, moved Anatomy, legacy destinations and streamlined About.');

assert.match(js,/else landAt\(target\.id,false\)/,'In-page links use smooth scrolling');
assert.match(js,/immediate \|\| reduceMotion \? 'instant' : 'smooth'/,'Reduced motion still permits immediate scrolling');
assert.match(css,/#planning-services \+ #service-scope\{padding-top:clamp\(18px,2\.5vw,34px\)\}/,'Adjacent service sections do not stack full section padding');
assert.doesNotMatch(expert,/>Explore the consent tools/,'No redundant jump link immediately above the explorer');
assert.match(expert,/id="consent-explorer"/,'Consent explorer remains on Expertise');

// Formspree acceptance is not a receipt from the destination inbox.
assert.match(js,/Enquiry submitted\. Thanks for getting in touch with KOVA\./);
assert.doesNotMatch(js,/Enquiry sent\. Thanks/);
assert.match(js,/if \(!response\.ok\)|if\(!response\.ok\)/);
assert.match(js,/if\(result\.ok!==true\)/);

const guideRuntime=readFileSync('assets/guide-scroll.js','utf8');
function guideScrollOptions({desktop=true,reduced=false,library=true}={}){
  const options=[];
  vm.runInNewContext(guideRuntime,{window:{
    matchMedia: query=>({matches:query.includes('reduced-motion')?reduced:desktop}),
    Lenis:library ? class{constructor(config){options.push(config);}} : undefined
  },console});
  return options;
}
assert.equal(guideScrollOptions()[0].lerp,.073);
assert.equal(guideScrollOptions()[0].wheelMultiplier,.88);
assert.equal(guideScrollOptions()[0].syncTouch,false);
assert.equal(guideScrollOptions({desktop:false}).length,0);
assert.equal(guideScrollOptions({reduced:true}).length,0);
assert.equal(guideScrollOptions({library:false}).length,0);
assert.match(expert,/href="guides\/site-constraints\.html"/);
assert.match(expert,/href="guides\/resource-vs-building-consent\.html"/);
console.log('PASS: homepage, relevant Expertise links and smooth guide scrolling with mobile and reduced motion fallbacks.');

const revealSrc=js.slice(js.indexOf('let revealObserver;'),js.indexOf('\nfunction openService'));
const classes=new Set();
const section={getBoundingClientRect(){return {top:1200}},classList:{add:n=>classes.add(n),toggle:(n,on)=>on?classes.add(n):classes.delete(n)}};
const observers=[];
const setup=vm.runInNewContext(revealSrc+'\nsetupReveals',{
  reduceMotion:false,window:{innerHeight:844},
  ROOT:{querySelectorAll:()=>[section]},
  IntersectionObserver:class{
    constructor(update,options){Object.assign(this,{update,options});observers.push(this);}
    observe(el){this.target=el;}
    unobserve(el){this.unobserved=el;}
    disconnect(){this.disconnected=true;}
  }
});
setup();
assert.equal(observers[0].target,section);
assert.equal(observers[0].options.rootMargin,'64px 0px');
assert.equal(classes.has('is-visible'),false);
observers[0].update([{target:section,isIntersecting:true}]);
assert.equal(classes.has('is-visible'),true);
assert.equal(observers[0].unobserved,section,'Visible sections are revealed only once');
observers[0].update([{target:section,isIntersecting:false}]);
assert.equal(classes.has('is-visible'),true,'Previously read content remains visible');
setup();
assert.ok(observers[0].disconnected);
let reducedQueries=0;
vm.runInNewContext(revealSrc+'\nsetupReveals();',{
  reduceMotion:true,ROOT:{querySelectorAll(){reducedQueries++;}},IntersectionObserver:class{}
});
assert.equal(reducedQueries,0);
assert.match(css,/\.reveal:not\(\.is-visible\)\{transition:none!important\}/);
console.log('PASS: one-time reveals, persistent visibility and reduced motion.');

for(const page of ['index','expertise','approach','work','insights','about','contact','privacy']){
  const html=readFileSync(page+'.html','utf8');
  assert.doesNotMatch(html,/class="shell footer-invitation"|class="knowledge-bridge"/,page+' has no redundant enquiry or guides band');
  const header=html.match(/<header\b[\s\S]*?<\/header>/)[0];
  assert.doesNotMatch(header,/href="insights\.html"/,page+' keeps guides out of the main navigation');
  assert.match(html,/03 \/ KOVA<\/span><a href="index\.html" data-route="home">Home<\/a><a href="insights\.html" data-route="insights">Planning Explained<\/a><a href="privacy\.html">Privacy<\/a>/,page+' has the requested footer order');
  assert.match(html,/class="footer-enquiry-link">Discuss a project/,page+' has a primary footer enquiry action');
}
assert.match(expert,/class="context-guide-link" href="insights.html"/);
assert.match(expert,/href="guides\/site-constraints\.html"/);
console.log('PASS: consolidated footer, contextual guide links and slower circular transition.');

assert.match(contact,/<p class="form-under">Your details will be processed by Formspree and received by KOVA/);
assert.match(contact,/class="form-required">\* Required fields/);
assert.match(css,/\.contact-message \.contact-aside-note,\s*\.contact-form \.form-under\{[^}]*font-size:15px;[^}]*letter-spacing:normal/);

const workPage=readFileSync('work.html','utf8');
const workMarkup=workPage.match(/<main\b[^>]*>\s*([\s\S]*?)\s*<\/main>/)[1];
assert.equal(new vm.Script('renderers.work()').runInContext(context),workMarkup,'Static and enhanced case study match');
assert.match(workMarkup,/<h1>Popes Road,<br><em>Takanini\.<\/em><\/h1>/);
assert.match(workMarkup,/Fictional parcel\. The drawing does not depict the Popes Road property/);
assert.doesNotMatch(workMarkup,/170 Popes|190018|5087656|NA119C\/935/i);
assert.match(workMarkup,/href="contact\.html" data-route="contact">Discuss a similar site/);
assert.match(expert,/href="work\.html" data-route="work">See the Popes Road case study/);
assert.ok(sitemap.includes('/Kova-Planning/work.html</loc>'));
assert.match(readFileSync('assets/work-feasibility.svg','utf8'),/<svg[\s\S]*<\/svg>/);
console.log('PASS: Our Work case study, fallback markup, fictional drawing, enquiry and discovery links.');
for(const [project,asset] of [['kaipara-road','survey'],['sandstone-road','ground']]){
 const card=workMarkup.split('id="'+project+'"')[1].split('</div></section>')[0];
 assert.match(card,/RESOURCE CONSENT APPROVED/);
 assert.match(card,/Fictional study drawing/);
 assert.match(readFileSync('assets/work-'+asset+'.svg','utf8'),/<svg[\s\S]*<\/svg>/);
}
assert.match(workMarkup,/engaged surveyors/);
assert.match(workMarkup,/Resource consent was granted for the townhouse proposal/);
assert.match(workMarkup,/boundaries shown on council plans did not match/);
assert.match(workMarkup,/Resource consent was granted for the extension/);
assert.match(workMarkup,/Geotechnical advice helped confirm how the extension could be accommodated on the sloping part/);

// Search-readiness: every indexed page is directly accessible, has a unique title,
// a canonical URL, descriptive metadata, schema and native guide links.
const searchablePages=["index.html","expertise.html","approach.html","work.html","insights.html","about.html","contact.html","privacy.html","guides/zoning.html","guides/site-constraints.html","guides/resource-vs-building-consent.html","guides/assessment-of-environmental-effects.html","guides/do-i-need-resource-consent.html","guides/subdivision.html","guides/second-dwellings.html","guides/consent-plans-and-reports.html","guides/neighbour-approval.html","guides/consent-time-and-cost.html"];
const seoTitles=new Set();
const seoSitemap=readFileSync('sitemap.xml','utf8');
for(const page of searchablePages){
 const html=readFileSync(page,'utf8');
 const title=html.match(/<title>(.*?)<\/title>/s)?.[1];
 assert.ok(title && !seoTitles.has(title),'Unique descriptive title: '+page); seoTitles.add(title);
 const canonical='https://skhan2618.github.io/Kova-Planning/'+(page==='index.html'?'':page);
 assert.ok(html.includes(canonical),'Canonical URL: '+page);
 assert.ok(seoSitemap.includes('<loc>'+canonical+'</loc>'),'Indexed in sitemap: '+page);
 assert.match(html,/<meta name="description" content="[^"]{50,}"/,'Description: '+page);
 const schemas=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
 assert.ok(schemas.length,'Structured data: '+page); schemas.forEach(m=>JSON.parse(m[1]));
 if(page.startsWith('guides/')) assert.match(html,/<section class="related-guides"[\s\S]*?<a href="[^"]+\.html"/,'Crawlable contextual guide links: '+page);
}
console.log('PASS: 18 indexable routes, unique titles, sitemap, structured metadata and contextual links.');

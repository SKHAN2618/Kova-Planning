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
 assert.match(html,/assets\/site\.js\?v=1200/,'Fresh versioned JavaScript on '+page);
 assert.match(html,/assets\/site\.css\?v=1200/,'Fresh versioned styles on '+page);
}
console.log('PASS: syntax, seven anatomy controls, ten guide open/return interactions, consent topics, scenarios, approach stages, mobile-safe delegation and versioned assets.');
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
  assert.equal(animation.options.duration,i===0?130:270);
}
finishFades[1]();
await new Promise(resolve=>setImmediate(resolve));
assert.equal(vm.runInContext('busy',nativeContext),false);
assert.doesNotMatch(readFileSync('index.html','utf8'),/kova-route-curtain|kova-route-ripple/);
assert.match(js,/if\(reduceMotion\|\|typeof ROOT\.animate/);
assert.equal(nativeDoc.transitions,0,'Legacy immediate view-transition swap is no longer used');
await Promise.resolve();
console.log('PASS: two-stage page lifecycle and accessible navigation ripple.');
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
  assert.match(html,/assets\/guide-scroll\.js\?v=0829" defer/,'Guide enables optional desktop scrolling');
  assert.doesNotMatch(html,/assets\/site\.js/,'Guide content does not need the main runtime');
}
for(const key of ['feasibility','resource','aee','building']){
  assert.ok(expert.includes('id="service-'+key+'"'));
}
const homeHtml=readFileSync('index.html','utf8');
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
// Formspree acceptance is not a receipt from the destination inbox.
assert.match(js,/Enquiry submitted\. Thanks for getting in touch with KOVA\./);
assert.doesNotMatch(js,/Enquiry sent\. Thanks/);
assert.match(js,/if \(!response\.ok\)|if\(!response\.ok\)/);
assert.match(js,/if\(result\.ok!==true\)/);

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

const workPage=readFileSync('work.html','utf8');
const workMarkup=workPage.match(/<main\b[^>]*>\s*([\s\S]*?)\s*<\/main>/)[1];
assert.equal(new vm.Script('renderers.work()').runInContext(context),workMarkup,'Static and enhanced case study match');
assert.match(workMarkup,/<h2>Popes Road,<br><em>Takanini\.<\/em><\/h2>/);
assert.match(workMarkup,/GENERAL METHOD STUDY/);
assert.doesNotMatch(workMarkup,/170 Popes|190018|5087656|NA119C\/935/i);
assert.match(workMarkup,/href="contact\.html" data-route="contact">Discuss a similar site/);
assert.match(expert,/href="work\.html" data-route="work">See the Popes Road case study/);
assert.ok(sitemap.includes('/Kova-Planning/work.html</loc>'));
assert.match(readFileSync('assets/work-feasibility.svg','utf8'),/<svg[\s\S]*<\/svg>/);
console.log('PASS: Our Work case study, fallback markup, fictional drawing, enquiry and discovery links.');
for(const [project,asset] of [['kaipara-road','survey'],['sandstone-road','ground']]){
 const card=workMarkup.split('id="'+project+'"')[1].split('</div></section>')[0];
 assert.match(card,/RESOURCE CONSENT APPROVED/);
 assert.match(card,/GENERAL METHOD STUDY/);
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
// Design sweep: parity between server-rendered content and enhanced navigation,
// direct navigation to all useful content, native fallbacks, and no third-party trackers.
const css=readFileSync('assets/site.css','utf8');
assert.match(css,/KOVA \/ MONOCHROME STUDIO/);
assert.match(css,/prefers-reduced-motion:reduce/);
assert.match(css,/max-width:640px/);
assert.match(css,/kova-opening-out/);
assert.match(css,/gateway-grid/);
assert.match(homeHtml,/class="home-gateway"/);
assert.match(homeHtml,/assets\/urban-context\.svg/);
assert.match(homeHtml,/assets\/built-context\.svg/);
assert.match(homeHtml,/Planning methodology studies/);
assert.match(homeHtml,/class="home-work/);
assert.match(homeHtml,/class="home-journal"/);
for(const page of ['home','expertise','approach','work','insights','about','contact','privacy']){
 const p=page==='home'?'index':page;
 const html=readFileSync(p+'.html','utf8');
 const markup=html.match(/<main\b[^>]*>\s*([\s\S]*?)\s*<\/main>/)[1];
 assert.equal(vm.runInContext('renderers.'+page+'()',context),markup,'Static and navigated page parity: '+page);
 assert.equal((markup.match(/<h1\b/g)||[]).length,1,'One primary heading: '+page);
 assert.match(html,/href="insights.html" data-route="insights">Planning guides/);
 assert.doesNotMatch(html,/unpkg.com|fonts.googleapis.com/);
 assert.match(html,/rel="canonical"/);
}
assert.match(contact,/<select name="service" id="service-native" aria-labelledby="service-label" required>/,'Required native service selector survives if scripts fail');
assert.match(contact,/class="form-under"/);
assert.match(contact,/Read our privacy policy/);
assert.match(readFileSync('privacy.html','utf8'),/Our fonts are hosted with the website/);
console.log('PASS: new art direction, accessible navigation, persistent content, page parity, native form fallback and no remote fonts/scripts.');

assert.match(expert,/class="editorial-module"/);
assert.match(expert,/class="anatomy-map"/);
assert.match(expert,/fill="none" stroke="#222"/);
assert.match(insights,/class="guide-library"/);
console.log('PASS: editorial tools and annotated planning drawing.');

assert.match(readFileSync("assets/font-families.css","utf8"),/Hanken Grotesk/);
assert.ok(existsSync("assets/fonts/hanken-grotesk-variable.woff"));
assert.ok(existsSync("assets/fonts/OFL-hanken-grotesk.txt"));
console.log("PASS: self-hosted Hanken Grotesk and OFL licence.");

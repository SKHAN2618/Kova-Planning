/* KOVA PLANNING CO. / WEBSITE V11.1
 * Brand assets: supplied official KOVA vector artwork, unmodified.
 * No site analytics. Form enquiries are processed by Formspree. Native scrolling and reduced-motion support. Content is maintained for KOVA editorial review.
 */
'use strict';
const ROOT = document.getElementById('main');
const menuBtn = document.getElementById('menu-button');
const mobileMenu = document.getElementById('mobile-drawer');
const lineArrow = '<svg class="kova-line-arrow" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M7 25L25 7M10 7h15v15"/></svg>';
const pages = ['home','expertise','approach','work','insights','about','contact','privacy'];
const routeFile = name => name==='home' ? 'index.html' : `${name}.html`;
const routeHref = input => {
  const [route,hash=''] = input.split('#');
  const [name,query=''] = route.split('?');
  const focus = new URLSearchParams(query).get('focus');
  const anchor = hash || (name==='expertise'&&focus ? 'service-'+focus : '');
  return routeFile(name)+(query?'?'+query:'')+(anchor?'#'+anchor:'');
};
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let currentPage = '', busy = false, guideOpen = null, queuedRoute = null;

// Desktop-only scroll easing; touch devices and reduced-motion settings stay native.
const smoothScroll = (() => {
  if (reduceMotion || !window.matchMedia('(min-width: 901px) and (pointer: fine)').matches || typeof window.Lenis !== 'function') return null;
  try {
    return new window.Lenis({
      autoRaf: true, lerp: 0.115, wheelMultiplier: 0.95, smoothWheel: true, syncTouch: false,
      anchors: false, allowNestedScroll: true, stopInertiaOnNavigate: true,
      prevent: node => !!node.closest?.('[data-lenis-prevent], .enquiry-dialog, .mobile-drawer, .kova-select-menu')
    });
  } catch (error) { console.warn('KOVA: native scrolling enabled.', error); return null; }
})();
const scrollToTarget = (node, immediate = false) => {
  if (!node) return;
  if (smoothScroll && !immediate) smoothScroll.scrollTo(node, {immediate, duration: 0.82, offset: -(window.innerWidth < 761 ? 76 : 96), easing:t=>1-Math.pow(1-t,4), force:immediate});
  else node.scrollIntoView({behavior: immediate || reduceMotion ? 'instant' : 'smooth', block:'start'});
};
const scrollToTop = (immediate = false) => {
  if (smoothScroll && !immediate) smoothScroll.scrollTo(0, {immediate, duration:0.78, easing:t=>1-Math.pow(1-t,4), force:true});
  else window.scrollTo({top:0,behavior: immediate || reduceMotion ? 'instant' : 'smooth'});
};


/* KOVA v08.0 / ONE PANEL AT A TIME.
   Never composite two different paragraphs or headings over each other.
   Fade the current panel down, swap its content invisibly, and then ease the
   single new panel in. A measured height tween prevents a sudden layout jump.
   Rapid taps abort the old sequence and always select the latest request. */
const panelAnimations=new WeakMap();
function swapPanel(panel,markup,afterSwap,instant=false){
  if(!panel)return;
  const previous=panelAnimations.get(panel);
  let fromOpacity=1;
  if(previous){
    // Preserve the current visual opacity if a second selection arrives
    // during a transition, rather than flashing the old panel to 100%.
    try{
      const current=parseFloat(window.getComputedStyle?.(panel)?.opacity);
      if(Number.isFinite(current))fromOpacity=Math.max(.04,Math.min(1,current));
    }catch(error){}
    previous.cancel();
    panelAnimations.delete(panel);
  }
  const after=()=>{smoothScroll?.resize();if(afterSwap)afterSwap()};
  const apply=()=>{panel.innerHTML=markup;};
  if(markup===panel.innerHTML){after();return;}
  if(instant||reduceMotion||typeof panel.animate!=='function'){
    apply();after();return;
  }
  const state={
    effects:[],
    cancel(){
      for(const effect of this.effects){
        try{effect.cancel()}catch(error){}
      }
      this.effects.length=0;
      panel.style.opacity='';
      panel.style.height='';
      panel.style.overflow='';
    }
  };
  panelAnimations.set(panel,state);
  try{
    // Exit is deliberately not sliding the whole panel; transforming
    // large columns produces blurred lettering on mobile Safari.
    const leaving=panel.animate([
      {opacity:fromOpacity},
      {opacity:0}
    ],{duration:200,easing:'cubic-bezier(.42,0,.7,.28)',fill:'both'});
    state.effects.push(leaving);
    leaving.finished.then(()=>{
      if(panelAnimations.get(panel)!==state)return;
      panel.style.opacity='0';
      const oldHeight=panel.getBoundingClientRect?.().height||0;
      leaving.cancel();
      state.effects.length=0;
      // Keep the old panel invisible while replacing and measuring content.
      // Briefly use auto height to measure *shorter* new panels accurately too;
      // otherwise scrollHeight is pinned to the old height and snaps at end.
      panel.style.height='auto';
      panel.style.overflow='visible';
      apply();
      const newHeight=oldHeight>0?(panel.getBoundingClientRect?.().height||oldHeight):0;
      if(oldHeight>0){
        panel.style.height=oldHeight+'px';
        panel.style.overflow='hidden';
      }
      const effects=[];
      const arriving=panel.animate([
        {opacity:0},
        {opacity:1}
      ],{duration:420,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
      effects.push(arriving);
      state.effects.push(arriving);
      if(oldHeight>0&&newHeight>0&&Math.abs(newHeight-oldHeight)>3){
        const heightTween=panel.animate([
          {height:oldHeight+'px'},
          {height:newHeight+'px'}
        ],{duration:420,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
        effects.push(heightTween);
        state.effects.push(heightTween);
      }
      // The heading can settle gently, but old and new text never overlap.
      const title=panel.querySelector?.('.topic-hero h3,.stage-main h3,.scenario-title h3,.anatomy-detail h3,.explainer-detail h2');
      if(title&&typeof title.animate==='function'){
        const titleTween=title.animate([
          {opacity:.72,transform:'translate3d(0,6px,0)'},
          {opacity:1,transform:'translate3d(0,0,0)'}
        ],{duration:450,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
        effects.push(titleTween);
        state.effects.push(titleTween);
      }
      // The arriving animation owns visibility until the final cleanup.
      panel.style.opacity='';
      Promise.allSettled(effects.map(effect=>effect.finished)).then(()=>{
        if(panelAnimations.get(panel)!==state)return;
        state.cancel();
        panelAnimations.delete(panel);
        after();
      });
    },()=>{});
    leaving.finished.catch(()=>{});
  }catch(error){
    if(panelAnimations.get(panel)===state)panelAnimations.delete(panel);
    state.cancel();
    apply();after();
  }
}

const sourceLinks = {
 transition: 'https://www.planning.govt.nz/implementation-and-guidance/transitional-consenting/how-consenting-works-during-the-transition/',
 changes: 'https://www.planning.govt.nz/implementation-and-guidance/transitional-consenting/changes-to-the-rma/',
 resources: 'https://environment.govt.nz/guides/making-an-application-for-resource-consent/',
 building: 'https://www.building.govt.nz/projects-and-consents/apply-for-building-consent',
 exemptions: 'https://www.building.govt.nz/projects-and-consents/planning-a-successful-build/scope-and-design/check-if-you-need-consents',
 aucklandChecklist: 'https://www.aucklandcouncil.govt.nz/building-and-consents/resource-consents/Documents/checklist-resource-consent-application-under-district-unitary-plan.pdf',
 aeeTemplate: 'https://www.aucklandcouncil.govt.nz/building-and-consents/resource-consents/prepare-resource-consent-application/Documents/assessment-environmental-effects-template.pdf',
 buildingStages: 'https://www.building.govt.nz/getting-started/stages-of-the-building-process',
 unitary: 'https://unitaryplanmaps.aucklandcouncil.govt.nz/upviewer/',
 aucklandPlan: 'https://unitaryplanmaps.aucklandcouncil.govt.nz/upviewer/',
 auckland: 'https://ourauckland.aucklandcouncil.govt.nz/news/2026/10/rm-reform/'
};
const A = (path, title, css='') => `<a class="${css}" href="${routeHref(path)}" data-route="${path.split(/[?#]/)[0]}">${title}<span aria-hidden="true"><svg class="kova-line-arrow" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M7 25L25 7M10 7h15v15"/></svg></span></a>`;
const eyebrow = (num,title,extra='') => `<div class="eyebrow-row"><span>${num} / ${title}</span><span>${extra}</span></div>`;
const sectionHead = (number, name, extra='') => `<div class="section-label"><span>${number} / ${name}</span><span>${extra}</span></div>`;
const band = (label, title, body, target='contact', linkText='Discuss a project') => `<section class="contact-band"><div class="shell contact-band-inner"><div>${eyebrow('KOVA',label)}<h2>${title}</h2><p>${body}</p></div>${A(target,linkText,'btn btn-light')}</div></section>`;
const logoWave = `<img src="assets/kova-wave.svg" alt="" loading="lazy">`;

// Restrained architectural line studies. Only strokes: no filled geometry or image plates.
// Primary strokes 1.6px, guide marks 0.8px; actual widths are defined consistently in site.css.
function drawingSvg(){return `<svg class="urban-svg kova-ink-drawing" viewBox="0 0 760 740" role="img" aria-label="Minimal line study of urban land parcels and a road" preserveAspectRatio="xMidYMid meet">
  <g class="ink-secondary"><path d="M93 168H658M93 562H658"/><path d="M113 157v22m526-22v22M113 551v22m526-22v22"/></g>
  <g class="ink-primary"><path d="M166 214H554V516H166Z"/><path d="M166 319H554M325 214V516M437 319V516"/><path d="M166 390H325"/><path d="M113 182V565M604 182V565"/><path d="M113 182Q116 151 148 151H572Q605 151 604 182"/></g>
  <g class="ink-secondary"><path d="M183 233H308V301H183ZM343 233H534V301H343Z"/><path d="M347 341H419V496H347ZM454 340H534V496H454Z"/><path d="M234 406V497M184 406H306"/><path d="M88 344H143M578 439H630"/></g>
 </svg>`;}
function sketchSvg(kind='growth'){
 const drawings={
 growth:`<g class="ink-primary"><path d="M64 316Q158 284 222 220T408 158T592 104"/><path d="M88 382Q206 326 282 290T490 215"/><path d="M144 140H303V239H144Z"/><path d="M322 250H476V354H322Z"/></g><g class="ink-secondary"><path d="M117 111H329V267H117Z"/><path d="M298 228H509V374H298Z"/><path d="M111 393Q259 357 397 296T616 195"/></g>`,
 process:`<g class="ink-primary"><path d="M80 300H210V180H345V300H486V175H600"/><path d="M79 344H600"/><path d="M135 251L185 202M272 244L316 202M406 246L461 196"/></g><g class="ink-secondary"><path d="M80 319H600M210 168V145M345 309V330M486 162V143"/><path d="M97 158L183 158M365 165H459M518 156H596"/></g>`,
 parcels:`<g class="ink-primary"><path d="M86 132H565V361H86Z"/><path d="M86 242H565M269 132V361M415 242V361"/><path d="M86 361Q110 404 149 414H555"/></g><g class="ink-secondary"><path d="M110 155H249V219H110Z"/><path d="M288 158H542V219H288Z"/><path d="M289 260H395V340H289Z"/><path d="M432 260H542V340H432Z"/><path d="M55 100H590M55 390H589"/></g>`,
 approach:`<g class="ink-primary"><path d="M58 346H601"/><path d="M103 346V228H236V346M260 346V178H402V346M422 346V234H555V346"/><path d="M102 227Q190 174 256 184T425 235"/></g><g class="ink-secondary"><path d="M83 366H620M130 252H210M284 208H375M445 259H532"/><path d="M236 369V389M403 369V389"/></g>`
 };
 return `<svg class="kova-sketch kova-sketch-${kind}" viewBox="0 0 680 470" role="img" aria-label="Minimal architectural line study" preserveAspectRatio="xMidYMid meet">${drawings[kind]||drawings.growth}</svg>`;
}

function home(){return "<section class=\"home-gateway\" aria-labelledby=\"home-title\">\n <div class=\"gateway-heading\"><h1 id=\"home-title\">Planning for Auckland.</h1><p>Independent planning advice for land,<br class=\"wide-only\"> development and the consenting process.</p></div>\n <div class=\"gateway-grid\">\n  <a class=\"gateway-card gateway-land\" href=\"expertise.html?focus=feasibility#service-feasibility\" data-route=\"expertise\"><img src=\"assets/urban-context.svg\" alt=\"aerial view of an Auckland-inspired residential neighbourhood\" width=\"1680\" height=\"946\" fetchpriority=\"high\"><div class=\"gateway-caption\"><span>I’m checking a site</span><h2>Understand<br>your land.</h2><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></div></a>\n  <a class=\"gateway-card gateway-build\" href=\"expertise.html?focus=resource#service-resource\" data-route=\"expertise\"><img src=\"assets/built-context.svg\" alt=\"photograph of contemporary terraced homes\" width=\"960\" height=\"1200\"><div class=\"gateway-caption\"><span>I’m planning a project</span><h2>Navigate<br>consent.</h2><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></div></a>\n </div>\n \n</section>\n<section class=\"home-intro shell\"><div><p class=\"kicker\">KOVA Planning Co.</p><h2>Make the next move<br>with clarity.</h2></div><div class=\"intro-copy\"><p>KOVA is an independent Auckland planning consultancy. We help property owners and developers understand what a site can support, what approvals are required, and what to check before committing to design.</p><a class=\"text-link\" href=\"about.html\" data-route=\"about\">About the practice <svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a></div></section>\n<section class=\"home-services\"><div class=\"shell\"><div class=\"section-heading\"><h2>Our expertise.</h2><a class=\"text-link\" href=\"expertise.html\" data-route=\"expertise\">Explore all services <svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a></div><div class=\"expertise-list\">\n      <a href=\"expertise.html?focus=resource#service-resource\" data-route=\"expertise\" class=\"expertise-row\"><div><h3>Resource consents</h3><p>Identify which rules trigger consent, prepare the planning assessment and coordinate lodgement where agreed.</p></div><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></a><a href=\"expertise.html?focus=building#service-building\" data-route=\"expertise\" class=\"expertise-row\"><div><h3>Building consent coordination</h3><p>Coordinate the drawings, technical reports and planning conditions needed for the building consent process.</p></div><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></a><a href=\"expertise.html?focus=aee#service-aee\" data-route=\"expertise\" class=\"expertise-row\"><div><h3>Environmental assessments</h3><p>Prepare an Assessment of Environmental Effects (AEE) that explains the proposal, its effects and how they are addressed.</p></div><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></a><a href=\"expertise.html?focus=feasibility#service-feasibility\" data-route=\"expertise\" class=\"expertise-row\"><div><h3>Site feasibility</h3><p>Get a desktop assessment of zoning, site risks, consent pathways and what to check next.</p></div><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></a></div></div></section>\n<section class=\"home-work shell\"><div class=\"section-heading\"><p class=\"kicker\">Selected work</p><h2>Selected projects.</h2><a class=\"text-link\" href=\"work.html\" data-route=\"work\">View all work<span aria-hidden=\"true\"><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></span></a></div><div class=\"case-gallery\">\n<a class=\"case-link case-feature\" href=\"work.html#popes-road\" data-route=\"work\"><figure><img src=\"assets/work-feasibility.svg?v=3\" alt=\"site feasibility drawing\" loading=\"lazy\"></figure><div><p class=\"kicker\">Takanini · Feasibility</p><h3>Popes Road</h3><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></div></a>\n<a class=\"case-link\" href=\"work.html#kaipara-road\" data-route=\"work\"><figure><img src=\"assets/work-survey.svg?v=2\" alt=\"townhouse and boundary drawing\" loading=\"lazy\"></figure><div><p class=\"kicker\">Clevedon · Consent approved</p><h3>Kaipara Road</h3><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></div></a>\n<a class=\"case-link\" href=\"work.html#sandstone-road\" data-route=\"work\"><figure><img src=\"assets/work-ground.svg\" alt=\"sloping-site section\" loading=\"lazy\"></figure><div><p class=\"kicker\">Whitford · Consent approved</p><h3>Sandstone Road</h3><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></div></a>\n</div><p class=\"caption\">Planning methodology studies</p></section>\n<section class=\"home-journal\"><div class=\"shell journal-grid\"><div><p class=\"kicker\">Planning explained</p><h2>Planning,<br>explained.</h2><p>Practical guides to Auckland’s planning rules, resource consent and site feasibility.</p><a class=\"text-link\" href=\"insights.html\" data-route=\"insights\">Explore the guides<span aria-hidden=\"true\"><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></span></a></div><div class=\"journal-index\">\n<a class=\"journal-link\" href=\"guides/do-i-need-resource-consent.html\">Do I need resource consent?<span aria-hidden=\"true\"><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></span></a><a class=\"journal-link\" href=\"guides/zoning.html\">What does my zoning mean?<span aria-hidden=\"true\"><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></span></a><a class=\"journal-link\" href=\"guides/subdivision.html\">Can I subdivide my property?<span aria-hidden=\"true\"><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></span></a>\n</div></div></section>\n<section class=\"home-about shell\"><div><p class=\"kicker\">Our approach</p><h2>Considered advice.<br>Clear decisions.</h2></div><div><p>Understand the place, test what’s possible and work through the approvals in the right order.</p><a class=\"text-link\" href=\"approach.html\" data-route=\"approach\">How we work <svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a></div></section>";}

const topicContent = {
 resource: {
 num:'01', title:'Resource consent', eyebrow:'LAND USE & DEVELOPMENT APPROVAL', sub:'The planning permission question.',
 lead:'Resource consent is generally required where a proposed activity needs approval under the relevant planning framework. The first task is to work out what is permitted, what needs consent, and which effects and policies are relevant.',
 when:['Land use or development that triggers relevant district plan rules','Subdivision of land','Earthworks, vegetation clearance or other activities requiring approval','Activities affecting natural resources where regional rules apply'],
 prepared:['A clearly described proposal and relevant site and design plans','Assessment of the applicable rules, policies and planning matters','An Assessment of Environmental Effects (AEE) proportionate to the proposal','Relevant technical assessments and supporting information where required'],
 note:'During the transition to the Planning Act 2026 and Natural Environment Act 2026, councils continue to receive and decide resource consent applications under the amended Resource Management Act 1991.',
 help:'Planning rule reviews, application strategy, planning assessment, AEE preparation and coordination of relevant specialist inputs.',
 src:sourceLinks.transition
 },
 building: {
 num:'02', title:'Building consent', eyebrow:'BUILDING ACT & BUILDING CODE', sub:'The building performance question.',
 lead:'Building consent is a separate approval for building work. It considers whether the proposed work, as shown in the submitted plans and specifications, meets the requirements of the New Zealand Building Code.',
 when:['New buildings, substantial alterations and many additions','Building work affecting structural, weather-tightness or fire-safety requirements','Work requiring plans, technical specifications or professional design input','Other work that is not covered by an applicable exemption'],
 prepared:['Architectural or building design drawings and specifications','Structural, fire, geotechnical or other technical documentation when relevant','Required producer statements or design certificates where appropriate','Application material prepared by the relevant building design professionals'],
 note:'Some low-risk building work is exempt from building consent, but the Building Code still applies. Building consent decisions are made by authorised building consent authorities, not by planning consultants.',
 help:'Early identification of building-approval interfaces, coordination with designers and engineers, and alignment between planning and building documentation. Specialist design and certification remain with the appropriate practitioners.',
 src:sourceLinks.building
 },
 aee: {
 num:'03', title:'Environmental effects', eyebrow:'ASSESSMENT OF ENVIRONMENTAL EFFECTS', sub:'The evidence behind the proposal.',
 lead:'An AEE explains the environmental effects of a proposed activity, including relevant positive and adverse effects, and the measures proposed to avoid, remedy or mitigate adverse effects. It forms part of a resource consent application.',
 when:['A resource consent application is being prepared','Council needs to understand the scale and significance of effects','Effects such as earthworks, amenity, transport, flooding or ecology may be relevant','The applicable planning framework identifies specific assessment matters'],
 prepared:['A clear description of the proposal and its receiving environment','Identification and assessment of relevant effects','Mitigation measures and conditions, where appropriate','Specialist inputs where particular effects need technical evidence'],
 note:'The level of detail depends on the type of activity and the scale and significance of its effects. An AEE should be proportionate, rather than unnecessarily long.',
 help:'A structured planning narrative linking the proposal, relevant assessment matters, evidence and recommended mitigation.',
 src:sourceLinks.resources
 },
 feasibility: {
 num:'04', title:'Site feasibility', eyebrow:'DUE DILIGENCE & DEVELOPMENT POTENTIAL', sub:'Understanding before committing.',
 lead:'A feasibility assessment is an early planning review of what a site may support, what could constrain development, and which questions need deeper investigation before investment or design decisions are made.',
 when:['Before purchasing or committing to a property','Before briefing a designer or architect','When considering subdivision, extensions or development options','When site constraints or overlays may affect a proposal'],
 prepared:['Current zoning, overlays and relevant planning provisions','High-level review of site dimensions, access, services and records','Potential consenting triggers and information gaps','A summary of options, constraints and recommended next steps'],
 note:'A preliminary feasibility view is not a guarantee that a development will be approved. Property-specific legal, engineering, title and infrastructure issues may require specialist checks.',
 help:'Early-stage planning review, zoning and overlay investigation, and identifying what to test before a design progresses.',
 src:sourceLinks.auckland
 }
};
function topicPanel(key){const t=topicContent[key];return `<div class="topic-panel" id="topic-${key}">
  <div class="topic-hero"><div><small>${t.eyebrow}</small><h3>${t.title}<span>.</span></h3><p class="topic-sub">${t.sub}</p></div><div class="topic-lead">${t.lead}</div></div>
  <div class="topic-columns"><div><h4>When might this matter?</h4><ul>${t.when.map(v=>`<li>${v}</li>`).join('')}</ul></div><div><h4>What information is involved?</h4><ul>${t.prepared.map(v=>`<li>${v}</li>`).join('')}</ul></div></div>
  <div class="topic-bottom"><div><span>IMPORTANT DISTINCTION</span><p>${t.note}</p></div><div><span>HOW KOVA CAN SUPPORT</span><p>${t.help}</p></div></div>

</div>`;}
/* Interactive consent learning modules */
const consentScenarios = {
 newhome: {n:'01',label:'New dwelling',tag:'LAND USE + BUILDING WORK',headline:'A house raises two different approval questions.',intro:'An additional dwelling or a new house can involve both planning controls and Building Code requirements. Neither approval can be inferred from the address alone.',resource:['Check zone and relevant activity rules, including current transitional provisions.','Test building envelope, site access, infrastructure and mapped constraints.','Identify potential consent triggers and any environmental effects needing assessment.'],building:['Check whether the proposed construction requires building consent.','KOVA can bring in the designers needed for detailed plans, specifications and compliance evidence.','Confirm coordination between planning and building design before construction.'],note:'Some residential assessment matters changed from 30 October 2026; current council guidance and application timing matter.'},
 subdivision: {n:'02',label:'Subdivision',tag:'PARCEL + SERVICING',headline:'Creating a new lot starts with more than a boundary line.',intro:'Subdivision usually raises a resource consent pathway and often depends on infrastructure, surveyed boundaries and conditions. Building approvals may also arise for proposed physical works.',resource:['Check applicable subdivision rules, minimum standards and policy framework.','Review access, services, natural hazards, easements and title interests.','Consider council conditions, infrastructure approvals and survey requirements.'],building:['Consider whether associated structures or other building work require a building consent.','Coordinate relevant design and engineering documentation if physical works are proposed.','Avoid assuming a subdivision approval authorises building work.'],note:'A licensed cadastral surveyor and civil engineering input may be essential. Title changes follow separate survey and land registration steps.'},
 alteration: {n:'03',label:'Extension or renovation',tag:'EXISTING BUILDING + NEW WORK',headline:'Small changes can have different statutory effects.',intro:'An addition or alteration can comply with planning rules but still need building consent. Conversely, particular land use or site effects may need planning approval.',resource:['Check whether the change breaches current land use standards or triggers an overlay.','Review height, boundary relationships, earthworks, access or vegetation where relevant.','Identify whether an existing consent, consent notice or title condition affects the site.'],building:['Check for applicable exemptions; not all renovation work needs consent.','Assess structural, fire, moisture and other Building Code issues with the right practitioner.','For restricted building work, use suitably licensed practitioners.'],note:'Even work exempt from a building consent must comply with applicable legal requirements, including the Building Code.'},
 design: {n:'04',label:'Design & drafting',tag:'COORDINATED DESIGN + APPROVALS',headline:'Good design begins with a clear brief and the right team.',intro:'Need architectural drawings? We agree the brief, bring in the right independent designer and coordinate survey or engineering inputs as needed.',resourceLabel:'PLANNING STRATEGY & CONSENT PATHWAY',buildingLabel:'DESIGN, DRAFTING & SPECIALISTS',resource:['Review the site, proposal, zoning, constraints and likely consent pathway before design progresses too far.','Help align concept plans with planning standards, environmental considerations and any resource consent requirements.','Clarify which assessments, drawings and reports may be needed for a coordinated application.'],building:['Agree the design scope and identify an appropriate independent architect, architectural designer or draftsperson.','Coordinate surveying, civil, structural, geotechnical and other specialist inputs as the project requires.','Have the relevant practitioners prepare drawings and technical building-consent documentation, where applicable.'],note:'We help align the design brief, planning requirements and specialist contributions from the outset. Practitioners deliver their respective professional work within an agreed scope.'}
};
function scenarioPanel(key){const s=consentScenarios[key];return `<div class="scenario-panel"><div class="scenario-title"><span>${s.tag}</span><h3>${s.headline}</h3><p>${s.intro}</p></div><div class="scenario-cards"><div><div class="scenario-card-label">${s.resourceLabel||'RESOURCE CONSENT — QUESTIONS TO CHECK'}</div><ul>${s.resource.map(x=>`<li>${x}</li>`).join('')}</ul></div><div><div class="scenario-card-label">${s.buildingLabel||'BUILDING CONSENT — QUESTIONS TO CHECK'}</div><ul>${s.building.map(x=>`<li>${x}</li>`).join('')}</ul></div></div><div class="scenario-caution"><span>Planning note</span><p>${s.note}</p></div></div>`;}
function selectScenario(key){if(!consentScenarios[key])return;const vp=document.getElementById('scenario-viewport');if(!vp)return;swapPanel(vp,scenarioPanel(key));document.querySelectorAll('[data-scenario]').forEach(b=>{const on=b.dataset.scenario===key;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))})}

const anatomyNodes = [
 {n:'01',short:'The site',title:'Establish the physical and legal context.',lead:'Planning begins with the property—not the proposed drawing.',why:'The assessment should describe the location, site, surrounding environment and the legal interests that matter to the proposal.',items:['Site address, legal description, title and relevant interests','Existing activity, built form, neighbouring context and access','Known constraints or matters needing further investigation'],caution:'A desktop map does not confirm precise boundaries, ownership interests or site conditions.'},
 {n:'02',short:'The proposal',title:'Define exactly what is being sought.',lead:'A clear activity description keeps the assessment grounded.',why:'The drawings and narrative must describe the same proposal, including uses, scale, layout and any associated works.',items:['Proposed use, footprint, intensity and staging','Plans, elevations, earthworks, servicing and access','Associated activities and other approvals potentially required'],caution:'Material design changes may require the planning assessment and technical evidence to be updated.'},
 {n:'03',short:'The rules',title:'Identify the applicable planning framework.',lead:'The operative controls and application date both matter.',why:'Zoning, overlays, regional and district provisions, national direction and current transitional amendments can change the questions to be assessed.',items:['Relevant zoning, overlays and precinct provisions','Activity status, standards and potential infringements','Objectives, policies and statutory assessment matters'],caution:'Mapped layers alone do not resolve every applicable rule, legal interpretation or transition provision.'},
 {n:'04',short:'The effects',title:'Explain what might change in the environment.',lead:'An AEE connects the design to its actual and potential effects.',why:'The assessment considers effects relevant to the consent sought, and measures that could avoid, remedy or mitigate adverse effects.',items:['Built-form, land use and neighbouring-environment effects where relevant','Natural hazards, traffic, ecology, earthworks or infrastructure effects','Mitigation, management methods and potential conditions'],caution:'The scope of effects depends on current statutory requirements, including any matters excluded from consideration.'},
 {n:'05',short:'The evidence',title:'Support claims with the right expertise.',lead:'Credibility comes from transparent assumptions and defensible inputs.',why:'Where an issue requires specialist investigation, appropriately qualified technical professionals should provide the evidence.',items:['Engineering, drainage, flood or geotechnical information if relevant','Traffic, ecology, arboriculture, heritage or acoustic reports if needed','Clear reference to data sources, modelling assumptions and limitations'],caution:'A planning summary cannot replace an engineering report, survey, legal advice or technical certification.'},
 {n:'06',short:'The application',title:'Assemble a coherent resource consent package.',lead:'Good documentation reduces preventable confusion.',why:'A complete submission should connect applicant details, plans, activity description, assessment, technical reports and required authorisations.',items:['Relevant council application form and declarations','Plans, AEE, rule/policy analysis and specialist documentation','Title documents, authorisations and other required information'],caution:'Council can request additional information and may reject an incomplete application under applicable requirements.'},
 {n:'07',short:'The decision',title:'Understand the council assessment pathway.',lead:'The application is assessed—not simply filed.',why:'Council considers the relevant statutory tests and may request more information, consider notification, determine the application and impose conditions.',items:['Requests for further information and applicant responses','Notification and affected-person questions where relevant','Decision, conditions, monitoring and other approvals'],caution:'An application is not a guarantee of approval. Building consent and other approvals remain separate.'}
];
function anatomySvg(){return "<div class=\"anatomy-map\"><svg class=\"anatomy-svg\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 600 590\" role=\"img\" aria-label=\"Illustrative site plan: parcel boundaries, proposed dwelling, setbacks, neighbouring property, contours and application documents\">\n<defs><pattern id=\"kova-hatch\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><path d=\"M0 0V7\" fill=\"none\" stroke=\"#c1c1c1\" stroke-width=\"1\"/></pattern><pattern id=\"kova-gravel\" width=\"10\" height=\"10\" patternUnits=\"userSpaceOnUse\"><circle cx=\"2\" cy=\"2\" r=\".65\" fill=\"#b7b7b7\"/><circle cx=\"7\" cy=\"6\" r=\".65\" fill=\"#b7b7b7\"/></pattern></defs>\n<g fill=\"none\" stroke=\"#d5d5d5\" stroke-width=\"1\"><path d=\"M28 90H572M28 390H572M28 430H572\"/><path d=\"M30 126Q140 98 250 145T570 142M30 162Q150 129 255 180T570 179M30 198Q150 169 255 216T570 208M30 235Q160 205 250 248T570 245M30 275Q145 245 250 285T570 280M30 317Q150 288 255 319T570 317\"/></g>\n<g fill=\"none\" stroke=\"#aaa\" stroke-width=\"1.1\"><path d=\"M50 90H170V390H50ZM440 90H550V390H440Z\"/><path d=\"M65 190H145V300H65ZM460 165H535V264H460Z\"/><path d=\"M65 245H145M497 165V264\"/></g>\n<g fill=\"none\" stroke=\"#222\" stroke-width=\"1.65\"><path d=\"M170 90H440V390H170Z\"/><path d=\"M183 103H427V377H183Z\" stroke=\"#777\" stroke-dasharray=\"5 5\" stroke-width=\"1\"/><path d=\"M214 157H391V318H214Z\" fill=\"url(#kova-hatch)\"/><path d=\"M214 157H391V318H214Z\"/><path d=\"M302 157V318M214 233H391M250 233V318M352 233V318\" stroke-width=\".8\"/><path d=\"M306 319H350V390H306Z\" fill=\"url(#kova-gravel)\" stroke=\"#888\" stroke-width=\".8\"/><path d=\"M28 390H572M28 430H572M28 410H572\" stroke=\"#b3b3b3\" stroke-width=\"1\" stroke-dasharray=\"7 7\"/><path d=\"M170 73H440M170 66V80M440 66V80M457 90V390M450 90H464M450 390H464\" stroke=\"#a0a0a0\" stroke-width=\".75\"/></g>\n<g fill=\"none\" stroke=\"#777\" stroke-width=\".8\"><circle cx=\"193\" cy=\"354\" r=\"13\"/><circle cx=\"193\" cy=\"354\" r=\"8\"/><circle cx=\"411\" cy=\"351\" r=\"14\"/><circle cx=\"411\" cy=\"351\" r=\"9\"/><circle cx=\"485\" cy=\"335\" r=\"19\"/><circle cx=\"485\" cy=\"335\" r=\"12\"/><path d=\"M202 122L193 170M409 119L399 142M389 225L463 225\" stroke-dasharray=\"4 4\"/><path d=\"M79 128L111 169M328 351L346 365\"/></g>\n<g font-family=\"Arial,sans-serif\" fill=\"#545454\" font-size=\"9.5\" letter-spacing=\"1\"><text x=\"305\" y=\"60\" text-anchor=\"middle\">SITE BOUNDARY</text><text x=\"106\" y=\"111\" text-anchor=\"middle\">ADJOINING</text><text x=\"496\" y=\"111\" text-anchor=\"middle\">ADJOINING</text><text x=\"304\" y=\"140\" text-anchor=\"middle\">PROPOSED BUILDING</text><text x=\"300\" y=\"415\" text-anchor=\"middle\">STREET / ACCESS</text><text x=\"42\" y=\"70\">N</text><text x=\"540\" y=\"451\">NTS</text></g>\n<g fill=\"none\" stroke=\"#666\" stroke-width=\"1\"><path d=\"M42 76V94M37 83L42 76L47 83\"/><path d=\"M32 464H568\" stroke=\"#b9b9b9\"/><path d=\"M112 490H269V561H112Z M132 507H245M132 519H245M132 531H216M132 543H230\"/><path d=\"M331 490H488V561H331Z M351 507H465M351 519H465M351 531H434M351 543H454\"/><path d=\"M279 525H319M311 519L319 525L311 531\"/></g>\n<g font-family=\"Arial,sans-serif\" fill=\"#555\" font-size=\"10\" letter-spacing=\".8\"><text x=\"190\" y=\"482\" text-anchor=\"middle\">APPLICATION</text><text x=\"410\" y=\"482\" text-anchor=\"middle\">DECISION</text></g></svg><button type=\"button\" class=\"anatomy-hotspot active\" style=\"left:28.333%;top:15.254%\" data-anatomy=\"0\" aria-label=\"01 The site\" aria-pressed=\"true\">01</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:50.333%;top:39.492%\" data-anatomy=\"1\" aria-label=\"02 The proposal\" aria-pressed=\"false\">02</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:71.167%;top:17.458%\" data-anatomy=\"2\" aria-label=\"03 The rules\" aria-pressed=\"false\">03</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:77.167%;top:38.136%\" data-anatomy=\"3\" aria-label=\"04 The effects\" aria-pressed=\"false\">04</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:18.333%;top:28.644%\" data-anatomy=\"4\" aria-label=\"05 The evidence\" aria-pressed=\"false\">05</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:18.667%;top:83.051%\" data-anatomy=\"5\" aria-label=\"06 The application\" aria-pressed=\"false\">06</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:81.333%;top:83.051%\" data-anatomy=\"6\" aria-label=\"07 The decision\" aria-pressed=\"false\">07</button></div>";}

function anatomyPanel(i){const n=anatomyNodes[i];return `<div class="anatomy-detail-inner"><span>${n.n} / ${n.short}</span><h3>${n.title}</h3><p class="anatomy-lead">${n.lead}</p><p>${n.why}</p><div class="anatomy-list-label">TYPICAL QUESTIONS & INFORMATION</div><ul>${n.items.map(x=>`<li>${x}</li>`).join('')}</ul><div class="anatomy-caution"><span>Key consideration</span><p>${n.caution}</p></div></div>`;}
function selectAnatomy(i){if(!anatomyNodes[i])return;document.querySelectorAll('[data-anatomy]').forEach(b=>{let on=+b.dataset.anatomy===i;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});swapPanel(document.getElementById('anatomy-detail'),anatomyPanel(i))}

function expertise(){return "<section class=\"page-mast expertise-mast\"><div class=\"shell\"><p class=\"kicker\">Expertise</p><div class=\"mast-grid\"><h1>Planning &amp; resource<br>consent services.</h1><p class=\"mast-intro\">We assess Auckland sites, prepare resource consent applications and AEEs, and coordinate the specialist inputs needed for building consent.</p></div></div></section><figure class=\"interior-photo expertise-photo\"><img src=\"assets/built-context.svg\" alt=\"Contemporary residential architecture\" fetchpriority=\"high\"></figure>\n<section class=\"services-overview\" id=\"planning-services\"><div class=\"shell\"><p class=\"kicker\">What We Can Help With</p><div class=\"services-overview-head\"><h2>Four ways we can help.</h2><p>See what each service covers, what you need to provide and where independent specialist input may be needed.</p></div><div class=\"service-overview-grid\">\n <a href=\"expertise.html?focus=resource#service-resource\" data-route=\"expertise\" class=\"service-overview-card\"><span>01 / LAND USE &amp; SUBDIVISION</span><h3>Resource consent advice.</h3><p>Identify the consent pathway, prepare the planning documents and coordinate lodgement where agreed.</p><b aria-hidden=\"true\"><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></a>\n <a href=\"expertise.html?focus=aee#service-aee\" data-route=\"expertise\" class=\"service-overview-card\"><span>02 / ASSESSMENT &amp; EVIDENCE</span><h3>AEEs &amp; planning reports.</h3><p>Get a written assessment of the proposal, relevant effects and the evidence supporting any mitigation.</p><b aria-hidden=\"true\"><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></a>\n <a href=\"expertise.html?focus=building#service-building\" data-route=\"expertise\" class=\"service-overview-card\"><span>03 / RELATED APPROVALS</span><h3>Building consent coordination.</h3><p>Set the documentation scope and coordinate inputs from the designers and technical specialists.</p><b aria-hidden=\"true\"><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></a>\n <a href=\"expertise.html?focus=feasibility#service-feasibility\" data-route=\"expertise\" class=\"service-overview-card\"><span>04 / EARLY DEVELOPMENT THINKING</span><h3>Site feasibility &amp; planning advice.</h3><p>Get a Desktop Planning Assessment before buying, selling or committing to design.</p><b aria-hidden=\"true\"><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></a>\n </div><aside class=\"coordination-callout\" aria-label=\"Specialist coordination\"><div><h3>One point of contact for planning and specialist coordination.</h3><p>KOVA leads the planning work and brings in independent designers, surveyors and engineers when needed. We coordinate their inputs into one application package, so you know who is doing what and what comes next.</p></div><a href=\"#project-coordination\" class=\"text-link\">How coordination works <span aria-hidden=\"true\">↓</span></a></aside></div></section>\n<section class=\"page-section service-scopes\" id=\"service-scope\"><div class=\"shell\"><p class=\"kicker\">Service Scope</p><div class=\"section-intro\"><h2>What you receive.</h2><p>Start with the service that matches the decision you need to make.</p></div><div class=\"scope-grid\"><article id=\"service-feasibility\" class=\"scope-card\"><span class=\"scope-number\">01 / BEFORE YOU COMMIT</span><h3 tabindex=\"-1\">Site feasibility</h3><dl><dt>What you receive</dt><dd><strong>Desktop Planning Assessment.</strong> A written review of applicable zoning and planning provisions, mapped hazards and overlays, likely approval pathways, practical constraints and the checks to prioritise next. Where relevant, we distinguish current rules from proposed changes.</dd><dt>What we need from you</dt><dd>The site address, the decision you need to make, and any plans, title records or reports you already have.</dd><dt>What we can coordinate</dt><dd>If your decision depends on servicing capacity, title restrictions or what can fit on the site, we can bring in the right advisers to test those questions before you commit.</dd><dd class=\"scope-more\"><a href=\"work.html\" data-route=\"work\">See the Popes Road case study <span aria-hidden=\"true\">↗</span></a></dd><dd class=\"scope-more\"><a href=\"guides/site-constraints.html\">Read the site constraints guide <span aria-hidden=\"true\">↗</span></a></dd></dl></article><article id=\"service-resource\" class=\"scope-card\"><span class=\"scope-number\">02 / LAND USE &amp; SUBDIVISION</span><h3 tabindex=\"-1\">Resource consent</h3><dl><dt>What you receive</dt><dd><strong>Application and planning assessment.</strong> A review of relevant rules and consent triggers, a planning assessment and AEE as applicable, and an application package. Where agreed, KOVA coordinates lodgement and responses to council requests.</dd><dt>What we need from you</dt><dd>The site address, a description of the proposal, and any concept plans, prior consents or council correspondence.</dd><dt>What we can coordinate</dt><dd>We can bring in designers and technical specialists, then coordinate their drawings and reports with the planning assessment. Where agreed, we manage lodgement and responses to Council.</dd><dd class=\"scope-more\"><a href=\"#anatomy-of-consent\">See what goes into an application <span aria-hidden=\"true\">↗</span></a></dd></dl></article><article id=\"service-aee\" class=\"scope-card\"><span class=\"scope-number\">03 / PLANNING EVIDENCE</span><h3 tabindex=\"-1\">Assessment of Environmental Effects</h3><dl><dt>What you receive</dt><dd><strong>Written assessment for lodgement.</strong> A clear account of the proposal, its relevant effects and any proposed mitigation. We identify where more evidence is needed and incorporate specialist findings into the planning assessment.</dd><dt>What we need from you</dt><dd>Current drawings, site information, the proposed works and any existing technical reports.</dd><dt>What we can coordinate</dt><dd>We can coordinate traffic, ecology, stormwater or other specialist assessments as needed, then integrate their findings into the AEE we prepare.</dd></dl></article><article id=\"service-building\" class=\"scope-card\"><span class=\"scope-number\">04 / RELATED APPROVALS</span><h3 tabindex=\"-1\">Building consent coordination</h3><dl><dt>What you receive</dt><dd><strong>Documentation and specialist coordination.</strong> An agreed list of drawings and reports, coordination with relevant specialists, and checks that the building consent package aligns with the planning approvals and consent conditions where relevant.</dd><dt>What we need from you</dt><dd>The site address, proposed building work, current drawings, and any existing resource consent or other approval documents.</dd><dt>What we can coordinate</dt><dd>We can bring in the designers, engineers and other specialists needed to put the building consent package together. They prepare the drawings, reports and certification, and KOVA coordinates those inputs with the planning approvals and conditions.</dd><dd class=\"scope-more\"><a href=\"guides/resource-vs-building-consent.html\">Compare resource and building consent <span aria-hidden=\"true\">↗</span></a></dd></dl></article></div></div></section>\n<section class=\"team-coordination\" id=\"project-coordination\"><div class=\"shell team-coordination-inner\"><div><span>PLANNING-LED / COLLABORATIVE DELIVERY</span><h2 tabindex=\"-1\">Project<br><em>coordination.</em></h2><img class=\"kova-drawing-img\" src=\"assets/study-parcels.svg\" loading=\"lazy\" alt=\"land-parcel study in fine linework\"></div><div><p>KOVA leads the planning work and can coordinate the full application package. We define what the project needs, bring in the right people and check that their work supports the same proposal.</p><p>You have one point of contact for planning and coordination. Independent specialists prepare their own drawings, reports and certification. Council decides the application.</p><a class=\"text-link\" href=\"approach.html\" data-route=\"approach\">See how the process works<span aria-hidden=\"true\"><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></span></a></div></div></section>\n\n\n<section class=\"knowledge-section\" id=\"consent-explorer\"><div class=\"shell\"><div class=\"section-intro knowledge-intro\"><h2>Understand the different approvals.</h2><p>Understand how different approvals work and what they may mean for a proposal.</p></div>\n  <div class=\"editorial-module\"><div class=\"topic-nav\" role=\"tablist\" aria-label=\"Explore planning topics\"><button type=\"button\" role=\"tab\" class=\"topic-tab active\" data-topic=\"resource\" aria-selected=\"true\" aria-controls=\"topic-viewport\"><span>Resource consent</span><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></button><button type=\"button\" role=\"tab\" class=\"topic-tab \" data-topic=\"building\" aria-selected=\"false\" aria-controls=\"topic-viewport\"><span>Building consent</span><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></button><button type=\"button\" role=\"tab\" class=\"topic-tab \" data-topic=\"aee\" aria-selected=\"false\" aria-controls=\"topic-viewport\"><span>Environmental effects</span><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></button><button type=\"button\" role=\"tab\" class=\"topic-tab \" data-topic=\"feasibility\" aria-selected=\"false\" aria-controls=\"topic-viewport\"><span>Site feasibility</span><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></button></div>\n  <div id=\"topic-viewport\" role=\"tabpanel\" tabindex=\"0\" aria-live=\"polite\"><div class=\"topic-panel\" id=\"topic-resource\">\n  <div class=\"topic-hero\"><div><small>LAND USE &amp; DEVELOPMENT APPROVAL</small><h3>Resource consent<span>.</span></h3><p class=\"topic-sub\">The planning permission question.</p></div><div class=\"topic-lead\">Resource consent is generally required where a proposed activity needs approval under the relevant planning framework. The first task is to work out what is permitted, what needs consent, and which effects and policies are relevant.</div></div>\n  <div class=\"topic-columns\"><div><h4>When might this matter?</h4><ul><li>Land use or development that triggers relevant district plan rules</li><li>Subdivision of land</li><li>Earthworks, vegetation clearance or other activities requiring approval</li><li>Activities affecting natural resources where regional rules apply</li></ul></div><div><h4>What information is involved?</h4><ul><li>A clearly described proposal and relevant site and design plans</li><li>Assessment of the applicable rules, policies and planning matters</li><li>An Assessment of Environmental Effects (AEE) proportionate to the proposal</li><li>Relevant technical assessments and supporting information where required</li></ul></div></div>\n  <div class=\"topic-bottom\"><div><span>IMPORTANT DISTINCTION</span><p>During the transition to the Planning Act 2026 and Natural Environment Act 2026, councils continue to receive and decide resource consent applications under the amended Resource Management Act 1991.</p></div><div><span>HOW KOVA CAN SUPPORT</span><p>Planning rule reviews, application strategy, planning assessment, AEE preparation and coordination of relevant specialist inputs.</p></div></div>\n  \n</div></div>\n</div></div></section>\n<section class=\"scenario-section\"><div class=\"shell\"><div class=\"scenario-header\"><h2>Explore your project.</h2><p>Start with your idea. Explore the questions that could shape its design, timing and approval pathway.</p></div><div class=\"editorial-module\"><div class=\"scenario-selector\" role=\"group\" aria-label=\"Explore project types\"><button type=\"button\" data-scenario=\"newhome\" class=\"scenario-option active\" aria-pressed=\"true\"><strong>New dwelling</strong><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></button><button type=\"button\" data-scenario=\"subdivision\" class=\"scenario-option \" aria-pressed=\"false\"><strong>Subdivision</strong><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></button><button type=\"button\" data-scenario=\"alteration\" class=\"scenario-option \" aria-pressed=\"false\"><strong>Extension or renovation</strong><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></button><button type=\"button\" data-scenario=\"design\" class=\"scenario-option \" aria-pressed=\"false\"><strong>Design &amp; drafting</strong><b><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></b></button></div><div id=\"scenario-viewport\" class=\"scenario-viewport\" aria-live=\"polite\"><div class=\"scenario-panel\"><div class=\"scenario-title\"><span>LAND USE + BUILDING WORK</span><h3>A house raises two different approval questions.</h3><p>An additional dwelling or a new house can involve both planning controls and Building Code requirements. Neither approval can be inferred from the address alone.</p></div><div class=\"scenario-cards\"><div><div class=\"scenario-card-label\">RESOURCE CONSENT — QUESTIONS TO CHECK</div><ul><li>Check zone and relevant activity rules, including current transitional provisions.</li><li>Test building envelope, site access, infrastructure and mapped constraints.</li><li>Identify potential consent triggers and any environmental effects needing assessment.</li></ul></div><div><div class=\"scenario-card-label\">BUILDING CONSENT — QUESTIONS TO CHECK</div><ul><li>Check whether the proposed construction requires building consent.</li><li>KOVA can bring in the designers needed for detailed plans, specifications and compliance evidence.</li><li>Confirm coordination between planning and building design before construction.</li></ul></div></div><div class=\"scenario-caution\"><span>Planning note</span><p>Some residential assessment matters changed from 30 October 2026; current council guidance and application timing matter.</p></div></div></div></div></div></section>\n\n<section class=\"anatomy-section\" id=\"anatomy-of-consent\"><div class=\"shell\"><div class=\"anatomy-intro\"><h2 tabindex=\"-1\">Inside a resource consent application.</h2><p>Explore the seven parts of the application itself, from the site and proposal to the supporting evidence and conditions.</p></div><div class=\"anatomy-board\"><div class=\"anatomy-drawing\"><div class=\"anatomy-drawing-meta\"><span>SITE PLAN STUDY</span><span>NOT TO SCALE</span></div><div class=\"anatomy-map\"><svg class=\"anatomy-svg\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 600 590\" role=\"img\" aria-label=\"Illustrative site plan: parcel boundaries, proposed dwelling, setbacks, neighbouring property, contours and application documents\">\n<defs><pattern id=\"kova-hatch\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><path d=\"M0 0V7\" fill=\"none\" stroke=\"#c1c1c1\" stroke-width=\"1\"/></pattern><pattern id=\"kova-gravel\" width=\"10\" height=\"10\" patternUnits=\"userSpaceOnUse\"><circle cx=\"2\" cy=\"2\" r=\".65\" fill=\"#b7b7b7\"/><circle cx=\"7\" cy=\"6\" r=\".65\" fill=\"#b7b7b7\"/></pattern></defs>\n<g fill=\"none\" stroke=\"#d5d5d5\" stroke-width=\"1\"><path d=\"M28 90H572M28 390H572M28 430H572\"/><path d=\"M30 126Q140 98 250 145T570 142M30 162Q150 129 255 180T570 179M30 198Q150 169 255 216T570 208M30 235Q160 205 250 248T570 245M30 275Q145 245 250 285T570 280M30 317Q150 288 255 319T570 317\"/></g>\n<g fill=\"none\" stroke=\"#aaa\" stroke-width=\"1.1\"><path d=\"M50 90H170V390H50ZM440 90H550V390H440Z\"/><path d=\"M65 190H145V300H65ZM460 165H535V264H460Z\"/><path d=\"M65 245H145M497 165V264\"/></g>\n<g fill=\"none\" stroke=\"#222\" stroke-width=\"1.65\"><path d=\"M170 90H440V390H170Z\"/><path d=\"M183 103H427V377H183Z\" stroke=\"#777\" stroke-dasharray=\"5 5\" stroke-width=\"1\"/><path d=\"M214 157H391V318H214Z\" fill=\"url(#kova-hatch)\"/><path d=\"M214 157H391V318H214Z\"/><path d=\"M302 157V318M214 233H391M250 233V318M352 233V318\" stroke-width=\".8\"/><path d=\"M306 319H350V390H306Z\" fill=\"url(#kova-gravel)\" stroke=\"#888\" stroke-width=\".8\"/><path d=\"M28 390H572M28 430H572M28 410H572\" stroke=\"#b3b3b3\" stroke-width=\"1\" stroke-dasharray=\"7 7\"/><path d=\"M170 73H440M170 66V80M440 66V80M457 90V390M450 90H464M450 390H464\" stroke=\"#a0a0a0\" stroke-width=\".75\"/></g>\n<g fill=\"none\" stroke=\"#777\" stroke-width=\".8\"><circle cx=\"193\" cy=\"354\" r=\"13\"/><circle cx=\"193\" cy=\"354\" r=\"8\"/><circle cx=\"411\" cy=\"351\" r=\"14\"/><circle cx=\"411\" cy=\"351\" r=\"9\"/><circle cx=\"485\" cy=\"335\" r=\"19\"/><circle cx=\"485\" cy=\"335\" r=\"12\"/><path d=\"M202 122L193 170M409 119L399 142M389 225L463 225\" stroke-dasharray=\"4 4\"/><path d=\"M79 128L111 169M328 351L346 365\"/></g>\n<g font-family=\"Arial,sans-serif\" fill=\"#545454\" font-size=\"9.5\" letter-spacing=\"1\"><text x=\"305\" y=\"60\" text-anchor=\"middle\">SITE BOUNDARY</text><text x=\"106\" y=\"111\" text-anchor=\"middle\">ADJOINING</text><text x=\"496\" y=\"111\" text-anchor=\"middle\">ADJOINING</text><text x=\"304\" y=\"140\" text-anchor=\"middle\">PROPOSED BUILDING</text><text x=\"300\" y=\"415\" text-anchor=\"middle\">STREET / ACCESS</text><text x=\"42\" y=\"70\">N</text><text x=\"540\" y=\"451\">NTS</text></g>\n<g fill=\"none\" stroke=\"#666\" stroke-width=\"1\"><path d=\"M42 76V94M37 83L42 76L47 83\"/><path d=\"M32 464H568\" stroke=\"#b9b9b9\"/><path d=\"M112 490H269V561H112Z M132 507H245M132 519H245M132 531H216M132 543H230\"/><path d=\"M331 490H488V561H331Z M351 507H465M351 519H465M351 531H434M351 543H454\"/><path d=\"M279 525H319M311 519L319 525L311 531\"/></g>\n<g font-family=\"Arial,sans-serif\" fill=\"#555\" font-size=\"10\" letter-spacing=\".8\"><text x=\"190\" y=\"482\" text-anchor=\"middle\">APPLICATION</text><text x=\"410\" y=\"482\" text-anchor=\"middle\">DECISION</text></g></svg><button type=\"button\" class=\"anatomy-hotspot active\" style=\"left:28.333%;top:15.254%\" data-anatomy=\"0\" aria-label=\"01 The site\" aria-pressed=\"true\">01</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:50.333%;top:39.492%\" data-anatomy=\"1\" aria-label=\"02 The proposal\" aria-pressed=\"false\">02</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:71.167%;top:17.458%\" data-anatomy=\"2\" aria-label=\"03 The rules\" aria-pressed=\"false\">03</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:77.167%;top:38.136%\" data-anatomy=\"3\" aria-label=\"04 The effects\" aria-pressed=\"false\">04</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:18.333%;top:28.644%\" data-anatomy=\"4\" aria-label=\"05 The evidence\" aria-pressed=\"false\">05</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:18.667%;top:83.051%\" data-anatomy=\"5\" aria-label=\"06 The application\" aria-pressed=\"false\">06</button><button type=\"button\" class=\"anatomy-hotspot\" style=\"left:81.333%;top:83.051%\" data-anatomy=\"6\" aria-label=\"07 The decision\" aria-pressed=\"false\">07</button></div><div class=\"anatomy-drawing-bottom\"><span>SITE STUDY</span><span>Select a marker</span></div><div class=\"anatomy-parts\" role=\"group\" aria-label=\"Consent assessment topics\"><button type=\"button\" class=\"anatomy-part active\" data-anatomy=\"0\" aria-pressed=\"true\"><span>01</span><strong>The site</strong></button><button type=\"button\" class=\"anatomy-part \" data-anatomy=\"1\" aria-pressed=\"false\"><span>02</span><strong>The proposal</strong></button><button type=\"button\" class=\"anatomy-part \" data-anatomy=\"2\" aria-pressed=\"false\"><span>03</span><strong>The rules</strong></button><button type=\"button\" class=\"anatomy-part \" data-anatomy=\"3\" aria-pressed=\"false\"><span>04</span><strong>The effects</strong></button><button type=\"button\" class=\"anatomy-part \" data-anatomy=\"4\" aria-pressed=\"false\"><span>05</span><strong>The evidence</strong></button><button type=\"button\" class=\"anatomy-part \" data-anatomy=\"5\" aria-pressed=\"false\"><span>06</span><strong>The application</strong></button><button type=\"button\" class=\"anatomy-part \" data-anatomy=\"6\" aria-pressed=\"false\"><span>07</span><strong>The decision</strong></button></div></div><div class=\"anatomy-reading\"><div class=\"anatomy-detail\" id=\"anatomy-detail\" aria-live=\"polite\"><div class=\"anatomy-detail-inner\"><span>01 / The site</span><h3>Establish the physical and legal context.</h3><p class=\"anatomy-lead\">Planning begins with the property—not the proposed drawing.</p><p>The assessment should describe the location, site, surrounding environment and the legal interests that matter to the proposal.</p><div class=\"anatomy-list-label\">TYPICAL QUESTIONS &amp; INFORMATION</div><ul><li>Site address, legal description, title and relevant interests</li><li>Existing activity, built form, neighbouring context and access</li><li>Known constraints or matters needing further investigation</li></ul><div class=\"anatomy-caution\"><span>Key consideration</span><p>A desktop map does not confirm precise boundaries, ownership interests or site conditions.</p></div></div></div></div></div><div class=\"anatomy-bottom-note\"><p>Every proposal calls for its own assessment of rules, site conditions and effects. Read more in <a class=\"context-guide-link\" href=\"insights.html\" data-route=\"insights\">Planning Explained</a>.</p></div></div></section>";}

const approachStages = [
 {n:'01',name:'Discover',title:'Understand the brief.',lead:'A defined problem is easier to solve.',detail:'Clarify what you want to do, what decisions are being made and which site information is available. The first conversation should expose uncertainties before they become project costs.',items:['Proposed use, scale and desired outcomes','Property address, ownership and existing information','Timing, budget assumptions and decision points'],client:'Your goal, site address, any sketches, title or existing consent documents.',scope:'Agree the planning scope, the specialist inputs needed and when we can bring them in.',deliverable:'Project brief and an initial information-request list.',specialists:'We identify which specialists the project needs and when to bring them in.'},
 {n:'02',name:'Verify',title:'Establish the site context.',lead:'Check the framework before testing options.',detail:'Review the planning instruments relevant to the site and proposal. Mapping is a starting point, not proof that a hazard, rule or restriction does or does not apply.',items:['Current planning zones, overlays and designations','Title interests, existing consents and site records','Mapped hazards, access, infrastructure and gaps'],client:'Available title, survey and property reports; authorisation to request records where needed.',scope:'Identify relevant planning provisions, potential information gaps and consultation points.',deliverable:'A site context and constraints summary, with assumptions and sources recorded.',specialists:'We can coordinate survey, servicing and hazard checks when site records or maps leave questions open.'},
 {n:'03',name:'Test',title:'Explore feasible pathways.',lead:'An informed option beats an expensive assumption.',detail:'Consider whether the intended activity may be permitted, require a resource consent, or need a different design pathway. A feasibility view identifies questions to resolve; it is not an approval forecast.',items:['Activity status and consent triggers','Development standards and possible infringements','Potential environmental effects and design responses'],client:'Concept dimensions, use details and practical project priorities.',scope:'Compare planning pathways and flag effects or constraints needing more analysis.',deliverable:'Options and risk register with next investigations.',specialists:'We bring in design, surveying or engineering advice as needed to test the options before you commit.'},
 {n:'04',name:'Develop',title:'Build the assessment.',lead:'The story should follow the evidence.',detail:'Translate the preferred design into a clear planning case. Where resource consent is required, prepare proportionate environmental-effects assessment and consider objectives, policies and assessment criteria applicable at lodgement.',items:['Description of activity and existing environment','Rules and policy assessment','Effects, mitigation and possible conditions'],client:'Updated drawings, project specifications and other confirmed proposal information.',scope:'Prepare planning components and identify evidence needed to support statements.',deliverable:'Draft planning assessment and AEE framework, tailored to the proposal.',specialists:'We prepare the planning assessment and coordinate the drawings and technical reports that support it.'},
 {n:'05',name:'Coordinate',title:'Align every supporting input.',lead:'One coherent submission is better than disconnected reports.',detail:'Check consistency between site plans, written descriptions, planning assessments and specialist reports. We bring in the appropriate specialists where their input is needed. Each remains responsible for their own design, technical or legal advice.',items:['Consistency of drawings, scales and description','Specialist findings and proposed mitigation','Outstanding matters and documentation checks'],client:'Current design set, specialist reports and decisions on design changes.',scope:'Coordinate information and check planning narrative against supporting documents.',deliverable:'Consolidated application pack and outstanding-items register.',specialists:'We work with the specialists to check that drawings, reports and the planning assessment describe the same proposal.'},
 {n:'06',name:'Lodge',title:'Submit with clarity.',lead:'Completeness supports a smoother assessment.',detail:'Where instructed, compile and lodge relevant resource consent documentation through the appropriate council process. Council checks completeness and may request more information or further documentation.',items:['Correct forms, plans and applicant details','AEE and required supporting assessments','Council completeness queries and fees'],client:'Applicant authorisations, final plans, required signatures and council fees.',scope:'Coordinate lodgement information and maintain a clear application record.',deliverable:'Lodged resource consent application and document register, where included in the agreed scope.',specialists:'Where lodgement is in scope, we submit the coordinated package and follow up with the specialists if anything is missing.'},
 {n:'07',name:'Respond',title:'Navigate what follows.',lead:'A decision is a milestone, not a guarantee.',detail:'During council assessment, questions, further-information requests, notification issues or conditions may arise. The response should be evidence-led and proportionate. Council remains responsible for consent decisions.',items:['Requests for further information and clarifications','Conditions, design responses and decisions','Any next approvals or implementation matters'],client:'Timely project decisions and agreement on any additional specialist work.',scope:'Prepare planning responses, coordinate updated information and explain council outcomes.',deliverable:'Response record and a practical next-steps summary.',specialists:'When Council raises a technical question, we bring the relevant specialist back in and coordinate one response.'}
];
function stagePanel(i){let s=approachStages[i];return `<div class="stage-content stage-v04" data-stage-panel="${i}"><div class="stage-main"><span class="stage-num">${s.n} / 07 — THE PLANNING JOURNEY</span><h3>${s.title}</h3><p class="stage-lead">${s.lead}</p><p>${s.detail}</p><div class="stage-examines"><span>KEY CONSIDERATIONS</span><ul>${s.items.map(t=>`<li>${t}</li>`).join('')}</ul></div></div><div class="stage-side stage-deliverables"><div class="stage-diagram-head"><span>FIELD NOTES / ${s.n}</span><span>KOVA</span></div><div class="technical-illustration"><span class="technical-cross cross-a">+</span><span class="technical-cross cross-b">+</span><div class="technical-ring"><span>${s.n}</span></div><div class="technical-line line-a"></div><div class="technical-line line-b"></div><span class="technical-caption">KOVA / PROCESS STUDY</span></div><div class="stage-meta-block"><span>WHAT THE CLIENT PROVIDES</span><p>${s.client}</p></div><div class="stage-meta-block"><span>PLANNING SUPPORT</span><p>${s.scope}</p></div><div class="stage-meta-block"><span>TYPICAL OUTPUT</span><p>${s.deliverable}</p></div><div class="stage-meta-block"><span>SPECIALIST INPUTS WE COORDINATE</span><p>${s.specialists}</p></div></div></div><div class="stage-controls"><button type="button" data-stage-prev="${Math.max(0,i-1)}" ${i===0?'disabled':''}>← PREVIOUS STAGE</button><div class="stage-progress" aria-label="Stage ${i+1} of 7"><span style="width:${(i+1)/approachStages.length*100}%"></span></div><button type="button" data-stage-next="${Math.min(i+1,approachStages.length-1)}" ${i===approachStages.length-1?'disabled':''}>NEXT STAGE →</button></div>`;}

function approach(){return "<section class=\"page-mast approach-mast\"><div class=\"shell\"><p class=\"kicker\">Our approach</p><div class=\"mast-grid\"><h1>From first questions<br>to informed decisions.</h1><p class=\"mast-intro\">Complex questions become clear decisions, made in the right order.</p></div></div></section><figure class=\"interior-photo approach-photo\"><img src=\"assets/urban-context.svg\" alt=\"Residential streets and neighbourhood form\" fetchpriority=\"high\"></figure>\n<section class=\"approach-intro page-section\"><div class=\"shell\"><p class=\"kicker\">Our Method</p><div class=\"large-quote\"><span>“</span><p>Understand the place.<br>Interrogate the possibilities.<br><em>Make the next move count.</em></p></div><div class=\"approach-intro-note\"><p>Planning brings evidence, regulation and ambition into the same conversation. Each stage should make the next decision clearer.</p><img class=\"kova-drawing-img\" src=\"assets/study-contours.svg\" loading=\"lazy\" alt=\"site contours in fine linework\"></div></div></section>\n<section class=\"stages-section\"><div class=\"shell\"><p class=\"kicker\">Seven Stages</p><div class=\"stages-heading\"><h2>Seven stages,<br>one clear direction.</h2><p>From the first conversation to council assessment, each stage has a purpose. Explore how the process unfolds and what it asks of the project.</p></div><div class=\"stage-tabs\" role=\"tablist\" aria-label=\"Planning process stages\"><button role=\"tab\" type=\"button\" data-stage=\"0\" aria-selected=\"true\" class=\"stage-tab active\"><small>01</small><span>Discover</span></button><button role=\"tab\" type=\"button\" data-stage=\"1\" aria-selected=\"false\" class=\"stage-tab \"><small>02</small><span>Verify</span></button><button role=\"tab\" type=\"button\" data-stage=\"2\" aria-selected=\"false\" class=\"stage-tab \"><small>03</small><span>Test</span></button><button role=\"tab\" type=\"button\" data-stage=\"3\" aria-selected=\"false\" class=\"stage-tab \"><small>04</small><span>Develop</span></button><button role=\"tab\" type=\"button\" data-stage=\"4\" aria-selected=\"false\" class=\"stage-tab \"><small>05</small><span>Coordinate</span></button><button role=\"tab\" type=\"button\" data-stage=\"5\" aria-selected=\"false\" class=\"stage-tab \"><small>06</small><span>Lodge</span></button><button role=\"tab\" type=\"button\" data-stage=\"6\" aria-selected=\"false\" class=\"stage-tab \"><small>07</small><span>Respond</span></button></div><div id=\"stage-viewport\" role=\"tabpanel\" aria-live=\"polite\"><div class=\"stage-content stage-v04\" data-stage-panel=\"0\"><div class=\"stage-main\"><span class=\"stage-num\">01 / 07 — THE PLANNING JOURNEY</span><h3>Understand the brief.</h3><p class=\"stage-lead\">A defined problem is easier to solve.</p><p>Clarify what you want to do, what decisions are being made and which site information is available. The first conversation should expose uncertainties before they become project costs.</p><div class=\"stage-examines\"><span>KEY CONSIDERATIONS</span><ul><li>Proposed use, scale and desired outcomes</li><li>Property address, ownership and existing information</li><li>Timing, budget assumptions and decision points</li></ul></div></div><div class=\"stage-side stage-deliverables\"><div class=\"stage-diagram-head\"><span>FIELD NOTES / 01</span><span>KOVA</span></div><div class=\"technical-illustration\"><span class=\"technical-cross cross-a\">+</span><span class=\"technical-cross cross-b\">+</span><div class=\"technical-ring\"><span>01</span></div><div class=\"technical-line line-a\"></div><div class=\"technical-line line-b\"></div><span class=\"technical-caption\">KOVA / PROCESS STUDY</span></div><div class=\"stage-meta-block\"><span>WHAT THE CLIENT PROVIDES</span><p>Your goal, site address, any sketches, title or existing consent documents.</p></div><div class=\"stage-meta-block\"><span>PLANNING SUPPORT</span><p>Agree the planning scope, the specialist inputs needed and when we can bring them in.</p></div><div class=\"stage-meta-block\"><span>TYPICAL OUTPUT</span><p>Project brief and an initial information-request list.</p></div><div class=\"stage-meta-block\"><span>SPECIALIST INPUTS WE COORDINATE</span><p>We identify which specialists the project needs and when to bring them in.</p></div></div></div><div class=\"stage-controls\"><button type=\"button\" data-stage-prev=\"0\" disabled=\"\">← PREVIOUS STAGE</button><div class=\"stage-progress\" aria-label=\"Stage 1 of 7\"><span style=\"width:14.285714285714285%\"></span></div><button type=\"button\" data-stage-next=\"1\">NEXT STAGE →</button></div></div></div></section>\n\n<noscript><p id=\"anatomy-of-consent\" class=\"shell\"><a href=\"expertise.html#anatomy-of-consent\">Find Anatomy of a Consent on Expertise.</a></p></noscript><section class=\"process-trust\"><div class=\"shell process-trust-inner\"><div><span>WHAT TO EXPECT</span><h2>No false<br>promises.<br><em>Clearer decisions.</em></h2></div><div><p>Clarity is built deliberately: by knowing what is established, what remains uncertain and who is best placed to resolve it.</p><p>We lead the planning work and bring in designers, surveyors and engineers when needed. We coordinate their work with the planning assessment so the application is ready to progress as one package.</p><a class=\"text-link\" href=\"expertise.html?view=coordination#project-coordination\" data-route=\"expertise\">Explore project coordination<span aria-hidden=\"true\"><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></span></a></div></div></section>";}

const guides = {
 zoning:{n:'01',kind:'SITE RULES',title:'Zoning is only the beginning.',sub:'Why a zoning label is the first question, not the final answer.',intro:'Zoning provides a useful starting point, but it does not tell the full development story. The detail lies in what the proposal triggers and which other controls apply.',blocks:[
  ['01 / START WITH THE ZONE','The zone identifies intended land uses and development outcomes. Its rules may address matters such as building height, setbacks, site coverage and density. But a permitted outcome depends on the whole proposal meeting the relevant provisions.'],
  ['02 / CHECK OVERLAYS AND OTHER CONTROLS','Overlays, precinct provisions, qualifying matters and regional controls may introduce further restrictions or assessment requirements. A site can look straightforward on a zoning map while being affected by other rules.'],
  ['03 / CONSIDER THE REAL SITE','Access, topography, stormwater, existing structures and legal interests can influence what can practically be achieved, even when the zone looks favourable.'],
  ['04 / MAKE AN INFORMED FIRST MOVE','Before investing in detailed designs, review the current planning provisions alongside key physical and title information. Record uncertainties rather than assuming the maximum theoretical yield is achievable.']
 ],sources:[[sourceLinks.resources,'Ministry for the Environment — Resource consent applications'],[sourceLinks.unitary,'Auckland Council — Unitary Plan map viewer']],next:['expertise?focus=feasibility','See how KOVA approaches site feasibility']},
 constraints:{n:'02',kind:'SITE FEASIBILITY',title:'Why some sites are harder to develop.',sub:'The difference between having an idea and knowing whether it can work.',intro:'Two properties with similar zoning can have very different development prospects. Planning decisions become more useful when they reflect the real conditions of the site.',blocks:[
  ['01 / LAND AND ACCESS','Slope, lot shape, vehicle access, servicing corridors and existing buildings can affect the scale and layout of a proposal. The site is a physical place, not just an address.'],
  ['02 / HAZARDS AND INFRASTRUCTURE','Flood hazards, overland flow paths, drainage, wastewater capacity and ground conditions may call for technical input. The availability of services should be checked rather than assumed.'],
  ['03 / LEGAL AND PLANNING LIMITS','Easements, covenants, consent notices and existing approvals may influence options alongside zoning and other planning rules. Some matters require legal or engineering advice.'],
  ['04 / PRIORITISE THE UNKNOWN','A useful early review does not promise an approval. It identifies the issues most likely to affect cost, design or timing, and recommends the next investigation before commitments increase.']
 ],sources:[[sourceLinks.resources,'Ministry for the Environment — Applying for consent'],[sourceLinks.unitary,'Auckland Council — Unitary Plan map viewer']],next:['expertise?focus=feasibility','Explore site feasibility support']},
 consents:{n:'03',kind:'APPROVALS',title:'Resource consent vs building consent.',sub:'Two approvals that answer different questions.',intro:'These terms are often used together, but they assess different things. Recognising the difference early helps keep planning and design work on the right path.',blocks:[
  ['01 / RESOURCE CONSENT','A resource consent concerns land use, subdivision or an activity that needs approval under applicable resource-management controls. It can involve rules, policies, environmental effects and supporting specialist evidence.'],
  ['02 / BUILDING CONSENT','A building consent relates to the construction work and whether submitted plans and specifications meet Building Code requirements. Some work may be exempt from a building consent, but Building Code obligations can still apply.'],
  ['03 / BOTH, ONE OR NEITHER','A proposal may need both approvals, just one, or neither. Permitted development under planning controls is not automatically exempt from building consent, and a resource consent does not replace technical building approval.'],
  ['04 / THE PRACTICAL QUESTION','Identify the proposed activity, its location, the applicable rules and the building work involved before settling your documentation pathway. Planning and building professionals have distinct roles.']
 ],sources:[[sourceLinks.resources,'Ministry for the Environment — Resource consent guide'],[sourceLinks.building,'MBIE — Building consent guidance']],next:['expertise?focus=building','See what building consent coordination covers']},
 aee:{n:'04',kind:'ENVIRONMENTAL EFFECTS',title:'What does an AEE actually explain?',sub:'A clear account of a proposal and the effects it may create.',intro:'An Assessment of Environmental Effects (AEE) is not simply a formality. It helps explain a proposed activity, what it might change, and how relevant adverse effects will be addressed.',blocks:[
  ['01 / THE PROPOSAL AND ITS CONTEXT','An AEE starts with a clear description of what is proposed and the environment where it would occur. The questions depend on the activity, site conditions and applicable planning framework.'],
  ['02 / THE EFFECTS','Relevant effects might involve neighbouring amenity, traffic, earthworks, stormwater, landscape, ecological or other matters. The effects considered must be appropriate to the proposal and current statutory requirements.'],
  ['03 / THE RESPONSE','An assessment identifies appropriate measures to avoid, remedy or mitigate adverse effects and refers to relevant plans and policies. KOVA can coordinate technical evidence from engineers or other specialists where it is needed.'],
  ['04 / THE RIGHT LEVEL OF DETAIL','The extent of assessment should reflect the proposal and applicable requirements. A short, straightforward proposal does not call for the same evidence as a complex development.']
 ],sources:[[sourceLinks.resources,'Ministry for the Environment — Application and AEE guidance'],[sourceLinks.aucklandChecklist,'Auckland Council — Application checklist']],next:['expertise?focus=aee','See what KOVA includes in an AEE']},
 needconsent:{n:'05',kind:'PLANNING PERMISSION',title:'Do I actually need resource consent?',sub:'How to distinguish a permitted activity from one requiring approval.',intro:'Not every change to a property needs resource consent. The question is whether the entire proposal meets the relevant rules and any applicable national direction, not whether similar work has happened next door.',blocks:[
  ['01 / DEFINE THE ACTIVITY','Describe exactly what you want to do: a new building, a changed use, extra earthworks, a second dwelling or something else. Different parts of one proposal can trigger different planning rules.'],
  ['02 / TEST THE FULL RULE SET','Check the applicable zone, activity classification and development standards, together with overlays, precincts, regional rules and relevant national environmental standards. A permitted activity must meet all applicable conditions for that pathway.'],
  ['03 / CONSIDER THE OTHER APPROVALS','Even if resource consent is not required, the project may need building consent, specialist design, landowner approvals or checks for existing title restrictions. A planning exemption is not a blanket development approval.'],
  ['04 / CONFIRM THE DECISION','Record which rules were checked and where uncertainty remains. For some permitted activities a council certificate of compliance can provide formal confirmation; investigate this before relying on informal assumptions.']
 ],sources:[['https://www.building.govt.nz/projects-and-consents/planning-a-successful-build/scope-and-design/check-if-you-need-consents/resource-consent','MBIE — Do you need resource consent?'],['https://www.planning.govt.nz/implementation-and-guidance/transitional-consenting/how-consenting-works-during-the-transition/','Planning.govt.nz — Transitional consenting']],next:['expertise?focus=resource','Explore resource consent advice']},
 subdivision:{n:'06',kind:'LAND & TITLES',title:'Can I subdivide my property?',sub:'Why creating another lot involves more than drawing a boundary.',intro:'Subdivision begins with an idea about land, but achieving separate titles can involve planning, surveying, infrastructure and legal work. A promising layout is only the start of that pathway.',blocks:[
  ['01 / IS THE SITE SUITABLE?','Check applicable subdivision controls, minimum dimensions where relevant, access, building placement, hazard exposure and the practical service connections for each proposed lot. Zoning alone does not establish subdivisibility.'],
  ['02 / WHO NEEDS TO BE INVOLVED?','A licensed cadastral surveyor will be needed for the survey and title process. Depending on the site, engineering, transport, drainage, legal and planning specialists may be needed to resolve the proposal and its consent conditions.'],
  ['03 / FROM CONSENT TO NEW TITLES','Subdivision normally involves a consent pathway, an approved survey plan under section 223 RMA and certification of conditions under section 224(c), followed by registration with Land Information New Zealand. The details depend on the proposal and current legislation.'],
  ['04 / THE FIRST USEFUL DECISION','A concept layout and feasibility review can establish whether the likely number of lots, access requirements and infrastructure costs justify more detailed survey and design work.']
 ],sources:[['https://www.linz.govt.nz/guidance/land-registration/land-registration-guide/subdivisions/subdivision-registration-requirements','LINZ — Subdivision registration requirements'],['https://www.codc.govt.nz/services/planning/subdivision-consent','Council example — Subdivision consent stages']],next:['expertise?focus=feasibility','Explore early subdivision feasibility']},
 granny:{n:'07',kind:'SMALL DWELLINGS',title:'Can I add a second dwelling?',sub:'Understanding the rules for minor dwellings and granny flats.',intro:'A second dwelling can create options for family or investment, but the applicable rules depend on the design, site and intended use. New small-dwelling exemptions have specific conditions; they are not automatic permission to build anywhere.',blocks:[
  ['01 / CHECK WHAT IS PROPOSED','A small detached standalone dwelling is not necessarily treated the same way as a house extension, a converted garage or an additional full-sized home. Start with the floor area, height, site position, services and how the dwelling will be used.'],
  ['02 / SEPARATE THE TWO EXEMPTION TESTS','A qualifying new standalone, single storey dwelling of up to 70 m² may meet the building consent exemption. The national environmental standard provides a separate permitted activity pathway for qualifying detached minor residential units. Passing one set of checks does not mean the other is met.'],
  ['03 / DESIGN, SERVICES AND NOTICES STILL MATTER','Even exempt building work must comply with the Building Code and relevant conditions. The granny-flat pathway involves licensed professionals, a project information memorandum before work and completion documentation; infrastructure and development contributions may also arise.'],
  ['04 / CHECK THE SITE BEFORE CHOOSING A PATH','Access, hazards, stormwater, wastewater, service capacity, title constraints and other planning provisions can change what is feasible. Confirm the specific pathway before commissioning final drawings or construction.']
 ],sources:[['https://www.building.govt.nz/projects-and-consents/planning-a-successful-build/scope-and-design/building-a-granny-flat-resources/homeowners','MBIE — Granny flat guidance updated October 2026'],['https://www.planning.govt.nz/implementation-and-guidance/transitional-consenting/national-direction-changes-that-affect-consenting/','Planning.govt.nz — Detached minor residential unit standards']],next:['expertise?focus=feasibility','Explore the site feasibility questions']},
 documents:{n:'08',kind:'PREPARING AN APPLICATION',title:'What plans and reports will I need?',sub:'The drawings, evidence and specialists behind a sound application.',intro:'A well-prepared consent application explains the proposal clearly enough for the right questions to be assessed. What is required depends on the site, the activity and the effects that need to be considered.',blocks:[
  ['01 / START WITH ACCURATE SITE INFORMATION','Establish property boundaries, existing buildings, access, title interests, relevant planning provisions and any known hazards. A property file, record of title and appropriate site measurements can avoid design assumptions becoming application problems.'],
  ['02 / SHOW WHAT WILL CHANGE','Site and floor plans, elevations, earthworks details, servicing layouts or subdivision drawings may be needed. Appropriate design or drafting professionals prepare the drawings; the required level of detail is driven by the proposal and the consent pathway.'],
  ['03 / EXPLAIN THE PLANNING CASE','Applications under the RMA commonly include an Assessment of Environmental Effects and a planning assessment against relevant provisions. The scope should address matters the law permits the decision-maker to consider and be proportionate to the proposal.'],
  ['04 / BRING IN SPECIALISTS WHERE THEY ADD VALUE','An engineer, surveyor, transport adviser, arborist, ecologist or other expert may need to provide evidence. KOVA can identify the reports needed and coordinate the specialists who prepare them so the documents support one application.']
 ],sources:[['https://environment.govt.nz/publications/applying-for-a-resource-consent/consent-process/','Ministry for the Environment — Preparing an application'],['https://environment.govt.nz/guides/making-an-application-for-resource-consent/','Ministry for the Environment — Application guidance']],next:['expertise?focus=resource','See what a resource consent application includes']},
 neighbours:{n:'09',kind:'PEOPLE & EFFECTS',title:'Will my neighbours need to approve?',sub:'Affected persons, written approvals and notification explained.',intro:'Neighbours are an important part of a place, but not every consent application requires their signature. Whether written approval or notification is relevant depends on the proposal, the current legal tests and how the council assesses effects.',blocks:[
  ['01 / APPROVAL IS NOT AUTOMATIC','A neighbour being nearby does not itself mean written approval is legally necessary. The council determines who may be affected and whether notification is required under the applicable statutory framework.'],
  ['02 / THE THREE NOTIFICATION PATHS','An application may be non-notified, limited notified to affected parties, or publicly notified. The tests depend on planning rules, national direction, adverse effects that may lawfully be considered and relevant notification provisions.'],
  ['03 / WHAT WRITTEN APPROVAL MEANS','When a person gives valid written approval, the council generally disregards effects on that person for relevant consent decisions. Those being asked to approve should understand the proposal and its effects; approval should not be treated as a casual signature.'],
  ['04 / ENGAGE THOUGHTFULLY, NOT AUTOMATICALLY','Good neighbour communication can resolve misunderstandings before they become project disputes. That is different from assuming every proposal requires consultation or that obtaining approval guarantees a consent outcome.']
 ],sources:[['https://environment.govt.nz/guides/getting-involved-in-the-resource-consent-process/','Ministry for the Environment — Affected parties and notification'],['https://www.planning.govt.nz/implementation-and-guidance/transitional-consenting/changes-to-the-rma/','Planning.govt.nz — Transitional RMA changes']],next:['expertise?focus=resource','Explore the planning assessment pathway']},
 timecost:{n:'10',kind:'PROJECT REALITIES',title:'How long will consent take, and what will it cost?',sub:'What affects council processing, fees and project programmes.',intro:'Time and cost depend on far more than the application form. A clear early brief can help identify the investigations, design work and council steps likely to shape the programme.',blocks:[
  ['01 / SEPARATE PREPARATION FROM PROCESSING','Before lodgement there may be planning reviews, drawings, specialist reports and consultations. Council statutory processing periods are not the whole project programme and should not be presented as a guaranteed completion date.'],
  ['02 / KNOW WHAT CAN PAUSE THE CLOCK','Under the current transitional RMA pathway, a standard non-notified consent commonly has a statutory 20-working-day processing timeframe, but information requests, extensions and notification can alter the elapsed time. More complex or notified proposals can take considerably longer.'],
  ['03 / BUDGET FOR DIFFERENT COST TYPES','A project can involve consultant fees, council deposits and processing charges, technical reports, application revisions and potential development contributions or engineering works. Check the current council fee schedule and ask which charges are fixed, are deposits, or depend on the actual processing work.'],
  ['04 / REDUCE AVOIDABLE UNCERTAINTY','Check the site early, settle the project scope, identify necessary specialists and lodge an adequately supported application. Even careful preparation cannot guarantee council timing or approval, but it can make the next decisions less speculative.']
 ],sources:[['https://environment.govt.nz/publications/applying-for-a-resource-consent/timeframes/','Ministry for the Environment — Statutory processing timeframes'],['https://www.aucklandcouncil.govt.nz/en/building-and-consents/resource-consents/resource-consent-fees-deposits.html','Auckland Council — Resource consent fees and deposits']],next:['expertise?focus=resource','See what KOVA can scope for a resource consent']}

};
const guideSlugs = {"zoning": "zoning", "constraints": "site-constraints", "consents": "resource-vs-building-consent", "aee": "assessment-of-environmental-effects", "needconsent": "do-i-need-resource-consent", "subdivision": "subdivision", "granny": "second-dwellings", "documents": "consent-plans-and-reports", "neighbours": "neighbour-approval", "timecost": "consent-time-and-cost"};
function insightListing(){return "<div class=\"guide-library\">\n<a class=\"guide-feature\" href=\"guides/zoning.html\"><figure><img src=\"assets/editorial-street.svg\" alt=\"Contemporary residential streetscape\" loading=\"eager\"></figure><div class=\"guide-feature-copy\"><span class=\"guide-category\">Start here / Site rules</span><h2>Zoning is only the beginning.</h2><p>Why a zoning label is the first question, not the final answer.</p><span class=\"guide-read\">Read guide <svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></span></div></a>\n<div class=\"guide-library-index\">\n<section class=\"guide-index-group\"><div class=\"guide-group-heading\"><h2>Understanding your site.</h2><p>Land, constraints and development potential.</p></div><div class=\"guide-index-rows\"><a class=\"guide-index-link\" href=\"guides/site-constraints.html\"><div><h3>Why some sites are harder to develop.</h3><p>The difference between having an idea and knowing whether it can work.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/subdivision.html\"><div><h3>Can I subdivide my property?</h3><p>Why creating another lot involves more than drawing a boundary.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/second-dwellings.html\"><div><h3>Can I add a second dwelling?</h3><p>Understanding the rules for minor dwellings and granny flats.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a></div></section>\n<section class=\"guide-index-group\"><div class=\"guide-group-heading\"><h2>Approvals &amp; assessment.</h2><p>How the planning and consenting system works.</p></div><div class=\"guide-index-rows\"><a class=\"guide-index-link\" href=\"guides/resource-vs-building-consent.html\"><div><h3>Resource consent vs building consent.</h3><p>Two approvals that answer different questions.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/do-i-need-resource-consent.html\"><div><h3>Do I actually need resource consent?</h3><p>How to distinguish a permitted activity from one requiring approval.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/assessment-of-environmental-effects.html\"><div><h3>What does an AEE actually explain?</h3><p>A clear account of a proposal and the effects it may create.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a></div></section>\n<section class=\"guide-index-group\"><div class=\"guide-group-heading\"><h2>Preparing a project.</h2><p>Evidence, neighbours, time and cost.</p></div><div class=\"guide-index-rows\"><a class=\"guide-index-link\" href=\"guides/consent-plans-and-reports.html\"><div><h3>What plans and reports will I need?</h3><p>The drawings, evidence and specialists behind a sound application.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/neighbour-approval.html\"><div><h3>Will my neighbours need to approve?</h3><p>Affected persons, written approvals and notification explained.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/consent-time-and-cost.html\"><div><h3>How long will consent take, and what will it cost?</h3><p>What affects council processing, fees and project programmes.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a></div></section>\n</div></div>";}
const guideSources = {
  "zoning": [
    [
      "https://unitaryplanmaps.aucklandcouncil.govt.nz/upviewer/",
      "Auckland Council · Unitary Plan maps"
    ],
    [
      "https://environment.govt.nz/publications/understanding-the-rma-and-how-to-get-involved/when-you-need-a-resource-consent/",
      "Ministry for the Environment · When you need resource consent"
    ]
  ],
  "constraints": [
    [
      "https://unitaryplanmaps.aucklandcouncil.govt.nz/upviewer/",
      "Auckland Council · Unitary Plan maps"
    ],
    [
      "https://www.linz.govt.nz/products-services/land-records/types-land-records/property-title",
      "LINZ · Property titles"
    ]
  ],
  "consents": [
    [
      "https://environment.govt.nz/publications/applying-for-a-resource-consent/",
      "Ministry for the Environment · Applying for resource consent"
    ],
    [
      "https://www.building.govt.nz/projects-and-consents/apply-for-building-consent",
      "MBIE · Applying for building consent"
    ]
  ],
  "aee": [
    [
      "https://environment.govt.nz/guides/making-an-application-for-resource-consent/",
      "Ministry for the Environment · Resource consent applications and AEEs"
    ]
  ],
  "needconsent": [
    [
      "https://environment.govt.nz/publications/understanding-the-rma-and-how-to-get-involved/when-you-need-a-resource-consent/",
      "Ministry for the Environment · When you need resource consent"
    ],
    [
      "https://www.planning.govt.nz/implementation-and-guidance/transitional-consenting/how-consenting-works-during-the-transition/",
      "Planning.govt.nz · Consenting during the transition"
    ]
  ],
  "subdivision": [
    [
      "https://www.linz.govt.nz/guidance/land-registration/land-registration-guide/subdivisions/subdivision-registration-requirements",
      "LINZ · Subdivision registration requirements"
    ],
    [
      "https://unitaryplanmaps.aucklandcouncil.govt.nz/upviewer/",
      "Auckland Council · Unitary Plan maps"
    ]
  ],
  "granny": [
    [
      "https://www.building.govt.nz/projects-and-consents/planning-a-successful-build/scope-and-design/check-if-you-need-consents/building-work-that-doesnt-need-a-building-consent/granny-flats-exemption-guidance-and-resources",
      "MBIE · Granny flats building consent exemption"
    ],
    [
      "https://environment.govt.nz/acts-and-regulations/legislation/nes-dmru/",
      "Ministry for the Environment · Detached minor residential unit standards"
    ]
  ],
  "documents": [
    [
      "https://environment.govt.nz/guides/making-an-application-for-resource-consent/",
      "Ministry for the Environment · Application guidance"
    ],
    [
      "https://environment.govt.nz/publications/applying-for-a-resource-consent/consent-process/",
      "Ministry for the Environment · The consent process"
    ]
  ],
  "neighbours": [
    [
      "https://environment.govt.nz/publications/information-for-affected-persons/what-does-giving-written-approval-involve/",
      "Ministry for the Environment · Written approval"
    ],
    [
      "https://www.planning.govt.nz/implementation-and-guidance/transitional-consenting/how-consenting-works-during-the-transition/",
      "Planning.govt.nz · Consenting during the transition"
    ]
  ],
  "timecost": [
    [
      "https://environment.govt.nz/publications/applying-for-a-resource-consent/timeframes/",
      "Ministry for the Environment · Processing timeframes"
    ],
    [
      "https://www.planning.govt.nz/implementation-and-guidance/transitional-consenting/how-consenting-works-during-the-transition/",
      "Planning.govt.nz · Consenting during the transition"
    ]
  ]
};
const guideReviewed = '2026-11-16';
function officialGuideLinks(key){return `<section class="explainer-sources"><h3>Official sources</h3><ul>${guideSources[key].map(([href,label])=>`<li><a href="${href}">${label}</a></li>`).join('')}</ul></section>`;}
function guideMarkup(key){const g=guides[key];return `<article class="full-article explainer-detail"><button type="button" class="article-back" data-back-guides>← BACK TO ALL EXPLAINERS</button><header><span>PLANNING EXPLAINED / ${g.kind}</span><h2>${g.title}</h2><p>${g.sub}</p><p class="guide-reviewed">Reviewed <time datetime="${guideReviewed}">16 November 2026</time></p></header><div class="article-body"><div><span>THE QUESTION</span><p>${g.intro}</p></div><div>${g.blocks.map(b=>`<section><h3>${b[0]}</h3><p>${b[1]}</p></section>`).join('')}${officialGuideLinks(key)}<section class="explainer-next" aria-label="Related planning service">${A(g.next[0],g.next[1],'text-link')}</section></div></div></article>`;}
function insights(){return "<section class=\"page-mast journal-mast\"><div class=\"shell\"><p class=\"kicker\">Planning guides</p><div class=\"mast-grid\"><h1>Planning, explained.</h1><p class=\"mast-intro\">Clear answers to the questions that shape land, development and what comes next. Ten practical Auckland planning guides.</p></div></div></section>\n<section class=\"page-section insights-content\"><div class=\"shell\"><div id=\"insights-viewport\"><div class=\"guide-library\">\n<a class=\"guide-feature\" href=\"guides/zoning.html\"><figure><img src=\"assets/editorial-street.svg\" alt=\"Contemporary residential streetscape\" loading=\"eager\"></figure><div class=\"guide-feature-copy\"><span class=\"guide-category\">Start here / Site rules</span><h2>Zoning is only the beginning.</h2><p>Why a zoning label is the first question, not the final answer.</p><span class=\"guide-read\">Read guide <svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></span></div></a>\n<div class=\"guide-library-index\">\n<section class=\"guide-index-group\"><div class=\"guide-group-heading\"><h2>Understanding your site.</h2><p>Land, constraints and development potential.</p></div><div class=\"guide-index-rows\"><a class=\"guide-index-link\" href=\"guides/site-constraints.html\"><div><h3>Why some sites are harder to develop.</h3><p>The difference between having an idea and knowing whether it can work.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/subdivision.html\"><div><h3>Can I subdivide my property?</h3><p>Why creating another lot involves more than drawing a boundary.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/second-dwellings.html\"><div><h3>Can I add a second dwelling?</h3><p>Understanding the rules for minor dwellings and granny flats.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a></div></section>\n<section class=\"guide-index-group\"><div class=\"guide-group-heading\"><h2>Approvals &amp; assessment.</h2><p>How the planning and consenting system works.</p></div><div class=\"guide-index-rows\"><a class=\"guide-index-link\" href=\"guides/resource-vs-building-consent.html\"><div><h3>Resource consent vs building consent.</h3><p>Two approvals that answer different questions.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/do-i-need-resource-consent.html\"><div><h3>Do I actually need resource consent?</h3><p>How to distinguish a permitted activity from one requiring approval.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/assessment-of-environmental-effects.html\"><div><h3>What does an AEE actually explain?</h3><p>A clear account of a proposal and the effects it may create.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a></div></section>\n<section class=\"guide-index-group\"><div class=\"guide-group-heading\"><h2>Preparing a project.</h2><p>Evidence, neighbours, time and cost.</p></div><div class=\"guide-index-rows\"><a class=\"guide-index-link\" href=\"guides/consent-plans-and-reports.html\"><div><h3>What plans and reports will I need?</h3><p>The drawings, evidence and specialists behind a sound application.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/neighbour-approval.html\"><div><h3>Will my neighbours need to approve?</h3><p>Affected persons, written approvals and notification explained.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a><a class=\"guide-index-link\" href=\"guides/consent-time-and-cost.html\"><div><h3>How long will consent take, and what will it cost?</h3><p>What affects council processing, fees and project programmes.</p></div><svg class=\"kova-line-arrow\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 26L26 6M10 6h16v16\"/></svg></a></div></section>\n</div></div></div></div></section>\n<section class=\"information-banner\"><div class=\"shell info-banner-inner\"><div><span>IMPORTANT CONTEXT</span><h2>Every site<br><em>is different.</em></h2></div><p>Planning begins with context. What applies to a particular property depends on current rules, site conditions and any necessary specialist assessments.</p></div></section>";}

function about(){return "<section class=\"page-mast about-mast\"><div class=\"shell\"><p class=\"kicker\">About KOVA</p><div class=\"mast-grid\"><h1>The thinking<br>behind places.</h1><p class=\"mast-intro\">An enduring curiosity about how places grow — and the decisions that shape what they become.</p></div></div></section><figure class=\"about-photo\"><img src=\"assets/urban-context.svg\" loading=\"lazy\" alt=\"urban neighbourhood in the Auckland landscape\"><figcaption>Urban context</figcaption></figure>\n<section class=\"about-intro-panel\"><div class=\"shell about-intro-grid\">\n <div class=\"about-column-id\"><span>THE KOVA PERSPECTIVE</span><div class=\"about-symbol\" aria-label=\"KOVA abstract planning emblem\"><img src=\"assets/kova-wave.svg\" alt=\"\" loading=\"lazy\"></div></div>\n <div class=\"about-intro-copy\"><h2>The future of a place begins long before construction.</h2><p class=\"about-lead\">Cities are living, evolving environments. They grow through the ambitions of individuals, the changing needs of communities and the development of industries.</p><p>Every building, street and neighbourhood begins with an idea, an opportunity and a series of decisions about what a place could become. The thinking that turns possibility into reality is what makes planning meaningful.</p></div>\n</div></section>\n<section class=\"about-chapter about-founder\"><div class=\"shell about-chapter-grid\">\n <div class=\"about-aside\"><span>02 / THE FOUNDER</span><div class=\"about-founder-name\">SHEHAAB KHAN<small>FOUNDER / KOVA PLANNING CO.</small></div><div class=\"about-credential\">BACHELOR OF URBAN PLANNING <span>(HONOURS)</span><small>UNIVERSITY OF AUCKLAND</small></div></div>\n <div class=\"about-body\"><h2>Curious about<br><em>what could be.</em></h2><p>It was this relationship between possibility and reality that drew me to urban planning.</p><p>I completed a <strong>Bachelor of Urban Planning (Honours) at the University of Auckland</strong>, developing a deeper appreciation for the connections between people, land, infrastructure, industry and the built environment.</p><p>What interests me is the thought behind development: why cities grow the way they do, how challenges are navigated and how an initial idea can become something meaningful.</p><blockquote>Behind every development is something more than land and construction. There is an ambition to create something that did not exist before.</blockquote></div>\n</div></section>\n<section class=\"about-chapter about-purpose\"><div class=\"shell about-chapter-grid\">\n <div class=\"about-aside\"><span>03 / THE PURPOSE</span><div class=\"about-drawing\"><img class=\"kova-drawing-img\" src=\"assets/study-streetscape.svg\" loading=\"lazy\" alt=\"streetscape drawn in fine architectural linework\"></div></div>\n <div class=\"about-body\"><h2>Understand the<br><em>possibilities.</em></h2><p>I founded KOVA Planning Co. to bring that curiosity and considered perspective into the planning and development process.</p><p>Every site sits between opportunity and constraint. Its potential can only be understood by considering the planning framework, environment, infrastructure, practical construction questions and the people a project may affect.</p><p>KOVA helps clients understand what a site can support, what approvals are needed and what to check before committing. We lead the planning work and bring in independent designers, surveyors and engineers when needed, giving clients one point of contact for the application package.</p><p>Because good planning is more than permission. It is asking better questions before shaping what comes next.</p></div>\n</div></section>";}

function contact(){return "<section class=\"contact-section page-section\"><div class=\"shell\"><p class=\"kicker\">Project Enquiry</p><div class=\"contact-layout\"><div class=\"contact-message\"><h1>Let’s discuss<br>your project.</h1><p>Tell us what you are considering. Share the site address, the outcome you want, and anything you already know about the project.</p><div class=\"contact-aside\"><span>HELPFUL DETAILS</span><ul><li>Where is the site?</li><li>What are you looking to do?</li><li>What decision or approval are you unsure about?</li><li>Are there plans or existing documents?</li></ul></div></div>\n<form id=\"enquiry-form\" class=\"contact-form\" method=\"post\" action=\"https://formspree.io/f/meagavgw\">\n <div class=\"form-pair\"><label><span>Your name *</span><input name=\"name\" autocomplete=\"name\" placeholder=\"Full name\" required=\"\" maxlength=\"120\"></label><label><span>Email address *</span><input name=\"email\" type=\"email\" autocomplete=\"email\" placeholder=\"you@example.com\" required=\"\" maxlength=\"200\"></label></div>\n <div class=\"form-pair\"><label><span>Phone number</span><input name=\"phone\" type=\"tel\" autocomplete=\"tel\" placeholder=\"Optional\" maxlength=\"40\"></label><label><span>Project location</span><input name=\"location\" placeholder=\"Street, suburb or region\" maxlength=\"250\"></label></div>\n <div class=\"kova-field\"><label class=\"kova-field-label\" for=\"service-native\" id=\"service-label\">What do you need help with? *</label><select name=\"service\" id=\"service-native\" aria-labelledby=\"service-label\" required><option value=\"\" disabled=\"\" selected=\"\">Select a service</option><option>Resource consent</option><option>Building consent coordination</option><option>Architectural drawings &amp; consultant coordination</option><option>Assessment of Environmental Effects</option><option>Site feasibility</option><option>Development planning advice</option><option>General Inquiries</option></select></div>\n <label><span>Project details *</span><textarea name=\"message\" placeholder=\"What are you planning, and what would you like to understand?\" rows=\"5\" required=\"\" maxlength=\"4000\"></textarea></label>\n \n <button class=\"btn btn-dark form-submit\" type=\"submit\">Send enquiry <span><svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 25L25 7M10 7h15v15\"></path></svg></span></button><p class=\"form-under\">Your details will be processed by Formspree and received by KOVA to assess and respond to your enquiry. <a href=\"privacy.html\" data-route=\"privacy\">Read our privacy policy</a>.<span class=\"form-required\">* Required fields</span></p><p id=\"enquiry-status\" class=\"enquiry-status\" role=\"status\" aria-live=\"polite\"></p>\n </form></div></div></section>";}


// V06 maintains real-page navigation, clearer services, About, and an editorial Insights layout.
// V05 fixes the in-page anchor/hash collision that previously jumped visitors back Home.
// Chapter gateways replace generic "Next page" buttons: headings + arrow, with a clear destination.

function privacy(){return "<section class=\"page-mast privacy-mast\"><div class=\"shell\"><p class=\"kicker\">Website information</p><div class=\"mast-grid\"><h1>Privacy policy.</h1><p class=\"mast-intro\">How KOVA handles your personal information. Updated 23 December 2026.</p></div></div></section>\n<section class=\"privacy-content page-section\" id=\"privacy-statement\">\n <div class=\"shell\">\n  <p class=\"kicker\">Privacy Policy</p>\n  <div class=\"privacy-opening\"><h2>Your information matters.</h2><p>Planning involves people, places and important decisions. KOVA Planning Co. respects your privacy and is committed to handling personal information in accordance with New Zealand's Privacy Act 2020, as amended. This policy explains our approach to website visits, enquiries and planning engagements.</p></div>\n  <div class=\"privacy-chapters\">\n   <section class=\"privacy-chapter\" id=\"privacy-identity\"><div class=\"privacy-chapter-label\"><span>01 / WHO WE ARE</span></div><div><h3>KOVA Planning Co.</h3><p>KOVA Planning Co. is an independent planning consultancy based in Auckland, New Zealand. KOVA collects and holds the personal information you provide for enquiries and planning engagements. For questions about how we handle information, please contact KOVA through our <a href=\"contact.html\" data-route=\"contact\">contact page</a> and address your message to the privacy officer.</p></div></section>\n   <section class=\"privacy-chapter\" id=\"privacy-visiting\"><div class=\"privacy-chapter-label\"><span>02 / WEBSITE &amp; COOKIES</span></div><div><h3>When you browse our website.</h3><p>Our website is hosted on GitHub Pages, which records visitors' IP addresses for security purposes. For further details, see <a href=\"https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement\" target=\"_blank\" rel=\"noopener noreferrer\">GitHub's privacy statement</a>.</p><p>KOVA does not currently operate separate website analytics, advertising trackers or marketing registration tools, or set its own tracking cookies. Our fonts are hosted with the website. Third-party services may use their own technical logs or cookies as described in their policies. Links to external websites are subject to the privacy practices of those websites.</p></div></section>\n   <section class=\"privacy-chapter\" id=\"privacy-enquiries\"><div class=\"privacy-chapter-label\"><span>03 / PROJECT ENQUIRIES</span></div><div><h3>Information you choose to provide.</h3><p>Our enquiry form collects your name, email address, the service you are interested in and a description of your project. Your phone number and project location are optional. These details help us understand your request, assess whether we can assist and respond to you.</p><p>Submitting an enquiry is voluntary. The fields marked with an asterisk are required to submit the online form; if you choose not to provide sufficient information, we may be unable to respond or assess your request. Please avoid including sensitive personal information, identification documents or unnecessary details about other people.</p><p>Formspree receives and processes form submissions on our behalf and forwards them to KOVA's enquiry inbox. Submissions may be stored by Formspree and processed outside New Zealand. See <a href=\"https://formspree.io/legal/privacy-policy/\" target=\"_blank\" rel=\"noopener noreferrer\">Formspree's privacy policy</a>.</p></div></section>\n   <section class=\"privacy-chapter\" id=\"privacy-contact\"><div class=\"privacy-chapter-label\"><span>04 / PLANNING ENGAGEMENTS</span></div><div><h3>Information relating to your project.</h3><p>When you engage us, we may hold contact and billing details, correspondence, property addresses, ownership and title information, plans, reports, consent records and information about project participants or affected people, where relevant to the work.</p><p>Where lawful and necessary, information may be obtained from clients, authorised representatives, consultants, councils, public registers or other appropriate sources. Where we collect personal information about someone from another source, we will take the notification steps required by information privacy principle 3A, unless a statutory exception applies.</p><p>We use relevant information to prepare proposals and planning assessments, deliver agreed services, coordinate consultants, assist with consenting processes, communicate with clients, manage accounts and maintain business records. We do not sell personal information or use enquiries to send unrelated marketing without an appropriate lawful basis.</p></div></section>\n   <section class=\"privacy-chapter\" id=\"privacy-sharing\"><div class=\"privacy-chapter-label\"><span>05 / SHARING INFORMATION</span></div><div><h3>Only where appropriate.</h3><p>Relevant information may be shared with KOVA personnel, service providers, authorised client representatives, architectural designers, surveyors, engineers, other specialist consultants and consent authorities where necessary for the agreed work, authorised by you or otherwise permitted or required by law.</p><p>Information provided to public authorities may become part of official records, and some consent or property information may be publicly accessible or subject to statutory disclosure. KOVA cannot control how an authority handles records once information has lawfully been provided to it.</p><p>Our hosting, enquiry, email and other service providers may process information outside New Zealand. We remain responsible for personal information handled on our behalf and will take reasonable steps to ensure appropriate safeguards. Where a disclosure overseas is subject to information privacy principle 12, we will comply with its applicable requirements.</p></div></section>\n   <section class=\"privacy-chapter\" id=\"privacy-security\"><div class=\"privacy-chapter-label\"><span>06 / SECURITY &amp; RETENTION</span></div><div><h3>Protecting and keeping information.</h3><p>We take reasonable steps to protect personal information against loss, misuse, unauthorised access, alteration and disclosure. Access should be limited to people who need the information for their work. No online system can guarantee absolute security, so please agree a suitable channel with us before sending sensitive documents.</p><p>We retain personal information only for as long as necessary for the purposes for which it may lawfully be used, including project administration, professional and statutory record-keeping, accounting and resolving disputes. We will take reasonable steps to securely dispose of information that is no longer required.</p><p>If a privacy breach causes or is likely to cause serious harm, we will notify the Office of the Privacy Commissioner and affected people as required by the Privacy Act.</p></div></section>\n   <section class=\"privacy-chapter\" id=\"privacy-rights\"><div class=\"privacy-chapter-label\"><span>07 / YOUR RIGHTS</span></div><div><h3>Access, correction and complaints.</h3><p>You can request access to personal information KOVA holds about you and ask us to correct it. We may need to verify your identity before responding and will handle requests within the applicable statutory requirements. If we do not agree to a requested correction, you may ask us to attach a statement of the correction sought to the relevant information.</p><p>For privacy questions, access or correction requests, or complaints, contact our privacy officer via the <a href=\"contact.html\" data-route=\"contact\">KOVA contact form</a> (select General Inquiries and identify your message as a privacy request), or reply to an existing KOVA correspondence channel. Please initially provide only enough information for us to contact you securely.</p><p>If you are not satisfied with our response, you may contact the <a href=\"https://www.privacy.org.nz/\" target=\"_blank\" rel=\"noopener noreferrer\">Office of the Privacy Commissioner</a> for guidance or to make a complaint.</p></div></section>\n   <section class=\"privacy-chapter\" id=\"privacy-changes\"><div class=\"privacy-chapter-label\"><span>08 / POLICY UPDATES</span></div><div><h3>Keeping this current.</h3><p>We may update this policy when our website, services, service providers or personal information practices change. The current version will be available on this page.</p><p class=\"privacy-date\">LAST UPDATED / 23 DECEMBER 2026</p></div></section>\n  </div>\n  <div class=\"privacy-return\"><a href=\"contact.html\" data-route=\"contact\">Contact KOVA <svg class=\"kova-line-arrow\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M7 25L25 7M10 7h15v15\"/></svg></a><span>SHAPING WHAT COMES NEXT.</span></div>\n </div>\n</section>";}

function work(){return "<section class=\"page-mast work-mast\"><div class=\"shell\"><p class=\"kicker\">Our work</p><div class=\"mast-grid\"><h1>Planning in practice.</h1><p class=\"mast-intro\">Three Auckland projects, each shaped by different site constraints, evidence and approval pathways.</p></div></div></section><nav class=\"shell work-jump\" aria-label=\"Case studies\"><a href=\"#popes-road\">Popes Road / Takanini</a><a href=\"#kaipara-road\">Kaipara Road / Clevedon</a><a href=\"#sandstone-road\">Sandstone Road / Whitford</a></nav>\n<section class=\"work-study\" id=\"popes-road\"><div class=\"shell\">\n  <div class=\"work-index\"><span>OUR WORK / 01</span><span>PLANNING &amp; CONCEPT FEASIBILITY</span></div>\n  <header class=\"work-heading\">\n    <h2>Popes Road,<br><em>Takanini.</em></h2>\n    <p>A desktop planning assessment and a concept feasibility study looked at what could be done with the existing property before committing to design.</p>\n  </header>\n\n  <figure class=\"work-figure\">\n    <div class=\"work-sheet-title\"><span>FIG. 01 / SITE FEASIBILITY STUDY</span><span>GENERAL METHOD STUDY</span></div>\n    <img src=\"assets/work-feasibility.svg?v=3\" width=\"1040\" height=\"484\" fetchpriority=\"high\" alt=\"site diagram. A hatched hazard area, a building footprint and a dashed access route show three different questions a feasibility assessment might consider.\">\n    <figcaption>\n      <ol class=\"work-key\"><li><span>01</span> Mapped hazards</li><li><span>02</span> Building footprint</li><li><span>03</span> Vehicle access</li></ol>\n      \n    </figcaption>\n  </figure>\n\n  <div class=\"work-findings\">\n    <div class=\"work-finding-lead\"><span class=\"work-kicker\">THE TAKEAWAY</span><h2>Start with what’s already there.</h2><p>The assessment identified improvements to the existing property as the clearest option to investigate. Flooding was the main constraint. The review did not establish subdivision potential, an entitlement to another dwelling or a date for urban rezoning.</p></div>\n    <div class=\"work-details\">\n      <section><span class=\"work-kicker\">01 / DESKTOP PLANNING ASSESSMENT</span><h3>What the planning rules and site constraints meant.</h3><p>We reviewed zoning, mapped flooding, access, servicing and airport height controls. The report distinguished the rules in force at the time from proposed changes and longer term growth plans.</p></section>\n      <section><span class=\"work-kicker\">02 / CONCEPT FEASIBILITY STUDY</span><h3>How four options might fit.</h3><p>We compared refurbishing the existing home, extending it, adding a minor dwelling and replacing the main house. Indicative layouts tested siting and scale, and showed where survey, flood analysis, safe access and servicing checks would inform detailed design.</p></section>\n    </div>\n  </div>\n</div></section>\n<section class=\"work-study\" id=\"kaipara-road\" aria-labelledby=\"kaipara-road-title\"><div class=\"shell\">\n  <div class=\"work-index\"><span>OUR WORK / 02</span><span>RESOURCE CONSENT APPROVED</span></div>\n  <header class=\"work-heading\">\n    <h2 id=\"kaipara-road-title\">Kaipara Road,<br><span>Clevedon.</span></h2>\n    <p>KOVA assessed a townhouse proposal and engaged surveyors when the boundaries shown on council plans did not match those indicated on site.</p>\n  </header>\n  <figure class=\"work-figure\">\n    <div class=\"work-sheet-title\"><span>FIG. 02 / SURVEY &amp; ACCESS STUDY</span><span>GENERAL METHOD STUDY</span></div>\n    <img src=\"assets/work-survey.svg?v=2\" width=\"1040\" height=\"484\" loading=\"lazy\" alt=\"Generic site plan with three attached townhouse roofs, a parcel boundary and a dashed vehicle access route.\">\n    <figcaption><ol class=\"work-key\"><li><span>01</span> Site boundary</li><li><span>02</span> Townhouse footprints</li><li><span>03</span> Access route</li></ol></figcaption>\n  </figure>\n  <div class=\"work-findings\">\n    <div class=\"work-finding-lead\"><span class=\"work-kicker\">THE OUTCOME</span><h2>Resource consent for townhouses.</h2><p>Resource consent was granted for the townhouse proposal. The survey clarified the site boundaries before development progressed.</p></div>\n    <div class=\"work-details\">\n      <section><span class=\"work-kicker\">01 / SITE FEASIBILITY</span><h3>Identify what needed checking.</h3><p>KOVA assessed the proposal at feasibility stage and identified the boundary discrepancy as something to resolve before progressing.</p></section>\n      <section><span class=\"work-kicker\">02 / SURVEY &amp; CONSENT</span><h3>Confirm where the boundaries sit.</h3><p>We used the survey to clarify where the site boundaries sat so the townhouse proposal could be assessed against the correct site limits.</p></section>\n    </div>\n  </div>\n</div></section>\n<section class=\"work-study\" id=\"sandstone-road\" aria-labelledby=\"sandstone-road-title\"><div class=\"shell\">\n  <div class=\"work-index\"><span>OUR WORK / 03</span><span>RESOURCE CONSENT APPROVED</span></div>\n  <header class=\"work-heading\">\n    <h2 id=\"sandstone-road-title\">Sandstone Road,<br><span>Whitford.</span></h2>\n    <p>KOVA assessed a proposed house extension on a sloping site and coordinated survey and geotechnical input through the resource consent process.</p>\n  </header>\n  <figure class=\"work-figure\">\n    <div class=\"work-sheet-title\"><span>FIG. 03 / GROUND &amp; LEVELS STUDY</span><span>GENERAL METHOD STUDY</span></div>\n    <img src=\"assets/work-ground.svg\" width=\"1040\" height=\"484\" loading=\"lazy\" alt=\"Generic site section showing sloping ground, a stepped building setting and ground investigation points.\">\n    <figcaption><ol class=\"work-key\"><li><span>01</span> Ground profile</li><li><span>02</span> Building setting</li><li><span>03</span> Investigation points</li></ol></figcaption>\n  </figure>\n  <div class=\"work-findings\">\n    <div class=\"work-finding-lead\"><span class=\"work-kicker\">THE OUTCOME</span><h2>Resource consent for a house extension.</h2><p>Resource consent was granted for the extension. Geotechnical advice helped confirm how the extension could be accommodated on the sloping part of the site.</p></div>\n    <div class=\"work-details\">\n      <section><span class=\"work-kicker\">01 / SITE FEASIBILITY</span><h3>Identify what the slope meant for the extension.</h3><p>The feasibility assessment identified where specialist advice was needed to understand how the extension could sit on the site.</p></section>\n      <section><span class=\"work-kicker\">02 / SPECIALIST COORDINATION</span><h3>Use survey and geotechnical advice together.</h3><p>KOVA coordinated survey and geotechnical input so the resource consent assessment could account for the site levels and ground conditions.</p></section>\n    </div>\n  </div>\n  <div class=\"work-end\">\n    <a class=\"text-link\" href=\"contact.html\" data-route=\"contact\">Discuss a similar site <span aria-hidden=\"true\">↗</span></a>\n  </div>\n</div></section>";}

const renderers = {home,expertise,approach,work,insights,about,contact,privacy};
const seoPages={"home":["KOVA Planning Co. | Auckland Planning & Resource Consent Consultants","Independent Auckland planning consultancy for resource consents, site feasibility assessments, AEEs and building consent coordination. Discuss your property or project with KOVA."],"expertise":["Resource Consent & Site Feasibility Auckland | KOVA Planning Co.","Explore KOVA's Auckland planning services: resource consent applications, site feasibility reports, Assessment of Environmental Effects and building consent coordination."],"approach":["Our Planning & Consent Process | KOVA Planning Co.","Understand KOVA's seven-stage Auckland planning process, from site assessment and consultant coordination to consent applications and the next steps."],"work":["Auckland Planning Projects & Resource Consents | KOVA Planning Co.","Explore KOVA's site feasibility and resource consent case studies in Takanini, Clevedon and Whitford, Auckland."],"insights":["Planning Explained | Auckland Resource Consent & Development Guides | KOVA","Practical New Zealand planning guides covering Auckland zoning, resource consents, subdivision, second dwellings, site constraints, AEEs and consent costs."],"about":["About KOVA Planning Co. | Independent Auckland Planning Consultancy","Meet the founder of KOVA Planning Co., an independent Auckland planning consultancy focused on clear site feasibility and development planning advice."],"contact":["Contact KOVA Planning Co. | Auckland Planning Enquiries","Tell KOVA about your Auckland property or project. Enquire about site feasibility, resource consents, AEEs and building consent coordination."],"privacy":["Privacy Policy | KOVA Planning Co.","Read how KOVA Planning Co. handles website browsing, project enquiries, planning records and personal information under New Zealand's Privacy Act 2020."]};
const pageSchemas={"home":{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://skhan2618.github.io/Kova-Planning/#organization","name":"KOVA Planning Co.","alternateName":"KOVA Planning","url":"https://skhan2618.github.io/Kova-Planning/","logo":{"@type":"ImageObject","url":"https://skhan2618.github.io/Kova-Planning/assets/favicon.png","width":512,"height":512},"description":"Independent Auckland planning consultancy specialising in resource consents, site feasibility, environmental assessments and building consent coordination.","areaServed":{"@type":"AdministrativeArea","name":"Auckland, New Zealand"},"contactPoint":{"@type":"ContactPoint","contactType":"project enquiries","url":"https://skhan2618.github.io/Kova-Planning/contact.html","availableLanguage":"English"}},{"@type":"WebSite","@id":"https://skhan2618.github.io/Kova-Planning/#website","name":"KOVA Planning Co.","alternateName":"KOVA Planning","url":"https://skhan2618.github.io/Kova-Planning/","publisher":{"@id":"https://skhan2618.github.io/Kova-Planning/#organization"},"inLanguage":"en-NZ"}]},"expertise":{"@context":"https://schema.org","@type":"WebPage","name":"Resource Consent & Site Feasibility Auckland | KOVA Planning Co.","description":"Explore KOVA's Auckland planning services: resource consent applications, site feasibility reports, Assessment of Environmental Effects and building consent coordination.","url":"https://skhan2618.github.io/Kova-Planning/expertise.html","isPartOf":{"@id":"https://skhan2618.github.io/Kova-Planning/#website"},"about":{"@id":"https://skhan2618.github.io/Kova-Planning/#organization"},"inLanguage":"en-NZ"},"approach":{"@context":"https://schema.org","@type":"WebPage","name":"Our Planning & Consent Process | KOVA Planning Co.","description":"Understand KOVA's seven-stage Auckland planning process, from site assessment and consultant coordination to consent applications and the next steps.","url":"https://skhan2618.github.io/Kova-Planning/approach.html","isPartOf":{"@id":"https://skhan2618.github.io/Kova-Planning/#website"},"about":{"@id":"https://skhan2618.github.io/Kova-Planning/#organization"},"inLanguage":"en-NZ"},"work":{"@context":"https://schema.org","@type":"WebPage","name":"Auckland Planning Projects & Resource Consents | KOVA Planning Co.","description":"Explore KOVA's site feasibility and resource consent case studies in Takanini, Clevedon and Whitford, Auckland.","url":"https://skhan2618.github.io/Kova-Planning/work.html","isPartOf":{"@id":"https://skhan2618.github.io/Kova-Planning/#website"},"about":{"@id":"https://skhan2618.github.io/Kova-Planning/#organization"},"inLanguage":"en-NZ"},"insights":{"@context":"https://schema.org","@type":"WebPage","name":"Planning Explained | Auckland Resource Consent & Development Guides | KOVA","description":"Practical New Zealand planning guides covering Auckland zoning, resource consents, subdivision, second dwellings, site constraints, AEEs and consent costs.","url":"https://skhan2618.github.io/Kova-Planning/insights.html","isPartOf":{"@id":"https://skhan2618.github.io/Kova-Planning/#website"},"about":{"@id":"https://skhan2618.github.io/Kova-Planning/#organization"},"inLanguage":"en-NZ"},"about":{"@context":"https://schema.org","@type":"WebPage","name":"About KOVA Planning Co. | Independent Auckland Planning Consultancy","description":"Meet the founder of KOVA Planning Co., an independent Auckland planning consultancy focused on clear site feasibility and development planning advice.","url":"https://skhan2618.github.io/Kova-Planning/about.html","isPartOf":{"@id":"https://skhan2618.github.io/Kova-Planning/#website"},"about":{"@id":"https://skhan2618.github.io/Kova-Planning/#organization"},"inLanguage":"en-NZ"},"contact":{"@context":"https://schema.org","@type":"WebPage","name":"Contact KOVA Planning Co. | Auckland Planning Enquiries","description":"Tell KOVA about your Auckland property or project. Enquire about site feasibility, resource consents, AEEs and building consent coordination.","url":"https://skhan2618.github.io/Kova-Planning/contact.html","isPartOf":{"@id":"https://skhan2618.github.io/Kova-Planning/#website"},"about":{"@id":"https://skhan2618.github.io/Kova-Planning/#organization"},"inLanguage":"en-NZ"},"privacy":{"@context":"https://schema.org","@type":"WebPage","name":"Privacy Policy | KOVA Planning Co.","description":"Read how KOVA Planning Co. handles website browsing, project enquiries, planning records and personal information under New Zealand's Privacy Act 2020.","url":"https://skhan2618.github.io/Kova-Planning/privacy.html","isPartOf":{"@id":"https://skhan2618.github.io/Kova-Planning/#website"},"about":{"@id":"https://skhan2618.github.io/Kova-Planning/#organization"},"inLanguage":"en-NZ"}};
const titles = {home:'Shaping What Comes Next',expertise:'Expertise',approach:'Our Approach',work:'Our Work',insights:'Planning Explained',about:'About',contact:'Contact',privacy:'Privacy Policy'};
const parseRoute = () => {
  const file=location.pathname.split('/').pop() || 'index.html';
  const name=file==='index.html'?'home':file.replace(/\.html$/,'');
  const query=new URLSearchParams(location.search);
  const hash=location.hash.slice(1);
  if((name==='approach'&&hash==='anatomy-of-consent')||(name==='expertise'&&query.get('view')==='anatomy')){
    history.replaceState(null,'','expertise.html#anatomy-of-consent');
    return {page:'expertise',query:new URLSearchParams(),hash:'anatomy-of-consent'};
  }
  return {page:pages.includes(name)?name:'home',query,hash};
};
function landAt(hash,instant=true){
  const target=hash&&document.getElementById(hash);
  if(!target)return false;
  const heading=target.querySelector?.('h2[tabindex="-1"],h3[tabindex="-1"]');
  heading?.focus?.({preventScroll:true});
  scrollToTarget(target,instant);
  return true;
}
// On mobile the drawer must be a viewport overlay, not an absolutely positioned child of a sticky header.
// Moving it out of the header also prevents iOS from attaching it to the header's original document position.
document.body.appendChild(mobileMenu);
const updateMobileMenuPosition = () => {
  const header=document.getElementById('header');
  const bottom=header.getBoundingClientRect().bottom;
  mobileMenu.style.setProperty('--kova-menu-top', `${Math.max(0, Math.min(window.innerHeight, bottom))}px`);
};
const closeMenu = () => {mobileMenu.hidden=true;menuBtn.setAttribute('aria-expanded','false');menuBtn.setAttribute('aria-label','Open navigation');document.body.classList.remove('menu-open');};
const updateNav = page => {document.querySelectorAll('a[data-route]').forEach(el=>{let act=el.dataset.route===page&&!!el.closest?.('.desktop-nav, .mobile-drawer, .header-cta');el.classList.toggle('is-current',act);if(act&&el.closest?.('nav, .header-cta'))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')}); document.getElementById('utility-current').textContent=page==='privacy'?'INFO / PRIVACY':`${String(pages.indexOf(page)+1).padStart(2,'0')} / 07 — ${titles[page].toUpperCase()}`; document.getElementById('header-page-name').textContent=titles[page].toUpperCase(); const seo=seoPages[page];document.title=seo[0];const canonical='https://skhan2618.github.io/Kova-Planning/'+(page==='home'?'':routeFile(page));const tags=[['meta[name="description"]',seo[1]],['meta[property="og:title"]',seo[0]],['meta[property="og:description"]',seo[1]],['meta[property="og:url"]',canonical]];for(const [selector,value] of tags){document.querySelector(selector)?.setAttribute('content',value);}document.querySelector('link[rel="canonical"]')?.setAttribute('href',canonical);const schema=document.querySelector('script[type="application/ld+json"]');if(schema)schema.textContent=JSON.stringify(pageSchemas[page]);};
function mount(page,query,hash=''){
  // Content is mounted only after outgoing motion has made it invisible.
  // Reset once, without an animated scroll-to-top that competes with the fade.
  document.documentElement.style.scrollBehavior='auto';
  ROOT.innerHTML=renderers[page]();
  ROOT.setAttribute('data-page',page);
  currentPage=page;updateNav(page);
  scrollToTop(true);
  document.documentElement.scrollTop=0;document.body.scrollTop=0;
  closeMenu();
  setupReveals();
  if(page==='expertise'){
    const key=query.get('focus');
    if(key&&Object.hasOwn(topicContent,key))openService(key,true);
    else if(query.get('view')==='coordination')landAt('project-coordination');
    else if(hash)landAt(hash);
  }else if(hash)landAt(hash);
  if(page==='insights'){
    const key=query.get('guide')||query.get('article');
    if(key&&guides[key])showGuide(key,false,true);
  }
  if(page==='contact')setupForm();
  requestAnimationFrame(()=>{document.documentElement.style.scrollBehavior='';smoothScroll?.resize()});
  updateProgress();
}
function go(){
  if(busy){queuedRoute=()=>go();return;}
  const {page,query,hash}=parseRoute();
  if(page===currentPage){
    if(page==='expertise'&&query.has('focus'))openService(query.get('focus'),true);
    else if(page==='expertise'&&query.get('view')==='coordination')landAt('project-coordination');
    else if(hash)landAt(hash);
    else if(page==='insights'&&(query.has('guide')||query.has('article')))showGuide(query.get('guide')||query.get('article'),true);
    else if(page==='insights'&&guideOpen)backToGuides();
    else if(!query.toString())scrollToTop();
    return;
  }
  busy=true;
  closeMenu();
  const done=()=>{busy=false;smoothScroll?.start?.();const queued=queuedRoute;queuedRoute=null;queued?.();};
  const change=()=>{mount(page,query,hash);smoothScroll?.resize();};
  if(reduceMotion||typeof ROOT.animate!=='function'){
    try{change();}finally{done();}
    return;
  }
  smoothScroll?.stop?.();
  const animations=[];
  const fade=(from,to)=>{
    const animation=ROOT.animate([{opacity:from},{opacity:to}],{
      duration:from>to?130:270,easing:'cubic-bezier(.2,.75,.25,1)',fill:'both'
    });
    animations.push(animation);
    return animation;
  };
  const run=async()=>{
    let mounted=false;
    try{
      const outgoing=fade(1,0);
      await outgoing.finished;
      mounted=true;
      change();
      const incoming=fade(0,1);
      outgoing.cancel();
      await incoming.finished;
    }catch(error){
      if(!mounted)change();
      else console.warn('KOVA page fade interrupted',error);
    }finally{
      animations.forEach(animation=>animation.cancel());
      done();
    }
  };
  void run();
}
let revealObserver;
function setupReveals(){
  revealObserver?.disconnect();
  if(reduceMotion||typeof IntersectionObserver!=='function')return;
  const targets=ROOT.querySelectorAll('.home-intro,.home-work,.home-journal,.home-about,.section-intro,.manifesto-grid,.topic-hero,.three-steps,.large-quote,.legal-grid,.principles-grid,.insights-grid,.anatomy-intro,.anatomy-board,.document-header,.sample-grid,.scenario-header,.home-intelligence-inner,.founder-teaser-inner,.services-overview-head,.about-body,.chapter-gateway-inner,.contact-message,.about-drawing,.approach-intro-note,.team-coordination .kova-sketch');
  // Keep observing after entry. Rearm only beyond the viewport, so the fade
  // can replay in either direction without blanking text at the screen edge.
  revealObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target);}
    }
  },{threshold:0,rootMargin:'64px 0px'});
  for(const target of targets){
    const rect=target.getBoundingClientRect();
    if(rect.top<window.innerHeight+64){target.classList.add('is-visible');continue;}
    target.classList.add('reveal');
    revealObserver.observe(target);
  }
}
function openService(key,instant=false){
  if(!Object.hasOwn(topicContent,key))return;
  selectTopic(key,false,true);
  landAt('service-'+key,instant);
}
function selectTopic(key,scroll,instant=false){if(!topicContent[key])return;const viewport=document.getElementById('topic-viewport');if(!viewport)return;swapPanel(viewport,topicPanel(key),scroll?()=>scrollToTarget(document.querySelector('.knowledge-section'),instant):null,instant);document.querySelectorAll('.topic-tab').forEach(b=>{let on=b.dataset.topic===key;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on))});}
function selectStage(idx){const viewport=document.getElementById('stage-viewport');if(!viewport||!approachStages[idx])return;swapPanel(viewport,stagePanel(idx));document.querySelectorAll('.stage-tab').forEach(b=>{let on=+b.dataset.stage===idx;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on))});}
function showGuide(key,scroll,instant=false){if(!guides[key])return;const vp=document.getElementById('insights-viewport');if(!vp)return;guideOpen=key;swapPanel(vp,guideMarkup(key),scroll?()=>scrollToTarget(document.querySelector('.insights-content')):null,instant);}
function backToGuides(){guideOpen=null;const vp=document.getElementById('insights-viewport');swapPanel(vp,insightListing(),()=>scrollToTarget(document.querySelector('.insights-content')));history.replaceState(null,'','insights.html');}
function safe(s){return String(s||'').trim();}

// KOVA SELECT / reusable, branded dropdown for all present and future select elements.
// Enhances standard <select> elements, retaining their real value for FormData.
function enhanceKovaSelects(root){
  root.querySelectorAll('select:not([data-kova-native])').forEach((native,index)=>{
    if(native.dataset.kovaEnhanced) return;
    native.dataset.kovaEnhanced='true';
    const originalRequired=native.required;
    native.required=false; // selection is validated against the branded control before creating the enquiry.
    native.classList.add('kova-select-native');
    native.tabIndex=-1;
    native.setAttribute('aria-hidden','true');
    const wrap=document.createElement('div');
    wrap.className='kova-select';
    native.parentNode.insertBefore(wrap,native);
    wrap.appendChild(native);
    const id=native.id||`kova-select-${index}`;
    native.id=id;
    const fieldLabel=native.closest('.kova-field')?.querySelector('.kova-field-label');
    const button=document.createElement('button');
    button.type='button';
    button.className='kova-select-trigger';
    button.id=`${id}-trigger`;
    button.setAttribute('role','combobox');
    button.setAttribute('aria-haspopup','listbox');
    button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-controls',`${id}-options`);
    button.setAttribute('aria-required',String(originalRequired));
    if(fieldLabel?.id) button.setAttribute('aria-labelledby',`${fieldLabel.id} ${id}-value`);
    const value=document.createElement('span');value.className='kova-select-value is-placeholder';value.id=`${id}-value`;
    const chevron=document.createElement('span');chevron.className='kova-select-chevron';chevron.setAttribute('aria-hidden','true');
    button.append(value,chevron);
    const menu=document.createElement('div');
    menu.className='kova-select-menu';menu.id=`${id}-options`;
    menu.setAttribute('role','listbox');menu.setAttribute('aria-hidden','true');
    if(fieldLabel?.id) menu.setAttribute('aria-labelledby',fieldLabel.id);
    menu.tabIndex=-1;
    const choices=Array.from(native.options).filter(option=>option.value!==''&&!option.disabled);
    const items=choices.map((opt,i)=>{
      const item=document.createElement('button');
      item.type='button';item.setAttribute('role','option');item.tabIndex=-1;
      item.id=`${id}-option-${i}`;item.dataset.value=opt.value;
      item.className='kova-select-option';
      const n=document.createElement('span');n.className='kova-select-number';n.textContent=String(i+1).padStart(2,'0');
      const t=document.createElement('span');t.className='kova-select-option-text';t.textContent=opt.text;
      const mark=document.createElement('span');mark.className='kova-select-check';mark.setAttribute('aria-hidden','true');mark.innerHTML='<svg class="kova-line-arrow" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M7 25L25 7M10 7h15v15"/></svg>';
      item.append(n,t,mark); menu.appendChild(item);
      item.addEventListener('click',()=>choose(i));
      item.addEventListener('mousemove',()=>{active=i;markActive()});
      return item;
    });
    const error=document.createElement('p');error.className='kova-select-error';error.id=`${id}-error`;error.hidden=true;error.textContent='Please select a service to continue.';
    wrap.append(button,menu,error);
    let open=false,active=0;
    function markActive(){items.forEach((el,i)=>el.classList.toggle('is-highlighted',open&&i===active));if(open&&active>=0)button.setAttribute('aria-activedescendant',items[active].id);else button.removeAttribute('aria-activedescendant')}
    function sync(){
      const selected=native.options[native.selectedIndex];
      value.textContent=native.value?selected?.text:'Select a service';
      value.classList.toggle('is-placeholder',!native.value);
      wrap.classList.toggle('has-value',!!native.value);
      items.forEach(el=>{const selected=el.dataset.value===native.value;el.classList.toggle('is-selected',selected);el.setAttribute('aria-selected',String(selected))});
    }
    function setInvalid(invalid){wrap.classList.toggle('is-invalid',invalid);error.hidden=!invalid;button.setAttribute('aria-invalid',String(invalid));if(invalid)button.setAttribute('aria-describedby',error.id);else button.removeAttribute('aria-describedby')}
    function show(focus=false){
      if(open)return;
      // Only one KOVA dropdown is open at a time.
      document.querySelectorAll('.kova-select.is-open').forEach(other=>other!==wrap&&other.dispatchEvent(new Event('kova-close')));
      open=true;
      const spaceBelow=innerHeight-button.getBoundingClientRect().bottom;
      wrap.classList.toggle('opens-up',spaceBelow<Math.min(345,choices.length*49+24)&&button.getBoundingClientRect().top>spaceBelow);
      wrap.classList.add('is-open');
      button.setAttribute('aria-expanded','true');menu.setAttribute('aria-hidden','false');
      active=items.findIndex(i=>i.dataset.value===native.value);
      markActive();
    }
    function hide(restore=false){
      if(!open)return;
      open=false;wrap.classList.remove('is-open');
      button.setAttribute('aria-expanded','false');menu.setAttribute('aria-hidden','true');
      markActive();if(restore)button.focus({preventScroll:true});
    }
    function choose(i){if(!choices[i])return; native.value=choices[i].value;native.dispatchEvent(new Event('change',{bubbles:true}));setInvalid(false);sync();hide(true)}
    button.addEventListener('click',()=>open?hide():show(false));
    button.addEventListener('keydown',ev=>{
      // Keep DOM focus on the combobox; tell assistive tech which option is active.
      if(open&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();choose(Math.max(0,active));return}
      if(['ArrowDown','ArrowUp','Home','End',' '].includes(ev.key)){
        ev.preventDefault();if(!open)show(false);
        if(ev.key==='End')active=items.length-1;
        else if(ev.key==='Home')active=0;
        else if(ev.key==='ArrowUp')active=active<=0?items.length-1:active-1;
        else if(ev.key==='ArrowDown')active=Math.min(items.length-1,active+1);
        markActive();items[active]?.scrollIntoView({block:'nearest'});
      }else if(ev.key==='Escape'&&open){ev.preventDefault();hide(true)}
    });
    menu.addEventListener('keydown',ev=>{
      if(ev.key==='Escape'){ev.preventDefault();hide(true);return}
      if(ev.key==='Tab'){hide();return}
      if(['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(ev.key)){
        ev.preventDefault();
        if(ev.key==='Enter'||ev.key===' '){choose(active);return}
        if(ev.key==='End')active=items.length-1;
        else if(ev.key==='Home')active=0;
        else active=(active+(ev.key==='ArrowDown'?1:-1)+items.length)%items.length;
        markActive();items[active]?.focus({preventScroll:true});items[active]?.scrollIntoView({block:'nearest'});
      }
    });
    wrap.addEventListener('kova-close',()=>hide());
    document.addEventListener('pointerdown',ev=>{if(open&&!wrap.contains(ev.target))hide()});
    wrap.addEventListener('focusout',()=>setTimeout(()=>{if(open&&!wrap.contains(document.activeElement))hide()},0));
    native.addEventListener('change',sync);
    sync();
    wrap.kovaValidate=()=>{
      if(!originalRequired||native.value)return true;
      setInvalid(true);button.focus({preventScroll:false});show(false);return false;
    };
  });
}

function setupForm(){
  const form=document.getElementById('enquiry-form');
  if(!form)return;
  enhanceKovaSelects(form);
  const status=form.querySelector('#enquiry-status');
  const button=form.querySelector('button[type="submit"]');
  const label=button.firstChild;
  let sending=false;
  form.addEventListener('submit',async ev=>{
    ev.preventDefault();
    if(sending || form.querySelector('.kova-select')?.kovaValidate?.()===false || !form.reportValidity())return;
    sending=true;
    button.disabled=true;
    label.textContent='Sending… ';
    status.dataset.state='pending';
    status.textContent='Sending your enquiry…';
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch(form.action,{
        method:'POST',body:new FormData(form),headers:{Accept:'application/json'},signal:controller.signal
      });
      if(!response.ok)throw Error('Submission was not accepted');
      const result=await response.json();
      if(result.ok!==true)throw Error('Submission was not confirmed');
      form.reset();
      form.querySelector('select')?.dispatchEvent(new Event('change',{bubbles:true}));
      status.dataset.state='success';
      status.textContent='Enquiry submitted. Thanks for getting in touch with KOVA.';
    }catch{
      status.dataset.state='error';
      status.textContent='We could not confirm your submission. Your details are still here. Please try again.';
    }finally{
      clearTimeout(timeout);
      sending=false;
      button.disabled=false;
      label.textContent='Send enquiry ';
    }
  });
}
function updateProgress(){let height=document.documentElement.scrollHeight-window.innerHeight;let p=height>0?window.scrollY/height:0;document.getElementById('reading-progress').style.transform=`scaleX(${Math.min(1,Math.max(0,p))})`}
function navigateTo(url){
  if(busy){queuedRoute=()=>navigateTo(url);return;}
  if(url.pathname===location.pathname&&url.search===location.search&&url.hash===location.hash){
    if(!url.hash)scrollToTop();else landAt(url.hash.slice(1));
    closeMenu();
    return;
  }
  history.pushState(null,'',url.pathname+url.search+url.hash);
  go();
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[data-route]');
  if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  navigateTo(new URL(link.href,location.href));
});
menuBtn.addEventListener('click',()=>{
  const isOpen=menuBtn.getAttribute('aria-expanded')==='true';
  if(isOpen){closeMenu();return;}
  updateMobileMenuPosition();
  mobileMenu.hidden=false;
  mobileMenu.scrollTop=0;
  menuBtn.setAttribute('aria-expanded','true');
  menuBtn.setAttribute('aria-label','Close navigation');
  document.body.classList.add('menu-open');
});
document.addEventListener('click',ev=>{const inPage=ev.target.closest('a[href^="#"]:not([href^="#/"])');if(inPage){const target=document.getElementById(inPage.getAttribute('href').slice(1));if(target){ev.preventDefault();if(inPage.classList?.contains('skip')){target.focus?.({preventScroll:true});scrollToTarget(target);}else landAt(target.id,false);document.querySelectorAll('.expertise-index a').forEach(a=>a.classList.toggle('is-active',a===inPage));return;}}const topic=ev.target.closest('[data-topic]');if(topic)selectTopic(topic.dataset.topic,false);const stage=ev.target.closest('[data-stage]');if(stage)selectStage(+stage.dataset.stage);const next=ev.target.closest('[data-stage-next], [data-stage-prev]');if(next)selectStage(+(next.dataset.stageNext ?? next.dataset.stagePrev)); const anatomy=ev.target.closest('[data-anatomy]');if(anatomy)selectAnatomy(+anatomy.dataset.anatomy); const scenario=ev.target.closest('[data-scenario]');if(scenario)selectScenario(scenario.dataset.scenario);const guide=ev.target.closest('[data-guide]');if(guide){history.replaceState(null,'',`insights.html?guide=${guide.dataset.guide}`);showGuide(guide.dataset.guide,true)}if(ev.target.closest('[data-back-guides]'))backToGuides();});
document.addEventListener('keydown',ev=>{
  const tab=ev.target.closest?.('[data-topic],[data-stage]');
  if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return;
  const group=tab.closest('[role="tablist"]');
  const tabs=Array.from(group.querySelectorAll('[role="tab"]'));
  const i=tabs.indexOf(tab);
  const next=ev.key==='Home'?0:ev.key==='End'?tabs.length-1:(i+(ev.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  ev.preventDefault();
  tabs[next].focus();
  tabs[next].click();
});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')closeMenu()});window.addEventListener('resize',()=>{if(window.innerWidth>980)closeMenu();else if(!mobileMenu.hidden)updateMobileMenuPosition()});window.addEventListener('scroll',updateProgress,{passive:true});window.addEventListener('popstate',go);
// Letter-by-letter editorial ripple for desktop nav. Accessible name remains
// on each link while decorative letters are hidden from screen readers.
function enhanceNavLetters(){
  if(reduceMotion)return;
  const nav=document.querySelector('.desktop-nav');
  if(!nav)return;
  nav.querySelectorAll('a[data-route]').forEach(link=>{
    if(link.querySelector('.nav-word'))return;
    const label=link.textContent.trim();
    if(!label)return;
    const letters=Array.from(label).map((char,i)=>
      char===' ' ? '<span class="nav-letter nav-space" style="--letter-index:'+i+'">&nbsp;</span>'
      : '<span class="nav-letter" style="--letter-index:'+i+'">'+char.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))+'</span>'
    ).join('');
    link.setAttribute('aria-label',label);
    link.innerHTML='<span class="nav-word" aria-hidden="true">'+letters+'</span>';
  });
}
// Navigation text stays whole; understated underline is the only hover cue.

/* Audit the actual loaded faces, not only CSS font-family names. This does
   not block navigation or conceal text when an offline/system fallback is used. */
function checkKovaFonts(){
  const fonts=document.fonts;
  const root=document.documentElement;
  if(!fonts?.load||!root?.dataset)return;
  root.dataset.kovaFonts='loading';
  Promise.all([
    fonts.load('600 32px "Instrument Sans"','PLANNING FOR AUCKLAND.'),
    fonts.load('400 16px "Instrument Sans"','Auckland resource consent')
  ]).then(results=>{
    root.dataset.kovaFonts=results.every(faces=>faces.length>0)?'ready':'fallback';
  }).catch(()=>{root.dataset.kovaFonts='fallback'});
}
checkKovaFonts();
document.getElementById('year').textContent=new Date().getFullYear();
const legacyRoute=location.hash.match(/^#\/([a-z]+)(\?.*)?$/);if(legacyRoute && pages.includes(legacyRoute[1]))history.replaceState(null,'',routeFile(legacyRoute[1])+(legacyRoute[2]||''));
let initial=parseRoute();mount(initial.page,initial.query,initial.hash);
function playOpening(){
  if(reduceMotion||initial.page!=='home'||initial.hash)return;
  try{
    if(!window.sessionStorage)return;
    if(window.sessionStorage.getItem('kova-opening-v11'))return;
    window.sessionStorage.setItem('kova-opening-v11','1');
    const opening=document.getElementById('kova-opening');
    opening?.classList.add('is-playing');
    window.setTimeout(()=>opening?.classList.remove('is-playing'),1300);
  }catch(error){/* Storage unavailable: the site remains immediately usable. */}
}
playOpening();

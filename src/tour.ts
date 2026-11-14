/**
 * First-run guided tour: five short steps pointing at the stage, the Shapes
 * palette, adding a formation, playback and the Simple / Pro switch. It never
 * blocks the studio (the page stays usable), it can be skipped with Escape, and
 * it runs once per browser unless started again from More or Help.
 */
export interface TourStep {targets:string[]; title:string; body:string}
export const TOUR_STEPS:readonly TourStep[]=[
  {targets:['#stage-wrap'],title:'This is your stage',body:'Each circle is a dancer, and the audience sits at the bottom. Drag a dancer to move them; arrow keys nudge the selected dancer.'},
  {targets:['.canvas-toolbar [data-creative="shapes"]','[data-creative="shapes"]'],title:'Drop in a shape',body:'Open Shapes and drag one onto the stage. A preview shows where everyone lands, and each dancer takes the nearest spot.'},
  {targets:['.add-formation[data-action="new-formation"]','[data-action="new-formation"]','.formation-strip'],title:'Add the next moment',body:'Each formation is a moment in the dance. Add one, reshape it, and the studio plans how everyone travels there.'},
  {targets:['.timeline .play-button','[data-action="play"]'],title:'Press play',body:'Watch everyone travel between formations, counted against the music. Problems such as dancers too close show up on the timeline.'},
  {targets:['[data-creative="toggle-level"]','.native-nav [data-action="workspace-menu"]'],title:'Ready for more?',body:'Switch to Pro for production, analysis and fine timing tools. Take this tour again any time from More.'},
];
const DONE_KEY='choryn.tour';
let index=-1,card:HTMLElement|null=null,ring:HTMLElement|null=null,cleanup:(()=>void)|null=null;

const visible=(el:Element|null):el is HTMLElement=>{if(!el)return false;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
function target(step:TourStep):HTMLElement|null{for(const selector of step.targets){const found=[...document.querySelectorAll(selector)].find(visible);if(found)return found as HTMLElement;}return null;}
export function tourDone(){try{return localStorage.getItem(DONE_KEY)==='done';}catch{return true;}}
function finish(){try{localStorage.setItem(DONE_KEY,'done');}catch{}cleanup?.();cleanup=null;card?.remove();ring?.remove();card=ring=null;index=-1;}

function place(){
  if(!card||!ring||index<0)return;
  const el=target(TOUR_STEPS[index]),margin=12,phone=innerWidth<600;
  if(el){const r=el.getBoundingClientRect(),pad=6;Object.assign(ring.style,{display:'block',left:`${r.left-pad}px`,top:`${r.top-pad}px`,width:`${r.width+pad*2}px`,height:`${r.height+pad*2}px`});}else ring.style.display='none';
  if(phone){Object.assign(card.style,{left:`${margin}px`,right:`${margin}px`,top:'auto',bottom:`${margin+76}px`});return;}
  const box=card.getBoundingClientRect(),r=el?.getBoundingClientRect();
  let left=r?r.left+r.width/2-box.width/2:innerWidth/2-box.width/2,top=r?r.bottom+14:innerHeight/2-box.height/2;
  if(r&&top+box.height>innerHeight-margin)top=r.top-box.height-14;
  if(r&&top<margin)top=Math.min(innerHeight-box.height-margin,r.top+14);
  left=Math.max(margin,Math.min(innerWidth-box.width-margin,left));top=Math.max(margin,Math.min(innerHeight-box.height-margin,top));
  Object.assign(card.style,{left:`${left}px`,top:`${top}px`,right:'auto',bottom:'auto'});
}
function show(next:number){
  if(next<0||next>=TOUR_STEPS.length){finish();return;}
  index=next;const step=TOUR_STEPS[index];if(!card)return;
  card.innerHTML=`<div class="tour-progress" aria-hidden="true">${TOUR_STEPS.map((_,i)=>`<span class="${i===index?'on':''}"></span>`).join('')}</div><h2 id="tour-title">${step.title}</h2><p>${step.body}</p><div class="tour-actions"><button type="button" class="text-button" data-tour="skip">Skip tour</button><span></span>${index?'<button type="button" class="button" data-tour="back">Back</button>':''}<button type="button" class="button primary" data-tour="next">${index===TOUR_STEPS.length-1?'Done':'Next'}</button></div><p class="sr-only" aria-live="polite">Step ${index+1} of ${TOUR_STEPS.length}</p>`;
  place();card.querySelector<HTMLElement>('[data-tour="next"]')?.focus({preventScroll:true});
}
/** Starts (or restarts) the tour. */
export function startTour(){
  finish();try{localStorage.removeItem(DONE_KEY);}catch{}
  card=document.createElement('section');card.className='tour-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','false');card.setAttribute('aria-labelledby','tour-title');
  ring=document.createElement('div');ring.className='tour-ring';ring.setAttribute('aria-hidden','true');
  document.body.append(ring,card);
  const onClick=(event:Event)=>{const action=(event.target as HTMLElement).closest<HTMLElement>('[data-tour]')?.dataset.tour;if(action==='next')show(index+1);else if(action==='back')show(index-1);else if(action==='skip')finish();};
  const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape'&&card){event.stopPropagation();finish();}};
  const onMove=()=>place();
  card.addEventListener('click',onClick);document.addEventListener('keydown',onKey,true);addEventListener('resize',onMove);addEventListener('scroll',onMove,true);
  const timer=setInterval(onMove,700);// The studio re-renders regions; keep the ring on its target.
  cleanup=()=>{document.removeEventListener('keydown',onKey,true);removeEventListener('resize',onMove);removeEventListener('scroll',onMove,true);clearInterval(timer);};
  show(0);
}
/** Starts the tour once for a first-time user of the editable studio. */
export function maybeStartTour({firstRun,readOnly}:{firstRun:boolean;readOnly:boolean}){
  if(!firstRun||readOnly||tourDone())return;
  setTimeout(()=>{try{if(!tourDone()&&!document.querySelector('#dialog[open]'))startTour();}catch{finish();}},900);
}

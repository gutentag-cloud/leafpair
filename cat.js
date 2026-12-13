// The cat follows the top edge of the journal, above the interactive controls.
export function boundaryCat(){
 const runner=document.createElement("div")
 runner.className="edgeCat"
 runner.setAttribute("aria-hidden","true")
 runner.innerHTML=`<svg viewBox="0 0 64 42" width="56" height="37" fill="#efb35f" stroke="#244236" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
 <g class="tail"><path d="M22 30C4 34 3 21 9 16" stroke-width="7" fill="none"/><path d="M22 30C4 34 3 21 9 16" stroke="#efb35f" stroke-width="3.5" fill="none"/></g>
 <path d="M15 33Q14 15 32 17Q48 18 47 35L46 40H38L35 35H25L23 40H15Z"/>
 <path d="M23 20l2 5m5-7 1 5" stroke="#ac6333"/>
 <path d="M34 16L35 4L43 11Q46 10 50 11L57 4L58 17Q64 32 46 32Q28 32 34 16Z"/>
 <path fill="#fff3d3" stroke="none" d="M36 27L46 19L56 27Q47 35 36 27"/>
 <path d="M40 19v2m12-2v2m-7 3h2m-14-1-5-1m30 1 4-1"/>
 </svg>`
 document.querySelector("section").prepend(runner)
 const reduced=matchMedia("(prefers-reduced-motion: reduce)")
 const enabled=()=>localStorage.getItem("reading-cat")!=="off"&&!reduced.matches
 const render=()=>runner.hidden=!enabled()
 reduced.addEventListener?.("change",render);render()
 return {enabled,set(on){localStorage.setItem("reading-cat",on?"on":"off");render()}}
}

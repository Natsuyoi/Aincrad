import React,{useRef} from 'react'
import {getDraggedSplitRatio} from '../src/renderer/src/components/pane-resize/pane-split-drag-ratio'
const slot=new URLSearchParams(location.search).get('surface')
export const scope=slot&&slot!=='0'?'window'+slot+':':''
export function Seam({kind,ratio,set,reset=.5,axis,reverse=false}){
 const drag=useRef()
 const clamp=x=>Math.max(.15,Math.min(.85,x))
 const value=reverse?1-ratio:ratio
 const commit=x=>set(reverse?1-clamp(x):clamp(x))
 function measure(e){
  const el=e.currentTarget,b=el.parentElement.getBoundingClientRect()
  const horizontal=axis?axis==='x':getComputedStyle(el).cursor==='col-resize'
  const inset=kind==='pair'&&!horizontal?54:0
  return horizontal?{pos:e.clientX,containerPos:b.left,availablePx:b.width}:{pos:e.clientY,containerPos:b.top+inset,availablePx:b.height-inset}
 }
 function down(e){
  if(e.button!==0)return
  const {pos,containerPos,availablePx}=measure(e)
  e.preventDefault()
  drag.current={startRatio:value,startPos:pos,startContainerPos:containerPos,startAvailablePx:availablePx}
  e.currentTarget.setPointerCapture(e.pointerId)
 }
 function move(e){
  if(!drag.current||!e.currentTarget.hasPointerCapture(e.pointerId))return
  const next=getDraggedSplitRatio({...drag.current,...measure(e)})
  if(next!=null)commit(next)
 }
 return <div className={'seam16 '+kind+(axis?' '+axis:'')} role="separator" tabIndex={0}
  aria-label="调整分屏比例" aria-valuenow={Math.round(value*100)} aria-valuemin={15} aria-valuemax={85}
  aria-orientation={axis==='y'?'horizontal':'vertical'} title="拖动调整 · 双击复位"
  onPointerDown={down} onPointerMove={move} onLostPointerCapture={()=>{drag.current=null}}
  onDoubleClick={()=>set(reset)} onKeyDown={e=>{
   const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key]
   if(step){e.preventDefault();commit(value+step*.03)}
   if(e.key==='Home')set(reset)
  }}/>
}

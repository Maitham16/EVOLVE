const $=id=>document.getElementById(id)
const text=(id,value)=>$(id).textContent=value
const fmt=n=>n.toLocaleString('en-US')
let options={count:160,seed:73,mutation:.1,select:true,flip:true}
let s=Life.world(options),id=0,vision=true
let running=false,goal=0,reference=[],habitat
try{
    habitat=Habitat($('island'),number=>{
        id=number
        show()
    })
}catch(error){
    $('problem').hidden=false
    console.warn(error)
}
function center(){
    const dist=a=>Math.hypot(a.x-12,a.z-12)
    id=s.agents.reduce((a,b)=>dist(a)<dist(b)?a:b).id
}
function mode(name){
    habitat?.view(name)
    for(const b of document.querySelectorAll('[data-view]'))
        b.setAttribute('aria-pressed',b.dataset.view===name)
    show()
}
function nextAlive(){
    if(!s.live)return
    do{id=(id+1)%s.count}while(s.agents[id].energy<=0)
}
$('next').onclick=()=>{nextAlive();mode('follow')}
for(const b of document.querySelectorAll('[data-view]'))
    b.onclick=()=>mode(b.dataset.view)
function profile(a){
    text('who','Creature #'+(id+1))
    text('family','Family '+(a.family+1)+' · '+a.meals+(a.meals===1?' bite':' bites'))
    text('meals',a.energy>0?a.energy.toFixed(1)+' energy':'Out of energy')
    for(const k of ['stride','sight','reach'])
        text(k,(k==='stride'?a.speed:a[k]).toFixed(2))
    const tags=['Stride','Sight','Reach','Bias','Color','Hunger','Turn','Pace','Drift']
    $('genes').replaceChildren(...a.genes.map((g,i)=>{
        const bar=document.createElement('i')
        bar.title=tags[i]+'  '+g.toFixed(3)
        bar.style.background=g<0?'var(--violet)':'var(--cyan)'
        bar.style.height=5+23*Math.abs(g)+'px'
        return bar
    }))
}
function show(){
    if(s.agents[id].energy<=0)nextAlive()
    const n=s.teal+s.gold,good=s.safe===1?s.teal:s.gold
    text('alive',s.live)
    text('safe',n?Math.round(100*good/n)+'%':'—')
    text('families',new Set(s.agents.map(a=>a.family)).size)
    text('teal',s.teal)
    text('gold',s.gold)
    $('healthy').style.width=s.live*100/s.count+'%'
    text('food',(s.safe===1?'Teal':'Amber')+' feeds')
    document.querySelector('.food i').style.background=
        s.safe===1?'var(--cyan)':'var(--orange)'
    text('stepLabel','Move '+s.tick+' / 48')
    text('selection',s.select?'Selection':'Lottery')
    const day=s.rows.length+(s.tick<48?1:0)
    text('generation',fmt(day))
    $('progress').value=s.rows.length
    text('seedInfo','Seed '+s.seed+' · '+s.count+' births · '+Math.round(s.mutation*100)+'% mutation')
    profile(s.agents[id])
    habitat?.draw(s,id,vision)
    buttons()
    plot()
}
function buttons(){
    const busy=goal||running
    text('play',busy?'Ⅱ Pause':s.done?'↻ Replay':'▶ Play')
    text('status',s.done?(s.live||!s.select?'Complete':'Extinct'):
        goal?'Advancing':running?'Running':s.tick?'Paused':'Ready')
    $('step').disabled=s.done||!!goal
    $('next').disabled=!s.live
    $('compare').disabled=!s.rows.length||!!busy
    text('compare','Compare with '+(s.select?'lottery':'selection'))
    $('save').disabled=!s.rows.length
    $('sense').setAttribute('aria-pressed',vision)
}
function pause(){
    running=false
    goal=0
    buttons()
}
let last=0
function animate(now){
    if(goal){
        Life.run(s,Math.min(goal,s.rows.length+16))
        if(s.done||s.rows.length===goal)pause()
        show()
    }else if(running&&now-last>=85){
        for(let i=0;i<Number($('speed').value);i++)Life.step(s)
        last=now
        if(s.done)pause()
        show()
    }
    requestAnimationFrame(animate)
}
$('play').onclick=()=>{
    if(goal||running)return pause()
    if(s.done)restart()
    running=true
    buttons()
}
$('step').onclick=()=>{
    pause()
    Life.step(s)
    show()
}
$('sense').onclick=()=>{vision=!vision;show()}
function restart(){
    pause()
    s=Life.world(options)
    center()
    show()
}
function seek(n){
    pause()
    if(n<s.rows.length||n===s.rows.length&&s.tick<48)restart()
    if(n>s.rows.length&&!s.done)goal=n
    buttons()
}
$('go').onclick=()=>{
    const field=$('goal')
    if(field.reportValidity()&&field.value)seek(Number(field.value))
}
$('goal').onkeydown=e=>{if(e.key==='Enter')$('go').click()}
$('end').onclick=()=>seek(3000)
$('reset').onclick=()=>{reference=[];restart();mode('grove')}
$('compare').onclick=()=>{
    reference=s.rows
    options.select=!s.select
    restart()
    seek(reference.length)
}
$('setup').onclick=()=>{pause();$('dialog').showModal()}
$('close').onclick=()=>$('dialog').close()
$('mutation').oninput=e=>text('rate',e.target.value+'%')
$('form').onsubmit=e=>{
    e.preventDefault()
    options={
        count:+$('count').value,seed:+$('seed').value,
        mutation:$('mutation').value/100,flip:$('flip').checked,
        select:$('method').value==='best'
    }
    reference=[]
    $('dialog').close()
    restart()
    mode('island')
    $('play').click()
}
const chart=$('chart'),ctx=chart.getContext('2d')
let probe=null
function plot(){
    const w=chart.clientWidth,h=chart.clientHeight
    chart.width=2*w
    chart.height=2*h
    ctx.scale(2,2)
    const key=$('metric').value
    const n=Math.max(s.rows.length,reference.length)
    $('noRows').hidden=!!n
    const min=key==='steering'?-1:0
    const max=({families:s.count,speed:.35,reach:.45,sight:2.4})[key]||1
    const x=i=>3+i/Math.max(1,n-1)*(w-6)
    const y=v=>4+(max-v)/(max-min)*(h-8)
    ctx.fillStyle='#314049'
    for(let i=0;i<5;i++)ctx.fillRect(0,4+i*(h-8)/4,w,1)
    if(s.flip&&n>1500){
        ctx.fillStyle='#ffac56'
        ctx.fillRect(x(1499.5),0,2,h)
    }
    const idx=probe===null?s.rows.length-1:Math.round((n-1)*probe)
    if(probe!==null&&n){
        ctx.fillStyle='#ffffff88'
        ctx.fillRect(x(idx),0,1,h)
    }
    $('readout').replaceChildren()
    function trace(rows,selected){
        const color=selected?'#d5fa78':'#bea8ff'
        ctx.strokeStyle=ctx.fillStyle=color
        ctx.lineWidth=2
        const span=Math.ceil(n/Math.max(1,w))
        let sum=0
        ctx.beginPath()
        rows.forEach((row,i)=>{
            sum+=row[key]
            if(i>=span)sum-=rows[i-span][key]
            ctx.lineTo(x(i),y(sum/Math.min(i+1,span)))
        })
        ctx.stroke()
        if(!rows[idx])return
        const v=rows[idx][key]
        ctx.beginPath()
        ctx.arc(x(idx),y(v),3.2,0,Math.PI*2)
        ctx.fill()
        const out=document.createElement('span')
        out.style.color=color
        const value=['accuracy','survival'].includes(key)?
            Math.round(v*100)+'%':key==='families'?v:v.toFixed(2)
        out.textContent=(selected?'Selection ':'Lottery ')+value
        $('readout').append(out)
    }
    text('readout',n&&idx>=0?'Gen '+fmt(idx+1):'Line shows a moving average')
    if(reference.length)trace(reference,!s.select)
    trace(s.rows,s.select)
}
$('metric').onchange=plot
new ResizeObserver(plot).observe(chart)
chart.onpointermove=e=>{
    probe=Math.min(1,Math.max(0,(e.offsetX-3)/(chart.clientWidth-6)))
    plot()
}
chart.onpointerleave=()=>{probe=null;plot()}
$('save').onclick=()=>{
    const columns=Object.keys(s.rows[0])
    const lines=[['seed','births','mutation','flip','method',...columns]]
    function add(rows,select){
        for(const row of rows)
            lines.push([s.seed,s.count,s.mutation,s.flip,select?'selection':'lottery',
                ...columns.map(k=>row[k])])
    }
    add(reference,!s.select)
    add(s.rows,s.select)
    const csv=lines.map(r=>r.join(',')).join('\n')
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
    link.download='evolve-'+s.seed+'.csv'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
document.addEventListener('keydown',e=>{
    if($('dialog').open||e.target.matches('input,select')||e.metaKey||e.ctrlKey)return
    if(e.key===' '&&!e.target.matches('button:focus-visible')){
        e.preventDefault()
        $('play').click()
    }
    if(e.key==='ArrowRight')$('step').click()
    if(['1','2','3'].includes(e.key))mode(['grove','island','follow'][e.key-1])
})
center()
show()
requestAnimationFrame(animate)

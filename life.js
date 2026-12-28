const Life=(()=>{
    const size=24,steps=48,limit=3000
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
    function random(seed){
        return ()=>{
            seed=seed*16807%2147483647
            return seed/2147483647
        }
    }
    function founder(i,next){
        const genes=Array.from({length:9},()=>next()*2-1)
        return {genes,family:i,parent:-1}
    }
    function spawn(s,population){
        const next=random(101+s.seed+s.rows.length*193)
        s.tick=0
        s.teal=0
        s.gold=0
        s.agents=population.map((a,i)=>{
            const g=a.genes
            return {...a,id:i,x:next()*size,z:next()*size,angle:next()*6.28,
                speed:.24+.11*g[0],sight:1.55+.85*g[1],
                reach:.32+.13*g[2],energy:9,meals:0,target:-1,pace:0}
        })
        s.live=s.count
        s.safe=s.flip&&s.rows.length>=1500?-1:1
        s.food=Array.from({length:size*size},(_,i)=>({
            x:i%size+.22+next()*.56,z:Math.floor(i/size)+.22+next()*.56,
            kind:next()<.5?1:-1,full:next()<.76
        }))
    }
    function world(settings={}){
        const opts={seed:73,count:512,mutation:.1,flip:true,select:true,...settings}
        const s={...opts,rows:[],done:false}
        const next=random(s.seed)
        spawn(s,Array.from({length:s.count},(_,i)=>founder(i,next)))
        return s
    }
    function sense(a,food){
        const x0=Math.max(0,Math.floor(a.x-a.sight))
        const x1=Math.min(size-1,Math.floor(a.x+a.sight))
        const z0=Math.max(0,Math.floor(a.z-a.sight))
        const z1=Math.min(size-1,Math.floor(a.z+a.sight))
        let near=-1,best=a.sight*a.sight
        for(let z=z0;z<=z1;z++){
            for(let x=x0;x<=x1;x++){
                const i=z*size+x,p=food[i]
                if(!p.full)continue
                const dx=p.x-a.x,dz=p.z-a.z
                const d=dx*dx+dz*dz
                if(d<best){near=i;best=d}
            }
        }
        return near
    }
    function move(s,a){
        const g=a.genes
        a.target=sense(a,s.food)
        const p=s.food[a.target]
        let turn=g[8]*.32,pace=a.speed
        if(p){
            const dx=p.x-a.x,dz=p.z-a.z
            const d=Math.sqrt(dx*dx+dz*dz)+.0001
            const side=(dz*Math.cos(a.angle)-dx*Math.sin(a.angle))/d
            const pull=Math.tanh(g[3]+2*g[4]*p.kind+g[5]*(1-a.energy/9))
            turn+=.94*Math.tanh(g[6]*side*pull*4)
            pace*=.7+.3*Math.tanh(g[7]*pull*3)
        }
        a.angle+=turn
        a.pace=pace
        a.x+=Math.cos(a.angle)*pace
        a.z+=Math.sin(a.angle)*pace
        if(a.x<0||a.x>=size)a.angle=Math.PI-a.angle
        if(a.z<0||a.z>=size)a.angle=-a.angle
        a.x=clamp(a.x,.001,size-.001)
        a.z=clamp(a.z,.001,size-.001)
        a.energy-=.174+.4*pace*pace+.014*a.sight+.06*a.reach
        if(p&&(p.x-a.x)**2+(p.z-a.z)**2<a.reach*a.reach){
            p.full=false
            if(p.kind===1)s.teal++
            else s.gold++
            a.energy+=p.kind===s.safe?8:-5
            a.meals++
            a.target=-1
        }
        if(a.energy<=0)s.live--
    }
    function child(p,slot,next,rate){
        const genes=p.genes.map(x=>next()<rate?
            clamp(x+(next()+next()-1)*.52,-1,1):x)
        return {family:p.family,parent:slot,genes}
    }
    function breed(s){
        const next=random(401+s.seed+997*s.rows.length)
        const pool=s.agents.filter(a=>!s.select||a.energy>0)
        const pick=()=>pool[Math.floor(next()*pool.length)]
        return s.agents.map(()=>{
            const a=pick(),b=pick()
            const p=s.select&&b.energy>a.energy?b:a
            return child(p,p.id,next,s.mutation)
        })
    }
    function census(s){
        const mean=f=>s.agents.reduce((v,a)=>v+f(a),0)/s.count
        const families=new Set(s.agents.map(a=>a.family))
        s.rows.push({generation:s.rows.length+1,safe:s.safe,alive:s.live,
            survival:s.live/s.count,teal:s.teal,gold:s.gold,
            accuracy:(s.safe===1?s.teal:s.gold)/Math.max(1,s.teal+s.gold),
            families:families.size,speed:mean(a=>a.speed),sight:mean(a=>a.sight),
            reach:mean(a=>a.reach),steering:mean(a=>a.genes[4]*a.genes[6])})
        s.done=s.rows.length===limit||s.select&&s.live===0
    }
    function step(s){
        if(s.done)return
        if(s.tick===steps)spawn(s,breed(s))
        if(s.tick===steps/2)for(const p of s.food)p.full=true
        const start=(s.rows.length*31+s.tick*17)%s.count
        for(let i=0;i<s.count;i++){
            const a=s.agents[(i+start)%s.count]
            if(a.energy>0)move(s,a)
        }
        if(++s.tick===steps)census(s)
    }
    function run(s,goal){
        while(!s.done&&s.rows.length<goal)step(s)
        return s
    }
    return {world,run,step,sense,child,random,size,steps,limit}
})()
if(typeof module!=='undefined')module.exports=Life

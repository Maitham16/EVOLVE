const Life=require('./life.js')
const goal=Number(process.argv[2]||0)
const select=process.argv[3]!=='lottery'
const s=Life.world({select})
if(!goal){
    for(const fruit of s.food)fruit.full=false
    for(const a of s.agents)a.reach=0
    Life.run(s,2)
    console.log('Alive',s.live,'Stopped',s.done)
}else{
    Life.run(s,goal)
    console.log('Day   Alive   Safe meals   Families')
    for(const r of [s.rows[0],s.rows.at(-1)]){
        console.log(r.generation,'   ',r.alive,'     ',
            Math.round(100*r.accuracy)+'%','       ',r.families)
    }
}

const test=require('node:test')
const assert=require('node:assert/strict')
const L=require('./life.js')
const small=opts=>L.world({count:80,...opts})
test('repeatable founding population and independent experiment seeds',()=>{
    assert.deepEqual(small(),small())
    assert.notDeepEqual(small(),small({seed:401}))
})
test('vision is circular, clipped and ignores empty cells',()=>{
    const s=small()
    for(const fruit of s.food)fruit.full=false
    const a={x:.01,z:.01,sight:1}
    Object.assign(s.food[0],{x:.9,z:.9,full:true})
    assert.equal(L.sense(a,s.food),-1)
    s.food[0].x=.02
    assert.equal(L.sense(a,s.food),0)
    s.food[0].full=false
    assert.equal(L.sense(a,s.food),-1)
})
test('two creatures cannot eat one fruit twice',()=>{
    const s=small({count:2})
    for(const fruit of s.food)fruit.full=false
    Object.assign(s.food[0],{x:.5,z:.5,kind:1,full:true})
    for(const a of s.agents)Object.assign(a,{x:.5,z:.5,speed:0})
    L.step(s)
    assert.equal(s.teal,1)
    assert.equal(s.agents[0].meals,1)
    assert.equal(s.agents[1].meals,0)
    assert.ok(s.agents[0].energy>9&&s.agents[1].energy<9)
})
test('empty island and zero reach stop this seed without imaginary parents',()=>{
    const s=small()
    s.food.forEach(p=>p.full=false)
    s.agents.forEach(a=>a.reach=0)
    L.run(s,90)
    assert.equal(s.live,0)
    assert.equal(s.done,true)
    assert.equal(s.rows.length,1)
    assert.equal(s.rows[0].accuracy,0)
})
test('zero reach precludes bites but does not erase the cost of movement',()=>{
    const s=small()
    s.agents.forEach(a=>a.reach=0)
    L.run(s,1)
    assert.equal(s.teal+s.gold,0)
    assert.ok(s.agents.every(a=>a.energy<9))
})
test('breeding inherits from survivors and never edits a parent',()=>{
    const s=small({mutation:0})
    L.run(s,1)
    const parents=s.agents
    L.step(s)
    for(const a of s.agents){
        const p=parents[a.parent]
        assert.ok(p.energy>0)
        assert.equal(a.family,p.family)
        assert.notStrictEqual(a.genes,p.genes)
        assert.deepEqual(a.genes,p.genes)
    }
    const p=parents[0],copy=p.genes.slice()
    const kid=L.child(p,0,L.random(42),1)
    assert.notDeepEqual(kid.genes,copy)
    assert.deepEqual(copy,p.genes)
    assert.ok(kid.genes.every(x=>Math.abs(x)<=1))
})
test('stepping, jumping and chunked playback agree',()=>{
    const s=small()
    for(let i=0;i<48*21;i++)L.step(s)
    assert.deepEqual(s,L.run(L.run(small(),7),21))
    const snapshot=structuredClone(s)
    assert.deepEqual(L.run(s,2),snapshot)
})
test('switch happens on the next birth, never in the prior census',()=>{
    for(const flip of [true,false]){
        const s=small({flip})
        s.rows.length=1499
        L.run(s,1500)
        assert.equal(s.safe,1)
        L.step(s)
        assert.equal(s.safe,flip?-1:1)
    }
})
test('selection and lottery see identical starts and fruit layouts',()=>{
    const a=L.run(L.world(),1),b=L.run(L.world({select:false}),1)
    assert.deepEqual(a.agents,b.agents)
    assert.deepEqual(a.rows,b.rows)
    assert.equal(a.rows[0].alive,209)
    L.step(a);L.step(b)
    assert.deepEqual(a.food.map(p=>[p.x,p.z,p.kind]),b.food.map(p=>[p.x,p.z,p.kind]))
    assert.notDeepEqual(a.agents,b.agents)
    assert.ok(b.agents.some(x=>x.parent>=0))
})
test('walls, live counts, meals and trait bounds stay consistent',()=>{
    const s=small()
    for(let i=0;i<250;i++){
        L.step(s)
        assert.equal(s.live,s.agents.filter(a=>a.energy>0).length)
        assert.equal(s.teal+s.gold,s.agents.reduce((v,a)=>v+a.meals,0))
        for(const a of s.agents){
            assert.ok(a.x>=0&&a.z>=0&&a.x<24&&a.z<24)
            assert.ok(a.genes.every(g=>g>=-1&&g<=1))
        }
    }
})
test('hard generation limit preserves final positions',()=>{
    const s=small()
    s.rows.length=2999
    L.run(s,4000)
    const last=structuredClone(s)
    L.step(s)
    assert.deepEqual(s,last)
    assert.equal(s.rows.length,3000)
})

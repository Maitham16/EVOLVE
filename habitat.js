function Habitat(canvas,pick){
    const T=THREE,scene=new T.Scene()
    const camera=new T.PerspectiveCamera(42,1,.04,130)
    const gl=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
    gl.setPixelRatio(Math.min(2,devicePixelRatio))
    scene.background=new T.Color(0x9fd7d0)
    scene.fog=new T.FogExp2(0x91cfcd,.009)
    scene.add(new T.HemisphereLight(0xfff9eb,0x829cb9,1.65))
    const sun=new T.DirectionalLight(0xffe6bd,2.1)
    sun.position.set(-7,10,-4)
    scene.add(sun)
    const rim=new T.DirectionalLight(0x9affff,1.45)
    rim.position.set(6,4,7)
    scene.add(rim)
    const shell=new T.MeshPhongMaterial({shininess:27,specular:0x454451})
    const matte=new T.MeshLambertMaterial()
    const flat=new T.MeshBasicMaterial()
    const batches=[],dummy=new T.Object3D(),tint=new T.Color()
    const ball=new T.SphereGeometry(1,12,8)
    function batch(shape,material,capacity){
        const mesh=new T.InstancedMesh(shape,material,capacity)
        mesh.frustumCulled=false
        mesh.count=0
        batches.push(mesh)
        scene.add(mesh)
        return mesh
    }
    function put(mesh,color,x,y,z,w,h,d,yaw=0,tilt=0){
        dummy.position.set(x,y,z)
        dummy.scale.set(w,h,d)
        dummy.rotation.set(0,yaw,tilt,'YXZ')
        dummy.updateMatrix()
        mesh.setMatrixAt(mesh.count,dummy.matrix)
        mesh.setColorAt(mesh.count++,tint.set(color))
    }
    function paint(n,draw){
        const sheet=document.createElement('canvas')
        sheet.width=sheet.height=n
        draw(sheet.getContext('2d'))
        const map=new T.CanvasTexture(sheet)
        map.colorSpace=T.SRGBColorSpace
        return map
    }
    const rand=Life.random(431)
    const grass=paint(1536,c=>{
        c.fillStyle='#38775e'
        c.fillRect(0,0,1536,1536)
        for(let i=0;i<1900;i++){
            c.fillStyle=i%2?'#b8bf5a18':'#063f4218'
            c.beginPath()
            c.arc(rand()*1536,rand()*1536,10+rand()*117,0,7)
            c.fill()
        }
        for(let i=0;i<42000;i++){
            c.fillStyle=i%2?'#d3df7d4a':'#10362c42'
            c.fillRect(rand()*1536,rand()*1536,rand()*7+1,2)
        }
    })
    grass.anisotropy=4
    const turf=batch(new T.BoxGeometry(),new T.MeshLambertMaterial({map:grass}),1)
    put(turf,'white',12,-.16,12,24.3,.32,24.3)
    const blocks=batch(new T.BoxGeometry(),matte,1800)
    put(blocks,0xd4b474,12,-.59,12,25,.89,25)
    put(blocks,0x23899a,12,-.86,12,200,.22,200)
    for(let i=0;i<1400;i++)
        put(blocks,0x51b3bc,rand()*70-23,-.74,rand()*70-23,rand()*1.1,.01,.055)
    const rock=batch(new T.IcosahedronGeometry(1,0),matte,3600)
    for(let i=0;i<240;i++){
        const t=i%60*.42-.38,r=i%2?24.36:-.36
        const x=i<120?t:r,z=i<120?r:t
        put(rock,i%3?0x927c65:0xc2a070,x,-.49,z,.75,.45+rand()*.3,.67,rand()*6)
        if(rand()<.38&&(x<0||z<0)){
            const h=.55+rand()*1.35
            put(blocks,0x664730,x,h*.23,z,.145,h,.145)
            for(let j=0;j<3;j++)
                put(rock,[0x125447,0x248461,0x67a94e][j],x,h*(.45+.32*j),z,
                    .47-.08*j,h*.55,.47-.08*j,j)
        }
    }
    for(let i=0;i<720;i++){
        const x=rand()*24,z=rand()*24
        for(let j=-1;j<2;j++)
            put(rock,j?0x77ac50:0xa4c460,x+j*.048,.045,z,
                .033,.056+rand()*.082,.026,0,-j*.76)
    }
    const shade=paint(64,c=>{
        const g=c.createRadialGradient(32,32,1,32,32,32)
        g.addColorStop(0,'#02182ee0')
        g.addColorStop(1,'#02182e00')
        c.fillStyle=g
        c.fillRect(0,0,64,64)
    })
    const ground=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
    const shadow=batch(ground,new T.MeshBasicMaterial({
        map:shade,transparent:true,depthWrite:false
    }),1300)
    const fruit=batch(new T.IcosahedronGeometry(1,1),shell,650)
    const shine=batch(new T.OctahedronGeometry(),flat,650)
    function berries(s){
        for(const p of s.food){
            if(!p.full)continue
            const c=p.kind===1?0x12f4de:0xff8313
            put(shadow,'white',p.x,.005,p.z,.47,1,.47)
            put(fruit,c,p.x,.105,p.z,.099,.119,.099)
            put(shine,0xfff7ce,p.x,.227,p.z,.038,.053,.038)
        }
    }
    const bodies=batch(ball,shell,600),parts=batch(ball,shell,7400)
    const details=batch(new T.SphereGeometry(1,8,6),flat,5300)
    const ids=[]
    function creature(a,tick){
        const g=a.genes,cs=Math.cos(a.angle),sn=Math.sin(a.angle)
        const gait=Math.sin(tick*1.72+a.id)
        const hue=.54-.27*g[4]*g[6]+.075*g[5]
        const color=new T.Color().setHSL(hue,.78,.62)
        const round=.187+.04*g[2],lift=.225+.014*gait
        ids.push(a.id)
        put(shadow,'white',a.x,.008,a.z,.95,1,.71,-a.angle)
        function piece(mesh,c,x,y,z,w,h,d,tilt=0){
            put(mesh,c,a.x+cs*x-sn*z,lift+y,a.z+sn*x+cs*z,w,h,d,-a.angle,tilt)
        }
        piece(bodies,color,0,0,0,.24,.192,round)
        piece(parts,0xffedc4,.112,-.039,0,.16,.135,round*.94)
        piece(parts,color,-.239,.04,0,.122+.05*g[0],.062,.083,-.35+gait*.25)
        piece(parts,0xffdf7e,-.068,.176,0,.043,.018,.069)
        for(const j of [-1,1]){
            const e=j*round
            piece(parts,color,-.074,.167,e*.69,.046,.09+.025*g[1],.049,.5)
            piece(parts,0xfffaeb,.19,.04,e*.59,.07,.078,.073)
            piece(details,0x14162d,.239,.045,e*.72,.039,.056,.046)
            piece(details,0xffffff,.267,.071,e*.76,.015,.017,.016)
            piece(parts,0xff8a82,.187,-.035,e*.81,.034,.018,.025)
            for(const dir of [-1,1])
                piece(parts,0xf3b772,dir*(.11+gait*j*.039),
                    -.166+.023*dir*j*gait,e*.64,.075,.061,.061)
        }
        piece(details,0x54243a,.27,-.054,0,.008,.012,.033)
    }
    function ring(width,color){
        const mesh=new T.Mesh(new T.RingGeometry(1-width,1,80),
            new T.MeshBasicMaterial({color,side:T.DoubleSide}))
        mesh.rotation.x=-Math.PI/2
        scene.add(mesh)
        return mesh
    }
    const halo=ring(.066,0xeaff78),scope=ring(.012,0xf9ffc9)
    const line=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffffff}))
    scene.add(line)
    function mark(s,a,vision){
        halo.visible=a.energy>0
        scope.visible=vision&&halo.visible
        halo.position.set(a.x,.019,a.z)
        halo.scale.setScalar(.43)
        scope.position.copy(halo.position)
        scope.scale.setScalar(a.sight)
        const p=s.food[a.target]
        line.visible=scope.visible&&!!p?.full
        if(line.visible){
            line.geometry.setFromPoints([
                new T.Vector3(a.x,.17,a.z),new T.Vector3(p.x,.17,p.z)])
            line.geometry.computeBoundingSphere()
        }
    }
    let mode='grove',yaw=.38,angle=.54,range=7.6
    function view(name){
        mode=name
        ;[yaw,angle,range]=name==='follow'?[.75,.39,2.7]:
            name==='island'?[0,1.31,42]:[.38,.54,7.6]
    }
    function frame(a){
        const w=canvas.clientWidth,h=canvas.clientHeight
        if(!w||!h)return
        if(canvas.width!==Math.floor(w*gl.getPixelRatio())||
            canvas.height!==Math.floor(h*gl.getPixelRatio()))gl.setSize(w,h,false)
        camera.aspect=w/h
        camera.updateProjectionMatrix()
        const follow=mode==='follow'
        const r=range*(mode==='island'?Math.max(1,1/camera.aspect):1)
        const x=follow?a.x:12,z=follow?a.z:12
        const reach=r*Math.cos(angle)
        camera.position.set(x+Math.sin(yaw)*reach,r*Math.sin(angle)+.18,
            z+Math.cos(yaw)*reach)
        camera.lookAt(x,.18,z)
        gl.render(scene,camera)
    }
    let subject
    function draw(s,id,vision){
        for(const m of [bodies,parts,details,fruit,shadow,shine])m.count=0
        ids.length=0
        berries(s)
        for(const a of s.agents)if(a.energy>0)creature(a,s.tick)
        for(const m of batches){
            m.instanceMatrix.needsUpdate=true
            if(m.instanceColor)m.instanceColor.needsUpdate=true
        }
        subject=s.agents[id]
        mark(s,subject,vision)
        frame(subject)
    }
    let drag
    canvas.onpointerdown=e=>{
        drag=[e.clientX,e.clientY,yaw,angle]
        canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointercancel=()=>drag=null
    canvas.onpointermove=e=>{
        if(!drag)return
        yaw=drag[2]+(drag[0]-e.clientX)*.008
        angle=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.006,.09,1.56)
        frame(subject)
    }
    canvas.onpointerup=e=>{
        if(!drag)return
        const moved=Math.hypot(e.clientX-drag[0],e.clientY-drag[1])
        drag=null
        if(moved>5)return
        const rect=canvas.getBoundingClientRect()
        const pos=new T.Vector2(2*e.offsetX/rect.width-1,1-2*e.offsetY/rect.height)
        const ray=new T.Raycaster()
        ray.setFromCamera(pos,camera)
        bodies.computeBoundingSphere()
        const hit=ray.intersectObject(bodies,false)[0]
        if(hit)pick(ids[hit.instanceId])
    }
    canvas.onwheel=e=>{
        e.preventDefault()
        range=T.MathUtils.clamp(range*Math.exp(e.deltaY*.001),1.2,54)
        frame(subject)
    }
    new ResizeObserver(()=>subject&&frame(subject)).observe(canvas)
    return {draw,view}
}

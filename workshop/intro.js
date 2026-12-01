(() => {
    const canvas = document.getElementById('symbols');
    const ctx = canvas.getContext('2d');
    const screen = document.getElementById('screen');
    const intro = document.getElementById('intro');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const rand = (a,b) => a + Math.random()*(b-a);
    const pick = arr => arr[Math.floor(Math.random()*arr.length)];
    const palette = ['#9fc8e7','#82b8de','#c5e1f3','#6ea6d2','#a3c9e6','#7c9fce'];
    const shapes = ['star','heart','moon','bolt','flower','eye','clover','drop','sun','snow','diamond','anchor','spiral','leaf'];
    let W=0,H=0,dpr=1,safe={}, particles=[], clock=0, nextSpawn=0, last=0, raf=0;

    function polygon(n, r, angle=-Math.PI/2) {
      ctx.beginPath();
      for(let i=0;i<n;i++) { const a=angle+i*2*Math.PI/n; const x=Math.cos(a)*r,y=Math.sin(a)*r; i?ctx.lineTo(x,y):ctx.moveTo(x,y); }
      ctx.closePath();
    }
    function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);}
    function line(x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
    function drawSymbol(s) {
      switch(s) {
        case 'star':
          ctx.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,r=i%2?.43:1;let x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();break;
        case 'heart':
          ctx.beginPath();ctx.moveTo(0,.84);ctx.bezierCurveTo(-.25,.62,-1,-.05,-1,-.45);ctx.bezierCurveTo(-1,-1.05,-.27,-1.13,0,-.55);ctx.bezierCurveTo(.27,-1.13,1,-1.05,1,-.45);ctx.bezierCurveTo(1,-.05,.25,.62,0,.84);ctx.fill();break;
        case 'moon':
          ctx.beginPath();ctx.arc(0,0,.92,-Math.PI/2,Math.PI*1.5);ctx.arc(.48,-.17,.77,0,Math.PI*2,true);ctx.fill('evenodd');break;
        case 'bolt':
          ctx.beginPath();ctx.moveTo(.13,-1);ctx.lineTo(-.79,.16);ctx.lineTo(-.05,.16);ctx.lineTo(-.24,1);ctx.lineTo(.79,-.26);ctx.lineTo(.04,-.26);ctx.closePath();ctx.fill();break;
        case 'flower':
          for(let i=0;i<6;i++){let a=i*Math.PI/3;circle(Math.cos(a)*.56,Math.sin(a)*.56,.39);ctx.fill();}circle(0,0,.34);ctx.fill();break;
        case 'eye':
          ctx.beginPath();ctx.moveTo(-1,0);ctx.quadraticCurveTo(0,-1.22,1,0);ctx.quadraticCurveTo(0,1.22,-1,0);ctx.closePath();ctx.stroke();circle(0,0,.35);ctx.fill();break;
        case 'clover':
          for(let i=0;i<4;i++){let a=Math.PI/4+i*Math.PI/2;circle(Math.cos(a)*.48,Math.sin(a)*.48,.46);ctx.fill();}line(0,.15,-.27,1);break;
        case 'drop':
          ctx.beginPath();ctx.moveTo(0,-1);ctx.bezierCurveTo(-.27,-.55,-.84,.01,-.84,.4);ctx.bezierCurveTo(-.84,1.36,.84,1.36,.84,.4);ctx.bezierCurveTo(.84,.01,.27,-.55,0,-1);ctx.fill();break;
        case 'sun':
          circle(0,0,.48);ctx.fill();for(let i=0;i<8;i++){let a=i*Math.PI/4;line(Math.cos(a)*.68,Math.sin(a)*.68,Math.cos(a),Math.sin(a));}break;
        case 'snow':
          for(let i=0;i<6;i++){ctx.save();ctx.rotate(i*Math.PI/3);line(0,0,0,-1);line(0,-.61,-.27,-.85);line(0,-.61,.27,-.85);ctx.restore();}break;
        case 'diamond':
          polygon(4,1);ctx.stroke();line(-.45,0,.45,0);line(0,-.57,0,.57);break;
        case 'anchor':
          circle(0,-.72,.19);ctx.stroke();line(0,-.5,0,.83);line(-.46,-.25,.46,-.25);ctx.beginPath();ctx.moveTo(-.87,.15);ctx.quadraticCurveTo(-.86,.87,0,.87);ctx.quadraticCurveTo(.86,.87,.87,.15);ctx.stroke();break;
        case 'spiral':
          ctx.beginPath();for(let i=0;i<=150;i++){let a=i/150*Math.PI*4.8,r=i/150;let x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();break;
        case 'leaf':
          ctx.beginPath();ctx.moveTo(-.65,.85);ctx.quadraticCurveTo(-1,-.65,.89,-.91);ctx.quadraticCurveTo(1,1,-.65,.85);ctx.closePath();ctx.stroke();line(-.75,.97,.56,-.56);break;
      }
    }

    function resize(){
      const box=screen.getBoundingClientRect(); W=box.width; H=box.height;
      dpr=Math.min(devicePixelRatio||1,2); canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
      // Bescherm de werkelijke titel en knop, niet de gehele breedte van main.
      const h=intro.querySelector('h1'), range=document.createRange();range.selectNodeContents(h);
      const a=range.getBoundingClientRect(),b=document.getElementById('start').getBoundingClientRect();
      const margin=W<600?14:30;
      safe={l:Math.min(a.left,b.left)-box.left-margin,r:Math.max(a.right,b.right)-box.left+margin,t:a.top-box.top-margin,b:b.bottom-box.top+margin};
      particles=[];clock=0;nextSpawn=rand(2,5);
      const count=reduceMotion.matches?3:(W<600?2:4);
      for(let i=0;i<count;i++)spawn(true);
      paint();
    }
    function nearSafe(x,y,r){return x+r>safe.l&&x-r<safe.r&&y+r>safe.t&&y-r<safe.b;}
    function spawn(initial=false){
      const r=rand(W<600?14:22,W<600?31:48), side=Math.floor(rand(0,4));
      let x,y;
      if(initial){
        let found=false;for(let i=0;i<100;i++){x=rand(r,W-r);y=rand(r,H-r);if(!nearSafe(x,y,r)&&particles.every(p=>Math.hypot(p.x-x,p.y-y)>p.r+r+12)){found=true;break;}}
        if(!found)return;
      } else {
        x=rand(r,W-r);y=rand(r,H-r);
        if(side===0)x=-r;else if(side===1)x=W+r;else if(side===2)y=-r;else y=H+r;
      }
      let angle=initial?rand(0,Math.PI*2):[0,Math.PI,Math.PI/2,-Math.PI/2][side]+rand(-.8,.8);
      const speed=rand(15,62)*(Math.random()<.20?1.6:1);
      particles.push({x,y,r,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,rot:rand(-Math.PI,Math.PI),spin:rand(-.45,.45),shape:pick(shapes),color:pick(palette),opacity:rand(.16,.34),age:initial?3:0,life:rand(12,33),fade:0});
    }
    function update(dt){
      clock+=dt;
      if(clock>=nextSpawn){
        const max=W<600?4:7;
        const n=Math.min(max-particles.length,Math.random()<.16?3:Math.random()<.40?2:1);
        for(let i=0;i<n;i++)spawn();
        nextSpawn=clock+rand(2.4,6.8);
      }
      for(const p of particles){
        p.age+=dt;if(p.age>p.life)p.fade+=dt;
        let ox=p.x,oy=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.spin*dt;
        if(p.x<-p.r){p.x=-p.r;p.vx=Math.abs(p.vx);}if(p.x>W+p.r){p.x=W+p.r;p.vx=-Math.abs(p.vx);}
        if(p.y<-p.r){p.y=-p.r;p.vy=Math.abs(p.vy);}if(p.y>H+p.r){p.y=H+p.r;p.vy=-Math.abs(p.vy);}
        if(nearSafe(p.x,p.y,p.r)){
          if(ox+p.r<=safe.l||ox-p.r>=safe.r){p.x=ox;p.vx*=-1;}
          else if(oy+p.r<=safe.t||oy-p.r>=safe.b){p.y=oy;p.vy*=-1;}
          else {const ds=[Math.abs(p.x-(safe.l-p.r)),Math.abs(p.x-(safe.r+p.r)),Math.abs(p.y-(safe.t-p.r)),Math.abs(p.y-(safe.b+p.r))];const k=ds.indexOf(Math.min(...ds));if(k===0){p.x=safe.l-p.r-.1;p.vx=-Math.abs(p.vx);}else if(k===1){p.x=safe.r+p.r+.1;p.vx=Math.abs(p.vx);}else if(k===2){p.y=safe.t-p.r-.1;p.vy=-Math.abs(p.vy);}else{p.y=safe.b+p.r+.1;p.vy=Math.abs(p.vy);}}
        }
      }
      for(let i=0;i<particles.length;i++)for(let j=i+1;j<particles.length;j++){
        const a=particles[i],b=particles[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),min=(a.r+b.r)*.88;
        if(d>0&&d<min){const nx=dx/d,ny=dy/d,overlap=(min-d)/2;a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
          const rel=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(rel>0){const ma=a.r*a.r,mb=b.r*b.r,imp=1.92*rel/(1/ma+1/mb);a.vx-=imp*nx/ma;a.vy-=imp*ny/ma;b.vx+=imp*nx/mb;b.vy+=imp*ny/mb;a.spin+=rand(-.12,.12);b.spin+=rand(-.12,.12);}}
      }
      particles=particles.filter(p=>p.fade<2.8);
    }
    function paint(){
      ctx.clearRect(0,0,W,H);
      for(const p of particles){ctx.save();ctx.globalAlpha=p.opacity*Math.min(1,p.age/2.2)*Math.max(0,1-p.fade/2.8);ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.scale(p.r,p.r);ctx.fillStyle=p.color;ctx.strokeStyle=p.color;ctx.lineWidth=.13;ctx.lineCap='round';ctx.lineJoin='round';drawSymbol(p.shape);ctx.restore();}
    }
    function animate(now){const dt=last?Math.min((now-last)/1000,.033):0;last=now;update(dt);paint();raf=requestAnimationFrame(animate);}
    function motion() {
      cancelAnimationFrame(raf);
      last = 0;
      if (document.hidden || document.body.classList.contains('learning')) return;
      resize();
      if (!reduceMotion.matches) raf = requestAnimationFrame(animate);
    }
    window.addEventListener('resize', motion);
    reduceMotion.addEventListener('change', motion);
    document.addEventListener('visibilitychange', motion);
    document.addEventListener('workshop-screen', motion);
    motion();
})();
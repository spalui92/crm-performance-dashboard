/* Studio interactions. All analytical quantities derive from the existing aggregate model.
   The scene is a count-based conceptual 3D composition, not ticket-level reconstruction. */
'use strict';
(()=>{
 const D=window.CRM_DATA, $=id=>document.getElementById(id), fmt=n=>n.toLocaleString('en-US');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const menu=document.querySelector('.mobile-menu'),nav=$('main-nav');
 if(menu&&nav){
   function close(){menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation');nav.classList.remove('open')}
   menu.addEventListener('click',()=>{const on=menu.getAttribute('aria-expanded')==='true';if(on)close();else{menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Close navigation');nav.classList.add('open')}});
   nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){close();menu.focus()}});
   document.addEventListener('click',e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))close()});
 }
 if(!D)return;
 const n=D.cube.reduce((s,r)=>s+r[4],0),urgent=D.cube.filter(r=>['High','Critical'].includes(D.dimensions[1][r[1]])).reduce((s,r)=>s+r[4],0),gap=D.cube.reduce((s,r)=>s+r[6],0);
 const rated=D.cube.reduce((s,r)=>s+r[8],0),ratingSum=D.cube.reduce((s,r)=>s+r[9],0);
 const totalProducts=D.productNames.map((name,i)=>({name,v:D.products.reduce((s,r)=>s+(r[4]===i?r[5]:0),0)})).sort((a,b)=>b.v-a.v||a.name.localeCompare(b.name));
 const top5=totalProducts.slice(0,5).reduce((s,x)=>s+x.v,0);
 const gapsByChannel=D.dimensions[0].map((name,i)=>({name,n:D.cube.filter(r=>r[0]===i).reduce((s,r)=>s+r[6],0)})).sort((a,b)=>b.n-a.n);
 const headline=[
   [fmt(D.stats.reversed),'reversed timestamp pairs','warning'],
   [(ratingSum/rated).toFixed(2)+'/5','average recorded CSAT',''],
   [fmt(gapsByChannel[0].n),gapsByChannel[0].name+' urgent tickets missing a first-response record','warning'],
   [(100*top5/n).toFixed(2)+'%','share of all tickets represented by the top five products',''],
   [fmt(D.stats.generic),'generic opening patterns','']
 ];
 const panels=[...document.querySelectorAll('.story-panel')];
 headline.forEach(([value,label,cls],i)=>{
   const p=panels[i];if(!p)return;
   const h=document.createElement('div');h.className='story-headline '+cls;h.textContent=value;
   const small=document.createElement('small');small.textContent=label;h.append(small);p.insertBefore(h,p.querySelector('.story-chart'));
 });
 // Additional visual evidence comes directly from the published chapter claims.
 const closed=D.cube.filter(r=>D.dimensions[3][r[3]]==='Closed').reduce((s,r)=>s+r[4],0);
 if(panels[1]){
   const closure=document.createElement('div');closure.className='closure-layer';
   const ring=document.createElement('div');ring.className='closure-ring';ring.style.setProperty('--closed',(100*closed/n)+'%');ring.setAttribute('role','img');ring.setAttribute('aria-label',fmt(closed)+' closed and '+fmt(n-closed)+' unresolved tickets');
   const center=document.createElement('div');const value=document.createElement('strong');value.textContent=(100*closed/n).toFixed(2)+'%';const small=document.createElement('span');small.textContent='closed';center.append(value,small);ring.append(center);
   const key=document.createElement('div');key.className='closure-key';
   for(const [l,v] of [['Closed',closed],['Unresolved',n-closed]]){const e=document.createElement('div');const sw=document.createElement('i');const text=document.createElement('span');text.textContent=l;const num=document.createElement('b');num.textContent=fmt(v);e.append(sw,text,num);key.append(e);}
   closure.append(ring,key);panels[1].insertBefore(closure,panels[1].querySelector('.story-chart'));
 }
 if(panels[2]){
   const channelMetrics=D.dimensions[0].map((name,i)=>{const r=D.cube.filter(row=>row[0]===i);return {name,volume:r.reduce((s,row)=>s+row[4],0),response:r.reduce((s,row)=>s+row[5],0),gap:r.reduce((s,row)=>s+row[6],0),unresolved:r.reduce((s,row)=>s+row[7],0),rated:r.reduce((s,row)=>s+row[8],0),rating:r.reduce((s,row)=>s+row[9],0)}});
   const m=Object.fromEntries(channelMetrics.map(x=>[x.name,x]));
   const strip=document.createElement('div');strip.className='signal-cards';
   const metrics=[
    ['Phone',fmt(m.Phone.volume-m.Phone.response),'missing response records'],
    ['Email',fmt(m.Email.gap),'urgent missing response'],
    ['Social media',fmt(m['Social media'].unresolved),'urgent unresolved'],
    ['Chat',(m.Chat.rating/m.Chat.rated).toFixed(2)+'/5','mean recorded CSAT']
   ];
   metrics.forEach(([name,v,note])=>{const e=document.createElement('div');const title=document.createElement('span');title.textContent=name;const b=document.createElement('strong');b.textContent=v;const small=document.createElement('small');small.textContent=note;e.append(title,b,small);strip.append(e)});
   panels[2].insertBefore(strip,panels[2].querySelector('.chart-annotation'));
 }
 // The product constellation uses exact ticket counts, not equal-size decorative bubbles.
 const productPanel=panels[3];
 if(productPanel){
   const cosmos=document.createElement('div');cosmos.className='product-universe';cosmos.setAttribute('role','group');cosmos.setAttribute('aria-label','42 products by ticket volume');
   const label=document.createElement('p');label.className='universe-label';label.textContent='Circle area represents workload. Highlighted: top five products.';
   const detail=document.createElement('p');detail.className='universe-detail';detail.setAttribute('role','status');
   const max=totalProducts[0].v;
   function select(x,btn){cosmos.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));detail.replaceChildren();const name=document.createElement('strong');name.textContent=x.name;detail.append(name,document.createTextNode(' · '+fmt(x.v)+' tickets · '+(100*x.v/n).toFixed(2)+'% of the snapshot'));}
   totalProducts.forEach((x,i)=>{const b=document.createElement('button');b.type='button';b.className='universe-dot'+(i<5?' top':'');b.setAttribute('aria-label',x.name+': '+x.v+' tickets');b.title=x.name+' · '+x.v;b.style.setProperty('--delay',i*13);const dot=document.createElement('i');dot.style.setProperty('--dot-size',(Math.sqrt(x.v/max)*76)+'%');b.append(dot);b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>select(x,b));cosmos.append(b);if(i===0)select(x,b)});
   productPanel.insertBefore(label,productPanel.querySelector('.chart-annotation'));productPanel.insertBefore(cosmos,productPanel.querySelector('.chart-annotation'));productPanel.insertBefore(detail,productPanel.querySelector('.chart-annotation'));
 }
 // Short, non-blocking motion reveals. Content always remains visible before a reveal.
 if(!motion.matches&&'IntersectionObserver' in window){
   document.documentElement.classList.add('motion-ready');
   document.querySelectorAll('.dot-grid i').forEach((el,i)=>el.style.setProperty('--delay',Math.min(i,50)*7));
   const observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');observer.unobserve(e.target)}})},{threshold:.16});
   document.querySelectorAll('.story-step,.hero-evidence,.chart-card,.kpi,.action-grid article').forEach(el=>observer.observe(el));
 }
 const canvas=$('signal-core'),toggle=$('motion-toggle'),buttons=[...document.querySelectorAll('[data-core]')];
 if(!canvas||!toggle)return;
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx){canvas.style.display='none';toggle.hidden=true;return}
 const PI=Math.PI, TAU=2*PI, GOLD=PI*(3-Math.sqrt(5));
 const modes={
   all:{count:n,label:'All ticket records',context:'100% of the research snapshot',color:'ice'},
   urgent:{count:urgent,label:'Critical or high priority',context:(100*urgent/n).toFixed(2)+'% of all ticket records',color:'volt'},
   gap:{count:gap,label:'Urgent missing response',context:(100*gap/urgent).toFixed(2)+'% of urgent tickets',color:'flare'}
 };
 // Each visible point represents one unit of an anonymous aggregate.
 // Ordering and spatial position are conceptual, not inferred identities or chronology.
 const shapes={};
 function shape(mode){
   const count=modes[mode].count, arr=new Float32Array(n*3);
   for(let i=0;i<n;i++){
     let x=0,y=0,z=0;
     if(i<count){
       if(mode==='all'){
         const v=1-2*(i+.5)/count, a=i*GOLD, r=Math.sqrt(1-v*v);
         // Fine ridged spherical surface, like a machined data sculpture.
         const ripple=1+.026*Math.sin(a*8)*Math.sin(16*Math.acos(v));
         x=Math.cos(a)*r*ripple; y=v*ripple; z=Math.sin(a)*r*ripple;
       }else if(mode==='urgent'){
         const a=i*GOLD,t=((i*73)%count)/count*TAU,major=.75,minor=.28;
         x=(major+minor*Math.cos(t))*Math.cos(a);z=(major+minor*Math.cos(t))*Math.sin(a);y=minor*Math.sin(t);
       }else{
         const v=1-2*(i+.5)/count,a=i*GOLD,r=Math.sqrt(1-v*v);
         x=Math.cos(a)*r*.76;y=v*.76;z=Math.sin(a)*r*.76;
       }
     }
     arr[3*i]=x;arr[3*i+1]=y;arr[3*i+2]=z;
   }
   return arr;
 }
 Object.keys(modes).forEach(k=>shapes[k]=shape(k));
 let selected='all',from='all',mix=1,modeAt=performance.now(),angle=.37,pitch=-.14,px=0,py=0;
 let w=0,h=0,dpr=1,visible=true,paused=motion.matches,frame=0,last=0,prev=0;
 const colors={ice:['#18374c','#2d5b78','#508cb0','#77c8ef','#c6f3ff'],volt:['#2c3e28','#476638','#91b755','#c3f16c','#efffc6'],flare:['#4d302d','#87543b','#c58055','#ffb27e','#fff0bc']};
 // Resize with the canvas container, including mobile orientation changes.
 function resize(){
   const bounds=canvas.getBoundingClientRect();w=Math.max(1,bounds.width);h=Math.max(1,bounds.height);dpr=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw(performance.now(),true);
 }
 function ellipse(cx,cy,rx,ry,rotation,color,alpha,width=1,dash=[]){
   ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,rotation,0,TAU);ctx.stroke();ctx.restore();
 }
 function draw(now,force=false){
   if(!w||!h)return;
   const dt=prev?Math.min(100,now-prev):16;prev=now;
   if(!paused&&!motion.matches)angle+=dt*.00017;
   if(paused||motion.matches){mix=1;}else{const t=Math.min(1,(now-modeAt)/850);mix=t*t*(3-2*t);}
   const a=shapes[from],b=shapes[selected],count=modes[selected].count,oldCount=modes[from].count;
   ctx.clearRect(0,0,w,h);const cx=w*.53,cy=h*.47,R=Math.min(w,h)*.37;
   // Optical depth, backlight and instrument rings are decorative; the dots carry the counts.
   let gl=ctx.createRadialGradient(cx,cy,0,cx,cy,R*1.42);gl.addColorStop(0,selected==='gap'?'#92552b28':'#75cfff20');gl.addColorStop(.64,'#2c5c7420');gl.addColorStop(1,'#10203100');ctx.fillStyle=gl;ctx.fillRect(0,0,w,h);
   const shade=selected==='gap'?'#ffb180':selected==='urgent'?'#dfff80':'#80dbff';
   ellipse(cx,cy,R*1.20,R*.40,-.28,shade,.18,1);
   ellipse(cx,cy,R*1.23,R*.44,-.28,shade,.14,1,[2,5]);
   ellipse(cx,cy,R*1.12,R*1.12,0,shade,.14,1);
   ellipse(cx,cy,R*1.2,R*1.2,0,'#86b4cf',.12,1,[1,7]);
   // Metallic lighting and perspective are computed continuously with a bounded frame rate.
   const ay=angle+px*.23,ax=pitch+py*.18,cosY=Math.cos(ay),sinY=Math.sin(ay),cosX=Math.cos(ax),sinX=Math.sin(ax);
   const buckets=[[],[],[],[],[]], active=Math.max(count,oldCount);
   const palette=colors[modes[selected].color];
   for(let i=0;i<active;i++){
     const before=i<oldCount?1:0,after=i<count?1:0,visibility=before+(after-before)*mix;
     if(visibility<.04)continue;
     const off=i*3,xx=a[off]+(b[off]-a[off])*mix,yy=a[off+1]+(b[off+1]-a[off+1])*mix,zz=a[off+2]+(b[off+2]-a[off+2])*mix;
     const x=xx*cosY+zz*sinY,z0=-xx*sinY+zz*cosY, y=yy*cosX-z0*sinX,z=yy*sinX+z0*cosX;
     const scale=3.6/(3.6-z),X=cx+x*R*scale,Y=cy+y*R*scale;
     // Surface reflection highlights top-left and front-facing points.
     const light=Math.max(0,Math.min(.999,(z+1)*.31+(-x-y)*.13+.28));
     const band=Math.floor(light*5);
     const size=Math.max(.55,(Math.min(w,h)/420)*(.85+light*1.06)*scale)*(.6+.4*visibility);
     buckets[band].push(X,Y,size,visibility);
   }
   for(let k=0;k<buckets.length;k++){
     ctx.fillStyle=palette[k];const bucket=buckets[k];ctx.globalAlpha=1;
     for(let j=0;j<bucket.length;j+=4){ctx.globalAlpha=bucket[j+3]*(.58+.10*k);const sz=bucket[j+2];ctx.fillRect(bucket[j]-sz/2,bucket[j+1]-sz/2,sz,sz);}
   }
   ctx.globalAlpha=1;
   // A foreground arc reinforces depth without conveying additional quantities.
   ctx.save();ctx.translate(cx,cy);ctx.rotate(-.28);ctx.strokeStyle=shade;ctx.globalAlpha=.38;ctx.lineWidth=1.15;ctx.beginPath();ctx.ellipse(0,0,R*1.20,R*.40,0,.03,PI-.03);ctx.stroke();ctx.restore();
   ctx.globalAlpha=1;
 }
 function loop(now){frame=0;if(!visible||paused||motion.matches||document.hidden)return;if(now-last>32){last=now;draw(now)}frame=requestAnimationFrame(loop);}
 function kick(){if(!frame&&visible&&!paused&&!motion.matches&&!document.hidden)frame=requestAnimationFrame(loop);}
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0}
 function setMode(key){
   if(!modes[key]||selected===key)return;
   from=selected;selected=key;modeAt=performance.now();mix=0;
   if(paused||motion.matches)mix=1;
   const mode=modes[key];$('core-number').textContent=fmt(mode.count);$('core-label').textContent=mode.label;$('core-context').textContent=mode.context;
   canvas.setAttribute('aria-label',mode.label+': '+fmt(mode.count)+' representative points. '+mode.context+'. The spatial arrangement is conceptual.');
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.core===key)));
   draw(performance.now(),true);kick();
 }
 buttons.forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.core)));
 function updateToggle(){toggle.textContent=paused?'Resume motion ▶':'Pause motion ‖';toggle.setAttribute('aria-pressed',String(paused));}
 toggle.addEventListener('click',()=>{paused=!paused;updateToggle();if(paused){stop();draw(performance.now(),true)}else{kick();}});
 if(motion.matches){toggle.textContent='Motion off';toggle.disabled=true;toggle.setAttribute('aria-pressed','true')}
 else updateToggle();
 motion.addEventListener('change',e=>{paused=e.matches;toggle.disabled=e.matches;updateToggle();if(e.matches){stop();draw(performance.now(),true)}else kick()});
 canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!paused&&!motion.matches){const r=canvas.getBoundingClientRect();px=(e.clientX-r.left)/r.width*2-1;py=(e.clientY-r.top)/r.height*2-1;}});
 canvas.addEventListener('pointerleave',()=>{px=0;py=0});
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);else addEventListener('resize',resize);
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)kick();else stop()},{threshold:.03}).observe(canvas);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else kick()});
 resize();kick();
})();

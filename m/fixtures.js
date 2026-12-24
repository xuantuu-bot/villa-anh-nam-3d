/* Hình khối thiết bị theo kích thước catalogue (m). Trục: +Z hướng ra khỏi tường, +X dọc tường, +Y lên. Gốc = điểm f.p */
const FX={build(T,f){
  const g=new T.Group(),mt=(c,r=.35,m=0,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},o||{}));
  const W=mt(0xfafafa,.22),TI=mt(0x7a7672,.35,.15),CR=mt(0xc3c9d0,.2,.2),BK=mt(0x33363a,.5,.05),IN=mt(0xbfc5cc,.3,.15);
  const add=(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o;};
  const box=(w,h,d,m,x,y,z)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
  const cy=(r,h,m,x,y,z,ax='y',r2)=>add(new T.CylinderGeometry(r2===undefined?r:r2,r,h,28),m,x,y,z,ax==='z'?Math.PI/2:0,0,ax==='x'?Math.PI/2:0);
  const tube=(pts,r,m,cl)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',cl===undefined?.2:cl),40,r,12,false),m);
  const lathe=(p,m,y=0)=>{m=m.clone();m.side=T.DoubleSide;return add(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),48),m,0,y,0);};
  const D_=(w,l,z0)=>{const s=new T.Shape(),r=w/2;s.moveTo(-r,z0);s.lineTo(-r,z0+l-r);s.absarc(0,z0+l-r,r,Math.PI,0,true);s.lineTo(r,z0);s.closePath();return s;};
  const up=(s,h,m,y)=>{const e=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:20});e.rotateX(Math.PI/2);return add(e,m,0,y+h,0);};
  const rr=(w,d,r)=>{const s=new T.Shape(),a=w/2,b=d/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-Math.PI/2,0);s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,Math.PI/2);s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,Math.PI/2,Math.PI);s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5);return s;};
  const hand=(x,y,z,m)=>{cy(.014,.2,m,x,y,z);add(new T.CylinderGeometry(.052,.045,.025,24),m,x,y+.12,z+.02,Math.PI/2.6);};
  switch(f.t){
  case 'basin':lathe([[0,-.14],[.1,-.14],[.19,-.05],[.2075,0],[.225,0],[.225,.06],[.212,.06],[.19,0],[.1,-.095],[0,-.105]],W);cy(.031,.012,TI,0,-.098,0);break;
  case 'basin2':{const o=rr(.59,.405,.05),i=rr(.56,.375,.04);o.holes.push(i);up(o,.18,W,-.095);up(rr(.56,.375,.04),.02,W,-.095);cy(.031,.012,TI,0,-.07,0);break;}
  case 'fwall':{const m=f.code==='NF80201C'?CR:TI,L=f.code==='NF80201C'?.21:.173;cy(.0325,.01,m,-.06,0,.005,'z');cy(.0325,.01,m,.06,0,.005,'z');tube([[-.06,0,.01],[-.06,0,L*.72],[-.06,-.012,L*.93],[-.06,-.05,L]],.012,m);cy(.017,.05,m,.06,0,.035,'z');box(.012,.09,.012,m,.06,-.045,.055);break;}
  case 'fsq':box(.22,.1,.01,TI,0,0,.005);box(.04,.022,.193,TI,-.05,0,.1);box(.04,.075,.025,TI,.05,-.01,.03);break;
  case 'shower':case 'shower2':{const sq=f.t==='shower2',w=sq?.5:.302,H=sq?.96:1.045;if(sq)box(w,.03,.13,TI,0,0,.075);else cy(.022,w,TI,0,0,.055,'x');cy(.026,.02,TI,-.075,0,.01,'z');cy(.026,.02,TI,.075,0,.01,'z');cy(.013,.05,TI,-.075,0,.03,'z');cy(.013,.05,TI,.075,0,.03,'z');
    tube([[0,0,.055],[0,H-.04,.055],[0,H,.1],[0,H,.38]],.011,TI,.05);cy(.016,.05,TI,0,.845,.027,'z');cy(.012,.05,TI,0,H-.02,.405);if(sq)box(.33,.012,.22,TI,0,H-.05,.405);else cy(.1275,.012,TI,0,H-.05,.405);
    hand(.045,.52,.09,TI);tube([[.045,.42,.09],[.13,-.1,.12],[.06,-.3,.1],[.02,-.03,.07]],.006,TI,.5);tube([[-.05,-.02,.06],[-.05,-.05,.1],[-.05,-.06,.17]],.012,TI);break;}
  case 'mixer':cy(.026,.19,CR,0,0,.06,'x');cy(.026,.02,CR,-.075,0,.01,'z');cy(.026,.02,CR,.075,0,.01,'z');box(.03,.02,.12,CR,0,.04,.09);tube([[0,-.02,.06],[0,-.04,.12],[0,-.055,.16]],.012,CR);hand(.25,.55,.05,CR);tube([[.25,.45,.05],[.3,-.2,.09],[.1,-.3,.08],[.03,-.03,.06]],.006,CR,.5);break;
  case 'wc':case 'wc2':{const [L,w,H]=f.dim.map(v=>v/1000),t2=f.t==='wc2',sh=.39,b=.15;box(w*(t2?1:.99),H-(t2?sh:.0),b+(t2?.03:0),W,0,(H+(t2?sh:0))/2,(b+(t2?.03:0))/2);box(w*1.01,.022,b+.012,W,0,H,(b)/2+(t2?.015:0));cy(.024,.008,CR,0,H+.013,b/2);
    up(D_(w*.78,L*.8,.02),.2,W,0);up(D_(w*.9,L*.92,.02),.12,W,.18);up(D_(w,L-.0,.02),.09,W,.3);up(D_(w,L-b-.02,b+.02),.03,W,.392);break;}
  case 'bidet':cy(.03,.02,TI,0,0,.01,'z');box(.03,.05,.05,TI,0,.02,.035);cy(.012,.13,TI,0,.05,.055);add(new T.CylinderGeometry(.018,.014,.05,20),TI,0,.12,.075,Math.PI/2.4);tube([[0,-.02,.055],[.07,-.3,.07],[.03,-.38,.05],[0,-.4,.01]],.006,TI,.5);break;
  case 'tub':{lathe([[0,0],[.66,0],[.675,.03],[.7,.58],[.7,.6],[.655,.6],[.65,.57],[.55,.16],[.5,.13],[0,.13]],W);if(f.blk){const m=BK.clone();m.side=T.DoubleSide;add(new T.CylinderGeometry(.703,.679,.55,64,1,true),m,0,.305,0);}cy(.036,.012,CR,0,.135,0);break;}
  case 'tubf':cy(.075,.05,TI,0,.025,0);cy(.024,.8,TI,0,.45,0);tube([[0,.82,0],[0,.98,.0],[0,1.0,.06],[0,.9,.15]],.012,TI,.4);cy(.012,.08,TI,-.05,.685,0,'x');hand(.06,.8,0,TI);tube([[.06,.7,0],[.12,.3,.03],[.06,.25,.02],[.02,.6,0]],.006,TI,.5);break;
  case 'tubf2':box(.15,.045,.15,TI,0,.022,0);box(.045,.79,.045,TI,0,.44,0);box(.045,.03,.26,TI,0,.83,.11);box(.09,.03,.03,TI,.06,.7,0);hand(-.07,.85,0,TI);tube([[-.07,.75,0],[-.13,.35,.03],[-.06,.28,.02],[-.02,.62,0]],.006,TI,.5);break;
  case 'sink':{const [w,d,h]=f.dim.map(v=>v/1000),c={SK78730BO:0xc4552d,SK21002R:0xbfc5cc}[f.code],m=f.nospec?mt(0x9aa0a6,.6,0,{transparent:true,opacity:.7}):c?(f.code==='SK21002R'?IN:mt(c,.6)):BK,t=.012;
    box(w,t,d,m,0,-h,0);box(t,h,d,m,-w/2,-h/2,0);box(t,h,d,m,w/2,-h/2,0);box(w,h,t,m,0,-h/2,-d/2);box(w,h,t,m,0,-h/2,d/2);cy(.05,.006,IN,0,-h+.01,0);
    if(f.ref){box(w+.5,.02,.6,mt(0xd8cdbb,.6,0,{transparent:true,opacity:.55}),0,-.012-h*0-.02+.0,-.02).scale.y=.4;}break;}
  case 'kf':{const m=f.col==='#c9ced6'?CR:BK,H=f.hgt/1000,r=f.rch/1000;cy(.026,H*.35,m,0,H*.175,0);if(H<.35)tube([[0,.05,0],[0,H-.02,0],[0,H,.03],[0,H,r],[0,H-.03,r+.005]],.012,m,.05);else tube([[0,.05,0],[0,H*.72,0],[0,H*.95,r*.2],[0,H,r*.5],[0,H*.93,r*.85],[0,H*.62,r]],.012,m,.5);cy(.007,.09,m,.05,H*.25,0,'x');break;}
  case 'wm':box(.6,.85,.6,mt(0xeceff1,.5),0,.425,0);add(new T.TorusGeometry(.17,.025,12,40),mt(0x495057,.4),0,.43,.302);cy(.15,.01,mt(0x343a40,.2,.2,{transparent:true,opacity:.8}),0,.43,.303,'z');box(.56,.07,.005,mt(0xced4da,.5),0,.8,.303);break;
  case 'tankh':{const [L,w,H]=f.dim.map(v=>v/1000),r=Math.min(w,H*.9)/2,yc=H-r;cy(r,L*.88,IN,0,yc,0,'z');for(const s of[-1,1]){const q=add(new T.SphereGeometry(r,32,12,0,Math.PI*2,0,Math.PI/2),IN,0,yc,s*L*.44,s*Math.PI/2);q.scale.y=.06*L/r;}
    for(const s of[-.3,.3]){add(new T.TorusGeometry(r*1.005,.012,8,48),mt(0x868e96,.5,.4),0,yc,s*L);box(w*.85,.06,.06,mt(0x868e96,.5,.4),0,.03,s*L);for(const x of[-1,1])box(.05,H*.42,.05,mt(0x868e96,.5,.4),x*w*.36,H*.21,s*L);}cy(.2,.05,IN,0,H,0);break;}
  case 'solar':{const w=f.dim[0]/1000,d=f.dim[1]/1000,P=mt(0x1b2a41,.2,.3),a=.35;for(const s of[-1,1]){add(new T.BoxGeometry(w/2-.03,.07,d*1.02),P,s*w/4,.62,0,a);}cy(.26,w*1.05,mt(0xe9ecef,.4,.2),0,1.35,-d/2-.02,'x');for(const s of[-1,1]){box(.04,1.15,.04,IN,s*w*.45,.57,-d/2);box(.04,.3,.04,IN,s*w*.45,.15,d/2);box(.04,.04,d,IN,s*w*.45,.03,0);}break;}
  case 'pit':{const [L,w,h]=f.dim.map(v=>v/1000);const e=box(w,h,L,mt(0x8d99a6,.9,0,{transparent:true,opacity:.22,depthWrite:false}),0,h/2,0);e.add(new T.LineSegments(new T.EdgesGeometry(e.geometry),new T.LineBasicMaterial({color:0x5c6670})));break;}
  case 'cab':{const [w,d,h]=f.dim.map(v=>v/1000);const e=box(w,h,d,mt(0xadb5bd,.7,0,{transparent:true,opacity:.25,depthWrite:false}),0,h/2,0);e.add(new T.LineSegments(new T.EdgesGeometry(e.geometry),new T.LineBasicMaterial({color:0x495057})));break;}
  case 'pump':{const s=f.big?1:.55,m=mt(0x2b8a3e,.5,.2);cy(.075*s,.22*s,m,0,.1*s,0);cy(.095*s,.05*s,mt(0x343a40,.5),0,-.01,0);box(.12*s,.09*s,.07*s,mt(0x343a40,.5),.09*s,.12*s,0);cy(.04*s,.2*s,m,0,-.0,0,'z');break;}
  case 'meter':cy(.05,.07,mt(0x1c7ed6,.4),0,.03,0);cy(.03,.2,mt(0xb08d3c,.35,.7),0,0,0,'z');break;
  case 'tap':{const b=mt(0xc9a227,.35,.7);cy(.014,.06,b,0,0,.03,'z');tube([[0,0,.05],[0,-.005,.09],[0,-.05,.11]],.011,b);cy(.006,.04,b,0,.03,.03);box(.06,.008,.014,mt(0x2f9e44,.5),0,.05,.03);break;}
  }
  return g;}};

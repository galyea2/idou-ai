/* アンティークの懐中時計（スケルトン：中の歯車が見える）。本物の時刻で動き、秒針は一秒ごとに小さく弾む */
export function makeClock(el){
 const NS='http://www.w3.org/2000/svg',P=Math.PI;
 const gear=(r,n,hole)=>{let d='';const ri=r*.84,tw=P/n;for(let i=0;i<n;i++){const a=i*2*tw;const pts=[[ri,a-tw*.5],[r,a-tw*.28],[r,a+tw*.28],[ri,a+tw*.5]];pts.forEach(([rr,aa],k)=>{d+=(i===0&&k===0?'M':'L')+(rr*Math.cos(aa)).toFixed(2)+' '+(rr*Math.sin(aa)).toFixed(2)})}
  d+='Z';const sp=5,ir=r*.62;for(let k=0;k<sp;k++){const a0=k*2*P/sp+.22,a1=(k+1)*2*P/sp-.22,h=r*.2;d+=`M${(h*Math.cos(a0)).toFixed(2)} ${(h*Math.sin(a0)).toFixed(2)}L${(ir*Math.cos(a0)).toFixed(2)} ${(ir*Math.sin(a0)).toFixed(2)}A${ir} ${ir} 0 0 1 ${(ir*Math.cos(a1)).toFixed(2)} ${(ir*Math.sin(a1)).toFixed(2)}L${(h*Math.cos(a1)).toFixed(2)} ${(h*Math.sin(a1)).toFixed(2)}Z`}
  return d+`M${hole} 0A${hole} ${hole} 0 1 0 ${-hole} 0A${hole} ${hole} 0 1 0 ${hole} 0Z`};
 let ticks='',nums='';const R=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
 for(let i=0;i<60;i++){const a=i*6*P/180,big=i%5===0,r0=big?74:77,x0=Math.sin(a)*r0,y0=-Math.cos(a)*r0,x1=Math.sin(a)*80,y1=-Math.cos(a)*80;ticks+=`<line x1="${x0.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${x1.toFixed(2)}" y2="${y1.toFixed(2)}" stroke-width="${big?1.6:.6}"/>`}
 R.forEach((s,i)=>{nums+=`<text transform="rotate(${i*30}) translate(0 -61)" >${s}</text>`});
 let beads='';for(let i=0;i<48;i++){const a=i*2*P/48;beads+=`<circle cx="${(Math.cos(a)*92).toFixed(2)}" cy="${(Math.sin(a)*92).toFixed(2)}" r="1.5"/>`}
 el.innerHTML=`<svg viewBox="-100 -100 200 200" xmlns="${NS}">
 <defs>
  <radialGradient id="ckB" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff1bf"/><stop offset=".35" stop-color="#d9b25a"/><stop offset=".7" stop-color="#8e6420"/><stop offset="1" stop-color="#4a320c"/></radialGradient>
  <linearGradient id="ckB2" x1="0" y1="-1" x2="0" y2="1"><stop offset="0" stop-color="#5a3d0f"/><stop offset=".5" stop-color="#c9a24c"/><stop offset="1" stop-color="#fff0c0"/></linearGradient>
  <radialGradient id="ckD" cx="45%" cy="38%" r="70%"><stop offset="0" stop-color="#fbf4df"/><stop offset=".7" stop-color="#eadcb4"/><stop offset="1" stop-color="#c9b17c"/></radialGradient>
  <radialGradient id="ckW" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#2a1d0e"/><stop offset="1" stop-color="#0b0704"/></radialGradient>
  <linearGradient id="ckG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe7a3"/><stop offset=".5" stop-color="#c69a3f"/><stop offset="1" stop-color="#7a5418"/></linearGradient>
  <linearGradient id="ckS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a5bb0"/><stop offset=".5" stop-color="#1b2c66"/><stop offset="1" stop-color="#0d1533"/></linearGradient>
  <clipPath id="ckC"><circle r="43"/></clipPath>
  <radialGradient id="ckGl" cx="35%" cy="25%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 </defs>
 <circle r="99" fill="url(#ckB)"/><circle r="95" fill="none" stroke="url(#ckB2)" stroke-width="3"/>
 <g fill="#f3d98c" opacity=".85">${beads}</g>
 <circle r="88.5" fill="#3d2a0b"/><circle r="87" fill="url(#ckD)"/>
 <circle r="83" fill="none" stroke="#6b4a1a" stroke-width=".5"/><circle r="70.5" fill="none" stroke="#6b4a1a" stroke-width=".4"/>
 <g stroke="#2b1d0b">${ticks}</g>
 <g fill="#24180a" font-family="Cormorant Garamond,Georgia,serif" font-weight="600" font-size="12.5" text-anchor="middle" dominant-baseline="central">${nums}</g>
 <circle r="44" fill="url(#ckW)" stroke="url(#ckB2)" stroke-width="2.2"/>
 <g clip-path="url(#ckC)">
  <g transform="translate(-12 8)"><path class="g1" d="${gear(25,24,3)}" fill="url(#ckG)" fill-rule="evenodd" stroke="#4d3510" stroke-width=".5"/></g>
  <g transform="translate(17 -13)"><path class="g2" d="${gear(15,15,2.4)}" fill="url(#ckG)" fill-rule="evenodd" stroke="#4d3510" stroke-width=".5"/></g>
  <g transform="translate(18 20)"><path class="esc" d="${gear(12,15,2)}" fill="#e9c877" fill-rule="evenodd" stroke="#4d3510" stroke-width=".5"/></g>
  <g transform="translate(-22 -20)"><path class="g3" d="${gear(11,12,1.8)}" fill="url(#ckG)" fill-rule="evenodd" stroke="#4d3510" stroke-width=".5" opacity=".9"/></g>
  <circle cx="-12" cy="8" r="3.6" fill="#7a1022" stroke="#d6b05a" stroke-width=".8"/><circle cx="17" cy="-13" r="2.6" fill="#7a1022" stroke="#d6b05a" stroke-width=".7"/><circle cx="18" cy="20" r="2.3" fill="#7a1022" stroke="#d6b05a" stroke-width=".6"/>
 </g>
 <g class="hr"><path d="M-2.6 10 L-1.6 -30 Q0 -34 1.6 -30 L2.6 10 Z" fill="url(#ckS)"/><circle cy="-36" r="7" fill="none" stroke="url(#ckS)" stroke-width="2.6"/><path d="M0 -43 L-2.2 -50 L0 -54 L2.2 -50Z" fill="url(#ckS)"/></g>
 <g class="mn"><path d="M-2 12 L-1.1 -50 Q0 -54 1.1 -50 L2 12 Z" fill="url(#ckS)"/><circle cy="-56" r="5" fill="none" stroke="url(#ckS)" stroke-width="2"/><path d="M0 -61 L-1.6 -67 L0 -76 L1.6 -67Z" fill="url(#ckS)"/></g>
 <g class="sec"><path d="M-.6 22 L-.35 -74 L.35 -74 L.6 22 Z" fill="#a8152b"/><circle cy="16" r="4.2" fill="#a8152b"/><circle cy="-58" r="2.6" fill="none" stroke="#a8152b" stroke-width="1"/></g>
 <circle r="4.6" fill="url(#ckG)" stroke="#5a3d0f" stroke-width=".6"/><circle r="1.6" fill="#fff4cf"/>
 <circle r="87" fill="url(#ckGl)"/><path d="M-62 -52 A82 82 0 0 1 30 -78" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;
 const q=s=>el.querySelector(s),hr=q('.hr'),mn=q('.mn'),sec=q('.sec'),g1=q('.g1'),g2=q('.g2'),g3=q('.g3'),esc=q('.esc');
 let lastS=-1,secA=0,secD=0,secV=0,escA=0,escD=0,escV=0,tl=0;
 function tick(){const d=new Date(),s=d.getSeconds(),m=d.getMinutes()+s/60,h=(d.getHours()%12)+m/60,t=performance.now()/1000;
  hr.setAttribute('transform',`rotate(${(h*30).toFixed(2)})`);mn.setAttribute('transform',`rotate(${(m*6).toFixed(2)})`);
  if(s!==lastS){if(lastS<0){secA=secD=s*6}else secA+=((s-lastS+60)%60)*6;lastS=s;escA+=24}
  /* ばねのように、少し行きすぎて戻る */const dt=Math.min(.05,t-(tl||t));tl=t;for(let k=0;k<4;k++){const h=dt/4;secV+=((secA-secD)*900-secV*26)*h;secD+=secV*h;escV+=((escA-escD)*700-escV*24)*h;escD+=escV*h}
  sec.setAttribute('transform',`rotate(${secD.toFixed(2)})`);esc.setAttribute('transform',`rotate(${escD.toFixed(2)})`);
  g1.setAttribute('transform',`rotate(${(t*6)%360})`);g2.setAttribute('transform',`rotate(${(-t*10)%360})`);g3.setAttribute('transform',`rotate(${(-t*13)%360})`);
  requestAnimationFrame(tick)}
 requestAnimationFrame(tick)}

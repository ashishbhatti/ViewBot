/* One transparent frame. Geometry and timing both stay local to the caller. */
(() => {
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const phase = x => clamp(x, 0, 1);
  const blend = (a,b,t) => [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
  function cubic(a,b,c,d,t) {
    const p=blend(a,b,t), q=blend(b,c,t), r=blend(c,d,t);
    return blend(blend(p,q,t),blend(q,r,t),t);
  }

  window.drawViewBotInk = (canvas,box,label,progress=1) => {
    const c=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
    if (!c || !w || !h) return;
    c.save();
    try {
      c.setTransform(1,0,0,1,0,0);
      c.clearRect(0,0,w,h);
      const p=phase(Number(progress));
      if (!p || !Array.isArray(box) || box.length!==4 ||
          !box.every(v=>Number.isFinite(v) && v>=0 && v<=1000)) return;
      const [y0,x0,y1,x1]=box;
      if (x1<=x0 || y1<=y0) return;
      const u=Math.min(w,h), x=w*(x0+x1)/2000, y=h*(y0+y1)/2000;
      const pen=Math.max(1.5,u*.011);
      const rx=Math.max(2.7*pen, w*(x1-x0)/2000+1.15*pen);
      const ry=Math.max(2.7*pen, h*(y1-y0)/2000+1.15*pen);
      c.globalAlpha=1;
      c.globalCompositeOperation='source-over';
      c.lineCap=c.lineJoin='round';
      c.setLineDash([]);

      // Draw only the travelled part of a stroke, including a fractional last segment.
      function stroke(fn,count,t,weight=1) {
        if (t<=0) return;
        c.beginPath();
        c.moveTo(...fn(0));
        for(let i=1;i<count*t;i++) c.lineTo(...fn(i/count));
        c.lineTo(...fn(t));
        c.shadowColor='#00cfff';
        c.shadowBlur=pen*1.65;
        c.lineWidth=pen*weight*1.24;
        c.strokeStyle='rgba(0,61,151,.80)';
        c.stroke();
        c.shadowBlur=0;
        c.lineWidth=pen*weight;
        c.strokeStyle='#008aff';
        c.stroke();
        c.lineWidth=.54*pen*weight;
        c.strokeStyle='#00d8ff';
        c.stroke();
        c.lineWidth=.18*pen*weight;
        c.strokeStyle='#bcffff';
        c.stroke();
      }

      // A shallow overlap and a tiny tilt give the loop a hand-drawn seam.
      stroke(t=>{
        const a=2*Math.PI*(1.045*t-.296);
        const r=1+.023*Math.sin(3*a+.6)+.013*Math.cos(5*a)-.087*Math.exp(-t*26);
        return [
          clamp(x+rx*r*(Math.cos(a)+.035*Math.sin(a)),pen,w-pen),
          clamp(y+ry*r*(Math.sin(a)-.06*Math.cos(a)),pen,h-pen)
        ];
      },128,phase(p/.49));
      if (p<=.49) return;

      let text=String(label||'').trim().replace(/\s+/g,' ');
      const font=Math.max(10,.036*u);
      c.font='600 '+font+'px system-ui, sans-serif';
      if (text && c.measureText(text).width>.40*u) {
        // Preserve whole Devanagari clusters when a label has to be shortened.
        const letters=typeof Intl.Segmenter==='function'
          ? Array.from(new Intl.Segmenter().segment(text),s=>s.segment)
          : Array.from(text);
        letters.length=Math.min(letters.length,28);
        do { letters.pop(); text=letters.join('').trimEnd()+'…'; }
        while (letters.length && c.measureText(text).width>.40*u);
      }
      const tw=text?c.measureText(text).width+font*1.05:0, th=text?font*1.62:0;

      // Choose the roomiest side, favouring a diagonal sweep above the subject.
      const pad=pen*2;
      let best;
      for(const [nx,ny] of [[0,-1],[0,1],[1,0],[-1,0]]) {
        for(const side of [1,-1]) {
          const tx=ny?side:0, ty=nx?side:0;
          const at=(a,b)=>[x+nx*a+tx*b,y+ny*a+ty*b];
          const radial=nx?rx:ry, lateral=nx?ry:rx;
          const room=nx?(nx>0?w-x:x):(ny>0?h-y:y);
          const span=tx?(tx>0?w-x:x):(ty>0?h-y:y);
          const d=radial+pen*1.55, k=Math.min(lateral*.23,.046*u);
          const far=Math.min(.249*u,room-d-pad-(nx?tw:th)-pen);
          const across=Math.min(.278*u,span-k-pad-(nx?th:tw)/2);
          const score=far+.64*across+(ny===-1 ? .024 : ny ? .011 : 0)*u+.003*side*u;
          if(far<.067*u || across<.065*u || (best && best.score>=score)) continue;
          const a=at(d+far,k+across), b=at(d,k);
          const pt=(f,l)=>at(d+far*f,k+across*l);
          best={score,a,b,c1:pt(.32,1.02),c2:pt(1.20,.04),nx,ny};
        }
      }
      if(!best) return;
      const {a,b,c1,c2,nx,ny}=best;
      stroke(t=>cubic(a,c1,c2,b,t),66,phase((p-.49)/.35));
      // The two flicks of the arrowhead land just outside the ring.
      const len=Math.min(u*.062, .34*Math.hypot(a[0]-b[0],a[1]-b[1]));
      const angle=Math.atan2(c2[1]-b[1],c2[0]-b[0]);
      for (const side of [1,-1]) {
        const wing=(r,turn)=>[b[0]+r*len*Math.cos(angle+side*turn),b[1]+r*len*Math.sin(angle+side*turn)];
        stroke(t=>cubic(b,wing(.29,.41),wing(.73,.49),wing(1,.61),t),16,phase((p-(side===1 ? .84 : .90))/.10),.94);
      }
      if (!text) return;
      c.globalAlpha=phase((p-.52)/.18);
      const cx=clamp(a[0]+nx*(tw/2+pen),tw/2+pad,w-tw/2-pad);
      const cy=clamp(a[1]+ny*(th/2+pen),th/2+pad,h-th/2-pad);
      c.beginPath();
      c.roundRect(cx-tw/2,cy-th/2,tw,th,font*.48);
      c.fillStyle='rgba(7,25,47,.73)';
      c.fill();
      c.strokeStyle='rgba(208,246,255,.60)';
      c.lineWidth=pen*.14;
      c.stroke();
      c.textAlign='center';
      c.textBaseline='middle';
      c.fillStyle='white';
      c.fillText(text,cx,cy+font*.03);
    } finally { c.restore(); }
  };
})();

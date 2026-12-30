// Club badges: a shape, a symbol and three colours, drawn the same way on screen and on the shirt.
export const SHAPES={
  shield:'M12 8h76v44c0 24-18 36-38 44C30 88 12 76 12 52z',
  round:'M50 4a46 46 0 1 0 0 92a46 46 0 1 0 0-92z',
  hex:'M50 3l41 23.5v47L50 97 9 73.500v-47z',
  crown:'M10 18l13 8 14-14 13 12 13-12 14 14 13-8v38c0 22-19 33-40 42C29 89 10 78 10 56z',
  diamond:'M50 2l40 48-40 48L10 50z',
  tall:'M20 5h60l8 10v52L50 97 12 67V15z',
};
// symbols live in a 100x100 box; fill rule evenodd
export const SYMBOLS={
  falcon:['صقر','M50 24c6 0 10 4 11 9l8 4-8 2c0 3-1 6-2 8 12-2 22-8 29-17-1 22-12 37-30 41l4 13-12-9-12 9 4-13C24 67 13 52 12 30c7 9 17 15 29 17-3-5-4-11-1-17 2-4 6-6 10-6z'],
  palm:['نخلة','M47 86c2-14 2-24 0-36-8 2-14 7-17 15-4-11 1-19 11-22-9-3-17-1-24 6 1-12 11-18 23-13-5-7-12-9-20-7 7-9 20-9 28 2 1-9 6-15 15-16-4 4-6 9-6 14 7-7 17-8 26-2-8 0-14 3-18 8 10-3 19 2 21 13-6-6-13-8-21-5 9 4 13 12 9 22-3-8-9-13-17-15 1 12 1 22 3 36z'],
  lion:['أسد','M50 14c10 0 17 3 22 9 8 2 12 8 12 16 4 7 3 15-2 21 0 9-5 15-13 17-5 7-11 10-19 10s-14-3-19-10c-8-2-13-8-13-17-5-6-6-14-2-21 0-8 4-14 12-16 5-6 12-9 22-9zM36 40c-3 7-3 14 0 21l8 5-3 8c5 5 13 5 18 0l-3-8 8-5c3-7 3-14 0-21l-9 5-5-6-5 6zM38 48l8 3-7 3zM62 48l-8 3 7 3zM45 62h10l-5 6z'],
  sword:['سيفين','M20 16c22 12 38 28 47 47l7-4 4 6-7 4 9 11-7 6-9-12-7 5-4-7 6-4C50 50 35 32 20 16zM80 16C70 25 62 35 55 46l4 7C64 40 71 28 80 16zM45 60l-6 9 6 4-4 7-7-5-9 12-7-6 9-11-7-4 4-6 7 4 7-13z'],
  star:['نجمة','M50 12l11 27 29 2-22 19 7 29-25-16-25 16 7-29L10 41l29-2z'],
  wave:['موج','M10 40c10-14 24-14 34-2 6 7 14 7 20 0 8-9 18-10 26-3v12c-9-6-16-4-22 3-8 9-20 9-28 0-8-10-20-9-30 4zM10 62c10-14 24-14 34-2 6 7 14 7 20 0 8-9 18-10 26-3v12c-9-6-16-4-22 3-8 9-20 9-28 0-8-10-20-9-30 4z'],
  castle:['قلعة','M18 26h11v9h9v-9h24v9h9v-9h11v18l-6 5v33H60V67c0-6-4-10-10-10s-10 4-10 10v15H24V49l-6-5zM44 24V12l16 5-11 4v3z'],
  volcano:['بركان','M40 40h20l8 13 20 32H12l20-32zM41 46l-5 12 7-4 6 14 5-13 9 6-4-15zM48 34c-8-6-6-14 0-20 0 7 8 8 7 15 5-3 6-8 5-13 7 7 6 14 0 18z'],
  bolt:['برق','M58 8L24 54h20l-6 38 38-50H54z'],
  horse:['خيل','M34 88c-2-16 4-26 14-34-7 2-13 6-17 12l-9-8c3-18 14-32 32-38l4-9 6 8c14 5 20 18 20 34 0 14-3 25-6 35zM52 34a3.500 3.500 0 1 0 .1 0z'],
  sun:['شمس','M50 32a18 18 0 1 0 .1 0zM46 8h8l-1 17h-6zM46 92h8l-1-17h-6zM8 46v8l17-1v-6zM92 46v8l-17-1v-6zM18 23l6-6 11 13-4 4zM77 83l6-6-13-11-4 4zM83 23l-6-6-11 13 4 4zM18 77l6 6 11-13-4-4z'],
  wolf:['ذيب','M20 14l16 16h28l16-16c4 16 4 30-2 42L62 70l-6 18H44l-6-18-16-14c-6-12-6-26-2-42zM32 44l13 9-10 2zM68 44l-13 9 10 2zM44 74h12l-6 7z'],
  anchor:['مرساة','M50 10a10 10 0 0 0-5 18.700V36H32v8h13v32c-10-2-17-8-20-17l6-1-11-15-9 17 6-1c4 17 16 28 33 30 17-2 29-13 33-30l6 1-9-17-11 15 6 1c-3 9-10 15-20 17V44h13v-8H55v-7.300A10 10 0 0 0 50 10zM50 16a4 4 0 1 1-.1 0z'],
  mountain:['جبل','M6 80L36 28l13 22 9-14 36 44zM36 40l-9 16 8-3 5 6 5-6zM58 47l-6 9 5 4 5-3 5 4z'],
  crescent:['هلال','M62 12a40 40 0 1 0 22 56A33 33 0 1 1 62 12zM74 28l4 10 11 1-9 7 3 11-9-6-9 6 3-11-9-7 11-1z'],
  gem:['ألماسة','M28 18h44l18 22-40 46L10 40zM30 24L19 38h16zM38 24l-2 14h28l-2-14zM70 24l-5 14h16zM21 43l25 28-10-28zM41 43l9 28 9-28zM64 43L54 71l25-28z'],
};
const P={}; const path=(k,d)=>P[k]??=new Path2D(d);
export function drawCrest(x,cr,ox,oy,s){ // x: 2D context, cr: {shape,sym,a,b,c} a field, b symbol, c border
  const k=s/100; x.save(); x.translate(ox,oy); x.scale(k,k); const S=path('s'+cr.shape,SHAPES[cr.shape]||SHAPES.shield); x.lineJoin='round';
  x.fillStyle=cr.a; x.fill(S); if(cr.split){ x.save(); x.clip(S); x.fillStyle=cr.d||cr.c; if(cr.split==='half')x.fillRect(50,0,50,100); else if(cr.split==='bars')for(let i=0;i<4;i++)x.fillRect(12+i*22,0,11,100); else if(cr.split==='top')x.fillRect(0,0,100,30); x.restore(); }
  x.save(); x.clip(S); x.strokeStyle=cr.c; x.lineWidth=11; x.stroke(S); x.restore();
  const m=cr.shape==='round'?.60:cr.shape==='diamond'?.50:.62; x.translate(50,cr.shape==='crown'?52:cr.shape==='shield'||cr.shape==='tall'?47:50); x.scale(m,m); x.translate(-50,-50); x.fillStyle=cr.b; x.fill(path('y'+cr.sym,(SYMBOLS[cr.sym]||SYMBOLS.star)[1]),'evenodd'); x.restore(); }
const cache={};
export function crestURL(cr,size=128){ const k=JSON.stringify(cr)+size; if(cache[k])return cache[k]; const c=document.createElement('canvas'); c.width=c.height=size; drawCrest(c.getContext('2d'),cr,0,0,size); return cache[k]=c.toDataURL(); }

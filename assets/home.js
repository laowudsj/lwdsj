'use strict';
const $ = selector=>document.querySelector(selector);
const panel = $("#panel");
async function paintLogo() {
  // Render the supplied pixel font at its native grid, then bevel each stroke.
  const fonts = await document.fonts.load('12px Pixel','我的世界');
  if (!fonts.length) return;
  const canvas = $('#logo'), ctx = canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=64; canvas.height=22;
  ctx.font='12px Pixel'; ctx.textBaseline='alphabetic';
  [...'我的世界'].forEach((ch,i)=>ctx.fillText(ch,i*14+1,15));
  const source = ctx.getImageData(0,0,64,22).data, points=[];
  for(let i=0;i<64*22;i++) if(source[i*4+3]>90) points.push([i%64,Math.floor(i/64)]);
  if(!points.length) return;
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.min(...xs),top=Math.min(...ys),s=6;
  canvas.width=(Math.max(...xs)-left+1)*s+14;
  canvas.height=(Math.max(...ys)-top+1)*s+21;
  function layer(offset,expand,color){
    ctx.fillStyle=color;
    for(const [x,y] of points) ctx.fillRect((x-left)*s+7-expand,(y-top)*s+7+offset-expand,s+expand*2,s+expand*2);
  }
  for(let i=7;i>=0;i--) layer(i,5,'#241d31');
  for(let i=7;i>=1;i--) layer(i,2,'#665d70');
  layer(2,2,'#a79fab');
  layer(0,2,'#fffef3');
  const shade=ctx.createLinearGradient(0,0,0,canvas.height-12);
  shade.addColorStop(0,'#fffef8'); shade.addColorStop(.55,'#f7f4ed'); shade.addColorStop(1,'#d6cfd2');
  layer(1,1,shade);
  $('h1 span').hidden=true;canvas.hidden=false;
}
paintLogo().catch(()=>{});
for (const [x,y] of [[13,14],[28,26],[76,19],[63,12],[82,43],[24,54],[68,56],[36,9],[39,30],[56,21],[18,36],[89,12]]) {
  const star=document.createElement('i');
  star.style.cssText='left:'+x+'%;top:'+y+'%;animation-delay:-'+(x%7)/2+'s';
  $('#stars').append(star);
}

function show(id) {
  for(const section of panel.querySelectorAll('section')) section.hidden=section.id!==id;
  $('#headline').textContent=$('#'+id).dataset.title;

  if(!panel.open) panel.showModal();
  panel.scrollTop=0;
  $('#close').focus({preventScroll:true});
}
for(const button of document.querySelectorAll('[data-open]')) button.onclick=()=>show(button.dataset.open);
$('#close').onclick=()=>panel.close();
panel.onclick=e=>{

  const r=panel.getBoundingClientRect();
  if(e.target===panel && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) panel.close();
};

document.getElementById("start").onclick=()=>show("setup");
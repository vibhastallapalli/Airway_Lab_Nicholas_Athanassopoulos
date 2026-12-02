const canvas = document.getElementById("airway");
const ctx = canvas.getContext("2d");
const density = (canvas.width || 620)/620;
const points = [
  {x:54,y:242,id:"stoma",anchor:[234,322,13]},
  {x:54,y:333,id:"flange",anchor:[217,352,27]},
  {x:568,y:308,id:"ties",anchor:[364,349,12]},
  {x:568,y:390,id:"outer",anchor:[336,431,5]},
  {x:568,y:226,id:"inner",anchor:[313,351,1]},
  {x:568,y:460,id:"cuff",anchor:[343,404,13]},
  {x:54,y:421,id:"pilot",anchor:[156,391,20]}
];

const face = new Path2D("M410 486 Q399 454 388 430 Q381 393 375 361 Q360 314 370 266 Q393 233 410 207 Q433 134 392 76 Q361 32 303 29 Q237 25 201 68 Q177 98 178 135 Q170 146 150 175 Q144 186 157 190 L175 193 Q172 199 171 208 Q167 214 177 218 Q168 223 175 230 Q174 243 181 259 Q188 274 212 272 L243 266 Q252 288 248 306 Q244 333 229 354 Q213 390 207 434 Q198 459 176 487 Z");
const airwayCavity = new Path2D("M176 184 Q192 177 209 165 Q250 141 288 152 Q322 157 330 180 Q331 196 325 219 L326 259 Q327 285 327 294 Q334 315 338 335 L345 478 L309 478 L306 335 Q303 310 303 294 Q299 271 293 254 Q272 232 268 212 Q257 200 209 195 L175 193 Z");

// The cut wall is drawn in its own plane. Mesh vertices extend away from that plane.
const headSections = [
  [29,290,315,10],[43,232,351,34],[68,201,385,52],[98,184,405,65],
  [135,178,420,70],[175,150,421,70],[190,160,417,67],[214,172,406,61],
  [244,178,386,53],[268,239,370,47],[305,249,367,39],[335,237,370,41],
  [360,225,375,43],[395,215,381,46],[430,208,388,51],[458,198,399,57],
  [486,176,410,67]
];
const materials = {
  skin:[173,106,87], outer:[143,183,201], inner:[204,231,238], cuff:[102,176,181],
  ties:[70,127,141], dressing:[224,220,191], flange:[174,210,220], pilot:[136,195,214],
  hme:[164,192,183], valve:[153,114,191], oxygen:[77,147,153]
};
const tubeLine = [
  [207,327,0],[236,328,0],[270,329,0],[286,331,0],[302,336,0],
  [315,346,0],[323,362,0],[327,380,0],[327,402,0],[327,420,0],[327,430,0]
];
const camera = {yaw:-.36,pitch:-.075,zoom:1};
let previousFigure = null;
let hoveredPoint = -1;

function clamp(value,min,max) {
  return Math.max(min,Math.min(max,value));
}

function makeProjector(labeling) {
  const zoom = camera.zoom * (labeling ? 1.30 : 1.06);
  const close = clamp((zoom - 1) * .91,0,1);
  const cx = 302 - 38*close;
  const cy = 251 + 106*close;
  const yaw = Math.cos(camera.yaw);
  const side = Math.sin(camera.yaw);
  const pitch = Math.cos(camera.pitch);
  const tilt = Math.sin(camera.pitch);
  return ([x,y,z]) => {
    const horizontal = (x-cx)*yaw + z*side;
    const depth = z*yaw - (x-cx)*side;
    return [310 + zoom*horizontal,246 + zoom*((y-cy)*pitch-depth*tilt),depth*pitch + (y-cy)*tilt];
  };
}

function shade(rgb, light) {
  return `rgb(${rgb.map(channel => Math.round(clamp(channel*light,0,255))).join(",")})`;
}

function polygon(vertices, fill) {
  ctx.beginPath();
  ctx.moveTo(vertices[0][0],vertices[0][1]);
  for (const [x,y] of vertices.slice(1)) ctx.lineTo(x,y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = fill;
  ctx.lineWidth = .65;
  ctx.stroke();
}

function meshFace(faces, vertices, material, project) {
  const p = vertices.map(project);
  const [a,b,c] = p;
  const n = [
    (b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),
    (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),
    (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  ];
  const magnitude = Math.hypot(...n) || 1;
  const front = n[2] >= 0 ? 1 : -1;
  const light = .63 + .48*Math.max(0,front*(-.43*n[0]-.46*n[1]+.77*n[2])/magnitude);
  faces.push({vertices:p,fill:shade(material,light),depth:p.reduce((sum,v)=>sum+v[2],0)/p.length});
}

function drawMesh(faces) {
  faces.sort((a,b)=>a.depth-b.depth);
  for (const face of faces) polygon(face.vertices,face.fill);
}

function connectRings(rings,material,project,faces) {
  for (let row=1;row<rings.length;row++) {
    for (let col=1;col<rings[row].length;col++) {
      meshFace(faces,[rings[row-1][col-1],rings[row-1][col],rings[row][col],rings[row][col-1]],material,project);
    }
  }
}

function drawHeadVolume(project) {
  const shell = headSections.map(([y,front,back,depth]) => Array.from({length:25},(_,i)=>{
    const angle = i*Math.PI/24;
    return [(front+back)/2 + (back-front)/2*Math.cos(angle),y,-depth*Math.sin(angle)];
  }));
  const faces = [];
  connectRings(shell,materials.skin,project,faces);
  drawMesh(faces);
}

function stamp(d, fill, stroke, width = 1) {
  const shape = typeof d === "string" ? new Path2D(d) : d;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(shape);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(shape);
  }
}

function disc(x,y,rx,ry,fill,stroke,width = 1) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function drawSection(project,state) {
  const [x,y] = project([0,0,0]);
  const [a,b] = project([1,0,0]);
  const [c,d] = project([0,1,0]);
  ctx.save();
  ctx.setTransform((a-x)*density,(b-y)*density,(c-x)*density,(d-y)*density,x*density,y*density);
  const skin = ctx.createLinearGradient(151,80,407,478);
  skin.addColorStop(0,"#dfb092");
  skin.addColorStop(.48,"#c88973");
  skin.addColorStop(1,"#995d59");
  stamp(face,skin,"#e1ac90",2.8);
  stamp("M319 143 Q344 155 350 182 Q354 209 345 246 Q339 284 352 337 L365 480 L294 480 L293 342 Q286 304 287 285 Q282 264 270 247 L250 219 L269 188 Z","#e9ae9a","#efbba7",2);
  const cavity = ctx.createLinearGradient(172,167,352,446);
  cavity.addColorStop(0,"#593640");
  cavity.addColorStop(.7,"#754653");
  cavity.addColorStop(1,"#522c3b");
  stamp(airwayCavity,cavity,"#a45f66",2.1);
  stamp("M176 216 Q204 197 236 207 Q259 212 281 237 Q258 229 229 224 L177 224 Z","#a45866","#e89a93",1.8);
  stamp("M205 174 Q244 154 279 158 Q311 160 321 175 M189 242 Q219 249 249 239 M300 248 l18 -5 M301 263 l19 -5",null,"#e5a293",2.8);
  stamp("M328 204 Q339 253 333 287 M351 267 Q355 303 367 338",null,"#ae6d67",1.4);
  for (let y=312;y<476;y+=12) {
    const side = y>356 ? 3 : 0;
    stamp(`M${298+side} ${y} q4 4 8 0 M${338+side} ${y} q4 4 10 0`,null,"#f2c1ae",3.3);
  }
  if (state.dressing) {
    stamp("M236 302 Q214 304 211 329 L209 355 Q213 370 230 370 L244 357 L254 310 Z","#e4dbbe","#f7edd2",2);
    for(let y=313;y<356;y+=6) stamp(`M217 ${y} l18 9`,null,"#a5a08d",.9);
  }
  disc(235,327,11,16,"#813c4d","#f4a794",2.7);
  if (!state.inner) {
    stamp("M489 407 h36 q26 0 26 25 v28",null,"#618ba3",17);
    stamp("M489 407 h36 q26 0 26 25 v28",null,"#d0edf1",9);
    stamp("M489 407 h36 q26 0 26 25 v28",null,"#143e54",3);
  }
  ctx.restore();
}

function tubing(line,radius,material,project,faces,start = 0,span = 2*Math.PI,steps = 22) {
  const rings = line.map(([x,y,z],index)=>{
    const a=line[Math.max(0,index-1)], b=line[Math.min(line.length-1,index+1)];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
    const nx=-(b[1]-a[1])/length, ny=(b[0]-a[0])/length;
    const r=typeof radius === "number" ? radius : radius[index];
    return Array.from({length:steps+1},(_,i)=>{
      const angle=start+i*span/steps;
      return [x+r*nx*Math.cos(angle),y+r*ny*Math.cos(angle),z+r*Math.sin(angle)];
    });
  });
  connectRings(rings,material,project,faces);
  return rings;
}

function endRim(outer,inner,colour,project,faces) {
  for(let i=1;i<outer.length;i++) meshFace(faces,[outer[i-1],inner[i-1],inner[i],outer[i]],colour,project);
}

function drawEquipment(project,state) {
  const rear = [];
  if (state.ties) {
    const strap = [[224,347,8],[254,356,31],[295,361,40],[331,358,35],[364,349,12],[379,341,-14]];
    connectRings(strap.map(([x,y,z])=>[[x,y-7,z],[x,y+7,z],[x,y+8,z-2]]),materials.ties,project,rear);
    const clasp = [[356,352,21],[372,345,7]];
    connectRings(clasp.map(([x,y,z])=>[[x,y-9,z+2],[x,y+9,z+2]]),materials.flange,project,rear);
  }
  // The blue cuff wraps the distal tube. The back half of the cuff is exposed by the cut.
  const cuffLine=[[327,383,0],[327,390,0],[327,399,0],[327,411,0],[327,419,0]];
  tubing(cuffLine,state.cuff==="inflated" ? [13,19,22,20,13] : [12,14,15,14,12],materials.cuff,project,rear,0,-Math.PI*1.3);
  drawMesh(rear);
  const parts = [];
  const outer = tubing(tubeLine,12,materials.outer,project,parts,0,-Math.PI,24);
  const bore = tubing(tubeLine,9,[59,104,123],project,parts,0,-Math.PI,24);
  endRim(outer.at(-1),bore.at(-1),[182,217,226],project,parts);
  if (state.inner) {
    const liner = tubing(tubeLine,8,materials.inner,project,parts,0,-Math.PI,24);
    const lumen = tubing(tubeLine,5,[34,71,90],project,parts,0,-Math.PI,24);
    endRim(liner.at(-1),lumen.at(-1),[209,237,239],project,parts);
    const lockLine=[[198,327,0],[204,327,0],[214,327,0]];
    const collar=tubing(lockLine,[12,13,11],materials.inner,project,parts);
    const opening=tubing(lockLine,7,[35,65,80],project,parts);
    endRim(collar[0],opening[0],materials.flange,project,parts);
  }
  const flange = [[214,320,6],[215,331,26],[216,343,31],[217,353,27],[218,361,18]];
  connectRings(flange.map(([x,y,z])=>[[x-2,y,-z*.45],[x-3,y,3],[x,y,z],[x+3,y,z-1]]),materials.flange,project,parts);
  tubing([[215,350,9],[205,371,15],[187,385,17],[172,391,19]],1.65,materials.pilot,project,parts,0,2*Math.PI,10);
  tubing([[143,391,20],[149,391,20],[157,391,20],[166,391,20],[173,391,20]],[3,5,state.cuff==="inflated"?7:4,5,2],materials.pilot,project,parts);
  if (["hme","valve"].includes(state.attachment) || state.emergencyHme) {
    const valve = state.attachment==="valve";
    const attachmentLine=[[159,327,0],[162,327,0],[183,327,0],[192,327,0],[199,327,0]];
    const colour=valve?materials.valve:materials.hme;
    const rings=tubing(attachmentLine,[12,16,16,12,11],colour,project,parts);
    const hollow=tubing(attachmentLine,8,valve?[77,48,110]:[46,78,77],project,parts);
    endRim(rings[0],hollow[0],colour,project,parts);
  }
  drawMesh(parts);
  drawMask(project,state.attachment);
}

function polyline(vertices, colour, width) {
  ctx.beginPath();
  ctx.moveTo(vertices[0][0],vertices[0][1]);
  for (const [x,y] of vertices.slice(1)) ctx.lineTo(x,y);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawMask(project,attachment) {
  if (!["oxygen","neb","emergency"].includes(attachment)) return;
  const edge = [[214,312,-8],[195,305,23],[166,312,25],[151,328,22],[158,344,23],[191,352,22],[214,343,-8]].map(project);
  polygon(edge,"rgba(104,191,194,.34)");
  polyline(edge,"#97d9d3",2);
  polyline([[152,337,22],[138,363,22],[127,398,19],[98,417,15],[75,420,15]].map(project),"#77c8be",4);
  if (attachment==="neb") {
    polygon([[124,360,23],[147,360,23],[142,381,23],[127,381,23]].map(project),"#91d5d8");
    polyline([[127,375,24],[142,375,24]].map(project),"#e0fbff",2);
  }
  if (attachment==="emergency") {
    const faceMask = [[140,178,20],[162,173,25],[187,198,30],[183,225,24],[157,233,22],[138,213,20],[140,178,20]].map(project);
    polygon(faceMask,"rgba(104,191,194,.34)");
    polyline(faceMask,"#97d9d3",2);
    polyline([[142,215,22],[115,229,18],[98,257,15]].map(project),"#77c8be",3.5);
  }
}

function ink(text,x,y,color="#b5d0dd",size=14) {
  ctx.font=`650 ${size}px "Segoe UI", sans-serif`;
  ctx.fillStyle=color;
  ctx.fillText(text,x,y);
}

function drawLeaders(project,state) {
  const lead = (point,index) => {
    const [x,y]=project(point.anchor);
    const selected=(hoveredPoint<0 ? state.selected : hoveredPoint)===index;
    const tint=selected ? "#ffcb83" : state.solved.includes(point.id) ? "#a5e3d3" : "#a3c1d4";
    const elbow=point.x < 310 ? point.x+47 : point.x-47;
    const line=[[point.x,point.y],[elbow,point.y],[x,y]];
    polyline(line,"#112b3e",selected?5.8:3.6);
    polyline(line,tint,selected?2.7:1.35);
    disc(x,y,selected?6:3.4,selected?6:3.4,tint,"#153449",1.4);
    if(selected) {
      ctx.beginPath();
      ctx.arc(x,y,11,0,Math.PI*2);
      ctx.strokeStyle=tint;
      ctx.lineWidth=1.4;
      ctx.stroke();
    }
  };
  const active=hoveredPoint>=0 ? hoveredPoint : state.selected;
  points.forEach((point,index)=>{if(index!==active) lead(point,index);});
  if(points[active]) lead(points[active],active);
}

function drawFigure(state) {
  previousFigure=state;
  const project=makeProjector(state.stage===1);
  ctx.setTransform(density,0,0,density,0,0);
  const background=ctx.createLinearGradient(0,0,620,500);
  background.addColorStop(0,"#18364a");
  background.addColorStop(.48,"#10283b");
  background.addColorStop(1,"#0b1e2d");
  ctx.fillStyle=background;
  ctx.fillRect(0,0,620,500);
  ctx.lineCap="round";
  ctx.lineJoin="round";
  for(let x=16;x<620;x+=22) {
    for(let y=16;y<500;y+=22) disc(x,y,.8,.8,"#294659");
  }
  drawHeadVolume(project);
  drawSection(project,state);
  drawEquipment(project,state);
  if (state.stage===1) {
    drawLeaders(project,state);
  } else {
    const devices={hme:"Heat-moisture exchanger",valve:"One-way speaking valve",oxygen:"Humidified oxygen",neb:"Nebulizer with trach mask",emergency:"Emergency oxygen",none:"No device attached"};
    ink(devices[state.attachment],25,82,"#ffd09c",13);
    const target=project([state.attachment==="none"?198:169,321,10]);
    polyline([[28,94],[110,94],target],"#d0a77d",1.25);
    disc(target[0],target[1],3,3,"#ffcf9d");
    if(!state.inner) ink("Inner cannula out",442,475);
  }
  ink("3D cutaway",25,30,"#e8f2f6",16);
  ink("Schematic · not to scale",25,51,"#a7c1ce",12);
}

function redrawFigure() {
  if(previousFigure) drawFigure(previousFigure);
}

function changeView(command) {
  if(command==="reset") Object.assign(camera,{yaw:-.36,pitch:-.075,zoom:1});
  if(command==="left") camera.yaw=clamp(camera.yaw-.16,-.9,.88);
  if(command==="right") camera.yaw=clamp(camera.yaw+.16,-.9,.88);
  if(command==="up") camera.pitch=clamp(camera.pitch-.10,-.35,.35);
  if(command==="down") camera.pitch=clamp(camera.pitch+.10,-.35,.35);
  if(command==="in") camera.zoom=clamp(camera.zoom+.18,.84,1.64);
  if(command==="out") camera.zoom=clamp(camera.zoom-.18,.84,1.64);
  redrawFigure();
}

let lastPointer = null;
canvas.addEventListener("pointerdown",event=>{
  if(event.button!==0 || !event.isPrimary) return;
  lastPointer=[event.pointerId,event.clientX,event.clientY];
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove",event=>{
  if(!lastPointer || lastPointer[0]!==event.pointerId) return;
  const [,x,y]=lastPointer;
  lastPointer=[event.pointerId,event.clientX,event.clientY];
  camera.yaw=clamp(camera.yaw+(event.clientX-x)*.008,-.9,.88);
  camera.pitch=clamp(camera.pitch+(event.clientY-y)*.006,-.35,.35);
  redrawFigure();
});
canvas.addEventListener("lostpointercapture",()=>{lastPointer=null;});
canvas.addEventListener("keydown",event=>{
  const keys={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down","+":"in","=":"in","-":"out",Home:"reset"};
  if(!keys[event.key]) return;
  event.preventDefault();
  changeView(keys[event.key]);
});
document.getElementById("view-tools").addEventListener("click",event=>{
  const button=event.target.closest("[data-view]");
  if(button) changeView(button.dataset.view);
});
const markerLayer=document.getElementById("markers");
const setMarkerFocus=event=>{
  const marker=event.target.closest(".marker");
  hoveredPoint=marker ? Number(marker.dataset.val) : -1;
  redrawFigure();
};
const clearMarkerFocus=()=>{
  if(hoveredPoint===-1) return;
  hoveredPoint=-1;
  redrawFigure();
};
markerLayer.addEventListener("pointerover",setMarkerFocus);
markerLayer.addEventListener("pointerout",clearMarkerFocus);
markerLayer.addEventListener("focusin",setMarkerFocus);
markerLayer.addEventListener("focusout",clearMarkerFocus);

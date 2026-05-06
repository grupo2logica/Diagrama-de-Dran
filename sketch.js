let fatias = 20, camadas = 6, raioMax = 220;
let operacao = 'AND', letraAtiva = 'P';
let pontos = {}, ordemCliques = [];
let camadaObrigatoria = -1;

function setup() {
  let canvas = createCanvas(560, 560);
  canvas.parent('canvas-container');
  textAlign(CENTER, CENTER);
}

function setLetra(l) { letraAtiva = l; atualizarUI(); }
function setOp(op) { operacao = op; atualizarUI(); }

function atualizarUI() {
  document.querySelectorAll('button').forEach(b => b.classList.remove('active'));
  document.getElementById('btn' + letraAtiva).classList.add('active');
  document.getElementById(operacao).classList.add('active');
}

function limparDiagrama() { 
  pontos = {}; ordemCliques = []; camadaObrigatoria = -1; 
}

function limparLogs() { 
  document.getElementById('log-area').innerHTML = "<b>Histórico de Expressões:</b><br>"; 
}

function getValorLogicoPorPosicao(fatia) {
  let angle = (TWO_PI / fatias) * (fatia + 0.5);
  let x = cos(angle);
  let y = sin(angle);
  // Lógica de Quadrantes: Q1(V), Q2(F), Q3(V), Q4(F) [cite: 4, 6]
  if (x >= 0 && y <= 0) return true;  
  if (x < 0 && y <= 0) return false; 
  if (x < 0 && y > 0) return true;   
  return false;                      
}

function mousePressed() {
  let mx = mouseX - width/2;
  let my = mouseY - height/2;
  let d = dist(mx, my, 0, 0);
  if (d > raioMax || d < 20) return;
  
  let c = ceil(d / (raioMax / camadas));

  // Trava de Camada: Garante a regularidade entre as proposições [cite: 4]
  if (ordemCliques.length === 1 && c !== camadaObrigatoria) {
    return; 
  }

  let angle = (atan2(my, mx) + TWO_PI) % TWO_PI;
  let f = floor(angle / (TWO_PI / fatias));

  for (let id in pontos) {
    if (pontos[id].f === f && pontos[id].c === c) {
      delete pontos[id];
      ordemCliques = ordemCliques.filter(i => i !== id);
      if (ordemCliques.length === 0) camadaObrigatoria = -1;
      return;
    }
  }

  if (ordemCliques.length === 0) camadaObrigatoria = c;
  registrarPonto(letraAtiva, f, c, mx, my);
}

function registrarPonto(id, f, c, mx, my) {
  let aC = (TWO_PI / fatias) * (f + 0.5);
  let rC = (raioMax / camadas) * (c - 0.5);
  pontos[id] = { f: f, c: c, valor: getValorLogicoPorPosicao(f), x: cos(aC) * rC, y: sin(aC) * rC };

  if (!ordemCliques.includes(id)) {
    ordemCliques.push(id);
    if (ordemCliques.length > 2) {
        delete pontos[ordemCliques.shift()];
    }
  }
}

function calcularVerdade(v1, v2) {
  if (operacao === 'AND') return v1 && v2; // [cite: 9]
  if (operacao === 'OR')  return v1 || v2;
  if (operacao === 'IF')  return !v1 || v2;
  if (operacao === 'IFF') return v1 === v2;
  return false;
}

function registrarTextoLogs() {
  if (ordemCliques.length < 2) return;
  let p1 = pontos[ordemCliques[0]], p2 = pontos[ordemCliques[1]];
  let simb = {AND:'∧', OR:'∨', IF:'→', IFF:'↔'}[operacao];
  let res = calcularVerdade(p1.valor, p2.valor);
  let cor = res ? "#27ae60" : "#c0392b";
  document.getElementById('log-area').innerHTML += `<span style="color:${cor}">(${ordemCliques[0]} ${simb} ${ordemCliques[1]}) = ${res?'V':'F'}</span><br>`;
}

function draw() {
  background(245, 247, 250); 
  translate(width/2, height/2);
  
  // LUZ DE CAMADA AMARELA (CORREÇÃO SOLICITADA)
  if (camadaObrigatoria !== -1) {
    noFill(); 
    stroke(255, 255, 0, 70); // Amarelo para orientação, sem confundir com erro lógico
    strokeWeight(raioMax / camadas);
    ellipse(0, 0, (raioMax/camadas)*(camadaObrigatoria*2-1));
    strokeWeight(1);
  }

  desenharGrade();

  if (ordemCliques.length === 2) {
    let p1 = pontos[ordemCliques[0]], p2 = pontos[ordemCliques[1]];
    let diff = p2.f - p1.f;
    if (abs(diff) > fatias/2) diff = diff > 0 ? diff - fatias : diff + fatias;
    let passos = abs(diff), dir = diff > 0 ? 1 : -1;

    // Traçado da rota obedecendo à regularidade dos conectivos [cite: 7, 8, 10]
    for (let i = 0; i <= passos; i++) {
      let fIdx = (p1.f + i * dir + fatias) % fatias;
      let valorNaFatia = getValorLogicoPorPosicao(fIdx);
      
      // Dinamicidade: Cada fatia do caminho é validada individualmente [cite: 12]
      let estadoLogicoFatia = calcularVerdade(p1.valor, valorNaFatia);
      
      fill(estadoLogicoFatia ? color(39, 174, 96, 180) : color(192, 57, 43, 180));
      stroke(0, 20);
      drawCasa(fIdx, p1.c);
    }
  }

  for (let id in pontos) {
    fill(44, 62, 80); noStroke(); textSize(18); textStyle(BOLD);
    text(id, pontos[id].x, pontos[id].y);
  }
}

function drawCasa(f, c) {
  let a1 = TWO_PI/fatias * f, r2 = (raioMax/camadas)*c, r1 = (raioMax/camadas)*(c-1);
  beginShape();
  for(let a=a1; a<=a1+TWO_PI/fatias+0.01; a+=0.05) vertex(cos(a)*r2, sin(a)*r2);
  for(let a=a1+TWO_PI/fatias; a>=a1; a-=0.05) vertex(cos(a)*r1, sin(a)*r1);
  endShape(CLOSE);
}

function desenharGrade() {
  stroke(220); strokeWeight(1); noFill();
  for(let i=1; i<=camadas; i++) ellipse(0,0,(raioMax/camadas)*i*2);
  for(let i=0; i<fatias; i++) line(0,0,cos(TWO_PI/fatias*i)*raioMax, sin(TWO_PI/fatias*i)*raioMax);
  stroke(44, 62, 80); strokeWeight(2); 
  line(-raioMax-10, 0, raioMax+10, 0); line(0, -raioMax-10, 0, raioMax+10);
  fill(44, 62, 80); noStroke(); textSize(22); textStyle(BOLD);
  // Quadrantes V e F conforme rascunho [cite: 2, 6]
  text("V", raioMax+35, -raioMax-10); text("F", -raioMax-35, -raioMax-10); 
  text("V", -raioMax-35, raioMax+10); text("F", raioMax+35, raioMax+10);
}

function negarLetraInstantanea() {
  if (!pontos[letraAtiva]) return;
  inverterUmPonto(letraAtiva);
}

function negarExpressaoInteira() {
  if (ordemCliques.length < 2) return;
  let p1Id = ordemCliques[0], p2Id = ordemCliques[1];
  if (operacao === 'AND') { operacao = 'OR'; inverterUmPonto(p1Id); inverterUmPonto(p2Id); }
  else if (operacao === 'OR') { operacao = 'AND'; inverterUmPonto(p1Id); inverterUmPonto(p2Id); }
  else if (operacao === 'IF') { operacao = 'AND'; inverterUmPonto(p2Id); }
  else if (operacao === 'IFF') { inverterUmPonto(p2Id); }
  atualizarUI();
}

function inverterUmPonto(id) {
  let p = pontos[id];
  let novoX = -p.x; 
  let novoAngle = (atan2(p.y, novoX) + TWO_PI) % TWO_PI;
  let novoF = floor(novoAngle / (TWO_PI / fatias));
  let novoId = (id.startsWith("¬") ? id.substring(1) : "¬" + id);
  delete pontos[id];
  let aC = (TWO_PI / fatias) * (novoF + 0.5);
  let rC = (raioMax / camadas) * (p.c - 0.5);
  pontos[novoId] = { f: novoF, c: p.c, valor: getValorLogicoPorPosicao(novoF), x: cos(aC) * rC, y: sin(aC) * rC };
  for(let i=0; i<ordemCliques.length; i++) { if(ordemCliques[i] === id) ordemCliques[i] = novoId; }
}
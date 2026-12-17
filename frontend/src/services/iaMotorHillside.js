// =====================================================================
// PILOTO FANTASMA DO PARCEIRO IA - HILLSIDE DRIVE RACING
// A IA "dirige" um carro virtual pela MESMA pista do jogo (mesma seed, rampas e abismos)
// e transmite PROGRESSO / CHEGADA como se fosse um piloto humano.
// A pista vem do dadosCorrida.js do jogo, localizado automaticamente pelo Vite
// (import.meta.glob), então não importa em que pasta ele esteja.
// =====================================================================
export const ID_IA_HILLSIDE = 'IA_PARCEIRO';
const GRAVIDADE = 400;

let dadosCorrida = null;
export function configurarDadosCorrida(modulo) {
  dadosCorrida = modulo;
}
function obterDados() {
  if (dadosCorrida) return dadosCorrida;
  let mods = {};
  try {
    // O Vite substitui esta chamada por um objeto com o módulo (fora do Vite, cai no catch)
    mods = import.meta.glob('../**/dadosCorrida.js', { eager: true });
  } catch {
    mods = {};
  }
  const primeiro = Object.values(mods)[0];
  if (primeiro) dadosCorrida = primeiro;
  return dadosCorrida;
}

// ----- COPIADO DO HillsideGame.jsx (não alterar) -----
function calcularElevacaoObstaculo(pista, x) {
  if (!pista?.obstaculos) return 0;
  let maiorElevacao = 0;

  for (let i = 0; i < pista.obstaculos.length; i += 1) {
    const obs = pista.obstaculos[i];
    if (obs.tipo !== 'pedra' && obs.tipo !== 'tronco') continue;

    const meiaLargura = obs.largura * 0.65;
    const dx = Math.abs(x - obs.x);
    if (dx < meiaLargura) {
      const perfil = Math.cos((dx / meiaLargura) * (Math.PI * 0.5));
      const alturaFisica = obs.altura * (obs.tipo === 'tronco' && obs.empilhado ? 0.92 : 0.82);
      const elevacao = perfil * alturaFisica;
      if (elevacao > maiorElevacao) maiorElevacao = elevacao;
    }
  }

  return maiorElevacao;
}

function aplicarRampasEImpulsos(pistaOrig, distancia, seed) {
  const pista = { ...pistaOrig };
  const base = pistaOrig.alturaNoX;
  const inclBase = pistaOrig.inclinacaoNoX;
  let s = (Math.floor(seed) * 7919 + 13) % 233280;
  const rng = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const sm = (t) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };
  const g = GRAVIDADE / 16;
  const vLip = Math.min(...obterDados().CARROS_HILLSIDE.map((c) => c.velocidadeMax)) * 1.2;
  const ocupado = (a, b) =>
    (pistaOrig.obstaculos || []).some((o) => o.x + (o.largura || 4) > a && o.x - (o.largura || 4) < b) ||
    (pistaOrig.tanquesCombustivel || []).some((t) => t.x > a && t.x < b) ||
    (pistaOrig.nitros || []).some((n) => n.x > a && n.x < b) ||
    (pistaOrig.trechosCobertos || []).some((t) => t.xFim > a && t.xInicio < b);

  const zonas = [];
  pista.impulsos = [];
  pista.rampas = [];
  pista.abismos = [];

  for (let x = 70; x < distancia - 150; x += 100 + rng() * 80) {
    const r = rng();
    const tipo = r < 0.45 ? 'abismo' : r < 0.75 ? 'salto' : 'turbo';
    const H = tipo === 'abismo' ? 3.4 : tipo === 'salto' ? 2.4 : 0;
    const Lr = H ? 10 : 0;
    const Lp = H ? 12 : 22;
    let G = 0;
    if (tipo === 'abismo') {
      const th = Math.atan((1.6 * H) / Lr);
      const vx0 = vLip * Math.cos(th) * 0.93;
      const vy0 = vLip * Math.sin(th);
      const T = (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * (H + 1.2))) / g;
      G = Math.max(9, Math.min(34, vx0 * T * 0.55));
    }
    const xR0 = x + Lp;
    const xLip = xR0 + Lr;
    const xLand = xLip + G;
    const xF = G > 0 ? xLand + 10 : xLip + 16;
    const a = x - 10;
    const b = xF + 18;
    if (ocupado(a - 8, b + 8)) continue;

    const yRef = base(x);
    const yLip = yRef - H * 16;
    const yLand = tipo === 'abismo' ? yRef + 19 : tipo === 'salto' ? yRef + 40 : yRef;
    const yPit = yRef + 260;
    const W = 0.9;

    zonas.push({
      a,
      b,
      f: (px) => {
        const bs = base(px);
        if (px < x) return bs + (yRef - bs) * sm((px - a) / 10);
        if (px < xR0) return yRef;
        if (px < xLip) return yRef - H * 16 * Math.pow((px - xR0) / Lr, 1.6);
        if (G > 0 && px < xLand) {
          if (px < xLip + W) return yLip + (yPit - yLip) * sm((px - xLip) / W);
          if (px < xLand - W) return yPit;
          return yPit + (yLand - yPit) * sm((px - (xLand - W)) / W);
        }
        if (G === 0 && px < xF) return yLip + (yLand - yLip) * sm((px - xLip) / 16);
        if (px < xF) return yLand;
        return yLand + (bs - yLand) * sm((px - xF) / 18);
      },
    });
    pista.impulsos.push({ x0: x, x1: xLip });
    if (H) pista.rampas.push({ x0: xR0, x1: xLip });
    if (G > 0) pista.abismos.push({ x0: xLip, x1: xLand, yPit, yLimite: yLand + 70, xResp: Math.max(6, x - 4) });
  }

  const zonaEm = (px) => zonas.find((z) => px >= z.a && px <= z.b);
  pista.alturaNoX = (px) => {
    const z = zonaEm(px);
    return z ? z.f(px) : base(px);
  };
  pista.inclinacaoNoX = (px) =>
    zonaEm(px)
      ? Math.atan2(pista.alturaNoX(px + 0.25) - pista.alturaNoX(px - 0.25), 0.5 * 16)
      : inclBase(px);
  return pista;
}
// ----- FIM DO TRECHO COPIADO -----

export function criarPistaCorridaIA({ mapaId, distancia, seed, condicaoId }) {
  const { gerarPistaHillside } = obterDados();
  return aplicarRampasEImpulsos(gerarPistaHillside(mapaId, distancia, seed, condicaoId), distancia, seed);
}

let pilotoAtivo = null;

export function pararPilotoHillside() {
  if (pilotoAtivo) {
    pilotoAtivo.parar();
    pilotoAtivo = null;
  }
}

export function pilotoHillsideAtivo() {
  return Boolean(pilotoAtivo);
}

/**
 * Inicia a corrida da IA. Emite eventos no formato exato que o HillsideGame entende.
 * Retorna { parar, estado }.
 */
export function iniciarPilotoHillside({
  params,
  carroId,
  nome = 'Parceiro IA ✨',
  idIA = ID_IA_HILLSIDE,
  emitir,
  agora = () => performance.now(),
  agendar = (fn, ms) => setInterval(fn, ms),
  cancelar = (id) => clearInterval(id),
  habilidade = 0.9 + Math.random() * 0.07, // 0.90–0.97 do máximo do carro
}) {
  pararPilotoHillside();
  const dados = obterDados();
  if (!dados || !params) return null;
  const { CARROS_HILLSIDE, CONDICOES_PISTA } = dados;

  const carro = CARROS_HILLSIDE.find((c) => c.id === carroId) || CARROS_HILLSIDE[1];
  const cond = CONDICOES_PISTA.find((c) => c.id === params.condicaoId) || CONDICOES_PISTA[0];
  const distancia = params.distancia;
  const pista = criarPistaCorridaIA(params);

  const alturaCentro = 17 + (carro.raioRoda - 9) * 0.8;
  const velMaxBase = carro.velocidadeMax * (cond.multVelocidade || 1) * habilidade;
  const acel = carro.aceleracao * (cond.multAderencia || 1);

  const est = {
    x: 6,
    vx: 0,
    y: 0,
    angulo: 0,
    atrasoLargadaMs: 250 + Math.random() * 450, // "tempo de reação" ao sinal verde
    nitroAte: 0,
    nitroUsado: false,
    obstaculosVistos: new Set(),
    finalizou: false,
    piscandoAte: 0,
    capotado: false,
    respawnEm: 0,
  };
  const t0 = agora();
  let ultimo = t0;
  let ultimoEnvio = 0;

  const abismoEm = (x) => (pista.abismos || []).find((a) => x >= a.x0 && x <= a.x1);

  const posicaoNoX = (x, tAtual) => {
    const ab = abismoEm(x);
    let yChao = pista.alturaNoX(x) - calcularElevacaoObstaculo(pista, x);
    let ang = pista.inclinacaoNoX(x);
    if (ab) {
      // Salta o abismo: arco balístico entre a borda e o pouso (nunca desce ao poço)
      const yIni = pista.alturaNoX(ab.x0 - 0.5);
      const yFim = pista.alturaNoX(ab.x1 + 0.5);
      const s = Math.max(0, Math.min(1, (x - ab.x0) / (ab.x1 - ab.x0)));
      const pico = 14 + (ab.x1 - ab.x0) * 1.2;
      yChao = yIni + (yFim - yIni) * s - 4 * pico * s * (1 - s);
      ang = Math.atan2((yFim - yIni) / (ab.x1 - ab.x0) / 16 - 4 * pico * (1 - 2 * s) / ((ab.x1 - ab.x0) * 16), 1) * 0.6;
    }
    return { y: yChao - alturaCentro, angulo: ang };
  };

  const tick = () => {
    const ag = agora();
    const dt = Math.min(0.1, (ag - ultimo) / 1000);
    ultimo = ag;
    if (est.finalizou) return;
    const decorrido = ag - t0;

    if (decorrido >= est.atrasoLargadaMs && !(est.capotado && ag < est.respawnEm)) {
      if (est.capotado) {
        est.capotado = false;
        est.vx = 0;
      }
      const noImpulso = (pista.impulsos || []).some((p) => est.x >= p.x0 && est.x <= p.x1);
      const nitroAtivo = ag < est.nitroAte;
      const velMax = (nitroAtivo ? velMaxBase * 1.38 : velMaxBase) * (noImpulso ? 1.12 : 1);
      const a = acel * (nitroAtivo ? 1.65 : 1);

      // Subpassos para ficar estável, igual ao jogo
      const nSub = Math.max(1, Math.ceil(dt / (1 / 120)));
      const sdt = dt / nSub;
      for (let i = 0; i < nSub; i += 1) {
        const incl = pista.inclinacaoNoX(est.x);
        est.vx += Math.sin(incl) * 34 * sdt;
        est.vx += a * sdt;
        est.vx -= (cond.vento || 0) * sdt;
        if (!noImpulso) est.vx *= Math.pow(0.86, sdt * 10);
        est.vx = Math.max(0, Math.min(velMax, est.vx));
        est.x += est.vx * sdt;
      }

      // Nitro perto do fim
      const nitro = (pista.nitros || [])[0];
      if (nitro && !est.nitroUsado && est.x >= nitro.x && Math.random() < 0.85) {
        est.nitroUsado = true;
        est.nitroAte = ag + 3200;
      }

      // Obstáculos: pilotos competentes desviam/amortecem, mas às vezes erram
      (pista.obstaculos || []).forEach((obs) => {
        if (est.obstaculosVistos.has(obs.id)) return;
        if (est.x < obs.x - 0.5) return;
        est.obstaculosVistos.add(obs.id);
        const absorcao = carro.absorcaoObstaculo || 0.6;
        if (obs.tipo === 'cachoeira') {
          est.vx *= 0.8 + absorcao * 0.1;
        } else {
          const erro = Math.random() < 0.18 * (1.15 - habilidade);
          if (erro) {
            est.vx *= 0.45 + absorcao * 0.25;
            est.piscandoAte = ag + 900;
          } else {
            est.vx *= 0.93 + absorcao * 0.05;
          }
        }
      });
    }

    // Chegada
    if (est.x >= distancia && !est.finalizou) {
      est.finalizou = true;
      const tempoMs = Math.max(100, Math.round(ag - t0));
      emitir({
        jogo: 'hillside',
        tipo: 'PROGRESSO',
        largadaId: params.largadaId,
        mapaId: params.mapaId,
        distancia,
        seed: params.seed,
        condicaoId: cond.id,
        jogadorId: idIA,
        nome,
        x: Number(distancia.toFixed(2)),
        ...(() => {
          const p = posicaoNoX(distancia, ag);
          return { y: Number(p.y.toFixed(2)), angulo: Number(p.angulo.toFixed(3)) };
        })(),
        carroId: carro.id,
        capotado: false,
        piscando: false,
        nitroAtivo: false,
        finalizou: true,
      });
      emitir({
        jogo: 'hillside',
        tipo: 'CHEGADA',
        jogadorId: idIA,
        nome,
        tempoMs,
        carroId: carro.id,
        flips: 0,
      });
      pilotoAtivo?.parar();
      pilotoAtivo = null;
      return;
    }

    // Telemetria (mesma cadência do jogo: ~55 ms)
    if (ag - ultimoEnvio > 55) {
      ultimoEnvio = ag;
      const pos = posicaoNoX(est.x, ag);
      // suaviza o ângulo para não "tremer"
      let d = pos.angulo - est.angulo;
      est.angulo += d * 0.45;
      est.y = pos.y;
      emitir({
        jogo: 'hillside',
        tipo: 'PROGRESSO',
        largadaId: params.largadaId,
        mapaId: params.mapaId,
        distancia,
        seed: params.seed,
        condicaoId: cond.id,
        jogadorId: idIA,
        nome,
        x: Number(est.x.toFixed(2)),
        y: Number(est.y.toFixed(2)),
        angulo: Number(est.angulo.toFixed(3)),
        carroId: carro.id,
        capotado: est.capotado,
        piscando: ag < est.piscandoAte,
        nitroAtivo: ag < est.nitroAte,
        finalizou: false,
      });
    }
  };

  const idTimer = agendar(tick, 1000 / 40);
  const controle = {
    estado: est,
    parar: () => cancelar(idTimer),
  };
  pilotoAtivo = controle;
  return controle;
}
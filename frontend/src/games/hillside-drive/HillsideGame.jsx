import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  Settings,
  HelpCircle,
  Play,
  RotateCcw,
  Trophy,
  Flame,
  Fuel,
  Gauge,
  Users,
  Volume2,
  VolumeX,
  Smartphone,
  X,
  Flag,
  Crown,
} from 'lucide-react';
import {
  CARROS_HILLSIDE,
  MAPAS_HILLSIDE,
  CONDICOES_PISTA,
  DISTANCIAS_DISPONIVEIS,
  CONFIG_PADRAO_HILLSIDE,
  gerarPistaHillside,
} from './dadosCorrida';
import {
  iniciarMotorAudio,
  atualizarMotorAudio,
  pararMotorAudio,
  tocarEfeitoCorrida,
} from './motorAudio';

const NOME_JOGO = 'Summit Rush Racing';
const CHAVE_CONFIG_HILLSIDE = 'hub:summit-rush:config';
const CHAVE_NOME_HILLSIDE = 'hub:summit-rush:nome';
const GRAVIDADE = 400; // px/s² (≈ 25 m/s²: queda firme, sem flutuar)
const DURACAO_CONTAGEM_MS = 2400; // 3 passos de 800ms (3 -> 2 -> 1 -> JÁ!)

const lerConfigSalva = () => {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_CONFIG_HILLSIDE));
    return salvo ? { ...CONFIG_PADRAO_HILLSIDE, ...salvo } : { ...CONFIG_PADRAO_HILLSIDE };
  } catch {
    return { ...CONFIG_PADRAO_HILLSIDE };
  }
};

const lerNomeSalvo = () => {
  try {
    return (localStorage.getItem(CHAVE_NOME_HILLSIDE) || '').trim().slice(0, 18);
  } catch {
    return '';
  }
};

const formatarTempo = (ms) => {
  if (!Number.isFinite(ms) || ms <= 0) return '--:--.--';
  const totalSeg = ms / 1000;
  const min = Math.floor(totalSeg / 60);
  const seg = Math.floor(totalSeg % 60);
  const cent = Math.floor((ms % 1000) / 10);
  return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}.${String(cent).padStart(2, '0')}`;
};

// Calcula a elevação física do relevo quando as rodas passam por cima de pedras ou troncos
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

// Calcula fator de transição suave (0 fora -> 1 dentro) para cavernas em tela cheia
function calcularFatorCaverna(pista, x) {
  if (!pista?.trechosCobertos) return 0;
  const margemTransicao = 28;
  let fatorMax = 0;

  for (let i = 0; i < pista.trechosCobertos.length; i += 1) {
    const t = pista.trechosCobertos[i];
    if (t.tipo !== 'caverna') continue;

    if (x >= t.xInicio - margemTransicao && x <= t.xFim + margemTransicao) {
      let f = 1;
      if (x < t.xInicio) {
        f = (x - (t.xInicio - margemTransicao)) / margemTransicao;
      } else if (x > t.xFim) {
        f = 1 - (x - t.xFim) / margemTransicao;
      }
      fatorMax = Math.max(fatorMax, Math.max(0, Math.min(1, f)));
    }
  }

  return fatorMax;
}

// Calcula fator de ambiente coberto (túnel ou caverna) para eco acústico e abafamento climático
function calcularFatorAmbienteCoberto(pista, x) {
  if (!pista?.trechosCobertos) return 0;
  const margemTransicao = 8;
  let fatorMax = 0;

  for (let i = 0; i < pista.trechosCobertos.length; i += 1) {
    const t = pista.trechosCobertos[i];
    if (x >= t.xInicio - margemTransicao && x <= t.xFim + margemTransicao) {
      let f = 1;
      if (x < t.xInicio) {
        f = (x - (t.xInicio - margemTransicao)) / margemTransicao;
      } else if (x > t.xFim) {
        f = 1 - (x - t.xFim) / margemTransicao;
      }
      fatorMax = Math.max(fatorMax, Math.max(0, Math.min(1, f)));
    }
  }

  return fatorMax;
}

// Calcula proximidade (0..1) da cachoeira mais próxima para o som ambiente da queda d'água
function calcularProximidadeCachoeira(pista, x) {
  if (!pista?.obstaculos) return 0;
  const raioAudivel = 42;
  let maxProx = 0;

  for (let i = 0; i < pista.obstaculos.length; i += 1) {
    const obs = pista.obstaculos[i];
    if (obs.tipo !== 'cachoeira') continue;
    const dist = Math.abs(x - obs.x);
    if (dist < raioAudivel) {
      const prox = 1 - dist / raioAudivel;
      if (prox > maxProx) maxProx = prox;
    }
  }

  return maxProx;
}

// Gera rampas, faixas de impulso e penhascos por cima da pista (determinístico pela seed,
// então todos os jogadores da sala veem exatamente o mesmo traçado).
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
  const vLip = Math.min(...CARROS_HILLSIDE.map((c) => c.velocidadeMax)) * 1.2;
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

// Rampas, faixas de impulso e abismos (desenho)
function desenharRecursosEspeciais(ctx, pista, camX, camY, w, h, pxm, agoraMs) {
  const sxDe = (x) => x * pxm - camX;
  const yDe = (x) => pista.alturaNoX(x) - camY;
  const visivel = (a, b) => sxDe(b) > -30 && sxDe(a) < w + 30;

  (pista.abismos || []).forEach((a) => {
    if (!visivel(a.x0, a.x1)) return;
    const g = ctx.createLinearGradient(0, a.yPit - camY, 0, h);
    g.addColorStop(0, 'rgba(2,6,23,0.55)');
    g.addColorStop(1, 'rgba(2,6,23,0.95)');
    ctx.fillStyle = g;
    ctx.fillRect(sxDe(a.x0 + 0.9), a.yPit - camY, (a.x1 - a.x0 - 1.8) * pxm, h);
  });

  (pista.rampas || []).forEach((r) => {
    if (!visivel(r.x0, r.x1)) return;
    ctx.beginPath();
    for (let x = r.x0; x <= r.x1; x += 0.5) {
      if (x === r.x0) ctx.moveTo(sxDe(x), yDe(x) + 3);
      else ctx.lineTo(sxDe(x), yDe(x) + 3);
    }
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  (pista.impulsos || []).forEach((p) => {
    if (!visivel(p.x0, p.x1)) return;
    ctx.beginPath();
    for (let x = p.x0; x <= p.x1; x += 0.5) {
      if (x === p.x0) ctx.moveTo(sxDe(x), yDe(x) - 1);
      else ctx.lineTo(sxDe(x), yDe(x) - 1);
    }
    ctx.strokeStyle = 'rgba(14,165,233,0.85)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.2;
    const desloc = (agoraMs / 90) % 3;
    for (let x = p.x0 + desloc; x < p.x1 - 1; x += 3) {
      const sx = sxDe(x);
      const sy = yDe(x) - 1;
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy - 5);
      ctx.lineTo(sx + 2, sy);
      ctx.lineTo(sx - 4, sy + 5);
      ctx.stroke();
    }
  });

  (pista.abismos || []).forEach((a) => {
    const sx = sxDe(a.xResp + 2);
    if (sx < -40 || sx > w + 40) return;
    const sy = yDe(a.xResp + 2);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 40);
    ctx.lineTo(sx + 12, sy - 18);
    ctx.lineTo(sx - 12, sy - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', sx, sy - 22);
    ctx.fillRect(sx - 1.5, sy - 18, 3, 18);
  });
}

// Miniatura em Canvas para exibir cada carro fielmente dentro do card da Garagem
function PreviewCarroCard({ carro }) {
  const miniRef = useRef(null);

  useEffect(() => {
    const canvas = miniRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, canvas.height - 10, 46, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    desenharVeiculo(ctx, canvas.width / 2, canvas.height - 23, 0, carro, false, false, 'alta', 1.25, 0);
  }, [carro]);

  return (
    <canvas
      ref={miniRef}
      width={150}
      height={64}
      className="w-full h-16 block mx-auto"
    />
  );
}

export default function HillsideGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
  nomeJogador = '',
}) {
  const meuId = socket?.id || 'local';
  const souOLider = !socket || lider === socket?.id;

  const nomePadraoMeu = useCallback(
    (ehLiderAtual) => {
      const limpo = (nomeJogador || '').trim();
      if (limpo) return limpo.slice(0, 18);
      const salvo = lerNomeSalvo();
      if (salvo) return salvo;
      if (ehLiderAtual) return 'Admin';
      return `Piloto ${String(meuId).slice(0, 4).toUpperCase()}`;
    },
    [nomeJogador, meuId]
  );

  // Estados de sala e corrida
  const [fase, setFase] = useState('LOBBY'); // 'LOBBY' | 'CONTAGEM' | 'CORRIDA' | 'PODIO'
  const [contagem, setContagem] = useState(3);
  const [meuNome, setMeuNome] = useState(() => nomePadraoMeu(souOLider));
  const [carroSelecionadoId, setCarroSelecionadoId] = useState(CARROS_HILLSIDE[0].id);
  const [mapaSelecionadoId, setMapaSelecionadoId] = useState(MAPAS_HILLSIDE[0].id);
  const [distanciaSelecionada, setDistanciaSelecionada] = useState(1000);
  const [condicaoAtual, setCondicaoAtual] = useState(CONDICOES_PISTA[0]);
  const [seedCorrida, setSeedCorrida] = useState(() => Math.floor(Math.random() * 100000));

  // Participantes e placar acumulado da sala
  const [jogadoresSala, setJogadoresSala] = useState({});
  const [vitoriasPorJogador, setVitoriasPorJogador] = useState({});
  const [confrontosDiretos, setConfrontosDiretos] = useState({});
  const [resultadosCorrida, setResultadosCorrida] = useState([]);

  // HUD em tempo real
  const [hud, setHud] = useState({
    distancia: 0,
    velocidadeKmh: 0,
    combustivel: 100,
    nitroPronto: false,
    nitroTempoRestante: 0,
    capotado: false,
    piscando: false,
    flips: 0,
    avisoFlutuante: '',
  });

  // Configurações gráficas/sonoras e ajuda
  const [config, setConfig] = useState(lerConfigSalva);
  const [modalAberto, setModalAberto] = useState(null); // null | 'config' | 'ajuda'
  const [fpsReal, setFpsReal] = useState(60);
  const [isMobileTouch, setIsMobileTouch] = useState(false);
  const [emRetrato, setEmRetrato] = useState(false);

  // Refs para o loop físico e sincronização de alta precisão
  const canvasRef = useRef(null);
  const garagemCanvasRef = useRef(null);
  const pistaRef = useRef(null);
  const configRef = useRef(config);
  const controlesRef = useRef({ acelerar: false, frear: false, nitro: false });
  const oponentesRef = useRef({});
  const resultadosRef = useRef([]);
  const jogadoresSalaRef = useRef({});
  const partidaContabilizadaRef = useRef(false);
  const largadaIdRef = useRef('');
  const contagemInicioPerfRef = useRef(0);
  const inicioCorridaMsRef = useRef(0);
  const ultimoEnvioRedeRef = useRef(0);
  const ultimoHudMsRef = useRef(0);
  const estadoFisicaRef = useRef(null);

  useEffect(() => {
    jogadoresSalaRef.current = jogadoresSala;
  }, [jogadoresSala]);

  // Helper único para zerar qualquer comando de direção/aceleração preso
  const resetarControles = useCallback(() => {
    controlesRef.current = { acelerar: false, frear: false, nitro: false };
  }, []);

  useEffect(() => {
    configRef.current = config;
    try {
      localStorage.setItem(CHAVE_CONFIG_HILLSIDE, JSON.stringify(config));
    } catch {
      /* ignora */
    }
  }, [config]);

  // Atualiza nome padrão caso o status de líder chegue após a montagem
  useEffect(() => {
    if (!lerNomeSalvo() && !(nomeJogador || '').trim()) {
      setMeuNome(souOLider ? 'Admin' : `Piloto ${String(meuId).slice(0, 4).toUpperCase()}`);
    }
  }, [souOLider, meuId, nomeJogador]);

  // Detecção de dispositivo móvel/touch e orientação horizontal
  useEffect(() => {
    const verificarTela = () => {
      const touch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 820;
      setIsMobileTouch(touch);
      setEmRetrato(touch && window.innerHeight > window.innerWidth);
    };

    verificarTela();
    window.addEventListener('resize', verificarTela);
    window.addEventListener('orientationchange', verificarTela);
    return () => {
      window.removeEventListener('resize', verificarTela);
      window.removeEventListener('orientationchange', verificarTela);
    };
  }, []);

  const tentarModoPaisagem = async () => {
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      if (window.screen?.orientation?.lock) {
        await window.screen.orientation.lock('landscape');
      }
    } catch {
      /* alguns navegadores exigem rotação física do aparelho */
    }
  };

  const nomeExibicaoAtual =
    (meuNome || '').trim() ||
    (souOLider ? 'Admin' : `Piloto ${String(meuId).slice(0, 4).toUpperCase()}`);

  // Mantém registro local do jogador atual na sala
  useEffect(() => {
    setJogadoresSala((prev) => ({
      ...prev,
      [meuId]: {
        id: meuId,
        nome: nomeExibicaoAtual,
        carroId: carroSelecionadoId,
        lider: souOLider,
      },
    }));
  }, [meuId, souOLider, carroSelecionadoId, nomeExibicaoAtual]);

  const emitirEventoJogo = useCallback(
    (payload) => {
      if (!socket || !codigoSala) return;
      socket.emit('acao-jogo', {
        codigoSala,
        dados: {
          jogo: 'hillside',
          remetente: meuId,
          ...payload,
        },
      });
    },
    [socket, codigoSala, meuId]
  );

  // Anuncia escolha de carro e nome ao entrar, trocar ou receber novos pilotos
  useEffect(() => {
    emitirEventoJogo({
      tipo: 'ESCOLHA_CARRO',
      jogadorId: meuId,
      nome: nomeExibicaoAtual,
      carroId: carroSelecionadoId,
      ehLider: souOLider,
    });
  }, [carroSelecionadoId, meuId, souOLider, nomeExibicaoAtual, emitirEventoJogo]);

  // Solicita sincronia dos demais jogadores ao entrar na sala
  useEffect(() => {
    emitirEventoJogo({
      tipo: 'PEDIR_SINCRONIA',
      jogadorId: meuId,
    });
  }, [meuId, emitirEventoJogo]);

  // Desenha a cena da Garagem com os pilotos lado a lado no Lobby
  useEffect(() => {
    if (fase !== 'LOBBY') return;
    const canvas = garagemCanvasRef.current;
    if (!canvas) return;

    const desenharCenaGaragem = () => {
      const largura = canvas.clientWidth || 720;
      const altura = canvas.clientHeight || 195;
      if (canvas.width !== largura || canvas.height !== altura) {
        canvas.width = largura;
        canvas.height = altura;
      }

      const ctx = canvas.getContext('2d');
      const mapa = MAPAS_HILLSIDE.find((m) => m.id === mapaSelecionadoId) || MAPAS_HILLSIDE[0];

      const gradCeu = ctx.createLinearGradient(0, 0, 0, altura);
      gradCeu.addColorStop(0, mapa.ceuTopo);
      gradCeu.addColorStop(0.55, mapa.ceuMeio || mapa.ceuBase);
      gradCeu.addColorStop(1, mapa.ceuBase);
      ctx.fillStyle = gradCeu;
      ctx.fillRect(0, 0, largura, altura);

      ctx.fillStyle = mapa.corSol || '#fef08a';
      ctx.beginPath();
      ctx.arc(largura - 95, 42, 20, 0, Math.PI * 2);
      ctx.fill();

      desenharNuvem(ctx, 260, 34, 0.8, mapa.corNuvem);
      desenharNuvem(ctx, 480, 26, 0.95, mapa.corNuvem);

      ctx.fillStyle = mapa.corMontanhaFundo[0];
      ctx.beginPath();
      ctx.moveTo(0, altura);
      for (let x = 0; x <= largura + 40; x += 40) {
        const yPico = altura * 0.46 - Math.abs(Math.sin(x * 0.006)) * 42;
        ctx.lineTo(x, yPico);
      }
      ctx.lineTo(largura, altura);
      ctx.closePath();
      ctx.fill();

      for (let tx = 190; tx < largura - 30; tx += 95) {
        desenharArvoreEstilizada(ctx, tx, altura - 42, 0.85, mapa.id);
      }

      const yChao = altura - 34;
      ctx.fillStyle = mapa.corSolo;
      ctx.fillRect(0, yChao, largura, 34);
      ctx.fillStyle = mapa.corSuperficie;
      ctx.fillRect(0, yChao, largura, 7);

      // Estrutura da Garagem à esquerda
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, yChao - 104, 132, 104);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(28, yChao - 82, 104, 82);

      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(6, yChao - 102);
      ctx.lineTo(80, yChao - 132);
      ctx.lineTo(156, yChao - 102);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#64748b';
      ctx.fillRect(36, yChao - 54, 48, 4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(42, yChao - 64, 10, 10);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(58, yChao - 62, 14, 8);

      ctx.fillStyle = '#92400e';
      ctx.fillRect(136, yChao - 24, 24, 24);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(136, yChao - 24, 24, 24);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(142, yChao - 42, 18, 18);
      ctx.strokeRect(142, yChao - 42, 18, 18);

      const ids = Object.keys(jogadoresSala);
      ids.forEach((pid, index) => {
        const info = jogadoresSala[pid];
        const carroJog =
          CARROS_HILLSIDE.find((c) => c.id === info?.carroId) || CARROS_HILLSIDE[0];
        const cx = 235 + index * 140;
        if (cx > largura - 50) return;

        desenharVeiculo(ctx, cx, yChao - 16, 0, carroJog, false, false, 'alta', 1.15, 0);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath();
        ctx.roundRect(cx - 58, yChao - 72, 116, 28, 6);
        ctx.fill();
        ctx.strokeStyle = pid === meuId ? '#34d399' : '#475569';
        ctx.lineWidth = 1;
        ctx.stroke();

        const rotuloPiloto = info?.nome || `Piloto ${String(pid).slice(0, 4).toUpperCase()}`;
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pid === meuId ? `${rotuloPiloto} (Você)` : rotuloPiloto, cx, yChao - 60);

        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(carroJog.nome, cx, yChao - 49);
      });
    };

    desenharCenaGaragem();
    window.addEventListener('resize', desenharCenaGaragem);
    return () => window.removeEventListener('resize', desenharCenaGaragem);
  }, [fase, jogadoresSala, mapaSelecionadoId, meuId]);

  // Inicializa o estado físico do carro do jogador para uma nova corrida
  const prepararFisicaCorrida = useCallback(
    (mapaId, distancia, seed, condicaoObj) => {
      resetarControles();
      partidaContabilizadaRef.current = false;

      const pista = aplicarRampasEImpulsos(
        gerarPistaHillside(mapaId, distancia, seed, condicaoObj.id),
        distancia,
        seed
      );
      pistaRef.current = pista;
      oponentesRef.current = {};
      resultadosRef.current = [];
      setResultadosCorrida([]);

      const xInicial = 6;
      const yChao = pista.alturaNoX(xInicial);

      estadoFisicaRef.current = {
        x: xInicial,
        y: yChao - 18,
        vx: 0,
        vy: 0,
        angulo: pista.inclinacaoNoX(xInicial),
        velAngular: 0,
        noChao: true,
        largou: false, // só libera movimento após o jogador acionar acelerador/freio/nitro
        rotacaoAcumuladaAr: 0,
        flips: 0,
        combustivel: 100,
        nitroPronto: false,
        nitroAte: 0,
        capotado: false,
        respawnEm: 0,
        piscandoAte: 0,
        finalizou: false,
        tempoFinalMs: 0,
        compressaoSuspensao: 0,
        tremorImpactoAte: 0,
        tremorIntensidade: 0,
        tanquesPegos: new Set(),
        nitrosPegos: new Set(),
        obstaculosAtingidos: new Map(),
        particulas: [],
        avisoTexto: '',
        avisoAte: 0,
      };

      setHud({
        distancia: 0,
        velocidadeKmh: 0,
        combustivel: 100,
        nitroPronto: false,
        nitroTempoRestante: 0,
        capotado: false,
        piscando: false,
        flips: 0,
        avisoFlutuante: '',
      });
    },
    [resetarControles]
  );

  // Registra chegada ordenando rigorosamente pelo menor tempo (tempoMs)
  const registrarChegadaJogador = useCallback(
    (jogadorId, tempoMs, carroId, flips, nomeChegada) => {
      if (nomeChegada) {
        setJogadoresSala((prev) => ({
          ...prev,
          [jogadorId]: {
            id: jogadorId,
            nome: nomeChegada,
            carroId: carroId || prev[jogadorId]?.carroId || CARROS_HILLSIDE[0].id,
            lider: Boolean(prev[jogadorId]?.lider),
          },
        }));
      }

      setResultadosCorrida((prev) => {
        if (prev.some((r) => r.jogadorId === jogadorId)) return prev;

        const combinados = [
          ...prev,
          {
            jogadorId,
            nome: nomeChegada || jogadoresSalaRef.current[jogadorId]?.nome || '',
            tempoMs: Math.max(1, Number(tempoMs) || 1),
            carroId,
            flips: flips || 0,
          },
        ]
          .sort((a, b) => a.tempoMs - b.tempoMs || a.jogadorId.localeCompare(b.jogadorId))
          .map((item, idx) => ({
            ...item,
            posicao: idx + 1,
          }));

        resultadosRef.current = combinados;
        return combinados;
      });
    },
    []
  );

  // Fecha a corrida e abre o Pódio assim que todos os jogadores ativos concluírem
  useEffect(() => {
    if (fase !== 'CORRIDA') return;
    const totalEsperado = Math.max(1, totalJogadores);
    if (resultadosCorrida.length >= totalEsperado) {
      resetarControles();
      setFase('PODIO');
      pararMotorAudio();
    }
  }, [fase, resultadosCorrida.length, totalJogadores, resetarControles]);

  // Contabiliza vitórias e confrontos diretos UMA ÚNICA VEZ ao entrar no Pódio
  useEffect(() => {
    if (fase !== 'PODIO' || partidaContabilizadaRef.current) return;
    if (resultadosCorrida.length === 0) return;

    partidaContabilizadaRef.current = true;
    const ordenados = [...resultadosCorrida].sort((a, b) => a.tempoMs - b.tempoMs);
    const campeao = ordenados[0];

    if (campeao) {
      setVitoriasPorJogador((vPrev) => ({
        ...vPrev,
        [campeao.jogadorId]: (vPrev[campeao.jogadorId] || 0) + 1,
      }));
    }

    if (ordenados.length > 1) {
      setConfrontosDiretos((cPrev) => {
        const copia = { ...cPrev };
        for (let i = 0; i < ordenados.length; i += 1) {
          for (let j = i + 1; j < ordenados.length; j += 1) {
            const chave = `${ordenados[i].jogadorId}>${ordenados[j].jogadorId}`;
            copia[chave] = (copia[chave] || 0) + 1;
          }
        }
        return copia;
      });
    }
  }, [fase, resultadosCorrida]);

  // Listener de eventos multiplayer e presença na sala
  useEffect(() => {
    if (!socket) return;

    const aoAtualizarJogo = (dados) => {
      if (!dados || dados.jogo !== 'hillside') return;

      if (dados.tipo === 'ESCOLHA_CARRO') {
        const nomeRecebido =
          (dados.nome || '').trim() ||
          (dados.ehLider
            ? 'Admin'
            : `Piloto ${String(dados.jogadorId).slice(0, 4).toUpperCase()}`);

        setJogadoresSala((prev) => ({
          ...prev,
          [dados.jogadorId]: {
            id: dados.jogadorId,
            nome: nomeRecebido,
            carroId: dados.carroId,
            lider: Boolean(dados.ehLider),
          },
        }));
      } else if (dados.tipo === 'PEDIR_SINCRONIA' && dados.jogadorId !== meuId) {
        emitirEventoJogo({
          tipo: 'ESCOLHA_CARRO',
          jogadorId: meuId,
          nome: nomeExibicaoAtual,
          carroId: carroSelecionadoId,
          ehLider: souOLider,
        });
        if (souOLider) {
          emitirEventoJogo({
            tipo: 'CONFIG_LOBBY',
            mapaId: mapaSelecionadoId,
            distancia: distanciaSelecionada,
          });
        }
      } else if (dados.tipo === 'CONFIG_LOBBY') {
        if (dados.mapaId) setMapaSelecionadoId(dados.mapaId);
        if (dados.distancia) setDistanciaSelecionada(dados.distancia);
      } else if (dados.tipo === 'INICIAR_CORRIDA') {
        if (dados.largadaId && largadaIdRef.current === dados.largadaId) return;
        largadaIdRef.current = dados.largadaId || `${dados.seed}`;

        const cond = CONDICOES_PISTA.find((c) => c.id === dados.condicaoId) || CONDICOES_PISTA[0];
        setMapaSelecionadoId(dados.mapaId);
        setDistanciaSelecionada(dados.distancia);
        setCondicaoAtual(cond);
        setSeedCorrida(dados.seed);
        prepararFisicaCorrida(dados.mapaId, dados.distancia, dados.seed, cond);
        contagemInicioPerfRef.current = performance.now();
        setContagem(3);
        setFase('CONTAGEM');
      } else if (dados.tipo === 'SINAL_LARGADA') {
        // Sincroniza o exato instante de partida com o Admin caso haja pequena latência na contagem
        if (
          dados.largadaId &&
          dados.largadaId === largadaIdRef.current &&
          fase === 'CONTAGEM'
        ) {
          resetarControles();
          if (configRef.current.efeitosSonoros) {
            tocarEfeitoCorrida('largada', true);
          }
          inicioCorridaMsRef.current = performance.now();
          setContagem(0);
          setFase('CORRIDA');
        }
      } else if (dados.tipo === 'PROGRESSO' && dados.jogadorId !== meuId) {
        // Recuperação automática caso o pacote INICIAR_CORRIDA tenha se perdido para este piloto
        if (
          fase === 'LOBBY' &&
          dados.largadaId &&
          dados.largadaId !== largadaIdRef.current &&
          dados.mapaId &&
          dados.distancia &&
          dados.seed
        ) {
          largadaIdRef.current = dados.largadaId;
          const cond =
            CONDICOES_PISTA.find((c) => c.id === dados.condicaoId) || CONDICOES_PISTA[0];
          setMapaSelecionadoId(dados.mapaId);
          setDistanciaSelecionada(dados.distancia);
          setCondicaoAtual(cond);
          setSeedCorrida(dados.seed);
          prepararFisicaCorrida(dados.mapaId, dados.distancia, dados.seed, cond);
          inicioCorridaMsRef.current = performance.now();
          setContagem(0);
          setFase('CORRIDA');
        }

        if (dados.nome) {
          setJogadoresSala((prev) => {
            if (prev[dados.jogadorId]?.nome === dados.nome) return prev;
            return {
              ...prev,
              [dados.jogadorId]: {
                id: dados.jogadorId,
                nome: dados.nome,
                carroId: dados.carroId || prev[dados.jogadorId]?.carroId || CARROS_HILLSIDE[0].id,
                lider: Boolean(prev[dados.jogadorId]?.lider),
              },
            };
          });
        }

        oponentesRef.current[dados.jogadorId] = {
          x: dados.x,
          y: dados.y,
          angulo: dados.angulo,
          carroId: dados.carroId,
          capotado: dados.capotado,
          piscando: dados.piscando,
          nitroAtivo: dados.nitroAtivo,
          finalizou: dados.finalizou,
          atualizadoEm: performance.now(),
        };
      } else if (dados.tipo === 'CHEGADA') {
        registrarChegadaJogador(
          dados.jogadorId,
          dados.tempoMs,
          dados.carroId,
          dados.flips || 0,
          dados.nome
        );
      } else if (dados.tipo === 'VOLTAR_LOBBY') {
        resetarControles();
        pararMotorAudio();
        setFase('LOBBY');
      }
    };

    const aoSincronizarListaSala = (payload) => {
      const lista = Array.isArray(payload) ? payload : payload?.jogadores;
      if (!Array.isArray(lista)) return;
      const ativos = new Set(lista.map((item) => (typeof item === 'string' ? item : item?.id)).filter(Boolean));
      if (ativos.size === 0) return;

      setJogadoresSala((prev) => {
        const filtrado = {};
        Object.keys(prev).forEach((id) => {
          if (ativos.has(id) || id === meuId) filtrado[id] = prev[id];
        });
        return filtrado;
      });

      emitirEventoJogo({
        tipo: 'ESCOLHA_CARRO',
        jogadorId: meuId,
        nome: nomeExibicaoAtual,
        carroId: carroSelecionadoId,
        ehLider: souOLider,
      });
    };

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('jogador-conectado', aoSincronizarListaSala);
    socket.on('jogador-desconectado', aoSincronizarListaSala);
    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('jogador-conectado', aoSincronizarListaSala);
      socket.off('jogador-desconectado', aoSincronizarListaSala);
    };
  }, [
    socket,
    meuId,
    fase,
    souOLider,
    nomeExibicaoAtual,
    carroSelecionadoId,
    mapaSelecionadoId,
    distanciaSelecionada,
    emitirEventoJogo,
    prepararFisicaCorrida,
    registrarChegadaJogador,
    resetarControles,
  ]);

  useEffect(() => {
    if (totalJogadores < 1 && fase !== 'LOBBY') {
      resetarControles();
      pararMotorAudio();
      setFase('LOBBY');
    }
  }, [totalJogadores, fase, resetarControles]);

  const alterarMapaAdmin = (novoMapaId) => {
    if (!souOLider) return;
    setMapaSelecionadoId(novoMapaId);
    emitirEventoJogo({
      tipo: 'CONFIG_LOBBY',
      mapaId: novoMapaId,
      distancia: distanciaSelecionada,
    });
  };

  const alterarDistanciaAdmin = (novaDistancia) => {
    if (!souOLider) return;
    setDistanciaSelecionada(novaDistancia);
    emitirEventoJogo({
      tipo: 'CONFIG_LOBBY',
      mapaId: mapaSelecionadoId,
      distancia: novaDistancia,
    });
  };

  const darLargadaAdmin = (e) => {
    if (e?.currentTarget) e.currentTarget.blur();
    if (!souOLider || totalJogadores < 1 || fase !== 'LOBBY') return;

    const novaSeed = Math.floor(Math.random() * 1_000_000);
    const condicaoSorteada = CONDICOES_PISTA[Math.floor(Math.random() * CONDICOES_PISTA.length)];
    const largadaId = `${Date.now()}-${novaSeed}`;
    largadaIdRef.current = largadaId;

    // 1. Dispara o evento na rede ANTES de gerar a pista localmente para minimizar qualquer latência
    emitirEventoJogo({
      tipo: 'INICIAR_CORRIDA',
      largadaId,
      mapaId: mapaSelecionadoId,
      distancia: distanciaSelecionada,
      seed: novaSeed,
      condicaoId: condicaoSorteada.id,
    });

    // 2. Inicia localmente no mesmo instante
    setSeedCorrida(novaSeed);
    setCondicaoAtual(condicaoSorteada);
    prepararFisicaCorrida(mapaSelecionadoId, distanciaSelecionada, novaSeed, condicaoSorteada);
    contagemInicioPerfRef.current = performance.now();
    setContagem(3);
    setFase('CONTAGEM');
  };

  const voltarParaLobbySala = () => {
    resetarControles();
    pararMotorAudio();
    setFase('LOBBY');
    if (souOLider) {
      emitirEventoJogo({ tipo: 'VOLTAR_LOBBY' });
    }
  };

  // Contagem regressiva determinística 3 -> 2 -> 1 -> JÁ! ancorada em performance.now()
  useEffect(() => {
    if (fase !== 'CONTAGEM') return;

    resetarControles();
    const carroAtual = CARROS_HILLSIDE.find((c) => c.id === carroSelecionadoId) || CARROS_HILLSIDE[0];
    iniciarMotorAudio(carroAtual);

    if (!contagemInicioPerfRef.current) {
      contagemInicioPerfRef.current = performance.now();
    }

    let ultimoPassoTocado = 4;
    let encerrado = false;

    const verificarContagem = () => {
      if (encerrado) return;
      const decorrido = performance.now() - contagemInicioPerfRef.current;

      if (decorrido >= DURACAO_CONTAGEM_MS) {
        encerrado = true;
        resetarControles();
        if (configRef.current.efeitosSonoros) {
          tocarEfeitoCorrida('largada', true);
        }
        inicioCorridaMsRef.current = performance.now();
        setContagem(0);
        setFase('CORRIDA');
        if (souOLider) {
          emitirEventoJogo({
            tipo: 'SINAL_LARGADA',
            largadaId: largadaIdRef.current,
          });
        }
        return;
      }

      const passoAtual = Math.max(1, 3 - Math.floor(decorrido / 800));
      if (passoAtual !== ultimoPassoTocado) {
        ultimoPassoTocado = passoAtual;
        setContagem(passoAtual);
        if (configRef.current.efeitosSonoros) {
          tocarEfeitoCorrida('beep', true);
        }
      }
    };

    verificarContagem();
    const timer = setInterval(verificarContagem, 40);
    return () => {
      encerrado = true;
      clearInterval(timer);
    };
  }, [fase, carroSelecionadoId, souOLider, emitirEventoJogo, resetarControles]);

  // Ativa N2O (5 segundos de boost após pegar o cilindro perto da chegada)
  const acionarNitro = useCallback(() => {
    const est = estadoFisicaRef.current;
    if (!est || fase !== 'CORRIDA' || est.capotado || est.finalizou) return;
    if (!est.nitroPronto) return;

    est.largou = true;
    est.nitroPronto = false;
    est.nitroAte = performance.now() + 5000;
    est.avisoTexto = 'NITRO N2O ATIVADO! (5s)';
    est.avisoAte = performance.now() + 2000;
    if (configRef.current.efeitosSonoros) {
      tocarEfeitoCorrida('nitro', true);
    }
  }, [fase]);

  // Controles de Teclado + proteção contra tecla presa ao sair da janela/aba
  useEffect(() => {
    const aoPressionar = (e) => {
      if (modalAberto || document.activeElement?.tagName === 'INPUT') return;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        controlesRef.current.acelerar = true;
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        controlesRef.current.frear = true;
      } else if (e.code === 'Enter') {
        e.preventDefault();
        controlesRef.current.nitro = true;
        acionarNitro();
      }
    };

    const aoSoltar = (e) => {
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        controlesRef.current.acelerar = false;
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        controlesRef.current.frear = false;
      } else if (e.code === 'Enter') {
        controlesRef.current.nitro = false;
      }
    };

    const aoPerderFoco = () => {
      resetarControles();
    };

    window.addEventListener('keydown', aoPressionar);
    window.addEventListener('keyup', aoSoltar);
    window.addEventListener('blur', aoPerderFoco);
    document.addEventListener('visibilitychange', aoPerderFoco);
    return () => {
      window.removeEventListener('keydown', aoPressionar);
      window.removeEventListener('keyup', aoSoltar);
      window.removeEventListener('blur', aoPerderFoco);
      document.removeEventListener('visibilitychange', aoPerderFoco);
    };
  }, [modalAberto, acionarNitro, resetarControles]);

  useEffect(() => {
    return () => {
      resetarControles();
      pararMotorAudio();
    };
  }, [resetarControles]);

  // =========================================================================
  // LOOP PRINCIPAL DE FÍSICA E RENDERIZAÇÃO DO CANVAS (30 / 60 / AUTO FPS)
  // =========================================================================
  useEffect(() => {
    if (fase !== 'CONTAGEM' && fase !== 'CORRIDA' && fase !== 'PODIO') return;

    let animId = null;
    let ultimoFrameMs = performance.now();
    let fpsAdaptativoAlvo = 60;
    let acumuladorFpsMs = 0;
    let framesContados = 0;

    const carro = CARROS_HILLSIDE.find((c) => c.id === carroSelecionadoId) || CARROS_HILLSIDE[0];
    const mapa = MAPAS_HILLSIDE.find((m) => m.id === mapaSelecionadoId) || MAPAS_HILLSIDE[0];

    const renderizarQuadro = (agoraMs) => {
      animId = requestAnimationFrame(renderizarQuadro);

      const cfg = configRef.current;
      const intervaloAlvo =
        cfg.fps === '30' ? 1000 / 30 : cfg.fps === '60' ? 1000 / 60 : 1000 / fpsAdaptativoAlvo;

      const deltaBruto = agoraMs - ultimoFrameMs;
      if (deltaBruto < intervaloAlvo * 0.9) return;

      ultimoFrameMs = agoraMs;
      const dt = Math.min(0.05, deltaBruto / 1000);

      // Medição de FPS real + ajuste autoadaptativo
      acumuladorFpsMs += deltaBruto;
      framesContados += 1;
      if (acumuladorFpsMs >= 600) {
        const medido = Math.round((framesContados * 1000) / acumuladorFpsMs);
        setFpsReal(medido);
        if (cfg.fps === 'auto') {
          if (medido < 38) fpsAdaptativoAlvo = 30;
          else if (medido > 52) fpsAdaptativoAlvo = 60;
        }
        acumuladorFpsMs = 0;
        framesContados = 0;
      }

      const canvas = canvasRef.current;
      const pista = pistaRef.current;
      const est = estadoFisicaRef.current;
      if (!canvas || !pista || !est) return;

      const escalaRes = Math.max(0.5, Math.min(1, (cfg.resolucao || 100) / 100));
      const larguraCss = canvas.clientWidth || 960;
      const alturaCss = canvas.clientHeight || 480;
      const larguraInterna = Math.max(320, Math.floor(larguraCss * escalaRes));
      const alturaInterna = Math.max(180, Math.floor(alturaCss * escalaRes));

      if (canvas.width !== larguraInterna || canvas.height !== alturaInterna) {
        canvas.width = larguraInterna;
        canvas.height = alturaInterna;
      }

      const ctx = canvas.getContext('2d');
      const escalaX = larguraInterna / larguraCss;
      const escalaY = alturaInterna / alturaCss;
      ctx.save();
      ctx.scale(escalaX, escalaY);

      // -------------------------------------------------------------------
      // 1. ATUALIZAÇÃO DE FÍSICA REALISTA (GRAVIDADE, POUSO E OBSTÁCULOS)
      // -------------------------------------------------------------------
      const nitroAtivo = agoraMs < est.nitroAte;
      const piscando = agoraMs < est.piscandoAte;
      const alturaCentroVeiculo = 17 + (carro.raioRoda - 9) * 0.8;
      const fatorAmbienteCoberto = calcularFatorAmbienteCoberto(pista, est.x);
      const proximidadeCachoeira = calcularProximidadeCachoeira(pista, est.x);

      // Retorno elástico da suspensão após pousos e impactos
      est.compressaoSuspensao = Math.max(0, (est.compressaoSuspensao || 0) - dt * 26);

      if (fase === 'CONTAGEM') {
        atualizarMotorAudio({
          rpmNorm: 0.1,
          velocidadeKmh: 0,
          emMovimento: false,
          acelerando: false,
          nitroAtivo: false,
          noAr: false,
          capotado: false,
          semCombustivel: false,
          mudo: !cfg.efeitosSonoros,
          clima: condicaoAtual.clima,
          fatorAmbienteCoberto,
          proximidadeCachoeira,
        });
      }

      if (fase === 'CORRIDA') {
        if (est.capotado && agoraMs >= est.respawnEm) {
          est.capotado = false;
          if (est.xRespawn != null) {
            est.x = est.xRespawn;
            est.xRespawn = null;
          }
          est.noChao = true;
          est.xAntes = est.x;
          est.angulo = pista.inclinacaoNoX(est.x);
          est.velAngular = 0;
          est.rotacaoAcumuladaAr = 0;
          est.vx = 0;
          est.vy = 0;
          est.y = pista.alturaNoX(est.x) - alturaCentroVeiculo - 2;
          est.piscandoAte = agoraMs + 2000;
          if (est.combustivel < 35) est.combustivel = 45;
          est.avisoTexto = 'DE VOLTA À PISTA!';
          est.avisoAte = agoraMs + 1300;
        }

        if (est.capotado && agoraMs < (est.amassadoAte || 0)) {
          est.vy += GRAVIDADE * dt;
          est.y = Math.min(est.y + est.vy * dt, pista.alturaNoX(est.x) - alturaCentroVeiculo);
        }

        if (!est.capotado) {
          const { acelerar, frear } = controlesRef.current;
          if (acelerar || frear || nitroAtivo) {
            est.largou = true;
          }

          const temCombustivel = est.combustivel > 0;
          const inclChao = pista.inclinacaoNoX(est.x);

          const velMaxBase = carro.velocidadeMax * (condicaoAtual.multVelocidade || 1);
          const velMax = nitroAtivo ? velMaxBase * 1.38 : velMaxBase;
          const aceleracao =
            (temCombustivel ? carro.aceleracao : carro.aceleracao * 0.22) *
            (condicaoAtual.multAderencia || 1) *
            (nitroAtivo ? 1.65 : 1);

          // ---------------------------------------------------------------
          // A. COLISÕES E FÍSICA DOS OBSTÁCULOS (PEDRAS, TRONCOS, CACHOEIRAS)
          // ---------------------------------------------------------------
          if (pista.obstaculos) {
            const absorcao = carro.absorcaoObstaculo || 0.6;
            const fatorDureza = 1 - absorcao * 0.65;

            for (let i = 0; i < pista.obstaculos.length; i += 1) {
              const obs = pista.obstaculos[i];
              const ySoloObs = pista.alturaNoX(obs.x);

              if (obs.tipo === 'cachoeira') {
                const dentroAgua =
                  Math.abs(est.x - obs.x) <= obs.largura * 0.5 &&
                  est.y >= ySoloObs - 54;

                if (dentroAgua) {
                  const fatorArrastoAgua = 0.72 + absorcao * 0.14;
                  est.vx *= Math.pow(fatorArrastoAgua, dt * 8);
                  if (!est.noChao) {
                    est.vy += 32 * dt;
                  }

                  const ultimoToqueAgua = est.obstaculosAtingidos.get(`agua-${obs.id}`) || 0;
                  if (agoraMs - ultimoToqueAgua > 1100) {
                    est.obstaculosAtingidos.set(`agua-${obs.id}`, agoraMs);
                    if (cfg.efeitosSonoros) tocarEfeitoCorrida('agua', true);
                  }

                  if (cfg.efeitosEspeciais && Math.abs(est.vx) > 3) {
                    for (let sp = 0; sp < 2; sp += 1) {
                      est.particulas.push({
                        x: est.x + (Math.random() - 0.5) * 2.2,
                        y: ySoloObs - 3,
                        vx: (Math.random() - 0.5) * 16 - est.vx * 0.15,
                        vy: -(Math.random() * 22 + 10),
                        vida: 0.45,
                        cor: '#e0f2fe',
                        raio: 3.6,
                      });
                    }
                  }
                }
              } else if (obs.tipo === 'pedra' || obs.tipo === 'tronco') {
                const distanciaCentro = obs.x - est.x;
                const raioContato = obs.largura * 0.72;
                const alturaTopoObs = ySoloObs - obs.altura;
                const baseRodasY = est.y + alturaCentroVeiculo;

                const saltouPorCima = !est.noChao && baseRodasY < alturaTopoObs - 2;

                if (!saltouPorCima && Math.abs(distanciaCentro) < raioContato) {
                  const ultimoImpacto = est.obstaculosAtingidos.get(`hit-${obs.id}`) || 0;
                  if (agoraMs - ultimoImpacto > 650 && Math.abs(est.vx) > 2.5) {
                    est.obstaculosAtingidos.set(`hit-${obs.id}`, agoraMs);

                    const severidade =
                      (obs.grande || obs.empilhado ? 1.25 : 0.9) * fatorDureza;

                    if (Math.abs(est.vx) < 11 && !nitroAtivo) {
                      est.vx *= 0.24;
                      est.avisoTexto =
                        obs.tipo === 'pedra'
                          ? 'PEDRA BLOQUEANDO! ACELERE!'
                          : 'TRONCO NA PISTA! ACELERE!';
                    } else {
                      const perdaVel = nitroAtivo
                        ? 0.15
                        : Math.min(0.58, 0.26 * severidade);
                      est.vx *= 1 - perdaVel;
                      est.velAngular -= (0.45 + severidade * 0.52) * (est.vx >= 0 ? 1 : -1);
                      est.compressaoSuspensao = Math.min(6, 3.0 + severidade * 2.2);
                      est.tremorImpactoAte = agoraMs + 210;
                      est.tremorIntensidade = Math.min(5.5, 2.2 + severidade * 2.2);

                      est.avisoTexto =
                        obs.tipo === 'pedra'
                          ? 'IMPACTO NA ROCHA!'
                          : obs.empilhado
                            ? 'TRONCOS EMPILHADOS!'
                            : 'TRONCO NA PISTA!';
                    }
                    est.avisoAte = agoraMs + 1000;

                    if (cfg.efeitosSonoros) {
                      tocarEfeitoCorrida(obs.tipo === 'pedra' ? 'pedra' : 'tronco', true);
                    }

                    if (cfg.efeitosEspeciais) {
                      for (let p = 0; p < 7; p += 1) {
                        est.particulas.push({
                          x: obs.x - 0.5,
                          y: ySoloObs - 5,
                          vx: (Math.random() - 0.65) * 18,
                          vy: -(Math.random() * 18 + 6),
                          vida: 0.45,
                          cor: obs.tipo === 'pedra' ? '#94a3b8' : '#b45309',
                          raio: 3.4,
                        });
                      }
                    }
                  } else if (Math.abs(est.vx) > 5) {
                    const ultimoRolar = est.obstaculosAtingidos.get(`roll-${obs.id}`) || 0;
                    if (agoraMs - ultimoRolar > 220) {
                      est.obstaculosAtingidos.set(`roll-${obs.id}`, agoraMs);
                      if (cfg.efeitosSonoros) {
                        tocarEfeitoCorrida(
                          obs.tipo === 'pedra' ? 'pedra_rolar' : 'tronco_rolar',
                          true
                        );
                      }
                    }
                  }

                  const inclRelativa = est.angulo - inclChao;
                  if (distanciaCentro > 0) {
                    if (inclRelativa > -0.45) {
                      est.velAngular -= 0.78 * fatorDureza * dt * 10;
                    }
                    if (!nitroAtivo) {
                      est.vx *= Math.pow(0.78, dt * 6);
                    }
                  } else if (inclRelativa < 0.35) {
                    est.velAngular += 0.65 * fatorDureza * dt * 10;
                  }
                }
              }
            }
          }

          // ---------------------------------------------------------------
          // FAIXAS DE IMPULSO
          // ---------------------------------------------------------------
          const faixa = (pista.impulsos || []).find((p) => est.x >= p.x0 && est.x <= p.x1);
          if (faixa && est.noChao) {
            est.impulsoAte = agoraMs + 300;
            const alvoImpulso = velMaxBase * 1.12;
            if (est.vx < alvoImpulso) est.vx = Math.min(alvoImpulso, est.vx + 46 * dt);
            if (est.ultimoImpulso !== faixa.x0) {
              est.ultimoImpulso = faixa.x0;
              est.avisoTexto = 'IMPULSO TURBO! ⚡';
              est.avisoAte = agoraMs + 1200;
              if (cfg.efeitosSonoros) tocarEfeitoCorrida('nitro', true);
            }
          }
          const noImpulso = agoraMs < (est.impulsoAte || 0);
          const velTeto = noImpulso ? velMax * 1.12 : velMax;

          // ---------------------------------------------------------------
          // B. SOLO, DECOLAGEM E QUEDA (subpassos: estável mesmo em alta velocidade)
          // ---------------------------------------------------------------
          const semiEixo = 1.1;
          const superf = (px) => pista.alturaNoX(px) - calcularElevacaoObstaculo(pista, px);

          // Mantém o veículo freado na linha de partida até o jogador acelerar/frear
          if (!est.largou) {
            est.vx = 0;
            est.vy = 0;
            est.noChao = true;
            est.y = superf(est.x) - alturaCentroVeiculo;
            est.angulo = pista.inclinacaoNoX(est.x);
          } else {
            const nSub = Math.max(1, Math.ceil(dt / (1 / 120)));
            const sdt = dt / nSub;

            for (let sp = 0; sp < nSub; sp += 1) {
              if (est.noChao) {
                if (Math.abs(est.rotacaoAcumuladaAr) >= Math.PI * 1.65) {
                  const voltas = Math.max(1, Math.round(Math.abs(est.rotacaoAcumuladaAr) / (Math.PI * 2)));
                  const tipoFlip = est.rotacaoAcumuladaAr < 0 ? 'BACKFLIP' : 'FRONTFLIP';
                  est.flips += voltas;
                  est.combustivel = Math.min(100, est.combustivel + 12 * voltas);
                  est.vx = Math.min(velMax * 1.15, est.vx + 6.5);
                  est.avisoTexto = `${tipoFlip}! +COMBUSTÍVEL & IMPULSO`;
                  est.avisoAte = agoraMs + 1800;
                  if (cfg.efeitosSonoros) tocarEfeitoCorrida('flip', true);
                }
                est.rotacaoAcumuladaAr = 0;

                const yT = superf(est.x - semiEixo);
                const yC = superf(est.x);
                const yF = superf(est.x + semiEixo);
                const angF = Math.atan2(yF - yC, semiEixo * 16);
                const angT = Math.atan2(yC - yT, semiEixo * 16);
                const inclAtual = angF > 0.9 ? angT : (angF + angT) / 2;

                let diffAng = inclAtual - est.angulo;
                while (diffAng > Math.PI) diffAng -= Math.PI * 2;
                while (diffAng < -Math.PI) diffAng += Math.PI * 2;
                const passoAng = diffAng * Math.min(1, sdt * 19);
                est.angulo += passoAng;
                est.velAngSolo = Math.max(-4, Math.min(4, passoAng / sdt));
                est.velAngular *= Math.pow(0.28, sdt * 10);

                est.vx += Math.sin(inclAtual) * 34 * sdt;
                if (acelerar || nitroAtivo) est.vx += aceleracao * sdt;
                if (frear) est.vx -= aceleracao * 0.95 * sdt;
                est.vx -= (condicaoAtual.vento || 0) * sdt;
                if (!noImpulso) est.vx *= Math.pow(0.86, sdt * 10);
                est.vx = Math.max(-14, Math.min(velTeto, est.vx));

                const yAntes = superf(est.x) - alturaCentroVeiculo;
                est.x = Math.max(2, est.x + est.vx * sdt);
                const yDepois = superf(est.x) - alturaCentroVeiculo;

                const vyNecessario = (yDepois - yAntes) / sdt;
                const vyBalistico = est.vy + (GRAVIDADE + est.vx * 9) * sdt;

                if (est.vx > 5 && vyNecessario > vyBalistico + 5) {
                  est.noChao = false;
                  est.vy = vyBalistico;
                  est.y = yAntes + est.vy * sdt;
                  est.velAngular = est.velAngSolo || 0;
                } else {
                  est.noChao = true;
                  est.y = yDepois;
                  est.vy = vyNecessario;
                }
              } else {
                est.vy += GRAVIDADE * sdt * (est.vy > 0 ? 1.3 : 1);
                est.vx *= Math.pow(0.992, sdt * 10);
                const xAnt = est.x;
                est.x = Math.max(2, est.x + est.vx * sdt);
                est.y += est.vy * sdt;

                if (est.y > superf(est.x) - alturaCentroVeiculo + 30) {
                  est.x = xAnt;
                  est.vx = -Math.abs(est.vx) * 0.1;
                  est.velAngular *= 0.5;
                }

                const torqueAr = (carro.controleAr || 5.2) * 1.8;
                if (acelerar) est.velAngular -= torqueAr * sdt;
                if (frear) est.velAngular += torqueAr * sdt;
                if (!acelerar && !frear && est.vx > 3) {
                  let dTraj = Math.atan2(est.vy, est.vx * 16) - est.angulo;
                  while (dTraj > Math.PI) dTraj -= Math.PI * 2;
                  while (dTraj < -Math.PI) dTraj += Math.PI * 2;
                  est.velAngular += dTraj * 2.4 * sdt;
                }
                est.velAngular *= Math.pow(0.86, sdt * 10);
                const deltaAng = est.velAngular * sdt;
                est.angulo += deltaAng;
                est.rotacaoAcumuladaAr += deltaAng;

                const chaoPouso = superf(est.x) - alturaCentroVeiculo;
                if (est.y >= chaoPouso && est.vy >= 0) {
                  const impactoVy = est.vy;
                  est.y = chaoPouso;
                  est.noChao = true;
                  est.compressaoSuspensao = Math.min(6, impactoVy * 0.07);
                  if (impactoVy > 220 && cfg.efeitosEspeciais) {
                    est.tremorImpactoAte = agoraMs + 200;
                    est.tremorIntensidade = Math.min(5, impactoVy / 90);
                  }

                  const slopePxM = (superf(est.x + 0.5) - superf(est.x - 0.5)) / 1.0;
                  const inclPouso = Math.atan2(slopePxM, 16);
                  let erroPouso = Math.abs(est.angulo - inclPouso) % (Math.PI * 2);
                  if (erroPouso > Math.PI) erroPouso = Math.PI * 2 - erroPouso;
                  if (erroPouso > 0.75 && erroPouso < 2.2) est.vx *= 0.88;

                  est.vy = slopePxM * est.vx;
                }
              }
            }
          }

          // Queda no penhasco: volta para antes da rampa
          const abismoAtual = (pista.abismos || []).find(
            (a) => est.x >= a.x0 && est.x <= a.x1 && est.y > a.yLimite
          );
          if (abismoAtual && !est.capotado) {
            est.capotado = true;
            est.respawnEm = agoraMs + 1500;
            est.xRespawn = abismoAtual.xResp;
            est.vx = 0;
            est.vy = 0;
            est.nitroAte = 0;
            est.avisoTexto = 'CAIU NO PENHASCO! Voltando...';
            est.avisoAte = agoraMs + 1500;
            if (cfg.efeitosSonoros) tocarEfeitoCorrida('capotar', true);
          }

          // Entrar por cima da montanha (caverna/túnel)
          if (pista.trechosCobertos) {
            for (let i = 0; i < pista.trechosCobertos.length; i += 1) {
              const t = pista.trechosCobertos[i];
              const yTetoAqui = pista.alturaNoX(est.x) - t.alturaTeto;
              if (
                est.x >= t.xInicio - 0.4 &&
                est.x <= t.xFim &&
                (est.xAntes ?? est.x) < t.xInicio + 1.5 &&
                est.y - 8 < yTetoAqui
              ) {
                est.x = t.xInicio - 0.9;
                est.xRespawn = Math.max(6, t.xInicio - 7);
                est.capotado = true;
                est.respawnEm = agoraMs + 1500;
                est.amassadoAte = agoraMs + 1500;
                est.vx = 0;
                est.vy = 0;
                est.nitroAte = 0;
                est.tremorImpactoAte = agoraMs + 350;
                est.tremorIntensidade = 6;
                est.avisoTexto = 'BATEU NA MONTANHA! Voltando...';
                est.avisoAte = agoraMs + 1500;
                if (cfg.efeitosSonoros) {
                  tocarEfeitoCorrida('pedra', true);
                  tocarEfeitoCorrida('capotar', true);
                }
                for (let q = 0; q < 12; q += 1) {
                  est.particulas.push({
                    x: est.x + 0.8,
                    y: est.y - 6,
                    vx: -(Math.random() * 10 + 2),
                    vy: -(Math.random() * 20 + 4),
                    vida: 0.6,
                    cor: '#78716c',
                    raio: 3.6,
                  });
                }
                break;
              }
            }
          }
          est.xAntes = est.x;

          // Colisão com teto de Cavernas e Estalactites
          if (pista.trechosCobertos) {
            for (let i = 0; i < pista.trechosCobertos.length; i += 1) {
              const t = pista.trechosCobertos[i];
              if (est.x >= t.xInicio && est.x <= t.xFim) {
                const yTeto = pista.alturaNoX(est.x) - t.alturaTeto;
                let margemTeto = 14;
                if (t.tipo === 'caverna' && t.estalactites) {
                  for (let j = 0; j < t.estalactites.length; j += 1) {
                    const estal = t.estalactites[j];
                    if (Math.abs(est.x - estal.x) < 2.2) {
                      margemTeto = Math.max(margemTeto, estal.comprimento);
                    }
                  }
                }
                if (est.y - 16 <= yTeto + margemTeto) {
                  est.y = yTeto + margemTeto + 17;
                  est.vy = Math.max(12, Math.abs(est.vy) * 0.6);
                  est.vx *= 0.82;
                  if (cfg.efeitosSonoros) tocarEfeitoCorrida('pedra', true);
                }
              }
            }
          }

          // Verifica capotamento quando o carro está de ponta-cabeça em relação à pista
          const inclAtualChao = pista.inclinacaoNoX(est.x);
          let angRelativoChao = (est.angulo - inclAtualChao) % (Math.PI * 2);
          if (angRelativoChao > Math.PI) angRelativoChao -= Math.PI * 2;
          if (angRelativoChao < -Math.PI) angRelativoChao += Math.PI * 2;

          if (!piscando && est.noChao && Math.abs(angRelativoChao) > 2.42) {
            est.capotado = true;
            est.respawnEm = agoraMs + 1500;
            est.vx = 0;
            est.vy = 0;
            est.nitroAte = 0;
            est.avisoTexto = 'CAPOTOU! Voltando em 1,5s...';
            est.avisoAte = agoraMs + 1500;
            if (cfg.efeitosSonoros) tocarEfeitoCorrida('capotar', true);
          }

          // Consumo de combustível (só consome após o piloto largar)
          if (est.largou) {
            const consumoBase = carro.consumoCombustivel * (condicaoAtual.multConsumo || 1);
            const fatorAceleracao = controlesRef.current.acelerar ? 1.35 : 0.45;
            est.combustivel = Math.max(0, est.combustivel - consumoBase * fatorAceleracao * dt);
          }

          // Resgate se ficar sem combustível e parar
          if (est.combustivel <= 0 && Math.abs(est.vx) < 1.2 && est.noChao) {
            est.capotado = true;
            est.respawnEm = agoraMs + 1500;
            est.avisoTexto = 'SEM COMBUSTÍVEL! Reabastecendo...';
            est.avisoAte = agoraMs + 1500;
            if (cfg.efeitosSonoros) tocarEfeitoCorrida('alerta', true);
          }

          // Coleta de Tanques de Combustível na pista
          for (let i = 0; i < pista.tanquesCombustivel.length; i += 1) {
            const t = pista.tanquesCombustivel[i];
            if (!est.tanquesPegos.has(t.id) && Math.abs(est.x - t.x) < 4.5) {
              est.tanquesPegos.add(t.id);
              est.combustivel = 100;
              est.avisoTexto = 'TANQUE CHEIO! ⛽';
              est.avisoAte = agoraMs + 1300;
              if (cfg.efeitosSonoros) tocarEfeitoCorrida('combustivel', true);
            }
          }

          // Coleta de Nitros (N2O) próximos à linha de chegada
          for (let i = 0; i < pista.nitros.length; i += 1) {
            const n = pista.nitros[i];
            if (!est.nitrosPegos.has(n.id) && Math.abs(est.x - n.x) < 4.8) {
              est.nitrosPegos.add(n.id);
              est.nitroPronto = true;
              est.avisoTexto = 'N2O COLETADO! Aperte ENTER!';
              est.avisoAte = agoraMs + 2200;
              if (cfg.efeitosSonoros) tocarEfeitoCorrida('item', true);
            }
          }

          // Partículas visuais
          if (cfg.efeitosEspeciais) {
            if ((controlesRef.current.acelerar && est.noChao) || nitroAtivo) {
              est.particulas.push({
                x: est.x - Math.cos(est.angulo) * 1.4,
                y: est.y + 9,
                vx: -est.vx * 0.28 - (Math.random() * 5 + 2),
                vy: -(Math.random() * 9 + 3),
                vida: 0.48,
                cor: nitroAtivo ? '#38bdf8' : mapa.corParticula,
                raio: nitroAtivo ? 5 : 3.8,
              });
            }
            for (let i = est.particulas.length - 1; i >= 0; i -= 1) {
              const p = est.particulas[i];
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.vy += 24 * dt;
              p.vida -= dt;
              if (p.vida <= 0) est.particulas.splice(i, 1);
            }
          } else {
            est.particulas = [];
          }

          // Cruzou a linha de chegada!
          if (!est.finalizou && est.x >= distanciaSelecionada) {
            est.finalizou = true;
            est.tempoFinalMs = Math.max(100, agoraMs - inicioCorridaMsRef.current);
            if (cfg.efeitosSonoros) tocarEfeitoCorrida('vitoria', true);

            registrarChegadaJogador(
              meuId,
              est.tempoFinalMs,
              carro.id,
              est.flips,
              nomeExibicaoAtual
            );
            emitirEventoJogo({
              tipo: 'CHEGADA',
              jogadorId: meuId,
              nome: nomeExibicaoAtual,
              tempoMs: est.tempoFinalMs,
              carroId: carro.id,
              flips: est.flips,
            });
          }
        }

        // Atualiza som realista do motor + ambiente
        const velocidadeKmhAtual = Math.abs(est.vx) * 3.4;
        const acelerandoAtivo = controlesRef.current.acelerar && !est.finalizou;
        const emMovimento = velocidadeKmhAtual > 3 && !est.finalizou;
        const rpmNorm = Math.min(
          1,
          Math.max(0.1, Math.abs(est.vx) / carro.velocidadeMax + (acelerandoAtivo ? 0.22 : 0))
        );
        atualizarMotorAudio({
          rpmNorm,
          velocidadeKmh: est.finalizou ? 0 : velocidadeKmhAtual,
          emMovimento,
          acelerando: acelerandoAtivo,
          nitroAtivo: nitroAtivo && !est.finalizou,
          noAr: !est.noChao,
          capotado: est.capotado,
          semCombustivel: est.combustivel <= 0,
          mudo: !cfg.efeitosSonoros,
          clima: condicaoAtual.clima,
          fatorAmbienteCoberto,
          proximidadeCachoeira,
        });

        // Envia telemetria de posição + metadados da sala aos outros jogadores
        if (agoraMs - ultimoEnvioRedeRef.current > 55) {
          ultimoEnvioRedeRef.current = agoraMs;
          emitirEventoJogo({
            tipo: 'PROGRESSO',
            largadaId: largadaIdRef.current,
            mapaId: mapaSelecionadoId,
            distancia: distanciaSelecionada,
            seed: seedCorrida,
            condicaoId: condicaoAtual.id,
            jogadorId: meuId,
            nome: nomeExibicaoAtual,
            x: Number(est.x.toFixed(2)),
            y: Number(est.y.toFixed(2)),
            angulo: Number(est.angulo.toFixed(3)),
            carroId: carro.id,
            capotado: est.capotado,
            piscando,
            nitroAtivo,
            finalizou: est.finalizou,
          });
        }

        // Atualiza HUD React a cada 90ms
        if (agoraMs - ultimoHudMsRef.current > 90) {
          ultimoHudMsRef.current = agoraMs;
          setHud({
            distancia: Math.min(distanciaSelecionada, Math.max(0, Math.floor(est.x))),
            velocidadeKmh: Math.round(velocidadeKmhAtual),
            combustivel: Math.round(est.combustivel),
            nitroPronto: est.nitroPronto,
            nitroTempoRestante: nitroAtivo ? Math.max(0, (est.nitroAte - agoraMs) / 1000) : 0,
            capotado: est.capotado,
            piscando,
            flips: est.flips,
            avisoFlutuante: agoraMs < est.avisoAte ? est.avisoTexto : '',
          });
        }
      }

      // -------------------------------------------------------------------
      // 2. RENDERIZAÇÃO DO CENÁRIO, CAVERNAS E VEÍCULOS
      // -------------------------------------------------------------------
      const pxPorMetro = 16;
      const tremorImpacto =
        cfg.efeitosEspeciais && agoraMs < est.tremorImpactoAte ? est.tremorIntensidade : 0;
      const ampTremor = (cfg.efeitosEspeciais && nitroAtivo ? 4 : 0) + tremorImpacto;
      const tremorX = ampTremor > 0 ? (Math.random() - 0.5) * ampTremor : 0;
      const tremorY = ampTremor > 0 ? (Math.random() - 0.5) * ampTremor : 0;

      const camX = est.x * pxPorMetro - larguraCss * 0.28 + tremorX;
      const camY = est.y - alturaCss * 0.58 + tremorY;

      const fatorCaverna = calcularFatorCaverna(pista, est.x);

      {
        const gradCeu = ctx.createLinearGradient(0, 0, 0, alturaCss);
        gradCeu.addColorStop(0, mapa.ceuTopo);
        gradCeu.addColorStop(0.58, mapa.ceuMeio || mapa.ceuBase);
        gradCeu.addColorStop(1, mapa.ceuBase);
        ctx.fillStyle = gradCeu;
        ctx.fillRect(0, 0, larguraCss, alturaCss);

        const progressoPista = Math.min(1, Math.max(0, est.x / distanciaSelecionada));
        desenharPaisagemEmMovimento(
          ctx,
          larguraCss,
          alturaCss,
          camX,
          agoraMs,
          mapa,
          progressoPista,
          cfg.textura
        );
      }

      if (cfg.textura !== 'baixa' && fatorCaverna < 0.9) {
        desenharDecoracaoPista(ctx, pista, camX, camY, larguraCss, pxPorMetro, mapa, cfg.textura);
      }

      desenharFundoTrechosCobertos(ctx, pista, camX, camY, larguraCss, alturaCss, pxPorMetro, mapa);
      desenharCachoeirasFundo(ctx, pista, camX, camY, larguraCss, pxPorMetro, agoraMs, mapa);
      desenharTerreno(ctx, pista, camX, camY, larguraCss, alturaCss, pxPorMetro, mapa, cfg.textura);
      desenharRecursosEspeciais(ctx, pista, camX, camY, larguraCss, alturaCss, pxPorMetro, agoraMs);
      desenharObstaculosSuperficie(ctx, pista, camX, camY, larguraCss, pxPorMetro, agoraMs, mapa);
      desenharMarcosELinhaChegada(
        ctx,
        pista,
        distanciaSelecionada,
        camX,
        camY,
        larguraCss,
        pxPorMetro
      );

      pista.tanquesCombustivel.forEach((t) => {
        if (est.tanquesPegos.has(t.id)) return;
        const sx = t.x * pxPorMetro - camX;
        if (sx < -40 || sx > larguraCss + 40) return;
        const sy = pista.alturaNoX(t.x) - camY - 14 + Math.sin(agoraMs / 220 + t.id) * 3;
        desenharGalaoCombustivel(ctx, sx, sy);
      });

      pista.nitros.forEach((n) => {
        if (est.nitrosPegos.has(n.id)) return;
        const sx = n.x * pxPorMetro - camX;
        if (sx < -40 || sx > larguraCss + 40) return;
        const sy = pista.alturaNoX(n.x) - camY - 16 + Math.cos(agoraMs / 180 + n.id) * 3.5;
        desenharCilindroNitro(ctx, sx, sy);
      });

      if (cfg.efeitosEspeciais) {
        est.particulas.forEach((p) => {
          ctx.globalAlpha = Math.max(0, p.vida * 2);
          ctx.fillStyle = p.cor;
          ctx.beginPath();
          ctx.arc(p.x * pxPorMetro - camX, p.y - camY, p.raio, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      // Carros dos oponentes
      Object.entries(oponentesRef.current).forEach(([opId, op]) => {
        const opCarro = CARROS_HILLSIDE.find((c) => c.id === op.carroId) || CARROS_HILLSIDE[1];
        const opX = op.x * pxPorMetro - camX;
        const opY = op.y - camY;
        if (opX < -120 || opX > larguraCss + 120) return;

        const visivelPiscar = !op.piscando || Math.floor(agoraMs / 100) % 2 === 0;
        if (visivelPiscar) {
          ctx.save();
          ctx.globalAlpha = 0.88;
          desenharVeiculo(ctx, opX, opY, op.angulo, opCarro, op.capotado, op.nitroAtivo, cfg.textura, 1.08, 0);
          ctx.restore();
        }
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          jogadoresSala[opId]?.nome || `Piloto ${String(opId).slice(0, 4).toUpperCase()}`,
          opX,
          opY - 36
        );
      });

      // Carro do jogador local
      const meuSx = est.x * pxPorMetro - camX;
      const meuSy = est.y - camY;
      const dentroDeTunel = pista.trechosCobertos?.some(
        (t) => t.tipo === 'tunel' && est.x >= t.xInicio && est.x <= t.xFim
      );

      if (dentroDeTunel || fatorCaverna > 0.15) {
        desenharFarolVeiculo(ctx, meuSx, meuSy, est.angulo, Math.max(fatorCaverna, 0.75));
      }

      const mostrarMeuCarro = !piscando || Math.floor(agoraMs / 95) % 2 === 0;
      if (mostrarMeuCarro) {
        ctx.save();
        if (agoraMs < (est.amassadoAte || 0)) {
          ctx.translate(meuSx, meuSy);
          ctx.scale(0.72, 1);
          ctx.translate(-meuSx, -meuSy);
        }
        desenharVeiculo(
          ctx,
          meuSx,
          meuSy,
          est.angulo,
          carro,
          est.capotado,
          nitroAtivo,
          cfg.textura,
          1.08,
          est.compressaoSuspensao || 0
        );
        ctx.restore();
      }

      desenharPortaisTrechosCobertos(ctx, pista, camX, camY, larguraCss, alturaCss, pxPorMetro, mapa, fatorCaverna);

      if (fatorCaverna > 0.05) {
        desenharVinhetaCaverna(ctx, meuSx, meuSy, larguraCss, alturaCss, fatorCaverna);
      }

      if (cfg.textura === 'alta' && fatorCaverna < 0.5) {
        desenharPrimeiroPlano(ctx, larguraCss, alturaCss, camX, mapa);
      }

      if (cfg.efeitosEspeciais && condicaoAtual.clima !== 'limpo' && fatorCaverna < 0.95) {
        ctx.globalAlpha = 1 - fatorCaverna;
        desenharClima(ctx, larguraCss, alturaCss, agoraMs, condicaoAtual.clima);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    };

    animId = requestAnimationFrame(renderizarQuadro);
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [
    fase,
    carroSelecionadoId,
    mapaSelecionadoId,
    distanciaSelecionada,
    seedCorrida,
    condicaoAtual,
    jogadoresSala,
    meuId,
    nomeExibicaoAtual,
    emitirEventoJogo,
    registrarChegadaJogador,
  ]);

  const carroAtualObj =
    CARROS_HILLSIDE.find((c) => c.id === carroSelecionadoId) || CARROS_HILLSIDE[0];
  const mapaAtualObj =
    MAPAS_HILLSIDE.find((m) => m.id === mapaSelecionadoId) || MAPAS_HILLSIDE[0];

  // Lista de pilotos ordenada pelo ranking de vitórias na sala
  const listaJogadoresOrdenada = Object.keys(jogadoresSala).sort((a, b) => {
    const difVitorias = (vitoriasPorJogador[b] || 0) - (vitoriasPorJogador[a] || 0);
    if (difVitorias !== 0) return difVitorias;
    if (a === meuId) return -1;
    if (b === meuId) return 1;
    const nomeA = jogadoresSala[a]?.nome || a;
    const nomeB = jogadoresSala[b]?.nome || b;
    return nomeA.localeCompare(nomeB);
  });

  const atualizarNomePiloto = (novoValor) => {
    const limpo = novoValor.slice(0, 18);
    setMeuNome(limpo);
    try {
      localStorage.setItem(CHAVE_NOME_HILLSIDE, limpo.trim());
    } catch {
      /* ignora */
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col select-none overflow-hidden">
      {/* BARRA SUPERIOR DO JOGO */}
      <header className="bg-slate-900/95 border-b border-slate-800 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              resetarControles();
              pararMotorAudio();
              voltarHome();
            }}
            className="flex items-center gap-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <ArrowLeft size={16} /> <span className="hidden sm:inline">Sair</span>
          </button>

          <div>
            <h1 className="text-sm sm:text-base font-bold text-amber-400 leading-tight">
              {NOME_JOGO}
            </h1>
            <p className="text-[11px] text-slate-400">
              Sala <span className="font-mono text-emerald-300 font-bold">{codigoSala}</span> ·{' '}
              {Math.max(totalJogadores, listaJogadoresOrdenada.length)}/4 pilotos
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setConfig((prev) => ({ ...prev, efeitosSonoros: !prev.efeitosSonoros }))
            }
            title={config.efeitosSonoros ? 'Silenciar efeitos' : 'Ativar efeitos'}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition cursor-pointer"
          >
            {config.efeitosSonoros ? (
              <Volume2 size={16} className="text-emerald-400" />
            ) : (
              <VolumeX size={16} className="text-rose-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setModalAberto('ajuda')}
            title="Ajuda e Controles"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 transition cursor-pointer"
          >
            <HelpCircle size={16} />
          </button>

          <button
            type="button"
            onClick={() => setModalAberto('config')}
            title="Configurações Gráficas e Sonoras"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-amber-300 transition cursor-pointer"
          >
            <Settings size={16} />
            <span className="hidden sm:inline">Configurações</span>
          </button>
        </div>
      </header>

      {/* AVISO DE ROTAÇÃO HORIZONTAL NO SMARTPHONE / TABLET */}
      {isMobileTouch && emRetrato && (
        <div className="bg-amber-500/15 border-b border-amber-500/40 px-4 py-2 flex items-center justify-between gap-3 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <Smartphone size={16} className="rotate-90 text-amber-400 shrink-0" />
            <span>Gire o aparelho para a horizontal (paisagem) para pilotar melhor!</span>
          </div>
          <button
            type="button"
            onClick={tentarModoPaisagem}
            className="bg-amber-500 text-slate-900 font-bold px-2.5 py-1 rounded-lg shrink-0 cursor-pointer"
          >
            Tela Cheia
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* FASE 1: LOBBY (GARAGEM, MAPAS, DISTÂNCIA, PLACAR E LARGADA ADMIN)    */}
      {/* =================================================================== */}
      {fase === 'LOBBY' && (
        <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-6 overflow-y-auto">
          <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-amber-300">
                Garagem · {mapaAtualObj.nome} ({distanciaSelecionada}m)
              </span>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-slate-400">
                  <span>Seu nome:</span>
                  <input
                    type="text"
                    value={meuNome}
                    onChange={(e) => atualizarNomePiloto(e.target.value)}
                    placeholder={souOLider ? 'Admin' : 'Seu apelido'}
                    maxLength={18}
                    className="bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-lg px-2 py-1 text-xs text-white font-semibold w-28 sm:w-36 focus:outline-none select-text"
                  />
                </label>

                <span className="text-slate-400">
                  Prontos: <strong className="text-white">{listaJogadoresOrdenada.length}/4</strong>
                </span>
              </div>
            </div>
            <div className="w-full h-44 sm:h-48">
              <canvas ref={garagemCanvasRef} className="w-full h-full block" />
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <section className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-white">1. Escolha o Mapa (3 Cenários)</h2>
                <span className="text-xs text-slate-400">
                  {souOLider ? 'Você escolhe o mapa' : 'Definido pelo Admin'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {MAPAS_HILLSIDE.map((m) => {
                  const ativo = m.id === mapaSelecionadoId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!souOLider}
                      onClick={() => alterarMapaAdmin(m.id)}
                      className={`text-left p-4 rounded-xl border-2 transition cursor-pointer disabled:cursor-default ${
                        ativo
                          ? 'border-amber-400 bg-slate-800 shadow-lg'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-2xl mb-1">{m.icone}</div>
                      <div className="font-bold text-sm text-white">{m.nome}</div>
                      <p className="text-xs text-slate-400 mt-1">{m.descricao}</p>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-bold text-white">2. Distância da Corrida:</span>
                  <p className="text-xs text-slate-400">
                    Pedras, troncos, cachoeiras, túneis e cavernas subterrâneas na pista!
                  </p>
                </div>

                <div className="flex gap-2">
                  {DISTANCIAS_DISPONIVEIS.map((dist) => (
                    <button
                      key={dist}
                      type="button"
                      disabled={!souOLider}
                      onClick={() => alterarDistanciaAdmin(dist)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer disabled:cursor-default ${
                        distanciaSelecionada === dist
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {dist}m
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-bold text-base text-white flex items-center gap-2 mb-3">
                  <Trophy size={18} className="text-amber-400" /> Placar de Vencedores
                </h2>

                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {listaJogadoresOrdenada.map((pid, idx) => {
                    const info = jogadoresSala[pid];
                    const carroJog =
                      CARROS_HILLSIDE.find((c) => c.id === info?.carroId) || CARROS_HILLSIDE[0];
                    const wins = vitoriasPorJogador[pid] || 0;
                    const nomePiloto = info?.nome || `Piloto ${String(pid).slice(0, 4).toUpperCase()}`;
                    const emPrimeiroComVitoria = idx === 0 && wins > 0;

                    return (
                      <div
                        key={pid}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs border ${
                          emPrimeiroComVitoria
                            ? 'bg-amber-500/15 border-amber-400/50'
                            : 'bg-slate-950/70 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`font-black w-5 text-center shrink-0 ${
                              emPrimeiroComVitoria ? 'text-amber-300' : 'text-slate-400'
                            }`}
                          >
                            {idx + 1}º
                          </span>
                          <div className="truncate">
                            <div className="font-bold text-slate-100 truncate">
                              {pid === meuId ? `${nomePiloto} (Você)` : nomePiloto}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {carroJog.nome}
                            </div>
                          </div>
                        </div>
                        <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-full font-bold shrink-0">
                          {wins} {wins === 1 ? 'vitória' : 'vitórias'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {listaJogadoresOrdenada.length > 1 && (
                  <div className="mt-3 pt-3 border-t border-slate-800">
                    <p className="text-[11px] font-semibold text-slate-400 mb-1.5">
                      Seus confrontos diretos:
                    </p>
                    <div className="space-y-1">
                      {listaJogadoresOrdenada
                        .filter((pid) => pid !== meuId)
                        .map((opId) => {
                          const minhasVitorias = confrontosDiretos[`${meuId}>${opId}`] || 0;
                          const vitoriasDele = confrontosDiretos[`${opId}>${meuId}`] || 0;
                          const nomeOponente =
                            jogadoresSala[opId]?.nome ||
                            `Piloto ${String(opId).slice(0, 4).toUpperCase()}`;
                          return (
                            <div
                              key={opId}
                              className="flex justify-between text-[11px] text-slate-300 bg-slate-800/50 px-2.5 py-1 rounded-lg"
                            >
                              <span className="truncate">vs {nomeOponente}</span>
                              <span className="font-mono font-bold text-emerald-300 shrink-0">
                                {minhasVitorias} x {vitoriasDele}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2">
                {totalJogadores < 1 ? (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-center text-xs text-amber-300">
                    <Users size={16} className="inline mr-1.5" />
                    Aguardando pelo menos 1 jogador na sala ({totalJogadores}/4)...
                  </div>
                ) : souOLider ? (
                  <button
                    type="button"
                    onClick={darLargadaAdmin}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer text-sm"
                  >
                    <Play size={18} /> DAR LARGADA ({distanciaSelecionada}m)
                  </button>
                ) : (
                  <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 text-center text-xs text-emerald-300 animate-pulse">
                    Pronto! Aguardando o Admin dar a largada...
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-base text-white">
                  3. Garagem — Escolha seu Veículo (4 Modelos)
                </h2>
                <p className="text-xs text-slate-400">
                  Cada carro possui aerodinâmica, suspensão para obstáculos e consumo próprios.
                </p>
              </div>
              <span className="text-xs bg-slate-800 border border-slate-700 px-3 py-1 rounded-full text-amber-300 self-start">
                Selecionado: <strong>{carroAtualObj.nome}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CARROS_HILLSIDE.map((c) => {
                const selecionado = c.id === carroSelecionadoId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCarroSelecionadoId(c.id)}
                    className={`text-left p-4 rounded-xl border-2 transition cursor-pointer flex flex-col justify-between ${
                      selecionado
                        ? 'border-emerald-400 bg-slate-800 shadow-lg scale-[1.02]'
                        : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0"
                          style={{ backgroundColor: c.corPrimaria }}
                        />
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-900 text-amber-300 border border-slate-700">
                          {c.categoria}
                        </span>
                      </div>

                      <div className="bg-slate-900/80 border border-slate-800/80 rounded-lg py-1 mb-2.5">
                        <PreviewCarroCard carro={c} />
                      </div>

                      <h3 className="font-bold text-sm text-white leading-snug">{c.nome}</h3>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-3">{c.descricao}</p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1 text-[11px] text-slate-300">
                      <div className="flex justify-between">
                        <span>Potência</span>
                        <span className="font-mono text-emerald-300">{c.notaPotencia}/10</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Economia</span>
                        <span className="font-mono text-sky-300">{c.notaEconomia}/10</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Suspensão</span>
                        <span className="font-mono text-amber-300">
                          {Math.round((c.absorcaoObstaculo || 0.6) * 100)}%
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </main>
      )}

      {/* =================================================================== */}
      {/* FASE 2: ARENA DE CORRIDA (CONTAGEM, CORRIDA E PÓDIO)                 */}
      {/* =================================================================== */}
      {(fase === 'CONTAGEM' || fase === 'CORRIDA' || fase === 'PODIO') && (
        <main className="flex-1 relative flex flex-col">
          <div className="bg-slate-900/90 border-b border-slate-800 px-3 sm:px-6 py-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs z-10">
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 flex items-center gap-2">
              <Fuel
                size={16}
                className={hud.combustivel <= 25 ? 'text-rose-500 animate-pulse' : 'text-amber-400'}
              />
              <div className="flex-1">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>FUEL</span>
                  <span className="font-bold text-white">{hud.combustivel}%</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                  <div
                    className={`h-full transition-all ${
                      hud.combustivel <= 25 ? 'bg-rose-500' : 'bg-amber-400'
                    }`}
                    style={{ width: `${hud.combustivel}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5">
                <Gauge size={16} className="text-emerald-400 shrink-0" />
                <span className="font-mono font-bold text-sm text-white">{hud.velocidadeKmh}</span>
                <span className="text-[10px] text-slate-400">km/h</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-300 truncate">
                {fpsReal} FPS
              </span>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 flex items-center gap-2">
              <Flag size={16} className="text-emerald-400 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>{mapaAtualObj.nome}</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {hud.distancia}m / {distanciaSelecionada}m
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-emerald-400"
                    style={{
                      width: `${Math.min(100, (hud.distancia / distanciaSelecionada) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 flex items-center justify-between gap-2">
              <div className="truncate">
                <div className="text-[10px] text-slate-400">Condição da pista</div>
                <div className="font-semibold text-[11px] text-sky-300 truncate">
                  {condicaoAtual.icone} {condicaoAtual.nome}
                </div>
              </div>

              {(hud.nitroPronto || hud.nitroTempoRestante > 0) && (
                <button
                  type="button"
                  onClick={acionarNitro}
                  className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1 animate-bounce shrink-0 cursor-pointer"
                >
                  <Flame size={14} />
                  {hud.nitroTempoRestante > 0
                    ? `${hud.nitroTempoRestante.toFixed(1)}s`
                    : 'N2O!'}
                </button>
              )}
            </div>
          </div>

          <div className="relative flex-1 w-full min-h-[260px]">
            <canvas ref={canvasRef} className="w-full h-full block" />

            {hud.avisoFlutuante && fase === 'CORRIDA' && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-950/85 border border-amber-400/60 text-amber-300 font-extrabold text-xs sm:text-sm px-4 py-1.5 rounded-full shadow-lg pointer-events-none">
                {hud.avisoFlutuante}
              </div>
            )}

            {fase === 'CONTAGEM' && (
              <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] flex flex-col items-center justify-center z-20">
                <p className="text-xs uppercase tracking-widest text-amber-300 mb-2">
                  {mapaAtualObj.nome} · {condicaoAtual.icone} {condicaoAtual.nome}
                </p>
                <div className="text-7xl font-black text-emerald-400 drop-shadow-lg animate-bounce">
                  {contagem > 0 ? contagem : 'JÁ!'}
                </div>
              </div>
            )}

            {isMobileTouch && fase === 'CORRIDA' && (
              <div className="absolute inset-x-4 bottom-4 flex items-end justify-between pointer-events-none z-20">
                <button
                  type="button"
                  onTouchStart={(e) => {
                    e.preventDefault();
                    controlesRef.current.frear = true;
                  }}
                  onTouchEnd={() => {
                    controlesRef.current.frear = false;
                  }}
                  onTouchCancel={() => {
                    controlesRef.current.frear = false;
                  }}
                  onMouseDown={() => {
                    controlesRef.current.frear = true;
                  }}
                  onMouseUp={() => {
                    controlesRef.current.frear = false;
                  }}
                  onMouseLeave={() => {
                    controlesRef.current.frear = false;
                  }}
                  className="pointer-events-auto w-24 h-20 rounded-2xl bg-rose-600/85 active:bg-rose-500 border-2 border-rose-300/60 text-white font-extrabold text-xs flex flex-col items-center justify-center shadow-xl"
                >
                  <span>FREAR</span>
                  <span className="text-[10px] font-normal opacity-85">Frontflip</span>
                </button>

                <div className="flex items-end gap-3 pointer-events-auto">
                  <button
                    type="button"
                    disabled={!hud.nitroPronto}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      acionarNitro();
                    }}
                    onClick={acionarNitro}
                    className={`w-20 h-20 rounded-2xl border-2 font-extrabold text-xs flex flex-col items-center justify-center shadow-xl transition ${
                      hud.nitroPronto
                        ? 'bg-sky-500 border-white text-slate-950 animate-pulse'
                        : 'bg-slate-900/75 border-slate-700 text-slate-500'
                    }`}
                  >
                    <Flame size={20} />
                    <span>N2O</span>
                  </button>

                  <button
                    type="button"
                    onTouchStart={(e) => {
                      e.preventDefault();
                      controlesRef.current.acelerar = true;
                    }}
                    onTouchEnd={() => {
                      controlesRef.current.acelerar = false;
                    }}
                    onTouchCancel={() => {
                      controlesRef.current.acelerar = false;
                    }}
                    onMouseDown={() => {
                      controlesRef.current.acelerar = true;
                    }}
                    onMouseUp={() => {
                      controlesRef.current.acelerar = false;
                    }}
                    onMouseLeave={() => {
                      controlesRef.current.acelerar = false;
                    }}
                    className="w-24 h-20 rounded-2xl bg-emerald-600/85 active:bg-emerald-500 border-2 border-emerald-300/60 text-white font-extrabold text-xs flex flex-col items-center justify-center shadow-xl"
                  >
                    <span>ACELERAR</span>
                    <span className="text-[10px] font-normal opacity-85">Backflip</span>
                  </button>
                </div>
              </div>
            )}

            {fase === 'PODIO' && (
              <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 z-30">
                <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
                  <div className="text-center">
                    <Crown size={36} className="text-amber-400 mx-auto mb-1" />
                    <h2 className="text-2xl font-extrabold text-white">Resultado da Corrida</h2>
                    <p className="text-xs text-slate-400">
                      {mapaAtualObj.nome} · {distanciaSelecionada}m
                    </p>
                  </div>

                  <div className="space-y-2">
                    {[...resultadosCorrida]
                      .sort((a, b) => a.tempoMs - b.tempoMs)
                      .map((res, idx) => {
                        const posicaoReal = idx + 1;
                        const infoJog = jogadoresSala[res.jogadorId];
                        const carroRes =
                          CARROS_HILLSIDE.find((c) => c.id === res.carroId) || CARROS_HILLSIDE[0];
                        const totalWins = vitoriasPorJogador[res.jogadorId] || 0;
                        const nomeExibir =
                          infoJog?.nome ||
                          res.nome ||
                          `Piloto ${String(res.jogadorId).slice(0, 4).toUpperCase()}`;

                        return (
                          <div
                            key={res.jogadorId}
                            className={`flex items-center justify-between p-3 rounded-xl border ${
                              posicaoReal === 1
                                ? 'bg-amber-500/15 border-amber-400/60'
                                : 'bg-slate-950/70 border-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`text-lg font-black w-7 shrink-0 ${
                                  posicaoReal === 1 ? 'text-amber-300' : 'text-slate-300'
                                }`}
                              >
                                {posicaoReal}º
                              </span>
                              <div className="truncate">
                                <div className="font-bold text-sm text-white truncate">
                                  {res.jogadorId === meuId ? `${nomeExibir} (Você)` : nomeExibir}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate">
                                  {carroRes.nome} · {res.flips} flips
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="font-mono font-bold text-xs text-emerald-300">
                                {formatarTempo(res.tempoMs)}
                              </div>
                              <div className="text-[10px] text-amber-300">
                                {totalWins} {totalWins === 1 ? 'vitória' : 'vitórias'} no total
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  <button
                    type="button"
                    onClick={voltarParaLobbySala}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <RotateCcw size={18} /> Voltar à Garagem / Nova Corrida
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* =================================================================== */}
      {/* MODAL DE CONFIGURAÇÕES E AJUDA                                      */}
      {/* =================================================================== */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalAberto('config')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    modalAberto === 'config'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Configurações
                </button>
                <button
                  type="button"
                  onClick={() => setModalAberto('ajuda')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    modalAberto === 'ajuda'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Ajuda
                </button>
              </div>

              <button
                type="button"
                onClick={() => setModalAberto(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {modalAberto === 'config' ? (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between bg-slate-950/70 p-3.5 rounded-xl border border-slate-800">
                  <div>
                    <div className="font-bold text-sm text-white">Efeitos Sonoros</div>
                    <p className="text-slate-400">
                      Motor, eco de cavernas/túneis, cachoeira, clima e obstáculos
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.efeitosSonoros}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, efeitosSonoros: e.target.checked }))
                    }
                    className="w-5 h-5 accent-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between bg-slate-950/70 p-3.5 rounded-xl border border-slate-800">
                  <div>
                    <div className="font-bold text-sm text-white">Efeitos Especiais</div>
                    <p className="text-slate-400">
                      Partículas de terra, respingos de cachoeira, chamas N2O e clima
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.efeitosEspeciais}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, efeitosEspeciais: e.target.checked }))
                    }
                    className="w-5 h-5 accent-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-2">
                  <div className="font-bold text-sm text-white">Taxa de Quadros (FPS)</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: '30', label: '30 FPS' },
                      { id: '60', label: '60 FPS' },
                      { id: 'auto', label: 'Autoadaptativa' },
                    ].map((op) => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, fps: op.id }))}
                        className={`py-2 rounded-lg font-bold border transition cursor-pointer ${
                          config.fps === op.id
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {op.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex justify-between font-bold text-sm text-white">
                    <span>Resolução de Renderização</span>
                    <span className="font-mono text-amber-300">{config.resolucao}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={100}
                    step={5}
                    value={config.resolucao}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, resolucao: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-2">
                  <div className="font-bold text-sm text-white">Qualidade de Textura</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'baixa', label: 'Baixa' },
                      { id: 'media', label: 'Média' },
                      { id: 'alta', label: 'Alta' },
                    ].map((tex) => (
                      <button
                        key={tex.id}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, textura: tex.id }))}
                        className={`py-2 rounded-lg font-bold border transition cursor-pointer ${
                          config.textura === tex.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {tex.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                  <h4 className="font-bold text-emerald-300 mb-1">Controles no PC e Touch</h4>
                  <p>
                    Use <strong>Seta Direita / D</strong> para acelerar e{' '}
                    <strong>Seta Esquerda / A</strong> para frear. Pressione <strong>Enter</strong>{' '}
                    para ativar o Nitro (N2O) coletado nos metros finais.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                  <h4 className="font-bold text-amber-300 mb-1">Obstáculos, Túneis e Cavernas</h4>
                  <p>
                    Salte ou mantenha boa velocidade para superar <strong>pedras</strong> e{' '}
                    <strong>troncos</strong>, atravesse <strong>quedas d'água</strong> sem
                    perder tração e use os faróis nas <strong>cavernas subterrâneas</strong>.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                  <h4 className="font-bold text-sky-300 mb-1">Manobras no Ar e Veículos</h4>
                  <p>
                    Acelerar no ar executa <strong>Backflip</strong>; frear executa{' '}
                    <strong>Frontflip</strong>, rendendo combustível e impulso extra ao pousar.
                    Escolha entre velocidade máxima (Valkyrie, F40) ou absorção off-road (911
                    Dakar, Bronco Raptor).
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// FUNÇÕES DE DESENHO 2D DO CANVAS (PAISAGEM, CAVERNAS E VEÍCULOS)
// ===========================================================================
function desenharPaisagemEmMovimento(ctx, w, h, camX, agoraMs, mapa, progresso, textura) {
  const solX = w * 0.8 - ((camX * 0.015) % (w * 0.4));
  const solY = h * 0.19;
  const halo = ctx.createRadialGradient(solX, solY, 6, solX, solY, 64);
  halo.addColorStop(0, mapa.corSol || '#fef08a');
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(solX, solY, 64, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = mapa.corSol || '#fef08a';
  ctx.beginPath();
  ctx.arc(solX, solY, 20, 0, Math.PI * 2);
  ctx.fill();

  if (textura !== 'baixa') {
    const passoNuvem = 290;
    const deslocVento = agoraMs * 0.016 + camX * 0.08;
    for (let i = -1; i <= Math.ceil(w / passoNuvem) + 1; i += 1) {
      const nx = i * passoNuvem - (deslocVento % passoNuvem);
      const ny = 42 + ((i * 37) % 52);
      const esc = 0.75 + ((i * 19) % 4) * 0.12;
      desenharNuvem(ctx, nx, ny, esc, mapa.corNuvem);
    }

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.6;
    for (let b = 0; b < 3; b += 1) {
      const bx = ((agoraMs * 0.03 + b * 240 - camX * 0.12) % (w + 80)) - 40;
      const by = 78 + b * 18 + Math.sin(agoraMs * 0.006 + b) * 4;
      const asa = Math.sin(agoraMs * 0.014 + b) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 7, by - asa);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 7, by - asa);
      ctx.stroke();
    }
  }

  ctx.fillStyle = mapa.corMontanhaDistante || mapa.corMontanhaFundo[0];
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 70; x += 70) {
    const mundoX = x + camX * 0.12;
    const pico =
      h * 0.44 -
      Math.abs(Math.sin(mundoX * 0.0017)) * 115 -
      Math.cos(mundoX * 0.0033) * 32;
    ctx.lineTo(x, pico);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const fatorDistancia = progresso < 0.35 ? 0 : progresso < 0.7 ? 1 : 2;
  ctx.fillStyle = mapa.corMontanhaFundo[fatorDistancia] || mapa.corMontanhaFundo[0];
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 55; x += 55) {
    const mundoX = x + camX * 0.25;
    const pico =
      h * 0.56 -
      Math.abs(Math.sin(mundoX * 0.0024 + 0.8)) * (85 + fatorDistancia * 20) -
      Math.cos(mundoX * 0.0052) * 24;
    ctx.lineTo(x, pico);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  if (textura !== 'baixa') {
    ctx.fillStyle = mapa.corMontanhaFrente;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 40; x += 40) {
      const mundoX = x + camX * 0.46;
      const colina = h * 0.69 - Math.abs(Math.sin(mundoX * 0.004 + 1.2)) * 58;
      ctx.lineTo(x, colina);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
}

function desenharNuvem(ctx, x, y, escala, cor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(escala, escala);
  ctx.fillStyle = cor || 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.arc(18, -5, 20, 0, Math.PI * 2);
  ctx.arc(38, 0, 15, 0, Math.PI * 2);
  ctx.arc(18, 6, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function desenharVinhetaCaverna(ctx, meuSx, meuSy, w, h, fatorCaverna) {
  ctx.save();
  const gradEscuro = ctx.createRadialGradient(
    meuSx + 55,
    meuSy - 10,
    90,
    meuSx + 40,
    meuSy - 10,
    Math.max(w, h) * 0.72
  );
  gradEscuro.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradEscuro.addColorStop(0.55, `rgba(5, 5, 8, ${0.16 * fatorCaverna})`);
  gradEscuro.addColorStop(1, `rgba(2, 4, 10, ${0.4 * fatorCaverna})`);
  ctx.fillStyle = gradEscuro;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function desenharFundoTrechosCobertos(ctx, pista, camX, camY, w, h, pxPorMetro, mapa) {
  if (!pista.trechosCobertos) return;

  pista.trechosCobertos.forEach((t) => {
    const sxIni = t.xInicio * pxPorMetro - camX;
    const sxFim = t.xFim * pxPorMetro - camX;
    if (sxFim < -40 || sxIni > w + 40) return;

    const N = Math.max(4, Math.ceil((sxFim - sxIni) / 10));
    const mxs = Array.from({ length: N + 1 }, (_, i) => t.xInicio + ((t.xFim - t.xInicio) * i) / N);
    const sxDe = (mx) => mx * pxPorMetro - camX;
    const yTetoDe = (mx) => pista.alturaNoX(mx) - camY - t.alturaTeto;
    const ySoloDe = (mx) => pista.alturaNoX(mx) - camY + 6;
    const altMont = t.tipo === 'tunel' ? 150 : 250;
    const yTopoMont = (mx) => {
      const u = (mx - t.xInicio) / (t.xFim - t.xInicio);
      return (
        yTetoDe(mx) -
        40 -
        altMont * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.5) +
        Math.sin(mx * 1.7 + t.id) * 5
      );
    };

    ctx.beginPath();
    mxs.forEach((mx, i) => (i ? ctx.lineTo(sxDe(mx), yTetoDe(mx)) : ctx.moveTo(sxDe(mx), yTetoDe(mx))));
    for (let i = N; i >= 0; i -= 1) ctx.lineTo(sxDe(mxs[i]), ySoloDe(mxs[i]));
    ctx.closePath();
    ctx.fillStyle = t.tipo === 'tunel' ? '#0f172a' : mapa.corCaverna || '#1c1917';
    ctx.fill();

    const gi = ctx.createLinearGradient(sxIni, 0, sxFim, 0);
    gi.addColorStop(0, 'rgba(0,0,0,0)');
    gi.addColorStop(0.2, 'rgba(0,0,0,0.5)');
    gi.addColorStop(0.8, 'rgba(0,0,0,0.5)');
    gi.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gi;
    ctx.fill();

    ctx.beginPath();
    mxs.forEach((mx, i) => (i ? ctx.lineTo(sxDe(mx), yTopoMont(mx)) : ctx.moveTo(sxDe(mx), yTopoMont(mx))));
    for (let i = N; i >= 0; i -= 1) ctx.lineTo(sxDe(mxs[i]), yTetoDe(mxs[i]));
    ctx.closePath();
    ctx.fillStyle = t.tipo === 'tunel' ? '#475569' : mapa.corRochaSubsolo || '#292524';
    ctx.fill();
    ctx.strokeStyle = mapa.corSuperficie || '#22c55e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    mxs.forEach((mx, i) => (i ? ctx.lineTo(sxDe(mx), yTopoMont(mx)) : ctx.moveTo(sxDe(mx), yTopoMont(mx))));
    ctx.stroke();
    ctx.strokeStyle = t.tipo === 'tunel' ? '#94a3b8' : '#0c0a09';
    ctx.lineWidth = 4;
    ctx.beginPath();
    mxs.forEach((mx, i) => (i ? ctx.lineTo(sxDe(mx), yTetoDe(mx)) : ctx.moveTo(sxDe(mx), yTetoDe(mx))));
    ctx.stroke();

    if (t.tipo === 'tunel') {
      for (let m = t.xInicio + 10; m < t.xFim - 8; m += 16) {
        const lx = m * pxPorMetro - camX;
        const ly = pista.alturaNoX(m) - camY - t.alturaTeto + 5;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(lx - 6, ly, 12, 4);
        const luz = ctx.createRadialGradient(lx, ly + 4, 2, lx, ly + 28, 42);
        luz.addColorStop(0, 'rgba(254, 240, 138, 0.3)');
        luz.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = luz;
        ctx.beginPath();
        ctx.arc(lx, ly + 28, 42, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (t.estalactites) {
      t.estalactites.forEach((estal) => {
        const ex = estal.x * pxPorMetro - camX;
        const ey = pista.alturaNoX(estal.x) - camY - t.alturaTeto;
        ctx.fillStyle = '#44403c';
        ctx.beginPath();
        ctx.moveTo(ex - 7, ey);
        ctx.lineTo(ex, ey + estal.comprimento);
        ctx.lineTo(ex + 7, ey);
        ctx.closePath();
        ctx.fill();
      });
    }
  });
}

function desenharPortaisTrechosCobertos(ctx, pista, camX, camY, w, h, pxPorMetro, mapa) {
  if (!pista.trechosCobertos) return;

  pista.trechosCobertos.forEach((t) => {
    [t.xInicio, t.xFim].forEach((mxPortal, idx) => {
      const sx = mxPortal * pxPorMetro - camX;
      if (sx < -60 || sx > w + 60) return;
      const ySolo = pista.alturaNoX(mxPortal) - camY;
      const yTeto = ySolo - t.alturaTeto;

      if (t.tipo === 'tunel') {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx - 12, yTeto - 12, 24, 16);
        ctx.fillStyle = '#f59e0b';
        for (let k = 0; k < 3; k += 1) ctx.fillRect(sx - 10 + k * 8, yTeto - 8, 4, 8);
        if (idx === 0) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(sx - 18, yTeto - 36, 36, 16);
          ctx.fillStyle = '#38bdf8';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('TÚNEL', sx, yTeto - 24);
        }
      } else {
        ctx.fillStyle = mapa.corRochaSubsolo || '#292524';
        for (let k = -1; k <= 1; k += 1) {
          ctx.beginPath();
          ctx.moveTo(sx + k * 9 - 5, yTeto - 1);
          ctx.lineTo(sx + k * 9, yTeto + 13 + (k === 0 ? 5 : 0));
          ctx.lineTo(sx + k * 9 + 5, yTeto - 1);
          ctx.closePath();
          ctx.fill();
        }
      }
    });
  });
}

function desenharFarolVeiculo(ctx, sx, sy, angulo, intensidade = 1) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(angulo);

  const grad = ctx.createLinearGradient(18, -4, 195, 10);
  grad.addColorStop(0, `rgba(254, 249, 195, ${0.52 * intensidade})`);
  grad.addColorStop(0.6, `rgba(254, 249, 195, ${0.2 * intensidade})`);
  grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(20, -6);
  ctx.lineTo(195, -46);
  ctx.lineTo(195, 46);
  ctx.lineTo(20, 4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function desenharCachoeirasFundo(ctx, pista, camX, camY, w, pxPorMetro, agoraMs) {
  if (!pista.obstaculos) return;

  pista.obstaculos.forEach((obs) => {
    if (obs.tipo !== 'cachoeira') return;
    const sx = obs.x * pxPorMetro - camX;
    const larguraPx = obs.largura * pxPorMetro;
    if (sx + larguraPx < -40 || sx - larguraPx > w + 40) return;

    const ySolo = pista.alturaNoX(obs.x) - camY;
    const yTopo = ySolo - 195;
    const lw = larguraPx * 0.8;
    const x0 = sx - lw / 2;

    const gRocha = ctx.createLinearGradient(0, yTopo, 0, ySolo);
    gRocha.addColorStop(0, '#334155');
    gRocha.addColorStop(1, '#1e293b');
    ctx.fillStyle = gRocha;
    ctx.beginPath();
    ctx.moveTo(x0 - 22, ySolo + 4);
    const n = 8;
    for (let i = 0; i <= n; i += 1) {
      const px = x0 - 22 + ((lw + 44) * i) / n;
      const ruido = Math.sin(obs.id * 12.9 + i * 2.3) * 9;
      ctx.lineTo(px, yTopo - 6 + ruido + (i === 0 || i === n ? 22 : 0));
    }
    ctx.lineTo(x0 + lw + 22, ySolo + 4);
    ctx.closePath();
    ctx.fill();

    const gh = ctx.createLinearGradient(x0, 0, x0 + lw, 0);
    gh.addColorStop(0, 'rgba(186,230,253,0)');
    gh.addColorStop(0.12, 'rgba(186,230,253,0.55)');
    gh.addColorStop(0.5, 'rgba(224,242,254,0.78)');
    gh.addColorStop(0.88, 'rgba(186,230,253,0.55)');
    gh.addColorStop(1, 'rgba(186,230,253,0)');
    ctx.fillStyle = gh;
    ctx.fillRect(x0, yTopo, lw, ySolo - yTopo);

    const gv = ctx.createLinearGradient(0, yTopo, 0, ySolo);
    gv.addColorStop(0, 'rgba(255,255,255,0.55)');
    gv.addColorStop(0.35, 'rgba(125,211,252,0.12)');
    gv.addColorStop(1, 'rgba(56,189,248,0.3)');
    ctx.fillStyle = gv;
    ctx.fillRect(x0 + lw * 0.04, yTopo, lw * 0.92, ySolo - yTopo);

    const cols = Math.max(10, Math.round(lw / 9));
    ctx.lineCap = 'round';
    for (let i = 0; i < cols; i += 1) {
      const fx = (i + 0.5) / cols;
      const borda = Math.sin(fx * Math.PI);
      const cx = x0 + fx * lw + Math.sin(agoraMs * 0.002 + i * 1.7) * 1.2;
      const vel = 0.32 + ((i * 37) % 7) * 0.05;
      const comp = 40 + ((i * 53) % 5) * 18;
      const ciclo = ySolo - yTopo + comp;
      for (let k = 0; k < 2; k += 1) {
        const pos = (agoraMs * vel + i * 71 + k * ciclo * 0.5) % ciclo;
        const y1 = Math.max(yTopo, yTopo + pos - comp);
        const y2 = Math.min(ySolo - 2, yTopo + pos);
        if (y2 <= y1) continue;
        const gs = ctx.createLinearGradient(0, y1, 0, y2);
        gs.addColorStop(0, 'rgba(255,255,255,0)');
        gs.addColorStop(0.5, `rgba(255,255,255,${0.1 + 0.28 * borda})`);
        gs.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = gs;
        ctx.lineWidth = 2 + ((i * 13) % 3);
        ctx.beginPath();
        ctx.moveTo(cx, y1);
        ctx.lineTo(cx, y2);
        ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
  });
}

function desenharObstaculosSuperficie(ctx, pista, camX, camY, w, pxPorMetro, agoraMs) {
  if (!pista.obstaculos) return;

  pista.obstaculos.forEach((obs) => {
    const sx = obs.x * pxPorMetro - camX;
    if (sx < -160 || sx > w + 160) return;
    const ySolo = pista.alturaNoX(obs.x) - camY;
    const incl = pista.inclinacaoNoX(obs.x);

    if (obs.tipo === 'cachoeira') {
      const lw = obs.largura * pxPorMetro * 0.8;
      for (let k = 0; k < 6; k += 1) {
        const fase = (agoraMs * 0.0006 + k / 6) % 1;
        const mx = sx + Math.sin(k * 2.1 + obs.id) * lw * 0.32;
        const my = ySolo - 4 - fase * 38;
        const r = 18 + fase * 26;
        const gm = ctx.createRadialGradient(mx, my, 1, mx, my, r);
        gm.addColorStop(0, `rgba(240,249,255,${0.32 * (1 - fase)})`);
        gm.addColorStop(1, 'rgba(240,249,255,0)');
        ctx.fillStyle = gm;
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (obs.tipo === 'pedra') {
      ctx.save();
      ctx.translate(sx, ySolo);
      ctx.rotate(incl);

      const r = obs.grande ? 16 : 11;
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(-r * 1.2, 2);
      ctx.lineTo(-r * 0.9, -r * 0.85);
      ctx.lineTo(-r * 0.1, -r * 1.15);
      ctx.lineTo(r * 0.85, -r * 0.75);
      ctx.lineTo(r * 1.15, 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.8);
      ctx.lineTo(-r * 0.1, -r * 1.15);
      ctx.lineTo(r * 0.25, -r * 0.35);
      ctx.lineTo(-r * 0.55, -r * 0.25);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    } else if (obs.tipo === 'tronco') {
      ctx.save();
      ctx.translate(sx, ySolo);
      ctx.rotate(incl);

      const desenharUmTronco = (ox, oy, raio) => {
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.roundRect(ox - raio * 1.4, oy - raio, raio * 2.8, raio * 2, 4);
        ctx.fill();

        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ox - raio, oy - raio * 0.35);
        ctx.lineTo(ox + raio * 0.6, oy - raio * 0.35);
        ctx.moveTo(ox - raio * 0.8, oy + raio * 0.35);
        ctx.lineTo(ox + raio * 0.7, oy + raio * 0.35);
        ctx.stroke();

        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(ox + raio * 1.1, oy, raio * 0.92, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.beginPath();
        ctx.arc(ox + raio * 1.1, oy, raio * 0.48, 0, Math.PI * 2);
        ctx.stroke();
      };

      if (obs.empilhado) {
        desenharUmTronco(-7, -6, 6.5);
        desenharUmTronco(7, -6, 6.5);
        desenharUmTronco(0, -15, 6.5);
      } else {
        desenharUmTronco(0, -7, 7.5);
      }

      ctx.restore();
    }
  });
}

function desenharDecoracaoPista(ctx, pista, camX, camY, w, pxPorMetro, mapa, textura) {
  const inicioM = Math.max(10, Math.floor(camX / pxPorMetro) - 12);
  const fimM = Math.ceil((camX + w) / pxPorMetro) + 12;

  const emTrechoCoberto = (m) =>
    pista.trechosCobertos?.some((t) => m >= t.xInicio - 4 && m <= t.xFim + 4);

  if (textura === 'alta') {
    let ultimoPosteX = null;
    let ultimoPosteY = null;
    for (let m = Math.floor(inicioM / 28) * 28; m <= fimM; m += 28) {
      if (m < 14 || emTrechoCoberto(m)) {
        ultimoPosteX = null;
        continue;
      }
      const sx = m * pxPorMetro - camX;
      const sy = pista.alturaNoX(m) - camY;

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - 62);
      ctx.stroke();

      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy - 56);
      ctx.lineTo(sx + 8, sy - 56);
      ctx.stroke();

      if (ultimoPosteX !== null) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ultimoPosteX, ultimoPosteY - 56);
        ctx.quadraticCurveTo(
          (ultimoPosteX + sx) / 2,
          Math.max(ultimoPosteY, sy) - 42,
          sx,
          sy - 56
        );
        ctx.stroke();
      }
      ultimoPosteX = sx;
      ultimoPosteY = sy;
    }
  }

  for (let m = Math.floor(inicioM / 22) * 22; m <= fimM; m += 22) {
    if (m < 16 || emTrechoCoberto(m)) continue;
    const sx = m * pxPorMetro - camX;
    const sy = pista.alturaNoX(m) - camY;

    if (m % 88 === 0 && textura === 'alta') {
      ctx.fillStyle = mapa.id === 'geleira-alpina' ? '#1e3a8a' : '#991b1b';
      ctx.fillRect(sx - 24, sy - 34, 48, 34);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(sx - 10, sy - 20, 20, 20);
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(sx - 28, sy - 34);
      ctx.lineTo(sx, sy - 52);
      ctx.lineTo(sx + 28, sy - 34);
      ctx.closePath();
      ctx.fill();
    } else if (m % 44 === 0) {
      desenharArvoreEstilizada(ctx, sx, sy, 1, mapa.id);
    } else if (textura === 'alta') {
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 14, sy);
      ctx.lineTo(sx - 14, sy - 14);
      ctx.moveTo(sx + 14, sy);
      ctx.lineTo(sx + 14, sy - 14);
      ctx.moveTo(sx - 18, sy - 10);
      ctx.lineTo(sx + 18, sy - 10);
      ctx.stroke();
    }
  }
}

function desenharArvoreEstilizada(ctx, sx, sy, escala, mapaId) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(escala, escala);

  ctx.fillStyle = '#5c2d16';
  ctx.fillRect(-3, -24, 6, 24);

  ctx.fillStyle =
    mapaId === 'geleira-alpina'
      ? '#0f766e'
      : mapaId === 'deserto-canyon'
        ? '#65a30d'
        : '#15803d';
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(-18, -22);
  ctx.lineTo(18, -22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle =
    mapaId === 'geleira-alpina'
      ? '#e0f2fe'
      : mapaId === 'deserto-canyon'
        ? '#84cc16'
        : '#22c55e';
  ctx.beginPath();
  ctx.moveTo(0, -68);
  ctx.lineTo(-14, -38);
  ctx.lineTo(14, -38);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function desenharTerreno(ctx, pista, camX, camY, w, h, pxPorMetro, mapa, textura) {
  const passoPx = textura === 'baixa' ? 18 : textura === 'media' ? 10 : 6;

  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let sx = 0; sx <= w + passoPx; sx += passoPx) {
    const mx = (sx + camX) / pxPorMetro;
    const sy = pista.alturaNoX(mx) - camY;
    ctx.lineTo(sx, sy);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = mapa.corSolo;
  ctx.fill();

  if (textura !== 'baixa') {
    const inicioM = Math.floor(camX / pxPorMetro);
    const fimM = Math.ceil((camX + w) / pxPorMetro);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    for (let m = inicioM; m <= fimM; m += 7) {
      const sx = m * pxPorMetro - camX;
      const sy = pista.alturaNoX(m) - camY + 24 + ((m * 13) % 38);
      if (sy < h) {
        ctx.beginPath();
        ctx.ellipse(sx, sy, 6 + (m % 4), 4 + (m % 3), 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.beginPath();
  for (let sx = 0; sx <= w + passoPx; sx += passoPx) {
    const mx = (sx + camX) / pxPorMetro;
    const sy = pista.alturaNoX(mx) - camY + 6;
    if (sx === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.lineWidth = textura === 'baixa' ? 4 : 8;
  ctx.strokeStyle = mapa.corEstrada || 'rgba(120, 53, 15, 0.75)';
  ctx.stroke();

  ctx.beginPath();
  for (let sx = 0; sx <= w + passoPx; sx += passoPx) {
    const mx = (sx + camX) / pxPorMetro;
    const sy = pista.alturaNoX(mx) - camY;
    if (sx === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.lineWidth = textura === 'baixa' ? 4 : 7;
  ctx.strokeStyle = mapa.corSuperficie;
  ctx.stroke();
}

function desenharPrimeiroPlano(ctx, w, h, camX, mapa) {
  ctx.fillStyle = mapa.corSuperficie;
  for (let x = -40; x <= w + 60; x += 85) {
    const sx = x - ((camX * 1.45) % 85);
    ctx.beginPath();
    ctx.moveTo(sx, h);
    ctx.lineTo(sx + 6, h - 18);
    ctx.lineTo(sx + 12, h);
    ctx.lineTo(sx + 18, h - 22);
    ctx.lineTo(sx + 24, h);
    ctx.closePath();
    ctx.fill();
  }
}

function desenharMarcosELinhaChegada(ctx, pista, distTotal, camX, camY, w, pxPorMetro) {
  for (let m = 100; m < distTotal; m += 100) {
    const sx = m * pxPorMetro - camX;
    if (sx < -30 || sx > w + 30) continue;
    const sy = pista.alturaNoX(m) - camY;
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx - 2, sy - 34, 4, 34);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sx - 22, sy - 50, 44, 18);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${m}m`, sx, sy - 38);
  }

  const fx = distTotal * pxPorMetro - camX;
  if (fx >= -60 && fx <= w + 60) {
    const fy = pista.alturaNoX(distTotal) - camY;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(fx - 3, fy - 95, 6, 95);

    for (let lin = 0; lin < 3; lin += 1) {
      for (let col = 0; col < 6; col += 1) {
        ctx.fillStyle = (lin + col) % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(fx + 3 + col * 8, fy - 95 + lin * 8, 8, 8);
      }
    }
  }
}

function desenharGalaoCombustivel(ctx, sx, sy) {
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.roundRect(sx - 11, sy - 13, 22, 26, 4);
  ctx.fill();
  ctx.strokeStyle = '#fecaca';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FUEL', sx, sy + 4);
}

function desenharCilindroNitro(ctx, sx, sy) {
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.roundRect(sx - 10, sy - 15, 20, 30, 6);
  ctx.fill();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N2O', sx, sy + 4);
}

// ===========================================================================
// DESENHO REALISTA DOS 4 VEÍCULOS (VALKYRIE, F40, 911 DAKAR E BRONCO RAPTOR)
// ===========================================================================
function desenharVeiculo(
  ctx,
  sx,
  sy,
  angulo,
  carro,
  capotado,
  nitroAtivo,
  textura,
  escala = 1.08,
  compressaoSuspensao = 0
) {
  ctx.save();
  ctx.translate(sx, sy + compressaoSuspensao * 0.45);
  ctx.rotate(angulo);
  ctx.scale(escala, escala);

  const modelo = carro.modeloVisual || 'valkyrie';
  const raioRoda = carro.raioRoda || 9.2;
  const eixoTraseiro = -(carro.distanciaEixos || 33) * 0.5;
  const eixoDianteiro = (carro.distanciaEixos || 33) * 0.5;
  const offsetRodaY = 6 - compressaoSuspensao * 0.45;

  if (nitroAtivo) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(eixoTraseiro - 11, -2);
    ctx.lineTo(eixoTraseiro - 34 - Math.random() * 14, -4);
    ctx.lineTo(eixoTraseiro - 11, -8);
    ctx.closePath();
    ctx.fill();
  }

  if (modelo === 'valkyrie') {
    ctx.fillStyle = capotado ? '#ef4444' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -14, 4.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-27, 3);
    ctx.lineTo(-14, -2);
    ctx.lineTo(13, -2);
    ctx.lineTo(29, 4);
    ctx.lineTo(29, 6);
    ctx.lineTo(-27, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = carro.corPrimaria;
    ctx.beginPath();
    ctx.moveTo(-27, 2);
    ctx.lineTo(-23, -8);
    ctx.lineTo(-8, -15);
    ctx.quadraticCurveTo(3, -18, 12, -10);
    ctx.lineTo(29, 1);
    ctx.lineTo(29, 4);
    ctx.lineTo(12, -1);
    ctx.lineTo(-12, -1);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = carro.corSecundaria;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(27, 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.moveTo(-8, -13);
    ctx.quadraticCurveTo(2, -17, 11, -10);
    ctx.lineTo(-4, -9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-23, -15, 3, 8);
    ctx.fillStyle = carro.corPrimaria;
    ctx.fillRect(-29, -17, 12, 3);

    ctx.fillStyle = '#ecfccb';
    ctx.fillRect(23, -2, 5, 2.2);
  } else if (modelo === 'f40') {
    ctx.fillStyle = capotado ? '#ef4444' : '#facc15';
    ctx.beginPath();
    ctx.arc(-1, -15, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = carro.corPrimaria;
    ctx.beginPath();
    ctx.moveTo(-27, 3);
    ctx.lineTo(-27, -18);
    ctx.lineTo(-22, -18);
    ctx.lineTo(-20, -10);
    ctx.lineTo(-9, -17);
    ctx.lineTo(5, -17);
    ctx.lineTo(15, -8);
    ctx.lineTo(28, -3);
    ctx.lineTo(28, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = carro.corPrimaria;
    ctx.fillRect(-29, -20, 11, 3);

    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.lineTo(4, -7);
    ctx.lineTo(4, -2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-8, -15);
    ctx.lineTo(4, -15);
    ctx.lineTo(12, -8);
    ctx.lineTo(-10, -8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(24, -4, 4, 3);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(21, 3, 8, 2);
  } else if (modelo === 'dakar') {
    ctx.fillStyle = capotado ? '#ef4444' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(-1, -16, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = carro.corPrimaria;
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.lineTo(-25, -8);
    ctx.quadraticCurveTo(-15, -19, -2, -19);
    ctx.quadraticCurveTo(8, -19, 14, -10);
    ctx.quadraticCurveTo(24, -9, 27, -2);
    ctx.lineTo(26, 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = carro.corSecundaria;
    ctx.fillRect(-25, -4, 51, 6);
    ctx.fillStyle = carro.corDetalhes || '#ef4444';
    ctx.fillRect(-25, -5.5, 51, 2);

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-12, -11);
    ctx.quadraticCurveTo(-2, -17, 10, -10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-10, -22, 16, 3);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(5, -23, 3, 3);

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(23, -5, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = capotado ? '#ef4444' : '#fde047';
    ctx.beginPath();
    ctx.arc(1, -18, 4.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-26, -9, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = carro.corPrimaria;
    ctx.beginPath();
    ctx.roundRect(-23, -13, 49, 13, 3);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-19, -23, 27, 11, 3);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(-16, -21, 10, 7);
    ctx.fillRect(-3, -21, 9, 7);
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(6, -25, 4, 3);
    ctx.fillRect(24, -10, 3, 5);

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(eixoTraseiro, 3, raioRoda + 2.5, Math.PI, 0);
    ctx.arc(eixoDianteiro, 3, raioRoda + 2.5, Math.PI, 0);
    ctx.fill();
  }

  [eixoTraseiro, eixoDianteiro].forEach((rx) => {
    ctx.strokeStyle = modelo === 'bronco' || modelo === 'dakar' ? '#f59e0b' : '#64748b';
    ctx.lineWidth = modelo === 'bronco' ? 3 : 2.2;
    ctx.beginPath();
    ctx.moveTo(rx * 0.9, -2);
    ctx.lineTo(rx, offsetRodaY);
    ctx.stroke();

    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(rx, offsetRodaY, raioRoda, 0, Math.PI * 2);
    ctx.fill();

    if (textura !== 'baixa') {
      ctx.fillStyle = modelo === 'bronco' ? '#475569' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(rx, offsetRodaY, raioRoda * 0.52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = carro.corPrimaria;
      ctx.beginPath();
      ctx.arc(rx, offsetRodaY, raioRoda * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.restore();
}

function desenharClima(ctx, w, h, agoraMs, clima) {
  ctx.strokeStyle = clima === 'neve' ? 'rgba(255,255,255,0.65)' : 'rgba(148,163,184,0.45)';
  ctx.lineWidth = clima === 'neve' ? 2 : 1.2;
  ctx.beginPath();
  for (let i = 0; i < 36; i += 1) {
    const x = ((i * 97 + agoraMs * 0.25) % (w + 40)) - 20;
    const y = ((i * 61 + agoraMs * (clima === 'neve' ? 0.14 : 0.55)) % (h + 20)) - 10;
    ctx.moveTo(x, y);
    ctx.lineTo(x - (clima === 'neve' ? 2 : 6), y + (clima === 'neve' ? 3 : 12));
  }
  ctx.stroke();
}
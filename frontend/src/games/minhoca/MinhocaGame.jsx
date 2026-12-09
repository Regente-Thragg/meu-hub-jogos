import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Users,
  Heart,
  Eye,
  Sparkles,
  Play,
  Medal,
  Skull,
  Zap,
  CheckCircle2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

// =====================================================================
// CONFIGURAÇÕES DA ARENA E JOGABILIDADE
// =====================================================================
const ARENA_TAMANHO = 2400; // Campo de batalha quadrado grande (2400x2400)
const ARENA_RAIO_BORDA = 150; // Bordas redondas do campo (assim como nos cards)
const VIDAS_INICIAIS = 5;
const COMPRIMENTO_INICIAL = 18; // Quantidade inicial de pontos na trilha
const ESPACAMENTO_PONTOS = 8; // Distância fixa entre cada nó da trilha
const VELOCIDADE_BASE = 230; // Unidades/segundo
const VELOCIDADE_TURBO = 375; // Unidades/segundo ao segurar clique/toque/espaço
const VELOCIDADE_GIRO = 5.4; // Radianos/segundo (curva suave no mouse/trackpad/touch)
const QTD_ORBES_ARENA = 160; // Comidas espalhadas pela arena
const BONUS_ABATE = 3; // Pontos ganhos ao devorar alguém...
const FRACAO_PONTOS_DEVORADOS = 0.5; // ...mais metade dos pontos que a vítima tinha
const PESCOCO_SEGMENTOS = 4; // Os primeiros segmentos atrás da cabeça contam como 'cabeça' (confronto frontal)

// =====================================================================
// AS 16 FRUTAS (CORES E TEXTURAS DO CORPO E DO CAMINHO)
// =====================================================================
export const FRUTAS_MINHOCA = [
  {
    id: 'melancia',
    nome: 'Melancia',
    emoji: '🍉',
    borda: '#15803d',
    meio: '#22c55e',
    centro: '#ef4444',
    detalhe: '#0f172a',
    padrao: 'sementes',
  },
  {
    id: 'uva',
    nome: 'Uva',
    emoji: '🍇',
    borda: '#4c1d95',
    meio: '#7e22ce',
    centro: '#a855f7',
    detalhe: '#e9d5ff',
    padrao: 'bolinhas',
  },
  {
    id: 'morango',
    nome: 'Morango',
    emoji: '🍓',
    borda: '#9f1239',
    meio: '#e11d48',
    centro: '#fb7185',
    detalhe: '#fde047',
    padrao: 'sementes',
  },
  {
    id: 'banana',
    nome: 'Banana',
    emoji: '🍌',
    borda: '#ca8a04',
    meio: '#facc15',
    centro: '#fef9c3',
    detalhe: '#a16207',
    padrao: 'listras',
  },
  {
    id: 'laranja',
    nome: 'Laranja',
    emoji: '🍊',
    borda: '#c2410c',
    meio: '#f97316',
    centro: '#fdba74',
    detalhe: '#fff7ed',
    padrao: 'gomos',
  },
  {
    id: 'abacaxi',
    nome: 'Abacaxi',
    emoji: '🍍',
    borda: '#b45309',
    meio: '#eab308',
    centro: '#fde047',
    detalhe: '#78350f',
    padrao: 'escamas',
  },
  {
    id: 'kiwi',
    nome: 'Kiwi',
    emoji: '🥝',
    borda: '#713f12',
    meio: '#65a30d',
    centro: '#bef264',
    detalhe: '#0f172a',
    padrao: 'kiwi',
  },
  {
    id: 'limao',
    nome: 'Limão',
    emoji: '🍋',
    borda: '#166534',
    meio: '#4ade80',
    centro: '#d9f99d',
    detalhe: '#f7fee7',
    padrao: 'gomos',
  },
  {
    id: 'mirtilo',
    nome: 'Mirtilo',
    emoji: '🫐',
    borda: '#1e3a8a',
    meio: '#2563eb',
    centro: '#60a5fa',
    detalhe: '#dbeafe',
    padrao: 'bolinhas',
  },
  {
    id: 'maca_verde',
    nome: 'Maçã Verde',
    emoji: '🍏',
    borda: '#047857',
    meio: '#10b981',
    centro: '#d1fae5',
    detalhe: '#78350f',
    padrao: 'sementes',
  },
  {
    id: 'pessego',
    nome: 'Pêssego',
    emoji: '🍑',
    borda: '#be123c',
    meio: '#fb7185',
    centro: '#fed7aa',
    detalhe: '#fff1f2',
    padrao: 'listras',
  },
  {
    id: 'pitaya',
    nome: 'Pitaya',
    emoji: '🐉',
    borda: '#be185d',
    meio: '#ec4899',
    centro: '#f8fafc',
    detalhe: '#0f172a',
    padrao: 'sementes',
  },
  {
    id: 'coco',
    nome: 'Coco',
    emoji: '🥥',
    borda: '#451a03',
    meio: '#78350f',
    centro: '#ffffff',
    detalhe: '#cbd5e1',
    padrao: 'aneis',
  },
  {
    id: 'cereja',
    nome: 'Cereja',
    emoji: '🍒',
    borda: '#881337',
    meio: '#be123c',
    centro: '#f43f5e',
    detalhe: '#fecdd3',
    padrao: 'bolinhas',
  },
  {
    id: 'manga',
    nome: 'Manga',
    emoji: '🥭',
    borda: '#b91c1c',
    meio: '#f97316',
    centro: '#facc15',
    detalhe: '#fef08a',
    padrao: 'listras',
  },
  {
    id: 'maracuja',
    nome: 'Maracujá',
    emoji: '🟡',
    borda: '#a16207',
    meio: '#eab308',
    centro: '#f59e0b',
    detalhe: '#1c1917',
    padrao: 'sementes',
  },
];

const MAPA_FRUTAS = Object.fromEntries(FRUTAS_MINHOCA.map((f) => [f.id, f]));

function obterFruta(frutaId) {
  return MAPA_FRUTAS[frutaId] || FRUTAS_MINHOCA[0];
}

function formatarTagPlayer(indice) {
  return `Player${String(indice).padStart(2, '0')}`;
}

function calcularRaioMinhoca(pontos) {
  return Math.min(34, 15 + Math.sqrt(Math.max(0, pontos)) * 0.65);
}

function pontoSeguroSpawn(indice = 0) {
  const margem = 340;
  const angulo = (indice * (Math.PI * 2)) / 8 + Math.random() * 0.5;
  const raio = ARENA_TAMANHO * 0.3;
  const cx = ARENA_TAMANHO / 2 + Math.cos(angulo) * raio;
  const cy = ARENA_TAMANHO / 2 + Math.sin(angulo) * raio;
  return {
    x: Math.max(margem, Math.min(ARENA_TAMANHO - margem, cx)),
    y: Math.max(margem, Math.min(ARENA_TAMANHO - margem, cy)),
    angulo: angulo + Math.PI,
  };
}

function criarTrilhaInicial(x, y, angulo, qtd = COMPRIMENTO_INICIAL) {
  const trilha = [];
  for (let i = 0; i < qtd; i++) {
    trilha.push({
      x: x - Math.cos(angulo) * i * ESPACAMENTO_PONTOS,
      y: y - Math.sin(angulo) * i * ESPACAMENTO_PONTOS,
    });
  }
  return trilha;
}

function estaForaArenaArredondada(x, y, raioObjeto) {
  const min = raioObjeto + 10;
  const max = ARENA_TAMANHO - raioObjeto - 10;
  if (x < min || x > max || y < min || y > max) return true;

  // Verifica os 4 cantos arredondados
  const rCanto = ARENA_RAIO_BORDA;
  const limiteInterno = rCanto - raioObjeto - 8;
  if (limiteInterno <= 0) return false;

  const cantos = [
    { cx: rCanto, cy: rCanto, cond: x < rCanto && y < rCanto },
    { cx: ARENA_TAMANHO - rCanto, cy: rCanto, cond: x > ARENA_TAMANHO - rCanto && y < rCanto },
    { cx: rCanto, cy: ARENA_TAMANHO - rCanto, cond: x < rCanto && y > ARENA_TAMANHO - rCanto },
    {
      cx: ARENA_TAMANHO - rCanto,
      cy: ARENA_TAMANHO - rCanto,
      cond: x > ARENA_TAMANHO - rCanto && y > ARENA_TAMANHO - rCanto,
    },
  ];

  for (const c of cantos) {
    if (c.cond) {
      const dist = Math.hypot(x - c.cx, y - c.cy);
      if (dist > limiteInterno) return true;
    }
  }
  return false;
}

function desenharRetanguloArredondado(ctx, x, y, w, h, r) {
  const raio = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + raio, y);
  ctx.arcTo(x + w, y, x + w, y + h, raio);
  ctx.arcTo(x + w, y + h, x, y + h, raio);
  ctx.arcTo(x, y + h, x, y, raio);
  ctx.arcTo(x, y, x + w, y, raio);
  ctx.closePath();
}

function gerarOrbeAleatorio(id) {
  const fruta = FRUTAS_MINHOCA[Math.floor(Math.random() * FRUTAS_MINHOCA.length)];
  const margem = 170;
  return {
    id,
    x: margem + Math.random() * (ARENA_TAMANHO - margem * 2),
    y: margem + Math.random() * (ARENA_TAMANHO - margem * 2),
    valor: Math.random() < 0.2 ? 3 : 1,
    cor: fruta.centro,
    borda: fruta.borda,
    emoji: fruta.emoji,
  };
}

// =====================================================================
// DESENHO DO CORPO E DO CAMINHO COM A TEXTURA DA FRUTA ESCOLHIDA
// =====================================================================
function desenharMinhocaECaminhoFruta(ctx, cobra, fruta, agoraMs) {
  const trilha = cobra.trilha;
  if (!trilha || trilha.length < 2) return;

  const raio = calcularRaioMinhoca(cobra.pontos || 0);
  const largura = raio * 2;
  const invulneravel = cobra.invulneravelAte && cobra.invulneravelAte > agoraMs;

  ctx.save();
  if (invulneravel) {
    ctx.globalAlpha = 0.45 + 0.45 * Math.sin(agoraMs / 75);
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Helper para traçar a polilinha completa da cauda até a cabeça (caminho + corpo contínuo)
  const tracarCaminhoCompleto = () => {
    ctx.beginPath();
    ctx.moveTo(trilha[trilha.length - 1].x, trilha[trilha.length - 1].y);
    for (let i = trilha.length - 2; i >= 0; i--) {
      ctx.lineTo(trilha[i].x, trilha[i].y);
    }
  };

  // Aura brilhante quando o Turbo está ativo
  if (cobra.turbo) {
    ctx.save();
    tracarCaminhoCompleto();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = largura + 12;
    ctx.stroke();
    ctx.restore();
  }

  // 1. Sombra suave sob a minhoca e seu caminho
  ctx.save();
  ctx.translate(0, 5);
  tracarCaminhoCompleto();
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.lineWidth = largura + 3;
  ctx.stroke();
  ctx.restore();

  // 2. Borda externa da fruta (ex: casca verde da melancia)
  tracarCaminhoCompleto();
  ctx.strokeStyle = fruta.borda;
  ctx.lineWidth = largura;
  ctx.stroke();

  // 3. Camada intermediária da fruta (ex: entrecasca verde-clara)
  tracarCaminhoCompleto();
  ctx.strokeStyle = fruta.meio;
  ctx.lineWidth = largura * 0.78;
  ctx.stroke();

  // 4. Centro da fruta (ex: polpa vermelha da melancia)
  tracarCaminhoCompleto();
  ctx.strokeStyle = fruta.centro;
  ctx.lineWidth = largura * 0.6;
  ctx.stroke();

  // 5. Detalhes característicos da fruta ao longo de toda a extensão
  for (let i = trilha.length - 2; i >= 1; i -= 2) {
    const p = trilha[i];
    const pAnt = trilha[i - 1];
    const ang = Math.atan2(pAnt.y - p.y, pAnt.x - p.x);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);

    if (fruta.padrao === 'sementes') {
      // Sementes distribuídas no centro (Melancia, Morango, Pitaya, Maçã Verde, Maracujá)
      ctx.fillStyle = fruta.detalhe;
      const offsetLateral = (i % 4 === 0 ? 1 : -1) * (raio * 0.24);
      ctx.beginPath();
      ctx.ellipse(0, offsetLateral, raio * 0.14, raio * 0.08, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (fruta.padrao === 'kiwi') {
      // Anel claro e sementes radiais do Kiwi
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(0, 0, raio * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fruta.detalhe;
      ctx.beginPath();
      ctx.arc(0, raio * 0.36, raio * 0.09, 0, Math.PI * 2);
      ctx.arc(0, -raio * 0.36, raio * 0.09, 0, Math.PI * 2);
      ctx.fill();
    } else if (fruta.padrao === 'gomos') {
      // Divisórias de gomos cítricos (Laranja, Limão)
      ctx.strokeStyle = fruta.detalhe;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -raio * 0.55);
      ctx.lineTo(0, raio * 0.55);
      ctx.stroke();
    } else if (fruta.padrao === 'bolinhas') {
      // Bagos / bolinhas internas (Uva, Mirtilo, Cereja)
      ctx.fillStyle = fruta.detalhe;
      ctx.beginPath();
      ctx.arc(0, (i % 4 === 0 ? 1 : -1) * raio * 0.22, raio * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (fruta.padrao === 'escamas') {
      // Textura cruzada do Abacaxi
      ctx.strokeStyle = fruta.detalhe;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-raio * 0.25, -raio * 0.25);
      ctx.lineTo(raio * 0.25, raio * 0.25);
      ctx.moveTo(-raio * 0.25, raio * 0.25);
      ctx.lineTo(raio * 0.25, -raio * 0.25);
      ctx.stroke();
    } else if (fruta.padrao === 'aneis') {
      // Anel interno (Coco)
      ctx.strokeStyle = fruta.detalhe;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, raio * 0.34, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Listras suaves (Banana, Pêssego, Manga)
      ctx.strokeStyle = fruta.detalhe;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-raio * 0.2, 0);
      ctx.lineTo(raio * 0.2, 0);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 6. Cabeça expressiva com olhos e identificação Player00, Player01...
  const cabeca = trilha[0];
  const angCabeca = cobra.angulo || 0;

  ctx.save();
  ctx.translate(cabeca.x, cabeca.y);
  ctx.rotate(angCabeca);

  // Contorno da cabeça
  ctx.fillStyle = fruta.borda;
  ctx.beginPath();
  ctx.arc(0, 0, raio * 1.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fruta.centro;
  ctx.beginPath();
  ctx.arc(0, 0, raio * 0.82, 0, Math.PI * 2);
  ctx.fill();

  // Olhos
  const olhoX = raio * 0.38;
  const olhoY = raio * 0.44;
  const raioOlho = Math.max(3.5, raio * 0.24);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(olhoX, -olhoY, raioOlho, 0, Math.PI * 2);
  ctx.arc(olhoX, olhoY, raioOlho, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(olhoX + raioOlho * 0.3, -olhoY, raioOlho * 0.55, 0, Math.PI * 2);
  ctx.arc(olhoX + raioOlho * 0.3, olhoY, raioOlho * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 7. Plaquinha com o nome (Player00, Player01...) acima da cabeça
  ctx.save();
  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  const textoTag = `${fruta.emoji} ${cobra.tag}`;
  const larguraTag = ctx.measureText(textoTag).width + 16;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  desenharRetanguloArredondado(
    ctx,
    cabeca.x - larguraTag / 2,
    cabeca.y - raio - 30,
    larguraTag,
    20,
    8
  );
  ctx.fill();

  ctx.strokeStyle = fruta.meio;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.fillText(textoTag, cabeca.x, cabeca.y - raio - 16);
  ctx.restore();

  ctx.restore();
}

export default function MinhocaGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('ESCOLHENDO_FRUTA'); // 'ESCOLHENDO_FRUTA' | 'JOGANDO' | 'FINALIZADO'
  const [jogadores, setJogadores] = useState([]); // [{ id, tag, frutaId, vidas, pontos, abates, ativoNaPartida, eliminadoOrdem }]
  const [orbes, setOrbes] = useState([]);
  const [vencedorInfo, setVencedorInfo] = useState(null); // { id, tag, frutaId, abates }
  const [placar, setPlacar] = useState({}); // { [tag]: vitorias }
  const [avisoLocal, setAvisoLocal] = useState('');
  const [mudo, setMudo] = useState(() => estaMudo());
  const [turboAtivoUI, setTurboAtivoUI] = useState(false);

  // Feedback animado ao devorar alguém ou ser devorado
  const [bannerCombate, setBannerCombate] = useState(null); // { tipo: 'devorou' | 'devorado', texto, key }

  // Câmera no modo espectador
  const [espectadorAlvoId, setEspectadorAlvoId] = useState(null);

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;
  const totalParticipantes = Math.max(totalJogadores, jogadores.length);

  // Refs de alta frequência para 60 FPS sem re-renderizar o React a cada frame
  const canvasRef = useRef(null);
  const cobrasRef = useRef({}); // { [id]: { id, tag, frutaId, vidas, pontos, abates, ativoNaPartida, angulo, anguloAlvo, trilha, invulneravelAte, turbo } }
  const orbesRef = useRef([]);
  const particulasRef = useRef([]);
  const ondasChoqueRef = useRef([]);
  const anguloAlvoLocalRef = useRef(0);
  const turboLocalRef = useRef(false);
  const ultimoSomTurboRef = useRef(0);
  const ultimoEnvioRedeRef = useRef(0);
  const cooldownColisaoRef = useRef(0);
  const participantesAnterioresRef = useRef(0);
  const faseRef = useRef(fase);
  faseRef.current = fase;

  // Trilha sonora própria da Batalha das Minhocas Frutíferas
  useEffect(() => {
    iniciarTrilha('minhoca');
    return () => pararTrilha();
  }, []);

  // Som discreto quando um novo jogador entra na sala
  useEffect(() => {
    if (
      participantesAnterioresRef.current > 0 &&
      totalParticipantes > participantesAnterioresRef.current
    ) {
      tocarSom('entrada');
    }
    participantesAnterioresRef.current = totalParticipantes;
  }, [totalParticipantes]);

  const handleAlternarSom = () => {
    const novoEstadoMudo = alternarMudo();
    setMudo(novoEstadoMudo);
    if (!novoEstadoMudo) {
      iniciarTrilha('minhoca');
      tocarSom('clique');
    }
  };

  const ativarTurboLocal = () => {
    if (!turboLocalRef.current) {
      turboLocalRef.current = true;
      setTurboAtivoUI(true);
      const minha = cobrasRef.current[socket?.id];
      const agora = Date.now();
      if (
        faseRef.current === 'JOGANDO' &&
        minha &&
        minha.ativoNaPartida &&
        minha.vidas > 0 &&
        (minha.pontos || 0) > 4 &&
        agora - ultimoSomTurboRef.current > 450
      ) {
        ultimoSomTurboRef.current = agora;
        tocarSom('peca-mover');
      }
    }
  };

  const desativarTurboLocal = () => {
    if (turboLocalRef.current) {
      turboLocalRef.current = false;
      setTurboAtivoUI(false);
    }
  };

  const dispararAnimacaoCombate = (tipo, texto) => {
    setBannerCombate({ tipo, texto, key: Date.now() + Math.random() });
    setTimeout(() => {
      setBannerCombate((atual) => (atual && atual.texto === texto ? null : atual));
    }, 2400);
  };

  const criarExplosaoParticulas = (x, y, frutaId, quantidade = 26) => {
    const fruta = obterFruta(frutaId);
    const cores = [fruta.borda, fruta.meio, fruta.centro, '#fde047'];
    for (let i = 0; i < quantidade; i++) {
      const ang = (Math.PI * 2 * i) / quantidade + Math.random() * 0.3;
      const vel = 70 + Math.random() * 210;
      particulasRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * vel,
        vy: Math.sin(ang) * vel,
        raio: 4 + Math.random() * 6,
        cor: cores[i % cores.length],
        vida: 0.65 + Math.random() * 0.35,
        vidaMax: 1,
      });
    }
    ondasChoqueRef.current.push({
      x,
      y,
      raio: 16,
      raioMax: 135,
      cor: fruta.centro,
      vida: 0.55,
    });
  };

  const aplicarEstadoServidor = (dados) => {
    if (!dados) return;

    if (dados.fase) {
      setFase((faseAnterior) => {
        if (dados.fase !== faseAnterior) {
          if (dados.fase === 'JOGANDO' && faseAnterior === 'ESCOLHENDO_FRUTA') {
            tocarSom('inicio-partida');
          } else if (dados.fase === 'FINALIZADO' && dados.vencedorInfo) {
            tocarSom(dados.vencedorInfo.id === socket?.id ? 'vitoria' : 'derrota');
          }
        }
        return dados.fase;
      });
    }

    if (Array.isArray(dados.jogadores)) {
      setJogadores(dados.jogadores);

      // Sincroniza estruturas no ref do canvas
      const mapaAtual = { ...cobrasRef.current };
      const idsAtivos = new Set(dados.jogadores.map((j) => j.id));

      dados.jogadores.forEach((j, idx) => {
        const existente = mapaAtual[j.id];
        if (!existente) {
          const spawn = pontoSeguroSpawn(idx);
          mapaAtual[j.id] = {
            id: j.id,
            tag: j.tag || formatarTagPlayer(idx),
            frutaId: j.frutaId || FRUTAS_MINHOCA[idx % FRUTAS_MINHOCA.length].id,
            vidas: typeof j.vidas === 'number' ? j.vidas : VIDAS_INICIAIS,
            pontos: j.pontos || 0,
            abates: j.abates || 0,
            ativoNaPartida: j.ativoNaPartida !== false,
            ausente: Boolean(j.ausente),
            eliminadoOrdem: j.eliminadoOrdem ?? null,
            angulo: spawn.angulo,
            anguloAlvo: spawn.angulo,
            trilha: criarTrilhaInicial(spawn.x, spawn.y, spawn.angulo, COMPRIMENTO_INICIAL),
            invulneravelAte: Date.now() + 2200,
            turbo: false,
          };
          if (j.id === socket?.id) {
            anguloAlvoLocalRef.current = spawn.angulo;
          }
        } else {
          existente.tag = j.tag || existente.tag;
          if (j.frutaId) existente.frutaId = j.frutaId;
          if (typeof j.vidas === 'number') existente.vidas = j.vidas;
          if (typeof j.pontos === 'number') existente.pontos = j.pontos;
          if (typeof j.abates === 'number') existente.abates = j.abates;
          if (typeof j.ativoNaPartida === 'boolean') existente.ativoNaPartida = j.ativoNaPartida;
          existente.eliminadoOrdem = j.eliminadoOrdem ?? existente.eliminadoOrdem;
          existente.ausente = Boolean(j.ausente);

          if (Array.isArray(j.trilha) && j.trilha.length > 0 && j.id !== socket?.id) {
            existente.trilha = j.trilha;
            existente.angulo = j.angulo ?? existente.angulo;
          }
        }
      });

      for (const id of Object.keys(mapaAtual)) {
        if (!idsAtivos.has(id)) delete mapaAtual[id];
      }
      cobrasRef.current = mapaAtual;
    }

    if (Array.isArray(dados.orbes)) {
      setOrbes(dados.orbes);
      orbesRef.current = dados.orbes;
    }

    if (dados.vencedorInfo !== undefined) setVencedorInfo(dados.vencedorInfo);
    if (dados.placar) setPlacar(dados.placar);
    setAvisoLocal('');
  };

  useEffect(() => {
    if (!socket) return;

    const aoAtualizarJogo = (dados) => aplicarEstadoServidor(dados);
    const aoEstadoMinhoca = (dados) => aplicarEstadoServidor(dados);

    // Recebe movimento de alta frequência dos outros jogadores
    const aoMovimentoRemoto = (payload) => {
      if (!payload || payload.id === socket.id) return;
      const cobra = cobrasRef.current[payload.id];
      if (!cobra) return;
      if (Array.isArray(payload.trilha) && payload.trilha.length > 0) {
        cobra.trilha = payload.trilha;
      }
      if (typeof payload.angulo === 'number') cobra.angulo = payload.angulo;
      if (typeof payload.pontos === 'number') cobra.pontos = payload.pontos;
      if (typeof payload.invulneravelAte === 'number') {
        cobra.invulneravelAte = payload.invulneravelAte;
      }
      cobra.turbo = Boolean(payload.turbo);
    };

    // Recebe evento de combate (alguém devorou alguém ou perdeu vida)
    const aoEventoCombate = (evento) => {
      if (!evento) return;
      if (typeof evento.x === 'number' && typeof evento.y === 'number') {
        criarExplosaoParticulas(evento.x, evento.y, evento.vitimaFrutaId, 30);
      }

      if (evento.vitimaId === socket.id) {
        tocarSom(evento.vidasRestantes > 0 ? 'erro' : 'alerta');
        const msg =
          evento.vidasRestantes > 0
            ? `Você foi devorado${evento.predadorTag ? ` por ${evento.predadorTag}` : ''}! Restam ${evento.vidasRestantes} ${evento.vidasRestantes === 1 ? 'vida' : 'vidas'}.`
            : `Você perdeu todas as 5 vidas${evento.predadorTag ? ` para ${evento.predadorTag}` : ''}! Agora você é Espectador.`;
        dispararAnimacaoCombate('devorado', msg);
      } else if (evento.predadorId === socket.id) {
        tocarSom('acerto', { combo: 6 });
        const ganho = BONUS_ABATE + Math.floor((evento.pontosVitima || 0) * FRACAO_PONTOS_DEVORADOS);
        const minha = cobrasRef.current[socket.id];
        if (minha) minha.pontos = (minha.pontos || 0) + ganho;
        dispararAnimacaoCombate(
          'devorou',
          `Você devorou ${evento.vitimaTag}! (+1 abate, +${ganho} pontos e cresceu!)`
        );
      } else if (evento.vidasRestantes === 0) {
        tocarSom('alerta');
      }
    };

    // Orbe comido e reposto na arena
    const aoOrbeAtualizado = ({ orbeRemovidoId, novoOrbe }) => {
      if (!orbeRemovidoId) return;
      const atualizados = orbesRef.current.filter((o) => o.id !== orbeRemovidoId);
      if (novoOrbe) atualizados.push(novoOrbe);
      orbesRef.current = atualizados;
      setOrbes(atualizados);
    };

    // Alguém ocultou/mostrou a aba: a minhoca dele vira "fantasma" (inofensiva) enquanto estiver fora da tela
    const aoAusencia = ({ id, ausente }) => {
      const cobra = cobrasRef.current[id];
      if (cobra) cobra.ausente = Boolean(ausente);
    };

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-minhoca', aoEstadoMinhoca);
    socket.on('minhoca-ausencia', aoAusencia);
    socket.on('minhoca-movimento', aoMovimentoRemoto);
    socket.on('minhoca-evento-combate', aoEventoCombate);
    socket.on('minhoca-orbe-atualizado', aoOrbeAtualizado);

    socket.emit('sincronizar-minhoca', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-minhoca', aoEstadoMinhoca);
      socket.off('minhoca-ausencia', aoAusencia);
      socket.off('minhoca-movimento', aoMovimentoRemoto);
      socket.off('minhoca-evento-combate', aoEventoCombate);
      socket.off('minhoca-orbe-atualizado', aoOrbeAtualizado);
    };
  }, [socket, codigoSala]);

  // =====================================================================
  // LOOP PRINCIPAL DO CANVAS (60 FPS): MOVIMENTO, COLISÃO E RENDERIZAÇÃO
  // =====================================================================
  useEffect(() => {
    if (fase !== 'JOGANDO' && fase !== 'FINALIZADO') return;

    let animFrameId;
    let ultimoTs = performance.now();

    const loop = (agoraPerf) => {
      const dt = Math.min(0.05, (agoraPerf - ultimoTs) / 1000);
      ultimoTs = agoraPerf;
      const agoraMs = Date.now();

      const minhaCobra = cobrasRef.current[socket?.id];
      const estouVivo =
        faseRef.current === 'JOGANDO' &&
        minhaCobra &&
        minhaCobra.ativoNaPartida &&
        minhaCobra.vidas > 0;

      // 1. Atualiza movimento local da minha minhoca
      if (estouVivo && minhaCobra.trilha?.length > 0) {
        const alvo = anguloAlvoLocalRef.current;
        let diff = alvo - minhaCobra.angulo;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const maxGiro = VELOCIDADE_GIRO * dt;
        if (Math.abs(diff) <= maxGiro) {
          minhaCobra.angulo = alvo;
        } else {
          minhaCobra.angulo += Math.sign(diff) * maxGiro;
        }

        const usandoTurbo = turboLocalRef.current && minhaCobra.pontos > 4;
        minhaCobra.turbo = usandoTurbo;
        if (usandoTurbo) {
          minhaCobra.pontos = Math.max(0, minhaCobra.pontos - 2.2 * dt);
        }

        const velocidade = usandoTurbo ? VELOCIDADE_TURBO : VELOCIDADE_BASE;
        const cabeca = minhaCobra.trilha[0];
        const nx = cabeca.x + Math.cos(minhaCobra.angulo) * velocidade * dt;
        const ny = cabeca.y + Math.sin(minhaCobra.angulo) * velocidade * dt;

        const novoInicio = { x: nx, y: ny };
        const novaTrilha = [novoInicio];

        const tamanhoDesejado =
          COMPRIMENTO_INICIAL + Math.floor((minhaCobra.pontos || 0) * 1.15);

        let anterior = novoInicio;
        for (let i = 0; i < minhaCobra.trilha.length && novaTrilha.length < tamanhoDesejado; i++) {
          const seg = minhaCobra.trilha[i];
          const dx = seg.x - anterior.x;
          const dy = seg.y - anterior.y;
          const dist = Math.hypot(dx, dy);
          if (dist >= ESPACAMENTO_PONTOS) {
            const angSeg = Math.atan2(dy, dx);
            const pontoAjustado = {
              x: anterior.x + Math.cos(angSeg) * ESPACAMENTO_PONTOS,
              y: anterior.y + Math.sin(angSeg) * ESPACAMENTO_PONTOS,
            };
            novaTrilha.push(pontoAjustado);
            anterior = pontoAjustado;
          }
        }
        minhaCobra.trilha = novaTrilha;

        const meuRaio = calcularRaioMinhoca(minhaCobra.pontos || 0);

        // 2. Verifica se comeu alguma frutinha/orbe na arena
        for (let i = 0; i < orbesRef.current.length; i++) {
          const orbe = orbesRef.current[i];
          const distOrbe = Math.hypot(nx - orbe.x, ny - orbe.y);
          if (distOrbe <= meuRaio + 14) {
            const ganhoOrbe = orbe.valor || 1;
            minhaCobra.pontos = (minhaCobra.pontos || 0) + ganhoOrbe;
            tocarSom('acerto', { combo: ganhoOrbe > 1 ? 4 : 1 });

            const reposicao = gerarOrbeAleatorio(`orbe-${Date.now()}-${Math.random()}`);
            const listaAtualizada = [...orbesRef.current];
            listaAtualizada[i] = reposicao;
            orbesRef.current = listaAtualizada;
            setOrbes(listaAtualizada);

            socket?.emit('minhoca-comeu-orbe', {
              codigoSala,
              orbeRemovidoId: orbe.id,
              novoOrbe: reposicao,
              pontosAtuais: minhaCobra.pontos,
            });
            break;
          }
        }

        // 3. Verifica colisão (borda da arena ou corpo/caminho de outro jogador)
        const invulneravel =
          minhaCobra.invulneravelAte && minhaCobra.invulneravelAte > agoraMs;

        if (!invulneravel && agoraMs - cooldownColisaoRef.current > 1100) {
          let bateu = false;
          let predadorId = null;
          let predadorTag = null;

          if (estaForaArenaArredondada(nx, ny, meuRaio)) {
            bateu = true;
          } else {
            for (const outra of Object.values(cobrasRef.current)) {
              if (outra.id === socket?.id) continue;
              if (!outra.ativoNaPartida || outra.vidas <= 0) continue;
              if (!outra.trilha || outra.trilha.length === 0) continue;
              if (outra.ausente) continue; // aba oculta: minhoca fantasma, não machuca ninguém
              if (outra.invulneravelAte && outra.invulneravelAte > agoraMs) continue; // piscando = intocável

              const raioOutra = calcularRaioMinhoca(outra.pontos || 0);

              // Verifica choque cabeça com cabeça
              const cabecaOutra = outra.trilha[0];
              const distCabecas = Math.hypot(nx - cabecaOutra.x, ny - cabecaOutra.y);
              if (distCabecas < (meuRaio + raioOutra) * 0.84) {
                if ((outra.pontos || 0) >= (minhaCobra.pontos || 0)) {
                  bateu = true;
                  predadorId = outra.id;
                  predadorTag = outra.tag;
                  break;
                }
              }

              // Verifica se bateu no corpo ou no caminho da outra minhoca
              // Começa depois do 'pescoço': os primeiros segmentos já valem como cabeça (regra de tamanho acima)
              for (let s = PESCOCO_SEGMENTOS; s < outra.trilha.length; s++) {
                const seg = outra.trilha[s];
                const distSeg = Math.hypot(nx - seg.x, ny - seg.y);
                if (distSeg < (meuRaio + raioOutra) * 0.78) {
                  bateu = true;
                  predadorId = outra.id;
                  predadorTag = outra.tag;
                  break;
                }
              }
              if (bateu) break;
            }
          }

          if (bateu) {
            cooldownColisaoRef.current = agoraMs;
            tocarSom('erro');
            const novasVidas = Math.max(0, (minhaCobra.vidas || VIDAS_INICIAIS) - 1);
            criarExplosaoParticulas(nx, ny, minhaCobra.frutaId, 32);

            minhaCobra.vidas = novasVidas;
            minhaCobra.pontos = 0;

            if (novasVidas > 0) {
              // Recomeça pequena com proteção temporária
              const idxMeu = jogadores.findIndex((j) => j.id === socket?.id);
              const novoSpawn = pontoSeguroSpawn(Math.max(0, idxMeu));
              minhaCobra.angulo = novoSpawn.angulo;
              anguloAlvoLocalRef.current = novoSpawn.angulo;
              minhaCobra.trilha = criarTrilhaInicial(
                novoSpawn.x,
                novoSpawn.y,
                novoSpawn.angulo,
                COMPRIMENTO_INICIAL
              );
              minhaCobra.invulneravelAte = agoraMs + 2500;
            } else {
              // Perdeu todas as 5 vidas -> vira espectador
              minhaCobra.ativoNaPartida = false;
              minhaCobra.trilha = [];
            }

            socket?.emit('minhoca-perdeu-vida', {
              codigoSala,
              predadorId,
              predadorTag,
              x: nx,
              y: ny,
              vidasRestantes: novasVidas,
            });
          }
        }

        // 4. Envia posição atualizada para os demais jogadores (~22x por segundo)
        if (agoraMs - ultimoEnvioRedeRef.current > 45) {
          ultimoEnvioRedeRef.current = agoraMs;
          socket?.emit('minhoca-movimento', {
            codigoSala,
            id: socket.id,
            angulo: minhaCobra.angulo,
            pontos: minhaCobra.pontos,
            trilha: minhaCobra.trilha,
            invulneravelAte: minhaCobra.invulneravelAte,
            turbo: minhaCobra.turbo,
          });
        }
      }

      // 5. Atualiza partículas de explosão e ondas de choque
      particulasRef.current = particulasRef.current
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt,
          y: p.y + p.vy * dt,
          vx: p.vx * 0.94,
          vy: p.vy * 0.94,
          vida: p.vida - dt,
        }))
        .filter((p) => p.vida > 0);

      ondasChoqueRef.current = ondasChoqueRef.current
        .map((o) => ({
          ...o,
          raio: o.raio + (o.raioMax - o.raio) * Math.min(1, dt * 8),
          vida: o.vida - dt,
        }))
        .filter((o) => o.vida > 0);

      // 6. Renderiza o campo de batalha no Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;

        ctx.clearRect(0, 0, W, H);

        // Determina qual minhoca a câmera acompanha (a minha se vivo, ou o alvo do espectador)
        const todasCobras = Object.values(cobrasRef.current);
        const cobrasVivas = todasCobras.filter((c) => c.ativoNaPartida && c.vidas > 0);

        let alvoCamera = null;
        if (estouVivo) {
          alvoCamera = minhaCobra;
        } else {
          alvoCamera =
            cobrasVivas.find((c) => c.id === espectadorAlvoId) || cobrasVivas[0] || null;
        }

        const camX = alvoCamera?.trilha?.[0]?.x ?? ARENA_TAMANHO / 2;
        const camY = alvoCamera?.trilha?.[0]?.y ?? ARENA_TAMANHO / 2;

        // Fundo externo escuro ao redor da arena
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.translate(W / 2 - camX, H / 2 - camY);

        // Clip e fundo do Campo de Batalha Quadrado com Bordas Redondas (como nos cards)
        desenharRetanguloArredondado(ctx, 0, 0, ARENA_TAMANHO, ARENA_TAMANHO, ARENA_RAIO_BORDA);
        ctx.save();
        ctx.clip();

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, ARENA_TAMANHO, ARENA_TAMANHO);

        // Grade tática interna suave para dar sensação de velocidade
        const passoGrade = 80;
        const inicioX = Math.max(0, Math.floor((camX - W / 2) / passoGrade) * passoGrade);
        const fimX = Math.min(ARENA_TAMANHO, camX + W / 2 + passoGrade);
        const inicioY = Math.max(0, Math.floor((camY - H / 2) / passoGrade) * passoGrade);
        const fimY = Math.min(ARENA_TAMANHO, camY + H / 2 + passoGrade);

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        for (let gx = inicioX; gx <= fimX; gx += passoGrade) {
          ctx.beginPath();
          ctx.moveTo(gx, inicioY);
          ctx.lineTo(gx, fimY);
          ctx.stroke();
        }
        for (let gy = inicioY; gy <= fimY; gy += passoGrade) {
          ctx.beginPath();
          ctx.moveTo(inicioX, gy);
          ctx.lineTo(fimX, gy);
          ctx.stroke();
        }

        // Desenha os orbes / frutinhas da arena
        for (const orbe of orbesRef.current) {
          if (
            Math.abs(orbe.x - camX) > W * 0.65 ||
            Math.abs(orbe.y - camY) > H * 0.65
          ) {
            continue;
          }
          const pulso = 1 + 0.14 * Math.sin(agoraMs / 180 + orbe.x);
          const rOrbe = (orbe.valor > 1 ? 12 : 8) * pulso;

          ctx.fillStyle = orbe.cor;
          ctx.beginPath();
          ctx.arc(orbe.x, orbe.y, rOrbe, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = orbe.valor > 1 ? '#fde047' : '#ffffff';
          ctx.lineWidth = orbe.valor > 1 ? 2.2 : 1.5;
          ctx.stroke();
        }

        // Desenha todas as minhocas vivas e seus caminhos com textura de fruta
        for (const cobra of cobrasVivas) {
          const fruta = obterFruta(cobra.frutaId);

          // Emite faíscas na cauda durante o turbo
          if (cobra.turbo && cobra.trilha?.length > 1 && Math.random() < 0.45) {
            const cauda = cobra.trilha[cobra.trilha.length - 1];
            particulasRef.current.push({
              x: cauda.x + (Math.random() - 0.5) * 10,
              y: cauda.y + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 45,
              vy: (Math.random() - 0.5) * 45,
              raio: 3 + Math.random() * 3,
              cor: fruta.meio,
              vida: 0.35,
              vidaMax: 0.35,
            });
          }

          if (cobra.ausente) {
            ctx.save();
            ctx.globalAlpha = 0.3;
            desenharMinhocaECaminhoFruta(ctx, cobra, fruta, agoraMs);
            ctx.restore();
            const cab = cobra.trilha?.[0];
            if (cab) {
              ctx.save();
              ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = '#fbbf24';
              ctx.fillText(
                '💤 fora da tela',
                cab.x,
                cab.y - calcularRaioMinhoca(cobra.pontos || 0) - 40
              );
              ctx.restore();
            }
          } else {
            desenharMinhocaECaminhoFruta(ctx, cobra, fruta, agoraMs);
          }
        }

        // Desenha ondas de choque nas colisões
        for (const o of ondasChoqueRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, o.vida * 1.4);
          ctx.strokeStyle = o.cor;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.raio, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Desenha partículas de explosão ao devorar/morrer
        for (const p of particulasRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.vida);
          ctx.fillStyle = p.cor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.raio, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore(); // Fim do clip arredondado

        // Borda brilhante arredondada da Arena (estilo card)
        desenharRetanguloArredondado(ctx, 0, 0, ARENA_TAMANHO, ARENA_TAMANHO, ARENA_RAIO_BORDA);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 10;
        ctx.stroke();

        desenharRetanguloArredondado(ctx, 0, 0, ARENA_TAMANHO, ARENA_TAMANHO, ARENA_RAIO_BORDA);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.restore(); // Fim da câmera

        // 7. Minimapa no canto inferior direito (mostra o quadrado arredondado completo)
        const miniTam = 128;
        const miniX = W - miniTam - 14;
        const miniY = H - miniTam - 14;
        const escala = miniTam / ARENA_TAMANHO;

        ctx.save();
        desenharRetanguloArredondado(ctx, miniX, miniY, miniTam, miniTam, 16);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();

        for (const cobra of cobrasVivas) {
          const cab = cobra.trilha?.[0];
          if (!cab) continue;
          const fruta = obterFruta(cobra.frutaId);
          ctx.fillStyle = fruta.centro;
          ctx.beginPath();
          ctx.arc(
            miniX + cab.x * escala,
            miniY + cab.y * escala,
            cobra.id === socket?.id ? 4.5 : 3.5,
            0,
            Math.PI * 2
          );
          ctx.fill();
          if (cobra.id === socket?.id) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      animFrameId = requestAnimationFrame(loop);
    };

    animFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameId);
  }, [fase, socket, codigoSala, jogadores, espectadorAlvoId]);

  // =====================================================================
  // ABA OCULTA: o navegador pausa o requestAnimationFrame, então a minhoca para.
  // Enquanto isso ela vira "fantasma" para os outros (não vira parede) e, ao voltar, ganha 1,5s de proteção.
  // =====================================================================
  useEffect(() => {
    if (fase !== 'JOGANDO') return;

    const avisarVisibilidade = () => {
      const oculto = document.hidden;
      socket?.emit('minhoca-ausencia', { codigoSala, ausente: oculto });
      const minha = cobrasRef.current[socket?.id];
      if (!oculto && minha) {
        minha.invulneravelAte = Math.max(minha.invulneravelAte || 0, Date.now() + 1500);
      }
    };

    avisarVisibilidade(); // cobre o caso de a partida começar com a aba já oculta
    document.addEventListener('visibilitychange', avisarVisibilidade);
    return () => {
      document.removeEventListener('visibilitychange', avisarVisibilidade);
      socket?.emit('minhoca-ausencia', { codigoSala, ausente: false });
    };
  }, [fase, socket, codigoSala]);

  // =====================================================================
  // CONTROLES DE PONTEIRO (TRACKPAD, MOUSE, SMARTPHONE E TABLET)
  // =====================================================================
  const atualizarDirecaoPeloPonteiro = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const centroX = rect.left + rect.width / 2;
    const centroY = rect.top + rect.height / 2;
    const dx = clientX - centroX;
    const dy = clientY - centroY;
    if (Math.hypot(dx, dy) > 6) {
      anguloAlvoLocalRef.current = Math.atan2(dy, dx);
    }
  };

  useEffect(() => {
    const aoTeclaBaixo = (e) => {
      if (e.code === 'Space') ativarTurboLocal();
    };
    const aoTeclaCima = (e) => {
      if (e.code === 'Space') desativarTurboLocal();
    };
    window.addEventListener('keydown', aoTeclaBaixo);
    window.addEventListener('keyup', aoTeclaCima);
    return () => {
      window.removeEventListener('keydown', aoTeclaBaixo);
      window.removeEventListener('keyup', aoTeclaCima);
    };
  }, [socket]);

  // =====================================================================
  // AÇÕES DO LOBBY (ESCOLHA DAS 16 FRUTAS E INÍCIO PELO ADMIN)
  // =====================================================================
  const selecionarMinhaFruta = (frutaId, idxFruta = 0) => {
    const jaUsadaPorOutro = jogadores.some(
      (j) => j.id !== socket?.id && j.frutaId === frutaId
    );
    if (jaUsadaPorOutro) {
      tocarSom('erro');
      setAvisoLocal('Essa fruta já foi escolhida por outro jogador! Selecione outra.');
      return;
    }
    tocarSom('selecionar', { tom: (idxFruta % 8) + 1 });
    setAvisoLocal('');
    socket?.emit('escolher-fruta-minhoca', { codigoSala, frutaId });
  };

  const iniciarPartidaAdmin = () => {
    if (!souAdmin) return;
    const totalNaSala = Math.max(totalJogadores, jogadores.length);
    if (totalNaSala < 2) {
      tocarSom('erro');
      setAvisoLocal('São necessários pelo menos 2 jogadores na sala para iniciar.');
      return;
    }
    const todosEscolheram = jogadores.every((j) => Boolean(j.frutaId));
    if (!todosEscolheram) {
      tocarSom('erro');
      setAvisoLocal('Aguarde todos os jogadores escolherem uma fruta antes de iniciar!');
      return;
    }

    const orbesIniciais = Array.from({ length: QTD_ORBES_ARENA }, (_, i) =>
      gerarOrbeAleatorio(`orbe-init-${i}`)
    );

    socket?.emit('iniciar-minhoca', {
      codigoSala,
      orbes: orbesIniciais,
    });
  };

  const novaRodadaAdmin = () => {
    if (!souAdmin) return;
    tocarSom('troca-papel');
    socket?.emit('nova-rodada-minhoca', { codigoSala });
  };

  // =====================================================================
  // DADOS DERIVADOS PARA HUD E TABELA DE CLASSIFICAÇÃO (1º AO 8º)
  // =====================================================================
  const meuJogador = useMemo(
    () => jogadores.find((j) => j.id === socket?.id) || null,
    [jogadores, socket?.id]
  );

  const frutasOcupadasMap = useMemo(() => {
    const map = {};
    for (const j of jogadores) {
      if (j.frutaId) map[j.frutaId] = j;
    }
    return map;
  }, [jogadores]);

  const todosEscolheramFruta =
    jogadores.length >= 2 && jogadores.every((j) => Boolean(j.frutaId));

  const jogadoresVivos = useMemo(
    () => jogadores.filter((j) => j.ativoNaPartida !== false && (j.vidas ?? 0) > 0),
    [jogadores]
  );

  const souEspectador =
    fase === 'JOGANDO' &&
    (!meuJogador || meuJogador.ativoNaPartida === false || (meuJogador.vidas ?? 0) <= 0);

  // Tabela de classificação (1º ao 8º conforme os jogadores da sala)
  const tabelaClassificacao = useMemo(() => {
    const lista = [...jogadores];
    lista.sort((a, b) => {
      const aVivo = a.ativoNaPartida !== false && (a.vidas ?? 0) > 0;
      const bVivo = b.ativoNaPartida !== false && (b.vidas ?? 0) > 0;
      if (aVivo !== bVivo) return aVivo ? -1 : 1;

      if (aVivo && bVivo) {
        if ((b.vidas ?? 0) !== (a.vidas ?? 0)) return (b.vidas ?? 0) - (a.vidas ?? 0);
        if ((b.pontos ?? 0) !== (a.pontos ?? 0)) return (b.pontos ?? 0) - (a.pontos ?? 0);
        return (b.abates ?? 0) - (a.abates ?? 0);
      }

      // Eliminados: quem sobreviveu por mais tempo (maior eliminadoOrdem) fica mais bem colocado
      return (b.eliminadoOrdem ?? 0) - (a.eliminadoOrdem ?? 0);
    });

    return lista.map((j, idx) => ({
      ...j,
      posicao: idx + 1,
    }));
  }, [jogadores]);

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative">
      <style>{`
        @keyframes minhocaBannerPop {
          0% { transform: scale(0.86); opacity: 0; }
          60% { transform: scale(1.04); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes minhocaBannerShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .anim-minhoca-devorou {
          animation: minhocaBannerPop 0.45s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-minhoca-devorado {
          animation: minhocaBannerShake 0.42s ease-in-out;
        }
      `}</style>

      <button
        type="button"
        onClick={voltarHome}
        className="absolute top-4 left-4 flex items-center gap-2 text-slate-400 hover:text-white transition cursor-pointer z-10"
      >
        <ArrowLeft size={20} /> Sair da Sala
      </button>

      <button
        type="button"
        onClick={handleAlternarSom}
        title={mudo ? 'Ativar trilha e efeitos sonoros' : 'Silenciar jogo'}
        className="absolute top-4 right-4 flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-full text-xs text-slate-300 transition cursor-pointer z-10"
      >
        {mudo ? (
          <VolumeX size={16} className="text-rose-400" />
        ) : (
          <Volume2 size={16} className="text-emerald-400" />
        )}
        <span className="hidden sm:inline">{mudo ? 'Mudo' : 'Som'}</span>
      </button>

      <div className="bg-slate-800 p-5 sm:p-7 rounded-2xl shadow-2xl max-w-6xl w-full border border-slate-700 mt-8 sm:mt-4">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-400 flex items-center gap-2">
            <Sparkles className="text-amber-400" /> Batalha das Minhocas Frutíferas
          </h1>

          <div className="flex items-center gap-2">
            {meuJogador && (
              <span className="bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs font-mono font-bold text-emerald-300">
                Você: {meuJogador.tag}
              </span>
            )}
            <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
              <Users size={14} /> {totalParticipantes} / 8 jogadores
            </span>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400 mb-5">
          Sala: <span className="font-mono text-emerald-300 font-bold">{codigoSala}</span> · Todos
          começam com 5 vidas · Último sobrevivente vence!
        </div>

        {avisoLocal && (
          <div className="mb-4 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs rounded-xl px-3.5 py-2.5 text-center">
            {avisoLocal}
          </div>
        )}

        {/* =============================================================== */}
        {/* ETAPA 1: ESCOLHA DAS 16 FRUTAS (PLAYER00 A PLAYER07)            */}
        {/* =============================================================== */}
        {fase === 'ESCOLHENDO_FRUTA' && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 sm:p-6 space-y-6">
            <div className="text-center space-y-1">
              <h2 className="text-lg font-bold text-amber-300">
                Escolha a Fruta da sua Minhoca (16 opções)
              </h2>
              <p className="text-xs text-slate-400">
                O corpo e o caminho da sua minhoca terão a mesma largura e as cores/detalhes da
                fruta escolhida!
              </p>
            </div>

            {/* Grade das 16 Frutas com prévia visual do caminho */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {FRUTAS_MINHOCA.map((fruta, idxFruta) => {
                const dono = frutasOcupadasMap[fruta.id];
                const minhaEscolha = dono?.id === socket?.id;
                const ocupadaPorOutro = Boolean(dono) && !minhaEscolha;

                return (
                  <button
                    key={fruta.id}
                    type="button"
                    onClick={() => selecionarMinhaFruta(fruta.id, idxFruta)}
                    disabled={ocupadaPorOutro}
                    className={`rounded-2xl p-3 border text-left transition flex flex-col justify-between gap-2.5 ${
                      minhaEscolha
                        ? 'bg-emerald-500/20 border-emerald-400 ring-2 ring-emerald-400/60 cursor-pointer'
                        : ocupadaPorOutro
                        ? 'bg-slate-800/40 border-slate-800 opacity-55 cursor-not-allowed'
                        : 'bg-slate-800 hover:bg-slate-700/80 border-slate-700 hover:border-amber-400 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                        <span className="text-xl">{fruta.emoji}</span>
                        <span>{fruta.nome}</span>
                      </span>
                      {minhaEscolha && (
                        <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                      )}
                    </div>

                    {/* Prévia do Caminho/Corpo da Minhoca */}
                    <div
                      className="h-5 w-full rounded-full flex items-center justify-around px-2 border-2"
                      style={{
                        backgroundColor: fruta.centro,
                        borderColor: fruta.borda,
                        boxShadow: `inset 0 0 0 2px ${fruta.meio}`,
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: fruta.detalhe }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: fruta.detalhe }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: fruta.detalhe }}
                      />
                    </div>

                    <div className="text-[11px] font-mono">
                      {dono ? (
                        <span
                          className={
                            minhaEscolha ? 'text-emerald-300 font-bold' : 'text-amber-300'
                          }
                        >
                          {dono.tag} {minhaEscolha ? '(Você)' : ''}
                        </span>
                      ) : (
                        <span className="text-slate-500">Disponível</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Status dos jogadores na sala */}
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5">
              <div className="text-xs font-semibold text-slate-300 mb-2">
                Jogadores na sala ({jogadores.length} / 8):
              </div>
              <div className="flex flex-wrap gap-2">
                {jogadores.map((j) => {
                  const fruta = j.frutaId ? obterFruta(j.frutaId) : null;
                  return (
                    <span
                      key={j.id}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1.5 ${
                        fruta
                          ? 'bg-slate-900 border-emerald-500/50 text-emerald-300'
                          : 'bg-slate-900/60 border-slate-700 text-slate-400'
                      }`}
                    >
                      <strong>{j.tag}</strong>
                      <span>{fruta ? `${fruta.emoji} ${fruta.nome}` : '(Escolhendo...)'}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Botão de início exclusivo do Admin */}
            <div className="text-center pt-1">
              {souAdmin ? (
                <button
                  type="button"
                  onClick={iniciarPartidaAdmin}
                  disabled={!todosEscolheramFruta}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold px-7 py-3.5 rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-lg"
                >
                  <Play size={18} />
                  {totalParticipantes < 2
                    ? 'Aguardando pelo menos 2 jogadores...'
                    : !todosEscolheramFruta
                    ? 'Aguardando todos escolherem uma fruta...'
                    : 'Iniciar Batalha das Minhocas!'}
                </button>
              ) : (
                <p className="text-xs text-amber-300 animate-pulse">
                  {meuJogador?.frutaId
                    ? 'Fruta escolhida! Aguardando Player00 (Admin) iniciar a batalha...'
                    : 'Escolha sua fruta acima para liberar o início da partida!'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* ETAPA 2 E 3: CAMPO DE BATALHA + CLASSIFICAÇÃO (1º AO 8º)        */}
        {/* =============================================================== */}
        {fase !== 'ESCOLHENDO_FRUTA' && (
          <div className="space-y-4">
            {/* Banner de Vitória quando resta apenas 1 jogador */}
            {fase === 'FINALIZADO' && vencedorInfo && (
              <div className="bg-slate-900 border-2 border-amber-400/70 rounded-2xl p-4 text-center space-y-2.5 shadow-[0_0_25px_rgba(16,185,129,0.18)]">
                <div className="flex items-center justify-center gap-2 text-base sm:text-xl font-extrabold text-amber-300">
                  <Trophy size={26} className="text-amber-400 shrink-0 animate-bounce" />
                  <span>
                    {obterFruta(vencedorInfo.frutaId).emoji} {vencedorInfo.tag} foi o último
                    sobrevivente e venceu a partida!
                  </span>
                </div>

                {souAdmin ? (
                  <button
                    type="button"
                    onClick={novaRodadaAdmin}
                    className="bg-emerald-600 hover:bg-emerald-500 transition font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw size={16} /> Nova Partida (Escolher Frutas)
                  </button>
                ) : (
                  <p className="text-xs text-slate-400">
                    Aguardando Player00 (Admin) abrir uma nova partida...
                  </p>
                )}
              </div>
            )}

            {/* Animação intuitiva de devorar / ser devorado */}
            {bannerCombate && (
              <div
                key={bannerCombate.key}
                className={`rounded-xl px-4 py-2.5 text-center text-xs sm:text-sm font-bold border ${
                  bannerCombate.tipo === 'devorou'
                    ? 'anim-minhoca-devorou bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'anim-minhoca-devorado bg-rose-500/20 border-rose-400 text-rose-200'
                }`}
              >
                {bannerCombate.texto}
              </div>
            )}

            {/* Barra de Vidas e Controles */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Suas vidas:</span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: VIDAS_INICIAIS }).map((_, idx) => {
                    const ativa = idx < (meuJogador?.vidas ?? 0);
                    return (
                      <Heart
                        key={idx}
                        size={16}
                        className={
                          ativa ? 'text-rose-500 fill-rose-500' : 'text-slate-700 fill-slate-800'
                        }
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-3 text-slate-300">
                {turboAtivoUI && !souEspectador && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 font-bold text-[10px] animate-pulse">
                    <Zap size={12} /> TURBO
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                  <Zap size={14} /> Mova com Mouse, Trackpad ou Toque (Segure para Turbo)
                </span>
              </div>
            </div>

            {/* Barra do Modo Espectador (quando perde as 5 vidas ou reconecta no meio) */}
            {souEspectador && (
              <div className="bg-indigo-950/60 border border-indigo-400/50 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-indigo-200">
                  <Eye size={16} className="text-indigo-400" /> Modo Espectador — Aguarde o fim da
                  rodada para jogar novamente
                </span>

                {jogadoresVivos.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-slate-400 text-[11px]">Acompanhar:</span>
                    {jogadoresVivos.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          tocarSom('clique');
                          setEspectadorAlvoId(v.id);
                        }}
                        className={`px-2.5 py-1 rounded-lg font-mono text-[11px] cursor-pointer transition ${
                          espectadorAlvoId === v.id
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {obterFruta(v.frutaId).emoji} {v.tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Grade Principal: Campo de Batalha Quadrado Arredondado + Classificação (1º ao 8º) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* CAMPO DE BATALHA QUADRADO COM BORDAS REDONDAS */}
              <div className="lg:col-span-8 flex justify-center">
                <div className="w-full max-w-[660px] aspect-square rounded-3xl overflow-hidden border-2 border-slate-700 shadow-2xl bg-slate-950 relative touch-none select-none">
                  <canvas
                    ref={canvasRef}
                    width={720}
                    height={720}
                    onPointerMove={(e) => atualizarDirecaoPeloPonteiro(e.clientX, e.clientY)}
                    onPointerDown={(e) => {
                      atualizarDirecaoPeloPonteiro(e.clientX, e.clientY);
                      ativarTurboLocal();
                    }}
                    onPointerUp={desativarTurboLocal}
                    onPointerLeave={desativarTurboLocal}
                    onTouchStart={(e) => {
                      if (e.touches[0]) {
                        atualizarDirecaoPeloPonteiro(
                          e.touches[0].clientX,
                          e.touches[0].clientY
                        );
                      }
                      ativarTurboLocal();
                    }}
                    onTouchMove={(e) => {
                      if (e.touches[0]) {
                        atualizarDirecaoPeloPonteiro(
                          e.touches[0].clientX,
                          e.touches[0].clientY
                        );
                      }
                    }}
                    onTouchEnd={desativarTurboLocal}
                    className="w-full h-full block cursor-crosshair"
                  />
                </div>
              </div>

              {/* TABELA DE CLASSIFICAÇÃO (1º AO 8º) + PLACAR GERAL */}
              <div className="lg:col-span-4 bg-slate-900 border border-slate-700 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Medal size={15} className="text-amber-400" /> Classificação (1º ao{' '}
                    {tabelaClassificacao.length}º)
                  </h2>
                  <span className="text-[11px] text-slate-400">Placar Geral</span>
                </div>

                <div className="divide-y divide-slate-800 text-xs">
                  {tabelaClassificacao.map((item) => {
                    const fruta = obterFruta(item.frutaId);
                    const vivo = item.ativoNaPartida !== false && (item.vidas ?? 0) > 0;
                    const ehPrimeiro = item.posicao === 1;

                    return (
                      <div
                        key={item.id}
                        className={`py-2.5 px-2.5 flex items-center justify-between gap-2 ${
                          item.id === socket?.id ? 'bg-slate-800/80 rounded-xl' : ''
                        } ${!vivo ? 'opacity-65' : ''}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center font-mono font-bold text-[11px] shrink-0 ${
                              ehPrimeiro
                                ? 'bg-amber-400 text-slate-950'
                                : vivo
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                          >
                            {item.posicao}º
                          </span>

                          <div className="min-w-0">
                            <div className="font-mono font-bold text-slate-100 flex items-center gap-1 truncate">
                              <span>{fruta.emoji}</span>
                              <span>{item.tag}</span>
                              {item.id === socket?.id && (
                                <span className="text-[10px] text-emerald-400">(Você)</span>
                              )}
                            </div>

                            <div className="text-[11px] text-slate-400 flex items-center gap-2">
                              {vivo ? (
                                <>
                                  <span className="text-rose-400 font-semibold">
                                    ♥ {item.vidas}
                                  </span>
                                  <span>·</span>
                                  <span>{Math.floor(item.pontos || 0)} pts</span>
                                  <span>·</span>
                                  <span>{item.abates || 0} abates</span>
                                </>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate-400">
                                  <Skull size={12} /> Espectador ({item.abates || 0} abates)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-[10px] text-slate-500 block">Vitórias</span>
                          <strong className="text-sm font-mono text-amber-400">
                            {placar[item.tag] || 0}
                          </strong>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
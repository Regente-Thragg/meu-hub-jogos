import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  Play,
  RotateCcw,
  Trophy,
  Users,
  Sparkles,
  Crown,
  Volume2,
  VolumeX,
  FastForward,
  CheckCircle2,
  Swords,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

// =====================================================================
// CONFIGURAÇÕES DAS PEÇAS E CONSTANTES DA ARENA (ESTILO DVD)
// =====================================================================
const PECAS_INFO = {
  pedra: {
    id: 'pedra',
    nome: 'Pedra',
    emoji: '🪨',
    venceDe: 'tesoura',
    corBg: 'bg-amber-600/25',
    corBorda: 'border-amber-400',
    corTexto: 'text-amber-300',
    corFill: '#f59e0b',
    corStroke: '#fef3c7',
    corBarra: 'bg-amber-500',
  },
  papel: {
    id: 'papel',
    nome: 'Papel',
    emoji: '📄',
    venceDe: 'pedra',
    corBg: 'bg-sky-600/25',
    corBorda: 'border-sky-400',
    corTexto: 'text-sky-300',
    corFill: '#0ea5e9',
    corStroke: '#e0f2fe',
    corBarra: 'bg-sky-500',
  },
  tesoura: {
    id: 'tesoura',
    nome: 'Tesoura',
    emoji: '✂️',
    venceDe: 'papel',
    corBg: 'bg-rose-600/25',
    corBorda: 'border-rose-400',
    corTexto: 'text-rose-300',
    corFill: '#f43f5e',
    corStroke: '#ffe4e6',
    corBarra: 'bg-rose-500',
  },
};

function IconePecaPPT({ tipo, className = 'w-6 h-6' }) {
  if (tipo === 'pedra') {
    return (
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className={`inline-block shrink-0 ${className}`}
        aria-label="Pedra"
      >
        <polygon
          points="7,22 3.5,14.5 8,6.5 17.5,5 24.5,11.5 22.5,21.5 14,24"
          fill="#a8a29e"
          stroke="#292524"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <polygon
          points="8,6.5 17.5,5 15.5,13 7.5,14.5"
          fill="#d6d3d1"
          opacity="0.85"
        />
        <polygon
          points="15.5,13 24.5,11.5 22.5,21.5 14,24"
          fill="#78716c"
          opacity="0.85"
        />
        <polyline
          points="7.5,14.5 15.5,13 14,24"
          stroke="#292524"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const info = PECAS_INFO[tipo] || PECAS_INFO.pedra;
  return (
    <span className={`inline-flex items-center justify-center leading-none ${className}`}>
      {info.emoji}
    </span>
  );
}

const LISTA_TIPOS = ['pedra', 'papel', 'tesoura'];
const QTD_INICIAL_POR_TIPO = 10; // 10 Pedras + 10 Papéis + 10 Tesouras = 30 peças
const ARENA_SIZE = 520; // Campo quadrado lógico (520x520)
const CORNER_RADIUS = 46; // Raio dos vértices arredondados da arena
const PIECE_RADIUS = 17; // Raio de colisão de cada peça
const BASE_SPEED = 148; // Velocidade diagonal estilo DVD (px/s)
const PONTOS_POR_VITORIA = 100;

function quemVenceColisao(tipoA, tipoB) {
  if (tipoA === tipoB) return null;
  if (PECAS_INFO[tipoA].venceDe === tipoB) return tipoA;
  if (PECAS_INFO[tipoB].venceDe === tipoA) return tipoB;
  return null;
}

function normalizarVelocidadeDVD(peca, velocidadeAlvo = BASE_SPEED) {
  let vx = peca.vx;
  let vy = peca.vy;
  let mag = Math.hypot(vx, vy);

  if (mag < 0.001) {
    const ang = (Math.random() * Math.PI) / 2 + Math.PI / 4;
    vx = Math.cos(ang);
    vy = Math.sin(ang);
    mag = 1;
  }

  vx = (vx / mag) * velocidadeAlvo;
  vy = (vy / mag) * velocidadeAlvo;

  // Garante movimento sempre diagonal (como o logo de DVD), evitando linhas retas presas
  const minComp = velocidadeAlvo * 0.36;
  if (Math.abs(vx) < minComp) {
    const sinalX = vx >= 0 ? 1 : -1;
    const sinalY = vy >= 0 ? 1 : -1;
    vx = sinalX * minComp;
    vy = sinalY * Math.sqrt(Math.max(1, velocidadeAlvo * velocidadeAlvo - vx * vx));
  }
  if (Math.abs(vy) < minComp) {
    const sinalX = vx >= 0 ? 1 : -1;
    const sinalY = vy >= 0 ? 1 : -1;
    vy = sinalY * minComp;
    vx = sinalX * Math.sqrt(Math.max(1, velocidadeAlvo * velocidadeAlvo - vy * vy));
  }

  peca.vx = vx;
  peca.vy = vy;
}

function criarPecasIniciais() {
  const pecas = [];
  const margem = CORNER_RADIUS + PIECE_RADIUS + 8;
  const areaUtil = ARENA_SIZE - margem * 2;
  let idSeq = 1;

  for (const tipo of LISTA_TIPOS) {
    for (let i = 0; i < QTD_INICIAL_POR_TIPO; i++) {
      let x = margem + Math.random() * areaUtil;
      let y = margem + Math.random() * areaUtil;

      // Evita sobreposição inicial entre as 30 peças
      for (let tentativa = 0; tentativa < 80; tentativa++) {
        const candX = margem + Math.random() * areaUtil;
        const candY = margem + Math.random() * areaUtil;
        const colidiu = pecas.some(
          (outra) => Math.hypot(candX - outra.x, candY - outra.y) < PIECE_RADIUS * 2.35
        );
        if (!colidiu) {
          x = candX;
          y = candY;
          break;
        }
      }

      // Ângulo diagonal aleatório nos 4 quadrantes (estilo DVD)
      const quadrante = Math.floor(Math.random() * 4);
      const baseAng = (quadrante * Math.PI) / 2 + (0.38 + Math.random() * 0.78);
      const novaPeca = {
        id: idSeq++,
        tipo,
        x,
        y,
        vx: Math.cos(baseAng) * BASE_SPEED,
        vy: Math.sin(baseAng) * BASE_SPEED,
        wallFlash: 0,
        convertFlash: 0,
      };
      normalizarVelocidadeDVD(novaPeca, BASE_SPEED);
      pecas.push(novaPeca);
    }
  }

  return pecas;
}

function contarTipos(pecas) {
  const contagem = { pedra: 0, papel: 0, tesoura: 0 };
  for (const p of pecas) {
    if (contagem[p.tipo] !== undefined) contagem[p.tipo]++;
  }
  return contagem;
}

// =====================================================================
// COMPONENTE PRINCIPAL DO JOGO PEDRA, PAPEL E TESOURA (1 A 3 JOGADORES)
// =====================================================================
export default function PPTGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const meuId = socket?.id || 'solo-player';
  const souAdmin = lider ? lider === meuId : totalJogadores === 1;

  // Fases: 'ESCOLHA' | 'BATALHA' | 'FINALIZADO'
  const [fase, setFase] = useState('ESCOLHA');
  const [numeroRodada, setNumeroRodada] = useState(1);
  const [velocidade2x, setVelocidade2x] = useState(false);
  const [mudo, setMudo] = useState(() => estaMudo());

  // Jogadores conectados na sala (1 a 3) e suas escolhas
  const [jogadoresSala, setJogadoresSala] = useState(() => [
    {
      id: meuId,
      nome: souAdmin ? 'Admin (Jogador 1)' : 'Jogador',
      ordem: 1,
    },
  ]);
  const [escolhas, setEscolhas] = useState({}); // { [playerId]: 'pedra' | 'papel' | 'tesoura' }

  // Contagem ao vivo das peças na arena (começa com 10 de cada)
  const [contagemPecas, setContagemPecas] = useState({
    pedra: QTD_INICIAL_POR_TIPO,
    papel: QTD_INICIAL_POR_TIPO,
    tesoura: QTD_INICIAL_POR_TIPO,
  });

  // Resultado da rodada atual e Placar Geral acumulado
  const [tipoVencedorRodada, setTipoVencedorRodada] = useState(null); // 'pedra' | 'papel' | 'tesoura' | null
  const [vencedoresRodada, setVencedoresRodada] = useState([]); // [{ id, nome }]
  const [placarGeral, setPlacarGeral] = useState(() => ({
    [meuId]: {
      id: meuId,
      nome: souAdmin ? 'Admin (Jogador 1)' : 'Jogador',
      pontos: 0,
      vitorias: 0,
    },
  }));

  // Refs da simulação física, áudio e Canvas 2D
  const canvasRef = useRef(null);
  const pecasRef = useRef(criarPecasIniciais());
  const efeitosRef = useRef([]); // Ondas visuais de conversão
  const particulasRef = useRef([]); // Faíscas nas colisões e conversões
  const faseRef = useRef(fase);
  const vel2xRef = useRef(velocidade2x);
  const escolhasRef = useRef(escolhas);
  const jogadoresSalaRef = useRef(jogadoresSala);
  const ultimoSyncRef = useRef(0);
  const ultimoSomConversaoRef = useRef(0);
  const ultimoSomParedeRef = useRef(0);
  const totalSalaAnteriorRef = useRef(0);

  faseRef.current = fase;
  vel2xRef.current = velocidade2x;
  escolhasRef.current = escolhas;
  jogadoresSalaRef.current = jogadoresSala;

  const totalNaSala = Math.min(3, Math.max(1, totalJogadores, jogadoresSala.length));

  // Trilha sonora própria do Pedra, Papel e Tesoura
  useEffect(() => {
    iniciarTrilha('pedra-papel-tesoura');
    return () => pararTrilha();
  }, []);

  // Som discreto quando um novo jogador entra na sala
  useEffect(() => {
    if (totalSalaAnteriorRef.current > 0 && totalNaSala > totalSalaAnteriorRef.current) {
      tocarSom('entrada');
    }
    totalSalaAnteriorRef.current = totalNaSala;
  }, [totalNaSala]);

  const handleAlternarSom = () => {
    const novoMudo = alternarMudo();
    setMudo(novoMudo);
    if (!novoMudo) {
      iniciarTrilha('pedra-papel-tesoura');
      tocarSom('clique');
    }
  };

  // Garante que o jogador local e os slots da sala estejam registrados no placar
  useEffect(() => {
    setJogadoresSala((prev) => {
      const mapa = new Map(prev.map((j) => [j.id, j]));
      if (!mapa.has(meuId)) {
        mapa.set(meuId, {
          id: meuId,
          nome: souAdmin ? 'Admin (Jogador 1)' : `Jogador ${mapa.size + 1}`,
          ordem: souAdmin ? 1 : mapa.size + 1,
        });
      }
      return Array.from(mapa.values()).slice(0, 3);
    });

    setPlacarGeral((prev) => {
      if (prev[meuId]) return prev;
      return {
        ...prev,
        [meuId]: {
          id: meuId,
          nome: souAdmin ? 'Admin (Jogador 1)' : 'Jogador',
          pontos: 0,
          vitorias: 0,
        },
      };
    });
  }, [meuId, souAdmin]);

  // =====================================================================
  // SINCRONIZAÇÃO MULTIPLAYER (SOCKET.IO)
  // =====================================================================
  useEffect(() => {
    if (!socket || !codigoSala) return;

    const anunciarPresenca = () => {
      socket.emit('acao-jogo', {
        codigoSala,
        dados: {
          subtipo: 'PPT_PRESENCA',
          jogadorId: meuId,
          ehAdmin: souAdmin,
        },
      });
      socket.emit('sincronizar-ppt', { codigoSala });
    };

    const aoAtualizarJogo = (dados) => {
      if (!dados || !dados.subtipo) return;

      if (dados.subtipo === 'PPT_PRESENCA' && dados.jogadorId) {
        setJogadoresSala((prev) => {
          if (prev.some((j) => j.id === dados.jogadorId)) return prev;
          if (prev.length >= 3) return prev;
          const ordem = dados.ehAdmin ? 1 : prev.length + 1;
          const nome = dados.ehAdmin ? 'Admin (Jogador 1)' : `Jogador ${ordem}`;
          const lista = [...prev, { id: dados.jogadorId, nome, ordem }].sort(
            (a, b) => a.ordem - b.ordem
          );
          return lista;
        });

        setPlacarGeral((prev) => {
          if (prev[dados.jogadorId]) return prev;
          const ordem = dados.ehAdmin ? 1 : Object.keys(prev).length + 1;
          const nome = dados.ehAdmin ? 'Admin (Jogador 1)' : `Jogador ${ordem}`;
          return {
            ...prev,
            [dados.jogadorId]: { id: dados.jogadorId, nome, pontos: 0, vitorias: 0 },
          };
        });
      }

      if (dados.subtipo === 'PPT_ESCOLHA' && dados.jogadorId && dados.peca) {
        setEscolhas((prev) => ({ ...prev, [dados.jogadorId]: dados.peca }));
      }

      if (dados.subtipo === 'PPT_INICIAR') {
        if (Array.isArray(dados.pecas)) {
          pecasRef.current = dados.pecas;
          setContagemPecas(contarTipos(dados.pecas));
        }
        if (dados.escolhas) setEscolhas(dados.escolhas);
        if (typeof dados.numeroRodada === 'number') setNumeroRodada(dados.numeroRodada);
        efeitosRef.current = [];
        particulasRef.current = [];
        setTipoVencedorRodada(null);
        setVencedoresRodada([]);
        setFase('BATALHA');
        tocarSom('inicio-partida');
      }

      if (dados.subtipo === 'PPT_FRAME' && !souAdmin) {
        if (Array.isArray(dados.pecas)) {
          pecasRef.current = dados.pecas;
        }
        if (dados.contagem) setContagemPecas(dados.contagem);
      }

      if (dados.subtipo === 'PPT_FIM') {
        if (Array.isArray(dados.pecas)) {
          pecasRef.current = dados.pecas;
        }
        if (dados.contagem) setContagemPecas(dados.contagem);
        const vencedorTipo = dados.tipoVencedor || null;
        const ganhadoresLista = dados.vencedores || [];
        setTipoVencedorRodada(vencedorTipo);
        setVencedoresRodada(ganhadoresLista);
        if (dados.placarGeral) setPlacarGeral(dados.placarGeral);
        setFase('FINALIZADO');

        const euVenci =
          ganhadoresLista.some((v) => v.id === meuId) ||
          (vencedorTipo && escolhasRef.current[meuId] === vencedorTipo);
        tocarSom(euVenci ? 'vitoria' : 'derrota');
      }

      if (dados.subtipo === 'PPT_NOVA_RODADA') {
        pecasRef.current = criarPecasIniciais();
        efeitosRef.current = [];
        particulasRef.current = [];
        setContagemPecas({
          pedra: QTD_INICIAL_POR_TIPO,
          papel: QTD_INICIAL_POR_TIPO,
          tesoura: QTD_INICIAL_POR_TIPO,
        });
        setEscolhas({});
        setTipoVencedorRodada(null);
        setVencedoresRodada([]);
        if (typeof dados.numeroRodada === 'number') setNumeroRodada(dados.numeroRodada);
        setFase('ESCOLHA');
        tocarSom('troca-papel');
      }
    };

    const aoEstadoPpt = (estado) => {
      if (!estado) return;
      if (Array.isArray(estado.jogadores)) setJogadoresSala(estado.jogadores);
      if (estado.escolhas) setEscolhas(estado.escolhas);
      if (estado.placarGeral) setPlacarGeral(estado.placarGeral);
      if (estado.fase) setFase(estado.fase);
    };

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-ppt', aoEstadoPpt);
    socket.on('atualizar-sala', anunciarPresenca);

    anunciarPresenca();

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-ppt', aoEstadoPpt);
      socket.off('atualizar-sala', anunciarPresenca);
    };
  }, [socket, codigoSala, meuId, souAdmin]);

  // =====================================================================
  // LOOP DE ANIMAÇÃO 2D + COLISÃO DVD (PAREDES, VÉRTICES E PEÇAS)
  // =====================================================================
  useEffect(() => {
    let animFrameId;
    let ultimoTempo = performance.now();

    const gerarFaiscas = (x, y, cor, qtd = 8) => {
      for (let i = 0; i < qtd; i++) {
        const ang = (Math.PI * 2 * i) / qtd + Math.random() * 0.4;
        const vel = 45 + Math.random() * 115;
        particulasRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * vel,
          vy: Math.sin(ang) * vel,
          raio: 2.2 + Math.random() * 2.5,
          cor,
          vida: 0.35 + Math.random() * 0.2,
        });
      }
    };

    const finalizarBatalha = (tipoSobrevivente, contagemFinal) => {
      setFase('FINALIZADO');
      setTipoVencedorRodada(tipoSobrevivente);

      const escolhasAtuais = escolhasRef.current;
      const jogadoresAtuais = jogadoresSalaRef.current;
      const ganhadores = jogadoresAtuais.filter((j) => escolhasAtuais[j.id] === tipoSobrevivente);
      setVencedoresRodada(ganhadores);

      const euVenci = escolhasAtuais[meuId] === tipoSobrevivente;
      tocarSom(euVenci ? 'vitoria' : 'derrota');

      setPlacarGeral((prev) => {
        const atualizado = { ...prev };
        for (const j of jogadoresAtuais) {
          const registroAtual = atualizado[j.id] || {
            id: j.id,
            nome: j.nome,
            pontos: 0,
            vitorias: 0,
          };
          const ganhou = escolhasAtuais[j.id] === tipoSobrevivente;
          atualizado[j.id] = {
            ...registroAtual,
            nome: j.nome,
            pontos: registroAtual.pontos + (ganhou ? PONTOS_POR_VITORIA : 0),
            vitorias: registroAtual.vitorias + (ganhou ? 1 : 0),
          };
        }

        if (socket && codigoSala && totalJogadores > 1) {
          socket.emit('acao-jogo', {
            codigoSala,
            dados: {
              subtipo: 'PPT_FIM',
              pecas: pecasRef.current,
              contagem: contagemFinal,
              tipoVencedor: tipoSobrevivente,
              vencedores: ganhadores,
              placarGeral: atualizado,
            },
          });
        }

        return atualizado;
      });
    };

    const desenharSimboloPedraCanvas = (ctx) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-6.5, 7.5);
      ctx.lineTo(-9.5, 0.5);
      ctx.lineTo(-5.5, -7);
      ctx.lineTo(3.5, -8.5);
      ctx.lineTo(9.5, -2.5);
      ctx.lineTo(7.5, 7);
      ctx.lineTo(0, 9.2);
      ctx.closePath();
      ctx.fillStyle = '#a8a29e';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#292524';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Faceta clara superior
      ctx.beginPath();
      ctx.moveTo(-5.5, -7);
      ctx.lineTo(3.5, -8.5);
      ctx.lineTo(1.8, -1);
      ctx.lineTo(-6, 0.5);
      ctx.closePath();
      ctx.fillStyle = '#e7e5e4';
      ctx.fill();

      // Faceta sombreada inferior direita
      ctx.beginPath();
      ctx.moveTo(1.8, -1);
      ctx.lineTo(9.5, -2.5);
      ctx.lineTo(7.5, 7);
      ctx.lineTo(0, 9.2);
      ctx.closePath();
      ctx.fillStyle = '#78716c';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-6, 0.5);
      ctx.lineTo(1.8, -1);
      ctx.lineTo(0, 9.2);
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    };

    const desenharArena = (ctx, pecas, efeitos, particulas) => {
      ctx.clearRect(0, 0, ARENA_SIZE, ARENA_SIZE);

      // Fundo da arena quadrada com bordas arredondadas
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(2, 2, ARENA_SIZE - 4, ARENA_SIZE - 4, CORNER_RADIUS);
      const grad = ctx.createRadialGradient(
        ARENA_SIZE / 2,
        ARENA_SIZE / 2,
        30,
        ARENA_SIZE / 2,
        ARENA_SIZE / 2,
        ARENA_SIZE * 0.72
      );
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.clip();

      // Grade tática sutil no fundo
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1;
      const passoGrade = 40;
      for (let g = passoGrade; g < ARENA_SIZE; g += passoGrade) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, ARENA_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, g);
        ctx.lineTo(ARENA_SIZE, g);
        ctx.stroke();
      }

      // Ondas de impacto quando uma peça converte a outra
      for (const ef of efeitos) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, ef.raio, 0, Math.PI * 2);
        ctx.strokeStyle = ef.cor;
        ctx.globalAlpha = Math.max(0, ef.alpha);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      // Partículas de faísca nas conversões e ricochetes
      for (const pt of particulas) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.vida * 2.2);
        ctx.fillStyle = pt.cor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.raio, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Desenho de cada peça (círculo estilizado + pedra vetorial ou emoji)
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const p of pecas) {
        const info = PECAS_INFO[p.tipo] || PECAS_INFO.pedra;
        const escala = 1 + p.convertFlash * 0.25 + p.wallFlash * 0.1;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(escala, escala);

        if (p.wallFlash > 0.05 || p.convertFlash > 0.05) {
          ctx.beginPath();
          ctx.arc(0, 0, PIECE_RADIUS + 4, 0, Math.PI * 2);
          ctx.fillStyle =
            p.convertFlash > 0.05 ? 'rgba(255, 255, 255, 0.32)' : 'rgba(250, 204, 21, 0.28)';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(0, 0, PIECE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = info.corFill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = info.corStroke;
        ctx.stroke();

        if (p.tipo === 'pedra') {
          desenharSimboloPedraCanvas(ctx);
        } else {
          ctx.font = '18px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
          ctx.fillText(info.emoji, 0, 1);
        }

        ctx.restore();
      }

      ctx.restore();

      // Borda externa arredondada da arena
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(2, 2, ARENA_SIZE - 4, ARENA_SIZE - 4, CORNER_RADIUS);
      ctx.lineWidth = 4;
      ctx.strokeStyle = faseRef.current === 'BATALHA' ? '#475569' : '#334155';
      ctx.stroke();
      ctx.restore();
    };

    const atualizarFisica = (dt, agoraMs) => {
      const pecas = pecasRef.current;
      const multVel = vel2xRef.current ? 1.95 : 1;
      const velocidadeAtual = BASE_SPEED * multVel;
      let houveConversao = false;
      let houveRicocheteParede = false;

      // 1. Movimento e ricochete nas paredes (arestas) e nos 4 cantos (vértices arredondados)
      for (const p of pecas) {
        normalizarVelocidadeDVD(p, velocidadeAtual);
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.wallFlash > 0) p.wallFlash = Math.max(0, p.wallFlash - dt * 4);
        if (p.convertFlash > 0) p.convertFlash = Math.max(0, p.convertFlash - dt * 3.5);

        let bateuParede = false;
        let bateuCanto = false;

        if (p.x - PIECE_RADIUS < 0) {
          p.x = PIECE_RADIUS;
          p.vx = Math.abs(p.vx);
          bateuParede = true;
        } else if (p.x + PIECE_RADIUS > ARENA_SIZE) {
          p.x = ARENA_SIZE - PIECE_RADIUS;
          p.vx = -Math.abs(p.vx);
          bateuParede = true;
        }

        if (p.y - PIECE_RADIUS < 0) {
          p.y = PIECE_RADIUS;
          p.vy = Math.abs(p.vy);
          bateuParede = true;
        } else if (p.y + PIECE_RADIUS > ARENA_SIZE) {
          p.y = ARENA_SIZE - PIECE_RADIUS;
          p.vy = -Math.abs(p.vy);
          bateuParede = true;
        }

        const emCantoX = p.x < CORNER_RADIUS || p.x > ARENA_SIZE - CORNER_RADIUS;
        const emCantoY = p.y < CORNER_RADIUS || p.y > ARENA_SIZE - CORNER_RADIUS;

        if (emCantoX && emCantoY) {
          const arcCx = p.x < CORNER_RADIUS ? CORNER_RADIUS : ARENA_SIZE - CORNER_RADIUS;
          const arcCy = p.y < CORNER_RADIUS ? CORNER_RADIUS : ARENA_SIZE - CORNER_RADIUS;
          const dx = p.x - arcCx;
          const dy = p.y - arcCy;
          const dist = Math.hypot(dx, dy);
          const raioMaxCentro = CORNER_RADIUS - PIECE_RADIUS;

          if (dist > raioMaxCentro && dist > 0.0001) {
            const nx = dx / dist;
            const ny = dy / dist;
            p.x = arcCx + nx * raioMaxCentro;
            p.y = arcCy + ny * raioMaxCentro;

            const dot = p.vx * nx + p.vy * ny;
            if (dot > 0) {
              p.vx -= 2 * dot * nx;
              p.vy -= 2 * dot * ny;
            }
            bateuParede = true;
            bateuCanto = true;
          }
        }

        if (bateuParede) {
          p.wallFlash = 1;
          houveRicocheteParede = true;
          normalizarVelocidadeDVD(p, velocidadeAtual);
          if (bateuCanto) {
            gerarFaiscas(p.x, p.y, '#fde047', 4);
          }
        }
      }

      if (houveRicocheteParede && agoraMs - ultimoSomParedeRef.current > 180) {
        ultimoSomParedeRef.current = agoraMs;
        tocarSom('peca-mover');
      }

      // 2. Colisão entre peças + transformação (Pedra <-> Papel <-> Tesoura)
      const diam = PIECE_RADIUS * 2;
      for (let i = 0; i < pecas.length; i++) {
        for (let j = i + 1; j < pecas.length; j++) {
          const a = pecas[i];
          const b = pecas[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);

          if (dist < diam) {
            const nx = dist > 0.0001 ? dx / dist : 1;
            const ny = dist > 0.0001 ? dy / dist : 0;
            const sobreposicao = (diam - dist) / 2 + 0.4;

            a.x -= nx * sobreposicao;
            a.y -= ny * sobreposicao;
            b.x += nx * sobreposicao;
            b.y += ny * sobreposicao;

            const dvx = b.vx - a.vx;
            const dvy = b.vy - a.vy;
            const velRelNormal = dvx * nx + dvy * ny;
            if (velRelNormal < 0) {
              a.vx += velRelNormal * nx;
              a.vy += velRelNormal * ny;
              b.vx -= velRelNormal * nx;
              b.vy -= velRelNormal * ny;
              normalizarVelocidadeDVD(a, velocidadeAtual);
              normalizarVelocidadeDVD(b, velocidadeAtual);
            }

            const vencedor = quemVenceColisao(a.tipo, b.tipo);
            if (vencedor) {
              if (a.tipo !== vencedor) {
                a.tipo = vencedor;
                a.convertFlash = 1;
              }
              if (b.tipo !== vencedor) {
                b.tipo = vencedor;
                b.convertFlash = 1;
              }
              houveConversao = true;

              const cx = (a.x + b.x) / 2;
              const cy = (a.y + b.y) / 2;
              const corVencedor = PECAS_INFO[vencedor].corFill;

              efeitosRef.current.push({
                x: cx,
                y: cy,
                raio: PIECE_RADIUS * 0.8,
                alpha: 0.9,
                cor: corVencedor,
              });
              gerarFaiscas(cx, cy, corVencedor, 7);
            }
          }
        }
      }

      efeitosRef.current = efeitosRef.current
        .map((ef) => ({
          ...ef,
          raio: ef.raio + dt * 95,
          alpha: ef.alpha - dt * 2.6,
        }))
        .filter((ef) => ef.alpha > 0);

      particulasRef.current = particulasRef.current
        .map((pt) => ({
          ...pt,
          x: pt.x + pt.vx * dt,
          y: pt.y + pt.vy * dt,
          vx: pt.vx * 0.92,
          vy: pt.vy * 0.92,
          vida: pt.vida - dt,
        }))
        .filter((pt) => pt.vida > 0);

      const novaContagem = contarTipos(pecas);

      if (houveConversao && agoraMs - ultimoSomConversaoRef.current > 120) {
        ultimoSomConversaoRef.current = agoraMs;
        const maxAtual = Math.max(novaContagem.pedra, novaContagem.papel, novaContagem.tesoura);
        const comboNivel = maxAtual >= 24 ? 5 : maxAtual >= 18 ? 3 : 1;
        tocarSom('acerto', { combo: comboNivel });
      }

      setContagemPecas((prev) =>
        prev.pedra === novaContagem.pedra &&
        prev.papel === novaContagem.papel &&
        prev.tesoura === novaContagem.tesoura
          ? prev
          : novaContagem
      );

      const tiposRestantes = LISTA_TIPOS.filter((t) => novaContagem[t] > 0);
      if (tiposRestantes.length === 1) {
        finalizarBatalha(tiposRestantes[0], novaContagem);
      }
    };

    const tick = (agora) => {
      const dt = Math.min((agora - ultimoTempo) / 1000, 0.05);
      ultimoTempo = agora;
      const agoraMs = Date.now();

      if (faseRef.current === 'BATALHA') {
        if (souAdmin || totalJogadores <= 1) {
          atualizarFisica(dt, agoraMs);

          if (socket && codigoSala && totalJogadores > 1 && agora - ultimoSyncRef.current > 55) {
            ultimoSyncRef.current = agora;
            socket.emit('acao-jogo', {
              codigoSala,
              dados: {
                subtipo: 'PPT_FRAME',
                pecas: pecasRef.current,
                contagem: contarTipos(pecasRef.current),
              },
            });
          }
        } else {
          for (const p of pecasRef.current) {
            p.x = Math.max(PIECE_RADIUS, Math.min(ARENA_SIZE - PIECE_RADIUS, p.x + p.vx * dt));
            p.y = Math.max(PIECE_RADIUS, Math.min(ARENA_SIZE - PIECE_RADIUS, p.y + p.vy * dt));
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const tamBuffer = ARENA_SIZE * dpr;
        if (canvas.width !== tamBuffer || canvas.height !== tamBuffer) {
          canvas.width = tamBuffer;
          canvas.height = tamBuffer;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          desenharArena(ctx, pecasRef.current, efeitosRef.current, particulasRef.current);
          ctx.restore();
        }
      }

      animFrameId = requestAnimationFrame(tick);
    };

    animFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrameId);
  }, [souAdmin, totalJogadores, socket, codigoSala, meuId]);

  // =====================================================================
  // AÇÕES DO JOGADOR E DO ADMIN
  // =====================================================================
  const selecionarMinhaPeca = (tipoPeca, idx = 0) => {
    if (fase !== 'ESCOLHA') return;
    tocarSom('selecionar', { tom: idx + 1 });
    setEscolhas((prev) => ({ ...prev, [meuId]: tipoPeca }));

    if (socket && codigoSala && totalJogadores > 1) {
      socket.emit('acao-jogo', {
        codigoSala,
        dados: {
          subtipo: 'PPT_ESCOLHA',
          jogadorId: meuId,
          peca: tipoPeca,
        },
      });
    }
  };

  const iniciarBatalha = () => {
    if (!souAdmin) return;
    if (!escolhas[meuId]) {
      tocarSom('erro');
      return;
    }

    const novasPecas = criarPecasIniciais();
    pecasRef.current = novasPecas;
    efeitosRef.current = [];
    particulasRef.current = [];
    const contagemInicial = contarTipos(novasPecas);
    setContagemPecas(contagemInicial);
    setTipoVencedorRodada(null);
    setVencedoresRodada([]);
    setFase('BATALHA');
    tocarSom('inicio-partida');

    if (socket && codigoSala && totalJogadores > 1) {
      socket.emit('acao-jogo', {
        codigoSala,
        dados: {
          subtipo: 'PPT_INICIAR',
          pecas: novasPecas,
          escolhas,
          numeroRodada,
        },
      });
    }
  };

  const prepararProximaRodada = () => {
    if (!souAdmin) return;
    const proxRodada = numeroRodada + 1;
    pecasRef.current = criarPecasIniciais();
    efeitosRef.current = [];
    particulasRef.current = [];
    setContagemPecas({
      pedra: QTD_INICIAL_POR_TIPO,
      papel: QTD_INICIAL_POR_TIPO,
      tesoura: QTD_INICIAL_POR_TIPO,
    });
    setEscolhas({});
    setTipoVencedorRodada(null);
    setVencedoresRodada([]);
    setNumeroRodada(proxRodada);
    setFase('ESCOLHA');
    tocarSom('troca-papel');

    if (socket && codigoSala && totalJogadores > 1) {
      socket.emit('acao-jogo', {
        codigoSala,
        dados: {
          subtipo: 'PPT_NOVA_RODADA',
          numeroRodada: proxRodada,
        },
      });
    }
  };

  // =====================================================================
  // DADOS DERIVADOS PARA EXIBIÇÃO
  // =====================================================================
  const minhaEscolha = escolhas[meuId] || null;
  const todosEscolheram =
    jogadoresSala.length > 0 && jogadoresSala.every((j) => Boolean(escolhas[j.id]));

  const rankingPlacar = useMemo(() => {
    return Object.values(placarGeral).sort(
      (a, b) => b.pontos - a.pontos || b.vitorias - a.vitorias
    );
  }, [placarGeral]);

  const totalPecasCampo =
    contagemPecas.pedra + contagemPecas.papel + contagemPecas.tesoura || 30;

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-3 sm:p-4 relative">
      <button
        type="button"
        onClick={voltarHome}
        className="absolute top-4 left-4 flex items-center gap-2 text-slate-400 hover:text-white transition cursor-pointer z-20"
      >
        <ArrowLeft size={20} /> Sair da Sala
      </button>

      <div className="bg-slate-800 p-4 sm:p-6 rounded-2xl shadow-2xl max-w-5xl w-full border border-slate-700 mt-8 sm:mt-4">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-amber-400 flex items-center gap-2">
            <Swords className="text-rose-400" /> Pedra, Papel e Tesoura
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAlternarSom}
              title={mudo ? 'Ativar trilha e efeitos sonoros' : 'Silenciar jogo'}
              className="bg-slate-900 hover:bg-slate-700 px-2.5 py-1.5 rounded-full border border-slate-700 text-xs text-slate-300 inline-flex items-center gap-1 cursor-pointer transition"
            >
              {mudo ? (
                <VolumeX size={14} className="text-rose-400" />
              ) : (
                <Volume2 size={14} className="text-emerald-400" />
              )}
              <span className="hidden sm:inline">{mudo ? 'Mudo' : 'Som'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                tocarSom('clique');
                setVelocidade2x((v) => !v);
              }}
              className={`px-3 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition ${
                velocidade2x
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <FastForward size={13} /> {velocidade2x ? 'Velocidade 2x' : 'Velocidade 1x'}
            </button>

            <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-emerald-300">
              <Users size={14} /> {totalNaSala} / 3 {totalNaSala === 1 ? 'jogador (Solo)' : 'jogadores'}
            </span>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400 mb-4">
          {codigoSala ? (
            <>
              Sala: <span className="font-mono text-amber-300 font-bold">{codigoSala}</span> ·{' '}
            </>
          ) : null}
          Rodada #{numeroRodada} · 10 Pedra · 10 Papel · 10 Tesoura · Quem escolher a peça
          sobrevivente vence!
        </div>

        {/* PLACAR AO VIVO DA QUANTIDADE DE PEÇAS NA ARENA */}
        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-3.5 mb-5 space-y-2.5">
          <div className="grid grid-cols-3 gap-2.5">
            {LISTA_TIPOS.map((tipo) => {
              const info = PECAS_INFO[tipo];
              const qtd = contagemPecas[tipo];
              const minhaAposta = minhaEscolha === tipo;
              const ehCampea = fase === 'FINALIZADO' && tipoVencedorRodada === tipo;

              return (
                <div
                  key={tipo}
                  className={`rounded-xl px-3 py-2 border flex items-center justify-between transition ${
                    qtd === 0
                      ? 'bg-slate-950/60 border-slate-800 opacity-45'
                      : ehCampea
                      ? `${info.corBg} border-amber-400 ring-2 ring-amber-400/50`
                      : minhaAposta
                      ? `${info.corBg} ${info.corBorda} ring-1 ring-white/40`
                      : 'bg-slate-800/80 border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <IconePecaPPT tipo={tipo} className="w-6 h-6 text-xl sm:text-2xl" />
                    <div className="min-w-0">
                      <span className={`text-xs font-bold block truncate ${info.corTexto}`}>
                        {info.nome}
                      </span>
                      {minhaAposta && (
                        <span className="text-[10px] text-emerald-300 font-semibold block">
                          Sua peça
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="font-mono text-lg sm:text-xl font-black text-white">
                    {qtd}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Barra visual proporcional das 30 peças */}
          <div className="w-full h-2.5 rounded-full overflow-hidden bg-slate-800 flex">
            {LISTA_TIPOS.map((tipo) => {
              const pct = (contagemPecas[tipo] / totalPecasCampo) * 100;
              return (
                <div
                  key={tipo}
                  style={{ width: `${pct}%` }}
                  className={`${PECAS_INFO[tipo].corBarra} transition-all duration-150`}
                />
              );
            })}
          </div>
        </div>

        {/* GRADE PRINCIPAL: CAMPO DE BATALHA (ARENA) + PLACAR DE PONTUAÇÃO */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* COLUNA ESQUERDA: ESCOLHA + ARENA QUADRADA COM BORDAS ARREDONDADAS */}
          <div className="lg:col-span-8 space-y-4">
            {/* Painel de Escolha de Peça (antes da batalha iniciar) */}
            {fase === 'ESCOLHA' && (
              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-4">
                <div className="text-center space-y-1">
                  <h2 className="text-sm sm:text-base font-bold text-amber-300">
                    Escolha a sua peça para a Rodada #{numeroRodada}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Papel converte Pedra · Tesoura converte Papel · Pedra converte Tesoura
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
                  {LISTA_TIPOS.map((tipo, idx) => {
                    const info = PECAS_INFO[tipo];
                    const selecionada = minhaEscolha === tipo;
                    const jogadoresNestaPeca = jogadoresSala.filter((j) => escolhas[j.id] === tipo);

                    return (
                      <button
                        key={tipo}
                        type="button"
                        onClick={() => selecionarMinhaPeca(tipo, idx)}
                        className={`rounded-2xl p-3.5 border-2 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                          selecionada
                            ? `${info.corBg} ${info.corBorda} scale-105 shadow-lg`
                            : 'bg-slate-800 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        <IconePecaPPT tipo={tipo} className="w-9 h-9 text-3xl sm:text-4xl" />
                        <span className={`text-xs sm:text-sm font-extrabold ${info.corTexto}`}>
                          {info.nome}
                        </span>
                        <span className="text-[10px] text-slate-400">10 peças</span>

                        {jogadoresNestaPeca.length > 0 && (
                          <div className="flex flex-wrap justify-center gap-1 mt-1">
                            {jogadoresNestaPeca.map((j) => (
                              <span
                                key={j.id}
                                className="text-[10px] bg-slate-950/90 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded-full"
                              >
                                {j.id === meuId ? 'Você' : j.nome}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="text-center pt-1">
                  {souAdmin ? (
                    <button
                      type="button"
                      onClick={iniciarBatalha}
                      disabled={!minhaEscolha || (totalNaSala > 1 && !todosEscolheram)}
                      className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold px-6 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-lg text-sm"
                    >
                      <Play size={17} />
                      {!minhaEscolha
                        ? 'Escolha Pedra, Papel ou Tesoura acima'
                        : totalNaSala > 1 && !todosEscolheram
                        ? 'Aguardando os outros jogadores escolherem...'
                        : 'Iniciar Batalha!'}
                    </button>
                  ) : (
                    <p className="text-xs text-amber-300 animate-pulse">
                      {minhaEscolha
                        ? 'Peça escolhida! Aguardando o Admin iniciar a batalha...'
                        : 'Escolha uma peça acima para participar da rodada!'}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Banner de Resultado ao Terminar a Rodada */}
            {fase === 'FINALIZADO' && tipoVencedorRodada && (
              <div className="bg-slate-900 border-2 border-amber-400/75 rounded-2xl p-4 text-center space-y-2.5 shadow-[0_0_25px_rgba(245,158,11,0.18)]">
                <div className="flex items-center justify-center gap-2 text-base sm:text-lg font-extrabold text-amber-300">
                  <Crown size={24} className="text-amber-400 shrink-0 animate-bounce" />
                  <span className="inline-flex items-center gap-1.5">
                    <IconePecaPPT tipo={tipoVencedorRodada} className="w-6 h-6 text-xl" />
                    {PECAS_INFO[tipoVencedorRodada].nome} dominou toda a arena!
                  </span>
                </div>

                {vencedoresRodada.length > 0 ? (
                  <p className="text-xs sm:text-sm text-emerald-300 font-semibold flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={16} />
                    Vencedor{vencedoresRodada.length > 1 ? 'es' : ''}:{' '}
                    {vencedoresRodada
                      .map((v) => (v.id === meuId ? `${v.nome} (Você)` : v.nome))
                      .join(', ')}{' '}
                    (+{PONTOS_POR_VITORIA} pts)
                  </p>
                ) : (
                  <p className="text-xs text-slate-300">
                    Ninguém escolheu <strong>{PECAS_INFO[tipoVencedorRodada].nome}</strong> nesta
                    rodada — nenhum ponto distribuído.
                  </p>
                )}

                {souAdmin ? (
                  <button
                    type="button"
                    onClick={prepararProximaRodada}
                    className="bg-emerald-600 hover:bg-emerald-500 transition font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw size={16} /> Jogar Novamente (Rodada #{numeroRodada + 1})
                  </button>
                ) : (
                  <p className="text-xs text-slate-400">
                    Aguardando o Admin iniciar a próxima rodada...
                  </p>
                )}
              </div>
            )}

            {/* CAMPO DE BATALHA QUADRADO COM BORDAS ARREDONDADAS */}
            <div className="w-full max-w-[520px] aspect-square mx-auto relative">
              <canvas
                ref={canvasRef}
                className="w-full h-full block rounded-[46px] shadow-[0_0_40px_rgba(15,23,42,0.9)]"
              />

              {fase === 'BATALHA' && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-slate-950/85 border border-slate-700 px-3 py-1 rounded-full text-[11px] text-slate-300 flex items-center gap-1.5 pointer-events-none">
                  <Sparkles size={12} className="text-amber-400" /> Batalha em andamento...
                </div>
              )}
            </div>
          </div>

          {/* COLUNA DIREITA: PLACAR DE PONTUAÇÃO E VITÓRIAS + JOGADORES DA SALA */}
          <div className="lg:col-span-4 space-y-4">
            {/* 1. PLACAR GERAL (PONTUAÇÃO E QUANTAS VEZES GANHOU) */}
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Trophy size={15} className="text-amber-400" /> Placar Geral
                </h2>
                <span className="text-[11px] text-slate-400">Pontos & Vitórias</span>
              </div>

              <div className="divide-y divide-slate-800 text-xs">
                {rankingPlacar.map((reg, idx) => {
                  const escolhaAtual = escolhas[reg.id];
                  const ganhouUltima =
                    fase === 'FINALIZADO' &&
                    tipoVencedorRodada &&
                    escolhaAtual === tipoVencedorRodada;

                  return (
                    <div
                      key={reg.id}
                      className={`py-2.5 px-2 flex items-center justify-between gap-2 ${
                        ganhouUltima
                          ? 'bg-emerald-500/15 rounded-xl'
                          : reg.id === meuId
                          ? 'bg-slate-800/70 rounded-xl'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-mono font-bold text-[11px] shrink-0 ${
                            idx === 0 && reg.pontos > 0
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {idx + 1}º
                        </span>

                        <div className="min-w-0">
                          <div className="font-semibold text-slate-100 truncate flex items-center gap-1.5">
                            <span>{reg.id === meuId ? `${reg.nome} (Você)` : reg.nome}</span>
                            {escolhaAtual && (
                              <span title={`Escolheu ${PECAS_INFO[escolhaAtual]?.nome}`}>
                                <IconePecaPPT tipo={escolhaAtual} className="w-4 h-4 text-sm" />
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {reg.vitorias} {reg.vitorias === 1 ? 'vitória' : 'vitórias'}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <strong className="font-mono text-amber-400 text-sm block">
                          {reg.pontos} pts
                        </strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. RESUMO DAS REGRAS DO CAMPO */}
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-2 text-xs text-slate-300">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Regras da Arena
              </h3>
              <ul className="space-y-1.5 text-[11px] text-slate-400">
                <li>
                  • <strong className="text-slate-200">1 a 3 jogadores:</strong> funciona tanto
                  sozinho quanto com amigos na sala.
                </li>
                <li>
                  • <strong className="text-slate-200">30 peças no total:</strong> 10 Pedra, 10
                  Papel e 10 Tesoura.
                </li>
                <li>
                  • <strong className="text-slate-200">Conversão ao toque:</strong> Papel cobre
                  Pedra, Tesoura corta Papel e Pedra quebra Tesoura.
                </li>
                <li>
                  • <strong className="text-slate-200">Vitória:</strong> vence quem escolheu o tipo
                  de peça que dominar toda a arena (+{PONTOS_POR_VITORIA} pts).
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
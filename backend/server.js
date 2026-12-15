import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const salas = new Map();

// Limite máximo de jogadores por jogo (inclui o admin)
const LIMITES = {
  adivinha: 2,
  stop: 4,
  velha: 2,
  dama: 2,
  xadrez: 2,
  forca: 2,
  domino: 4,
  'caca-palavra': 30,
  cruzadinha: 30,
  memoria: 4,
  minhoca: 8,
  uno: 10,
  'batalha-naval': 2,
  'pedra-papel-tesoura': 3,
  'quebra-cabeca': 1,
  'duck-hunt': 1, // Revoada Retrô (solo: o App não gera sala nem código)
  hillside: 4,
};

// Tempo (ms) que a vaga de quem desconectou fica reservada antes de ser liberada
const GRACE_MS = 60_000;

function montarJogadoresSala(sala) {
  return sala.jogadores.map((id, i) => ({
    id,
    nome: i === 0 ? 'Admin' : `Jogador ${i + 1}`,
  }));
}

function embaralharLista(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// --- CONFIGURAÇÕES DO JOGO DA VELHA ---
function novoEstadoVelha({ placar = { admin: 0, convidado: 0, empates: 0 }, primeiraPartida = false } = {}) {
  const simboloAdmin = Math.random() < 0.5 ? 'X' : 'O';
  const simboloConvidado = simboloAdmin === 'X' ? 'O' : 'X';
  const turnoSimbolo = primeiraPartida
    ? simboloAdmin
    : Math.random() < 0.5
    ? 'X'
    : 'O';

  return {
    tabuleiro: Array(9).fill(null),
    simboloAdmin,
    simboloConvidado,
    turnoSimbolo,
    vencedorSimbolo: null,
    linhaVencedora: [],
    empate: false,
    placar,
  };
}

// --- CONFIGURAÇÕES DO JOGO DE DAMAS (REGRA BRASILEIRA) ---
function criarTabuleiroDama(corTop, corBottom) {
  const grade = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let l = 0; l < 8; l++) {
    for (let c = 0; c < 8; c++) {
      if ((l + c) % 2 !== 1) continue;
      if (l <= 2) {
        grade[l][c] = { cor: corTop, dama: false, lado: 'top' };
      } else if (l >= 5) {
        grade[l][c] = { cor: corBottom, dama: false, lado: 'bottom' };
      }
    }
  }
  return grade;
}

function novoEstadoDama({ placar = { admin: 0, convidado: 0 }, primeiraPartida = true } = {}) {
  if (primeiraPartida) {
    return {
      fase: 'ESCOLHA_COR',
      corAdmin: 'preto',
      corConvidado: 'branco',
      turnoCor: 'preto',
      grade: criarTabuleiroDama('branco', 'preto'),
      vencedorPapel: null,
      vencedorCor: null,
      motivoFim: '',
      placar,
      ultimaAnimacao: null,
    };
  }

  const corAdmin = Math.random() < 0.5 ? 'preto' : 'branco';
  const corConvidado = corAdmin === 'preto' ? 'branco' : 'preto';
  const turnoCor = Math.random() < 0.5 ? 'preto' : 'branco';

  return {
    fase: 'JOGANDO',
    corAdmin,
    corConvidado,
    turnoCor,
    grade: criarTabuleiroDama(corConvidado, corAdmin),
    vencedorPapel: null,
    vencedorCor: null,
    motivoFim: '',
    placar,
    ultimaAnimacao: null,
  };
}

// --- CONFIGURAÇÕES DO JOGO DE XADREZ (REGRA BRASILEIRA) ---
const ORDEM_RETA_XADREZ = ['torre', 'cavalo', 'bispo', 'dama', 'rei', 'bispo', 'cavalo', 'torre'];

function criarTabuleiroXadrez(corTop, corBottom) {
  const grade = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    grade[0][c] = { tipo: ORDEM_RETA_XADREZ[c], cor: corTop, lado: 'top', moveu: false };
    grade[1][c] = { tipo: 'peao', cor: corTop, lado: 'top', moveu: false };

    grade[6][c] = { tipo: 'peao', cor: corBottom, lado: 'bottom', moveu: false };
    grade[7][c] = { tipo: ORDEM_RETA_XADREZ[c], cor: corBottom, lado: 'bottom', moveu: false };
  }
  return grade;
}

function novoEstadoXadrez({ placar = { admin: 0, convidado: 0, empates: 0 }, primeiraPartida = true } = {}) {
  if (primeiraPartida) {
    return {
      fase: 'ESCOLHA_COR',
      corAdmin: 'bege',
      corConvidado: 'preto',
      turnoCor: 'bege',
      grade: criarTabuleiroXadrez('preto', 'bege'),
      enPassantAlvo: null,
      emXeque: false,
      vencedorPapel: null,
      vencedorCor: null,
      motivoFim: '',
      placar,
      ultimaAnimacao: null,
    };
  }

  const corAdmin = Math.random() < 0.5 ? 'preto' : 'bege';
  const corConvidado = corAdmin === 'preto' ? 'bege' : 'preto';
  const turnoCor = Math.random() < 0.5 ? 'preto' : 'bege';

  return {
    fase: 'JOGANDO',
    corAdmin,
    corConvidado,
    turnoCor,
    grade: criarTabuleiroXadrez(corConvidado, corAdmin),
    enPassantAlvo: null,
    emXeque: false,
    vencedorPapel: null,
    vencedorCor: null,
    motivoFim: '',
    placar,
    ultimaAnimacao: null,
  };
}

// --- CONFIGURAÇÕES DO JOGO DA FORCA ---
function novoEstadoForca({ placar = { admin: 0, convidado: 0 }, primeiraPartida = true } = {}) {
  const papelPalavra = primeiraPartida
    ? 'admin'
    : Math.random() < 0.5
    ? 'admin'
    : 'convidado';

  return {
    fase: 'ESCOLHENDO_PALAVRA',
    papelPalavra,
    palavraSecreta: '',
    letrasCorretas: [],
    letrasErradas: [],
    letraPendente: null,
    vencedorPapel: null,
    motivoFim: '',
    placar,
    ultimaAnimacao: null,
  };
}

// --- CONFIGURAÇÕES DO JOGO DE DOMINÓ (TRADICIONAL / MODO RECREATIVO) ---
function criarBaralhoDomino28() {
  const pecas = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      pecas.push({ id: `${a}-${b}`, a, b, exposta: false });
    }
  }
  return embaralharLista(pecas);
}

function novoEstadoDomino({ jogadores = [], placar = {}, numeroPartida = 1, iniciarDireto = false } = {}) {
  if (!iniciarDireto || jogadores.length < 2) {
    return {
      fase: 'AGUARDANDO_INICIO',
      jogadores,
      numeroPartida,
      maos: {},
      monte: [],
      mesa: [],
      pontaEsquerda: null,
      pontaDireita: null,
      turnoIndex: 0,
      jogadaSuspeita: null,
      vencedorInfo: null,
      motivoFim: '',
      placar,
      ultimaAnimacao: null,
    };
  }

  const baralho = criarBaralhoDomino28();
  const maos = {};
  jogadores.forEach((j, idx) => {
    maos[j.id] = baralho.slice(idx * 7, (idx + 1) * 7);
  });
  const monte = baralho.slice(jogadores.length * 7);
  const turnoIndex =
    numeroPartida === 1 ? 0 : Math.floor(Math.random() * jogadores.length);

  return {
    fase: 'JOGANDO',
    jogadores,
    numeroPartida,
    maos,
    monte,
    mesa: [],
    pontaEsquerda: null,
    pontaDireita: null,
    turnoIndex,
    jogadaSuspeita: null,
    vencedorInfo: null,
    motivoFim: '',
    placar,
    ultimaAnimacao: null,
  };
}

// --- CONFIGURAÇÕES DO CAÇA-PALAVRAS (2 A 30 JOGADORES) ---
function novoEstadoCacaPalavra({ jogadores = [], placar = {} } = {}) {
  const progressoJogadores = {};
  jogadores.forEach((j) => {
    progressoJogadores[j.id] = {
      nome: j.nome,
      encontradas: [],
      concluiuEmMs: null,
    };
  });

  return {
    fase: 'CONFIGURANDO_PALAVRAS',
    jogadores,
    palavrasAlvo: [],
    grade: [],
    posicoesPalavras: [],
    inicioRodadaTs: null,
    progressoJogadores,
    classificacao: [],
    vencedorInfo: null,
    placar,
  };
}

// --- CONFIGURAÇÕES DA CRUZADINHA (2 A 30 JOGADORES) ---
function novoEstadoCruzadinha({ jogadores = [], placar = {} } = {}) {
  const progressoJogadores = {};
  jogadores.forEach((j) => {
    progressoJogadores[j.id] = {
      nome: j.nome,
      resolvidas: [],
      concluiuEmMs: null,
    };
  });

  return {
    fase: 'CONFIGURANDO_CRUZADINHA',
    jogadores,
    grade: [],
    palavrasCruzadas: [],
    inicioRodadaTs: null,
    progressoJogadores,
    classificacao: [],
    vencedorInfo: null,
    placar,
  };
}

// --- CONFIGURAÇÕES DO JOGO DA MEMÓRIA (2 A 4 JOGADORES) ---
function novoEstadoMemoria({ jogadores = [], placar = {}, numeroPartida = 1 } = {}) {
  const paresPorJogador = {};
  jogadores.forEach((j) => {
    paresPorJogador[j.id] = {
      nome: j.nome,
      pares: 0,
      ultimaConquistaTs: 0,
    };
  });

  const turnoInicial =
    jogadores.length > 0 ? (numeroPartida - 1) % jogadores.length : 0;

  return {
    fase: 'CONFIGURANDO_CARTAS',
    jogadores,
    numeroPartida,
    cartas: [],
    cartasViradasIds: [],
    bloqueadoVirada: false,
    turnoIndex: turnoInicial,
    paresPorJogador,
    vencedorInfo: null,
    placar,
    ultimaAnimacao: null,
  };
}

// --- CONFIGURAÇÕES DO JOGO DA MINHOCA (2 A 8 JOGADORES, 16 FRUTAS, 5 VIDAS) ---
const FRUTAS_VALIDAS_MINHOCA = new Set([
  'melancia',
  'uva',
  'morango',
  'banana',
  'laranja',
  'abacaxi',
  'kiwi',
  'limao',
  'mirtilo',
  'maca_verde',
  'pessego',
  'pitaya',
  'coco',
  'cereja',
  'manga',
  'maracuja',
]);

function formatarTagMinhoca(indice) {
  return `Player${String(indice).padStart(2, '0')}`;
}

function novoEstadoMinhoca({ jogadores = [], placar = {} } = {}) {
  const jogadoresMinhoca = jogadores.map((j, idx) => ({
    id: j.id,
    tag: formatarTagMinhoca(idx),
    frutaId: null,
    vidas: 5,
    pontos: 0,
    abates: 0,
    ativoNaPartida: true,
    eliminadoOrdem: null,
    trilha: [],
    angulo: 0,
  }));

  return {
    fase: 'ESCOLHENDO_FRUTA',
    jogadores: jogadoresMinhoca,
    orbes: [],
    vencedorInfo: null,
    contadorEliminados: 0,
    placar,
  };
}

function verificarFimDeRodadaMinhoca(sala) {
  const st = sala.estadoMinhoca;
  if (!st || st.fase !== 'JOGANDO') return;

  const vivos = st.jogadores.filter((j) => j.ativoNaPartida && (j.vidas ?? 0) > 0);
  if (vivos.length <= 1) {
    st.fase = 'FINALIZADO';
    const campeao =
      vivos[0] ||
      [...st.jogadores].sort((a, b) => (b.eliminadoOrdem ?? 0) - (a.eliminadoOrdem ?? 0))[0] ||
      null;

    if (campeao) {
      st.vencedorInfo = {
        id: campeao.id,
        tag: campeao.tag,
        frutaId: campeao.frutaId,
        abates: campeao.abates || 0,
      };
      st.placar[campeao.tag] = (st.placar[campeao.tag] || 0) + 1;
    }
  }
}

// --- CONFIGURAÇÕES DO JOGO UNO OFICIAL (2 A 10 JOGADORES, 108 CARTAS) ---
const CORES_VALIDAS_UNO = new Set(['vermelho', 'azul', 'verde', 'amarelo']);
const NOMES_CORES_UNO = {
  vermelho: 'Vermelho',
  azul: 'Azul',
  verde: 'Verde',
  amarelo: 'Amarelo',
  preto: 'Coringa',
};

function criarBaralhoUnoServer108() {
  const coresBase = ['vermelho', 'azul', 'verde', 'amarelo'];
  const baralho = [];
  let seq = 1;

  for (const cor of coresBase) {
    baralho.push({ id: `uno-${seq++}-${cor}-0`, cor, tipo: 'numero', valor: '0', pontos: 0 });
    for (let n = 1; n <= 9; n++) {
      for (let copia = 0; copia < 2; copia++) {
        baralho.push({
          id: `uno-${seq++}-${cor}-${n}-${copia}`,
          cor,
          tipo: 'numero',
          valor: String(n),
          pontos: n,
        });
      }
    }
    const especiais = [
      { tipo: 'mais2', valor: '+2', pontos: 20 },
      { tipo: 'inverter', valor: 'inverter', pontos: 20 },
      { tipo: 'bloquear', valor: 'bloquear', pontos: 20 },
    ];
    for (const esp of especiais) {
      for (let copia = 0; copia < 2; copia++) {
        baralho.push({
          id: `uno-${seq++}-${cor}-${esp.tipo}-${copia}`,
          cor,
          tipo: esp.tipo,
          valor: esp.valor,
          pontos: esp.pontos,
        });
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    baralho.push({
      id: `uno-${seq++}-coringa-${i}`,
      cor: 'preto',
      tipo: 'coringa',
      valor: 'coringa',
      pontos: 50,
    });
    baralho.push({
      id: `uno-${seq++}-coringa4-${i}`,
      cor: 'preto',
      tipo: 'coringa4',
      valor: 'coringa4',
      pontos: 50,
    });
  }

  return baralho;
}

function formatarNomeCartaUno(carta) {
  if (!carta) return '';
  const nomeCor = NOMES_CORES_UNO[carta.cor] || '';
  if (carta.tipo === 'numero') return `${carta.valor} ${nomeCor}`;
  if (carta.tipo === 'mais2') return `+2 ${nomeCor}`;
  if (carta.tipo === 'inverter') return `Inverter ${nomeCor}`;
  if (carta.tipo === 'bloquear') return `Pular ${nomeCor}`;
  if (carta.tipo === 'coringa') return 'Coringa';
  if (carta.tipo === 'coringa4') return 'Coringa +4';
  return String(carta.valor || '');
}

function cartaUnoCompativelServer(carta, cartaTopo, corAtiva) {
  if (!carta || !cartaTopo) return true;
  if (carta.cor === 'preto') return true;
  if (corAtiva && carta.cor === corAtiva) return true;
  if (carta.valor === cartaTopo.valor) return true;
  return false;
}

function calcularPontosCartaUno(carta) {
  if (!carta) return 0;
  if (typeof carta.pontos === 'number') return carta.pontos;
  if (carta.tipo === 'numero') return Number(carta.valor) || 0;
  if (carta.tipo === 'mais2' || carta.tipo === 'inverter' || carta.tipo === 'bloquear') return 20;
  if (carta.tipo === 'coringa' || carta.tipo === 'coringa4') return 50;
  return 0;
}

function comprarCartasDoMonteUno(st, quantidade) {
  const compradas = [];
  for (let i = 0; i < quantidade; i++) {
    if (st.monte.length === 0 && st.descarte.length > 0) {
      st.monte = embaralharLista(st.descarte);
      st.descarte = [];
    }
    if (st.monte.length === 0) break;
    compradas.push(st.monte.shift());
  }
  st.monteCount = st.monte.length;
  return compradas;
}

function obterProximoJogadorAtivoUno(st, passos = 1) {
  const n = st.jogadores.length;
  if (n === 0) return null;
  const ativos = st.jogadores.filter((j) => !j.finalizado);
  if (ativos.length === 0) return null;

  let idx = st.turnoIndex;
  const steps = Math.max(0, passos);

  if (steps === 0) {
    if (!st.jogadores[idx]?.finalizado) return st.jogadores[idx];
    for (let tent = 0; tent < n; tent++) {
      idx = (idx + st.direcao + n) % n;
      if (!st.jogadores[idx].finalizado) return st.jogadores[idx];
    }
    return null;
  }

  for (let p = 0; p < steps; p++) {
    for (let tent = 0; tent < n; tent++) {
      idx = (idx + st.direcao + n) % n;
      if (!st.jogadores[idx].finalizado) break;
    }
  }

  return st.jogadores[idx] || null;
}

function avancarTurnoUno(st, passos = 1) {
  const n = st.jogadores.length;
  if (n === 0) return;
  const ativos = st.jogadores.filter((j) => !j.finalizado);
  if (ativos.length === 0) return;

  let idx = st.turnoIndex;
  const steps = Math.max(0, passos);

  if (steps === 0) {
    if (st.jogadores[idx]?.finalizado) {
      for (let tent = 0; tent < n; tent++) {
        idx = (idx + st.direcao + n) % n;
        if (!st.jogadores[idx].finalizado) break;
      }
    }
    st.turnoIndex = idx;
    return;
  }

  for (let p = 0; p < steps; p++) {
    for (let tent = 0; tent < n; tent++) {
      idx = (idx + st.direcao + n) % n;
      if (!st.jogadores[idx].finalizado) break;
    }
  }

  st.turnoIndex = idx;
}

function novoEstadoUno({
  jogadores = [],
  placarGeral = {},
  numeroPartida = 1,
  baralhoRecebido = null,
  iniciarDireto = false,
} = {}) {
  const jogadoresUno = jogadores.map((j, idx) => ({
    id: j.id,
    nome: j.nome,
    ordemChegada: idx + 1,
    finalizado: false,
    posicaoFinal: null,
    pontosPartida: 0,
    gritouUno: false,
  }));

  const placarAtualizado = { ...placarGeral };
  jogadoresUno.forEach((j) => {
    if (!placarAtualizado[j.nome]) {
      placarAtualizado[j.nome] = { pontos: 0, vitorias: 0 };
    }
  });

  if (!iniciarDireto || jogadoresUno.length < 2) {
    return {
      fase: 'AGUARDANDO_INICIO',
      jogadores: jogadoresUno,
      maos: {},
      monte: [],
      monteCount: 0,
      descarte: [],
      cartaTopo: null,
      corAtiva: 'vermelho',
      direcao: 1,
      turnoIndex: 0,
      aguardandoCor: false,
      coringa4Pendente: false,
      comprouNaVez: false,
      numeroPartida,
      classificacao: [],
      placarGeral: placarAtualizado,
      ultimaAnimacao: null,
    };
  }

  const baseBaralho =
    Array.isArray(baralhoRecebido) && baralhoRecebido.length === 108
      ? baralhoRecebido
      : criarBaralhoUnoServer108();
  const baralho = embaralharLista(baseBaralho);

  const maos = {};
  jogadoresUno.forEach((j, idx) => {
    maos[j.id] = baralho.slice(idx * 7, (idx + 1) * 7);
  });

  const restante = baralho.slice(jogadoresUno.length * 7);
  // Garante que a carta inicial na mesa seja uma carta numérica colorida para abrir limpo
  let idxCartaInicial = restante.findIndex((c) => c.tipo === 'numero');
  if (idxCartaInicial < 0) idxCartaInicial = 0;
  const [cartaTopo] = restante.splice(idxCartaInicial, 1);

  const turnoInicial = (numeroPartida - 1) % jogadoresUno.length;
  const jogadorQueAbre = jogadoresUno[turnoInicial];

  return {
    fase: 'JOGANDO',
    jogadores: jogadoresUno,
    maos,
    monte: restante,
    monteCount: restante.length,
    descarte: [],
    cartaTopo,
    corAtiva: cartaTopo?.cor && cartaTopo.cor !== 'preto' ? cartaTopo.cor : 'vermelho',
    direcao: 1,
    turnoIndex: turnoInicial,
    aguardandoCor: false,
    coringa4Pendente: false,
    comprouNaVez: false,
    numeroPartida,
    classificacao: [],
    placarGeral: placarAtualizado,
    ultimaAnimacao: {
      tipo: 'acerto',
      texto: `🎴 Partida #${numeroPartida} iniciada! ${jogadorQueAbre.nome} começa a rodada.`,
      ts: Date.now(),
    },
  };
}

function finalizarPartidaUnoSeRestarUm(st) {
  if (!st || st.fase !== 'JOGANDO') return false;
  const ativos = st.jogadores.filter((j) => !j.finalizado);
  if (ativos.length <= 1) {
    st.fase = 'FINALIZADO';
    st.aguardandoCor = false;
    st.coringa4Pendente = false;
    st.comprouNaVez = false;

    if (ativos.length === 1) {
      const ultimo = ativos[0];
      const posUltimo = st.classificacao.length + 1;
      ultimo.posicaoFinal = posUltimo;
      st.classificacao.push({
        posicao: posUltimo,
        id: ultimo.id,
        nome: ultimo.nome,
        pontosPartida: 0,
        cartasRestantes: (st.maos[ultimo.id] || []).length,
      });
    }
    return true;
  }
  return false;
}

function sincronizarListaJogadoresNosJogos(codigo, sala) {
  const listaJogadores = montarJogadoresSala(sala);

  if (sala.jogo === 'domino' && sala.estadoDomino) {
    sala.estadoDomino.jogadores = listaJogadores;
    io.to(codigo).emit('estado-domino', sala.estadoDomino);
  }

  if (sala.jogo === 'caca-palavra' && sala.estadoCacaPalavra) {
    const st = sala.estadoCacaPalavra;
    st.jogadores = listaJogadores;
    listaJogadores.forEach((j) => {
      if (!st.progressoJogadores[j.id]) {
        st.progressoJogadores[j.id] = { nome: j.nome, encontradas: [], concluiuEmMs: null };
      } else {
        st.progressoJogadores[j.id].nome = j.nome;
      }
    });
    io.to(codigo).emit('estado-caca-palavra', st);
  }

  if (sala.jogo === 'cruzadinha' && sala.estadoCruzadinha) {
    const st = sala.estadoCruzadinha;
    st.jogadores = listaJogadores;
    listaJogadores.forEach((j) => {
      if (!st.progressoJogadores[j.id]) {
        st.progressoJogadores[j.id] = { nome: j.nome, resolvidas: [], concluiuEmMs: null };
      } else {
        st.progressoJogadores[j.id].nome = j.nome;
      }
    });
    io.to(codigo).emit('estado-cruzadinha', st);
  }

  if (sala.jogo === 'memoria' && sala.estadoMemoria) {
    const st = sala.estadoMemoria;
    st.jogadores = listaJogadores;
    listaJogadores.forEach((j) => {
      if (!st.paresPorJogador[j.id]) {
        st.paresPorJogador[j.id] = { nome: j.nome, pares: 0, ultimaConquistaTs: 0 };
      } else {
        st.paresPorJogador[j.id].nome = j.nome;
      }
    });
    io.to(codigo).emit('estado-memoria', st);
  }

  if (sala.jogo === 'uno' && sala.estadoUno) {
    const st = sala.estadoUno;

    if (st.fase === 'AGUARDANDO_INICIO') {
      st.jogadores = listaJogadores.map((j, idx) => ({
        id: j.id,
        nome: j.nome,
        ordemChegada: idx + 1,
        finalizado: false,
        posicaoFinal: null,
        pontosPartida: 0,
        gritouUno: false,
      }));
      listaJogadores.forEach((j) => {
        if (!st.placarGeral[j.nome]) {
          st.placarGeral[j.nome] = { pontos: 0, vitorias: 0 };
        }
      });
    } else if (st.fase === 'JOGANDO') {
      const idsNaSala = new Set(listaJogadores.map((j) => j.id));
      const jogadorAtualDaVez = st.jogadores[st.turnoIndex]?.id || null;

      // Devolve cartas de quem saiu definitivamente para o monte e remove da rodada
      st.jogadores.forEach((j) => {
        if (!idsNaSala.has(j.id) && Array.isArray(st.maos[j.id])) {
          st.monte.push(...st.maos[j.id]);
          delete st.maos[j.id];
        }
      });
      st.monteCount = st.monte.length;

      st.jogadores = st.jogadores
        .filter((j) => idsNaSala.has(j.id))
        .map((j, idx) => ({ ...j, ordemChegada: idx + 1 }));

      if (st.jogadores.length > 0) {
        const novoIdx = st.jogadores.findIndex((j) => j.id === jogadorAtualDaVez);
        if (novoIdx >= 0 && !st.jogadores[novoIdx].finalizado) {
          st.turnoIndex = novoIdx;
        } else {
          st.turnoIndex = st.turnoIndex % st.jogadores.length;
          st.aguardandoCor = false;
          st.coringa4Pendente = false;
          st.comprouNaVez = false;
          avancarTurnoUno(st, 0);
        }
      }

      finalizarPartidaUnoSeRestarUm(st);
    }

    io.to(codigo).emit('estado-uno', st);
  }

  if (sala.jogo === 'minhoca' && sala.estadoMinhoca) {
    const st = sala.estadoMinhoca;

    if (st.fase === 'ESCOLHENDO_FRUTA') {
      const anterioresPorId = new Map(st.jogadores.map((j) => [j.id, j]));
      st.jogadores = listaJogadores.map((j, idx) => {
        const ant = anterioresPorId.get(j.id);
        return {
          id: j.id,
          tag: formatarTagMinhoca(idx),
          frutaId: ant?.frutaId || null,
          vidas: 5,
          pontos: 0,
          abates: 0,
          ativoNaPartida: true,
          eliminadoOrdem: null,
          trilha: [],
          angulo: 0,
        };
      });
    } else if (st.fase === 'JOGANDO') {
      const idsNaSala = new Set(listaJogadores.map((j) => j.id));

      // Quem saiu da sala no meio da partida vira eliminado/espectador
      st.jogadores.forEach((j) => {
        if (!idsNaSala.has(j.id) && j.ativoNaPartida) {
          j.ativoNaPartida = false;
          j.vidas = 0;
          j.trilha = [];
          if (j.eliminadoOrdem === null) {
            st.contadorEliminados = (st.contadorEliminados || 0) + 1;
            j.eliminadoOrdem = st.contadorEliminados;
          }
        }
      });

      // Quem entrar ou retornar no meio da rodada fica como espectador até o fim
      const existentesIds = new Set(st.jogadores.map((j) => j.id));
      listaJogadores.forEach((j) => {
        if (!existentesIds.has(j.id)) {
          const proximoIndice = st.jogadores.length;
          st.jogadores.push({
            id: j.id,
            tag: formatarTagMinhoca(proximoIndice),
            frutaId: 'melancia',
            vidas: 0,
            pontos: 0,
            abates: 0,
            ativoNaPartida: false,
            eliminadoOrdem: 0,
            trilha: [],
            angulo: 0,
          });
        }
      });

      verificarFimDeRodadaMinhoca(sala);
    }

    io.to(codigo).emit('estado-minhoca', st);
  }
}

// --- CONFIGURAÇÕES DO STOP ---
const MINIMO_STOP = 2;
const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CATEGORIAS_VALIDAS_STOP = [
  'nome', 'cep', 'animal', 'objeto', 'filme', 'cor', 'comida', 'profissao',
  'esporte', 'marca', 'famoso', 'flor', 'carro', 'parte_corpo', 'musica', 'sogra',
];
const CATEGORIAS_PADRAO_STOP = ['nome', 'cep', 'animal', 'objeto', 'filme', 'cor', 'comida', 'profissao'];

function novoEstadoStop() {
  return {
    categorias: [...CATEGORIAS_PADRAO_STOP],
    configurada: false,
    emRodada: false,
    prontos: new Set(),
  };
}

function montarLobbyStop(sala) {
  return sala.jogadores.map((id, i) => ({
    id,
    nome: i === 0 ? 'Admin' : `Jogador ${i + 1}`,
    pronto: sala.stop.prontos.has(id),
    offline: sala.pendentes.has(id),
  }));
}

function emitirLobbyStop(codigo, sala) {
  io.to(codigo).emit('lobby-stop', { lobby: montarLobbyStop(sala) });
}

function estadoStop(sala) {
  return {
    categorias: sala.stop.categorias,
    configurada: sala.stop.configurada,
    emRodada: sala.stop.emRodada,
    lobby: montarLobbyStop(sala),
  };
}

function tentarIniciarStop(codigo, sala) {
  const st = sala.stop;
  if (!st || !st.configurada || st.emRodada) return;
  if (sala.jogadores.length < MINIMO_STOP) return;
  if (!sala.jogadores.every((id) => st.prontos.has(id))) return;

  const letra = ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
  st.emRodada = true;
  st.prontos.clear();
  io.to(codigo).emit('comecar-rodada-stop', { letra, categorias: st.categorias });
  emitirLobbyStop(codigo, sala);
  console.log(`🔤 Stop [${codigo}] iniciado com a letra ${letra} (${sala.jogadores.length} jogadores)`);
}

function categoriasStopValidas(categorias) {
  return (
    Array.isArray(categorias) &&
    categorias.length >= 3 &&
    categorias.length <= 8 &&
    new Set(categorias).size === categorias.length &&
    categorias.every((c) => CATEGORIAS_VALIDAS_STOP.includes(c))
  );
}

// ---------------------------------------------------------------------
// BATALHA NAVAL (lógica autoritativa no servidor: as frotas ficam escondidas)
// ---------------------------------------------------------------------
const NAVAL_MODOS = {
  classico: {
    permitirEncostar: true,
    frota: [['pa-1', 5], ['en-1', 4], ['cr-1', 3], ['sb-1', 3], ['ds-1', 2]],
  },
  tradicional: {
    permitirEncostar: false,
    frota: [
      ['en-1', 4], ['cr-1', 3], ['cr-2', 3], ['sb-1', 2], ['sb-2', 2], ['sb-3', 2],
      ['rb-1', 1], ['rb-2', 1], ['rb-3', 1], ['rb-4', 1],
    ],
  },
};
const NAVAL_LETRAS = 'ABCDEFGHIJ';

function novoNaval(modoId = 'classico', placar = { admin: 0, convidado: 0 }, numeroPartida = 1) {
  return {
    modoId,
    placar,
    numeroPartida,
    fase: 'POSICIONAMENTO',
    turnoPapel: numeroPartida % 2 === 1 ? 'admin' : 'convidado',
    vencedorPapel: null,
    frotas: { admin: null, convidado: null },
    disparos: { admin: [], convidado: [] },
    afundados: { admin: [], convidado: [] },
    ultimoTiro: null,
  };
}

function obterNaval(sala) {
  if (!sala.naval) sala.naval = novoNaval();
  return sala.naval;
}

function papelNaval(sala, id) {
  return id === sala.liderAtual ? 'admin' : 'convidado';
}

function validarFrotaNaval(modoId, navios) {
  const cfg = NAVAL_MODOS[modoId];
  if (!cfg || !Array.isArray(navios) || navios.length !== cfg.frota.length) return null;

  const ocupadas = new Map();
  const saida = [];
  for (const [uid, tamanho] of cfg.frota) {
    const n = navios.find((x) => x && x.uid === uid);
    if (!n || !Array.isArray(n.celulas) || n.celulas.length !== tamanho) return null;
    const cel = n.celulas.map((c) => ({ l: Number(c?.l), c: Number(c?.c) }));
    if (cel.some((c) => !Number.isInteger(c.l) || !Number.isInteger(c.c) || c.l < 0 || c.l > 9 || c.c < 0 || c.c > 9)) {
      return null;
    }
    const ord = [...cel].sort((a, b) => a.l - b.l || a.c - b.c);
    const emLinha =
      ord.every((c, i) => c.l === ord[0].l && c.c === ord[0].c + i) ||
      ord.every((c, i) => c.c === ord[0].c && c.l === ord[0].l + i);
    if (!emLinha) return null;
    for (const c of ord) {
      const chave = `${c.l},${c.c}`;
      if (ocupadas.has(chave)) return null;
      ocupadas.set(chave, uid);
    }
    saida.push({
      uid,
      nome: String(n.nome || uid).slice(0, 40),
      tamanho,
      cor: String(n.cor || '').slice(0, 80),
      celulas: ord,
    });
  }

  if (!cfg.permitirEncostar) {
    for (const [chave, uid] of ocupadas) {
      const [l, c] = chave.split(',').map(Number);
      for (let dl = -1; dl <= 1; dl += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          const outro = ocupadas.get(`${l + dl},${c + dc}`);
          if (outro && outro !== uid) return null;
        }
      }
    }
  }
  return saida;
}

function visaoNaval(sala, id, comTiro) {
  const n = obterNaval(sala);
  const meu = papelNaval(sala, id);
  const op = meu === 'admin' ? 'convidado' : 'admin';
  const reveladas =
    n.fase === 'FINALIZADO'
      ? n.frotas[op] || []
      : (n.frotas[op] || []).filter((s) => n.afundados[op].includes(s.uid));
  return {
    modoId: n.modoId,
    fase: n.fase,
    turnoPapel: n.turnoPapel,
    vencedorPapel: n.vencedorPapel,
    placar: n.placar,
    numeroPartida: n.numeroPartida,
    prontoAdmin: !!n.frotas.admin,
    prontoConvidado: !!n.frotas.convidado,
    disparosAdmin: n.disparos.admin,
    disparosConvidado: n.disparos.convidado,
    naviosAfundadosAdmin: n.afundados.admin,
    naviosAfundadosConvidado: n.afundados.convidado,
    minhaFrotaSalva: n.frotas[meu] || [],
    frotaReveladaOponente: reveladas,
    ...(comTiro && n.ultimoTiro ? { ultimoTiro: n.ultimoTiro } : {}),
  };
}

function emitirNaval(sala, comTiro = false) {
  for (const id of sala.jogadores) {
    io.to(id).emit('estado-batalha-naval', visaoNaval(sala, id, comTiro));
  }
}

// Se alguém sai no meio da partida, volta ao posicionamento (mantém placar e modo)
function resetarNavalPorSaida(sala) {
  if (!sala.naval || sala.jogadores.length >= 2) return;
  const n = sala.naval;
  sala.naval = novoNaval(n.modoId, n.placar, n.numeroPartida);
  emitirNaval(sala);
}

// ---------------------------------------------------------------------
// IDENTIDADE E RECONEXÃO
// ---------------------------------------------------------------------
function idJogador(socket) {
  return socket.handshake.auth?.playerId || socket.id;
}

function limparPendente(sala, id) {
  const timer = sala.pendentes.get(id);
  if (timer) clearTimeout(timer);
  sala.pendentes.delete(id);
}

function trocarSocket(codigo, sala, antigo, novo, pid) {
  sala.jogadores = sala.jogadores.map((id) => (id === antigo ? novo : id));
  if (sala.host === antigo) sala.host = novo;
  if (sala.liderAtual === antigo) sala.liderAtual = novo;
  if (sala.stop && sala.stop.prontos.delete(antigo)) sala.stop.prontos.add(novo);

  // Transfere progresso/mãos nos jogos caso o socket mude após reconexão
  if (sala.estadoDomino?.maos?.[antigo]) {
    sala.estadoDomino.maos[novo] = sala.estadoDomino.maos[antigo];
    delete sala.estadoDomino.maos[antigo];
  }
  if (sala.estadoCacaPalavra) {
    const st = sala.estadoCacaPalavra;
    if (st.progressoJogadores[antigo]) {
      st.progressoJogadores[novo] = st.progressoJogadores[antigo];
      delete st.progressoJogadores[antigo];
    }
    st.classificacao = st.classificacao.map((c) => (c.id === antigo ? { ...c, id: novo } : c));
  }
  if (sala.estadoCruzadinha) {
    const st = sala.estadoCruzadinha;
    if (st.progressoJogadores[antigo]) {
      st.progressoJogadores[novo] = st.progressoJogadores[antigo];
      delete st.progressoJogadores[antigo];
    }
    st.classificacao = st.classificacao.map((c) => (c.id === antigo ? { ...c, id: novo } : c));
  }
  if (sala.estadoMemoria?.paresPorJogador?.[antigo]) {
    sala.estadoMemoria.paresPorJogador[novo] = sala.estadoMemoria.paresPorJogador[antigo];
    delete sala.estadoMemoria.paresPorJogador[antigo];
  }
  if (sala.estadoMinhoca?.jogadores) {
    sala.estadoMinhoca.jogadores = sala.estadoMinhoca.jogadores.map((j) =>
      j.id === antigo ? { ...j, id: novo } : j
    );
  }
  if (sala.estadoUno) {
    const st = sala.estadoUno;
    st.jogadores = st.jogadores.map((j) => (j.id === antigo ? { ...j, id: novo } : j));
    if (st.maos?.[antigo]) {
      st.maos[novo] = st.maos[antigo];
      delete st.maos[antigo];
    }
    st.classificacao = st.classificacao.map((c) => (c.id === antigo ? { ...c, id: novo } : c));
  }

  limparPendente(sala, antigo);
  sala.membros.set(pid, novo);
  io.in(antigo).socketsLeave(codigo);
  sincronizarListaJogadoresNosJogos(codigo, sala);
  console.log(`🔁 Jogador reconectado na sala [${codigo}]: ${antigo} -> ${novo}`);
}

function removerJogador(codigo, sala, id) {
  if (!sala.jogadores.includes(id)) return;

  limparPendente(sala, id);
  for (const [pid, sid] of sala.membros) {
    if (sid === id) sala.membros.delete(pid);
  }

  if (sala.host === id) {
    io.to(codigo).except(id).emit('sala-encerrada');
    for (const timer of sala.pendentes.values()) clearTimeout(timer);
    io.socketsLeave(codigo);
    salas.delete(codigo);
    console.log(`🗑️ Sala [${codigo}] encerrada (host saiu)`);
    return;
  }

  sala.jogadores = sala.jogadores.filter((j) => j !== id);
  io.in(id).socketsLeave(codigo);

  if (sala.liderAtual === id) sala.liderAtual = sala.host;
  io.to(codigo).emit('atualizar-sala', {
    totalJogadores: sala.jogadores.length,
    lider: sala.liderAtual,
  });

  sincronizarListaJogadoresNosJogos(codigo, sala);
  resetarNavalPorSaida(sala);

  if (sala.stop) {
    sala.stop.prontos.delete(id);
    emitirLobbyStop(codigo, sala);
    tentarIniciarStop(codigo, sala);
  }
  console.log(`👋 ${id} saiu da sala [${codigo}]`);
}

function sairDaSala(socket) {
  for (const [codigo, sala] of salas) {
    removerJogador(codigo, sala, socket.id);
  }
}

function aoDesconectar(socket) {
  for (const [codigo, sala] of salas) {
    if (!sala.jogadores.includes(socket.id)) continue;

    const id = socket.id;
    if (sala.stop) {
      sala.stop.prontos.delete(id);
      emitirLobbyStop(codigo, sala);
    }

    limparPendente(sala, id);
    const timer = setTimeout(() => {
      sala.pendentes.delete(id);
      removerJogador(codigo, sala, id);
    }, GRACE_MS);
    sala.pendentes.set(id, timer);
    console.log(`⏳ ${id} sem conexão na sala [${codigo}]: vaga reservada por ${GRACE_MS / 1000}s`);
  }
}

io.on('connection', (socket) => {
  const pid = idJogador(socket);
  console.log(`🔌 Novo usuário conectado: ${socket.id}`);

  socket.on('criar-sala', ({ codigoSala, jogo }) => {
    if (!(jogo in LIMITES)) {
      socket.emit('erro', { mensagem: 'Jogo desconhecido.' });
      return;
    }
    if (salas.has(codigoSala)) {
      socket.emit('erro', { mensagem: 'Esse código já está em uso. Tente criar a sala de novo.' });
      return;
    }

    socket.join(codigoSala);
    const jogadoresIniciais = [{ id: socket.id, nome: 'Admin' }];

    salas.set(codigoSala, {
      jogo,
      host: socket.id,
      liderAtual: socket.id,
      jogadores: [socket.id],
      membros: new Map([[pid, socket.id]]),
      pendentes: new Map(),
      stop: jogo === 'stop' ? novoEstadoStop() : null,
      estadoVelha: jogo === 'velha' ? novoEstadoVelha({ primeiraPartida: true }) : null,
      estadoDama: jogo === 'dama' ? novoEstadoDama({ primeiraPartida: true }) : null,
      estadoXadrez: jogo === 'xadrez' ? novoEstadoXadrez({ primeiraPartida: true }) : null,
      estadoForca: jogo === 'forca' ? novoEstadoForca({ primeiraPartida: true }) : null,
      estadoDomino: jogo === 'domino' ? novoEstadoDomino({ jogadores: jogadoresIniciais }) : null,
      estadoCacaPalavra:
        jogo === 'caca-palavra' ? novoEstadoCacaPalavra({ jogadores: jogadoresIniciais }) : null,
      estadoCruzadinha:
        jogo === 'cruzadinha' ? novoEstadoCruzadinha({ jogadores: jogadoresIniciais }) : null,
      estadoMemoria:
        jogo === 'memoria' ? novoEstadoMemoria({ jogadores: jogadoresIniciais }) : null,
      estadoMinhoca:
        jogo === 'minhoca' ? novoEstadoMinhoca({ jogadores: jogadoresIniciais }) : null,
      estadoUno: jogo === 'uno' ? novoEstadoUno({ jogadores: jogadoresIniciais }) : null,
      estadoBatalhaNaval: jogo === 'batalha-naval' ? null : null,
      estadoPPT: jogo === 'pedra-papel-tesoura' ? null : null,
      estadoQuebraCabeca: jogo === 'quebra-cabeca' ? null : null,
      estadoHillside: jogo === 'hillside' ? null : null,
    });
    socket.emit('sala-criada', {
      codigoSala,
      jogo,
      eHost: true,
      lider: socket.id,
      totalJogadores: 1,
    });
    console.log(`🎮 Sala [${codigoSala}] (${jogo}) criada por Host: ${socket.id}`);
  });

  socket.on('entrar-sala', (codigoSala) => {
    const sala = salas.get(codigoSala);
    if (!sala) {
      socket.emit('erro', { mensagem: 'Sala não encontrada!' });
      return;
    }

    const antigo = sala.membros.get(pid);
    if (antigo && antigo !== socket.id) trocarSocket(codigoSala, sala, antigo, socket.id, pid);

    const limiteJogadores = LIMITES[sala.jogo] ?? 2;

    if (!sala.jogadores.includes(socket.id)) {
      if (sala.jogadores.length >= limiteJogadores) {
        socket.emit('erro', { mensagem: `A sala já está cheia! (Máximo de ${limiteJogadores} jogadores)` });
        return;
      }
      sala.jogadores.push(socket.id);
      sala.membros.set(pid, socket.id);
    }

    socket.join(codigoSala);

    socket.emit('sala-entrada', {
      codigoSala,
      jogo: sala.jogo,
      totalJogadores: sala.jogadores.length,
      lider: sala.liderAtual,
    });

    io.to(codigoSala).emit('atualizar-sala', {
      totalJogadores: sala.jogadores.length,
      lider: sala.liderAtual,
    });

    sincronizarListaJogadoresNosJogos(codigoSala, sala);

    if (sala.stop) emitirLobbyStop(codigoSala, sala);
    console.log(`👥 Usuário ${socket.id} entrou na sala [${codigoSala}] (${sala.jogadores.length}/${limiteJogadores})`);
  });

  socket.on('reconectar-sala', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    const antigo = sala?.membros.get(pid);
    if (!sala || !antigo) {
      socket.emit('sessao-expirada');
      return;
    }

    if (antigo !== socket.id) trocarSocket(codigoSala, sala, antigo, socket.id, pid);
    socket.join(codigoSala);

    socket.emit('sala-reconectada', {
      codigoSala,
      jogo: sala.jogo,
      lider: sala.liderAtual,
      totalJogadores: sala.jogadores.length,
    });
    io.to(codigoSala).emit('atualizar-sala', {
      totalJogadores: sala.jogadores.length,
      lider: sala.liderAtual,
    });

    if (sala.stop) {
      emitirLobbyStop(codigoSala, sala);
      socket.emit('estado-stop', estadoStop(sala));
    }

    if (sala.jogo === 'velha' && sala.estadoVelha) {
      socket.emit('estado-velha', sala.estadoVelha);
    }

    if (sala.jogo === 'dama' && sala.estadoDama) {
      socket.emit('estado-dama', sala.estadoDama);
    }

    if (sala.jogo === 'xadrez' && sala.estadoXadrez) {
      socket.emit('estado-xadrez', sala.estadoXadrez);
    }

    if (sala.jogo === 'forca' && sala.estadoForca) {
      socket.emit('estado-forca', sala.estadoForca);
    }

    if (sala.jogo === 'domino' && sala.estadoDomino) {
      socket.emit('estado-domino', sala.estadoDomino);
    }

    if (sala.jogo === 'caca-palavra' && sala.estadoCacaPalavra) {
      socket.emit('estado-caca-palavra', sala.estadoCacaPalavra);
    }

    if (sala.jogo === 'cruzadinha' && sala.estadoCruzadinha) {
      socket.emit('estado-cruzadinha', sala.estadoCruzadinha);
    }

    if (sala.jogo === 'memoria' && sala.estadoMemoria) {
      socket.emit('estado-memoria', sala.estadoMemoria);
    }

    if (sala.jogo === 'minhoca' && sala.estadoMinhoca) {
      socket.emit('estado-minhoca', sala.estadoMinhoca);
    }

    if (sala.jogo === 'uno' && sala.estadoUno) {
      socket.emit('estado-uno', sala.estadoUno);
    }

    if (sala.jogo === 'batalha-naval' && sala.estadoBatalhaNaval) {
      socket.emit('atualizar-jogo', sala.estadoBatalhaNaval);
    }

    if (sala.jogo === 'pedra-papel-tesoura' && sala.estadoPPT) {
      socket.emit('atualizar-jogo', sala.estadoPPT);
    }

    if (sala.jogo === 'quebra-cabeca' && sala.estadoQuebraCabeca) {
      socket.emit('atualizar-jogo', sala.estadoQuebraCabeca);
    }

    if (sala.jogo === 'hillside' && sala.estadoHillside) {
      socket.emit('atualizar-jogo', sala.estadoHillside);
    }
  });

  socket.on('sair-sala', () => sairDaSala(socket));

  socket.on('acao-jogo', ({ codigoSala, dados }) => {
    const sala = salas.get(codigoSala);
    if (sala) {
      if (sala.jogo === 'velha') sala.estadoVelha = dados;
      if (sala.jogo === 'dama') sala.estadoDama = dados;
      if (sala.jogo === 'xadrez') sala.estadoXadrez = dados;
      if (sala.jogo === 'forca') sala.estadoForca = dados;
      if (sala.jogo === 'domino') sala.estadoDomino = dados;
      if (sala.jogo === 'caca-palavra') sala.estadoCacaPalavra = dados;
      if (sala.jogo === 'cruzadinha') sala.estadoCruzadinha = dados;
      if (sala.jogo === 'memoria') sala.estadoMemoria = dados;
      if (sala.jogo === 'minhoca') sala.estadoMinhoca = dados;
      if (sala.jogo === 'uno') sala.estadoUno = dados;
      if (sala.jogo === 'batalha-naval') sala.estadoBatalhaNaval = dados;
      if (sala.jogo === 'pedra-papel-tesoura') sala.estadoPPT = dados;
      if (sala.jogo === 'quebra-cabeca') sala.estadoQuebraCabeca = dados;
      if (sala.jogo === 'hillside' && dados?.tipo !== 'PROGRESSO') {
        sala.estadoHillside = dados;
      }
      io.to(codigoSala).emit('atualizar-jogo', dados);
    }
  });

  // =========================================================
  // EVENTOS DA BATALHA NAVAL
  // =========================================================
  const salaNaval = (codigoSala) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'batalha-naval' || !sala.jogadores.includes(socket.id)) return null;
    return sala;
  };

  socket.on('sincronizar-batalha-naval', ({ codigoSala } = {}) => {
    const sala = salaNaval(codigoSala);
    if (!sala) return;
    socket.emit('estado-batalha-naval', visaoNaval(sala, socket.id, false));
  });

  socket.on('configurar-modo-batalha-naval', ({ codigoSala, modoId } = {}) => {
    const sala = salaNaval(codigoSala);
    if (!sala || !NAVAL_MODOS[modoId]) return;
    const n = obterNaval(sala);
    if (socket.id !== sala.liderAtual || n.fase !== 'POSICIONAMENTO') return;
    sala.naval = novoNaval(modoId, n.placar, n.numeroPartida);
    emitirNaval(sala);
  });

  socket.on('confirmar-frota-batalha-naval', ({ codigoSala, navios } = {}) => {
    const sala = salaNaval(codigoSala);
    if (!sala) return;
    const n = obterNaval(sala);
    if (n.fase !== 'POSICIONAMENTO') return;
    const frota = validarFrotaNaval(n.modoId, navios);
    if (!frota) {
      socket.emit('erro', { mensagem: 'Posição de frota inválida. Reposicione os navios.' });
      return;
    }
    n.frotas[papelNaval(sala, socket.id)] = frota;
    emitirNaval(sala);
  });

  // O Admin inicia a batalha quando as duas frotas estão prontas
  socket.on('iniciar-batalha-naval', ({ codigoSala } = {}) => {
    const sala = salaNaval(codigoSala);
    if (!sala) return;
    const n = obterNaval(sala);
    if (socket.id !== sala.liderAtual || n.fase !== 'POSICIONAMENTO') return;
    if (sala.jogadores.length < 2 || !n.frotas.admin || !n.frotas.convidado) return;
    n.fase = 'COMBATE';
    n.vencedorPapel = null;
    emitirNaval(sala);
  });

  socket.on('disparar-batalha-naval', ({ codigoSala, l, c } = {}) => {
    const sala = salaNaval(codigoSala);
    if (!sala) return;
    const n = obterNaval(sala);
    const meu = papelNaval(sala, socket.id);
    if (n.fase !== 'COMBATE' || n.turnoPapel !== meu || sala.jogadores.length < 2) return;
    if (!Number.isInteger(l) || !Number.isInteger(c) || l < 0 || l > 9 || c < 0 || c > 9) return;
    if (n.disparos[meu].some((d) => d.l === l && d.c === c)) return;

    const alvo = meu === 'admin' ? 'convidado' : 'admin';
    const navio = (n.frotas[alvo] || []).find((s) => s.celulas.some((x) => x.l === l && x.c === c));
    const disparo = { l, c, acerto: !!navio, afundou: false, nomeNavio: navio ? navio.nome : null };
    n.disparos[meu].push(disparo);

    if (navio && navio.celulas.every((x) => n.disparos[meu].some((d) => d.l === x.l && d.c === x.c))) {
      disparo.afundou = true;
      n.afundados[alvo].push(navio.uid);
    }

    const quem = meu === 'admin' ? 'Admin' : 'Convidado';
    const coord = `${NAVAL_LETRAS[l]}${c + 1}`;
    const resultado = disparo.afundou
      ? `AFUNDOU o ${navio.nome}!`
      : disparo.acerto
      ? 'ACERTOU um navio!'
      : 'errou, só água.';
    n.ultimoTiro = {
      ts: Date.now(),
      l,
      c,
      alvoPapel: alvo,
      acerto: disparo.acerto,
      afundou: disparo.afundou,
      texto: `${quem} disparou em ${coord}: ${resultado}`,
    };

    if (n.afundados[alvo].length === (n.frotas[alvo] || []).length) {
      n.fase = 'FINALIZADO';
      n.vencedorPapel = meu;
      n.placar = { ...n.placar, [meu]: (n.placar[meu] || 0) + 1 };
    } else if (!disparo.acerto) {
      n.turnoPapel = alvo; // acertou: joga de novo; errou: passa a vez
    }
    emitirNaval(sala, true);
  });

  socket.on('nova-rodada-batalha-naval', ({ codigoSala } = {}) => {
    const sala = salaNaval(codigoSala);
    if (!sala) return;
    const n = obterNaval(sala);
    if (n.fase !== 'FINALIZADO') return;
    sala.naval = novoNaval(n.modoId, n.placar, n.numeroPartida + 1);
    emitirNaval(sala);
  });

  socket.on('pedir-lideranca', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (sala) {
      const outroJogador = sala.jogadores.find((id) => id !== sala.liderAtual);
      if (outroJogador) {
        sala.liderAtual = outroJogador;
        io.to(codigoSala).emit('mudar-lideranca', { novoLider: sala.liderAtual });
      }
    }
  });

  // =========================================================
  // EVENTOS DO UNO OFICIAL (2 A 10 JOGADORES, 108 CARTAS)
  // =========================================================
  socket.on('sincronizar-uno', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'uno' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoUno) {
      sala.estadoUno = novoEstadoUno({ jogadores: montarJogadoresSala(sala) });
    }
    socket.emit('estado-uno', sala.estadoUno);
  });

  socket.on('iniciar-uno', ({ codigoSala, baralho }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'uno' || sala.host !== socket.id) return;
    if (sala.jogadores.length < 2) {
      socket.emit('erro', { mensagem: 'São necessários pelo menos 2 jogadores para iniciar.' });
      return;
    }

    const numeroPartida = sala.estadoUno?.numeroPartida || 1;
    const placarGeral = sala.estadoUno?.placarGeral || {};

    sala.estadoUno = novoEstadoUno({
      jogadores: montarJogadoresSala(sala),
      placarGeral,
      numeroPartida,
      baralhoRecebido: baralho,
      iniciarDireto: true,
    });

    io.to(codigoSala).emit('atualizar-jogo', sala.estadoUno);
  });

  socket.on('jogar-carta-uno', ({ codigoSala, cartaId }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'uno' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoUno;
    if (!st || st.fase !== 'JOGANDO') return;

    if (st.aguardandoCor) {
      socket.emit('erro', { mensagem: 'Escolha primeiro a cor do Coringa!' });
      return;
    }

    const jogadorAtual = st.jogadores[st.turnoIndex];
    if (!jogadorAtual || jogadorAtual.id !== socket.id) {
      socket.emit('erro', { mensagem: 'Aguarde a sua vez para jogar!' });
      return;
    }

    const mao = st.maos[socket.id] || [];
    const idxCarta = mao.findIndex((c) => c.id === cartaId);
    if (idxCarta < 0) return;

    const carta = mao[idxCarta];

    // Se o jogador ERROU a carta, dispara feedback de erro e passa para o próximo jogador
    if (!cartaUnoCompativelServer(carta, st.cartaTopo, st.corAtiva)) {
      st.comprouNaVez = false;
      st.ultimaAnimacao = {
        tipo: 'erro',
        texto: `❌ ${jogadorAtual.nome} errou ao jogar ${formatarNomeCartaUno(carta)} e passou a vez!`,
        autorId: socket.id,
        autorNome: jogadorAtual.nome,
        ts: Date.now(),
      };
      avancarTurnoUno(st, 1);
      io.to(codigoSala).emit('atualizar-jogo', st);
      return;
    }

    // ACERTOU a carta: remove da mão e coloca na mesa
    mao.splice(idxCarta, 1);
    st.maos[socket.id] = mao;
    if (st.cartaTopo) {
      st.descarte.push(st.cartaTopo);
    }
    st.cartaTopo = carta;
    st.comprouNaVez = false;

    // Verifica se o jogador zerou todas as suas cartas
    if (mao.length === 0) {
      jogadorAtual.finalizado = true;
      const posicao = st.classificacao.length + 1;
      jogadorAtual.posicaoFinal = posicao;

      // Soma pontos das cartas restantes na mão dos oponentes + bônus de colocação
      let pontosCartasOponentes = 0;
      st.jogadores.forEach((outro) => {
        if (!outro.finalizado && outro.id !== socket.id) {
          const maoOutro = st.maos[outro.id] || [];
          maoOutro.forEach((c) => {
            pontosCartasOponentes += calcularPontosCartaUno(c);
          });
        }
      });
      const bonusColocacao = Math.max(10, (st.jogadores.length - posicao) * 15);
      const pontosGanhos = pontosCartasOponentes + bonusColocacao;

      jogadorAtual.pontosPartida = pontosGanhos;
      if (!st.placarGeral[jogadorAtual.nome]) {
        st.placarGeral[jogadorAtual.nome] = { pontos: 0, vitorias: 0 };
      }
      st.placarGeral[jogadorAtual.nome].pontos += pontosGanhos;
      if (posicao === 1) {
        st.placarGeral[jogadorAtual.nome].vitorias += 1;
      }

      st.classificacao.push({
        posicao,
        id: jogadorAtual.id,
        nome: jogadorAtual.nome,
        pontosPartida: pontosGanhos,
        cartasRestantes: 0,
      });

      // Se restou apenas 1 jogador com cartas, encerra a partida
      if (finalizarPartidaUnoSeRestarUm(st)) {
        st.ultimaAnimacao = {
          tipo: 'acerto',
          texto: `🏆 ${jogadorAtual.nome} jogou ${formatarNomeCartaUno(carta)} e encerrou a partida!`,
          autorId: socket.id,
          autorNome: jogadorAtual.nome,
          carta,
          ts: Date.now(),
        };
        io.to(codigoSala).emit('atualizar-jogo', st);
        return;
      }
    }

    const ativosCount = st.jogadores.filter((j) => !j.finalizado).length;

    // Efeitos das cartas (normais e especiais)
    if (carta.tipo === 'numero') {
      st.corAtiva = carta.cor;
      st.ultimaAnimacao = {
        tipo: 'acerto',
        texto: `✅ ${jogadorAtual.nome} jogou ${formatarNomeCartaUno(carta)}!`,
        autorId: socket.id,
        autorNome: jogadorAtual.nome,
        carta,
        ts: Date.now(),
      };
      avancarTurnoUno(st, 1);
    } else if (carta.tipo === 'bloquear') {
      st.corAtiva = carta.cor;
      const pulado = obterProximoJogadorAtivoUno(st, 1);
      st.ultimaAnimacao = {
        tipo: 'acerto',
        texto: `⊘ ${jogadorAtual.nome} jogou ${formatarNomeCartaUno(carta)} e pulou ${pulado?.nome || 'o próximo'}!`,
        autorId: socket.id,
        autorNome: jogadorAtual.nome,
        carta,
        ts: Date.now(),
      };
      avancarTurnoUno(st, 2);
    } else if (carta.tipo === 'inverter') {
      st.corAtiva = carta.cor;
      st.direcao = st.direcao === 1 ? -1 : 1;
      if (ativosCount === 2 && !jogadorAtual.finalizado) {
        st.ultimaAnimacao = {
          tipo: 'acerto',
          texto: `⇄ ${jogadorAtual.nome} inverteu o sentido e joga novamente!`,
          autorId: socket.id,
          autorNome: jogadorAtual.nome,
          carta,
          ts: Date.now(),
        };
        avancarTurnoUno(st, 0);
      } else {
        st.ultimaAnimacao = {
          tipo: 'acerto',
          texto: `⇄ ${jogadorAtual.nome} jogou ${formatarNomeCartaUno(carta)} e inverteu o sentido!`,
          autorId: socket.id,
          autorNome: jogadorAtual.nome,
          carta,
          ts: Date.now(),
        };
        avancarTurnoUno(st, 1);
      }
    } else if (carta.tipo === 'mais2') {
      st.corAtiva = carta.cor;
      const alvo = obterProximoJogadorAtivoUno(st, 1);
      if (alvo) {
        const compradas = comprarCartasDoMonteUno(st, 2);
        st.maos[alvo.id] = [...(st.maos[alvo.id] || []), ...compradas];
        alvo.gritouUno = false;
      }
      st.ultimaAnimacao = {
        tipo: 'acerto',
        texto: `💥 ${jogadorAtual.nome} jogou +2! ${alvo?.nome || 'Próximo'} comprou 2 cartas e perdeu a vez!`,
        autorId: socket.id,
        autorNome: jogadorAtual.nome,
        carta,
        ts: Date.now(),
      };
      avancarTurnoUno(st, 2);
    } else if (carta.tipo === 'coringa') {
      if (jogadorAtual.finalizado) {
        st.corAtiva = 'vermelho';
        st.ultimaAnimacao = {
          tipo: 'acerto',
          texto: `🌈 ${jogadorAtual.nome} bateu com um Coringa!`,
          autorId: socket.id,
          autorNome: jogadorAtual.nome,
          carta,
          ts: Date.now(),
        };
        avancarTurnoUno(st, 1);
      } else {
        st.aguardandoCor = true;
        st.coringa4Pendente = false;
        st.ultimaAnimacao = {
          tipo: 'acerto',
          texto: `🌈 ${jogadorAtual.nome} jogou Coringa e está escolhendo a cor...`,
          autorId: socket.id,
          autorNome: jogadorAtual.nome,
          carta,
          ts: Date.now(),
        };
      }
    } else if (carta.tipo === 'coringa4') {
      if (jogadorAtual.finalizado) {
        st.corAtiva = 'vermelho';
        const alvo = obterProximoJogadorAtivoUno(st, 1);
        if (alvo) {
          const compradas = comprarCartasDoMonteUno(st, 4);
          st.maos[alvo.id] = [...(st.maos[alvo.id] || []), ...compradas];
          alvo.gritouUno = false;
        }
        st.ultimaAnimacao = {
          tipo: 'acerto',
          texto: `🔥 ${jogadorAtual.nome} bateu com Coringa +4! ${alvo?.nome || 'Próximo'} comprou 4 cartas!`,
          autorId: socket.id,
          autorNome: jogadorAtual.nome,
          carta,
          ts: Date.now(),
        };
        avancarTurnoUno(st, 2);
      } else {
        st.aguardandoCor = true;
        st.coringa4Pendente = true;
        st.ultimaAnimacao = {
          tipo: 'acerto',
          texto: `🔥 ${jogadorAtual.nome} jogou Coringa +4 e está escolhendo a cor...`,
          autorId: socket.id,
          autorNome: jogadorAtual.nome,
          carta,
          ts: Date.now(),
        };
      }
    }

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('escolher-cor-uno', ({ codigoSala, cor }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'uno' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoUno;
    if (!st || st.fase !== 'JOGANDO' || !st.aguardandoCor) return;

    const jogadorAtual = st.jogadores[st.turnoIndex];
    if (!jogadorAtual || jogadorAtual.id !== socket.id) return;
    if (!CORES_VALIDAS_UNO.has(cor)) return;

    st.corAtiva = cor;
    st.aguardandoCor = false;

    if (st.coringa4Pendente) {
      st.coringa4Pendente = false;
      const alvo = obterProximoJogadorAtivoUno(st, 1);
      if (alvo) {
        const compradas = comprarCartasDoMonteUno(st, 4);
        st.maos[alvo.id] = [...(st.maos[alvo.id] || []), ...compradas];
        alvo.gritouUno = false;
      }
      st.ultimaAnimacao = {
        tipo: 'acerto',
        texto: `🔥 ${jogadorAtual.nome} escolheu ${NOMES_CORES_UNO[cor]}! ${alvo?.nome || 'Próximo'} comprou +4 e perdeu a vez!`,
        autorId: socket.id,
        autorNome: jogadorAtual.nome,
        ts: Date.now(),
      };
      avancarTurnoUno(st, 2);
    } else {
      st.ultimaAnimacao = {
        tipo: 'acerto',
        texto: `🌈 ${jogadorAtual.nome} definiu a cor ativa como ${NOMES_CORES_UNO[cor]}!`,
        autorId: socket.id,
        autorNome: jogadorAtual.nome,
        ts: Date.now(),
      };
      avancarTurnoUno(st, 1);
    }

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('comprar-carta-uno', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'uno' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoUno;
    if (!st || st.fase !== 'JOGANDO' || st.aguardandoCor || st.comprouNaVez) return;

    const jogadorAtual = st.jogadores[st.turnoIndex];
    if (!jogadorAtual || jogadorAtual.id !== socket.id) return;

    const compradas = comprarCartasDoMonteUno(st, 1);
    if (compradas.length > 0) {
      st.maos[socket.id] = [...(st.maos[socket.id] || []), ...compradas];
      jogadorAtual.gritouUno = false;
      st.comprouNaVez = true;
      st.ultimaAnimacao = {
        tipo: 'acerto',
        texto: `🃏 ${jogadorAtual.nome} comprou 1 carta do monte.`,
        ts: Date.now(),
      };
    } else {
      st.ultimaAnimacao = {
        tipo: 'erro',
        texto: `⏭️ Monte vazio! ${jogadorAtual.nome} passou a vez.`,
        ts: Date.now(),
      };
      avancarTurnoUno(st, 1);
    }

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('passar-vez-uno', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'uno' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoUno;
    if (!st || st.fase !== 'JOGANDO' || st.aguardandoCor || !st.comprouNaVez) return;

    const jogadorAtual = st.jogadores[st.turnoIndex];
    if (!jogadorAtual || jogadorAtual.id !== socket.id) return;

    st.comprouNaVez = false;
    st.ultimaAnimacao = {
      tipo: 'erro',
      texto: `⏭️ ${jogadorAtual.nome} passou a vez.`,
      ts: Date.now(),
    };
    avancarTurnoUno(st, 1);

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('gritar-uno', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'uno' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoUno;
    if (!st || st.fase !== 'JOGANDO') return;

    const jogador = st.jogadores.find((j) => j.id === socket.id);
    const mao = st.maos[socket.id] || [];
    if (!jogador || jogador.finalizado || mao.length > 2) return;

    jogador.gritouUno = true;
    st.ultimaAnimacao = {
      tipo: 'uno',
      texto: `📣 ${jogador.nome} gritou UNO!`,
      ts: Date.now(),
    };

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('nova-rodada-uno', ({ codigoSala, baralho }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'uno' || sala.host !== socket.id) return;
    if (sala.jogadores.length < 2) {
      socket.emit('erro', { mensagem: 'São necessários pelo menos 2 jogadores para iniciar.' });
      return;
    }

    const proximaPartida = (sala.estadoUno?.numeroPartida || 1) + 1;
    const placarGeral = sala.estadoUno?.placarGeral || {};

    sala.estadoUno = novoEstadoUno({
      jogadores: montarJogadoresSala(sala),
      placarGeral,
      numeroPartida: proximaPartida,
      baralhoRecebido: baralho,
      iniciarDireto: true,
    });

    io.to(codigoSala).emit('atualizar-jogo', sala.estadoUno);
  });

  // =========================================================
  // EVENTOS DO JOGO DA MINHOCA (2 A 8 JOGADORES, 16 FRUTAS)
  // =========================================================
  socket.on('sincronizar-minhoca', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'minhoca' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoMinhoca) {
      sala.estadoMinhoca = novoEstadoMinhoca({ jogadores: montarJogadoresSala(sala) });
    }
    socket.emit('estado-minhoca', sala.estadoMinhoca);
  });

  socket.on('escolher-fruta-minhoca', ({ codigoSala, frutaId }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'minhoca' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoMinhoca;
    if (!st || st.fase !== 'ESCOLHENDO_FRUTA') return;
    if (!FRUTAS_VALIDAS_MINHOCA.has(frutaId)) return;

    const jaEscolhida = st.jogadores.some(
      (j) => j.id !== socket.id && j.frutaId === frutaId
    );
    if (jaEscolhida) {
      socket.emit('erro', { mensagem: 'Essa fruta já foi escolhida por outro jogador!' });
      return;
    }

    const jogador = st.jogadores.find((j) => j.id === socket.id);
    if (!jogador) return;
    jogador.frutaId = frutaId;

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('iniciar-minhoca', ({ codigoSala, orbes }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'minhoca' || sala.host !== socket.id) return;
    const st = sala.estadoMinhoca;
    if (!st || st.fase !== 'ESCOLHENDO_FRUTA') return;

    if (st.jogadores.length < 2) {
      socket.emit('erro', { mensagem: 'São necessários pelo menos 2 jogadores para iniciar.' });
      return;
    }
    if (!st.jogadores.every((j) => Boolean(j.frutaId))) {
      socket.emit('erro', { mensagem: 'Aguarde todos os jogadores escolherem uma fruta.' });
      return;
    }

    st.fase = 'JOGANDO';
    st.orbes = Array.isArray(orbes) ? orbes : [];
    st.vencedorInfo = null;
    st.contadorEliminados = 0;

    st.jogadores = st.jogadores.map((j, idx) => ({
      ...j,
      tag: formatarTagMinhoca(idx),
      vidas: 5,
      pontos: 0,
      abates: 0,
      ativoNaPartida: true,
      ausente: false,
      eliminadoOrdem: null,
      trilha: [],
      angulo: 0,
    }));

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('minhoca-movimento', ({ codigoSala, angulo, pontos, trilha, invulneravelAte, turbo }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'minhoca' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoMinhoca;
    if (!st || st.fase !== 'JOGANDO') return;

    const jogador = st.jogadores.find((j) => j.id === socket.id);
    if (!jogador || !jogador.ativoNaPartida || jogador.vidas <= 0) return;

    if (typeof angulo === 'number') jogador.angulo = angulo;
    if (typeof pontos === 'number') jogador.pontos = pontos;
    if (Array.isArray(trilha)) jogador.trilha = trilha;

    socket.to(codigoSala).emit('minhoca-movimento', {
      id: socket.id,
      angulo,
      pontos,
      trilha,
      invulneravelAte,
      turbo,
    });
  });

  // Aba oculta: o navegador pausa o jogo daquele jogador, então a minhoca dele vira "fantasma"
  socket.on('minhoca-ausencia', ({ codigoSala, ausente }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'minhoca' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoMinhoca;
    if (!st || st.fase !== 'JOGANDO') return;
    const jogador = st.jogadores.find((j) => j.id === socket.id);
    if (!jogador) return;
    jogador.ausente = Boolean(ausente);
    socket.to(codigoSala).emit('minhoca-ausencia', { id: socket.id, ausente: jogador.ausente });
  });

  socket.on('minhoca-comeu-orbe', ({ codigoSala, orbeRemovidoId, novoOrbe, pontosAtuais }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'minhoca' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoMinhoca;
    if (!st || st.fase !== 'JOGANDO') return;

    const jogador = st.jogadores.find((j) => j.id === socket.id);
    if (jogador && typeof pontosAtuais === 'number') {
      jogador.pontos = pontosAtuais;
    }

    if (orbeRemovidoId) {
      st.orbes = st.orbes.filter((o) => o.id !== orbeRemovidoId);
      if (novoOrbe) st.orbes.push(novoOrbe);
      socket.to(codigoSala).emit('minhoca-orbe-atualizado', { orbeRemovidoId, novoOrbe });
    }
  });

  socket.on('minhoca-perdeu-vida', ({ codigoSala, predadorId, predadorTag, x, y }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'minhoca' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoMinhoca;
    if (!st || st.fase !== 'JOGANDO') return;

    const vitima = st.jogadores.find((j) => j.id === socket.id);
    if (!vitima || !vitima.ativoNaPartida || vitima.vidas <= 0) return;

    const pontosVitima = Math.max(0, Math.floor(vitima.pontos || 0));
    vitima.vidas = Math.max(0, (vitima.vidas ?? 5) - 1);
    vitima.pontos = 0;
    vitima.trilha = [];

    let predador = null;
    if (predadorId && predadorId !== socket.id) {
      predador = st.jogadores.find((j) => j.id === predadorId) || null;
      if (predador) {
        predador.abates = (predador.abates || 0) + 1;
      }
    }

    io.to(codigoSala).emit('minhoca-evento-combate', {
      vitimaId: vitima.id,
      vitimaTag: vitima.tag,
      vitimaFrutaId: vitima.frutaId,
      predadorId: predador?.id || null,
      predadorTag: predador?.tag || predadorTag || null,
      x,
      y,
      vidasRestantes: vitima.vidas,
      pontosVitima,
    });

    if (vitima.vidas <= 0) {
      vitima.ativoNaPartida = false;
      st.contadorEliminados = (st.contadorEliminados || 0) + 1;
      vitima.eliminadoOrdem = st.contadorEliminados;
      verificarFimDeRodadaMinhoca(sala);
    }

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('nova-rodada-minhoca', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'minhoca' || sala.host !== socket.id) return;
    const placarAtual = sala.estadoMinhoca?.placar || {};

    sala.estadoMinhoca = novoEstadoMinhoca({
      jogadores: montarJogadoresSala(sala),
      placar: placarAtual,
    });

    io.to(codigoSala).emit('atualizar-jogo', sala.estadoMinhoca);
  });

  // =========================================================
  // EVENTOS DO JOGO DA MEMÓRIA (2 A 4 JOGADORES: 18 CARTAS)
  // =========================================================
  socket.on('sincronizar-memoria', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'memoria' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoMemoria) {
      sala.estadoMemoria = novoEstadoMemoria({ jogadores: montarJogadoresSala(sala) });
    } else {
      sala.estadoMemoria.jogadores = montarJogadoresSala(sala);
    }
    socket.emit('estado-memoria', sala.estadoMemoria);
  });

  socket.on('iniciar-memoria', ({ codigoSala, cartas }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'memoria' || sala.host !== socket.id) return;
    if (sala.jogadores.length < 2) {
      socket.emit('erro', { mensagem: 'São necessários pelo menos 2 jogadores para iniciar.' });
      return;
    }
    if (!Array.isArray(cartas) || cartas.length !== 18) return;

    const jogadores = montarJogadoresSala(sala);
    const numeroPartida = sala.estadoMemoria?.numeroPartida || 1;
    const placar = sala.estadoMemoria?.placar || {};
    const paresPorJogador = {};
    jogadores.forEach((j) => {
      paresPorJogador[j.id] = { nome: j.nome, pares: 0, ultimaConquistaTs: 0 };
    });

    // Na 1ª partida o Admin (índice 0) começa; nas seguintes, segue a ordem de entrada na sala
    const turnoIndex = (numeroPartida - 1) % jogadores.length;

    sala.estadoMemoria = {
      fase: 'JOGANDO',
      jogadores,
      numeroPartida,
      cartas,
      cartasViradasIds: [],
      bloqueadoVirada: false,
      turnoIndex,
      paresPorJogador,
      vencedorInfo: null,
      placar,
      ultimaAnimacao: null,
    };

    io.to(codigoSala).emit('atualizar-jogo', sala.estadoMemoria);
  });

  socket.on('nova-rodada-memoria', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'memoria' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoMemoria;
    const proximaPartida = (st?.numeroPartida || 1) + 1;
    const placarAtual = st?.placar || {};

    sala.estadoMemoria = novoEstadoMemoria({
      jogadores: montarJogadoresSala(sala),
      placar: placarAtual,
      numeroPartida: proximaPartida,
    });
    io.to(codigoSala).emit('atualizar-jogo', sala.estadoMemoria);
  });

  // =========================================================
  // EVENTOS DA CRUZADINHA (2 A 30 JOGADORES)
  // =========================================================
  socket.on('sincronizar-cruzadinha', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'cruzadinha' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoCruzadinha) {
      sala.estadoCruzadinha = novoEstadoCruzadinha({ jogadores: montarJogadoresSala(sala) });
    } else {
      sala.estadoCruzadinha.jogadores = montarJogadoresSala(sala);
    }
    socket.emit('estado-cruzadinha', sala.estadoCruzadinha);
  });

  socket.on('iniciar-cruzadinha', ({ codigoSala, grade, palavrasCruzadas }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'cruzadinha' || sala.host !== socket.id) return;
    if (sala.jogadores.length < 2) {
      socket.emit('erro', { mensagem: 'São necessários pelo menos 2 jogadores para iniciar.' });
      return;
    }
    if (!Array.isArray(palavrasCruzadas) || palavrasCruzadas.length < 2) return;

    const jogadores = montarJogadoresSala(sala);
    const placarAtual = sala.estadoCruzadinha?.placar || {};
    const progressoJogadores = {};
    jogadores.forEach((j) => {
      progressoJogadores[j.id] = { nome: j.nome, resolvidas: [], concluiuEmMs: null };
    });

    sala.estadoCruzadinha = {
      fase: 'JOGANDO',
      jogadores,
      grade,
      palavrasCruzadas,
      inicioRodadaTs: Date.now(),
      progressoJogadores,
      classificacao: [],
      vencedorInfo: null,
      placar: placarAtual,
    };

    io.to(codigoSala).emit('atualizar-jogo', sala.estadoCruzadinha);
  });

  socket.on('progresso-cruzadinha', ({ codigoSala, resolvidas, tempoMs }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'cruzadinha' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoCruzadinha;
    if (!st || st.fase === 'CONFIGURANDO_CRUZADINHA') return;

    const jogadores = montarJogadoresSala(sala);
    st.jogadores = jogadores;
    const jogador = jogadores.find((j) => j.id === socket.id);
    if (!jogador) return;

    const idsValidos = new Set(st.palavrasCruzadas.map((p) => p.id));
    const resolvidasLimpas = [...new Set((resolvidas || []).filter((id) => idsValidos.has(id)))];

    const prog = st.progressoJogadores[socket.id] || {
      nome: jogador.nome,
      resolvidas: [],
      concluiuEmMs: null,
    };
    prog.nome = jogador.nome;
    prog.resolvidas = resolvidasLimpas;
    st.progressoJogadores[socket.id] = prog;

    if (resolvidasLimpas.length >= st.palavrasCruzadas.length && prog.concluiuEmMs === null) {
      const tempoFinalMs = st.inicioRodadaTs
        ? Math.max(500, Date.now() - st.inicioRodadaTs)
        : tempoMs || 1000;
      prog.concluiuEmMs = tempoFinalMs;

      st.classificacao.push({
        pos: st.classificacao.length + 1,
        id: socket.id,
        nome: jogador.nome,
        resolvidasCount: resolvidasLimpas.length,
        totalPalavras: st.palavrasCruzadas.length,
        tempoMs: tempoFinalMs,
      });

      if (st.classificacao.length === 1) {
        st.vencedorInfo = {
          id: socket.id,
          nome: jogador.nome,
          tempoMs: tempoFinalMs,
        };
        st.placar[jogador.nome] = (st.placar[jogador.nome] || 0) + 1;
      }

      if (st.classificacao.length >= jogadores.length) {
        st.fase = 'FINALIZADO';
      }
    }

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('nova-rodada-cruzadinha', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'cruzadinha' || sala.host !== socket.id) return;
    const placarAtual = sala.estadoCruzadinha?.placar || {};
    sala.estadoCruzadinha = novoEstadoCruzadinha({
      jogadores: montarJogadoresSala(sala),
      placar: placarAtual,
    });
    io.to(codigoSala).emit('atualizar-jogo', sala.estadoCruzadinha);
  });

  // =========================================================
  // EVENTOS DO CAÇA-PALAVRAS (2 A 30 JOGADORES)
  // =========================================================
  socket.on('sincronizar-caca-palavra', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'caca-palavra' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoCacaPalavra) {
      sala.estadoCacaPalavra = novoEstadoCacaPalavra({ jogadores: montarJogadoresSala(sala) });
    } else {
      sala.estadoCacaPalavra.jogadores = montarJogadoresSala(sala);
    }
    socket.emit('estado-caca-palavra', sala.estadoCacaPalavra);
  });

  socket.on('iniciar-caca-palavra', ({ codigoSala, palavrasAlvo, grade, posicoesPalavras }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'caca-palavra' || sala.host !== socket.id) return;
    if (sala.jogadores.length < 2) {
      socket.emit('erro', { mensagem: 'São necessários pelo menos 2 jogadores para iniciar.' });
      return;
    }
    if (!Array.isArray(palavrasAlvo) || palavrasAlvo.length < 2) return;

    const jogadores = montarJogadoresSala(sala);
    const placarAtual = sala.estadoCacaPalavra?.placar || {};
    const progressoJogadores = {};
    jogadores.forEach((j) => {
      progressoJogadores[j.id] = { nome: j.nome, encontradas: [], concluiuEmMs: null };
    });

    sala.estadoCacaPalavra = {
      fase: 'JOGANDO',
      jogadores,
      palavrasAlvo,
      grade,
      posicoesPalavras,
      inicioRodadaTs: Date.now(),
      progressoJogadores,
      classificacao: [],
      vencedorInfo: null,
      placar: placarAtual,
    };

    io.to(codigoSala).emit('atualizar-jogo', sala.estadoCacaPalavra);
  });

  socket.on('progresso-caca-palavra', ({ codigoSala, encontradas, tempoMs }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'caca-palavra' || !sala.jogadores.includes(socket.id)) return;
    const st = sala.estadoCacaPalavra;
    if (!st || st.fase === 'CONFIGURANDO_PALAVRAS') return;

    const jogadores = montarJogadoresSala(sala);
    st.jogadores = jogadores;
    const jogador = jogadores.find((j) => j.id === socket.id);
    if (!jogador) return;

    const palavrasValidasSet = new Set(st.palavrasAlvo);
    const encontradasLimpas = [
      ...new Set((encontradas || []).filter((p) => palavrasValidasSet.has(p))),
    ];

    const prog = st.progressoJogadores[socket.id] || {
      nome: jogador.nome,
      encontradas: [],
      concluiuEmMs: null,
    };
    prog.nome = jogador.nome;
    prog.encontradas = encontradasLimpas;
    st.progressoJogadores[socket.id] = prog;

    if (encontradasLimpas.length >= st.palavrasAlvo.length && prog.concluiuEmMs === null) {
      const tempoFinalMs = st.inicioRodadaTs
        ? Math.max(500, Date.now() - st.inicioRodadaTs)
        : tempoMs || 1000;
      prog.concluiuEmMs = tempoFinalMs;

      st.classificacao.push({
        pos: st.classificacao.length + 1,
        id: socket.id,
        nome: jogador.nome,
        encontradasCount: encontradasLimpas.length,
        totalPalavras: st.palavrasAlvo.length,
        tempoMs: tempoFinalMs,
      });

      if (st.classificacao.length === 1) {
        st.vencedorInfo = {
          id: socket.id,
          nome: jogador.nome,
          tempoMs: tempoFinalMs,
        };
        st.placar[jogador.nome] = (st.placar[jogador.nome] || 0) + 1;
      }

      if (st.classificacao.length >= jogadores.length) {
        st.fase = 'FINALIZADO';
      }
    }

    io.to(codigoSala).emit('atualizar-jogo', st);
  });

  socket.on('nova-rodada-caca-palavra', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'caca-palavra' || sala.host !== socket.id) return;
    const placarAtual = sala.estadoCacaPalavra?.placar || {};
    sala.estadoCacaPalavra = novoEstadoCacaPalavra({
      jogadores: montarJogadoresSala(sala),
      placar: placarAtual,
    });
    io.to(codigoSala).emit('atualizar-jogo', sala.estadoCacaPalavra);
  });

  // =========================================================
  // EVENTOS DO JOGO DE DOMINÓ (2 A 4 JOGADORES: MODO RECREATIVO)
  // =========================================================
  socket.on('sincronizar-domino', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'domino' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoDomino) {
      sala.estadoDomino = novoEstadoDomino({ jogadores: montarJogadoresSala(sala) });
    } else {
      sala.estadoDomino.jogadores = montarJogadoresSala(sala);
    }
    socket.emit('estado-domino', sala.estadoDomino);
  });

  socket.on('iniciar-domino', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'domino' || sala.host !== socket.id) return;
    if (sala.jogadores.length < 2) {
      socket.emit('erro', { mensagem: 'São necessários pelo menos 2 jogadores para iniciar.' });
      return;
    }

    const numeroPartida = sala.estadoDomino?.numeroPartida || 1;
    const placarAtual = sala.estadoDomino?.placar || {};
    sala.estadoDomino = novoEstadoDomino({
      jogadores: montarJogadoresSala(sala),
      placar: placarAtual,
      numeroPartida,
      iniciarDireto: true,
    });
    io.to(codigoSala).emit('atualizar-jogo', sala.estadoDomino);
  });

  socket.on('nova-rodada-domino', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'domino' || !sala.jogadores.includes(socket.id)) return;
    if (sala.jogadores.length < 2) return;

    const proximaPartida = (sala.estadoDomino?.numeroPartida || 1) + 1;
    const placarAtual = sala.estadoDomino?.placar || {};
    sala.estadoDomino = novoEstadoDomino({
      jogadores: montarJogadoresSala(sala),
      placar: placarAtual,
      numeroPartida: proximaPartida,
      iniciarDireto: true,
    });
    io.to(codigoSala).emit('atualizar-jogo', sala.estadoDomino);
  });

  // =========================================================
  // EVENTOS DO JOGO DA FORCA (2 JOGADORES: ADMIN E CONVIDADO)
  // =========================================================
  socket.on('sincronizar-forca', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'forca' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoForca) {
      sala.estadoForca = novoEstadoForca({ primeiraPartida: true });
    }
    socket.emit('estado-forca', sala.estadoForca);
  });

  socket.on('nova-rodada-forca', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'forca' || !sala.jogadores.includes(socket.id)) return;
    const placarAtual = sala.estadoForca?.placar ?? { admin: 0, convidado: 0 };
    sala.estadoForca = novoEstadoForca({ placar: placarAtual, primeiraPartida: false });
    io.to(codigoSala).emit('atualizar-jogo', sala.estadoForca);
  });

  // =========================================================
  // EVENTOS DO JOGO DE XADREZ (2 JOGADORES: REGRA BRASILEIRA)
  // =========================================================
  socket.on('sincronizar-xadrez', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'xadrez' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoXadrez) {
      sala.estadoXadrez = novoEstadoXadrez({ primeiraPartida: true });
    }
    socket.emit('estado-xadrez', sala.estadoXadrez);
  });

  socket.on('nova-rodada-xadrez', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'xadrez' || !sala.jogadores.includes(socket.id)) return;
    const placarAtual = sala.estadoXadrez?.placar ?? { admin: 0, convidado: 0, empates: 0 };
    sala.estadoXadrez = novoEstadoXadrez({ placar: placarAtual, primeiraPartida: false });
    io.to(codigoSala).emit('atualizar-jogo', sala.estadoXadrez);
  });

  // =========================================================
  // EVENTOS DO JOGO DE DAMAS (2 JOGADORES: REGRA BRASILEIRA)
  // =========================================================
  socket.on('sincronizar-dama', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'dama' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoDama) {
      sala.estadoDama = novoEstadoDama({ primeiraPartida: true });
    }
    socket.emit('estado-dama', sala.estadoDama);
  });

  socket.on('nova-rodada-dama', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'dama' || !sala.jogadores.includes(socket.id)) return;
    const placarAtual = sala.estadoDama?.placar ?? { admin: 0, convidado: 0 };
    sala.estadoDama = novoEstadoDama({ placar: placarAtual, primeiraPartida: false });
    io.to(codigoSala).emit('atualizar-jogo', sala.estadoDama);
  });

  // =========================================================
  // EVENTOS DO JOGO DA VELHA (2 JOGADORES: ADMIN E CONVIDADO)
  // =========================================================
  socket.on('sincronizar-velha', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'velha' || !sala.jogadores.includes(socket.id)) return;
    if (!sala.estadoVelha) {
      sala.estadoVelha = novoEstadoVelha({ primeiraPartida: true });
    }
    socket.emit('estado-velha', sala.estadoVelha);
  });

  socket.on('nova-rodada-velha', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala || sala.jogo !== 'velha' || !sala.jogadores.includes(socket.id)) return;
    const placarAtual = sala.estadoVelha?.placar ?? { admin: 0, convidado: 0, empates: 0 };
    sala.estadoVelha = novoEstadoVelha({ placar: placarAtual, primeiraPartida: false });
    io.to(codigoSala).emit('atualizar-jogo', sala.estadoVelha);
  });

  // =========================================================
  // EVENTOS DO STOP (ADEDONHA: MÍNIMO 2, MÁXIMO 4 JOGADORES)
  // =========================================================
  socket.on('sincronizar-stop', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala?.stop || !sala.jogadores.includes(socket.id)) return;
    socket.emit('estado-stop', estadoStop(sala));
  });

  socket.on('acao-config-stop', ({ codigoSala, categorias }) => {
    const sala = salas.get(codigoSala);
    if (!sala?.stop || sala.host !== socket.id || sala.stop.emRodada) return;
    if (!categoriasStopValidas(categorias)) {
      socket.emit('erro', { mensagem: 'Escolha de 3 a 8 categorias válidas.' });
      return;
    }
    sala.stop.categorias = categorias;
    socket.to(codigoSala).emit('configurar-categorias', { categorias });
  });

  socket.on('confirmar-config-stop', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala?.stop || sala.host !== socket.id || sala.stop.emRodada) return;
    sala.stop.configurada = true;
    sala.stop.prontos.clear();
    io.to(codigoSala).emit('config-stop-confirmada', { categorias: sala.stop.categorias });
    emitirLobbyStop(codigoSala, sala);
  });

  socket.on('reabrir-config-stop', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala?.stop || sala.host !== socket.id || sala.stop.emRodada) return;
    sala.stop.configurada = false;
    sala.stop.prontos.clear();
    io.to(codigoSala).emit('config-stop-reaberta');
    emitirLobbyStop(codigoSala, sala);
  });

  socket.on('pronto-stop', ({ codigoSala, pronto }) => {
    const sala = salas.get(codigoSala);
    if (!sala?.stop || !sala.jogadores.includes(socket.id)) return;
    const st = sala.stop;

    if (!st.configurada) {
      socket.emit('erro', { mensagem: 'O admin ainda está escolhendo as categorias.' });
      return;
    }
    if (st.emRodada) {
      socket.emit('erro', { mensagem: 'Aguarde o fim da rodada atual.' });
      return;
    }

    if (pronto) {
      if (sala.jogadores.length < MINIMO_STOP) {
        socket.emit('erro', { mensagem: `São necessários pelo menos ${MINIMO_STOP} jogadores para iniciar.` });
        return;
      }
      st.prontos.add(socket.id);
    } else {
      st.prontos.delete(socket.id);
    }

    emitirLobbyStop(codigoSala, sala);
    tentarIniciarStop(codigoSala, sala);
  });

  socket.on('apertar-stop', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala?.stop || !sala.jogadores.includes(socket.id) || !sala.stop.emRodada) return;
    sala.stop.emRodada = false;
    io.to(codigoSala).emit('stop-acionado', { quemApertou: socket.id });
  });

  socket.on('enviar-respostas-stop', ({ codigoSala, respostas }) => {
    const sala = salas.get(codigoSala);
    if (!sala?.stop || !sala.jogadores.includes(socket.id)) return;
    const indiceJogador = sala.jogadores.indexOf(socket.id) + 1;
    io.to(codigoSala).emit('jogador-enviou-respostas', {
      socketId: socket.id,
      nomeJogador: indiceJogador === 1 ? 'Admin (Jogador 1)' : `Jogador ${indiceJogador}`,
      respostas,
    });
  });

  socket.on('disconnect', (motivo) => {
    console.log(`❌ Usuário desconectado: ${socket.id} (${motivo})`);
    aoDesconectar(socket);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
});
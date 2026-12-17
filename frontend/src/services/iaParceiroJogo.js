// =====================================================================
// SERVIÇO DO PARCEIRO IA (MODO MULTIPLAYER 2+ JOGADORES E COACH SOLO)
// Conecta o AssistenteIA.jsx aos eventos do backend/server.js e fornece
// regras, contexto de turno e cálculo de jogadas para os jogos do Hub.
// =====================================================================

import { calcularJogadaDamaIA } from './iaMotorDama.js';
import { calcularJogadaXadrezIA } from './iaMotorXadrez.js';
import { iniciarPilotoHillside, pararPilotoHillside } from './iaMotorHillside.js';

export const ID_PARCEIRO_IA = 'IA_PARCEIRO';
export const NOME_PARCEIRO_IA = 'Parceiro IA ✨';

// ---------------------------------------------------------------------
// METADADOS E REGRAS DE PARCEIRO POR JOGO
// ---------------------------------------------------------------------
export const JOGOS_CATALOGO_IA = {
  adivinha: {
    id: 'adivinha',
    nome: 'Origami Adivinha',
    minJogadores: 2,
    maxJogadores: 2,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      'Um jogador segura/controla o origami e o outro escolhe cor, número e aba para revelar o destino.',
    instrucoesParceiro:
      'Você é sempre a participante: escolhe cor, número e aba automaticamente; quem roda o origami é o Admin humano. Comente o destino revelado de forma leve e divertida.',
  },
  stop: {
    id: 'stop',
    nome: 'Stop! (Adedonha)',
    minJogadores: 2,
    maxJogadores: 4,
    suportaParceiroIA: true,
    automacaoServidor: true,
    papelIA: 'participante',
    resumoRegras:
      'O Admin confirma de 3 a 8 categorias, uma letra é sorteada e todos preenchem antes de alguém gritar STOP!.',
    instrucoesParceiro:
      'O servidor já marca o Parceiro IA como pronto automaticamente. Quando uma letra for sorteada, ajude ou compita preenchendo palavras válidas em português sem revelar respostas antes do STOP!.',
  },
  velha: {
    id: 'velha',
    nome: 'Jogo da Velha',
    minJogadores: 2,
    maxJogadores: 2,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      'Tabuleiro 3x3 (índices 0 a 8). Vence quem alinhar 3 símbolos iguais na horizontal, vertical ou diagonal.',
    instrucoesParceiro:
      'Jogue como Convidado (ou Admin se assumir esse símbolo) respeitando rigorosamente o turnoSimbolo e escolhendo apenas casas vazias (null).',
  },
  dama: {
    id: 'dama',
    nome: 'Jogo de Damas',
    minJogadores: 2,
    maxJogadores: 2,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      'Tabuleiro 8x8 na Regra Brasileira (casas escuras). Captura obrigatória, inclusive para trás, e promoção a Dama na última fileira.',
    instrucoesParceiro:
      'A IA joga automaticamente na sua vez (busca de 3 lances com captura obrigatória e maioria). Comente lances táticos de forma breve.',
  },
  xadrez: {
    id: 'xadrez',
    nome: 'Jogo de Xadrez',
    minJogadores: 2,
    maxJogadores: 2,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      'Tabuleiro 8x8 com peças bege e preto, roque, en passant, promoção de peão e detecção de xeque/xeque-mate.',
    instrucoesParceiro:
      'A IA joga automaticamente na sua vez (busca de 3 lances, com roque, en passant e promoção). Comente xeques e capturas de forma breve.',
  },
  forca: {
    id: 'forca',
    nome: 'Jogo da Forca',
    minJogadores: 2,
    maxJogadores: 2,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      'Um jogador define a palavra secreta (papelPalavra) e o outro tenta adivinhar letra por letra antes de completar o boneco.',
    instrucoesParceiro:
      'Se papelPalavra for seu papel, escolha uma palavra comum em português sem acentos. Se for o adivinhador, chute uma letra por vez ainda não usada.',
  },
  domino: {
    id: 'domino',
    nome: 'Dominó Tradicional',
    minJogadores: 2,
    maxJogadores: 4,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      '28 peças (0-0 a 6-6), 7 peças por jogador, encaixe nas pontas pontaEsquerda ou pontaDireita; compra do monte se não tiver peça.',
    instrucoesParceiro:
      'Observe sua mão em maos[IA_PARCEIRO] e combine com pontaEsquerda ou pontaDireita. Avise se precisar comprar do monte ou passar.',
  },
  'caca-palavra': {
    id: 'caca-palavra',
    nome: 'Caça-Palavras',
    minJogadores: 2,
    maxJogadores: 30,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'participante',
    resumoRegras:
      'Corrida em tempo real para encontrar todas as palavrasAlvo na grade antes dos outros jogadores.',
    instrucoesParceiro:
      'Incentive o jogador durante a busca, dê dicas sutis de direção (horizontal/vertical/diagonal) se ele pedir ajuda e comemore o tempo final.',
  },
  cruzadinha: {
    id: 'cruzadinha',
    nome: 'Palavras Cruzadas',
    minJogadores: 2,
    maxJogadores: 30,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'participante',
    resumoRegras:
      'Corrida para preencher todas as palavras cruzadas horizontais e verticais com base nas dicas.',
    instrucoesParceiro:
      'Ajude o jogador com pistas extras sem entregar a palavra de graça (a menos que ele peça a resposta) e acompanhe a classificação.',
  },
  memoria: {
    id: 'memoria',
    nome: 'Jogo da Memória',
    minJogadores: 2,
    maxJogadores: 4,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      '18 cartas (9 pares de animais/frutas) escolhidas pelo Admin. Quem acerta um par pontua e joga novamente.',
    instrucoesParceiro:
      'A IA vira as cartas sozinha na sua vez e só lembra das cartas que realmente foram reveladas. Comente os pares e mantenha o ritmo leve.',
  },
  minhoca: {
    id: 'minhoca',
    nome: 'Jogo da Minhoca',
    minJogadores: 2,
    maxJogadores: 8,
    suportaParceiroIA: true,
    automacaoServidor: true,
    papelIA: 'oponente',
    resumoRegras:
      'Arena multiplayer com 16 frutas e 5 vidas por jogador. Colete orbes, use turbo e elimine oponentes.',
    instrucoesParceiro:
      'O servidor já seleciona a fruta da IA automaticamente na tela de escolha. Narre a partida e dê dicas de sobrevivência na arena.',
  },
  uno: {
    id: 'uno',
    nome: 'UNO Oficial',
    minJogadores: 2,
    maxJogadores: 10,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      'Baralho oficial de 108 cartas. Combine corAtiva ou valor da cartaTopo, use cartas especiais (+2, Inverter, Pular, Coringa, +4) e grite UNO com 1 carta.',
    instrucoesParceiro:
      'Consulte maos[IA_PARCEIRO], cartaTopo e corAtiva. Jogue uma carta compatível, escolha a cor predominante ao usar Coringa e lembre-se de gritar UNO.',
  },
  'batalha-naval': {
    id: 'batalha-naval',
    nome: 'Batalha Naval',
    minJogadores: 2,
    maxJogadores: 2,
    suportaParceiroIA: true,
    automacaoServidor: true,
    papelIA: 'oponente',
    resumoRegras:
      'Posicionamento oculto da frota em grade 10x10 (A1 a J10) seguido de combate por turnos. Acertar dá direito a novo tiro.',
    instrucoesParceiro:
      'O servidor posiciona a frota da IA e dispara automaticamente na vez dela. Provoque amigavelmente e comente os acertos e navios afundados!',
  },
  'pedra-papel-tesoura': {
    id: 'pedra-papel-tesoura',
    nome: 'Pedra, Papel e Tesoura',
    minJogadores: 2,
    maxJogadores: 3,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      'Duelo rápido para 2 a 3 jogadores: Pedra vence Tesoura, Tesoura vence Papel, Papel vence Pedra.',
    instrucoesParceiro:
      'A IA entra na arena e escolhe a peça (pedra, papel ou tesoura) sozinha, sem revelar. O Admin inicia a batalha quando todos escolherem.',
  },
  'quebra-cabeca': {
    id: 'quebra-cabeca',
    nome: 'Quebra-Cabeça',
    minJogadores: 1,
    maxJogadores: 1,
    suportaParceiroIA: false,
    automacaoServidor: false,
    papelIA: 'coach',
    resumoRegras: 'Modo individual para montar a imagem no menor tempo e número de movimentos.',
    instrucoesParceiro:
      'Este jogo é individual (1 jogador). Atue como treinador dando dicas de montagem (começar pelas bordas e cantos).',
  },
  'duck-hunt': {
    id: 'duck-hunt',
    nome: 'Revoada Retrô',
    minJogadores: 1,
    maxJogadores: 1,
    suportaParceiroIA: false,
    automacaoServidor: false,
    papelIA: 'coach',
    resumoRegras: 'Modo solo estilo fliperama clássico de mira e reflexo.',
    instrucoesParceiro:
      'Este jogo é individual (1 jogador). Atue como narrador de fliperama incentivando a pontaria e os combos.',
  },
  hillside: {
    id: 'hillside',
    nome: 'Summit Rush Racing',
    minJogadores: 2,
    maxJogadores: 4,
    suportaParceiroIA: true,
    automacaoServidor: false,
    papelIA: 'oponente',
    resumoRegras:
      'Corrida 2D em colinas com física de aceleração, freio/equilíbrio no ar, combustível e telemetria multiplayer.',
    instrucoesParceiro:
      'Acompanhe o progresso dos pilotos na pista, dê dicas de controle de inclinação nas rampas e narre a disputa até a linha de chegada.',
  },
};

export function obterConfigJogoIA(jogoId) {
  if (!jogoId) return null;
  return (
    JOGOS_CATALOGO_IA[jogoId] || {
      id: jogoId,
      nome: jogoId,
      minJogadores: 2,
      maxJogadores: 4,
      suportaParceiroIA: true,
      automacaoServidor: false,
      papelIA: 'oponente',
      resumoRegras: 'Partida multiplayer em tempo real no Hub de Jogos.',
      instrucoesParceiro: 'Jogue de forma amigável, respeitando os turnos e as regras da sala.',
    }
  );
}

export function jogoSuportaParceiroIA(jogoId) {
  const cfg = obterConfigJogoIA(jogoId);
  return Boolean(cfg && cfg.suportaParceiroIA);
}

export function salaTemParceiroIA(estadoSala, totalJogadores = 1) {
  if (!estadoSala) return false;
  if (estadoSala.comIA === true) return true;
  if (Array.isArray(estadoSala.jogadores)) {
    return estadoSala.jogadores.some(
      (j) => j === ID_PARCEIRO_IA || j?.id === ID_PARCEIRO_IA || j?.ehIA
    );
  }
  if (Array.isArray(estadoSala.lobby)) {
    return estadoSala.lobby.some((j) => j?.id === ID_PARCEIRO_IA || j?.ehIA);
  }
  return totalJogadores >= 2 && Boolean(estadoSala.parceiroIAAtivo);
}

// ---------------------------------------------------------------------
// COMUNICAÇÃO SOCKET.IO COM O BACKEND (backend/server.js)
// ---------------------------------------------------------------------
export function convidarParceiroIA(socket, codigoSala) {
  if (!socket || !codigoSala) return false;
  socket.emit('adicionar-parceiro-ia', { codigoSala });
  return true;
}

export function dispensarParceiroIA(socket, codigoSala) {
  if (!socket || !codigoSala) return false;
  socket.emit('remover-parceiro-ia', { codigoSala });
  return true;
}

export function consultarEstadoSalaIA(socket, codigoSala, timeoutMs = 2500) {
  return new Promise((resolve) => {
    if (!socket || !codigoSala) {
      resolve(null);
      return;
    }

    let finalizado = false;
    const timer = setTimeout(() => {
      if (!finalizado) {
        finalizado = true;
        resolve(null);
      }
    }, timeoutMs);

    socket.emit('consultar-estado-sala', { codigoSala }, (resposta) => {
      if (!finalizado) {
        finalizado = true;
        clearTimeout(timer);
        resolve(resposta?.erro ? null : resposta);
      }
    });
  });
}

export function enviarAcaoParceiroIA(
  socket,
  { codigoSala, jogada = null, dadosEstado = null, comentario = '' }
) {
  if (!socket || !codigoSala) return false;
  socket.emit('acao-parceiro-ia', {
    codigoSala,
    jogada,
    dadosEstado,
    comentario,
  });
  return true;
}

// ---------------------------------------------------------------------
// LÓGICA DE JOGADAS DA IA POR JOGO
// ---------------------------------------------------------------------

// 1. JOGO DA VELHA
const LINHAS_VITORIA_VELHA = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function verificarVencedorVelha(tabuleiro) {
  for (const linha of LINHAS_VITORIA_VELHA) {
    const [a, b, c] = linha;
    if (tabuleiro[a] && tabuleiro[a] === tabuleiro[b] && tabuleiro[a] === tabuleiro[c]) {
      return { simbolo: tabuleiro[a], linha };
    }
  }
  return null;
}

function encontrarJogadaDecisivaVelha(tabuleiro, simbolo) {
  for (const [a, b, c] of LINHAS_VITORIA_VELHA) {
    const trio = [tabuleiro[a], tabuleiro[b], tabuleiro[c]];
    const qtdSimbolo = trio.filter((v) => v === simbolo).length;
    const qtdVazio = trio.filter((v) => v === null).length;
    if (qtdSimbolo === 2 && qtdVazio === 1) {
      if (tabuleiro[a] === null) return a;
      if (tabuleiro[b] === null) return b;
      if (tabuleiro[c] === null) return c;
    }
  }
  return -1;
}

export function calcularJogadaVelhaIA(estadoVelha, papelIA = 'convidado') {
  if (!estadoVelha || !Array.isArray(estadoVelha.tabuleiro)) return null;
  if (estadoVelha.vencedorSimbolo || estadoVelha.empate) return null;

  const simboloAdmin = estadoVelha.simboloAdmin || 'X';
  const simboloConvidado = estadoVelha.simboloConvidado || 'O';
  const simboloIA = papelIA === 'admin' ? simboloAdmin : simboloConvidado;
  const simboloHumano = papelIA === 'admin' ? simboloConvidado : simboloAdmin;

  if (estadoVelha.turnoSimbolo !== simboloIA) return null;

  const tab = [...estadoVelha.tabuleiro];
  const vazias = tab
    .map((valor, idx) => (valor === null ? idx : -1))
    .filter((idx) => idx >= 0);

  if (vazias.length === 0) return null;

  // 1) Tenta vencer imediatamente; 2) Bloqueia vitória do oponente; 3) Centro; 4) Cantos; 5) Laterais
  let indice = encontrarJogadaDecisivaVelha(tab, simboloIA);
  let motivo = 'fechei a linha';

  if (indice < 0) {
    indice = encontrarJogadaDecisivaVelha(tab, simboloHumano);
    motivo = 'bloqueei sua jogada';
  }
  if (indice < 0 && tab[4] === null) {
    indice = 4;
    motivo = 'dominei o centro';
  }
  if (indice < 0) {
    const cantos = [0, 2, 6, 8].filter((c) => tab[c] === null);
    if (cantos.length > 0) {
      indice = cantos[Math.floor(Math.random() * cantos.length)];
      motivo = 'peguei um canto estratégico';
    }
  }
  if (indice < 0) {
    indice = vazias[Math.floor(Math.random() * vazias.length)];
    motivo = 'marquei minha posição';
  }

  tab[indice] = simboloIA;

  const resultadoVitoria = verificarVencedorVelha(tab);
  const deuEmpate = !resultadoVitoria && tab.every((cel) => cel !== null);
  const placarAtual = estadoVelha.placar || { admin: 0, convidado: 0, empates: 0 };
  const novoPlacar = { ...placarAtual };

  if (resultadoVitoria) {
    novoPlacar[papelIA] = (novoPlacar[papelIA] || 0) + 1;
  } else if (deuEmpate) {
    novoPlacar.empates = (novoPlacar.empates || 0) + 1;
  }

  const linhaCoords = Math.floor(indice / 3) + 1;
  const colunaCoords = (indice % 3) + 1;
  const comentario = resultadoVitoria
    ? `✨ Fechei três "${simboloIA}" na linha ${linhaCoords}, coluna ${colunaCoords}! Vitória da IA!`
    : deuEmpate
    ? `🤝 Joguei "${simboloIA}" (L${linhaCoords}, C${colunaCoords}) — deu velha! Empate!`
    : `🎯 Joguei "${simboloIA}" na linha ${linhaCoords}, coluna ${colunaCoords} (${motivo}). Sua vez!`;

  const dadosEstado = {
    ...estadoVelha,
    tabuleiro: tab,
    turnoSimbolo: simboloHumano,
    vencedorSimbolo: resultadoVitoria ? resultadoVitoria.simbolo : null,
    linhaVencedora: resultadoVitoria ? resultadoVitoria.linha : [],
    empate: deuEmpate,
    placar: novoPlacar,
  };

  return {
    jogada: { tipo: 'velha-marcar', indice, simbolo: simboloIA },
    dadosEstado,
    comentario,
  };
}

// 2. JOGO DA FORCA
const BANCO_PALAVRAS_FORCA = [
  'ABACAXI',
  'ASTRONAUTA',
  'BIBLIOTECA',
  'BORBOLETA',
  'CACHOEIRA',
  'CAMALEAO',
  'CHOCOLATE',
  'DINOSSAURO',
  'ELEFANTE',
  'ESCOLA',
  'ESTRELA',
  'FLAMINGO',
  'GIRASSOL',
  'GUITARRA',
  'HORIZONTE',
  'LABIRINTO',
  'MONTANHA',
  'OCEANO',
  'ORQUESTRA',
  'PAPAGAIO',
  'PLANETA',
  'RECREIO',
  'TARTARUGA',
  'UNIVERSO',
  'VULCAO',
];

const FREQUENCIA_LETRAS_PT = 'AEOSRINDMUTCLPVGHQBFZJXKWY';

export function sugerirJogadaForcaIA(estadoForca, papelIA = 'convidado') {
  if (!estadoForca) return null;

  // Fase 1: A IA é quem escolhe a palavra secreta
  if (estadoForca.fase === 'ESCOLHENDO_PALAVRA' && estadoForca.papelPalavra === papelIA) {
    const palavra =
      BANCO_PALAVRAS_FORCA[Math.floor(Math.random() * BANCO_PALAVRAS_FORCA.length)];

    return {
      jogada: { tipo: 'forca-definir-palavra', tamanho: palavra.length },
      dadosEstado: {
        ...estadoForca,
        fase: 'JOGANDO',
        palavraSecreta: palavra,
        letrasCorretas: [],
        letrasErradas: [],
        letraPendente: null,
        vencedorPapel: null,
        motivoFim: '',
      },
      comentario: `🤫 Escolhi uma palavra secreta de ${palavra.length} letras! Pode começar a chutar.`,
    };
  }

  // Fase 2: A IA tenta adivinhar uma letra
  if (estadoForca.fase === 'JOGANDO' && estadoForca.papelPalavra !== papelIA) {
    const usadas = new Set([
      ...(estadoForca.letrasCorretas || []),
      ...(estadoForca.letrasErradas || []),
    ]);
    const proximaLetra =
      [...FREQUENCIA_LETRAS_PT].find((l) => !usadas.has(l)) || null;

    if (!proximaLetra) return null;

    return {
      jogada: { tipo: 'forca-sugerir-letra', letra: proximaLetra },
      dadosEstado: null,
      comentario: `🔤 Eu chuto a letra "${proximaLetra}"!`,
    };
  }

  return null;
}

// 3. UNO OFICIAL
export function sugerirJogadaUnoIA(estadoUno, idIA = ID_PARCEIRO_IA) {
  if (!estadoUno || estadoUno.fase !== 'JOGANDO') return null;

  const jogadorAtual = estadoUno.jogadores?.[estadoUno.turnoIndex];
  if (!jogadorAtual || jogadorAtual.id !== idIA) return null;

  const mao = estadoUno.maos?.[idIA] || [];
  const cartaTopo = estadoUno.cartaTopo;
  const corAtiva = estadoUno.corAtiva;

  // Escolhe a cor mais abundante na mão para caso jogue Coringa
  const contagemCores = { vermelho: 0, azul: 0, verde: 0, amarelo: 0 };
  mao.forEach((c) => {
    if (contagemCores[c.cor] !== undefined) contagemCores[c.cor] += 1;
  });
  const melhorCor = Object.entries(contagemCores).sort((a, b) => b[1] - a[1])[0]?.[0] || 'vermelho';

  const compativeis = mao.filter(
    (c) =>
      c.cor === 'preto' ||
      (corAtiva && c.cor === corAtiva) ||
      (cartaTopo && c.valor === cartaTopo.valor)
  );

  if (compativeis.length > 0) {
    // Prioriza cartas coloridas antes de gastar Coringa / +4
    const preferida =
      compativeis.find((c) => c.cor !== 'preto') || compativeis[0];
    const gritarUno = mao.length === 2;

    return {
      jogada: {
        tipo: 'uno-jogar-carta',
        cartaId: preferida.id,
        carta: preferida,
        corEscolhida: preferida.cor === 'preto' ? melhorCor : preferida.cor,
        gritarUno,
      },
      dadosEstado: null,
      comentario: `🎴 Jogo ${preferida.valor} (${preferida.cor === 'preto' ? `escolho ${melhorCor}` : preferida.cor})${gritarUno ? ' — UNO! 📣' : '!'}`,
    };
  }

  return {
    jogada: {
      tipo: estadoUno.comprouNaVez ? 'uno-passar-vez' : 'uno-comprar-carta',
    },
    dadosEstado: null,
    comentario: estadoUno.comprouNaVez
      ? '⏭️ Não veio carta compatível, passo a vez!'
      : '🃏 Não tenho carta que combine, vou comprar do monte.',
  };
}

// 4. DOMINÓ TRADICIONAL
export function sugerirJogadaDominoIA(estadoDomino, idIA = ID_PARCEIRO_IA) {
  if (!estadoDomino || estadoDomino.fase !== 'JOGANDO') return null;

  const jogadorAtual = estadoDomino.jogadores?.[estadoDomino.turnoIndex];
  if (!jogadorAtual || jogadorAtual.id !== idIA) return null;

  const mao = estadoDomino.maos?.[idIA] || [];
  const { pontaEsquerda, pontaDireita } = estadoDomino;
  const monte = estadoDomino.monte || [];
  const abrindo = pontaEsquerda == null || pontaDireita == null;

  // Lista todas as combinações (peça + lado) possíveis
  const jogadas = [];
  mao.forEach((peca) => {
    if (abrindo) {
      jogadas.push({ peca, lado: 'esquerda' });
      return;
    }
    if (peca.a === pontaEsquerda || peca.b === pontaEsquerda) {
      jogadas.push({ peca, lado: 'esquerda' });
    }
    if (peca.a === pontaDireita || peca.b === pontaDireita) {
      jogadas.push({ peca, lado: 'direita' });
    }
  });

  if (jogadas.length > 0) {
    // Prioriza carroças e depois descarta as peças mais pesadas
    jogadas.sort((x, y) => {
      const cx = x.peca.a === x.peca.b ? 1 : 0;
      const cy = y.peca.a === y.peca.b ? 1 : 0;
      if (cx !== cy) return cy - cx;
      return y.peca.a + y.peca.b - (x.peca.a + x.peca.b);
    });
    const escolhida = jogadas[0];
    const rotuloPeca = `[${escolhida.peca.a}|${escolhida.peca.b}]`;
    return {
      jogada: {
        tipo: 'domino-jogar',
        pecaId: escolhida.peca.id,
        peca: escolhida.peca,
        lado: escolhida.lado,
      },
      dadosEstado: null,
      comentario: abrindo
        ? `🁣 Abro a mesa com a peça ${rotuloPeca}!`
        : `🁣 Encaixo ${rotuloPeca} na ponta ${escolhida.lado}!`,
    };
  }

  return {
    jogada: { tipo: monte.length > 0 ? 'domino-comprar' : 'domino-passar' },
    dadosEstado: null,
    comentario:
      monte.length > 0
        ? '🁢 Não tenho peça para as pontas, vou comprar do monte.'
        : '⏭️ Sem peças compatíveis e monte vazio — passo a vez!',
  };
}

// 5. STOP! (ADEDONHA)
const DICIONARIO_STOP_BASE = {
  nome: {
    A: 'Ana', B: 'Bruno', C: 'Camila', D: 'Daniel', E: 'Eduarda', F: 'Felipe',
    G: 'Gabriela', H: 'Henrique', I: 'Isabela', J: 'João', K: 'Karina', L: 'Lucas',
    M: 'Mariana', N: 'Natália', O: 'Otávio', P: 'Pedro', Q: 'Quitéria', R: 'Rafael',
    S: 'Sofia', T: 'Tiago', U: 'Ursula', V: 'Vinícius', W: 'Wagner', X: 'Xavier',
    Y: 'Yasmin', Z: 'Zeca',
  },
  cep: {
    A: 'Argentina', B: 'Brasil', C: 'Canadá', D: 'Dinamarca', E: 'Espanha', F: 'França',
    G: 'Grécia', H: 'Holanda', I: 'Itália', J: 'Japão', K: 'Kuwait', L: 'Londres',
    M: 'México', N: 'Noruega', O: 'Ouro Preto', P: 'Portugal', Q: 'Quito', R: 'Rússia',
    S: 'Suíça', T: 'Tailândia', U: 'Uruguai', V: 'Venezuela', W: 'Washington', X: 'Xique-Xique',
    Y: 'Yokohama', Z: 'Zâmbia',
  },
  animal: {
    A: 'Arara', B: 'Baleia', C: 'Cachorro', D: 'Golfinho', E: 'Elefante', F: 'Flamingo',
    G: 'Girafa', H: 'Hipopótamo', I: 'Iguana', J: 'Jacaré', K: 'Kiwi', L: 'Leão',
    M: 'Macaco', N: 'Naja', O: 'Onça', P: 'Pinguim', Q: 'Quati', R: 'Raposa',
    S: 'Sapo', T: 'Tartaruga', U: 'Urso', V: 'Veado', W: 'Wallaby', X: 'Xexéu',
    Y: 'Yak', Z: 'Zebra',
  },
  objeto: {
    A: 'Apontador', B: 'Bola', C: 'Caderno', D: 'Dado', E: 'Escova', F: 'Faca',
    G: 'Garrafa', H: 'Harpa', I: 'Imã', J: 'Janela', K: 'Kart', L: 'Lápis',
    M: 'Mochila', N: 'Navio', O: 'Óculos', P: 'Panela', Q: 'Quadro', R: 'Relógio',
    S: 'Sapato', T: 'Tesoura', U: 'Urna', V: 'Vaso', W: 'Walkie-talkie', X: 'Xícara',
    Y: 'Yoyo', Z: 'Zíper',
  },
  cor: {
    A: 'Azul', B: 'Branco', C: 'Cinza', D: 'Dourado', E: 'Esmeralda', F: 'Fúcsia',
    G: 'Grafite', H: 'Hortelã', I: 'Índigo', J: 'Jade', K: 'Kiwi', L: 'Laranja',
    M: 'Marrom', N: 'Nude', O: 'Ocre', P: 'Preto', Q: 'Quartzo', R: 'Rosa',
    S: 'Salmão', T: 'Turquesa', U: 'Uva', V: 'Verde', W: 'Wenge', X: 'Xanadu',
    Y: 'YInMn Blue', Z: 'Zaffre',
  },
  comida: {
    A: 'Arroz', B: 'Banana', C: 'Chocolate', D: 'Doce de leite', E: 'Esfiha', F: 'Feijão',
    G: 'Goiaba', H: 'Hambúrguer', I: 'Iogurte', J: 'Jabuticaba', K: 'Kibe', L: 'Lasanha',
    M: 'Macarrão', N: 'Nhoque', O: 'Omelete', P: 'Pizza', Q: 'Queijo', R: 'Risoto',
    S: 'Sorvete', T: 'Torta', U: 'Uva', V: 'Vatapá', W: 'Waffle', X: 'Xis-salada',
    Y: 'Yakisoba', Z: 'Zabaglione',
  },
};

export function gerarRespostasStopIA(letra = 'A', categorias = []) {
  const L = String(letra || 'A').trim().toUpperCase().charAt(0);
  const respostas = {};

  categorias.forEach((cat) => {
    const mapaCategoria = DICIONARIO_STOP_BASE[cat];
    if (mapaCategoria && mapaCategoria[L]) {
      respostas[cat] = mapaCategoria[L];
    } else {
      respostas[cat] = `${L}...`;
    }
  });

  return respostas;
}

// 6. PEDRA, PAPEL E TESOURA (ARENA)
// O PPTGame não usa "turnos": cada jogador escolhe uma peça (PPT_ESCOLHA) e o Admin inicia a
// batalha. A IA precisa (1) aparecer na lista de jogadores (PPT_PRESENCA) e (2) escolher.
// Como as mensagens chegam por "subtipo", mantemos um pequeno rastreador de fase.
const estadoInternoPPT = { fase: 'ESCOLHA', escolheu: false };

export function sugerirJogadaPPTIA(dados, idIA = ID_PARCEIRO_IA, forcar = false) {
  if (!dados) return null;
  const st = estadoInternoPPT;

  switch (dados.subtipo) {
    case 'PPT_FRAME':
      if (st.fase !== 'FINALIZADO') st.fase = 'BATALHA';
      return null;
    case 'PPT_INICIAR':
      st.fase = 'BATALHA';
      return null;
    case 'PPT_FIM':
      st.fase = 'FINALIZADO';
      return null;
    case 'PPT_NOVA_RODADA':
      st.fase = 'ESCOLHA';
      st.escolheu = false;
      break;
    case 'PPT_ESCOLHA':
      if (dados.jogadorId === idIA) st.escolheu = true;
      return null;
    case 'PPT_PRESENCA':
      break;
    default:
      // Estado completo vindo de 'estado-ppt' / consulta da sala
      if (dados.fase) st.fase = dados.fase;
      if (dados.escolhas && dados.escolhas[idIA]) st.escolheu = true;
      if (!dados.fase && !dados.escolhas) return null;
  }

  if (st.fase !== 'ESCOLHA') return null;
  if (st.escolheu && !forcar) return null;
  st.escolheu = true;

  const tipos = ['pedra', 'papel', 'tesoura'];
  const escolha = tipos[Math.floor(Math.random() * tipos.length)];

  return {
    jogada: { tipo: 'ppt-escolha', escolha },
    // 1º passo: entrar na lista de jogadores do jogo
    dadosEstado: { subtipo: 'PPT_PRESENCA', jogadorId: idIA, ehAdmin: false },
    // 2º passo: registrar a escolha (sem revelar no chat para não estragar a surpresa)
    seguintes: [
      {
        atrasoMs: 450,
        jogada: { tipo: 'ppt-escolha', escolha },
        dadosEstado: { subtipo: 'PPT_ESCOLHA', jogadorId: idIA, peca: escolha },
        comentario: '✊ Já escolhi a minha peça! Escolha a sua e vamos para a arena!',
      },
    ],
    comentario: '',
  };
}

// 7. JOGO DA MEMÓRIA
// A IA só "lembra" cartas que realmente foram viradas na mesa (todos veem), com uma pequena
// chance de esquecer, para a partida ser justa e divertida.
const memoriaIA = { chave: '', vistas: new Map() };
const CHANCE_LEMBRAR = 0.85;

function atualizarMemoriaIA(estado) {
  const cartas = Array.isArray(estado?.cartas) ? estado.cartas : [];
  if (cartas.length === 0) return;
  const chave = `${estado.numeroPartida ?? 1}|${cartas.map((c) => `${c.id}${c.emoji}`).join(',')}`;
  if (chave !== memoriaIA.chave) {
    memoriaIA.chave = chave;
    memoriaIA.vistas = new Map();
  }
  (estado.cartasViradasIds || []).forEach((id) => {
    const carta = cartas.find((c) => c.id === id);
    if (carta) memoriaIA.vistas.set(id, carta.parId);
  });
}

function sortear(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

export function sugerirJogadaMemoriaIA(estado, idIA = ID_PARCEIRO_IA) {
  if (!estado) return null;
  atualizarMemoriaIA(estado);

  if (estado.fase !== 'JOGANDO' || estado.bloqueadoVirada) return null;
  const jogadores = estado.jogadores || [];
  const jogadorAtual = jogadores[estado.turnoIndex];
  if (!jogadorAtual || jogadorAtual.id !== idIA) return null;

  const cartas = estado.cartas || [];
  const viradas = estado.cartasViradasIds || [];
  if (viradas.length >= 2) return null;

  const livres = cartas.filter((c) => !c.encontradaPorId);
  if (livres.length < 2) return null;
  const livresIds = new Set(livres.map((c) => c.id));

  const baseEstado = (extra) => ({
    autorId: idIA,
    fase: 'JOGANDO',
    jogadores,
    numeroPartida: estado.numeroPartida,
    cartas,
    cartasViradasIds: [],
    bloqueadoVirada: false,
    turnoIndex: estado.turnoIndex,
    paresPorJogador: estado.paresPorJogador || {},
    vencedorInfo: null,
    placar: estado.placar || {},
    ultimaAnimacao: null,
    ...extra,
  });

  // --- 1ª carta da jogada ---
  if (viradas.length === 0) {
    // Par já conhecido? Vira uma das duas para fechar na 2ª carta
    const porPar = new Map();
    memoriaIA.vistas.forEach((parId, id) => {
      if (!livresIds.has(id)) return;
      if (!porPar.has(parId)) porPar.set(parId, []);
      porPar.get(parId).push(id);
    });
    let escolhidaId = null;
    for (const ids of porPar.values()) {
      if (ids.length >= 2 && Math.random() < CHANCE_LEMBRAR) {
        escolhidaId = ids[0];
        break;
      }
    }
    if (!escolhidaId) {
      const desconhecidas = livres.filter((c) => !memoriaIA.vistas.has(c.id));
      escolhidaId = sortear(desconhecidas.length > 0 ? desconhecidas : livres).id;
    }

    return {
      jogada: { tipo: 'memoria-virar', cartaId: escolhidaId },
      dadosEstado: baseEstado({
        cartasViradasIds: [escolhidaId],
        somEvento: 'selecionar',
        somOpcoes: { tom: 3 },
      }),
      comentario: '',
    };
  }

  // --- 2ª carta da jogada ---
  const primeira = cartas.find((c) => c.id === viradas[0]);
  if (!primeira) return null;

  let segunda = null;
  const parConhecido = [...memoriaIA.vistas.entries()].find(
    ([id, parId]) => parId === primeira.parId && id !== primeira.id && livresIds.has(id)
  );
  if (parConhecido && Math.random() < CHANCE_LEMBRAR) {
    segunda = cartas.find((c) => c.id === parConhecido[0]);
  }
  if (!segunda) {
    const candidatas = livres.filter((c) => c.id !== primeira.id);
    const desconhecidas = candidatas.filter((c) => !memoriaIA.vistas.has(c.id));
    segunda = sortear(desconhecidas.length > 0 ? desconhecidas : candidatas);
  }
  memoriaIA.vistas.set(segunda.id, segunda.parId);

  const novasViradas = [primeira.id, segunda.id];

  if (primeira.parId === segunda.parId) {
    const novasCartas = cartas.map((c) =>
      c.parId === primeira.parId
        ? { ...c, encontradaPorId: jogadorAtual.id, encontradaPorNome: jogadorAtual.nome }
        : c
    );
    const progAtual = (estado.paresPorJogador || {})[jogadorAtual.id] || {
      nome: jogadorAtual.nome,
      pares: 0,
      ultimaConquistaTs: 0,
    };
    const novosPares = progAtual.pares + 1;
    const novosParesPorJogador = {
      ...(estado.paresPorJogador || {}),
      [jogadorAtual.id]: { nome: jogadorAtual.nome, pares: novosPares, ultimaConquistaTs: Date.now() },
    };

    if (novasCartas.every((c) => Boolean(c.encontradaPorId))) {
      const ranking = jogadores
        .map((j) => {
          const info = novosParesPorJogador[j.id] || { pares: 0, ultimaConquistaTs: Infinity };
          return {
            id: j.id,
            nome: j.nome,
            pares: info.pares,
            ts: info.ultimaConquistaTs || Infinity,
          };
        })
        .sort((a, b) => b.pares - a.pares || a.ts - b.ts);
      const campeao = ranking[0];
      return {
        jogada: { tipo: 'memoria-virar', cartaId: segunda.id },
        dadosEstado: baseEstado({
          fase: 'FINALIZADO',
          cartas: novasCartas,
          paresPorJogador: novosParesPorJogador,
          vencedorInfo: { id: campeao.id, nome: campeao.nome, pares: campeao.pares },
          placar: { ...(estado.placar || {}), [campeao.nome]: ((estado.placar || {})[campeao.nome] || 0) + 1 },
          ultimaAnimacao: {
            tipo: 'acerto',
            cartasIds: novasViradas,
            texto: `${jogadorAtual.nome} encontrou o último par (${segunda.emoji})!`,
          },
        }),
        comentario: `🏆 Encontrei o último par ${segunda.emoji}! Fim de jogo!`,
      };
    }

    return {
      jogada: { tipo: 'memoria-virar', cartaId: segunda.id },
      dadosEstado: baseEstado({
        cartas: novasCartas,
        paresPorJogador: novosParesPorJogador,
        somEvento: 'acerto',
        somOpcoes: { combo: novosPares },
        ultimaAnimacao: {
          tipo: 'acerto',
          cartasIds: novasViradas,
          texto: `${jogadorAtual.nome} acertou o par ${segunda.emoji} e joga novamente!`,
        },
      }),
      comentario: `🧠 Achei o par ${segunda.emoji}! Jogo de novo.`,
    };
  }

  // Errou: mostra as duas cartas e, depois de um instante, desvira e passa a vez
  const proximoTurno = (estado.turnoIndex + 1) % jogadores.length;
  return {
    jogada: { tipo: 'memoria-virar', cartaId: segunda.id },
    dadosEstado: baseEstado({
      cartasViradasIds: novasViradas,
      bloqueadoVirada: true,
      somEvento: 'erro',
      ultimaAnimacao: {
        tipo: 'erro',
        cartasIds: novasViradas,
        texto: `${jogadorAtual.nome} errou (${primeira.emoji} ≠ ${segunda.emoji})! Virando cartas novamente...`,
      },
    }),
    seguintes: [
      {
        atrasoMs: 1250,
        jogada: { tipo: 'memoria-desvirar' },
        dadosEstado: baseEstado({ turnoIndex: proximoTurno, somEvento: 'clique' }),
        comentario: '',
      },
    ],
    comentario: `😅 Errei (${primeira.emoji} ≠ ${segunda.emoji}). Vou lembrar dessas cartas!`,
  };
}

// 8. ORIGAMI ADIVINHA
// O Admin (humano) segura o origami; a IA é sempre a participante: escolhe cor + número e depois a aba.
const estadoInternoAdivinha = { ultimaEtapaRespondida: null };
const CORES_ADIVINHA = ['Vermelho', 'Azul', 'Verde', 'Amarelo'];

export function sugerirJogadaAdivinhaIA(dados, forcar = false) {
  const etapa = dados?.etapa;
  if (etapa === undefined) return null;
  const st = estadoInternoAdivinha;

  if (etapa !== 'ESCOLHER_COR' && etapa !== 'ESCOLHER_ABA') {
    st.ultimaEtapaRespondida = null; // permite responder de novo na próxima rodada
    return null;
  }
  if (st.ultimaEtapaRespondida === etapa && !forcar) return null;
  st.ultimaEtapaRespondida = etapa;

  if (etapa === 'ESCOLHER_COR') {
    const cor = sortear(CORES_ADIVINHA);
    const numero = 1 + Math.floor(Math.random() * 10);
    return {
      jogada: { tipo: 'adivinha-escolher', cor, numero },
      dadosEstado: { etapa: 'AGUARDANDO_RODAR_1', corEscolhida: cor, numeroEscolhido: numero },
      comentario: `🎨 Escolhi a cor ${cor} e o número ${numero}! Pode rodar o origami.`,
    };
  }

  const aba = 1 + Math.floor(Math.random() * 16);
  return {
    jogada: { tipo: 'adivinha-aba', aba },
    dadosEstado: { etapa: 'AGUARDANDO_RODAR_2', abaEscolhida: aba },
    comentario: `🔮 Escolho a aba ${aba}! Rode para revelar o meu destino.`,
  };
}

// 9. HILLSIDE (CORRIDA)
// A IA aparece na garagem (ESCOLHA_CARRO) e, no sinal de largada, um "piloto fantasma" corre
// pela mesma pista (mesma seed) enviando PROGRESSO e CHEGADA, como um jogador de verdade.
const estadoInternoHillside = { carroId: null, anunciado: false, params: null, largou: false };
const NOME_IA_HILLSIDE = 'Parceiro IA ✨';
const CARROS_IA_HILLSIDE = ['aston-valkyrie', 'ferrari-f40', 'porsche-911-dakar', 'ford-bronco-raptor'];

export function sugerirJogadaHillsideIA(dados, idIA = ID_PARCEIRO_IA, forcar = false) {
  if (!dados || dados.jogo !== 'hillside') return null;
  const st = estadoInternoHillside;
  if (!st.carroId) st.carroId = sortear(CARROS_IA_HILLSIDE);

  const anunciar = () => ({
    jogada: { tipo: 'hillside-escolher-carro', carroId: st.carroId },
    dadosEstado: {
      jogo: 'hillside',
      tipo: 'ESCOLHA_CARRO',
      jogadorId: idIA,
      nome: NOME_IA_HILLSIDE,
      carroId: st.carroId,
      ehLider: false,
    },
    comentario: '',
  });

  switch (dados.tipo) {
    case 'PEDIR_SINCRONIA':
      st.anunciado = true;
      return anunciar();
    case 'ESCOLHA_CARRO':
    case 'CONFIG_LOBBY':
    case 'VOLTAR_LOBBY':
      if (dados.tipo === 'VOLTAR_LOBBY') {
        st.params = null;
        st.largou = false;
        pararPilotoHillside();
      }
      if (dados.jogadorId === idIA) return null;
      if (!st.anunciado || forcar) {
        st.anunciado = true;
        return anunciar();
      }
      return null;
    case 'INICIAR_CORRIDA':
      pararPilotoHillside();
      st.largou = false;
      st.params = {
        largadaId: dados.largadaId || String(dados.seed),
        mapaId: dados.mapaId,
        distancia: dados.distancia,
        seed: dados.seed,
        condicaoId: dados.condicaoId,
      };
      return null;
    case 'SINAL_LARGADA':
      if (!st.params || st.largou) return null;
      if (dados.largadaId && dados.largadaId !== st.params.largadaId) return null;
      st.largou = true;
      return {
        jogada: { tipo: 'hillside-largar' },
        dadosEstado: null,
        pilotoFantasma: {
          acao: 'iniciar',
          params: st.params,
          carroId: st.carroId,
          nome: NOME_IA_HILLSIDE,
        },
        comentario: '🏎️ Largada! Vou com tudo na pista!',
      };
    default:
      return null;
  }
}

// Executa comandos do piloto fantasma (corrida em tempo real, fora do ciclo de turnos)
export function executarPilotoFantasmaIA(comando, emitir) {
  if (!comando) return;
  if (comando.acao === 'parar') {
    pararPilotoHillside();
    return;
  }
  if (comando.acao === 'iniciar') {
    iniciarPilotoHillside({
      params: comando.params,
      carroId: comando.carroId,
      nome: comando.nome,
      emitir,
    });
  }
}

export function reiniciarMemoriaInternaIA() {
  pararPilotoHillside();
  estadoInternoHillside.carroId = null;
  estadoInternoHillside.anunciado = false;
  estadoInternoHillside.params = null;
  estadoInternoHillside.largou = false;
  estadoInternoPPT.fase = 'ESCOLHA';
  estadoInternoPPT.escolheu = false;
  memoriaIA.chave = '';
  memoriaIA.vistas = new Map();
  estadoInternoAdivinha.ultimaEtapaRespondida = null;
}

// Jogos cujo "turno" é controlado por rastreadores internos (sem assinatura de estado)
export const JOGOS_COM_RASTREADOR_INTERNO = ['pedra-papel-tesoura', 'adivinha', 'hillside'];

// ---------------------------------------------------------------------
// DISPATCHER UNIFICADO PARA EXECUÇÃO AUTOMÁTICA DE TURNO DA IA
// ---------------------------------------------------------------------
export function calcularAcaoAutomaticaIA({
  jogoId,
  estadoAtual,
  papelIA = 'convidado',
  idIA = ID_PARCEIRO_IA,
  forcar = false,
}) {
  if (!jogoId || !estadoAtual) return null;

  if (jogoId === 'velha') {
    return calcularJogadaVelhaIA(estadoAtual, papelIA);
  }
  if (jogoId === 'forca') {
    return sugerirJogadaForcaIA(estadoAtual, papelIA);
  }
  if (jogoId === 'uno') {
    return sugerirJogadaUnoIA(estadoAtual, idIA);
  }
  if (jogoId === 'domino') {
    return sugerirJogadaDominoIA(estadoAtual, idIA);
  }
  if (jogoId === 'dama') {
    return calcularJogadaDamaIA(estadoAtual, papelIA);
  }
  if (jogoId === 'xadrez') {
    return calcularJogadaXadrezIA(estadoAtual, papelIA);
  }
  if (jogoId === 'memoria') {
    return sugerirJogadaMemoriaIA(estadoAtual, idIA);
  }
  if (jogoId === 'pedra-papel-tesoura') {
    return sugerirJogadaPPTIA(estadoAtual, idIA, forcar);
  }
  if (jogoId === 'adivinha') {
    return sugerirJogadaAdivinhaIA(estadoAtual, forcar);
  }
  if (jogoId === 'hillside') {
    return sugerirJogadaHillsideIA(estadoAtual, idIA, forcar);
  }

  return null;
}

// ---------------------------------------------------------------------
// CONSTRUTOR DE CONTEXTO PARA O PROMPT DO GEMINI (AssistenteIA.jsx)
// ---------------------------------------------------------------------
export function montarContextoPromptIA({
  jogoAtual,
  codigoSala,
  totalJogadores = 1,
  lider,
  meuSocketId,
  comIA = false,
  estadoSala = null,
}) {
  const cfg = obterConfigJogoIA(jogoAtual);
  const souLider = Boolean(lider && meuSocketId && lider === meuSocketId);

  if (!cfg) {
    return [
      'CONTEXTO DO HUB DE JOGOS:',
      '- O usuário está no Menu Principal escolhendo um jogo ou entrando em uma sala.',
      '- Ajude a escolher um jogo, explique como criar/entrar em salas pelo código ou ofereça jogar junto em qualquer jogo de 2 ou mais jogadores.',
    ].join('\n');
  }

  const linhas = [
    `CONTEXTO DA PARTIDA ATUAL (${cfg.nome.toUpperCase()}):`,
    `- ID do jogo: ${cfg.id} | Jogadores permitidos: ${cfg.minJogadores} a ${cfg.maxJogadores}.`,
    `- Código da sala: ${codigoSala || 'modo solo / sem sala'}.`,
    `- Total de participantes na sala: ${totalJogadores}.`,
    `- Papel do usuário humano: ${souLider ? 'Admin (Líder da sala)' : 'Convidado'}.`,
    `- Parceiro IA ativo na sala: ${comIA ? 'SIM (você está participando como Parceiro IA ✨)' : 'NÃO'}.`,
    `- Regras resumidas: ${cfg.resumoRegras}`,
    `- Sua postura neste jogo: ${cfg.instrucoesParceiro}`,
  ];

  if (estadoSala) {
    try {
      const resumoEstado = JSON.stringify(estadoSala).slice(0, 1400);
      linhas.push(`- Estado atual sincronizado da sala (JSON): ${resumoEstado}`);
    } catch {
      // ignora erro de serialização circular
    }
  }

  return linhas.join('\n');
}

export default {
  ID_PARCEIRO_IA,
  NOME_PARCEIRO_IA,
  JOGOS_CATALOGO_IA,
  obterConfigJogoIA,
  jogoSuportaParceiroIA,
  salaTemParceiroIA,
  convidarParceiroIA,
  dispensarParceiroIA,
  consultarEstadoSalaIA,
  enviarAcaoParceiroIA,
  calcularJogadaVelhaIA,
  sugerirJogadaForcaIA,
  sugerirJogadaUnoIA,
  sugerirJogadaDominoIA,
  gerarRespostasStopIA,
  sugerirJogadaPPTIA,
  sugerirJogadaMemoriaIA,
  sugerirJogadaAdivinhaIA,
  calcularJogadaDamaIA,
  calcularJogadaXadrezIA,
  reiniciarMemoriaInternaIA,
  calcularAcaoAutomaticaIA,
  montarContextoPromptIA,
};
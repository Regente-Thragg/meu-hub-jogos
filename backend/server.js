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
const LIMITES = { adivinha: 2, stop: 4, velha: 2, dama: 2, xadrez: 2, forca: 2 };

// Tempo (ms) que a vaga de quem desconectou fica reservada antes de ser liberada
const GRACE_MS = 60_000;

// --- CONFIGURAÇÕES DO JOGO DA VELHA ---
function novoEstadoVelha({ placar = { admin: 0, convidado: 0, empates: 0 }, primeiraPartida = false } = {}) {
  const simboloAdmin = Math.random() < 0.5 ? 'X' : 'O';
  const simboloConvidado = simboloAdmin === 'X' ? 'O' : 'X';
  // Na 1ª partida o Admin sempre começa (com a letra sorteada); nas seguintes, sorteia quem começa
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

  // A partir da 2ª partida: sorteia aleatoriamente qual cor cada um recebe e quem começa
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

  // A partir da 2ª partida: sorteia aleatoriamente qual cor cada um recebe e quem começa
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
  // Na 1ª partida o Admin começa digitando e lançando a palavra; nas seguintes, sorteia quem começa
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
    configurada: false,     // true quando o admin confirma as categorias
    emRodada: false,        // true enquanto uma rodada está acontecendo
    prontos: new Set(),     // quem já apertou "Sortear Letra e Iniciar"
  };
}

function montarLobbyStop(sala) {
  return sala.jogadores.map((id, i) => ({
    id,
    nome: i === 0 ? 'Admin' : `Jogador ${i + 1}`,
    pronto: sala.stop.prontos.has(id),
    offline: sala.pendentes.has(id), // desconectado, com a vaga reservada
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

// Inicia a rodada se (e somente se) todos os jogadores da sala estiverem prontos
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
// IDENTIDADE E RECONEXÃO
// Cada navegador/aba manda um playerId estável. O socket.id muda a cada
// reconexão, então a sala guarda o vínculo playerId -> socket.id atual.
// ---------------------------------------------------------------------
function idJogador(socket) {
  return socket.handshake.auth?.playerId || socket.id;
}

function limparPendente(sala, id) {
  const timer = sala.pendentes.get(id);
  if (timer) clearTimeout(timer);
  sala.pendentes.delete(id);
}

// O mesmo jogador voltou com um socket novo: transfere a vaga do id antigo para o novo
function trocarSocket(codigo, sala, antigo, novo, pid) {
  sala.jogadores = sala.jogadores.map((id) => (id === antigo ? novo : id));
  if (sala.host === antigo) sala.host = novo;
  if (sala.liderAtual === antigo) sala.liderAtual = novo;
  if (sala.stop && sala.stop.prontos.delete(antigo)) sala.stop.prontos.add(novo);
  limparPendente(sala, antigo);
  sala.membros.set(pid, novo);
  io.in(antigo).socketsLeave(codigo); // tira o socket antigo (se ainda estiver "vivo") da sala
  console.log(`🔁 Jogador reconectado na sala [${codigo}]: ${antigo} -> ${novo}`);
}

// Remove de vez um jogador da sala (saída voluntária ou vaga que expirou)
function removerJogador(codigo, sala, id) {
  if (!sala.jogadores.includes(id)) return;

  limparPendente(sala, id);
  for (const [pid, sid] of sala.membros) {
    if (sid === id) sala.membros.delete(pid);
  }

  if (sala.host === id) {
    // Host saiu: encerra a sala para todos (menos para ele mesmo)
    io.to(codigo).except(id).emit('sala-encerrada');
    for (const timer of sala.pendentes.values()) clearTimeout(timer);
    io.socketsLeave(codigo);
    salas.delete(codigo);
    console.log(`🗑️ Sala [${codigo}] encerrada (host saiu)`);
    return;
  }

  sala.jogadores = sala.jogadores.filter((j) => j !== id);
  io.in(id).socketsLeave(codigo);

  // Se o participante era o líder, a liderança volta para o host
  if (sala.liderAtual === id) sala.liderAtual = sala.host;
  io.to(codigo).emit('atualizar-sala', {
    totalJogadores: sala.jogadores.length,
    lider: sala.liderAtual,
  });

  if (sala.stop) {
    sala.stop.prontos.delete(id);
    emitirLobbyStop(codigo, sala);
    tentarIniciarStop(codigo, sala); // se só faltava quem saiu, a rodada começa
  }
  console.log(`👋 ${id} saiu da sala [${codigo}]`);
}

// Saída voluntária ("Sair da Sala"): libera a vaga na hora
function sairDaSala(socket) {
  for (const [codigo, sala] of salas) {
    removerJogador(codigo, sala, socket.id);
  }
}

// Queda de conexão: reserva a vaga por GRACE_MS para o jogador poder voltar
function aoDesconectar(socket) {
  for (const [codigo, sala] of salas) {
    if (!sala.jogadores.includes(socket.id)) continue;

    const id = socket.id;
    if (sala.stop) {
      sala.stop.prontos.delete(id); // quem está offline não conta como pronto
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
    salas.set(codigoSala, {
      jogo,
      host: socket.id,
      liderAtual: socket.id,
      jogadores: [socket.id],
      membros: new Map([[pid, socket.id]]), // playerId -> socket.id atual
      pendentes: new Map(),                 // socket.id -> timer da vaga reservada
      stop: jogo === 'stop' ? novoEstadoStop() : null,
      estadoVelha: jogo === 'velha' ? novoEstadoVelha({ primeiraPartida: true }) : null,
      estadoDama: jogo === 'dama' ? novoEstadoDama({ primeiraPartida: true }) : null,
      estadoXadrez: jogo === 'xadrez' ? novoEstadoXadrez({ primeiraPartida: true }) : null,
      estadoForca: jogo === 'forca' ? novoEstadoForca({ primeiraPartida: true }) : null,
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

    // Mesmo jogador voltando (ex.: recarregou a página): reaproveita a vaga dele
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

    // Confirma só para quem entrou (o App só abre o jogo depois disso)
    socket.emit('sala-entrada', {
      codigoSala,
      jogo: sala.jogo,
      totalJogadores: sala.jogadores.length,
      lider: sala.liderAtual,
    });

    // Avisa todos (inclusive o admin) com contagem e líder atualizados
    io.to(codigoSala).emit('atualizar-sala', {
      totalJogadores: sala.jogadores.length,
      lider: sala.liderAtual,
    });

    if (sala.stop) emitirLobbyStop(codigoSala, sala);
    console.log(`👥 Usuário ${socket.id} entrou na sala [${codigoSala}] (${sala.jogadores.length}/${limiteJogadores})`);
  });

  // Retoma a sala depois de recarregar a página ou de uma queda de conexão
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
      socket.emit('estado-stop', estadoStop(sala)); // reenvia o estado para quem voltou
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
  });

  socket.on('sair-sala', () => sairDaSala(socket));

  socket.on('acao-jogo', ({ codigoSala, dados }) => {
    const sala = salas.get(codigoSala);
    if (sala) {
      if (sala.jogo === 'velha') sala.estadoVelha = dados;
      if (sala.jogo === 'dama') sala.estadoDama = dados;
      if (sala.jogo === 'xadrez') sala.estadoXadrez = dados;
      if (sala.jogo === 'forca') sala.estadoForca = dados;
      io.to(codigoSala).emit('atualizar-jogo', dados);
    }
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

  // Quem entra depois (ou monta a tela depois) pede o estado atual da sala
  socket.on('sincronizar-stop', ({ codigoSala }) => {
    const sala = salas.get(codigoSala);
    if (!sala?.stop || !sala.jogadores.includes(socket.id)) return;
    socket.emit('estado-stop', estadoStop(sala));
  });

  // Só o admin escolhe as categorias; os demais veem em tempo real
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

  // "Sortear Letra e Iniciar": marca o jogador como pronto. Quando TODOS estiverem prontos, a rodada começa.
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
    // A rodada acaba aqui; avisa todos para pararem de digitar e enviarem o que preencheram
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
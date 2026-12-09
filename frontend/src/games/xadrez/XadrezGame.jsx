import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Users,
  Crown,
  Info,
  Sparkles,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

const TAMANHO = 8;

// Tipos de peça: 'rei' | 'dama' | 'torre' | 'bispo' | 'cavalo' | 'peao'
// Cores: 'preto' | 'bege'
// Lados iniciais no tabuleiro: 'top' (linhas 0..1) e 'bottom' (linhas 6..7)
const ORDEM_RETA = ['torre', 'cavalo', 'bispo', 'dama', 'rei', 'bispo', 'cavalo', 'torre'];

function dentroDoTabuleiro(linha, col) {
  return linha >= 0 && linha < TAMANHO && col >= 0 && col < TAMANHO;
}

function clonarGrade(grade) {
  return grade.map((linha) => linha.map((casa) => (casa ? { ...casa } : null)));
}

function criarTabuleiroInicial(corTop, corBottom) {
  const grade = Array.from({ length: TAMANHO }, () => Array(TAMANHO).fill(null));

  for (let c = 0; c < TAMANHO; c++) {
    grade[0][c] = { tipo: ORDEM_RETA[c], cor: corTop, lado: 'top', moveu: false };
    grade[1][c] = { tipo: 'peao', cor: corTop, lado: 'top', moveu: false };

    grade[6][c] = { tipo: 'peao', cor: corBottom, lado: 'bottom', moveu: false };
    grade[7][c] = { tipo: ORDEM_RETA[c], cor: corBottom, lado: 'bottom', moveu: false };
  }

  return grade;
}

function encontrarRei(grade, cor) {
  for (let l = 0; l < TAMANHO; l++) {
    for (let c = 0; c < TAMANHO; c++) {
      const p = grade[l][c];
      if (p && p.cor === cor && p.tipo === 'rei') {
        return { l, c };
      }
    }
  }
  return null;
}

// Verifica se a casa (alvoL, alvoC) está sob ataque de alguma peça de `corAtacante`
function casaEstaSobAtaque(grade, alvoL, alvoC, corAtacante) {
  for (let l = 0; l < TAMANHO; l++) {
    for (let c = 0; c < TAMANHO; c++) {
      const peca = grade[l][c];
      if (!peca || peca.cor !== corAtacante) continue;

      if (peca.tipo === 'peao') {
        const dirL = peca.lado === 'top' ? 1 : -1;
        if (l + dirL === alvoL && (c - 1 === alvoC || c + 1 === alvoC)) {
          return true;
        }
      } else if (peca.tipo === 'cavalo') {
        const saltos = [
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1],
        ];
        for (const [dl, dc] of saltos) {
          if (l + dl === alvoL && c + dc === alvoC) return true;
        }
      } else if (peca.tipo === 'rei') {
        if (Math.abs(l - alvoL) <= 1 && Math.abs(c - alvoC) <= 1 && (l !== alvoL || c !== alvoC)) {
          return true;
        }
      } else {
        const dirs = [];
        if (peca.tipo === 'torre' || peca.tipo === 'dama') {
          dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
        }
        if (peca.tipo === 'bispo' || peca.tipo === 'dama') {
          dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
        }

        for (const [dl, dc] of dirs) {
          let rL = l + dl;
          let rC = c + dc;
          while (dentroDoTabuleiro(rL, rC)) {
            if (rL === alvoL && rC === alvoC) return true;
            if (grade[rL][rC] !== null) break;
            rL += dl;
            rC += dc;
          }
        }
      }
    }
  }
  return false;
}

function reiEmXeque(grade, corRei) {
  const posRei = encontrarRei(grade, corRei);
  if (!posRei) return false;
  const corOposta = corRei === 'preto' ? 'bege' : 'preto';
  return casaEstaSobAtaque(grade, posRei.l, posRei.c, corOposta);
}

// Gera lances pseudo-legais de uma peça em (l, c), incluindo en passant e roque
function gerarLancesPseudoLegais(grade, l, c, enPassantAlvo) {
  const peca = grade[l][c];
  if (!peca) return [];

  const lances = [];
  const corOposta = peca.cor === 'preto' ? 'bege' : 'preto';

  if (peca.tipo === 'peao') {
    const dirL = peca.lado === 'top' ? 1 : -1;
    const linhaInicial = peca.lado === 'top' ? 1 : 6;
    const linhaPromocao = peca.lado === 'top' ? 7 : 0;

    // 1 casa à frente
    const frenteL = l + dirL;
    if (dentroDoTabuleiro(frenteL, c) && grade[frenteL][c] === null) {
      lances.push({
        deL: l,
        deC: c,
        paraL: frenteL,
        paraC: c,
        tipo: 'simples',
        promocao: frenteL === linhaPromocao ? 'dama' : null,
      });

      // 2 casas à frente do ponto inicial
      const doisL = l + dirL * 2;
      if (l === linhaInicial && dentroDoTabuleiro(doisL, c) && grade[doisL][c] === null) {
        lances.push({
          deL: l,
          deC: c,
          paraL: doisL,
          paraC: c,
          tipo: 'duplo',
          novoEnPassant: { l: frenteL, c },
          promocao: null,
        });
      }
    }

    // Captura diagonal simples e en passant
    for (const dc of [-1, 1]) {
      const capL = l + dirL;
      const capC = c + dc;
      if (!dentroDoTabuleiro(capL, capC)) continue;

      const destino = grade[capL][capC];
      if (destino && destino.cor === corOposta) {
        lances.push({
          deL: l,
          deC: c,
          paraL: capL,
          paraC: capC,
          tipo: 'captura',
          capturadaL: capL,
          capturadaC: capC,
          promocao: capL === linhaPromocao ? 'dama' : null,
        });
      } else if (
        enPassantAlvo &&
        enPassantAlvo.l === capL &&
        enPassantAlvo.c === capC
      ) {
        const peaoAlvo = grade[l][capC];
        if (peaoAlvo && peaoAlvo.cor === corOposta && peaoAlvo.tipo === 'peao') {
          lances.push({
            deL: l,
            deC: c,
            paraL: capL,
            paraC: capC,
            tipo: 'en_passant',
            capturadaL: l,
            capturadaC: capC,
            promocao: null,
          });
        }
      }
    }
  } else if (peca.tipo === 'cavalo') {
    const saltos = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dl, dc] of saltos) {
      const nL = l + dl;
      const nC = c + dc;
      if (!dentroDoTabuleiro(nL, nC)) continue;
      const ocupante = grade[nL][nC];
      if (!ocupante) {
        lances.push({ deL: l, deC: c, paraL: nL, paraC: nC, tipo: 'simples' });
      } else if (ocupante.cor === corOposta) {
        lances.push({
          deL: l,
          deC: c,
          paraL: nL,
          paraC: nC,
          tipo: 'captura',
          capturadaL: nL,
          capturadaC: nC,
        });
      }
    }
  } else if (peca.tipo === 'rei') {
    for (let dl = -1; dl <= 1; dl++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dl === 0 && dc === 0) continue;
        const nL = l + dl;
        const nC = c + dc;
        if (!dentroDoTabuleiro(nL, nC)) continue;
        const ocupante = grade[nL][nC];
        if (!ocupante) {
          lances.push({ deL: l, deC: c, paraL: nL, paraC: nC, tipo: 'simples' });
        } else if (ocupante.cor === corOposta) {
          lances.push({
            deL: l,
            deC: c,
            paraL: nL,
            paraC: nC,
            tipo: 'captura',
            capturadaL: nL,
            capturadaC: nC,
          });
        }
      }
    }

    // Roque (pequeno e grande) se rei e torre não moveram e casas não estão atacadas
    if (!peca.moveu && !casaEstaSobAtaque(grade, l, c, corOposta)) {
      // Roque curto (para direita na linha do rei)
      const torreDireita = grade[l][7];
      if (
        torreDireita &&
        torreDireita.tipo === 'torre' &&
        torreDireita.cor === peca.cor &&
        !torreDireita.moveu &&
        grade[l][5] === null &&
        grade[l][6] === null &&
        !casaEstaSobAtaque(grade, l, 5, corOposta) &&
        !casaEstaSobAtaque(grade, l, 6, corOposta)
      ) {
        lances.push({
          deL: l,
          deC: c,
          paraL: l,
          paraC: 6,
          tipo: 'roque',
          torreDeC: 7,
          torreParaC: 5,
        });
      }

      // Roque longo (para esquerda na linha do rei)
      const torreEsquerda = grade[l][0];
      if (
        torreEsquerda &&
        torreEsquerda.tipo === 'torre' &&
        torreEsquerda.cor === peca.cor &&
        !torreEsquerda.moveu &&
        grade[l][1] === null &&
        grade[l][2] === null &&
        grade[l][3] === null &&
        !casaEstaSobAtaque(grade, l, 2, corOposta) &&
        !casaEstaSobAtaque(grade, l, 3, corOposta)
      ) {
        lances.push({
          deL: l,
          deC: c,
          paraL: l,
          paraC: 2,
          tipo: 'roque',
          torreDeC: 0,
          torreParaC: 3,
        });
      }
    }
  } else {
    // Torre, Bispo ou Dama
    const dirs = [];
    if (peca.tipo === 'torre' || peca.tipo === 'dama') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    if (peca.tipo === 'bispo' || peca.tipo === 'dama') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }

    for (const [dl, dc] of dirs) {
      let rL = l + dl;
      let rC = c + dc;
      while (dentroDoTabuleiro(rL, rC)) {
        const ocupante = grade[rL][rC];
        if (!ocupante) {
          lances.push({ deL: l, deC: c, paraL: rL, paraC: rC, tipo: 'simples' });
        } else {
          if (ocupante.cor === corOposta) {
            lances.push({
              deL: l,
              deC: c,
              paraL: rL,
              paraC: rC,
              tipo: 'captura',
              capturadaL: rL,
              capturadaC: rC,
            });
          }
          break;
        }
        rL += dl;
        rC += dc;
      }
    }
  }

  return lances;
}

function aplicarLanceEmGrade(gradeAtual, lance) {
  const prox = clonarGrade(gradeAtual);
  const peca = { ...prox[lance.deL][lance.deC] };
  prox[lance.deL][lance.deC] = null;

  let eliminada = null;

  if ((lance.tipo === 'captura' || lance.tipo === 'en_passant') && lance.capturadaL !== undefined) {
    const alvo = prox[lance.capturadaL][lance.capturadaC];
    if (alvo) {
      eliminada = { l: lance.capturadaL, c: lance.capturadaC, tipo: alvo.tipo, cor: alvo.cor };
    }
    prox[lance.capturadaL][lance.capturadaC] = null;
  }

  if (lance.tipo === 'roque') {
    const torre = { ...prox[lance.deL][lance.torreDeC] };
    prox[lance.deL][lance.torreDeC] = null;
    torre.moveu = true;
    prox[lance.deL][lance.torreParaC] = torre;
  }

  peca.moveu = true;
  if (lance.promocao) {
    peca.tipo = lance.promocao;
  }

  prox[lance.paraL][lance.paraC] = peca;

  return {
    proxGrade: prox,
    eliminada,
    novoEnPassant: lance.tipo === 'duplo' ? lance.novoEnPassant : null,
  };
}

// Retorna todos os movimentos legais para `corTurno` (que não deixam o próprio rei em xeque)
function calcularLancesLegais(grade, corTurno, enPassantAlvo) {
  const porOrigem = new Map();
  let totalLances = 0;

  for (let l = 0; l < TAMANHO; l++) {
    for (let c = 0; c < TAMANHO; c++) {
      const peca = grade[l][c];
      if (!peca || peca.cor !== corTurno) continue;

      const candidatos = gerarLancesPseudoLegais(grade, l, c, enPassantAlvo);
      const validos = candidatos.filter((lance) => {
        const { proxGrade } = aplicarLanceEmGrade(grade, lance);
        return !reiEmXeque(proxGrade, corTurno);
      });

      if (validos.length > 0) {
        porOrigem.set(`${l},${c}`, validos);
        totalLances += validos.length;
      }
    }
  }

  return { porOrigem, totalLances };
}

function simboloPeca(tipo) {
  switch (tipo) {
    case 'rei':
      return '♚';
    case 'dama':
      return '♛';
    case 'torre':
      return '♜';
    case 'bispo':
      return '♝';
    case 'cavalo':
      return '♞';
    case 'peao':
    default:
      return '♟';
  }
}

export default function XadrezGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('ESCOLHA_COR'); // 'ESCOLHA_COR' | 'JOGANDO' | 'FINALIZADO'
  const [corAdmin, setCorAdmin] = useState('bege');
  const [corConvidado, setCorConvidado] = useState('preto');
  const [turnoCor, setTurnoCor] = useState('bege');
  const [grade, setGrade] = useState(() => criarTabuleiroInicial('preto', 'bege'));
  const [enPassantAlvo, setEnPassantAlvo] = useState(null);
  const [emXeque, setEmXeque] = useState(false);
  const [vencedorPapel, setVencedorPapel] = useState(null); // 'admin' | 'convidado' | 'empate' | null
  const [vencedorCor, setVencedorCor] = useState(null);
  const [motivoFim, setMotivoFim] = useState('');
  const [placar, setPlacar] = useState({ admin: 0, convidado: 0, empates: 0 });
  const [selecionada, setSelecionada] = useState(null);
  const [mostrarRegra, setMostrarRegra] = useState(false);
  const [mudo, setMudo] = useState(() => estaMudo());

  // Animações intuitivas de movimento, rastro do último lance e eliminação de peça
  const [ultimoLance, setUltimoLance] = useState(null); // { deL, deC, paraL, paraC }
  const [animMovimento, setAnimMovimento] = useState(null); // { paraL, paraC, key }
  const [animEliminada, setAnimEliminada] = useState(null); // { l, c, tipo, cor, key }

  const totalJogadoresAnteriorRef = useRef(0);
  const faseAnteriorRef = useRef('ESCOLHA_COR');

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;
  const minhaCor = souAdmin ? corAdmin : corConvidado;
  const meuTurno =
    fase === 'JOGANDO' && totalJogadores >= 2 && turnoCor === minhaCor;

  // Trilha sonora própria do Xadrez
  useEffect(() => {
    iniciarTrilha('xadrez');
    return () => pararTrilha();
  }, []);

  // Efeito sonoro quando o convidado entra na sala
  useEffect(() => {
    if (
      totalJogadoresAnteriorRef.current > 0 &&
      totalJogadores > totalJogadoresAnteriorRef.current
    ) {
      tocarSom('entrada');
    }
    totalJogadoresAnteriorRef.current = totalJogadores;
  }, [totalJogadores]);

  const handleAlternarSom = () => {
    const novoMudo = alternarMudo();
    setMudo(novoMudo);
    if (!novoMudo) {
      iniciarTrilha('xadrez');
      tocarSom('clique');
    }
  };

  const dispararAnimacoes = (eventosAnim) => {
    if (!eventosAnim) return;
    const stamp = Date.now() + Math.random();
    if (eventosAnim.movimento) {
      setUltimoLance(eventosAnim.movimento);
      setAnimMovimento({ ...eventosAnim.movimento, key: stamp });
      setTimeout(() => setAnimMovimento(null), 420);
    }
    if (eventosAnim.eliminada) {
      setAnimEliminada({ ...eventosAnim.eliminada, key: stamp });
      setTimeout(() => setAnimEliminada(null), 650);
    }
  };

  const tocarSonsEstado = (dados, origemLocal = false) => {
    if (!dados) return;

    if (dados.fase === 'JOGANDO' && faseAnteriorRef.current !== 'JOGANDO' && !origemLocal) {
      tocarSom('inicio-partida');
    }

    if (dados.ultimaAnimacao && !origemLocal) {
      const { eliminada, tipoLance } = dados.ultimaAnimacao;
      if (eliminada) {
        tocarSom('acerto', { combo: 3 });
      } else if (tipoLance === 'roque' || tipoLance === 'promocao') {
        tocarSom('troca-papel');
      } else if (dados.ultimaAnimacao.movimento) {
        tocarSom('peca-mover');
      }
    }

    if (dados.fase === 'FINALIZADO' && faseAnteriorRef.current !== 'FINALIZADO') {
      if (dados.vencedorPapel === 'empate') {
        tocarSom('alerta');
      } else {
        const euVenci =
          (dados.vencedorPapel === 'admin' && souAdmin) ||
          (dados.vencedorPapel === 'convidado' && !souAdmin);
        tocarSom(euVenci ? 'vitoria' : 'derrota');
      }
    } else if (dados.fase === 'JOGANDO' && dados.emXeque && !origemLocal) {
      tocarSom('alerta');
    }
  };

  const aplicarEstado = (dados, comAnimacao = false, origemLocal = false) => {
    if (!dados) return;

    tocarSonsEstado(dados, origemLocal);

    if (dados.fase) {
      faseAnteriorRef.current = dados.fase;
      setFase(dados.fase);
    }
    if (dados.corAdmin) setCorAdmin(dados.corAdmin);
    if (dados.corConvidado) setCorConvidado(dados.corConvidado);
    if (dados.turnoCor) setTurnoCor(dados.turnoCor);
    if (Array.isArray(dados.grade)) setGrade(dados.grade);
    if (dados.enPassantAlvo !== undefined) setEnPassantAlvo(dados.enPassantAlvo);
    if (dados.emXeque !== undefined) setEmXeque(dados.emXeque);
    if (dados.vencedorPapel !== undefined) setVencedorPapel(dados.vencedorPapel);
    if (dados.vencedorCor !== undefined) setVencedorCor(dados.vencedorCor);
    if (dados.motivoFim !== undefined) setMotivoFim(dados.motivoFim);
    if (dados.placar) setPlacar(dados.placar);
    setSelecionada(null);

    if (!dados.ultimaAnimacao) {
      setUltimoLance(null);
    } else if (comAnimacao) {
      dispararAnimacoes(dados.ultimaAnimacao);
    }
  };

  useEffect(() => {
    if (!socket) return;

    const aoAtualizarJogo = (dados) => aplicarEstado(dados, true, false);
    const aoSincronizarXadrez = (dados) => aplicarEstado(dados, false, false);

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-xadrez', aoSincronizarXadrez);

    socket.emit('sincronizar-xadrez', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-xadrez', aoSincronizarXadrez);
    };
  }, [socket, codigoSala]);

  const legalidade = useMemo(() => {
    if (fase !== 'JOGANDO') {
      return { porOrigem: new Map(), totalLances: 0 };
    }
    return calcularLancesLegais(grade, turnoCor, enPassantAlvo);
  }, [fase, grade, turnoCor, enPassantAlvo]);

  const lancesDaSelecionada = useMemo(() => {
    if (!selecionada) return [];
    return legalidade.porOrigem.get(`${selecionada.l},${selecionada.c}`) || [];
  }, [selecionada, legalidade]);

  const posReiEmXeque = useMemo(() => {
    if (!emXeque || fase === 'ESCOLHA_COR') return null;
    return encontrarRei(grade, turnoCor);
  }, [emXeque, fase, grade, turnoCor]);

  const escolherCorAdmin = (corEscolhida) => {
    if (!souAdmin || fase !== 'ESCOLHA_COR') return;
    tocarSom('selecionar', { tom: corEscolhida === 'bege' ? 4 : 2 });
    tocarSom('inicio-partida');

    const oposta = corEscolhida === 'preto' ? 'bege' : 'preto';
    // Na 1ª partida, o admin escolhe a cor e é o primeiro a jogar
    const gradeInicial = criarTabuleiroInicial(oposta, corEscolhida);

    const estadoInicial = {
      fase: 'JOGANDO',
      corAdmin: corEscolhida,
      corConvidado: oposta,
      turnoCor: corEscolhida,
      grade: gradeInicial,
      enPassantAlvo: null,
      emXeque: false,
      vencedorPapel: null,
      vencedorCor: null,
      motivoFim: '',
      placar,
      ultimaAnimacao: null,
    };

    aplicarEstado(estadoInicial, false, true);
    socket?.emit('acao-jogo', { codigoSala, dados: estadoInicial });
  };

  const clicarCasa = (l, c) => {
    if (!meuTurno) return;

    const pecaClicada = grade[l][c];

    if (selecionada) {
      const lanceEscolhido = lancesDaSelecionada.find(
        (m) => m.paraL === l && m.paraC === c
      );
      if (lanceEscolhido) {
        executarLance(lanceEscolhido);
        return;
      }
    }

    if (pecaClicada && pecaClicada.cor === minhaCor) {
      if (legalidade.porOrigem.has(`${l},${c}`)) {
        const desmarcando = selecionada && selecionada.l === l && selecionada.c === c;
        tocarSom(desmarcando ? 'clique' : 'selecionar', { tom: 3 });
        setSelecionada(desmarcando ? null : { l, c });
      } else {
        tocarSom('erro');
      }
    } else if (selecionada) {
      tocarSom('clique');
      setSelecionada(null);
    }
  };

  const executarLance = (lance) => {
    const { proxGrade, eliminada, novoEnPassant } = aplicarLanceEmGrade(grade, lance);
    const proximaCor = turnoCor === 'preto' ? 'bege' : 'preto';

    const proximoEmXeque = reiEmXeque(proxGrade, proximaCor);
    const legalidadeProximo = calcularLancesLegais(proxGrade, proximaCor, novoEnPassant);

    let novaFase = 'JOGANDO';
    let novoVencedorPapel = null;
    let novoVencedorCor = null;
    let novoMotivo = '';
    const novoPlacar = { ...placar };

    if (legalidadeProximo.totalLances === 0) {
      novaFase = 'FINALIZADO';
      if (proximoEmXeque) {
        novoVencedorCor = minhaCor;
        novoVencedorPapel = souAdmin ? 'admin' : 'convidado';
        novoMotivo = `Xeque-mate! O rei ${proximaCor === 'preto' ? 'preto' : 'bege'} não tem escapatória.`;
        if (novoVencedorPapel === 'admin') {
          novoPlacar.admin += 1;
        } else {
          novoPlacar.convidado += 1;
        }
      } else {
        novoVencedorPapel = 'empate';
        novoVencedorCor = null;
        novoMotivo = 'Afogamento (rei sem lances legais e sem xeque): empate!';
        novoPlacar.empates += 1;
      }
    }

    // Efeito sonoro imediato para o jogador que executou o lance
    if (eliminada) {
      tocarSom('acerto', { combo: 3 });
    } else if (lance.tipo === 'roque' || lance.promocao) {
      tocarSom('troca-papel');
    } else {
      tocarSom('peca-mover');
    }

    if (novaFase === 'JOGANDO' && proximoEmXeque) {
      tocarSom('alerta');
    }

    const tipoLanceAnim = lance.promocao
      ? 'promocao'
      : lance.tipo === 'roque'
      ? 'roque'
      : 'normal';

    const novoEstado = {
      fase: novaFase,
      corAdmin,
      corConvidado,
      turnoCor: proximaCor,
      grade: proxGrade,
      enPassantAlvo: novoEnPassant,
      emXeque: proximoEmXeque,
      vencedorPapel: novoVencedorPapel,
      vencedorCor: novoVencedorCor,
      motivoFim: novoMotivo,
      placar: novoPlacar,
      ultimaAnimacao: {
        movimento: {
          deL: lance.deL,
          deC: lance.deC,
          paraL: lance.paraL,
          paraC: lance.paraC,
        },
        eliminada,
        tipoLance: tipoLanceAnim,
      },
    };

    aplicarEstado(novoEstado, true, true);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  const jogarNovamente = () => {
    tocarSom('troca-papel');
    socket?.emit('nova-rodada-xadrez', { codigoSala });
  };

  const nomeJogadorTurno =
    turnoCor === corAdmin
      ? `Admin (${turnoCor === 'preto' ? 'Preto' : 'Bege'})`
      : `Convidado (${turnoCor === 'preto' ? 'Preto' : 'Bege'})`;

  const mensagemVencedor =
    vencedorPapel === 'admin'
      ? `O Admin venceu a partida com as peças ${vencedorCor === 'preto' ? 'Pretas' : 'Beges'}!`
      : vencedorPapel === 'convidado'
      ? `O Convidado venceu a partida com as peças ${vencedorCor === 'preto' ? 'Pretas' : 'Beges'}!`
      : vencedorPapel === 'empate'
      ? 'A partida terminou empatada!'
      : null;

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative">
      <style>{`
        @keyframes xadrezMovePop {
          0% { transform: scale(0.82); }
          60% { transform: scale(1.14); }
          100% { transform: scale(1); }
        }
        @keyframes xadrezCaptureVanish {
          0% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.55; transform: scale(1.25) rotate(-10deg); }
          100% { opacity: 0; transform: scale(0.2); }
        }
        .anim-xadrez-mov {
          animation: xadrezMovePop 0.4s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-xadrez-elim {
          animation: xadrezCaptureVanish 0.6s ease-in forwards;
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

      <div className="bg-slate-800 p-6 sm:p-8 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-700 mt-8 sm:mt-4">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-400 flex items-center gap-2">
            <Crown className="text-amber-400" /> Xadrez (Regra Brasileira)
          </h1>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
              <Users size={14} /> {totalJogadores} / 2 jogadores
            </span>
            <button
              type="button"
              onClick={() => {
                tocarSom('clique');
                setMostrarRegra((v) => !v);
              }}
              className="flex items-center gap-1 bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/40 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer"
            >
              <Info size={14} /> {mostrarRegra ? 'Esconder Regra' : 'Regra Brasileira'}
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400 mb-4">
          Sala: <span className="font-mono text-emerald-300 font-bold">{codigoSala}</span>
        </div>

        {/* Aviso explicativo da Regra Brasileira */}
        <div className="bg-slate-900/90 border border-indigo-500/30 rounded-xl p-3.5 mb-5 text-xs text-slate-300">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-bold text-indigo-300 flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-indigo-400" />
              Aviso: Única regra ativa é a Regra Brasileira
            </span>
            <span className="text-[11px] text-slate-400">Tabuleiro 8×8</span>
          </div>
          <p className="leading-relaxed text-slate-300">
            A partida segue exclusivamente a <strong>Regra Brasileira</strong> oficial do xadrez:
            movimentação clássica das peças, <strong>roque</strong>, <strong>captura en passant</strong>,
            promoção automática do peão à última fileira e vitória por <strong>xeque-mate</strong>.
          </p>
          {mostrarRegra && (
            <ul className="mt-2.5 pt-2.5 border-t border-slate-800 space-y-1 text-[11px] text-slate-400 list-disc list-inside">
              <li>Não é permitido deixar o próprio rei exposto a xeque nem permanecer em xeque após o lance.</li>
              <li>O roque só é permitido quando o rei e a torre envolvida ainda não se moveram e o rei não passa por casa atacada.</li>
              <li>A captura <em>en passant</em> ocorre imediatamente após o avanço duplo de um peão adversário ao lado.</li>
              <li>Vence quem aplicar xeque-mate no rei adversário.</li>
            </ul>
          )}
        </div>

        {/* Placar */}
        <div className="grid grid-cols-3 gap-2.5 mb-5 text-xs">
          <div
            className={`bg-slate-900 border rounded-xl p-2.5 text-center transition ${
              fase === 'JOGANDO' && totalJogadores >= 2 && turnoCor === corAdmin
                ? 'border-emerald-500/60'
                : 'border-slate-700'
            }`}
          >
            <span className="text-slate-400 block">Admin ({corAdmin})</span>
            <strong className="text-xl text-emerald-400 font-mono">{placar.admin}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-center">
            <span className="text-slate-400 block">Empates</span>
            <strong className="text-xl text-slate-300 font-mono">{placar.empates}</strong>
          </div>
          <div
            className={`bg-slate-900 border rounded-xl p-2.5 text-center transition ${
              fase === 'JOGANDO' && totalJogadores >= 2 && turnoCor === corConvidado
                ? 'border-amber-400/60'
                : 'border-slate-700'
            }`}
          >
            <span className="text-slate-400 block">Convidado ({corConvidado})</span>
            <strong className="text-xl text-amber-400 font-mono">{placar.convidado}</strong>
          </div>
        </div>

        {/* ETAPA 1: ESCOLHA DE COR DO ADMIN NA 1ª PARTIDA */}
        {fase === 'ESCOLHA_COR' && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center space-y-4">
            {souAdmin ? (
              <>
                <div className="inline-flex items-center gap-1.5 text-amber-300 text-sm font-bold">
                  <Sparkles size={18} /> Primeira partida: escolha a cor das suas peças
                </div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Como você criou a sala, escolhe entre <strong>Preto</strong> ou{' '}
                  <strong>Bege</strong> e faz o primeiro lance. A partir da segunda partida, o sistema
                  sorteia as cores e quem começa.
                </p>
                <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto pt-2">
                  <button
                    type="button"
                    onClick={() => escolherCorAdmin('preto')}
                    className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-amber-400 rounded-xl p-4 flex flex-col items-center gap-2 transition cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-full bg-zinc-950 border-2 border-zinc-400 flex items-center justify-center text-xl text-zinc-100 shadow-inner">
                      ♚
                    </span>
                    <span className="font-bold text-sm">Peças Pretas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => escolherCorAdmin('bege')}
                    className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-emerald-400 rounded-xl p-4 flex flex-col items-center gap-2 transition cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-full bg-amber-100 border-2 border-amber-500 flex items-center justify-center text-xl text-amber-950 shadow-inner">
                      ♔
                    </span>
                    <span className="font-bold text-sm">Peças Beges</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="py-4">
                <p className="text-base font-semibold text-amber-300 animate-pulse">
                  Aguardando o Admin escolher a cor das peças para iniciar a 1ª partida...
                </p>
              </div>
            )}
          </div>
        )}

        {/* ETAPA 2 E 3: TABULEIRO 8x8 */}
        {fase !== 'ESCOLHA_COR' && (
          <>
            <div
              className={`bg-slate-900 border rounded-xl px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm transition-all duration-300 ${
                meuTurno
                  ? 'border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.12)]'
                  : 'border-slate-700'
              }`}
            >
              <div>
                <span className="text-slate-400 text-[11px] block">Você</span>
                <strong className="text-emerald-300">
                  {souAdmin ? 'Admin' : 'Convidado'} ·{' '}
                  {minhaCor === 'preto' ? 'Preto' : 'Bege'}
                </strong>
              </div>

              <div className="text-right">
                <span className="text-slate-400 text-[11px] block">Status</span>
                {totalJogadores < 2 ? (
                  <strong className="text-amber-400 animate-pulse">
                    Aguardando Convidado entrar...
                  </strong>
                ) : fase === 'FINALIZADO' ? (
                  <strong className="text-emerald-400">Partida encerrada</strong>
                ) : (
                  <strong
                    className={
                      meuTurno ? 'text-emerald-400 animate-pulse' : 'text-slate-300'
                    }
                  >
                    {meuTurno ? 'Sua vez de jogar!' : `Vez de ${nomeJogadorTurno}`}
                    {emXeque ? ' · XEQUE!' : ''}
                  </strong>
                )}
              </div>
            </div>

            {fase === 'JOGANDO' && totalJogadores >= 2 && emXeque && (
              <div className="mb-3 bg-rose-500/15 border border-rose-400/50 text-rose-200 text-xs rounded-xl px-3.5 py-2 text-center font-semibold animate-pulse">
                Xeque! O rei de {nomeJogadorTurno} está ameaçado e precisa sair do xeque.
              </div>
            )}

            {/* Tabuleiro 8x8 */}
            <div className="aspect-square max-w-md mx-auto bg-slate-950 p-2 rounded-xl border border-slate-700 grid grid-cols-8 grid-rows-8 gap-0.5 select-none mb-5 shadow-inner">
              {grade.map((linha, l) =>
                linha.map((peca, c) => {
                  const casaClara = (l + c) % 2 === 0;
                  const estaSelecionada =
                    selecionada && selecionada.l === l && selecionada.c === c;
                  const lanceDestino = lancesDaSelecionada.find(
                    (m) => m.paraL === l && m.paraC === c
                  );
                  const podeSelecionarOrigem =
                    meuTurno &&
                    peca &&
                    peca.cor === minhaCor &&
                    legalidade.porOrigem.has(`${l},${c}`);

                  const reiEmPerigo =
                    posReiEmXeque && posReiEmXeque.l === l && posReiEmXeque.c === c;

                  const ehOrigemUltimoLance =
                    ultimoLance && ultimoLance.deL === l && ultimoLance.deC === c;
                  const ehDestinoUltimoLance =
                    ultimoLance && ultimoLance.paraL === l && ultimoLance.paraC === c;

                  const isAnimMov =
                    animMovimento && animMovimento.paraL === l && animMovimento.paraC === c;
                  const isEliminadaAqui =
                    animEliminada && animEliminada.l === l && animEliminada.c === c;

                  return (
                    <button
                      key={`${l}-${c}`}
                      type="button"
                      onClick={() => clicarCasa(l, c)}
                      disabled={!lanceDestino && !podeSelecionarOrigem}
                      className={`relative flex items-center justify-center rounded-sm transition ${
                        reiEmPerigo
                          ? 'bg-rose-700/85 ring-2 ring-rose-400 animate-pulse'
                          : estaSelecionada
                          ? 'bg-emerald-800/85 ring-2 ring-emerald-400 z-10'
                          : lanceDestino
                          ? 'bg-amber-800/60 hover:bg-amber-700/70 ring-1 ring-amber-300/60 cursor-pointer'
                          : ehDestinoUltimoLance
                          ? casaClara
                            ? 'bg-amber-200 ring-1 ring-amber-400/70'
                            : 'bg-emerald-800/75 ring-1 ring-amber-400/70'
                          : ehOrigemUltimoLance
                          ? casaClara
                            ? 'bg-amber-200/70'
                            : 'bg-emerald-900/85'
                          : podeSelecionarOrigem
                          ? casaClara
                            ? 'bg-stone-300 hover:bg-stone-200 cursor-pointer'
                            : 'bg-emerald-950/90 hover:bg-emerald-900/90 cursor-pointer'
                          : casaClara
                          ? 'bg-stone-300/90 cursor-default'
                          : 'bg-emerald-950/80 cursor-default'
                      }`}
                    >
                      {/* Indicador de casa livre para mover */}
                      {lanceDestino && !peca && (
                        <span
                          className={`w-3.5 h-3.5 rounded-full ${
                            lanceDestino.tipo === 'en_passant'
                              ? 'bg-rose-500 ring-2 ring-rose-300'
                              : 'bg-emerald-500/90 ring-2 ring-emerald-200/60'
                          }`}
                        />
                      )}

                      {/* Animação de peça eliminada */}
                      {isEliminadaAqui && (!peca || lanceDestino?.tipo === 'captura') && (
                        <span
                          key={animEliminada.key}
                          className={`anim-xadrez-elim pointer-events-none absolute inset-0 flex items-center justify-center text-2xl sm:text-3xl ${
                            animEliminada.cor === 'preto' ? 'text-zinc-950' : 'text-amber-100'
                          }`}
                        >
                          {simboloPeca(animEliminada.tipo)}
                        </span>
                      )}

                      {/* Peça */}
                      {peca && (
                        <span
                          key={isAnimMov ? animMovimento.key : undefined}
                          className={`w-4/5 h-4/5 rounded-full flex items-center justify-center text-2xl sm:text-3xl leading-none transition ${
                            peca.cor === 'preto'
                              ? 'bg-zinc-900 text-zinc-100 border border-zinc-500 shadow-md'
                              : 'bg-amber-100 text-amber-950 border border-amber-500 shadow-md'
                          } ${podeSelecionarOrigem ? 'hover:scale-105' : ''} ${
                            lanceDestino?.tipo === 'captura' ? 'ring-2 ring-rose-500' : ''
                          } ${isAnimMov ? 'anim-xadrez-mov' : ''}`}
                        >
                          {simboloPeca(peca.tipo)}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Mensagem de quem ganhou */}
            {fase === 'FINALIZADO' && (
              <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 text-center space-y-3 shadow-[0_0_24px_rgba(16,185,129,0.14)]">
                <div className="flex items-center justify-center gap-2 text-base font-bold text-amber-300">
                  <Trophy size={22} className="text-amber-400 shrink-0 animate-bounce" />
                  <span>{mensagemVencedor}</span>
                </div>
                {motivoFim && <p className="text-xs text-slate-400">{motivoFim}</p>}
                <p className="text-[11px] text-indigo-300">
                  Na próxima partida, o sistema sorteará as cores e quem começa!
                </p>
                <button
                  type="button"
                  onClick={jogarNovamente}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 transition font-semibold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <RotateCcw size={18} /> Jogar Novamente
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
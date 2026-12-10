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
const DIRECOES_DIAGONAIS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

function dentroDoTabuleiro(linha, col) {
  return linha >= 0 && linha < TAMANHO && col >= 0 && col < TAMANHO;
}

function eCasaEscura(linha, col) {
  return (linha + col) % 2 === 1;
}

// Convenção do tabuleiro:
// Linha 0..2: peças que começam em cima ('top')
// Linha 5..7: peças que começam embaixo ('bottom')
// Peça: { cor: 'branco' | 'preto', dama: boolean, lado: 'top' | 'bottom' }
function criarTabuleiroInicial(corTop, corBottom) {
  const grade = Array.from({ length: TAMANHO }, () => Array(TAMANHO).fill(null));
  for (let l = 0; l < TAMANHO; l++) {
    for (let c = 0; c < TAMANHO; c++) {
      if (!eCasaEscura(l, c)) continue;
      if (l <= 2) {
        grade[l][c] = { cor: corTop, dama: false, lado: 'top' };
      } else if (l >= 5) {
        grade[l][c] = { cor: corBottom, dama: false, lado: 'bottom' };
      }
    }
  }
  return grade;
}

function clonarGrade(grade) {
  return grade.map((linha) => linha.map((casa) => (casa ? { ...casa } : null)));
}

// Verifica se uma peça deve virar dama ao parar em uma casa
function devePromoverDama(peca, linhaDestino) {
  if (!peca || peca.dama) return false;
  if (peca.lado === 'top' && linhaDestino === TAMANHO - 1) return true;
  if (peca.lado === 'bottom' && linhaDestino === 0) return true;
  return false;
}

// Gera todas as sequências de captura possíveis a partir de (l, c) na Regra Brasileira.
// Cada sequência é um array de passos: { deL, deC, paraL, paraC, capturadaL, capturadaC, virouDama }
function encontrarSequenciasCaptura(grade, l, c, pecaAtual, visitadasCapturas = new Set()) {
  const sequencias = [];

  for (const [dl, dc] of DIRECOES_DIAGONAIS) {
    if (!pecaAtual.dama) {
      // Peça comum na Regra Brasileira: captura para frente e para trás na diagonal,
      // mas só sobre a casa adjacente com peça inimiga e pouso na casa vazia seguinte.
      const inimigoL = l + dl;
      const inimigoC = c + dc;
      const pousoL = l + dl * 2;
      const pousoC = c + dc * 2;

      if (!dentroDoTabuleiro(pousoL, pousoC)) continue;
      const chaveInimigo = `${inimigoL},${inimigoC}`;
      if (visitadasCapturas.has(chaveInimigo)) continue;

      const casaInimiga = grade[inimigoL][inimigoC];
      const casaPouso = grade[pousoL][pousoC];

      if (casaInimiga && casaInimiga.cor !== pecaAtual.cor && casaPouso === null) {
        const proxGrade = clonarGrade(grade);
        proxGrade[l][c] = null;
        proxGrade[inimigoL][inimigoC] = null;

        const virouDama = devePromoverDama(pecaAtual, pousoL);
        const pecaAposPasso = {
          ...pecaAtual,
          dama: pecaAtual.dama || virouDama,
        };
        proxGrade[pousoL][pousoC] = pecaAposPasso;

        const passo = {
          deL: l,
          deC: c,
          paraL: pousoL,
          paraC: pousoC,
          capturadaL: inimigoL,
          capturadaC: inimigoC,
          virouDama,
        };

        // Se a peça comum virou Dama nesta captura, a jogada encerra imediatamente
        // e a vez passa para o adversário sem encadear novas capturas como Dama.
        if (virouDama) {
          sequencias.push([passo]);
        } else {
          const novasCapturas = new Set(visitadasCapturas);
          novasCapturas.add(chaveInimigo);

          const continuacoes = encontrarSequenciasCaptura(
            proxGrade,
            pousoL,
            pousoC,
            pecaAposPasso,
            novasCapturas
          );

          if (continuacoes.length > 0) {
            for (const seq of continuacoes) {
              sequencias.push([passo, ...seq]);
            }
          } else {
            sequencias.push([passo]);
          }
        }
      }
    } else {
      // Dama na Regra Brasileira: pode deslizar por várias casas vazias até encontrar uma peça
      let rL = l + dl;
      let rC = c + dc;
      let inimigoEncontrado = null;

      while (dentroDoTabuleiro(rL, rC)) {
        const ocupante = grade[rL][rC];
        if (!ocupante) {
          if (!inimigoEncontrado) {
            rL += dl;
            rC += dc;
            continue;
          }

          // Casa vazia após uma única peça inimiga: pode pousar aqui e continuar capturando
          const chaveInimigo = `${inimigoEncontrado.l},${inimigoEncontrado.c}`;
          if (!visitadasCapturas.has(chaveInimigo)) {
            const proxGrade = clonarGrade(grade);
            proxGrade[l][c] = null;
            proxGrade[inimigoEncontrado.l][inimigoEncontrado.c] = null;
            proxGrade[rL][rC] = { ...pecaAtual, dama: true };

            const novasCapturas = new Set(visitadasCapturas);
            novasCapturas.add(chaveInimigo);

            const passo = {
              deL: l,
              deC: c,
              paraL: rL,
              paraC: rC,
              capturadaL: inimigoEncontrado.l,
              capturadaC: inimigoEncontrado.c,
              virouDama: false,
            };

            const continuacoes = encontrarSequenciasCaptura(
              proxGrade,
              rL,
              rC,
              { ...pecaAtual, dama: true },
              novasCapturas
            );

            if (continuacoes.length > 0) {
              for (const seq of continuacoes) {
                sequencias.push([passo, ...seq]);
              }
            } else {
              sequencias.push([passo]);
            }
          }
          rL += dl;
          rC += dc;
        } else {
          if (ocupante.cor === pecaAtual.cor || inimigoEncontrado) {
            // Bloqueado por peça própria ou por duas peças seguidas
            break;
          }
          inimigoEncontrado = { l: rL, c: rC };
          rL += dl;
          rC += dc;
        }
      }
    }
  }

  return sequencias;
}

// Regra Brasileira (Lei da Maioria):
// Retorna os movimentos válidos para `corTurno` aplicando obrigatoriedade de captura
// e exigindo a sequência que captura a maior quantidade de peças.
function calcularMovimentosLegais(grade, corTurno) {
  let todasSequenciasCaptura = [];

  for (let l = 0; l < TAMANHO; l++) {
    for (let c = 0; c < TAMANHO; c++) {
      const peca = grade[l][c];
      if (!peca || peca.cor !== corTurno) continue;
      const seqs = encontrarSequenciasCaptura(grade, l, c, peca);
      for (const seq of seqs) {
        todasSequenciasCaptura.push(seq);
      }
    }
  }

  if (todasSequenciasCaptura.length > 0) {
    const maiorQuantidade = Math.max(...todasSequenciasCaptura.map((s) => s.length));
    const obrigatorias = todasSequenciasCaptura.filter((s) => s.length === maiorQuantidade);

    // Cada opção é a SEQUÊNCIA COMPLETA: o destino exibido é a casa FINAL (a última em que a
    // peça pousa). Ao clicar nela, a jogada inteira é feita de uma vez, passando por todas as
    // casas intermediárias (com animação) e capturando todas as peças do caminho.
    // Sequências que terminam na mesma casa capturando as mesmas peças (só mudam as casas
    // intermediárias) valem o mesmo lance, então ficam só uma vez.
    const mapasPorOrigem = new Map();
    const jaListadas = new Set();
    for (const seq of obrigatorias) {
      const primeiro = seq[0];
      const ultimo = seq[seq.length - 1];
      const origemKey = `${primeiro.deL},${primeiro.deC}`;
      const capturadas = seq
        .map((p) => `${p.capturadaL},${p.capturadaC}`)
        .sort()
        .join(';');
      const assinatura = `${origemKey}|${ultimo.paraL},${ultimo.paraC}|${capturadas}`;
      if (jaListadas.has(assinatura)) continue;
      jaListadas.add(assinatura);

      if (!mapasPorOrigem.has(origemKey)) {
        mapasPorOrigem.set(origemKey, []);
      }
      mapasPorOrigem.get(origemKey).push({
        tipo: 'captura',
        deL: primeiro.deL,
        deC: primeiro.deC,
        paraL: ultimo.paraL, // destino FINAL da sequência
        paraC: ultimo.paraC,
        capturadaL: primeiro.capturadaL,
        capturadaC: primeiro.capturadaC,
        virouDama: ultimo.virouDama,
        totalCapturasSequencia: seq.length,
        sequenciaCompleta: seq, // todos os passos, na ordem em que a peça os percorre
      });
    }

    return {
      capturaObrigatoria: true,
      maiorQuantidadeCapturas: maiorQuantidade,
      movimentosPorOrigem: mapasPorOrigem,
    };
  }

  // Sem capturas disponíveis: movimentos simples
  const mapasPorOrigem = new Map();

  for (let l = 0; l < TAMANHO; l++) {
    for (let c = 0; c < TAMANHO; c++) {
      const peca = grade[l][c];
      if (!peca || peca.cor !== corTurno) continue;

      const movimentosPeca = [];

      if (!peca.dama) {
        // Peça comum anda 1 casa na diagonal apenas para frente do seu lado
        const dirsSimples =
          peca.lado === 'top'
            ? [
                [1, -1],
                [1, 1],
              ]
            : [
                [-1, -1],
                [-1, 1],
              ];

        for (const [dl, dc] of dirsSimples) {
          const nL = l + dl;
          const nC = c + dc;
          if (dentroDoTabuleiro(nL, nC) && grade[nL][nC] === null) {
            movimentosPeca.push({
              tipo: 'simples',
              deL: l,
              deC: c,
              paraL: nL,
              paraC: nC,
              capturadaL: null,
              capturadaC: null,
              virouDama: devePromoverDama(peca, nL),
              totalCapturasSequencia: 0,
              sequenciaCompleta: [],
            });
          }
        }
      } else {
        // Dama desliza qualquer número de casas vazias na diagonal
        for (const [dl, dc] of DIRECOES_DIAGONAIS) {
          let rL = l + dl;
          let rC = c + dc;
          while (dentroDoTabuleiro(rL, rC) && grade[rL][rC] === null) {
            movimentosPeca.push({
              tipo: 'simples',
              deL: l,
              deC: c,
              paraL: rL,
              paraC: rC,
              capturadaL: null,
              capturadaC: null,
              virouDama: false,
              totalCapturasSequencia: 0,
              sequenciaCompleta: [],
            });
            rL += dl;
            rC += dc;
          }
        }
      }

      if (movimentosPeca.length > 0) {
        mapasPorOrigem.set(`${l},${c}`, movimentosPeca);
      }
    }
  }

  return {
    capturaObrigatoria: false,
    maiorQuantidadeCapturas: 0,
    movimentosPorOrigem: mapasPorOrigem,
  };
}

function contarPecasPorCor(grade) {
  let branco = 0;
  let preto = 0;
  for (let l = 0; l < TAMANHO; l++) {
    for (let c = 0; c < TAMANHO; c++) {
      const p = grade[l][c];
      if (!p) continue;
      if (p.cor === 'branco') branco += 1;
      if (p.cor === 'preto') preto += 1;
    }
  }
  return { branco, preto };
}

export default function DamaGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('ESCOLHA_COR'); // 'ESCOLHA_COR' | 'JOGANDO' | 'FINALIZADO'
  const [corAdmin, setCorAdmin] = useState('preto');
  const [corConvidado, setCorConvidado] = useState('branco');
  const [turnoCor, setTurnoCor] = useState('preto');
  const [grade, setGrade] = useState(() => criarTabuleiroInicial('branco', 'preto'));
  const [vencedorPapel, setVencedorPapel] = useState(null); // 'admin' | 'convidado' | null
  const [vencedorCor, setVencedorCor] = useState(null); // 'branco' | 'preto' | null
  const [motivoFim, setMotivoFim] = useState('');
  const [placar, setPlacar] = useState({ admin: 0, convidado: 0 });
  const [selecionada, setSelecionada] = useState(null); // { l, c }
  const [mostrarRegra, setMostrarRegra] = useState(false);
  const [mudo, setMudo] = useState(() => estaMudo());

  // Estados de animação intuitiva
  const [animMovimento, setAnimMovimento] = useState(null); // { paraL, paraC, key }
  const [animDama, setAnimDama] = useState(null); // { l, c, key }
  const [animEliminada, setAnimEliminada] = useState(null); // { l, c, cor, key }
  const [animando, setAnimando] = useState(false); // true enquanto a peça percorre uma sequência de capturas

  const jogadoresAnterioresRef = useRef(totalJogadores);
  const ladoPorCorRef = useRef({ branco: 'top', preto: 'bottom' });
  const gradeRef = useRef(grade); // sempre a grade que está na tela (usada pelos listeners do socket)
  gradeRef.current = grade;
  const timersAnimacaoRef = useRef([]);
  const estadoPendenteRef = useRef(null); // estado final da sequência que está sendo animada

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;
  const minhaCor = souAdmin ? corAdmin : corConvidado;
  const meuTurno =
    fase === 'JOGANDO' && totalJogadores >= 2 && turnoCor === minhaCor && !animando;

  // Garante que cada jogador sempre veja suas próprias peças na parte de baixo da tela,
  // independentemente de ser Admin ou Convidado e de qual cor escolheu.
  const inverterTabuleiro = useMemo(() => {
    let ladoEncontrado = null;
    for (let l = 0; l < TAMANHO; l++) {
      for (let c = 0; c < TAMANHO; c++) {
        const p = grade[l][c];
        if (!p) continue;
        ladoPorCorRef.current[p.cor] = p.lado;
        const oposta = p.cor === 'preto' ? 'branco' : 'preto';
        ladoPorCorRef.current[oposta] = p.lado === 'top' ? 'bottom' : 'top';
        if (p.cor === minhaCor) {
          ladoEncontrado = p.lado;
        }
      }
    }
    const ladoMinhaCor =
      ladoEncontrado || ladoPorCorRef.current[minhaCor] || (souAdmin ? 'bottom' : 'top');
    return ladoMinhaCor === 'top';
  }, [grade, minhaCor, souAdmin]);

  // Trilha sonora própria das Damas
  useEffect(() => {
    iniciarTrilha('dama');
    return () => pararTrilha();
  }, []);

  // Som de entrada quando o Convidado entra na sala
  useEffect(() => {
    if (jogadoresAnterioresRef.current < 2 && totalJogadores >= 2) {
      tocarSom('entrada');
    }
    jogadoresAnterioresRef.current = totalJogadores;
  }, [totalJogadores]);

  const handleAlternarSom = () => {
    const novoEstadoMudo = alternarMudo();
    setMudo(novoEstadoMudo);
    if (!novoEstadoMudo) {
      iniciarTrilha('dama');
      tocarSom('clique');
    }
  };

  const dispararAnimacoes = (eventosAnim, dadosFim = null) => {
    if (!eventosAnim) return;
    const stamp = Date.now() + Math.random();

    if (eventosAnim.movimento) {
      setAnimMovimento({ ...eventosAnim.movimento, key: stamp });
      setTimeout(() => setAnimMovimento((a) => (a && a.key === stamp ? null : a)), 450);
    }
    if (eventosAnim.dama) {
      setAnimDama({ ...eventosAnim.dama, key: stamp });
      setTimeout(() => setAnimDama((a) => (a && a.key === stamp ? null : a)), 900);
    }
    if (eventosAnim.eliminada) {
      setAnimEliminada({ ...eventosAnim.eliminada, key: stamp });
      setTimeout(() => setAnimEliminada((a) => (a && a.key === stamp ? null : a)), 650);
    }

    // Efeitos sonoros detalhados de acordo com o lance
    if (eventosAnim.dama) {
      tocarSom('promocao');
    } else if (eventosAnim.eliminada) {
      tocarSom('captura');
    } else if (eventosAnim.movimento) {
      tocarSom('peca-mover');
    }

    if (dadosFim?.fase === 'FINALIZADO' && dadosFim?.vencedorPapel) {
      const euVenci =
        (souAdmin && dadosFim.vencedorPapel === 'admin') ||
        (!souAdmin && dadosFim.vencedorPapel === 'convidado');
      setTimeout(() => {
        tocarSom(euVenci ? 'vitoria' : 'derrota');
      }, 220);
    }
  };

  // Tempo entre uma casa e a seguinte quando a peça percorre uma sequência de capturas
  const DURACAO_PASSO_MS = 560;

  const limparTimersAnimacao = () => {
    timersAnimacaoRef.current.forEach(clearTimeout);
    timersAnimacaoRef.current = [];
  };

  // Aplica o estado inteiro de uma vez (sem animar os passos)
  const aplicarEstadoDireto = (dados) => {
    if (dados.fase) setFase(dados.fase);
    if (dados.corAdmin) setCorAdmin(dados.corAdmin);
    if (dados.corConvidado) setCorConvidado(dados.corConvidado);
    if (dados.turnoCor) setTurnoCor(dados.turnoCor);
    if (Array.isArray(dados.grade)) setGrade(dados.grade);
    if (dados.vencedorPapel !== undefined) setVencedorPapel(dados.vencedorPapel);
    if (dados.vencedorCor !== undefined) setVencedorCor(dados.vencedorCor);
    if (dados.motivoFim !== undefined) setMotivoFim(dados.motivoFim);
    if (dados.placar) setPlacar(dados.placar);
    setSelecionada(null);
  };

  // Se chegar um estado novo no meio de uma animação, conclui a anterior na hora
  const finalizarAnimacaoPendente = () => {
    if (!estadoPendenteRef.current) return;
    limparTimersAnimacao();
    const pendente = estadoPendenteRef.current;
    estadoPendenteRef.current = null;
    setAnimando(false);
    aplicarEstadoDireto(pendente);
  };

  // A peça percorre TODAS as casas da sequência, uma por vez (move, captura, move, captura...),
  // e só no final o estado completo (vez, placar, vitória) é aplicado.
  const reproduzirSequencia = (gradeAntes, anim, estadoFinal) => {
    limparTimersAnimacao();
    estadoPendenteRef.current = estadoFinal;
    setAnimando(true);
    setSelecionada(null);

    const atual = clonarGrade(gradeAntes);
    const quadros = anim.passos.map((p, i) => {
      const peca = { ...atual[p.deL][p.deC] };
      atual[p.deL][p.deC] = null;

      let eliminada = null;
      if (p.capturadaL !== null && p.capturadaL !== undefined) {
        eliminada = {
          l: p.capturadaL,
          c: p.capturadaC,
          cor: atual[p.capturadaL][p.capturadaC]?.cor || null,
        };
        atual[p.capturadaL][p.capturadaC] = null;
      }

      const ultimo = i === anim.passos.length - 1;
      const virouDama = ultimo && Boolean(p.virouDama);
      if (virouDama) peca.dama = true;
      atual[p.paraL][p.paraC] = peca;

      return {
        grade: clonarGrade(atual),
        ultimo,
        eventos: {
          movimento: { paraL: p.paraL, paraC: p.paraC },
          eliminada,
          dama: virouDama ? { l: p.paraL, c: p.paraC } : null,
        },
      };
    });

    quadros.forEach((q, i) => {
      timersAnimacaoRef.current.push(
        setTimeout(() => {
          setGrade(q.grade);
          dispararAnimacoes(q.eventos, q.ultimo ? estadoFinal : null);
        }, i * DURACAO_PASSO_MS)
      );
    });

    const virouDamaNoFim = quadros[quadros.length - 1].eventos.dama !== null;
    timersAnimacaoRef.current.push(
      setTimeout(() => {
        estadoPendenteRef.current = null;
        timersAnimacaoRef.current = [];
        setAnimando(false);
        aplicarEstadoDireto(estadoFinal);
      }, (quadros.length - 1) * DURACAO_PASSO_MS + (virouDamaNoFim ? 900 : 450))
    );
  };

  const aplicarEstado = (dados, comAnimacao = false, gradeAntes = null) => {
    if (!dados) return;
    finalizarAnimacaoPendente();

    const anim = dados.ultimaAnimacao;
    const base = gradeAntes || gradeRef.current;

    if (comAnimacao && Array.isArray(anim?.passos) && anim.passos.length > 1 && Array.isArray(base)) {
      reproduzirSequencia(base, anim, dados);
      return;
    }

    aplicarEstadoDireto(dados);
    if (comAnimacao && anim) {
      dispararAnimacoes(anim, dados);
    }
  };

  // Limpa os temporizadores ao sair da sala
  useEffect(() => () => limparTimersAnimacao(), []);

  useEffect(() => {
    if (!socket) return;

    const aoAtualizarJogo = (dados) => {
      if (dados?.autorId && dados.autorId === socket.id) return;
      aplicarEstado(dados, true);
    };
    const aoSincronizarDama = (dados) => aplicarEstado(dados, false);

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-dama', aoSincronizarDama);

    socket.emit('sincronizar-dama', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-dama', aoSincronizarDama);
    };
  }, [socket, codigoSala, souAdmin]);

  const legalidade = useMemo(() => {
    if (fase !== 'JOGANDO') {
      return {
        capturaObrigatoria: false,
        maiorQuantidadeCapturas: 0,
        movimentosPorOrigem: new Map(),
      };
    }
    return calcularMovimentosLegais(grade, turnoCor);
  }, [fase, grade, turnoCor]);

  const movimentosDaSelecionada = useMemo(() => {
    if (!selecionada) return [];
    return legalidade.movimentosPorOrigem.get(`${selecionada.l},${selecionada.c}`) || [];
  }, [selecionada, legalidade]);

  const escolherCorAdmin = (corEscolhida) => {
    if (!souAdmin || fase !== 'ESCOLHA_COR') return;
    tocarSom('inicio-partida');
    const oposta = corEscolhida === 'preto' ? 'branco' : 'preto';
    // Na 1ª partida, o admin escolhe a cor e é o primeiro a jogar
    const gradeInicial = criarTabuleiroInicial(oposta, corEscolhida);

    const estadoInicial = {
      autorId: socket?.id,
      fase: 'JOGANDO',
      corAdmin: corEscolhida,
      corConvidado: oposta,
      turnoCor: corEscolhida,
      grade: gradeInicial,
      vencedorPapel: null,
      vencedorCor: null,
      motivoFim: '',
      placar,
      ultimaAnimacao: null,
    };

    aplicarEstado(estadoInicial, false);
    socket?.emit('acao-jogo', { codigoSala, dados: estadoInicial });
  };

  const clicarCasa = (l, c) => {
    if (!meuTurno) return;

    const pecaClicada = grade[l][c];

    // Se há peça selecionada, verifica se (l, c) é um destino válido para ela
    if (selecionada) {
      const movEscolhido = movimentosDaSelecionada.find(
        (m) => m.paraL === l && m.paraC === c
      );

      if (movEscolhido) {
        executarMovimento(movEscolhido);
        return;
      }
    }

    // Caso contrário, tenta selecionar uma peça própria que tenha movimentos legais
    if (pecaClicada && pecaClicada.cor === minhaCor) {
      const temMov = legalidade.movimentosPorOrigem.has(`${l},${c}`);
      if (temMov) {
        const desmarcando = selecionada && selecionada.l === l && selecionada.c === c;
        if (desmarcando) {
          tocarSom('clique');
          setSelecionada(null);
        } else {
          tocarSom('selecionar', { tom: pecaClicada.dama ? 5 : 2 });
          setSelecionada({ l, c });
        }
      }
    } else {
      if (selecionada) tocarSom('clique');
      setSelecionada(null);
    }
  };

  // Executa a jogada INTEIRA: se a opção escolhida é uma sequência de capturas, todas as peças
  // do caminho são capturadas de uma vez e a peça termina na casa final que foi clicada.
  const executarMovimento = (mov) => {
    const passos =
      mov.tipo === 'captura'
        ? mov.sequenciaCompleta
        : [
            {
              deL: mov.deL,
              deC: mov.deC,
              paraL: mov.paraL,
              paraC: mov.paraC,
              capturadaL: null,
              capturadaC: null,
              virouDama: mov.virouDama,
            },
          ];

    const proxGrade = clonarGrade(grade);
    const pecaMovida = { ...proxGrade[mov.deL][mov.deC] };
    proxGrade[mov.deL][mov.deC] = null;

    const ultimoPasso = passos[passos.length - 1];
    const passosAnim = [];
    let ultimaEliminada = null;

    for (const p of passos) {
      let eliminada = null;
      if (p.capturadaL !== null && p.capturadaL !== undefined) {
        const pecaEliminada = proxGrade[p.capturadaL][p.capturadaC];
        eliminada = { l: p.capturadaL, c: p.capturadaC, cor: pecaEliminada?.cor || null };
        proxGrade[p.capturadaL][p.capturadaC] = null;
        ultimaEliminada = eliminada;
      }
      passosAnim.push({
        deL: p.deL,
        deC: p.deC,
        paraL: p.paraL,
        paraC: p.paraC,
        capturadaL: p.capturadaL ?? null,
        capturadaC: p.capturadaC ?? null,
        virouDama: Boolean(p.virouDama),
      });
    }

    // A peça só vira Dama se terminar a jogada na última linha
    const virouDamaAgora = Boolean(ultimoPasso.virouDama);
    if (virouDamaAgora) pecaMovida.dama = true;
    proxGrade[mov.paraL][mov.paraC] = pecaMovida;

    const animEventos = {
      passos: passosAnim, // a tela de quem joga e a do adversário percorrem estes passos em ordem
      movimento: { paraL: mov.paraL, paraC: mov.paraC },
      dama: virouDamaAgora ? { l: mov.paraL, c: mov.paraC } : null,
      eliminada: ultimaEliminada,
    };

    // A sequência é sempre completa (lei da maioria), então a vez passa ao adversário
    const proximaCor = turnoCor === 'preto' ? 'branco' : 'preto';

    // Verifica condição de vitória do próximo jogador
    const contagem = contarPecasPorCor(proxGrade);
    const corAdversaria = minhaCor === 'preto' ? 'branco' : 'preto';

    let novaFase = 'JOGANDO';
    let novoVencedorPapel = null;
    let novoVencedorCor = null;
    let novoMotivo = '';
    const novoPlacar = { ...placar };

    const legalidadeProximo = calcularMovimentosLegais(proxGrade, proximaCor);
    const contagemProximo = proximaCor === 'preto' ? contagem.preto : contagem.branco;

    if (contagemProximo === 0 || legalidadeProximo.movimentosPorOrigem.size === 0) {
      novaFase = 'FINALIZADO';
      novoVencedorCor = minhaCor;
      novoVencedorPapel = souAdmin ? 'admin' : 'convidado';
      novoMotivo =
        contagemProximo === 0
          ? `Todas as peças ${corAdversaria === 'preto' ? 'pretas' : 'brancas'} foram eliminadas!`
          : `O jogador com peças ${corAdversaria === 'preto' ? 'pretas' : 'brancas'} ficou sem movimentos válidos.`;

      if (novoVencedorPapel === 'admin') {
        novoPlacar.admin += 1;
      } else {
        novoPlacar.convidado += 1;
      }
    }

    const novoEstado = {
      autorId: socket?.id,
      fase: novaFase,
      corAdmin,
      corConvidado,
      turnoCor: proximaCor,
      grade: proxGrade,
      vencedorPapel: novoVencedorPapel,
      vencedorCor: novoVencedorCor,
      motivoFim: novoMotivo,
      placar: novoPlacar,
      ultimaAnimacao: animEventos,
    };

    // Quem joga vê a peça percorrer o caminho a partir da grade de ANTES da jogada
    aplicarEstado(novoEstado, true, grade);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  const jogarNovamente = () => {
    tocarSom('troca-papel');
    socket?.emit('nova-rodada-dama', { codigoSala });
  };

  const pecasContagem = useMemo(() => contarPecasPorCor(grade), [grade]);

  const nomeJogadorTurno =
    turnoCor === corAdmin
      ? `Admin (${turnoCor === 'preto' ? 'Pretas' : 'Brancas'})`
      : `Convidado (${turnoCor === 'preto' ? 'Pretas' : 'Brancas'})`;

  const mensagemVencedor =
    vencedorPapel === 'admin'
      ? `O Admin venceu a partida com as peças ${vencedorCor === 'preto' ? 'Pretas' : 'Brancas'}!`
      : vencedorPapel === 'convidado'
      ? `O Convidado venceu a partida com as peças ${vencedorCor === 'preto' ? 'Pretas' : 'Brancas'}!`
      : null;

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative">
      <style>{`
        @keyframes damaMovePop {
          0% { transform: scale(0.82); }
          60% { transform: scale(1.12); }
          100% { transform: scale(1); }
        }
        @keyframes damaCrownPulse {
          0% { transform: scale(0.7) rotate(-15deg); box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.8); }
          50% { transform: scale(1.22) rotate(8deg); box-shadow: 0 0 22px 6px rgba(251, 191, 36, 0.55); }
          100% { transform: scale(1) rotate(0deg); box-shadow: 0 0 0 0 rgba(251, 191, 36, 0); }
        }
        @keyframes damaCaptureVanish {
          0% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.28) rotate(12deg); }
          100% { opacity: 0; transform: scale(0.2); }
        }
        .anim-movimento {
          animation: damaMovePop 0.42s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-dama {
          animation: damaCrownPulse 0.85s ease-out;
        }
        .anim-eliminada {
          animation: damaCaptureVanish 0.6s ease-in forwards;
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
        {/* Cabeçalho do jogo */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-400 flex items-center gap-2">
            <Crown className="text-amber-400" /> Damas (Regra Brasileira)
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
            Na <strong>Regra Brasileira</strong>, a <strong>captura é obrigatória</strong> e segue a{' '}
            <strong>lei da maioria</strong> (quando há mais de uma sequência possível, você deve
            executar a que captura mais peças). Peças comuns capturam para frente e para trás, e a{' '}
            <strong>Dama</strong> move-se e captura quantas casas quiser na diagonal.
          </p>
          {mostrarRegra && (
            <ul className="mt-2.5 pt-2.5 border-t border-slate-800 space-y-1 text-[11px] text-slate-400 list-disc list-inside">
              <li>Peça comum anda 1 casa na diagonal para frente, mas pode capturar para trás.</li>
              <li>Ao alcançar a última fileira oposta, a peça é promovida a <strong>Dama</strong> e a vez passa imediatamente ao adversário.</li>
              <li>A Dama pode avançar ou recuar várias casas livres na diagonal e pousar em qualquer casa vazia após a peça capturada.</li>
              <li>Vence quem eliminar todas as peças do adversário ou deixá-lo sem jogadas válidas.</li>
            </ul>
          )}
        </div>

        {/* Placar geral da sala */}
        <div className="grid grid-cols-2 gap-3 mb-5 text-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block">Admin ({corAdmin})</span>
              <span className="text-[11px] text-slate-500">Peças restantes: {pecasContagem[corAdmin]}</span>
            </div>
            <strong className="text-2xl text-emerald-400 font-mono">{placar.admin}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block">Convidado ({corConvidado})</span>
              <span className="text-[11px] text-slate-500">Peças restantes: {pecasContagem[corConvidado]}</span>
            </div>
            <strong className="text-2xl text-amber-400 font-mono">{placar.convidado}</strong>
          </div>
        </div>

        {/* ETAPA 1: ESCOLHA DE COR DO ADMIN NA PRIMEIRA PARTIDA */}
        {fase === 'ESCOLHA_COR' && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center space-y-4">
            {souAdmin ? (
              <>
                <div className="inline-flex items-center gap-1.5 text-amber-300 text-sm font-bold">
                  <Sparkles size={18} /> Primeira partida: escolha a cor das suas peças
                </div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Como você criou a sala, escolhe a cor agora e faz o primeiro lance. A partir da
                  segunda partida, cor e quem começa serão sorteados aleatoriamente.
                </p>
                <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto pt-2">
                  <button
                    type="button"
                    onClick={() => escolherCorAdmin('preto')}
                    className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-amber-400 rounded-xl p-4 flex flex-col items-center gap-2 transition cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-full bg-zinc-950 border-2 border-zinc-400 shadow-inner" />
                    <span className="font-bold text-sm">Peças Pretas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => escolherCorAdmin('branco')}
                    className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-emerald-400 rounded-xl p-4 flex flex-col items-center gap-2 transition cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-full bg-slate-100 border-2 border-slate-400 shadow-inner" />
                    <span className="font-bold text-sm">Peças Brancas</span>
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
              className={`bg-slate-900 border rounded-xl px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm transition-colors ${
                meuTurno ? 'border-emerald-500/60 shadow-[0_0_15px_rgba(16,185,129,0.12)]' : 'border-slate-700'
              }`}
            >
              <div>
                <span className="text-slate-400 text-[11px] block">Você</span>
                <strong className="text-emerald-300">
                  {souAdmin ? 'Admin' : 'Convidado'} ·{' '}
                  {minhaCor === 'preto' ? 'Pretas' : 'Brancas'}
                </strong>
              </div>

              <div className="text-right">
                <span className="text-slate-400 text-[11px] block">Turno atual</span>
                {totalJogadores < 2 ? (
                  <strong className="text-amber-400">Aguardando Convidado entrar...</strong>
                ) : fase === 'FINALIZADO' ? (
                  <strong className="text-emerald-400">Partida encerrada</strong>
                ) : (
                  <strong className={meuTurno ? 'text-emerald-400' : 'text-slate-300'}>
                    {animando ? 'Movendo as peças...' : meuTurno ? 'Sua vez!' : `Vez de ${nomeJogadorTurno}`}
                  </strong>
                )}
              </div>
            </div>

            {fase === 'JOGANDO' && totalJogadores >= 2 && legalidade.capturaObrigatoria && (
              <div className="mb-3 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs rounded-xl px-3.5 py-2 text-center font-medium">
                Captura obrigatória (Regra Brasileira): sequência de{' '}
                <strong>{legalidade.maiorQuantidadeCapturas}</strong>{' '}
                {legalidade.maiorQuantidadeCapturas === 1 ? 'peça' : 'peças'}.
                {legalidade.maiorQuantidadeCapturas > 1 &&
                  ' Clique na casa FINAL: a peça percorre o caminho sozinha e captura todas.'}
              </div>
            )}

            {/* Grade 8x8 (sempre orientada com as peças do jogador local na parte de baixo) */}
            <div
              className={`aspect-square max-w-md mx-auto bg-slate-950 p-2 rounded-xl border grid grid-cols-8 grid-rows-8 gap-0.5 select-none mb-5 transition-shadow ${
                meuTurno ? 'border-emerald-500/50 shadow-[0_0_25px_rgba(16,185,129,0.15)]' : 'border-slate-700'
              }`}
            >
              {Array.from({ length: TAMANHO }, (_, lVisual) =>
                Array.from({ length: TAMANHO }, (__, cVisual) => {
                  const l = inverterTabuleiro ? TAMANHO - 1 - lVisual : lVisual;
                  const c = inverterTabuleiro ? TAMANHO - 1 - cVisual : cVisual;
                  const peca = grade[l][c];
                  const escura = eCasaEscura(l, c);
                  const estaSelecionada =
                    selecionada && selecionada.l === l && selecionada.c === c;
                  const movDestino = movimentosDaSelecionada.find(
                    (m) => m.paraL === l && m.paraC === c
                  );
                  const podeSelecionarOrigem =
                    meuTurno &&
                    peca &&
                    peca.cor === minhaCor &&
                    legalidade.movimentosPorOrigem.has(`${l},${c}`);

                  const isAnimMov =
                    animMovimento && animMovimento.paraL === l && animMovimento.paraC === c;
                  const isAnimDama =
                    animDama && animDama.l === l && animDama.c === c;
                  const isEliminadaAqui =
                    animEliminada && animEliminada.l === l && animEliminada.c === c;

                  return (
                    <button
                      key={`${l}-${c}`}
                      type="button"
                      onClick={() => clicarCasa(l, c)}
                      title={
                        movDestino?.tipo === 'captura' && movDestino.totalCapturasSequencia > 1
                          ? `Capturar ${movDestino.totalCapturasSequencia} peças de uma vez`
                          : undefined
                      }
                      disabled={!escura || (!movDestino && !podeSelecionarOrigem)}
                      className={`relative flex items-center justify-center rounded-sm transition ${
                        escura
                          ? estaSelecionada
                            ? 'bg-emerald-900/80 ring-2 ring-emerald-400 z-10'
                            : movDestino
                            ? 'bg-amber-900/50 hover:bg-amber-800/60 cursor-pointer'
                            : podeSelecionarOrigem
                            ? 'bg-slate-800 hover:bg-slate-700/80 cursor-pointer'
                            : 'bg-slate-800/90'
                          : 'bg-slate-300/90 cursor-default'
                      }`}
                    >
                      {/* Marcador de destino válido */}
                      {movDestino && !peca && (
                        <span
                          className={`w-3.5 h-3.5 rounded-full ${
                            movDestino.tipo === 'captura'
                              ? 'bg-rose-500 ring-2 ring-rose-300 animate-ping'
                              : 'bg-emerald-400/85'
                          }`}
                        />
                      )}

                      {/* Animação de peça eliminada */}
                      {isEliminadaAqui && !peca && (
                        <span
                          key={animEliminada.key}
                          className={`anim-eliminada w-4/5 h-4/5 rounded-full border-2 border-rose-400 ${
                            animEliminada.cor === 'preto' ? 'bg-zinc-900' : 'bg-slate-100'
                          }`}
                        />
                      )}

                      {/* Peça ativa */}
                      {peca && (
                        <span
                          key={`${isAnimMov ? animMovimento.key : ''}-${
                            isAnimDama ? animDama.key : ''
                          }`}
                          className={`w-4/5 h-4/5 rounded-full flex items-center justify-center shadow-md border-2 transition ${
                            peca.cor === 'preto'
                              ? 'bg-zinc-950 border-zinc-400 text-amber-300'
                              : 'bg-slate-100 border-slate-400 text-amber-600'
                          } ${isAnimMov ? 'anim-movimento' : ''} ${
                            isAnimDama ? 'anim-dama' : ''
                          } ${
                            podeSelecionarOrigem ? 'ring-2 ring-emerald-400/60' : ''
                          }`}
                        >
                          {peca.dama && <Crown size={16} className="text-amber-400 fill-amber-400/30" />}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Mensagem de quem ganhou e botão de nova rodada */}
            {fase === 'FINALIZADO' && (
              <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 text-center space-y-3 shadow-[0_0_25px_rgba(16,185,129,0.18)]">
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
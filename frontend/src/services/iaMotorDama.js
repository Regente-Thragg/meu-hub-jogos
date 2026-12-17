// =====================================================================
// MOTOR DE DAMAS DO PARCEIRO IA
// As regras (linhas "REGRAS COPIADAS DO DamaGame.jsx") são idênticas às do jogo:
// a IA só joga lances que o próprio DamaGame consideraria legais.
// =====================================================================
export const ID_IA_DAMA = 'IA_PARCEIRO';

// ----- REGRAS COPIADAS DO DamaGame.jsx (não alterar) -----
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
export function criarTabuleiroInicial(corTop, corBottom) {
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
export function calcularMovimentosLegais(grade, corTurno) {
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

export function contarPecasPorCor(grade) {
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

// ----- FIM DAS REGRAS COPIADAS -----

function aplicarMovimentoDama(grade, mov) {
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

  let ultimaEliminada = null;
  const passosAnim = [];
  for (const p of passos) {
    if (p.capturadaL !== null && p.capturadaL !== undefined) {
      const eliminada = proxGrade[p.capturadaL][p.capturadaC];
      ultimaEliminada = { l: p.capturadaL, c: p.capturadaC, cor: eliminada?.cor || null };
      proxGrade[p.capturadaL][p.capturadaC] = null;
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

  const virouDama = Boolean(passos[passos.length - 1].virouDama);
  if (virouDama) pecaMovida.dama = true;
  proxGrade[mov.paraL][mov.paraC] = pecaMovida;

  return { proxGrade, passosAnim, ultimaEliminada, virouDama };
}

function avaliarGradeDama(grade, corIA) {
  let total = 0;
  for (let l = 0; l < TAMANHO; l++) {
    for (let c = 0; c < TAMANHO; c++) {
      const p = grade[l][c];
      if (!p) continue;
      let valor = p.dama ? 3.2 : 1;
      if (!p.dama) {
        // Incentiva avanço e protege a última fileira inicial
        const avanco = p.lado === 'top' ? l : TAMANHO - 1 - l;
        valor += avanco * 0.06;
        if (avanco === 0) valor += 0.15;
      }
      // Bordas são mais seguras
      if (c === 0 || c === TAMANHO - 1) valor += 0.08;
      total += p.cor === corIA ? valor : -valor;
    }
  }
  return total;
}

function buscarDama(grade, corVez, corIA, profundidade, alfa, beta) {
  const legal = calcularMovimentosLegais(grade, corVez);
  const movs = [...legal.movimentosPorOrigem.values()].flat();
  if (movs.length === 0) return corVez === corIA ? -1000 - profundidade : 1000 + profundidade;
  if (profundidade === 0) return avaliarGradeDama(grade, corIA);

  const proxCor = corVez === 'preto' ? 'branco' : 'preto';
  if (corVez === corIA) {
    let melhor = -Infinity;
    for (const m of movs) {
      const { proxGrade } = aplicarMovimentoDama(grade, m);
      melhor = Math.max(melhor, buscarDama(proxGrade, proxCor, corIA, profundidade - 1, alfa, beta));
      alfa = Math.max(alfa, melhor);
      if (beta <= alfa) break;
    }
    return melhor;
  }
  let pior = Infinity;
  for (const m of movs) {
    const { proxGrade } = aplicarMovimentoDama(grade, m);
    pior = Math.min(pior, buscarDama(proxGrade, proxCor, corIA, profundidade - 1, alfa, beta));
    beta = Math.min(beta, pior);
    if (beta <= alfa) break;
  }
  return pior;
}

const COLUNAS_DAMA = 'abcdefgh';
function notacaoCasa(l, c) {
  return `${COLUNAS_DAMA[c]}${TAMANHO - l}`;
}

/**
 * Calcula a jogada completa da IA nas Damas (Regra Brasileira) e devolve o NOVO ESTADO
 * no mesmo formato que o DamaGame emite via 'acao-jogo'.
 * IMPORTANTE: autorId = ID da IA, senão o navegador do humano ignoraria a atualização.
 */
export function calcularJogadaDamaIA(estado, papelIA = 'convidado') {
  if (!estado || estado.fase !== 'JOGANDO' || !Array.isArray(estado.grade)) return null;

  const corIA = papelIA === 'admin' ? estado.corAdmin : estado.corConvidado;
  if (!corIA || estado.turnoCor !== corIA) return null;

  const legal = calcularMovimentosLegais(estado.grade, corIA);
  const movs = [...legal.movimentosPorOrigem.values()].flat();
  if (movs.length === 0) return null;

  const corOposta = corIA === 'preto' ? 'branco' : 'preto';
  let melhorMov = movs[0];
  let melhorNota = -Infinity;
  for (const m of movs) {
    const { proxGrade } = aplicarMovimentoDama(estado.grade, m);
    const nota =
      buscarDama(proxGrade, corOposta, corIA, 3, -Infinity, Infinity) + Math.random() * 0.02;
    if (nota > melhorNota) {
      melhorNota = nota;
      melhorMov = m;
    }
  }

  const { proxGrade, passosAnim, ultimaEliminada, virouDama } = aplicarMovimentoDama(
    estado.grade,
    melhorMov
  );

  const contagem = contarPecasPorCor(proxGrade);
  const contagemProximo = corOposta === 'preto' ? contagem.preto : contagem.branco;
  const legalProximo = calcularMovimentosLegais(proxGrade, corOposta);

  let novaFase = 'JOGANDO';
  let vencedorPapel = null;
  let vencedorCor = null;
  let motivoFim = '';
  const novoPlacar = { admin: 0, convidado: 0, ...(estado.placar || {}) };

  if (contagemProximo === 0 || legalProximo.movimentosPorOrigem.size === 0) {
    novaFase = 'FINALIZADO';
    vencedorCor = corIA;
    vencedorPapel = papelIA;
    motivoFim =
      contagemProximo === 0
        ? `Todas as peças ${corOposta === 'preto' ? 'pretas' : 'brancas'} foram eliminadas!`
        : `O jogador com peças ${corOposta === 'preto' ? 'pretas' : 'brancas'} ficou sem movimentos válidos.`;
    novoPlacar[papelIA] = (novoPlacar[papelIA] || 0) + 1;
  }

  const dadosEstado = {
    autorId: ID_IA_DAMA,
    fase: novaFase,
    corAdmin: estado.corAdmin,
    corConvidado: estado.corConvidado,
    turnoCor: corOposta,
    grade: proxGrade,
    vencedorPapel,
    vencedorCor,
    motivoFim,
    placar: novoPlacar,
    ultimaAnimacao: {
      passos: passosAnim,
      movimento: { paraL: melhorMov.paraL, paraC: melhorMov.paraC },
      dama: virouDama ? { l: melhorMov.paraL, c: melhorMov.paraC } : null,
      eliminada: ultimaEliminada,
    },
  };

  const de = notacaoCasa(melhorMov.deL, melhorMov.deC);
  const para = notacaoCasa(melhorMov.paraL, melhorMov.paraC);
  const qtdCapturas = melhorMov.totalCapturasSequencia || 0;
  const comentario =
    novaFase === 'FINALIZADO'
      ? `🏆 Joguei ${de} → ${para} e venci a partida!`
      : qtdCapturas > 0
      ? `⚔️ Joguei ${de} → ${para} capturando ${qtdCapturas} peça${qtdCapturas > 1 ? 's' : ''}${virouDama ? ' e virei Dama! 👑' : ''}. Sua vez!`
      : `♟️ Joguei ${de} → ${para}${virouDama ? ' e virei Dama! 👑' : ''}. Sua vez!`;

  return {
    jogada: { tipo: 'dama-mover', de, para, capturas: qtdCapturas },
    dadosEstado,
    comentario,
  };
}
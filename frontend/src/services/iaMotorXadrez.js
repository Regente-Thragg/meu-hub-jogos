// =====================================================================
// MOTOR DE XADREZ DO PARCEIRO IA
// As regras (entre os marcadores) são idênticas às do XadrezGame.jsx:
// a IA só joga lances que o próprio jogo considera legais (roque, en passant, promoção).
// =====================================================================
export const ID_IA_XADREZ = 'IA_PARCEIRO';

// ----- REGRAS COPIADAS DO XadrezGame.jsx (não alterar) -----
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

export function criarTabuleiroInicial(corTop, corBottom) {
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

export function reiEmXeque(grade, corRei) {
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

export function aplicarLanceEmGrade(gradeAtual, lance) {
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
export function calcularLancesLegais(grade, corTurno, enPassantAlvo) {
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

// ----- FIM DAS REGRAS COPIADAS -----

const VALOR_PECA = { peao: 100, cavalo: 320, bispo: 330, torre: 500, dama: 900, rei: 0 };

function avaliarGradeXadrez(grade, corIA) {
  let total = 0;
  for (let l = 0; l < TAMANHO; l++) {
    for (let c = 0; c < TAMANHO; c++) {
      const p = grade[l][c];
      if (!p) continue;
      let v = VALOR_PECA[p.tipo] || 0;
      const distCentro = Math.abs(3.5 - l) + Math.abs(3.5 - c);
      if (p.tipo === 'cavalo' || p.tipo === 'bispo') v += (7 - distCentro) * 4;
      if (p.tipo === 'peao') {
        const avanco = p.lado === 'top' ? l - 1 : 6 - l;
        v += avanco * 6 + (3.5 - Math.abs(3.5 - c)) * 2;
      }
      if (p.tipo === 'rei' && p.moveu) v -= 10;
      total += p.cor === corIA ? v : -v;
    }
  }
  return total;
}

function listarLancesOrdenados(grade, cor, enPassant) {
  const { porOrigem } = calcularLancesLegais(grade, cor, enPassant);
  const lances = [...porOrigem.values()].flat();
  // Capturas e promoções primeiro: melhora muito a poda alfa-beta
  return lances.sort((x, y) => {
    const sx = (x.capturadaL !== undefined ? 10 : 0) + (x.promocao ? 9 : 0);
    const sy = (y.capturadaL !== undefined ? 10 : 0) + (y.promocao ? 9 : 0);
    return sy - sx;
  });
}

function buscarXadrez(grade, corVez, enPassant, corIA, profundidade, alfa, beta) {
  const lances = listarLancesOrdenados(grade, corVez, enPassant);
  if (lances.length === 0) {
    if (reiEmXeque(grade, corVez)) {
      return corVez === corIA ? -100000 - profundidade : 100000 + profundidade;
    }
    return 0; // afogamento
  }
  if (profundidade === 0) return avaliarGradeXadrez(grade, corIA);

  const proxCor = corVez === 'preto' ? 'bege' : 'preto';
  if (corVez === corIA) {
    let melhor = -Infinity;
    for (const lance of lances) {
      const { proxGrade, novoEnPassant } = aplicarLanceEmGrade(grade, lance);
      melhor = Math.max(
        melhor,
        buscarXadrez(proxGrade, proxCor, novoEnPassant, corIA, profundidade - 1, alfa, beta)
      );
      alfa = Math.max(alfa, melhor);
      if (beta <= alfa) break;
    }
    return melhor;
  }
  let pior = Infinity;
  for (const lance of lances) {
    const { proxGrade, novoEnPassant } = aplicarLanceEmGrade(grade, lance);
    pior = Math.min(
      pior,
      buscarXadrez(proxGrade, proxCor, novoEnPassant, corIA, profundidade - 1, alfa, beta)
    );
    beta = Math.min(beta, pior);
    if (beta <= alfa) break;
  }
  return pior;
}

const COLUNAS_XADREZ = 'abcdefgh';
function notacaoXadrez(l, c) {
  return `${COLUNAS_XADREZ[c]}${TAMANHO - l}`;
}
const NOMES_PECA = {
  rei: 'Rei',
  dama: 'Dama',
  torre: 'Torre',
  bispo: 'Bispo',
  cavalo: 'Cavalo',
  peao: 'Peão',
};

/**
 * Calcula o lance da IA no Xadrez e devolve o NOVO ESTADO no formato que o
 * XadrezGame emite via 'acao-jogo'.
 */
export function calcularJogadaXadrezIA(estado, papelIA = 'convidado', profundidade = 3) {
  if (!estado || estado.fase !== 'JOGANDO' || !Array.isArray(estado.grade)) return null;

  const corIA = papelIA === 'admin' ? estado.corAdmin : estado.corConvidado;
  if (!corIA || estado.turnoCor !== corIA) return null;

  const enPassantAtual = estado.enPassantAlvo ?? null;
  const lances = listarLancesOrdenados(estado.grade, corIA, enPassantAtual);
  if (lances.length === 0) return null;

  const corOposta = corIA === 'preto' ? 'bege' : 'preto';
  let melhorLance = lances[0];
  let melhorNota = -Infinity;
  for (const lance of lances) {
    const { proxGrade, novoEnPassant } = aplicarLanceEmGrade(estado.grade, lance);
    const nota =
      buscarXadrez(proxGrade, corOposta, novoEnPassant, corIA, profundidade - 1, -Infinity, Infinity) +
      Math.random() * 3;
    if (nota > melhorNota) {
      melhorNota = nota;
      melhorLance = lance;
    }
  }

  const pecaMovida = estado.grade[melhorLance.deL][melhorLance.deC];
  const { proxGrade, eliminada, novoEnPassant } = aplicarLanceEmGrade(estado.grade, melhorLance);
  const proximoEmXeque = reiEmXeque(proxGrade, corOposta);
  const legalProximo = calcularLancesLegais(proxGrade, corOposta, novoEnPassant);

  let novaFase = 'JOGANDO';
  let vencedorPapel = null;
  let vencedorCor = null;
  let motivoFim = '';
  const novoPlacar = { admin: 0, convidado: 0, empates: 0, ...(estado.placar || {}) };

  if (legalProximo.totalLances === 0) {
    novaFase = 'FINALIZADO';
    if (proximoEmXeque) {
      vencedorCor = corIA;
      vencedorPapel = papelIA;
      motivoFim = `Xeque-mate! O rei ${corOposta === 'preto' ? 'preto' : 'bege'} não tem escapatória.`;
      novoPlacar[papelIA] = (novoPlacar[papelIA] || 0) + 1;
    } else {
      vencedorPapel = 'empate';
      motivoFim = 'Afogamento (rei sem lances legais e sem xeque): empate!';
      novoPlacar.empates += 1;
    }
  }

  const tipoLanceAnim = melhorLance.promocao
    ? 'promocao'
    : melhorLance.tipo === 'roque'
    ? 'roque'
    : 'normal';

  const dadosEstado = {
    fase: novaFase,
    corAdmin: estado.corAdmin,
    corConvidado: estado.corConvidado,
    turnoCor: corOposta,
    grade: proxGrade,
    enPassantAlvo: novoEnPassant,
    emXeque: proximoEmXeque,
    vencedorPapel,
    vencedorCor,
    motivoFim,
    placar: novoPlacar,
    ultimaAnimacao: {
      movimento: {
        deL: melhorLance.deL,
        deC: melhorLance.deC,
        paraL: melhorLance.paraL,
        paraC: melhorLance.paraC,
      },
      eliminada,
      tipoLance: tipoLanceAnim,
    },
  };

  const de = notacaoXadrez(melhorLance.deL, melhorLance.deC);
  const para = notacaoXadrez(melhorLance.paraL, melhorLance.paraC);
  const nomePeca = NOMES_PECA[pecaMovida?.tipo] || 'Peça';
  let comentario = `♞ ${nomePeca} ${de} → ${para}`;
  if (melhorLance.tipo === 'roque') comentario = `🏰 Fiz o roque (${de} → ${para})`;
  if (eliminada) comentario += `, capturando ${NOMES_PECA[eliminada.tipo]?.toLowerCase() || 'uma peça'}`;
  if (melhorLance.promocao) comentario += ' e promovi o peão!';
  if (novaFase === 'FINALIZADO') {
    comentario += vencedorPapel === 'empate' ? ' — empate por afogamento!' : ' — xeque-mate! 🏆';
  } else if (proximoEmXeque) {
    comentario += ' — xeque! ♚';
  } else {
    comentario += '. Sua vez!';
  }

  return {
    jogada: { tipo: 'xadrez-mover', de, para },
    dadosEstado,
    comentario,
  };
}
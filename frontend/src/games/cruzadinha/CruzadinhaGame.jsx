import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Users,
  Grid,
  Send,
  CheckCircle2,
  XCircle,
  Sparkles,
  Medal,
  Eraser,
  HelpCircle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

function limparPalavraEntrada(texto) {
  return (texto || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-ZÇÃÕÁÉÍÓÚÂÊÔÀÜ]/g, '');
}

function removerAcentosComparacao(texto) {
  return limparPalavraEntrada(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// Gera automaticamente e aleatoriamente a árvore da cruzadinha (Horizontal e Vertical)
function gerarArvoreCruzadinha(itensValidos) {
  // Embaralha itens de tamanho parecido para manter aleatoriedade com boas interseções
  const gruposPorTamanho = new Map();
  for (const item of itensValidos) {
    const tam = item.palavra.length;
    if (!gruposPorTamanho.has(tam)) gruposPorTamanho.set(tam, []);
    gruposPorTamanho.get(tam).push(item);
  }

  const tamanhosOrdenados = [...gruposPorTamanho.keys()].sort((a, b) => b - a);
  const ordenados = [];
  for (const tam of tamanhosOrdenados) {
    ordenados.push(...embaralhar(gruposPorTamanho.get(tam)));
  }

  const mapaCelulas = new Map(); // "l,c" -> { letra, dirs: Set<'H'|'V'> }
  const colocadas = []; // { id, palavra, dica, l, c, direcao: 'H' | 'V' }

  const obterCelula = (l, c) => mapaCelulas.get(`${l},${c}`) || null;

  const gravarPalavra = (item, l0, c0, direcao) => {
    const dl = direcao === 'V' ? 1 : 0;
    const dc = direcao === 'H' ? 1 : 0;
    for (let i = 0; i < item.palavra.length; i++) {
      const l = l0 + dl * i;
      const c = c0 + dc * i;
      const chave = `${l},${c}`;
      const atual = mapaCelulas.get(chave);
      if (atual) {
        atual.dirs.add(direcao);
      } else {
        mapaCelulas.set(chave, {
          letra: item.palavra[i],
          dirs: new Set([direcao]),
        });
      }
    }
    colocadas.push({
      id: item.id,
      palavra: item.palavra,
      dica: item.dica,
      l: l0,
      c: c0,
      direcao,
    });
  };

  const podePosicionar = (palavra, l0, c0, direcao, exigirIntersecao) => {
    const dl = direcao === 'V' ? 1 : 0;
    const dc = direcao === 'H' ? 1 : 0;
    const perpL = direcao === 'H' ? 1 : 0;
    const perpC = direcao === 'V' ? 1 : 0;

    // Casas imediatamente antes e depois da palavra precisam estar vazias
    if (obterCelula(l0 - dl, c0 - dc)) return -1;
    if (obterCelula(l0 + dl * palavra.length, c0 + dc * palavra.length)) return -1;

    let intersecoes = 0;

    for (let i = 0; i < palavra.length; i++) {
      const l = l0 + dl * i;
      const c = c0 + dc * i;
      const existente = obterCelula(l, c);

      if (existente) {
        if (existente.letra !== palavra[i]) return -1;
        if (existente.dirs.has(direcao)) return -1; // Evita sobreposição no mesmo sentido
        intersecoes += 1;
      } else {
        // Vizinhos perpendiculares não podem estar ocupados para não formar palavras coladas inválidas
        if (obterCelula(l + perpL, c + perpC)) return -1;
        if (obterCelula(l - perpL, c - perpC)) return -1;
      }
    }

    if (exigirIntersecao && intersecoes === 0) return -1;
    return intersecoes;
  };

  // 1. Posiciona a primeira palavra no centro (0,0) sorteando Horizontal ou Vertical
  const primeira = ordenados[0];
  const dirInicial = Math.random() < 0.5 ? 'H' : 'V';
  gravarPalavra(primeira, 0, 0, dirInicial);

  let pendentes = ordenados.slice(1);

  // 2. Faz múltiplas passagens tentando cruzar cada palavra com a árvore já formada
  for (let rodada = 0; rodada < 4 && pendentes.length > 0; rodada++) {
    const aindaNaoColocadas = [];

    for (const item of embaralhar(pendentes)) {
      const candidatos = [];

      for (const base of colocadas) {
        const novaDir = base.direcao === 'H' ? 'V' : 'H';
        const baseDl = base.direcao === 'V' ? 1 : 0;
        const baseDc = base.direcao === 'H' ? 1 : 0;

        for (let i = 0; i < item.palavra.length; i++) {
          for (let j = 0; j < base.palavra.length; j++) {
            if (item.palavra[i] !== base.palavra[j]) continue;

            const interL = base.l + baseDl * j;
            const interC = base.c + baseDc * j;
            const startL = novaDir === 'V' ? interL - i : interL;
            const startC = novaDir === 'H' ? interC - i : interC;

            const qtdInter = podePosicionar(item.palavra, startL, startC, novaDir, true);
            if (qtdInter > 0) {
              candidatos.push({ l: startL, c: startC, direcao: novaDir, qtdInter });
            }
          }
        }
      }

      if (candidatos.length > 0) {
        // Prioriza boas interseções mantendo escolha aleatória entre as melhores opções
        candidatos.sort((a, b) => b.qtdInter - a.qtdInter);
        const topCandidatos = candidatos.slice(0, Math.min(4, candidatos.length));
        const escolhido = topCandidatos[Math.floor(Math.random() * topCandidatos.length)];
        gravarPalavra(item, escolhido.l, escolhido.c, escolhido.direcao);
      } else {
        aindaNaoColocadas.push(item);
      }
    }

    pendentes = aindaNaoColocadas;
  }

  // 3. Fallback caso alguma palavra não tenha nenhuma letra em comum com o restante da árvore
  for (const item of pendentes) {
    let maxL = 0;
    let minC = 0;
    for (const chave of mapaCelulas.keys()) {
      const [l, c] = chave.split(',').map(Number);
      if (l > maxL) maxL = l;
      if (c < minC) minC = c;
    }
    const dirFallback =
      colocadas.filter((p) => p.direcao === 'H').length <=
      colocadas.filter((p) => p.direcao === 'V').length
        ? 'H'
        : 'V';
    gravarPalavra(item, maxL + 2, minC, dirFallback);
  }

  // 4. Normaliza coordenadas para matriz 0..linhas-1 x 0..colunas-1
  let minL = Infinity;
  let maxL = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;

  for (const chave of mapaCelulas.keys()) {
    const [l, c] = chave.split(',').map(Number);
    if (l < minL) minL = l;
    if (l > maxL) maxL = l;
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
  }

  const totalLinhas = maxL - minL + 1;
  const totalColunas = maxC - minC + 1;
  const grade = Array.from({ length: totalLinhas }, () => Array(totalColunas).fill(null));

  for (const [chave, info] of mapaCelulas.entries()) {
    const [l, c] = chave.split(',').map(Number);
    grade[l - minL][c - minC] = {
      letra: info.letra,
      numero: null,
      palavraIds: [],
    };
  }

  const palavrasNormalizadas = colocadas.map((p) => {
    const lNorm = p.l - minL;
    const cNorm = p.c - minC;
    const dl = p.direcao === 'V' ? 1 : 0;
    const dc = p.direcao === 'H' ? 1 : 0;
    const celulas = [];

    for (let i = 0; i < p.palavra.length; i++) {
      const l = lNorm + dl * i;
      const c = cNorm + dc * i;
      celulas.push({ l, c });
      if (grade[l][c] && !grade[l][c].palavraIds.includes(p.id)) {
        grade[l][c].palavraIds.push(p.id);
      }
    }

    return {
      ...p,
      l: lNorm,
      c: cNorm,
      celulas,
      numero: 0,
    };
  });

  // 5. Numera as casas iniciais de cima para baixo, esquerda para direita (1, 2, 3...)
  let contadorNumero = 1;
  for (let l = 0; l < totalLinhas; l++) {
    for (let c = 0; c < totalColunas; c++) {
      const iniciamAqui = palavrasNormalizadas.filter((p) => p.l === l && p.c === c);
      if (iniciamAqui.length > 0 && grade[l][c]) {
        grade[l][c].numero = contadorNumero;
        iniciamAqui.forEach((p) => {
          p.numero = contadorNumero;
        });
        contadorNumero += 1;
      }
    }
  }

  palavrasNormalizadas.sort((a, b) => a.numero - b.numero || a.direcao.localeCompare(b.direcao));

  return {
    grade,
    palavrasCruzadas: palavrasNormalizadas,
  };
}

function formatarTempo(ms) {
  if (!ms || ms < 0) return '0s';
  const totalSeg = Math.floor(ms / 1000);
  const min = Math.floor(totalSeg / 60);
  const seg = totalSeg % 60;
  return min > 0 ? `${min}m ${String(seg).padStart(2, '0')}s` : `${seg}s`;
}

function criarCamposIniciais15() {
  return Array.from({ length: 15 }, (_, idx) => ({
    id: `item-${idx + 1}`,
    palavra: '',
    dica: '',
  }));
}

export default function CruzadinhaGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('CONFIGURANDO_CRUZADINHA'); // 'CONFIGURANDO_CRUZADINHA' | 'JOGANDO' | 'FINALIZADO'
  const [jogadores, setJogadores] = useState([]); // [{ id, nome }]
  const [grade, setGrade] = useState([]); // matriz de { letra, numero, palavraIds } | null
  const [palavrasCruzadas, setPalavrasCruzadas] = useState([]); // [{ id, numero, direcao, palavra, dica, l, c, celulas }]
  const [inicioRodadaTs, setInicioRodadaTs] = useState(null);
  const [progressoJogadores, setProgressoJogadores] = useState({}); // { [id]: { nome, resolvidas: [], concluiuEmMs } }
  const [classificacao, setClassificacao] = useState([]); // [{ pos, id, nome, resolvidasCount, totalPalavras, tempoMs }]
  const [vencedorInfo, setVencedorInfo] = useState(null); // { id, nome, tempoMs }
  const [placar, setPlacar] = useState({}); // { [nome]: vitorias }
  const [mudo, setMudo] = useState(() => estaMudo());

  // 15 campos de digitação exclusivos do Admin
  const [camposAdmin, setCamposAdmin] = useState(() => criarCamposIniciais15());
  const [avisoLocal, setAvisoLocal] = useState('');

  // Estado local da resolução do jogador
  const [minhasResolvidasIds, setMinhasResolvidasIds] = useState([]); // ['item-1', ...]
  const [palavraAtivaId, setPalavraAtivaId] = useState(null);
  const [respostaInput, setRespostaInput] = useState('');
  const inputRespostaRef = useRef(null);
  const vencedorAnteriorIdRef = useRef(null);

  // Animações intuitivas de acerto e erro
  const [animAcerto, setAnimAcerto] = useState(null); // { texto, celulasKeys: Set, key }
  const [animErro, setAnimErro] = useState(null); // { texto, celulasKeys: Set, key }

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;

  // Trilha sonora própria das Palavras Cruzadas
  useEffect(() => {
    iniciarTrilha('cruzadinha');
    return () => pararTrilha();
  }, []);

  // Som quando o 1º colocado conclui a cruzadinha
  useEffect(() => {
    const novoVencedorId = vencedorInfo?.id || null;
    if (novoVencedorId && vencedorAnteriorIdRef.current !== novoVencedorId) {
      if (novoVencedorId === socket?.id) {
        tocarSom('vitoria');
      } else {
        tocarSom('alerta');
      }
    }
    vencedorAnteriorIdRef.current = novoVencedorId;
  }, [vencedorInfo, socket]);

  const handleAlternarSom = () => {
    const novoEstadoMudo = alternarMudo();
    setMudo(novoEstadoMudo);
    if (!novoEstadoMudo) {
      iniciarTrilha('cruzadinha');
      tocarSom('clique');
    }
  };

  const aplicarEstado = (dados) => {
    if (!dados) return;
    if (dados.fase) {
      setFase((faseAnterior) => {
        if (
          dados.fase === 'CONFIGURANDO_CRUZADINHA' &&
          faseAnterior !== 'CONFIGURANDO_CRUZADINHA'
        ) {
          setMinhasResolvidasIds([]);
          setPalavraAtivaId(null);
          setRespostaInput('');
        } else if (dados.fase === 'JOGANDO' && faseAnterior === 'CONFIGURANDO_CRUZADINHA') {
          tocarSom('inicio-partida');
        }
        return dados.fase;
      });
    }
    if (Array.isArray(dados.jogadores)) setJogadores(dados.jogadores);
    if (Array.isArray(dados.grade)) setGrade(dados.grade);
    if (Array.isArray(dados.palavrasCruzadas)) {
      setPalavrasCruzadas(dados.palavrasCruzadas);
      setPalavraAtivaId((atual) => {
        if (atual && dados.palavrasCruzadas.some((p) => p.id === atual)) return atual;
        return dados.palavrasCruzadas[0]?.id || null;
      });
    }
    if (dados.inicioRodadaTs !== undefined) setInicioRodadaTs(dados.inicioRodadaTs);
    if (dados.progressoJogadores) {
      setProgressoJogadores(dados.progressoJogadores);
      const meuProg = dados.progressoJogadores[socket?.id];
      if (meuProg && Array.isArray(meuProg.resolvidas)) {
        setMinhasResolvidasIds((atual) =>
          atual.length >= meuProg.resolvidas.length ? atual : meuProg.resolvidas
        );
      }
    }
    if (Array.isArray(dados.classificacao)) setClassificacao(dados.classificacao);
    if (dados.vencedorInfo !== undefined) setVencedorInfo(dados.vencedorInfo);
    if (dados.placar) setPlacar(dados.placar);
    setAvisoLocal('');
  };

  useEffect(() => {
    if (!socket) return;
    const aoAtualizarJogo = (dados) => aplicarEstado(dados);
    const aoSincronizar = (dados) => aplicarEstado(dados);

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-cruzadinha', aoSincronizar);

    socket.emit('sincronizar-cruzadinha', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-cruzadinha', aoSincronizar);
    };
  }, [socket, codigoSala]);

  const atualizarCampoAdmin = (index, campo, valor) => {
    setCamposAdmin((prev) => {
      const copia = [...prev];
      copia[index] = { ...copia[index], [campo]: valor };
      return copia;
    });
  };

  const limparCamposAdmin = () => {
    tocarSom('clique');
    setCamposAdmin(criarCamposIniciais15());
    setAvisoLocal('');
  };

  const lancarCruzadinhaEIniciar = (e) => {
    e.preventDefault();
    if (!souAdmin) return;

    const totalNaSala = Math.max(totalJogadores, jogadores.length);
    if (totalNaSala < 2) {
      tocarSom('erro');
      setAvisoLocal('São necessários pelo menos 2 jogadores na sala para iniciar.');
      return;
    }

    const itensLimpos = [];
    const palavrasVistas = new Set();

    for (let i = 0; i < camposAdmin.length; i++) {
      const pLimpa = limparPalavraEntrada(camposAdmin[i].palavra);
      const dicaLimpa = (camposAdmin[i].dica || '').trim();
      if (!pLimpa && !dicaLimpa) continue;

      if (pLimpa.length < 2) {
        tocarSom('erro');
        setAvisoLocal(`O campo ${i + 1} precisa ter uma palavra com pelo menos 2 letras.`);
        return;
      }
      if (!dicaLimpa) {
        tocarSom('erro');
        setAvisoLocal(`Escreva a pergunta/dica para a palavra "${pLimpa}" no campo ${i + 1}.`);
        return;
      }
      if (palavrasVistas.has(pLimpa)) {
        tocarSom('erro');
        setAvisoLocal(`A palavra "${pLimpa}" está repetida. Use palavras diferentes.`);
        return;
      }

      palavrasVistas.add(pLimpa);
      itensLimpos.push({
        id: `cruz-${i + 1}`,
        palavra: pLimpa,
        dica: dicaLimpa,
      });
    }

    if (itensLimpos.length < 2) {
      tocarSom('erro');
      setAvisoLocal('Preencha pelo menos 2 palavras e suas respectivas perguntas nos campos acima.');
      return;
    }

    const { grade: novaGrade, palavrasCruzadas: novasPalavras } =
      gerarArvoreCruzadinha(itensLimpos);

    setMinhasResolvidasIds([]);
    setPalavraAtivaId(novasPalavras[0]?.id || null);
    setRespostaInput('');
    setAvisoLocal('');

    socket?.emit('iniciar-cruzadinha', {
      codigoSala,
      grade: novaGrade,
      palavrasCruzadas: novasPalavras,
    });
  };

  const dispararAnimacaoAcerto = (texto, celulas) => {
    const stamp = Date.now() + Math.random();
    const keys = new Set(celulas.map(({ l, c }) => `${l},${c}`));
    setAnimAcerto({ texto, celulasKeys: keys, key: stamp });
    setTimeout(() => setAnimAcerto(null), 950);
  };

  const dispararAnimacaoErro = (texto, celulas) => {
    const stamp = Date.now() + Math.random();
    const keys = new Set(celulas.map(({ l, c }) => `${l},${c}`));
    setAnimErro({ texto, celulasKeys: keys, key: stamp });
    setTimeout(() => setAnimErro(null), 850);
  };

  const palavraAtiva = useMemo(
    () => palavrasCruzadas.find((p) => p.id === palavraAtivaId) || null,
    [palavrasCruzadas, palavraAtivaId]
  );

  const selecionarPalavra = (id) => {
    const itemEscolhido = palavrasCruzadas.find((p) => p.id === id);
    tocarSom('selecionar', { tom: itemEscolhido ? itemEscolhido.numero : 2 });
    setPalavraAtivaId(id);
    setRespostaInput('');
    setTimeout(() => {
      inputRespostaRef.current?.focus();
    }, 30);
  };

  const clicarCelulaGrade = (l, c) => {
    const celula = grade[l]?.[c];
    if (!celula || !celula.palavraIds?.length) return;

    // Se a célula pertence a um cruzamento (Horizontal + Vertical), alterna entre elas ao clicar novamente
    if (celula.palavraIds.length > 1 && celula.palavraIds.includes(palavraAtivaId)) {
      const idxAtual = celula.palavraIds.indexOf(palavraAtivaId);
      const proximoId = celula.palavraIds[(idxAtual + 1) % celula.palavraIds.length];
      selecionarPalavra(proximoId);
      return;
    }

    // Prioriza alguma palavra ainda não resolvida nessa célula
    const naoResolvida = celula.palavraIds.find((id) => !minhasResolvidasIds.includes(id));
    selecionarPalavra(naoResolvida || celula.palavraIds[0]);
  };

  const verificarRespostaSubmetida = (e) => {
    e.preventDefault();
    if (fase === 'CONFIGURANDO_CRUZADINHA' || !palavraAtiva) return;

    if (minhasResolvidasIds.includes(palavraAtiva.id)) {
      tocarSom('erro');
      setAvisoLocal('Você já acertou esta pergunta! Selecione outra na árvore ou na lista.');
      return;
    }

    const palpiteNorm = removerAcentosComparacao(respostaInput);
    const alvoNorm = removerAcentosComparacao(palavraAtiva.palavra);

    if (!palpiteNorm) {
      tocarSom('erro');
      setAvisoLocal('Digite sua resposta antes de confirmar.');
      return;
    }

    setAvisoLocal('');
    const rotuloDir = palavraAtiva.direcao === 'H' ? 'Horizontal' : 'Vertical';

    if (palpiteNorm === alvoNorm) {
      const novasResolvidas = [...minhasResolvidasIds, palavraAtiva.id];
      setMinhasResolvidasIds(novasResolvidas);
      setRespostaInput('');

      dispararAnimacaoAcerto(
        `Acertou ${palavraAtiva.numero}. ${rotuloDir}: "${palavraAtiva.palavra}"!`,
        palavraAtiva.celulas
      );

      if (novasResolvidas.length === palavrasCruzadas.length) {
        tocarSom('vitoria');
      } else {
        tocarSom('acerto', { combo: novasResolvidas.length });
      }

      // Avança automaticamente para a próxima pergunta ainda não resolvida
      const proximaPendente = palavrasCruzadas.find((p) => !novasResolvidas.includes(p.id));
      if (proximaPendente) {
        setPalavraAtivaId(proximaPendente.id);
      }

      const tempoDecorrido = inicioRodadaTs ? Math.max(500, Date.now() - inicioRodadaTs) : 1000;

      socket?.emit('progresso-cruzadinha', {
        codigoSala,
        palavraId: palavraAtiva.id,
        resolvidas: novasResolvidas,
        tempoMs: tempoDecorrido,
      });
    } else {
      tocarSom('erro');
      dispararAnimacaoErro(
        `Resposta incorreta para ${palavraAtiva.numero}. ${rotuloDir}! Tente novamente.`,
        palavraAtiva.celulas
      );
    }
  };

  const novaRodada = () => {
    if (!souAdmin) return;
    tocarSom('troca-papel');
    socket?.emit('nova-rodada-cruzadinha', { codigoSala });
  };

  // Conjunto de células já reveladas pelas palavras que o jogador acertou
  const celulasReveladasSet = useMemo(() => {
    const set = new Set();
    const resolvidasSet = new Set(minhasResolvidasIds);
    for (const p of palavrasCruzadas) {
      if (resolvidasSet.has(p.id)) {
        p.celulas.forEach(({ l, c }) => set.add(`${l},${c}`));
      }
    }
    return set;
  }, [palavrasCruzadas, minhasResolvidasIds]);

  const celulasAtivasSet = useMemo(() => {
    if (!palavraAtiva) return new Set();
    return new Set(palavraAtiva.celulas.map(({ l, c }) => `${l},${c}`));
  }, [palavraAtiva]);

  const horizontais = useMemo(
    () => palavrasCruzadas.filter((p) => p.direcao === 'H'),
    [palavrasCruzadas]
  );

  const verticais = useMemo(
    () => palavrasCruzadas.filter((p) => p.direcao === 'V'),
    [palavrasCruzadas]
  );

  // Tabela de classificação completa (1º ao Nº até 30 jogadores)
  const tabelaClassificacaoCompleta = useMemo(() => {
    const listaBase = jogadores.length > 0 ? jogadores : [];
    const combinada = listaBase.map((j) => {
      const prog = progressoJogadores[j.id] || {
        nome: j.nome,
        resolvidas: [],
        concluiuEmMs: null,
      };
      const itemClassif = classificacao.find((c) => c.id === j.id);
      return {
        id: j.id,
        nome: j.nome,
        resolvidasCount: prog.resolvidas?.length || 0,
        concluiuEmMs: itemClassif?.tempoMs ?? prog.concluiuEmMs ?? null,
        ordemChegada: itemClassif?.pos ?? null,
      };
    });

    combinada.sort((a, b) => {
      if (a.ordemChegada !== null && b.ordemChegada !== null) {
        return a.ordemChegada - b.ordemChegada;
      }
      if (a.ordemChegada !== null) return -1;
      if (b.ordemChegada !== null) return 1;
      return b.resolvidasCount - a.resolvidasCount;
    });

    return combinada.map((item, idx) => ({
      ...item,
      posicao: item.ordemChegada ?? idx + 1,
    }));
  }, [jogadores, progressoJogadores, classificacao]);

  const totalParticipantes = Math.max(totalJogadores, jogadores.length);
  const resolvidasSet = useMemo(() => new Set(minhasResolvidasIds), [minhasResolvidasIds]);
  const jaConcluiTudo =
    palavrasCruzadas.length > 0 && minhasResolvidasIds.length >= palavrasCruzadas.length;

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative">
      <style>{`
        @keyframes cruzAcertoPop {
          0% { transform: scale(0.8); box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.75); }
          55% { transform: scale(1.16); box-shadow: 0 0 20px 5px rgba(52, 211, 153, 0.55); }
          100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(52, 211, 153, 0); }
        }
        @keyframes cruzErroShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-5px); }
          40% { transform: translateX(5px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .anim-cruz-acerto {
          animation: cruzAcertoPop 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-cruz-erro {
          animation: cruzErroShake 0.42s ease-in-out;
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
            <Grid className="text-amber-400" /> Palavras Cruzadas
          </h1>

          <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
            <Users size={14} /> {totalParticipantes} / 30 jogadores
          </span>
        </div>

        <div className="text-center text-xs text-slate-400 mb-5">
          Sala: <span className="font-mono text-emerald-300 font-bold">{codigoSala}</span> · Árvore
          gerada automaticamente (quem terminar primeiro vence!)
        </div>

        {avisoLocal && (
          <div className="mb-4 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs rounded-xl px-3.5 py-2.5 text-center">
            {avisoLocal}
          </div>
        )}

        {/* ETAPA 1: ADMIN INSERE AS PALAVRAS E PERGUNTAS NOS 15 CAMPOS DE DIGITAÇÃO */}
        {fase === 'CONFIGURANDO_CRUZADINHA' && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 sm:p-6 space-y-5">
            {souAdmin ? (
              <form onSubmit={lancarCruzadinhaEIniciar} className="space-y-5">
                <div className="text-center space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-amber-300 text-sm font-bold">
                    <Sparkles size={18} /> Insira as palavras e perguntas nos 15 campos abaixo
                  </div>
                  <p className="text-xs text-slate-400 max-w-2xl mx-auto">
                    Preencha de <strong>2 a 15 palavras</strong> com suas respectivas perguntas. O
                    sistema montará automaticamente e aleatoriamente a árvore de cruzadinha
                    (Vertical e Horizontal) e todos começam juntos assim que você lançar!
                  </p>
                </div>

                {/* 15 Campos de Digitação (Palavra + Pergunta/Dica) */}
                <div className="max-h-[430px] overflow-y-auto pr-1 space-y-2.5">
                  {camposAdmin.map((item, idx) => (
                    <div
                      key={item.id}
                      className="bg-slate-800/85 border border-slate-700 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                    >
                      <div className="sm:col-span-1 text-xs font-mono font-bold text-amber-400">
                        #{idx + 1}
                      </div>

                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={item.palavra}
                          onChange={(e) => atualizarCampoAdmin(idx, 'palavra', e.target.value)}
                          placeholder={`Palavra ${idx + 1} (ex: BRASIL)`}
                          className="w-full bg-slate-900 border border-slate-600 focus:border-emerald-400 focus:outline-none rounded-lg px-3 py-2 text-xs sm:text-sm font-mono uppercase text-white placeholder-slate-500"
                        />
                      </div>

                      <div className="sm:col-span-7">
                        <input
                          type="text"
                          value={item.dica}
                          onChange={(e) => atualizarCampoAdmin(idx, 'dica', e.target.value)}
                          placeholder={`Pergunta ou dica da palavra ${idx + 1}...`}
                          className="w-full bg-slate-900 border border-slate-600 focus:border-emerald-400 focus:outline-none rounded-lg px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={limparCamposAdmin}
                    className="bg-slate-700 hover:bg-slate-600 transition text-xs font-semibold px-4 py-3 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eraser size={15} /> Limpar Todos os Campos
                  </button>

                  <button
                    type="submit"
                    disabled={totalParticipantes < 2}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold px-6 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-lg"
                  >
                    <Send size={16} />
                    {totalParticipantes < 2
                      ? 'Aguardando pelo menos 2 jogadores...'
                      : 'Gerar Cruzadinha e Lançar Perguntas!'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="py-7 text-center space-y-2">
                <p className="text-base font-semibold text-amber-300 animate-pulse">
                  Aguardando o Admin preencher e lançar as perguntas da Cruzadinha...
                </p>
                <p className="text-xs text-slate-400">
                  Assim que o Admin lançar, a árvore de cruzadinha será gerada e todos podem
                  começar a responder simultaneamente!
                </p>
              </div>
            )}
          </div>
        )}

        {/* ETAPA 2: ÁRVORE DE CRUZADINHA + PERGUNTAS (H/V) + CLASSIFICAÇÃO (1º AO 30º) */}
        {fase !== 'CONFIGURANDO_CRUZADINHA' && (
          <div className="space-y-5">
            {/* Banner de Vitória quando o 1º jogador conclui a cruzadinha */}
            {vencedorInfo && (
              <div className="bg-slate-900 border-2 border-amber-400/75 rounded-2xl p-4 text-center space-y-2 shadow-[0_0_25px_rgba(251,191,36,0.2)]">
                <div className="flex items-center justify-center gap-2 text-base sm:text-lg font-extrabold text-amber-300">
                  <Trophy size={24} className="text-amber-400 shrink-0 animate-bounce" />
                  <span>
                    {vencedorInfo.nome} completou a cruzadinha primeiro e venceu a rodada! (
                    {formatarTempo(vencedorInfo.tempoMs)})
                  </span>
                </div>
                {souAdmin && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={novaRodada}
                      className="bg-emerald-600 hover:bg-emerald-500 transition font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw size={16} /> Nova Rodada (Novas Perguntas)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Feedback animado de acerto ou erro */}
            {animAcerto && (
              <div
                key={animAcerto.key}
                className="anim-cruz-acerto bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                <span>
                  {animAcerto.texto} ({minhasResolvidasIds.length} / {palavrasCruzadas.length})
                </span>
              </div>
            )}

            {animErro && (
              <div
                key={animErro.key}
                className="anim-cruz-erro bg-rose-500/20 border border-rose-400/60 text-rose-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center flex items-center justify-center gap-2"
              >
                <XCircle size={18} className="text-rose-400 shrink-0" />
                <span>{animErro.texto}</span>
              </div>
            )}

            {/* Layout Principal */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* COLUNA ESQUERDA: ÁRVORE DE CRUZADINHA + CAMPO DE RESPOSTA */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-3">
                    <span>Clique em uma casa ou pergunta para responder</span>
                    <span className="font-semibold text-emerald-300">
                      Resolvidas: {minhasResolvidasIds.length} / {palavrasCruzadas.length}
                    </span>
                  </div>

                  {/* Grade da árvore de cruzadinha */}
                  <div className="overflow-x-auto pb-2">
                    <div
                      className="grid gap-1 mx-auto w-fit"
                      style={{
                        gridTemplateColumns: `repeat(${grade[0]?.length || 1}, minmax(0, 1fr))`,
                      }}
                    >
                      {grade.map((linha, l) =>
                        linha.map((celula, c) => {
                          const chave = `${l},${c}`;
                          if (!celula) {
                            return (
                              <div
                                key={chave}
                                className="w-7 h-7 sm:w-9 sm:h-9 rounded-md bg-slate-950/50"
                              />
                            );
                          }

                          const revelada = celulasReveladasSet.has(chave);
                          const ativa = celulasAtivasSet.has(chave);
                          const isAnimAcerto = animAcerto?.celulasKeys?.has(chave);
                          const isAnimErro = animErro?.celulasKeys?.has(chave);

                          return (
                            <button
                              key={chave}
                              type="button"
                              onClick={() => clicarCelulaGrade(l, c)}
                              className={`relative w-7 h-7 sm:w-9 sm:h-9 rounded-md font-mono font-extrabold text-xs sm:text-sm flex items-center justify-center border transition cursor-pointer select-none ${
                                isAnimErro
                                  ? 'anim-cruz-erro bg-rose-500/40 border-rose-400 text-rose-100'
                                  : isAnimAcerto
                                  ? 'anim-cruz-acerto bg-emerald-400/50 border-emerald-200 text-white'
                                  : ativa
                                  ? 'bg-amber-500/30 border-amber-400 text-amber-100 ring-1 ring-amber-400 scale-[1.03]'
                                  : revelada
                                  ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200'
                                  : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-400'
                              }`}
                            >
                              {celula.numero && (
                                <span className="absolute top-0.5 left-1 text-[9px] leading-none font-bold text-amber-300">
                                  {celula.numero}
                                </span>
                              )}
                              <span>{revelada ? celula.letra : ''}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* Painel da Pergunta Selecionada + Campo de Resposta */}
                {palavraAtiva && !jaConcluiTudo && (
                  <form
                    onSubmit={verificarRespostaSubmetida}
                    className="bg-slate-900 border border-amber-400/40 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                        <HelpCircle size={15} /> {palavraAtiva.numero}.{' '}
                        {palavraAtiva.direcao === 'H' ? 'Horizontal' : 'Vertical'} (
                        {palavraAtiva.palavra.length} letras)
                      </span>
                      {resolvidasSet.has(palavraAtiva.id) && (
                        <span className="text-[11px] font-semibold text-emerald-400">
                          ✓ Já respondida
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-100 font-medium leading-relaxed">
                      {palavraAtiva.dica}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        ref={inputRespostaRef}
                        type="text"
                        maxLength={palavraAtiva.palavra.length}
                        value={respostaInput}
                        onChange={(e) => setRespostaInput(e.target.value)}
                        disabled={resolvidasSet.has(palavraAtiva.id)}
                        placeholder={`Digite a palavra de ${palavraAtiva.palavra.length} letras...`}
                        className="flex-1 bg-slate-800 border border-slate-600 focus:border-emerald-400 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest text-white placeholder-slate-500 disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={resolvidasSet.has(palavraAtiva.id)}
                        className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Send size={15} /> Confirmar
                      </button>
                    </div>
                  </form>
                )}

                {jaConcluiTudo && (
                  <div className="bg-emerald-950/40 border border-emerald-400/50 rounded-2xl p-4 text-center text-xs sm:text-sm text-emerald-200 font-semibold">
                    Parabéns! Você completou todas as {palavrasCruzadas.length} perguntas da
                    cruzadinha!
                  </div>
                )}
              </div>

              {/* COLUNA DIREITA: PERGUNTAS (HORIZONTAIS / VERTICAIS) + CLASSIFICAÇÃO (1º AO 30º) */}
              <div className="lg:col-span-5 space-y-4">
                {/* Listas de Perguntas Horizontais e Verticais */}
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-4 max-h-80 overflow-y-auto">
                  {horizontais.length > 0 && (
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">
                        Horizontais ({horizontais.length})
                      </h2>
                      <div className="space-y-1.5">
                        {horizontais.map((item) => {
                          const feita = resolvidasSet.has(item.id);
                          const selecionada = palavraAtivaId === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => selecionarPalavra(item.id)}
                              className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
                                selecionada
                                  ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                                  : feita
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 line-through'
                                  : 'bg-slate-800 hover:bg-slate-700/80 border-slate-700 text-slate-200'
                              }`}
                            >
                              <strong className="font-mono text-amber-400 mr-1.5">
                                {item.numero}.
                              </strong>
                              <span>{item.dica}</span>
                              <span className="text-[10px] text-slate-400 ml-1.5">
                                ({item.palavra.length} letras)
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {verticais.length > 0 && (
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">
                        Verticais ({verticais.length})
                      </h2>
                      <div className="space-y-1.5">
                        {verticais.map((item) => {
                          const feita = resolvidasSet.has(item.id);
                          const selecionada = palavraAtivaId === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => selecionarPalavra(item.id)}
                              className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
                                selecionada
                                  ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                                  : feita
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 line-through'
                                  : 'bg-slate-800 hover:bg-slate-700/80 border-slate-700 text-slate-200'
                              }`}
                            >
                              <strong className="font-mono text-amber-400 mr-1.5">
                                {item.numero}.
                              </strong>
                              <span>{item.dica}</span>
                              <span className="text-[10px] text-slate-400 ml-1.5">
                                ({item.palavra.length} letras)
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Tabela de Classificação (1º até 30º conforme jogadores na sala) */}
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Medal size={15} className="text-amber-400" /> Classificação (1º ao{' '}
                      {tabelaClassificacaoCompleta.length}º)
                    </h2>
                    <span className="text-[11px] text-slate-400">Placar Geral</span>
                  </div>

                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-800 text-xs">
                    {tabelaClassificacaoCompleta.map((item) => {
                      const terminou = item.concluiuEmMs !== null;
                      const ehPrimeiro = item.posicao === 1 && terminou;

                      return (
                        <div
                          key={item.id}
                          className={`py-2 px-2 flex items-center justify-between gap-2 ${
                            item.id === socket?.id ? 'bg-slate-800/70 rounded-lg' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center font-mono font-bold text-[11px] shrink-0 ${
                                ehPrimeiro
                                  ? 'bg-amber-400 text-slate-950'
                                  : terminou
                                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                              }`}
                            >
                              {item.posicao}º
                            </span>
                            <div className="truncate">
                              <span className="font-semibold text-slate-200 block truncate">
                                {item.nome} {item.id === socket?.id ? '(Você)' : ''}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {terminou
                                  ? `Concluiu em ${formatarTempo(item.concluiuEmMs)}`
                                  : `${item.resolvidasCount} / ${palavrasCruzadas.length} perguntas`}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-[10px] text-slate-500 block">Vitórias</span>
                            <strong className="text-sm font-mono text-amber-400">
                              {placar[item.nome] || 0}
                            </strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
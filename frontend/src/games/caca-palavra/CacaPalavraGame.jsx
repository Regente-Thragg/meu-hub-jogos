import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Users,
  Search,
  Send,
  CheckCircle2,
  XCircle,
  Sparkles,
  Medal,
  Eraser,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

const LETRAS_ALEATORIAS_BR = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÇÃÉÓ';

const DIRECOES_8 = [
  [0, 1],   // Horizontal direita
  [0, -1],  // Horizontal esquerda
  [1, 0],   // Vertical baixo
  [-1, 0],  // Vertical cima
  [1, 1],   // Diagonal baixo-direita
  [-1, -1], // Diagonal cima-esquerda
  [1, -1],  // Diagonal baixo-esquerda
  [-1, 1],  // Diagonal cima-direita
];

const CORES_PALAVRAS_ENCONTRADAS = [
  'bg-emerald-500/35 border-emerald-400 text-emerald-200',
  'bg-sky-500/35 border-sky-400 text-sky-200',
  'bg-amber-500/35 border-amber-400 text-amber-200',
  'bg-violet-500/35 border-violet-400 text-violet-200',
  'bg-rose-500/35 border-rose-400 text-rose-200',
  'bg-cyan-500/35 border-cyan-400 text-cyan-200',
  'bg-lime-500/35 border-lime-400 text-lime-200',
  'bg-fuchsia-500/35 border-fuchsia-400 text-fuchsia-200',
];

function limparPalavraEntrada(texto) {
  return (texto || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-ZÇÃÕÁÉÍÓÚÂÊÔÀÜ]/g, '');
}

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function gerarTabuleiroCacaPalavras(palavrasValidas) {
  const maiorTamanho = Math.max(...palavrasValidas.map((p) => p.length));
  const tamanho = Math.min(18, Math.max(12, maiorTamanho + 2));
  const grade = Array.from({ length: tamanho }, () => Array(tamanho).fill(null));
  const ordenadas = [...palavrasValidas].sort((a, b) => b.length - a.length);
  const posicoesPalavras = [];

  for (const palavra of ordenadas) {
    let colocada = false;
    const dirsEmbaralhadas = embaralhar(DIRECOES_8);

    // Tentativas aleatórias
    for (let tentativa = 0; tentativa < 350 && !colocada; tentativa++) {
      const [dl, dc] = dirsEmbaralhadas[tentativa % dirsEmbaralhadas.length];
      const l0 = Math.floor(Math.random() * tamanho);
      const c0 = Math.floor(Math.random() * tamanho);
      const lFim = l0 + dl * (palavra.length - 1);
      const cFim = c0 + dc * (palavra.length - 1);

      if (lFim < 0 || lFim >= tamanho || cFim < 0 || cFim >= tamanho) continue;

      let cabe = true;
      const celulas = [];
      for (let i = 0; i < palavra.length; i++) {
        const l = l0 + dl * i;
        const c = c0 + dc * i;
        const atual = grade[l][c];
        if (atual !== null && atual !== palavra[i]) {
          cabe = false;
          break;
        }
        celulas.push({ l, c });
      }

      if (cabe) {
        celulas.forEach(({ l, c }, idx) => {
          grade[l][c] = palavra[idx];
        });
        posicoesPalavras.push({ palavra, celulas });
        colocada = true;
      }
    }

    // Fallback determinístico caso a grade esteja muito cheia
    if (!colocada) {
      outer: for (let l0 = 0; l0 < tamanho; l0++) {
        for (let c0 = 0; c0 < tamanho; c0++) {
          for (const [dl, dc] of dirsEmbaralhadas) {
            const lFim = l0 + dl * (palavra.length - 1);
            const cFim = c0 + dc * (palavra.length - 1);
            if (lFim < 0 || lFim >= tamanho || cFim < 0 || cFim >= tamanho) continue;

            let cabe = true;
            const celulas = [];
            for (let i = 0; i < palavra.length; i++) {
              const l = l0 + dl * i;
              const c = c0 + dc * i;
              const atual = grade[l][c];
              if (atual !== null && atual !== palavra[i]) {
                cabe = false;
                break;
              }
              celulas.push({ l, c });
            }

            if (cabe) {
              celulas.forEach(({ l, c }, idx) => {
                grade[l][c] = palavra[idx];
              });
              posicoesPalavras.push({ palavra, celulas });
              colocada = true;
              break outer;
            }
          }
        }
      }
    }
  }

  // Preenche espaços vazios com letras aleatórias
  for (let l = 0; l < tamanho; l++) {
    for (let c = 0; c < tamanho; c++) {
      if (grade[l][c] === null) {
        const idx = Math.floor(Math.random() * LETRAS_ALEATORIAS_BR.length);
        grade[l][c] = LETRAS_ALEATORIAS_BR[idx];
      }
    }
  }

  return { grade, posicoesPalavras };
}

// Calcula a linha reta (horizontal, vertical ou diagonal) entre duas células
function calcularLinhaCelulas(inicio, fim) {
  if (!inicio || !fim) return [];
  const dl = fim.l - inicio.l;
  const dc = fim.c - inicio.c;

  if (dl === 0 && dc === 0) return [{ l: inicio.l, c: inicio.c }];

  const absL = Math.abs(dl);
  const absC = Math.abs(dc);
  if (dl !== 0 && dc !== 0 && absL !== absC) {
    return [{ l: inicio.l, c: inicio.c }];
  }

  const passos = Math.max(absL, absC);
  const stepL = dl === 0 ? 0 : dl / absL;
  const stepC = dc === 0 ? 0 : dc / absC;

  const caminho = [];
  for (let i = 0; i <= passos; i++) {
    caminho.push({
      l: inicio.l + stepL * i,
      c: inicio.c + stepC * i,
    });
  }
  return caminho;
}

function formatarTempo(ms) {
  if (!ms || ms < 0) return '0s';
  const totalSeg = Math.floor(ms / 1000);
  const min = Math.floor(totalSeg / 60);
  const seg = totalSeg % 60;
  return min > 0 ? `${min}m ${String(seg).padStart(2, '0')}s` : `${seg}s`;
}

export default function CacaPalavraGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('CONFIGURANDO_PALAVRAS'); // 'CONFIGURANDO_PALAVRAS' | 'JOGANDO' | 'FINALIZADO'
  const [jogadores, setJogadores] = useState([]); // [{ id, nome }]
  const [palavrasAlvo, setPalavrasAlvo] = useState([]); // ['CASA', 'GATO', ...]
  const [grade, setGrade] = useState([]); // matriz de letras
  const [posicoesPalavras, setPosicoesPalavras] = useState([]); // [{ palavra, celulas }]
  const [inicioRodadaTs, setInicioRodadaTs] = useState(null);
  const [progressoJogadores, setProgressoJogadores] = useState({}); // { [id]: { nome, encontradas: [], concluiuEmMs: number | null } }
  const [classificacao, setClassificacao] = useState([]); // [{ pos, id, nome, encontradasCount, totalPalavras, tempoMs }]
  const [vencedorInfo, setVencedorInfo] = useState(null); // { id, nome, tempoMs }
  const [placar, setPlacar] = useState({}); // { [nome]: vitorias }
  const [mudo, setMudo] = useState(() => estaMudo());

  // 8 campos de digitação do Admin
  const [camposAdmin, setCamposAdmin] = useState(Array(8).fill(''));
  const [avisoLocal, setAvisoLocal] = useState('');

  // Seleção local do jogador no tabuleiro
  const [minhasEncontradas, setMinhasEncontradas] = useState([]); // [{ palavra, celulas, corIndex }]
  const [celulaAncora, setCelulaAncora] = useState(null); // { l, c }
  const [celulaHover, setCelulaHover] = useState(null); // { l, c }
  const arrastandoRef = useRef(false);
  const ultimoComprimentoArrasteRef = useRef(0);
  const vencedorAnteriorIdRef = useRef(null);

  // Animações intuitivas de acerto e erro
  const [animAcerto, setAnimAcerto] = useState(null); // { palavra, celulasKeys: Set, key }
  const [animErro, setAnimErro] = useState(null); // { texto, celulasKeys: Set, key }

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;

  // Trilha sonora própria do Caça-Palavras
  useEffect(() => {
    iniciarTrilha('caca-palavra');
    return () => pararTrilha();
  }, []);

  // Som quando alguém fecha o 1º lugar na rodada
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
      iniciarTrilha('caca-palavra');
      tocarSom('clique');
    }
  };

  const aplicarEstado = (dados) => {
    if (!dados) return;
    if (dados.fase) {
      setFase((faseAnterior) => {
        if (dados.fase === 'CONFIGURANDO_PALAVRAS' && faseAnterior !== 'CONFIGURANDO_PALAVRAS') {
          setMinhasEncontradas([]);
          setCelulaAncora(null);
          setCelulaHover(null);
        } else if (dados.fase === 'JOGANDO' && faseAnterior === 'CONFIGURANDO_PALAVRAS') {
          tocarSom('inicio-partida');
        }
        return dados.fase;
      });
    }
    if (Array.isArray(dados.jogadores)) setJogadores(dados.jogadores);
    if (Array.isArray(dados.palavrasAlvo)) setPalavrasAlvo(dados.palavrasAlvo);
    if (Array.isArray(dados.grade)) setGrade(dados.grade);
    if (Array.isArray(dados.posicoesPalavras)) setPosicoesPalavras(dados.posicoesPalavras);
    if (dados.inicioRodadaTs !== undefined) setInicioRodadaTs(dados.inicioRodadaTs);
    if (dados.progressoJogadores) {
      setProgressoJogadores(dados.progressoJogadores);
      // Restaura as palavras já encontradas pelo próprio jogador em caso de reconexão
      const meuProg = dados.progressoJogadores[socket?.id];
      if (meuProg && Array.isArray(meuProg.encontradas) && Array.isArray(dados.posicoesPalavras)) {
        setMinhasEncontradas((atual) => {
          if (atual.length >= meuProg.encontradas.length) return atual;
          return meuProg.encontradas.map((pal, idx) => {
            const pos = dados.posicoesPalavras.find((p) => p.palavra === pal);
            return {
              palavra: pal,
              celulas: pos ? pos.celulas : [],
              corIndex: idx % CORES_PALAVRAS_ENCONTRADAS.length,
            };
          });
        });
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
    socket.on('estado-caca-palavra', aoSincronizar);

    socket.emit('sincronizar-caca-palavra', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-caca-palavra', aoSincronizar);
    };
  }, [socket, codigoSala]);

  // Encerra arraste mesmo se soltar o mouse/dedo fora da grade
  useEffect(() => {
    const aoSoltarGlobal = () => {
      if (arrastandoRef.current && celulaAncora && celulaHover) {
        if (celulaAncora.l !== celulaHover.l || celulaAncora.c !== celulaHover.c) {
          finalizarSelecao(celulaAncora, celulaHover);
        }
      }
      arrastandoRef.current = false;
      ultimoComprimentoArrasteRef.current = 0;
    };
    window.addEventListener('pointerup', aoSoltarGlobal);
    return () => window.removeEventListener('pointerup', aoSoltarGlobal);
  });

  const atualizarCampoAdmin = (index, valor) => {
    setCamposAdmin((prev) => {
      const copia = [...prev];
      copia[index] = valor;
      return copia;
    });
  };

  const limparCamposAdmin = () => {
    tocarSom('clique');
    setCamposAdmin(Array(8).fill(''));
    setAvisoLocal('');
  };

  const lancarPalavrasEIniciar = (e) => {
    e.preventDefault();
    if (!souAdmin) return;

    const totalNaSala = Math.max(totalJogadores, jogadores.length);
    if (totalNaSala < 2) {
      tocarSom('erro');
      setAvisoLocal('São necessários pelo menos 2 jogadores na sala para iniciar.');
      return;
    }

    const limpas = camposAdmin
      .map(limparPalavraEntrada)
      .filter((p) => p.length >= 2);

    const unicas = [...new Set(limpas)];

    if (unicas.length < 2) {
      tocarSom('erro');
      setAvisoLocal('Preencha pelo menos 2 palavras válidas (mínimo 2 letras cada) nos campos acima.');
      return;
    }

    const { grade: novaGrade, posicoesPalavras: novasPosicoes } =
      gerarTabuleiroCacaPalavras(unicas);

    setMinhasEncontradas([]);
    setCelulaAncora(null);
    setCelulaHover(null);
    setAvisoLocal('');

    socket?.emit('iniciar-caca-palavra', {
      codigoSala,
      palavrasAlvo: unicas,
      grade: novaGrade,
      posicoesPalavras: novasPosicoes,
    });
  };

  const dispararAnimacaoAcerto = (palavra, celulas) => {
    const stamp = Date.now() + Math.random();
    const keys = new Set(celulas.map(({ l, c }) => `${l},${c}`));
    setAnimAcerto({ palavra, celulasKeys: keys, key: stamp });
    setTimeout(() => setAnimAcerto(null), 950);
  };

  const dispararAnimacaoErro = (texto, celulas) => {
    const stamp = Date.now() + Math.random();
    const keys = new Set(celulas.map(({ l, c }) => `${l},${c}`));
    setAnimErro({ texto, celulasKeys: keys, key: stamp });
    setTimeout(() => setAnimErro(null), 850);
  };

  const finalizarSelecao = (inicio, fim) => {
    if (fase === 'CONFIGURANDO_PALAVRAS') return;
    if (!inicio || !fim) return;

    const jaConcluiTudo =
      palavrasAlvo.length > 0 && minhasEncontradas.length >= palavrasAlvo.length;
    if (jaConcluiTudo) return;

    const caminho = calcularLinhaCelulas(inicio, fim);
    setCelulaAncora(null);
    setCelulaHover(null);

    if (caminho.length < 2) return;

    const textoDireto = caminho.map(({ l, c }) => grade[l]?.[c] || '').join('');
    const textoInvertido = [...textoDireto].reverse().join('');

    const jaEncontradasSet = new Set(minhasEncontradas.map((item) => item.palavra));

    const palavraCorrespondente = palavrasAlvo.find(
      (alvo) =>
        !jaEncontradasSet.has(alvo) && (alvo === textoDireto || alvo === textoInvertido)
    );

    if (palavraCorrespondente) {
      const novoIndiceCor = minhasEncontradas.length % CORES_PALAVRAS_ENCONTRADAS.length;
      const novasEncontradas = [
        ...minhasEncontradas,
        {
          palavra: palavraCorrespondente,
          celulas: caminho,
          corIndex: novoIndiceCor,
        },
      ];

      setMinhasEncontradas(novasEncontradas);
      dispararAnimacaoAcerto(palavraCorrespondente, caminho);

      if (novasEncontradas.length === palavrasAlvo.length) {
        tocarSom('vitoria');
      } else {
        tocarSom('acerto', { combo: novasEncontradas.length });
      }

      const tempoDecorrido = inicioRodadaTs ? Math.max(500, Date.now() - inicioRodadaTs) : 1000;

      socket?.emit('progresso-caca-palavra', {
        codigoSala,
        palavra: palavraCorrespondente,
        encontradas: novasEncontradas.map((e) => e.palavra),
        tempoMs: tempoDecorrido,
      });
    } else {
      tocarSom('erro');
      const jaTinhaSidoEncontrada = palavrasAlvo.find(
        (alvo) =>
          jaEncontradasSet.has(alvo) && (alvo === textoDireto || alvo === textoInvertido)
      );

      dispararAnimacaoErro(
        jaTinhaSidoEncontrada
          ? `Você já encontrou "${jaTinhaSidoEncontrada}"!`
          : `"${textoDireto}" não está na lista!`,
        caminho
      );
    }
  };

  const aoPressionarCelula = (l, c) => {
    if (fase === 'CONFIGURANDO_PALAVRAS') return;
    const jaConcluiTudo =
      palavrasAlvo.length > 0 && minhasEncontradas.length >= palavrasAlvo.length;
    if (jaConcluiTudo) return;

    // Suporta dois cliques (clica no início, depois clica no fim)
    if (celulaAncora && !arrastandoRef.current) {
      if (celulaAncora.l === l && celulaAncora.c === c) {
        tocarSom('clique');
        setCelulaAncora(null);
        setCelulaHover(null);
        return;
      }
      finalizarSelecao(celulaAncora, { l, c });
      return;
    }

    arrastandoRef.current = true;
    ultimoComprimentoArrasteRef.current = 1;
    tocarSom('selecionar', { tom: 1 });
    setCelulaAncora({ l, c });
    setCelulaHover({ l, c });
  };

  const aoEntrarCelula = (l, c) => {
    if (arrastandoRef.current && celulaAncora) {
      setCelulaHover({ l, c });
      const linha = calcularLinhaCelulas(celulaAncora, { l, c });
      if (linha.length > 1 && linha.length !== ultimoComprimentoArrasteRef.current) {
        ultimoComprimentoArrasteRef.current = linha.length;
        tocarSom('selecionar', { tom: Math.min(12, linha.length) });
      }
    } else if (celulaAncora) {
      setCelulaHover({ l, c });
    }
  };

  const novaRodada = () => {
    if (!souAdmin) return;
    tocarSom('troca-papel');
    socket?.emit('nova-rodada-caca-palavra', { codigoSala });
  };

  // Mapa rápido de células destacadas por palavras já encontradas
  const mapaCelulasEncontradas = useMemo(() => {
    const mapa = new Map();
    minhasEncontradas.forEach((item) => {
      item.celulas.forEach(({ l, c }) => {
        mapa.set(`${l},${c}`, CORES_PALAVRAS_ENCONTRADAS[item.corIndex]);
      });
    });
    return mapa;
  }, [minhasEncontradas]);

  // Pré-visualização da seleção atual
  const selecaoAtualSet = useMemo(() => {
    if (!celulaAncora) return new Set();
    const destino = celulaHover || celulaAncora;
    const linha = calcularLinhaCelulas(celulaAncora, destino);
    return new Set(linha.map(({ l, c }) => `${l},${c}`));
  }, [celulaAncora, celulaHover]);

  // Monta a tabela de classificação completa (1º ao Nº até 30 jogadores)
  const tabelaClassificacaoCompleta = useMemo(() => {
    const listaBase = jogadores.length > 0 ? jogadores : [];
    const combinada = listaBase.map((j) => {
      const prog = progressoJogadores[j.id] || {
        nome: j.nome,
        encontradas: [],
        concluiuEmMs: null,
      };
      const itemClassif = classificacao.find((c) => c.id === j.id);
      return {
        id: j.id,
        nome: j.nome,
        encontradasCount: prog.encontradas?.length || 0,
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
      return b.encontradasCount - a.encontradasCount;
    });

    return combinada.map((item, idx) => ({
      ...item,
      posicao: item.ordemChegada ?? idx + 1,
    }));
  }, [jogadores, progressoJogadores, classificacao]);

  const totalParticipantes = Math.max(totalJogadores, jogadores.length);
  const palavrasEncontradasSet = useMemo(
    () => new Set(minhasEncontradas.map((e) => e.palavra)),
    [minhasEncontradas]
  );

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative">
      <style>{`
        @keyframes cacaAcertoPop {
          0% { transform: scale(0.8); box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.75); }
          55% { transform: scale(1.16); box-shadow: 0 0 20px 5px rgba(52, 211, 153, 0.55); }
          100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(52, 211, 153, 0); }
        }
        @keyframes cacaErroShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-5px); }
          40% { transform: translateX(5px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .anim-caca-acerto {
          animation: cacaAcertoPop 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-caca-erro {
          animation: cacaErroShake 0.42s ease-in-out;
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
        {mudo ? <VolumeX size={16} className="text-rose-400" /> : <Volume2 size={16} className="text-emerald-400" />}
        <span className="hidden sm:inline">{mudo ? 'Mudo' : 'Som'}</span>
      </button>

      <div className="bg-slate-800 p-5 sm:p-7 rounded-2xl shadow-2xl max-w-5xl w-full border border-slate-700 mt-8 sm:mt-4">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-400 flex items-center gap-2">
            <Search className="text-amber-400" /> Caça-Palavras
          </h1>

          <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
            <Users size={14} /> {totalParticipantes} / 30 jogadores
          </span>
        </div>

        <div className="text-center text-xs text-slate-400 mb-5">
          Sala: <span className="font-mono text-emerald-300 font-bold">{codigoSala}</span> ·
          Corrida simultânea (quem terminar primeiro vence!)
        </div>

        {avisoLocal && (
          <div className="mb-4 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs rounded-xl px-3.5 py-2.5 text-center">
            {avisoLocal}
          </div>
        )}

        {/* ETAPA 1: ADMIN INSERE AS PALAVRAS NOS 8 CAMPOS DE DIGITAÇÃO */}
        {fase === 'CONFIGURANDO_PALAVRAS' && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-5">
            {souAdmin ? (
              <form onSubmit={lancarPalavrasEIniciar} className="space-y-5">
                <div className="text-center space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-amber-300 text-sm font-bold">
                    <Sparkles size={18} /> Insira as palavras nos 8 campos abaixo
                  </div>
                  <p className="text-xs text-slate-400 max-w-xl mx-auto">
                    Como <strong>Admin</strong>, você define as palavras da rodada. Assim que você
                    lançar, o tabuleiro será gerado e <strong>todos os jogadores</strong> podem
                    começar ao mesmo tempo!
                  </p>
                </div>

                {/* 8 Campos de Digitação */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {camposAdmin.map((valor, idx) => (
                    <div key={idx} className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400 block">
                        Palavra {idx + 1}
                      </label>
                      <input
                        type="text"
                        value={valor}
                        onChange={(e) => atualizarCampoAdmin(idx, e.target.value)}
                        placeholder={`Ex: PALAVRA ${idx + 1}`}
                        className="w-full bg-slate-800 border border-slate-600 focus:border-emerald-400 focus:outline-none rounded-xl px-3 py-2.5 text-sm font-mono uppercase text-white placeholder-slate-500"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={limparCamposAdmin}
                    className="bg-slate-700 hover:bg-slate-600 transition text-xs font-semibold px-4 py-3 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eraser size={15} /> Limpar Campos
                  </button>

                  <button
                    type="submit"
                    disabled={totalParticipantes < 2}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold px-6 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-lg"
                  >
                    <Send size={16} />
                    {totalParticipantes < 2
                      ? 'Aguardando pelo menos 2 jogadores...'
                      : 'Lançar Palavras e Iniciar!'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="py-6 text-center space-y-2">
                <p className="text-base font-semibold text-amber-300 animate-pulse">
                  Aguardando o Admin digitar e lançar as 8 palavras da rodada...
                </p>
                <p className="text-xs text-slate-400">
                  Não há ordem de turno: assim que as palavras forem lançadas, você já pode
                  começar a caçar!
                </p>
              </div>
            )}
          </div>
        )}

        {/* ETAPA 2 E 3: TABULEIRO + LISTA DE PALAVRAS + CLASSIFICAÇÃO (1º AO 30º) */}
        {fase !== 'CONFIGURANDO_PALAVRAS' && (
          <div className="space-y-5">
            {/* Banner de Vitória quando o 1º jogador termina */}
            {vencedorInfo && (
              <div className="bg-slate-900 border-2 border-amber-400/75 rounded-2xl p-4 text-center space-y-2 shadow-[0_0_25px_rgba(251,191,36,0.2)]">
                <div className="flex items-center justify-center gap-2 text-base sm:text-lg font-extrabold text-amber-300">
                  <Trophy size={24} className="text-amber-400 shrink-0 animate-bounce" />
                  <span>
                    {vencedorInfo.nome} terminou primeiro e venceu a rodada! (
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
                      <RotateCcw size={16} /> Nova Rodada (Novas 8 Palavras)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Feedback animado de acerto ou erro */}
            {animAcerto && (
              <div
                key={animAcerto.key}
                className="anim-caca-acerto bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                <span>
                  Você encontrou <strong>"{animAcerto.palavra}"</strong>! ({minhasEncontradas.length}{' '}
                  / {palavrasAlvo.length})
                </span>
              </div>
            )}

            {animErro && (
              <div
                key={animErro.key}
                className="anim-caca-erro bg-rose-500/20 border border-rose-400/60 text-rose-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center flex items-center justify-center gap-2"
              >
                <XCircle size={18} className="text-rose-400 shrink-0" />
                <span>{animErro.texto}</span>
              </div>
            )}

            {/* Layout principal: Grade à esquerda + Palavras & Classificação à direita */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* GRADE DO CAÇA-PALAVRAS */}
              <div className="lg:col-span-7 bg-slate-900 border border-slate-700 rounded-2xl p-3 sm:p-4 select-none">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2.5">
                  <span>Arraste ou clique no início e fim da palavra</span>
                  <span className="font-semibold text-emerald-300">
                    Encontradas: {minhasEncontradas.length} / {palavrasAlvo.length}
                  </span>
                </div>

                <div
                  className="grid gap-1 mx-auto touch-none"
                  style={{
                    gridTemplateColumns: `repeat(${grade.length || 12}, minmax(0, 1fr))`,
                  }}
                >
                  {grade.map((linha, l) =>
                    linha.map((letra, c) => {
                      const chave = `${l},${c}`;
                      const corEncontrada = mapaCelulasEncontradas.get(chave);
                      const estaSelecionada = selecaoAtualSet.has(chave);
                      const isAnimAcerto = animAcerto?.celulasKeys?.has(chave);
                      const isAnimErro = animErro?.celulasKeys?.has(chave);

                      return (
                        <button
                          key={chave}
                          type="button"
                          onPointerDown={() => aoPressionarCelula(l, c)}
                          onPointerEnter={() => aoEntrarCelula(l, c)}
                          className={`aspect-square rounded-md font-mono font-extrabold text-xs sm:text-sm flex items-center justify-center border transition select-none cursor-pointer ${
                            isAnimErro
                              ? 'anim-caca-erro bg-rose-500/40 border-rose-400 text-rose-100'
                              : isAnimAcerto
                              ? 'anim-caca-acerto bg-emerald-400/50 border-emerald-200 text-white'
                              : estaSelecionada
                              ? 'bg-amber-400/40 border-amber-300 text-amber-100 scale-105'
                              : corEncontrada
                              ? corEncontrada
                              : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                          }`}
                        >
                          {letra}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* COLUNA DIREITA: LISTA DE PALAVRAS + CLASSIFICAÇÃO (1º AO 30º) + PLACAR */}
              <div className="lg:col-span-5 space-y-4">
                {/* Palavras da rodada */}
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2.5">
                    Palavras para Encontrar ({minhasEncontradas.length}/{palavrasAlvo.length})
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {palavrasAlvo.map((palavra) => {
                      const achou = palavrasEncontradasSet.has(palavra);
                      return (
                        <span
                          key={palavra}
                          className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold border transition duration-300 ${
                            achou
                              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300 line-through scale-95'
                              : 'bg-slate-800 border-slate-700 text-slate-200'
                          }`}
                        >
                          {palavra}
                        </span>
                      );
                    })}
                  </div>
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

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-800 text-xs">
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
                                  : `${item.encontradasCount} / ${palavrasAlvo.length} palavras`}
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
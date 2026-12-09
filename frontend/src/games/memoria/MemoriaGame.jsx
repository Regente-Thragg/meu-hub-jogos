import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Users,
  Sparkles,
  CheckCircle2,
  XCircle,
  Medal,
  Shuffle,
  Eraser,
  Play,
  HelpCircle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

const EMOJIS_ANIMAIS = [
  '🐶', '🐱', '🦁', '🐯', '🐼', '🦊', '🐸', '🐵', '🦄', '🐢',
  '🐬', '🦉', '🦋', '🐝', '🐙', '🐧', '🐨', '🐰', '🐘', '🦒',
];

const EMOJIS_FRUTAS = [
  '🍎', '🍌', '🍓', '🍇', '🍉', '🍍', '🍑', '🍒', '🥝', '🥭',
  '🍊', '🍋', '🥥', '🍐', '🫐', '🍈', '🍏', '🥑', '🍅', '🌽',
];

const TOTAL_CARTAS = 18;
const TOTAL_PARES = TOTAL_CARTAS / 2; // 9 pares = 18 cartas

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function construirBaralho18Cartas(paresSelecionados) {
  const cartasBrutas = [];
  paresSelecionados.forEach((item, idx) => {
    const parId = `par-${idx + 1}`;
    cartasBrutas.push({
      id: `${parId}-a`,
      parId,
      emoji: item.emoji,
      categoria: item.categoria,
      encontradaPorId: null,
      encontradaPorNome: null,
    });
    cartasBrutas.push({
      id: `${parId}-b`,
      parId,
      emoji: item.emoji,
      categoria: item.categoria,
      encontradaPorId: null,
      encontradaPorNome: null,
    });
  });
  return embaralhar(cartasBrutas);
}

export default function MemoriaGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('CONFIGURANDO_CARTAS'); // 'CONFIGURANDO_CARTAS' | 'JOGANDO' | 'FINALIZADO'
  const [jogadores, setJogadores] = useState([]); // [{ id, nome }] na ordem de entrada na sala
  const [numeroPartida, setNumeroPartida] = useState(1);
  const [cartas, setCartas] = useState([]); // 18 cartas embaralhadas
  const [cartasViradasIds, setCartasViradasIds] = useState([]); // até 2 ids temporariamente virados
  const [bloqueadoVirada, setBloqueadoVirada] = useState(false);
  const [turnoIndex, setTurnoIndex] = useState(0);
  const [paresPorJogador, setParesPorJogador] = useState({}); // { [id]: { nome, pares: number, ultimaConquistaTs: number } }
  const [vencedorInfo, setVencedorInfo] = useState(null); // { id, nome, pares }
  const [placar, setPlacar] = useState({}); // { [nome]: vitorias }
  const [mudo, setMudo] = useState(() => estaMudo());

  // Seleção das 18 cartas (9 pares de emojis de animais e frutas) feita pelo Admin
  const [paresEscolhidosAdmin, setParesEscolhidosAdmin] = useState([]); // [{ emoji, categoria }] até 9 itens (= 18 cartas)
  const [abaEmoji, setAbaEmoji] = useState('animais'); // 'animais' | 'frutas'
  const [avisoLocal, setAvisoLocal] = useState('');

  // Animações intuitivas de acerto e erro
  const [animAcerto, setAnimAcerto] = useState(null); // { texto, cartasIds: Set, key }
  const [animErro, setAnimErro] = useState(null); // { texto, cartasIds: Set, key }
  const timerDesvirarRef = useRef(null);
  const participantesAnterioresRef = useRef(0);

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;
  const jogadorDaVez = jogadores[turnoIndex] || null;
  const meuTurno =
    fase === 'JOGANDO' &&
    !bloqueadoVirada &&
    jogadores.length >= 2 &&
    jogadorDaVez?.id === socket?.id;

  const totalParticipantes = Math.max(totalJogadores, jogadores.length);

  // Quem tem direito de disparar a nova rodada (1ª partida: Admin; 2ª em diante: ordem de entrada)
  const indiceResponsavelIniciar =
    jogadores.length > 0 ? (numeroPartida - 1) % jogadores.length : 0;
  const responsavelIniciar = jogadores[indiceResponsavelIniciar] || null;
  const possoIniciarNovaRodada =
    numeroPartida === 1
      ? souAdmin
      : responsavelIniciar?.id === socket?.id || souAdmin;

  // Trilha sonora própria do Jogo da Memória
  useEffect(() => {
    iniciarTrilha('memoria');
    return () => pararTrilha();
  }, []);

  // Som discreto quando um novo jogador entra na sala
  useEffect(() => {
    if (
      participantesAnterioresRef.current > 0 &&
      totalParticipantes > participantesAnterioresRef.current
    ) {
      tocarSom('entrada');
    }
    participantesAnterioresRef.current = totalParticipantes;
  }, [totalParticipantes]);

  const handleAlternarSom = () => {
    const novoEstadoMudo = alternarMudo();
    setMudo(novoEstadoMudo);
    if (!novoEstadoMudo) {
      iniciarTrilha('memoria');
      tocarSom('clique');
    }
  };

  const dispararAnimacao = (evento) => {
    if (!evento) return;
    const stamp = Date.now() + Math.random();
    const idsSet = new Set(evento.cartasIds || []);
    if (evento.tipo === 'acerto') {
      setAnimAcerto({
        texto: evento.texto || 'Par encontrado!',
        cartasIds: idsSet,
        key: stamp,
      });
      setTimeout(() => setAnimAcerto(null), 950);
    } else if (evento.tipo === 'erro') {
      setAnimErro({
        texto: evento.texto || 'Cartas diferentes! Virando novamente...',
        cartasIds: idsSet,
        key: stamp,
      });
      setTimeout(() => setAnimErro(null), 1250);
    }
  };

  const aplicarEstado = (dados, comAnimacao = false) => {
    if (!dados) return;

    if (dados.fase) {
      setFase((faseAnterior) => {
        if (comAnimacao && dados.fase !== faseAnterior) {
          if (dados.fase === 'JOGANDO' && faseAnterior === 'CONFIGURANDO_CARTAS') {
            tocarSom('inicio-partida');
          } else if (dados.fase === 'FINALIZADO' && dados.vencedorInfo) {
            tocarSom(dados.vencedorInfo.id === socket?.id ? 'vitoria' : 'derrota');
          }
        }
        return dados.fase;
      });
    }

    if (Array.isArray(dados.jogadores)) setJogadores(dados.jogadores);
    if (typeof dados.numeroPartida === 'number') setNumeroPartida(dados.numeroPartida);
    if (Array.isArray(dados.cartas)) setCartas(dados.cartas);
    if (Array.isArray(dados.cartasViradasIds)) setCartasViradasIds(dados.cartasViradasIds);
    if (typeof dados.bloqueadoVirada === 'boolean') setBloqueadoVirada(dados.bloqueadoVirada);
    if (typeof dados.turnoIndex === 'number') setTurnoIndex(dados.turnoIndex);
    if (dados.paresPorJogador) setParesPorJogador(dados.paresPorJogador);
    if (dados.vencedorInfo !== undefined) setVencedorInfo(dados.vencedorInfo);
    if (dados.placar) setPlacar(dados.placar);
    setAvisoLocal('');

    if (comAnimacao) {
      if (dados.somEvento) {
        tocarSom(dados.somEvento, dados.somOpcoes);
      }
      if (dados.ultimaAnimacao) {
        dispararAnimacao(dados.ultimaAnimacao);
      }
    }
  };

  useEffect(() => {
    if (!socket) return;

    const aoAtualizarJogo = (dados) => {
      if (dados?.autorId && dados.autorId === socket.id) return;
      aplicarEstado(dados, true);
    };
    const aoSincronizar = (dados) => aplicarEstado(dados, false);

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-memoria', aoSincronizar);

    socket.emit('sincronizar-memoria', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-memoria', aoSincronizar);
      if (timerDesvirarRef.current) clearTimeout(timerDesvirarRef.current);
    };
  }, [socket, codigoSala]);

  // --- CONTROLES DO ADMIN PARA MONTAR AS 18 CARTAS (9 PARES) ---
  const adicionarParEmoji = (emoji, categoria) => {
    if (!souAdmin) return;
    if (paresEscolhidosAdmin.length >= TOTAL_PARES) {
      tocarSom('erro');
      setAvisoLocal(`As ${TOTAL_CARTAS} cartas (${TOTAL_PARES} pares) já foram preenchidas!`);
      return;
    }
    if (paresEscolhidosAdmin.some((item) => item.emoji === emoji)) {
      tocarSom('erro');
      setAvisoLocal(`O emoji ${emoji} já foi escolhido! Selecione outro animal ou fruta.`);
      return;
    }
    tocarSom('selecionar', { tom: paresEscolhidosAdmin.length + 1 });
    setAvisoLocal('');
    setParesEscolhidosAdmin((prev) => [...prev, { emoji, categoria }]);
  };

  const removerParPorIndice = (idxRemover) => {
    if (!souAdmin) return;
    tocarSom('clique');
    setAvisoLocal('');
    setParesEscolhidosAdmin((prev) => prev.filter((_, idx) => idx !== idxRemover));
  };

  const completarAleatoriamente18Cartas = () => {
    if (!souAdmin) return;
    const usados = new Set(paresEscolhidosAdmin.map((p) => p.emoji));
    const pool = embaralhar([
      ...EMOJIS_ANIMAIS.map((emoji) => ({ emoji, categoria: 'animal' })),
      ...EMOJIS_FRUTAS.map((emoji) => ({ emoji, categoria: 'fruta' })),
    ]).filter((item) => !usados.has(item.emoji));

    const faltam = TOTAL_PARES - paresEscolhidosAdmin.length;
    if (faltam <= 0) return;

    tocarSom('troca-papel');
    setAvisoLocal('');
    setParesEscolhidosAdmin((prev) => [...prev, ...pool.slice(0, faltam)]);
  };

  const limparSelecaoCartas = () => {
    if (!souAdmin) return;
    tocarSom('clique');
    setParesEscolhidosAdmin([]);
    setAvisoLocal('');
  };

  const lancar18CartasEIniciar = () => {
    if (!souAdmin) return;
    const totalNaSala = Math.max(totalJogadores, jogadores.length);
    if (totalNaSala < 2) {
      tocarSom('erro');
      setAvisoLocal('São necessários pelo menos 2 jogadores na sala para iniciar.');
      return;
    }
    if (paresEscolhidosAdmin.length < TOTAL_PARES) {
      tocarSom('erro');
      const cartasAtuais = paresEscolhidosAdmin.length * 2;
      setAvisoLocal(
        `Escolha todos os ${TOTAL_PARES} pares para completar as ${TOTAL_CARTAS} cartas (faltam ${
          TOTAL_CARTAS - cartasAtuais
        } cartas).`
      );
      return;
    }

    const baralho18 = construirBaralho18Cartas(paresEscolhidosAdmin);
    setAvisoLocal('');

    socket?.emit('iniciar-memoria', {
      codigoSala,
      cartas: baralho18,
    });
  };

  // --- LÓGICA DE VIRAR CARTA NA PARTIDA ---
  const clicarCarta = (cartaClicada) => {
    if (!meuTurno) return;
    if (cartaClicada.encontradaPorId) return;
    if (cartasViradasIds.includes(cartaClicada.id)) return;
    if (cartasViradasIds.length >= 2) return;

    const novasViradas = [...cartasViradasIds, cartaClicada.id];

    // 1ª carta virada da jogada
    if (novasViradas.length === 1) {
      const estadoUmaCarta = {
        autorId: socket?.id,
        fase: 'JOGANDO',
        jogadores,
        numeroPartida,
        cartas,
        cartasViradasIds: novasViradas,
        bloqueadoVirada: false,
        turnoIndex,
        paresPorJogador,
        vencedorInfo: null,
        placar,
        somEvento: 'selecionar',
        somOpcoes: { tom: 3 },
        ultimaAnimacao: null,
      };

      aplicarEstado(estadoUmaCarta, true);
      socket?.emit('acao-jogo', { codigoSala, dados: estadoUmaCarta });
      return;
    }

    // 2ª carta virada: verifica se acertou o par ou errou
    const primeiraCarta = cartas.find((c) => c.id === novasViradas[0]);
    const segundaCarta = cartaClicada;
    const jogadorAtual = jogadores[turnoIndex];

    if (primeiraCarta && primeiraCarta.parId === segundaCarta.parId) {
      // ACERTOU O PAR!
      const novasCartas = cartas.map((c) =>
        c.parId === primeiraCarta.parId
          ? {
              ...c,
              encontradaPorId: jogadorAtual.id,
              encontradaPorNome: jogadorAtual.nome,
            }
          : c
      );

      const progAtual = paresPorJogador[jogadorAtual.id] || {
        nome: jogadorAtual.nome,
        pares: 0,
        ultimaConquistaTs: 0,
      };

      const novosParesConquistados = progAtual.pares + 1;

      const novosParesPorJogador = {
        ...paresPorJogador,
        [jogadorAtual.id]: {
          nome: jogadorAtual.nome,
          pares: novosParesConquistados,
          ultimaConquistaTs: Date.now(),
        },
      };

      const todasEncontradas = novasCartas.every((c) => Boolean(c.encontradaPorId));

      if (todasEncontradas) {
        // Calcula o campeão pela maior quantidade de pares (desempate: quem atingiu primeiro)
        const rankingFinal = jogadores
          .map((j) => {
            const p = novosParesPorJogador[j.id] || {
              nome: j.nome,
              pares: 0,
              ultimaConquistaTs: Infinity,
            };
            return {
              id: j.id,
              nome: j.nome,
              pares: p.pares,
              ultimaConquistaTs: p.ultimaConquistaTs || Infinity,
            };
          })
          .sort((a, b) => b.pares - a.pares || a.ultimaConquistaTs - b.ultimaConquistaTs);

        const campeao = rankingFinal[0];
        const novoPlacar = {
          ...placar,
          [campeao.nome]: (placar[campeao.nome] || 0) + 1,
        };

        const estadoFinalizado = {
          autorId: socket?.id,
          fase: 'FINALIZADO',
          jogadores,
          numeroPartida,
          cartas: novasCartas,
          cartasViradasIds: [],
          bloqueadoVirada: false,
          turnoIndex,
          paresPorJogador: novosParesPorJogador,
          vencedorInfo: {
            id: campeao.id,
            nome: campeao.nome,
            pares: campeao.pares,
          },
          placar: novoPlacar,
          ultimaAnimacao: {
            tipo: 'acerto',
            cartasIds: [primeiraCarta.id, segundaCarta.id],
            texto: `${jogadorAtual.nome} encontrou o último par (${segundaCarta.emoji})!`,
          },
        };

        aplicarEstado(estadoFinalizado, true);
        socket?.emit('acao-jogo', { codigoSala, dados: estadoFinalizado });
        return;
      }

      // Continua jogando após acertar o par
      const estadoAcerto = {
        autorId: socket?.id,
        fase: 'JOGANDO',
        jogadores,
        numeroPartida,
        cartas: novasCartas,
        cartasViradasIds: [],
        bloqueadoVirada: false,
        turnoIndex,
        paresPorJogador: novosParesPorJogador,
        vencedorInfo: null,
        placar,
        somEvento: 'acerto',
        somOpcoes: { combo: novosParesConquistados },
        ultimaAnimacao: {
          tipo: 'acerto',
          cartasIds: [primeiraCarta.id, segundaCarta.id],
          texto: `${jogadorAtual.nome} acertou o par ${segundaCarta.emoji} e joga novamente!`,
        },
      };

      aplicarEstado(estadoAcerto, true);
      socket?.emit('acao-jogo', { codigoSala, dados: estadoAcerto });
    } else {
      // ERROU! Exibe as duas cartas com animação e vira novamente para baixo passando a vez
      const estadoErroVisivel = {
        autorId: socket?.id,
        fase: 'JOGANDO',
        jogadores,
        numeroPartida,
        cartas,
        cartasViradasIds: novasViradas,
        bloqueadoVirada: true,
        turnoIndex,
        paresPorJogador,
        vencedorInfo: null,
        placar,
        somEvento: 'erro',
        ultimaAnimacao: {
          tipo: 'erro',
          cartasIds: novasViradas,
          texto: `${jogadorAtual.nome} errou (${primeiraCarta?.emoji} ≠ ${segundaCarta.emoji})! Virando cartas novamente...`,
        },
      };

      aplicarEstado(estadoErroVisivel, true);
      socket?.emit('acao-jogo', { codigoSala, dados: estadoErroVisivel });

      if (timerDesvirarRef.current) clearTimeout(timerDesvirarRef.current);
      timerDesvirarRef.current = setTimeout(() => {
        const proximoTurno = (turnoIndex + 1) % jogadores.length;
        const estadoDesvirado = {
          autorId: socket?.id,
          fase: 'JOGANDO',
          jogadores,
          numeroPartida,
          cartas,
          cartasViradasIds: [],
          bloqueadoVirada: false,
          turnoIndex: proximoTurno,
          paresPorJogador,
          vencedorInfo: null,
          placar,
          somEvento: 'clique',
          ultimaAnimacao: null,
        };

        aplicarEstado(estadoDesvirado, true);
        socket?.emit('acao-jogo', { codigoSala, dados: estadoDesvirado });
      }, 1250);
    }
  };

  const iniciarProximaPartida = () => {
    if (!possoIniciarNovaRodada) return;
    tocarSom('troca-papel');
    socket?.emit('nova-rodada-memoria', { codigoSala });
  };

  // Tabela de classificação (1º ao 4º) conforme jogadores participando na sala
  const tabelaClassificacao = useMemo(() => {
    const lista = jogadores.map((j) => {
      const info = paresPorJogador[j.id] || {
        nome: j.nome,
        pares: 0,
        ultimaConquistaTs: Infinity,
      };
      return {
        id: j.id,
        nome: j.nome,
        pares: info.pares || 0,
        ultimaConquistaTs: info.ultimaConquistaTs || Infinity,
      };
    });

    lista.sort((a, b) => b.pares - a.pares || a.ultimaConquistaTs - b.ultimaConquistaTs);

    return lista.map((item, idx) => ({
      ...item,
      posicao: idx + 1,
    }));
  }, [jogadores, paresPorJogador]);

  const emojisDisponiveisAba = abaEmoji === 'animais' ? EMOJIS_ANIMAIS : EMOJIS_FRUTAS;
  const emojisJaEscolhidosSet = useMemo(
    () => new Set(paresEscolhidosAdmin.map((p) => p.emoji)),
    [paresEscolhidosAdmin]
  );

  // Monta visualização das 18 cartas no configurador do Admin
  const slots18Configuracao = useMemo(() => {
    const lista = [];
    for (let i = 0; i < TOTAL_PARES; i++) {
      const par = paresEscolhidosAdmin[i] || null;
      lista.push({ slotNumero: i * 2 + 1, parIndex: i, par });
      lista.push({ slotNumero: i * 2 + 2, parIndex: i, par });
    }
    return lista;
  }, [paresEscolhidosAdmin]);

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative">
      <style>{`
        @keyframes memoriaAcertoPop {
          0% { transform: scale(0.82); box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.75); }
          55% { transform: scale(1.12); box-shadow: 0 0 20px 5px rgba(52, 211, 153, 0.55); }
          100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(52, 211, 153, 0); }
        }
        @keyframes memoriaErroShake {
          0%, 100% { transform: translateX(0) rotate(0deg); }
          20% { transform: translateX(-6px) rotate(-3deg); }
          40% { transform: translateX(6px) rotate(3deg); }
          60% { transform: translateX(-4px) rotate(-2deg); }
          80% { transform: translateX(4px) rotate(2deg); }
        }
        @keyframes memoriaVirar {
          0% { transform: scaleX(0.25); opacity: 0.5; }
          100% { transform: scaleX(1); opacity: 1; }
        }
        .anim-memoria-acerto {
          animation: memoriaAcertoPop 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-memoria-erro {
          animation: memoriaErroShake 0.48s ease-in-out;
        }
        .anim-memoria-virar {
          animation: memoriaVirar 0.25s ease-out;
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

      <div className="bg-slate-800 p-5 sm:p-7 rounded-2xl shadow-2xl max-w-5xl w-full border border-slate-700 mt-8 sm:mt-4">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-400 flex items-center gap-2">
            <Sparkles className="text-amber-400" /> Jogo da Memória
          </h1>

          <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
            <Users size={14} /> {totalParticipantes} / 4 jogadores
          </span>
        </div>

        <div className="text-center text-xs text-slate-400 mb-5">
          Sala: <span className="font-mono text-emerald-300 font-bold">{codigoSala}</span> · Partida
          #{numeroPartida} · 18 cartas (9 pares de animais e frutas)
        </div>

        {avisoLocal && (
          <div className="mb-4 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs rounded-xl px-3.5 py-2.5 text-center">
            {avisoLocal}
          </div>
        )}

        {/* ETAPA 1: ADMIN ESCOLHE OS EMOJIS DE ANIMAIS E FRUTAS DAS 18 CARTAS */}
        {fase === 'CONFIGURANDO_CARTAS' && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 sm:p-6 space-y-5">
            {souAdmin ? (
              <>
                <div className="text-center space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-amber-300 text-sm font-bold">
                    <Sparkles size={18} /> Monte as 18 cartas (9 pares de Animais e Frutas)
                  </div>
                  <p className="text-xs text-slate-400 max-w-xl mx-auto">
                    Selecione <strong>{TOTAL_PARES} emojis</strong> abaixo (cada emoji gera 2 cartas
                    iguais, totalizando <strong>{TOTAL_CARTAS} cartas</strong>). Na{' '}
                    <strong>1ª partida</strong> você começa jogando; nas próximas, o início segue a
                    ordem de entrada na sala!
                  </p>
                </div>

                {/* Pré-visualização das 18 cartas */}
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5">
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <span className="font-semibold text-emerald-300">
                      Cartas preenchidas: {paresEscolhidosAdmin.length * 2} / {TOTAL_CARTAS} (
                      {paresEscolhidosAdmin.length} / {TOTAL_PARES} pares)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Clique em um par preenchido para remover
                    </span>
                  </div>

                  <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
                    {slots18Configuracao.map((slot) => (
                      <button
                        key={slot.slotNumero}
                        type="button"
                        onClick={() => slot.par && removerParPorIndice(slot.parIndex)}
                        disabled={!slot.par}
                        className={`aspect-square rounded-xl border flex flex-col items-center justify-center transition ${
                          slot.par
                            ? 'bg-slate-900 hover:bg-rose-950/50 border-emerald-500/60 hover:border-rose-400 cursor-pointer'
                            : 'bg-slate-900/50 border-dashed border-slate-700 text-slate-600 cursor-default'
                        }`}
                      >
                        <span className="text-[9px] font-mono text-slate-500">
                          #{slot.slotNumero}
                        </span>
                        <span className="text-xl sm:text-2xl leading-none">
                          {slot.par ? slot.par.emoji : '?'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Seletor de Emojis: Animais e Frutas */}
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        tocarSom('clique');
                        setAbaEmoji('animais');
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        abaEmoji === 'animais'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      🐾 Animais
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        tocarSom('clique');
                        setAbaEmoji('frutas');
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        abaEmoji === 'frutas'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      🍓 Frutas
                    </button>
                  </div>

                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                    {emojisDisponiveisAba.map((emoji) => {
                      const jaUsado = emojisJaEscolhidosSet.has(emoji);
                      const cheio = paresEscolhidosAdmin.length >= TOTAL_PARES;
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => adicionarParEmoji(emoji, abaEmoji)}
                          disabled={jaUsado || cheio}
                          className={`aspect-square rounded-xl text-2xl flex items-center justify-center border transition ${
                            jaUsado
                              ? 'bg-emerald-500/20 border-emerald-400 opacity-50 cursor-not-allowed'
                              : cheio
                              ? 'bg-slate-800/40 border-slate-800 opacity-40 cursor-not-allowed'
                              : 'bg-slate-800 hover:bg-slate-700 border-slate-600 hover:border-emerald-400 cursor-pointer hover:scale-105'
                          }`}
                        >
                          {emoji}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Botões de Ação do Admin */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={limparSelecaoCartas}
                    className="bg-slate-700 hover:bg-slate-600 transition text-xs font-semibold px-4 py-3 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eraser size={15} /> Limpar
                  </button>

                  {paresEscolhidosAdmin.length < TOTAL_PARES && (
                    <button
                      type="button"
                      onClick={completarAleatoriamente18Cartas}
                      className="bg-indigo-600 hover:bg-indigo-500 transition text-xs font-semibold px-4 py-3 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Shuffle size={15} /> Completar 18 Cartas
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={lancar18CartasEIniciar}
                    disabled={
                      totalParticipantes < 2 || paresEscolhidosAdmin.length < TOTAL_PARES
                    }
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold px-6 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-lg"
                  >
                    <Play size={16} />
                    {totalParticipantes < 2
                      ? 'Aguardando pelo menos 2 jogadores...'
                      : 'Embaralhar e Iniciar Partida!'}
                  </button>
                </div>
              </>
            ) : (
              <div className="py-7 text-center space-y-2">
                <p className="text-base font-semibold text-amber-300 animate-pulse">
                  Aguardando o Admin escolher os emojis de animais e frutas das 18 cartas...
                </p>
                <p className="text-xs text-slate-400">
                  Ordem de jogada na sala:{' '}
                  {jogadores.map((j, i) => `${i + 1}º ${j.nome}`).join(' → ')}
                </p>
              </div>
            )}
          </div>
        )}

        {/* ETAPA 2 E 3: TABULEIRO DAS 18 CARTAS + CLASSIFICAÇÃO (1º AO 4º) */}
        {fase !== 'CONFIGURANDO_CARTAS' && (
          <div className="space-y-5">
            {/* Barra de Turno e Ordem dos Jogadores */}
            <div
              className={`bg-slate-900 border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm transition-colors ${
                meuTurno
                  ? 'border-emerald-500/60 shadow-[0_0_15px_rgba(16,185,129,0.12)]'
                  : 'border-slate-700'
              }`}
            >
              <div>
                <span className="text-slate-400 text-[11px] block">Ordem de entrada na sala</span>
                <strong className="text-slate-200 text-xs">
                  {jogadores.map((j, idx) => `${idx + 1}º ${j.nome}`).join(' · ')}
                </strong>
              </div>

              <div className="text-right">
                <span className="text-slate-400 text-[11px] block">Turno atual</span>
                {fase === 'FINALIZADO' ? (
                  <strong className="text-emerald-400">Partida encerrada</strong>
                ) : (
                  <strong className={meuTurno ? 'text-emerald-400' : 'text-amber-300'}>
                    {meuTurno
                      ? 'Sua vez! Vire 2 cartas'
                      : `Vez de ${jogadorDaVez?.nome || 'outro jogador'}`}
                  </strong>
                )}
              </div>
            </div>

            {/* Banner de Vitória e Botão de Nova Partida (seguindo ordem de entrada após a 1ª) */}
            {fase === 'FINALIZADO' && vencedorInfo && (
              <div className="bg-slate-900 border-2 border-amber-400/70 rounded-2xl p-4 text-center space-y-2.5 shadow-[0_0_25px_rgba(16,185,129,0.18)]">
                <div className="flex items-center justify-center gap-2 text-base sm:text-lg font-extrabold text-amber-300">
                  <Trophy size={24} className="text-amber-400 shrink-0 animate-bounce" />
                  <span>
                    {vencedorInfo.nome} venceu a partida com {vencedorInfo.pares}{' '}
                    {vencedorInfo.pares === 1 ? 'par' : 'pares'}!
                  </span>
                </div>

                {possoIniciarNovaRodada ? (
                  <button
                    type="button"
                    onClick={iniciarProximaPartida}
                    className="bg-emerald-600 hover:bg-emerald-500 transition font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw size={16} /> Iniciar Próxima Partida
                  </button>
                ) : (
                  <p className="text-xs text-amber-300 animate-pulse">
                    Aguardando {responsavelIniciar?.nome || 'o próximo jogador'} iniciar a nova
                    partida...
                  </p>
                )}
              </div>
            )}

            {/* Feedback animado de acerto ou erro */}
            {animAcerto && (
              <div
                key={animAcerto.key}
                className="anim-memoria-acerto bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                <span>{animAcerto.texto}</span>
              </div>
            )}

            {animErro && (
              <div
                key={animErro.key}
                className="anim-memoria-erro bg-rose-500/20 border border-rose-400/60 text-rose-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center flex items-center justify-center gap-2"
              >
                <XCircle size={18} className="text-rose-400 shrink-0" />
                <span>{animErro.texto}</span>
              </div>
            )}

            {/* Layout Principal: 18 Cartas à esquerda + Classificação (1º ao 4º) à direita */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* GRADE DAS 18 CARTAS (6x3) */}
              <div
                className={`lg:col-span-7 bg-slate-900 border rounded-2xl p-4 transition-colors ${
                  meuTurno ? 'border-emerald-500/40' : 'border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-3">
                  <span>Clique em duas cartas para formar um par</span>
                  <span className="font-semibold text-emerald-300">
                    Pares encontrados:{' '}
                    {cartas.filter((c) => Boolean(c.encontradaPorId)).length / 2} / {TOTAL_PARES}
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {cartas.map((carta, idx) => {
                    const encontrada = Boolean(carta.encontradaPorId);
                    const viradaAgora = cartasViradasIds.includes(carta.id);
                    const mostrarFrente = encontrada || viradaAgora;
                    const isAnimAcerto = animAcerto?.cartasIds?.has(carta.id);
                    const isAnimErro = animErro?.cartasIds?.has(carta.id);

                    return (
                      <button
                        key={carta.id}
                        type="button"
                        onClick={() => clicarCarta(carta)}
                        disabled={!meuTurno || mostrarFrente}
                        className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center p-1.5 transition select-none ${
                          isAnimErro
                            ? 'anim-memoria-erro bg-rose-500/25 border-rose-400'
                            : isAnimAcerto
                            ? 'anim-memoria-acerto bg-emerald-500/30 border-emerald-300'
                            : encontrada
                            ? 'bg-emerald-500/15 border-emerald-500/50 cursor-default'
                            : viradaAgora
                            ? 'anim-memoria-virar bg-amber-500/20 border-amber-400 cursor-default'
                            : meuTurno
                            ? 'bg-slate-800 hover:bg-slate-700 border-slate-600 hover:border-emerald-400 cursor-pointer hover:-translate-y-0.5 shadow-md'
                            : 'bg-slate-800/80 border-slate-700 cursor-default'
                        }`}
                      >
                        {mostrarFrente ? (
                          <>
                            <span className="text-3xl sm:text-4xl leading-none">{carta.emoji}</span>
                            {encontrada && (
                              <span className="mt-1 text-[9px] font-semibold text-emerald-300 truncate max-w-full">
                                {carta.encontradaPorNome}
                              </span>
                            )}
                          </>
                        ) : (
                          <div className="flex flex-col items-center justify-center text-slate-500">
                            <HelpCircle size={22} className="text-indigo-400/70" />
                            <span className="text-[10px] font-mono mt-0.5">#{idx + 1}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TABELA DE CLASSIFICAÇÃO (1º AO 4º) + PLACAR GERAL */}
              <div className="lg:col-span-5 bg-slate-900 border border-slate-700 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Medal size={15} className="text-amber-400" /> Classificação (1º ao{' '}
                    {tabelaClassificacao.length}º)
                  </h2>
                  <span className="text-[11px] text-slate-400">Placar Geral</span>
                </div>

                <div className="divide-y divide-slate-800 text-xs">
                  {tabelaClassificacao.map((item) => {
                    const ehPrimeiro = item.posicao === 1 && item.pares > 0;
                    const ehVezDele =
                      fase === 'JOGANDO' && jogadores[turnoIndex]?.id === item.id;

                    return (
                      <div
                        key={item.id}
                        className={`py-2.5 px-2.5 flex items-center justify-between gap-2 ${
                          ehVezDele
                            ? 'bg-emerald-500/10 border border-emerald-500/30 rounded-xl'
                            : item.id === socket?.id
                            ? 'bg-slate-800/70 rounded-xl'
                            : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center font-mono font-bold text-[11px] shrink-0 ${
                              ehPrimeiro
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                            }`}
                          >
                            {item.posicao}º
                          </span>
                          <div className="truncate">
                            <span className="font-semibold text-slate-200 block truncate">
                              {item.nome} {item.id === socket?.id ? '(Você)' : ''}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {item.pares} {item.pares === 1 ? 'par' : 'pares'} ({item.pares * 2}{' '}
                              cartas)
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
        )}
      </div>
    </div>
  );
}
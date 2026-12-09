import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Users,
  Play,
  AlertTriangle,
  Eye,
  Layers,
  CheckCircle2,
  XCircle,
  SkipForward,
  Sparkles,
  Info,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

// Mapeamento dos pontinhos (pips) de 0 a 6 em grade 3x3
const PIP_POSICOES = {
  0: [],
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function FaceDomino({ valor, tamanho = 'md' }) {
  const pips = PIP_POSICOES[valor] || [];
  const dimensao =
    tamanho === 'sm'
      ? 'w-6 h-6 p-0.5'
      : tamanho === 'lg'
      ? 'w-10 h-10 p-1.5'
      : 'w-8 h-8 p-1';
  const tamanhoPip =
    tamanho === 'sm'
      ? 'w-1 h-1'
      : tamanho === 'lg'
      ? 'w-1.5 h-1.5'
      : 'w-1.5 h-1.5';

  return (
    <div className={`${dimensao} grid grid-cols-3 grid-rows-3 place-items-center`}>
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`rounded-full ${tamanhoPip} ${
            pips.includes(idx) ? 'bg-slate-900' : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
}

function PecaDominoVisual({
  a,
  b,
  horizontal = false,
  selecionada = false,
  exposta = false,
  destaqueErro = false,
  destaqueAcerto = false,
  tamanho = 'md',
  onClick,
  disabled = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`relative inline-flex ${
        horizontal ? 'flex-row items-center' : 'flex-col items-center'
      } bg-amber-50 text-slate-900 rounded-lg border-2 shadow-md select-none transition ${
        selecionada
          ? 'border-emerald-400 ring-2 ring-emerald-400 -translate-y-1.5 shadow-emerald-500/30'
          : destaqueErro
          ? 'border-rose-500 ring-2 ring-rose-400 bg-rose-50'
          : destaqueAcerto
          ? 'border-emerald-400 ring-2 ring-emerald-300'
          : exposta
          ? 'border-amber-400 ring-2 ring-amber-400/70'
          : 'border-slate-400 hover:border-emerald-400'
      } ${disabled ? 'cursor-default' : 'cursor-pointer'}`}
    >
      {exposta && (
        <span
          title="Peça exposta após recolhimento"
          className="absolute -top-2 -right-2 bg-amber-500 text-slate-950 rounded-full p-0.5 shadow"
        >
          <Eye size={10} />
        </span>
      )}

      <FaceDomino valor={a} tamanho={tamanho} />

      <div
        className={
          horizontal
            ? 'w-0.5 h-6 bg-slate-400 my-0.5'
            : 'h-0.5 w-6 bg-slate-400 mx-0.5'
        }
      />

      <FaceDomino valor={b} tamanho={tamanho} />
    </button>
  );
}

function pecaEncaixaEmAlgumaPonta(peca, pontaEsquerda, pontaDireita, mesaVazia) {
  if (mesaVazia) return true;
  return (
    peca.a === pontaEsquerda ||
    peca.b === pontaEsquerda ||
    peca.a === pontaDireita ||
    peca.b === pontaDireita
  );
}

function somarPontosMao(mao = []) {
  return mao.reduce((acc, p) => acc + p.a + p.b, 0);
}

export default function DominoGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('AGUARDANDO_INICIO'); // 'AGUARDANDO_INICIO' | 'JOGANDO' | 'ANULADA' | 'FINALIZADO'
  const [jogadores, setJogadores] = useState([]); // [{ id, nome }]
  const [maos, setMaos] = useState({}); // { [socketId]: [{ id, a, b, exposta }] }
  const [monte, setMonte] = useState([]); // [{ id, a, b }]
  const [mesa, setMesa] = useState([]); // [{ id, a, b, autorId, autorNome, carroca }]
  const [pontaEsquerda, setPontaEsquerda] = useState(null);
  const [pontaDireita, setPontaDireita] = useState(null);
  const [turnoIndex, setTurnoIndex] = useState(0);
  const [passesConsecutivos, setPassesConsecutivos] = useState(0);
  const [jogadaIrregular, setJogadaIrregular] = useState(null);
  const [vencedorInfo, setVencedorInfo] = useState(null); // { id, nome, motivo }
  const [motivoAnulacao, setMotivoAnulacao] = useState('');
  const [placar, setPlacar] = useState({}); // { [nomeJogador]: pontos }
  const [mudo, setMudo] = useState(() => estaMudo());

  // Estados locais
  const [pecaSelecionadaId, setPecaSelecionadaId] = useState(null);
  const [avisoLocal, setAvisoLocal] = useState('');
  const [mostrarRegras, setMostrarRegras] = useState(false);

  // Animações intuitivas
  const [animAcerto, setAnimAcerto] = useState(null); // { pecaId, texto, key }
  const [animErro, setAnimErro] = useState(null); // { texto, key }

  const jogadoresCountAnteriorRef = useRef(0);

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;
  const jogadorDaVez = jogadores[turnoIndex] || null;
  const meuTurno =
    fase === 'JOGANDO' &&
    jogadores.length >= 2 &&
    jogadorDaVez?.id === socket?.id;

  const minhaMao = maos[socket?.id] || [];
  const pecaSelecionada = useMemo(
    () => minhaMao.find((p) => p.id === pecaSelecionadaId) || null,
    [minhaMao, pecaSelecionadaId]
  );

  // Trilha sonora própria do Dominó Tradicional
  useEffect(() => {
    iniciarTrilha('domino');
    return () => pararTrilha();
  }, []);

  // Som discreto quando um novo jogador entra na sala
  useEffect(() => {
    if (
      jogadoresCountAnteriorRef.current > 0 &&
      jogadores.length > jogadoresCountAnteriorRef.current
    ) {
      tocarSom('entrada');
    }
    jogadoresCountAnteriorRef.current = jogadores.length;
  }, [jogadores.length]);

  const handleAlternarSom = () => {
    const novoEstadoMudo = alternarMudo();
    setMudo(novoEstadoMudo);
    if (!novoEstadoMudo) {
      iniciarTrilha('domino');
      tocarSom('clique');
    }
  };

  const dispararAnimacao = (evento) => {
    if (!evento) return;
    const stamp = Date.now() + Math.random();
    if (evento.tipo === 'acerto') {
      setAnimAcerto({
        pecaId: evento.pecaId || null,
        texto: evento.texto || 'Jogada válida!',
        key: stamp,
      });
      setTimeout(() => setAnimAcerto(null), 950);
    } else if (evento.tipo === 'erro') {
      setAnimErro({
        texto: evento.texto || 'Peça errada!',
        key: stamp,
      });
      setTimeout(() => setAnimErro(null), 1400);
    }
  };

  const aplicarEstado = (dados, comAnimacao = false) => {
    if (!dados) return;

    if (dados.fase) {
      setFase((faseAnterior) => {
        if (comAnimacao && dados.fase !== faseAnterior) {
          if (dados.fase === 'JOGANDO' && faseAnterior === 'AGUARDANDO_INICIO') {
            tocarSom('inicio-partida');
          } else if (dados.fase === 'ANULADA') {
            tocarSom('erro');
          } else if (dados.fase === 'FINALIZADO' && dados.vencedorInfo) {
            if (dados.vencedorInfo.id === socket?.id) {
              tocarSom('vitoria');
            } else if (dados.vencedorInfo.id === null) {
              tocarSom('alerta');
            } else {
              tocarSom('derrota');
            }
          }
        }
        return dados.fase;
      });
    }

    if (Array.isArray(dados.jogadores)) setJogadores(dados.jogadores);
    if (dados.maos) setMaos(dados.maos);
    if (Array.isArray(dados.monte)) setMonte(dados.monte);
    if (Array.isArray(dados.mesa)) setMesa(dados.mesa);
    if (dados.pontaEsquerda !== undefined) setPontaEsquerda(dados.pontaEsquerda);
    if (dados.pontaDireita !== undefined) setPontaDireita(dados.pontaDireita);
    if (typeof dados.turnoIndex === 'number') setTurnoIndex(dados.turnoIndex);
    if (typeof dados.passesConsecutivos === 'number') {
      setPassesConsecutivos(dados.passesConsecutivos);
    }
    if (dados.jogadaIrregular !== undefined) setJogadaIrregular(dados.jogadaIrregular);
    if (dados.vencedorInfo !== undefined) setVencedorInfo(dados.vencedorInfo);
    if (dados.motivoAnulacao !== undefined) setMotivoAnulacao(dados.motivoAnulacao);
    if (dados.placar) setPlacar(dados.placar);
    setAvisoLocal('');

    if (comAnimacao) {
      if (dados.somEvento) {
        tocarSom(dados.somEvento);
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
    const aoSincronizarDomino = (dados) => aplicarEstado(dados, false);

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-domino', aoSincronizarDomino);

    socket.emit('sincronizar-domino', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-domino', aoSincronizarDomino);
    };
  }, [socket, codigoSala]);

  // Reinício automático após anulação de rodada (somente o admin dispara para evitar duplicidade)
  useEffect(() => {
    if (fase !== 'ANULADA' || !souAdmin) return;
    const timer = setTimeout(() => {
      socket?.emit('reiniciar-rodada-anulada-domino', { codigoSala });
    }, 3500);
    return () => clearTimeout(timer);
  }, [fase, souAdmin, socket, codigoSala]);

  const iniciarPrimeiraPartida = () => {
    if (!souAdmin) return;
    if (jogadores.length < 2) {
      tocarSom('erro');
      setAvisoLocal('Aguarde pelo menos 2 jogadores entrarem na sala para iniciar.');
      return;
    }
    tocarSom('inicio-partida');
    socket?.emit('iniciar-domino', { codigoSala });
  };

  // Verifica se o jogador atual tem alguma peça que encaixa nas pontas da mesa
  const tenhoJogadaValida = useMemo(() => {
    return minhaMao.some((p) =>
      pecaEncaixaEmAlgumaPonta(p, pontaEsquerda, pontaDireita, mesa.length === 0)
    );
  }, [minhaMao, pontaEsquerda, pontaDireita, mesa.length]);

  // Jogar a peça selecionada na ponta 'esquerda' ou 'direita'
  const jogarPecaNaPonta = (lado) => {
    if (!meuTurno || !pecaSelecionada) return;

    // Regra recreativa: se o jogador anterior jogou uma peça errada e este jogador
    // deu continuidade ao jogo sem contestar na hora, a rodada é anulada e reiniciada!
    if (jogadaIrregular) {
      const estadoAnulado = {
        autorId: socket?.id,
        fase: 'ANULADA',
        jogadores,
        maos,
        monte,
        mesa,
        pontaEsquerda,
        pontaDireita,
        turnoIndex,
        passesConsecutivos,
        jogadaIrregular,
        vencedorInfo: null,
        motivoAnulacao: `Ninguém percebeu a peça errada [${jogadaIrregular.peca.a}|${jogadaIrregular.peca.b}] jogada por ${jogadaIrregular.autorNome} e o jogo continuou! Rodada anulada.`,
        placar,
        ultimaAnimacao: {
          tipo: 'erro',
          texto: 'Erro não notado a tempo! Rodada anulada e reiniciando...',
        },
      };

      setPecaSelecionadaId(null);
      aplicarEstado(estadoAnulado, true);
      socket?.emit('acao-jogo', { codigoSala, dados: estadoAnulado });
      return;
    }

    const meuJogador = jogadores[turnoIndex];
    const novaMao = minhaMao.filter((p) => p.id !== pecaSelecionada.id);
    const novasMaos = { ...maos, [socket.id]: novaMao };

    let novaMesa = [...mesa];
    let novaPontaEsq = pontaEsquerda;
    let novaPontaDir = pontaDireita;
    let pecaValida = true;
    let novaJogadaIrregular = null;

    if (mesa.length === 0) {
      novaMesa.push({
        id: pecaSelecionada.id,
        a: pecaSelecionada.a,
        b: pecaSelecionada.b,
        autorId: meuJogador.id,
        autorNome: meuJogador.nome,
        carroca: pecaSelecionada.a === pecaSelecionada.b,
      });
      novaPontaEsq = pecaSelecionada.a;
      novaPontaDir = pecaSelecionada.b;
    } else if (lado === 'esquerda') {
      if (pecaSelecionada.b === pontaEsquerda) {
        novaMesa.unshift({
          id: pecaSelecionada.id,
          a: pecaSelecionada.a,
          b: pecaSelecionada.b,
          autorId: meuJogador.id,
          autorNome: meuJogador.nome,
          carroca: pecaSelecionada.a === pecaSelecionada.b,
        });
        novaPontaEsq = pecaSelecionada.a;
      } else if (pecaSelecionada.a === pontaEsquerda) {
        novaMesa.unshift({
          id: pecaSelecionada.id,
          a: pecaSelecionada.b,
          b: pecaSelecionada.a,
          autorId: meuJogador.id,
          autorNome: meuJogador.nome,
          carroca: pecaSelecionada.a === pecaSelecionada.b,
        });
        novaPontaEsq = pecaSelecionada.b;
      } else {
        // Peça errada colocada na esquerda (modo recreativo)
        pecaValida = false;
        novaMesa.unshift({
          id: pecaSelecionada.id,
          a: pecaSelecionada.a,
          b: pecaSelecionada.b,
          autorId: meuJogador.id,
          autorNome: meuJogador.nome,
          carroca: pecaSelecionada.a === pecaSelecionada.b,
          irregular: true,
        });
        novaPontaEsq = pecaSelecionada.a;
        novaJogadaIrregular = {
          autorId: meuJogador.id,
          autorNome: meuJogador.nome,
          peca: { id: pecaSelecionada.id, a: pecaSelecionada.a, b: pecaSelecionada.b },
          ponta: 'esquerda',
          mesaAnterior: mesa,
          pontaEsquerdaAnterior: pontaEsquerda,
          pontaDireitaAnterior: pontaDireita,
        };
      }
    } else {
      // lado === 'direita'
      if (pecaSelecionada.a === pontaDireita) {
        novaMesa.push({
          id: pecaSelecionada.id,
          a: pecaSelecionada.a,
          b: pecaSelecionada.b,
          autorId: meuJogador.id,
          autorNome: meuJogador.nome,
          carroca: pecaSelecionada.a === pecaSelecionada.b,
        });
        novaPontaDir = pecaSelecionada.b;
      } else if (pecaSelecionada.b === pontaDireita) {
        novaMesa.push({
          id: pecaSelecionada.id,
          a: pecaSelecionada.b,
          b: pecaSelecionada.a,
          autorId: meuJogador.id,
          autorNome: meuJogador.nome,
          carroca: pecaSelecionada.a === pecaSelecionada.b,
        });
        novaPontaDir = pecaSelecionada.a;
      } else {
        // Peça errada colocada na direita (modo recreativo)
        pecaValida = false;
        novaMesa.push({
          id: pecaSelecionada.id,
          a: pecaSelecionada.a,
          b: pecaSelecionada.b,
          autorId: meuJogador.id,
          autorNome: meuJogador.nome,
          carroca: pecaSelecionada.a === pecaSelecionada.b,
          irregular: true,
        });
        novaPontaDir = pecaSelecionada.b;
        novaJogadaIrregular = {
          autorId: meuJogador.id,
          autorNome: meuJogador.nome,
          peca: { id: pecaSelecionada.id, a: pecaSelecionada.a, b: pecaSelecionada.b },
          ponta: 'direita',
          mesaAnterior: mesa,
          pontaEsquerdaAnterior: pontaEsquerda,
          pontaDireitaAnterior: pontaDireita,
        };
      }
    }

    const proximoTurno = (turnoIndex + 1) % jogadores.length;

    // Só vence ("bate") se esvaziou a mão com uma peça válida
    if (pecaValida && novaMao.length === 0) {
      const novoPlacar = {
        ...placar,
        [meuJogador.nome]: (placar[meuJogador.nome] || 0) + 1,
      };

      const estadoVitoria = {
        autorId: socket?.id,
        fase: 'FINALIZADO',
        jogadores,
        maos: novasMaos,
        monte,
        mesa: novaMesa,
        pontaEsquerda: novaPontaEsq,
        pontaDireita: novaPontaDir,
        turnoIndex,
        passesConsecutivos: 0,
        jogadaIrregular: null,
        vencedorInfo: {
          id: meuJogador.id,
          nome: meuJogador.nome,
          motivo: `${meuJogador.nome} bateu todas as peças e venceu a partida!`,
        },
        motivoAnulacao: '',
        placar: novoPlacar,
        ultimaAnimacao: {
          tipo: 'acerto',
          pecaId: pecaSelecionada.id,
          texto: `${meuJogador.nome} bateu!`,
        },
      };

      setPecaSelecionadaId(null);
      aplicarEstado(estadoVitoria, true);
      socket?.emit('acao-jogo', { codigoSala, dados: estadoVitoria });
      return;
    }

    const novoEstado = {
      autorId: socket?.id,
      fase: 'JOGANDO',
      jogadores,
      maos: novasMaos,
      monte,
      mesa: novaMesa,
      pontaEsquerda: novaPontaEsq,
      pontaDireita: novaPontaDir,
      turnoIndex: proximoTurno,
      passesConsecutivos: 0,
      jogadaIrregular: novaJogadaIrregular,
      vencedorInfo: null,
      motivoAnulacao: '',
      placar,
      somEvento: pecaValida ? 'peca-mover' : 'alerta',
      ultimaAnimacao: pecaValida
        ? {
            tipo: 'acerto',
            pecaId: pecaSelecionada.id,
            texto: `${meuJogador.nome} encaixou [${pecaSelecionada.a}|${pecaSelecionada.b}]!`,
          }
        : null,
    };

    setPecaSelecionadaId(null);
    aplicarEstado(novoEstado, true);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  // Modo recreativo: alguém percebeu na hora que a última peça jogada não encaixa!
  const contestarOuRecolherPecaErrada = () => {
    if (fase !== 'JOGANDO' || !jogadaIrregular) return;

    const { autorId, autorNome, peca, mesaAnterior, pontaEsquerdaAnterior, pontaDireitaAnterior } =
      jogadaIrregular;

    const indexAutor = jogadores.findIndex((j) => j.id === autorId);
    const maoAutorAtual = maos[autorId] || [];

    // O jogador recolhe a peça errada, que fica EXPOSTA na mão dele para todos verem
    const maoAutorComExposta = [
      ...maoAutorAtual,
      { id: peca.id, a: peca.a, b: peca.b, exposta: true },
    ];

    const novasMaos = {
      ...maos,
      [autorId]: maoAutorComExposta,
    };

    const quemApontou = jogadores.find((j) => j.id === socket?.id)?.nome || 'Um jogador';
    const textoAviso =
      socket?.id === autorId
        ? `${autorNome} percebeu o erro, recolheu [${peca.a}|${peca.b}] (agora exposta) e deve jogar certo ou passar!`
        : `${quemApontou} apontou o erro! ${autorNome} recolheu [${peca.a}|${peca.b}] (agora exposta) e deve jogar certo ou passar!`;

    const novoEstado = {
      autorId: socket?.id,
      fase: 'JOGANDO',
      jogadores,
      maos: novasMaos,
      monte,
      mesa: mesaAnterior,
      pontaEsquerda: pontaEsquerdaAnterior,
      pontaDireita: pontaDireitaAnterior,
      turnoIndex: indexAutor >= 0 ? indexAutor : turnoIndex,
      passesConsecutivos,
      jogadaIrregular: null,
      vencedorInfo: null,
      motivoAnulacao: '',
      placar,
      somEvento: 'erro',
      ultimaAnimacao: {
        tipo: 'erro',
        texto: textoAviso,
      },
    };

    setPecaSelecionadaId(null);
    aplicarEstado(novoEstado, true);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  // Comprar 1 peça do monte ("dorme") quando não tem jogada (2 ou 3 jogadores)
  const comprarDoMonte = () => {
    if (!meuTurno) return;
    if (jogadaIrregular) {
      tocarSom('erro');
      setAvisoLocal('Há uma peça errada na mesa! Aponte o erro ou clique em Passar para anular a rodada.');
      return;
    }
    if (monte.length === 0) {
      tocarSom('erro');
      setAvisoLocal('O monte já está vazio!');
      return;
    }

    const [pecaComprada, ...restanteMonte] = monte;
    const novaMao = [...minhaMao, { ...pecaComprada, exposta: false }];
    const novasMaos = { ...maos, [socket.id]: novaMao };

    const novoEstado = {
      autorId: socket?.id,
      fase: 'JOGANDO',
      jogadores,
      maos: novasMaos,
      monte: restanteMonte,
      mesa,
      pontaEsquerda,
      pontaDireita,
      turnoIndex,
      passesConsecutivos,
      jogadaIrregular: null,
      vencedorInfo: null,
      motivoAnulacao: '',
      placar,
      somEvento: 'selecionar',
      ultimaAnimacao: null,
    };

    aplicarEstado(novoEstado, true);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  // Passar a vez quando o monte está vazio e não há peça válida
  const passarAVez = () => {
    if (!meuTurno) return;

    // Se havia peça errada na mesa e o jogador seguinte passou a vez dando sequência ao jogo,
    // ninguém notou o erro -> rodada anulada!
    if (jogadaIrregular) {
      const estadoAnulado = {
        autorId: socket?.id,
        fase: 'ANULADA',
        jogadores,
        maos,
        monte,
        mesa,
        pontaEsquerda,
        pontaDireita,
        turnoIndex,
        passesConsecutivos,
        jogadaIrregular,
        vencedorInfo: null,
        motivoAnulacao: `Ninguém percebeu a peça errada [${jogadaIrregular.peca.a}|${jogadaIrregular.peca.b}] jogada por ${jogadaIrregular.autorNome} e o jogo continuou! Rodada anulada.`,
        placar,
        ultimaAnimacao: {
          tipo: 'erro',
          texto: 'Erro não notado a tempo! Rodada anulada e reiniciando...',
        },
      };

      aplicarEstado(estadoAnulado, true);
      socket?.emit('acao-jogo', { codigoSala, dados: estadoAnulado });
      return;
    }

    if (monte.length > 0) {
      tocarSom('erro');
      setAvisoLocal('Ainda há peças no monte! Compre do monte antes de passar a vez.');
      return;
    }

    const novosPasses = passesConsecutivos + 1;

    // Jogo trancado (todos passaram consecutivamente e ninguém consegue jogar)
    if (novosPasses >= jogadores.length) {
      let menorSoma = Infinity;
      let ganhadores = [];

      for (const j of jogadores) {
        const soma = somarPontosMao(maos[j.id] || []);
        if (soma < menorSoma) {
          menorSoma = soma;
          ganhadores = [j];
        } else if (soma === menorSoma) {
          ganhadores.push(j);
        }
      }

      const novoPlacar = { ...placar };
      if (ganhadores.length === 1) {
        const vencedor = ganhadores[0];
        novoPlacar[vencedor.nome] = (novoPlacar[vencedor.nome] || 0) + 1;
      }

      const textoFinal =
        ganhadores.length === 1
          ? `Jogo trancado! ${ganhadores[0].nome} venceu com a menor pontuação na mão (${menorSoma} pontos)!`
          : `Jogo trancado com empate entre ${ganhadores
              .map((g) => g.nome)
              .join(' e ')} (${menorSoma} pontos)!`;

      const estadoTrancado = {
        autorId: socket?.id,
        fase: 'FINALIZADO',
        jogadores,
        maos,
        monte,
        mesa,
        pontaEsquerda,
        pontaDireita,
        turnoIndex,
        passesConsecutivos: novosPasses,
        jogadaIrregular: null,
        vencedorInfo: {
          id: ganhadores.length === 1 ? ganhadores[0].id : null,
          nome: ganhadores.length === 1 ? ganhadores[0].nome : 'Empate',
          motivo: textoFinal,
        },
        motivoAnulacao: '',
        placar: novoPlacar,
        ultimaAnimacao: null,
      };

      aplicarEstado(estadoTrancado, true);
      socket?.emit('acao-jogo', { codigoSala, dados: estadoTrancado });
      return;
    }

    const proximoTurno = (turnoIndex + 1) % jogadores.length;
    const novoEstado = {
      autorId: socket?.id,
      fase: 'JOGANDO',
      jogadores,
      maos,
      monte,
      mesa,
      pontaEsquerda,
      pontaDireita,
      turnoIndex: proximoTurno,
      passesConsecutivos: novosPasses,
      jogadaIrregular: null,
      vencedorInfo: null,
      motivoAnulacao: '',
      placar,
      somEvento: 'clique',
      ultimaAnimacao: null,
    };

    aplicarEstado(novoEstado, true);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  const jogarNovamente = () => {
    tocarSom('troca-papel');
    socket?.emit('nova-rodada-domino', { codigoSala });
  };

  const reiniciarRodadaAnuladaAgora = () => {
    tocarSom('troca-papel');
    socket?.emit('reiniciar-rodada-anulada-domino', { codigoSala });
  };

  const adversarios = useMemo(
    () => jogadores.filter((j) => j.id !== socket?.id),
    [jogadores, socket?.id]
  );

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative">
      <style>{`
        @keyframes dominoAcertoPop {
          0% { transform: scale(0.75); box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.7); }
          60% { transform: scale(1.12); box-shadow: 0 0 18px 4px rgba(52, 211, 153, 0.45); }
          100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(52, 211, 153, 0); }
        }
        @keyframes dominoErroShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .anim-domino-acerto {
          animation: dominoAcertoPop 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-domino-erro {
          animation: dominoErroShake 0.45s ease-in-out;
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

      <div className="bg-slate-800 p-5 sm:p-7 rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-700 mt-8 sm:mt-4">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-400 flex items-center gap-2">
            <Layers className="text-amber-400" /> Dominó Tradicional
          </h1>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
              <Users size={14} /> {jogadores.length || totalJogadores} / 4 jogadores
            </span>
            <button
              type="button"
              onClick={() => {
                tocarSom('clique');
                setMostrarRegras((v) => !v);
              }}
              className="flex items-center gap-1 bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/40 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer"
            >
              <Info size={14} /> {mostrarRegras ? 'Ocultar Regras' : 'Regras'}
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400 mb-4">
          Sala: <span className="font-mono text-emerald-300 font-bold">{codigoSala}</span> · 28
          peças (0-0 ao 6-6)
        </div>

        {mostrarRegras && (
          <div className="bg-slate-900 border border-indigo-500/30 rounded-xl p-3.5 mb-4 text-xs text-slate-300 space-y-1">
            <p className="font-bold text-indigo-300">Como funciona o Dominó Recreativo:</p>
            <ul className="list-disc list-inside text-[11px] text-slate-400 space-y-1">
              <li>
                <strong>28 peças:</strong> 7 peças com 0 (0-0 a 0-6), 6 novas com 1, 5 novas com 2, 4
                novas com 3, 3 novas com 4, 2 novas com 5 e 1 com 6 (6-6).
              </li>
              <li>
                <strong>Divisão:</strong> Com 4 jogadores, cada um pega 7 peças e sobra 0 no monte.
                Com 2 ou 3 jogadores, cada um pega 7 peças e o restante (14 ou 7) fica no monte para
                comprar quando não houver jogada.
              </li>
              <li>
                <strong>Modo Recreativo (Erro de peça):</strong> Se alguém jogar uma peça que não
                encaixa e for percebido na hora, o jogador recolhe a peça (que fica{' '}
                <strong>exposta</strong> para os outros verem) e joga a correta ou passa a vez. Se
                ninguém notar e o jogo continuar, a rodada é <strong>anulada e reiniciada</strong>.
              </li>
            </ul>
          </div>
        )}

        {/* Placar dinâmico de 2 a 4 jogadores */}
        {jogadores.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4 text-xs">
            {jogadores.map((j, idx) => {
              const ehDaVez = fase === 'JOGANDO' && turnoIndex === idx;
              const qtdPecas = (maos[j.id] || []).length;
              return (
                <div
                  key={j.id}
                  className={`bg-slate-900 rounded-xl p-2.5 border flex items-center justify-between transition ${
                    ehDaVez
                      ? 'border-emerald-400 ring-1 ring-emerald-400/50'
                      : 'border-slate-700'
                  }`}
                >
                  <div>
                    <span className="font-bold text-slate-200 block">
                      {j.nome} {j.id === socket?.id ? '(Você)' : ''}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {fase === 'AGUARDANDO_INICIO'
                        ? 'Na sala'
                        : `${qtdPecas} ${qtdPecas === 1 ? 'peça' : 'peças'}`}
                    </span>
                  </div>
                  <strong className="text-xl font-mono text-amber-400">
                    {placar[j.nome] || 0}
                  </strong>
                </div>
              );
            })}
          </div>
        )}

        {/* Animações intuitivas de acerto e erro */}
        {animAcerto && (
          <div
            key={animAcerto.key}
            className="anim-domino-acerto mb-4 bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center flex items-center justify-center gap-2"
          >
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            <span>{animAcerto.texto}</span>
          </div>
        )}

        {animErro && (
          <div
            key={animErro.key}
            className="anim-domino-erro mb-4 bg-rose-500/20 border border-rose-400/60 text-rose-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center flex items-center justify-center gap-2"
          >
            <XCircle size={18} className="text-rose-400 shrink-0" />
            <span>{animErro.texto}</span>
          </div>
        )}

        {avisoLocal && (
          <div className="mb-4 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs rounded-xl px-3.5 py-2 text-center">
            {avisoLocal}
          </div>
        )}

        {/* ETAPA 1: AGUARDANDO JOGADORES (2 A 4) PARA O ADMIN INICIAR A 1ª PARTIDA */}
        {fase === 'AGUARDANDO_INICIO' && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 text-amber-300 text-sm font-bold">
              <Sparkles size={18} /> Preparação da 1ª Partida (2 a 4 jogadores)
            </div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Cada jogador receberá <strong>7 peças</strong>. Com 4 jogadores, o monte fica vazio
              (0 peças); com 2 ou 3 jogadores, o restante (14 ou 7 peças) fica no monte para
              compra. O <strong>Admin</strong> começa a primeira partida.
            </p>

            {souAdmin ? (
              <button
                type="button"
                onClick={iniciarPrimeiraPartida}
                disabled={jogadores.length < 2}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold px-6 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-lg"
              >
                <Play size={18} />
                {jogadores.length < 2
                  ? 'Aguardando pelo menos 2 jogadores...'
                  : `Distribuir Peças e Começar (${jogadores.length} jogadores)`}
              </button>
            ) : (
              <p className="text-sm font-semibold text-amber-300 animate-pulse">
                Aguardando o Admin distribuir as peças e iniciar a 1ª partida...
              </p>
            )}
          </div>
        )}

        {/* ETAPA 2: PARTIDA EM ANDAMENTO / ANULADA / FINALIZADA */}
        {fase !== 'AGUARDANDO_INICIO' && (
          <div className="space-y-4">
            {/* Barra de Turno e Monte ("Dorme") */}
            <div
              className={`bg-slate-900 border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm transition-colors ${
                meuTurno
                  ? 'border-emerald-500/60 shadow-[0_0_15px_rgba(16,185,129,0.12)]'
                  : 'border-slate-700'
              }`}
            >
              <div>
                <span className="text-slate-400 text-[11px] block">Turno atual</span>
                {fase === 'FINALIZADO' ? (
                  <strong className="text-emerald-400">Partida encerrada</strong>
                ) : fase === 'ANULADA' ? (
                  <strong className="text-rose-400">Rodada anulada</strong>
                ) : (
                  <strong className={meuTurno ? 'text-emerald-400' : 'text-amber-300'}>
                    {meuTurno
                      ? 'Sua vez de jogar!'
                      : `Vez de ${jogadorDaVez?.nome || 'outro jogador'}`}
                  </strong>
                )}
              </div>

              {/* Monte ("Dorme") */}
              <div className="flex items-center gap-3">
                <div className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-center">
                  <span className="text-[10px] text-slate-400 block">Monte (Dorme)</span>
                  <strong className="text-sm font-mono text-amber-300">
                    {monte.length} {monte.length === 1 ? 'peça' : 'peças'}
                  </strong>
                </div>

                {mesa.length > 0 && (
                  <div className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-center">
                    <span className="text-[10px] text-slate-400 block">Pontas abertas</span>
                    <strong className="text-sm font-mono text-emerald-300">
                      {pontaEsquerda} e {pontaDireita}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* Banner de Modo Recreativo quando há peça errada na mesa */}
            {fase === 'JOGANDO' && jogadaIrregular && (
              <div className="bg-amber-500/15 border-2 border-amber-400 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-amber-200">
                  <AlertTriangle size={20} className="text-amber-400 shrink-0" />
                  <span>
                    <strong>Modo Recreativo:</strong> {jogadaIrregular.autorNome} colocou a peça{' '}
                    <strong>
                      [{jogadaIrregular.peca.a}|{jogadaIrregular.peca.b}]
                    </strong>{' '}
                    na ponta {jogadaIrregular.ponta}. Se ninguém perceber e o jogo continuar, a
                    rodada será anulada!
                  </span>
                </div>
                <button
                  type="button"
                  onClick={contestarOuRecolherPecaErrada}
                  className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-3.5 py-2 rounded-lg transition cursor-pointer shrink-0"
                >
                  {jogadaIrregular.autorId === socket?.id
                    ? 'Recolher Minha Peça Errada'
                    : 'Apontar Peça Errada!'}
                </button>
              </div>
            )}

            {/* Visão das mãos dos adversários (mostrando peças fechadas + peças expostas se erraram) */}
            {adversarios.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {adversarios.map((adv) => {
                  const maoAdv = maos[adv.id] || [];
                  const pecasExpostasAdv = maoAdv.filter((p) => p.exposta);
                  const pecasOcultasAdv = maoAdv.filter((p) => !p.exposta);

                  return (
                    <div
                      key={adv.id}
                      className="bg-slate-900/90 border border-slate-700 rounded-xl p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-slate-300">{adv.nome}</span>
                        <span className="text-[11px] text-slate-400">
                          {maoAdv.length} {maoAdv.length === 1 ? 'peça' : 'peças'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 min-h-[2.25rem]">
                        {/* Peças recolhidas por erro ficam expostas para todos verem */}
                        {pecasExpostasAdv.map((p) => (
                          <PecaDominoVisual
                            key={p.id}
                            a={p.a}
                            b={p.b}
                            tamanho="sm"
                            exposta
                            disabled
                          />
                        ))}

                        {/* Peças ocultas viradas para baixo */}
                        {pecasOcultasAdv.map((p) => (
                          <span
                            key={p.id}
                            className="w-4 h-7 rounded bg-slate-700 border border-slate-500 inline-block"
                            title="Peça fechada"
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* MESA CENTRAL DO DOMINÓ */}
            <div className="bg-emerald-950/35 border-2 border-emerald-800/60 rounded-2xl p-4 min-h-[155px] flex flex-col justify-between">
              <div className="flex items-center justify-between text-[11px] text-emerald-300/80 mb-2">
                <span>Ponta Esquerda: {mesa.length > 0 ? pontaEsquerda : 'Livre'}</span>
                <span>Mesa ({mesa.length} / 28)</span>
                <span>Ponta Direita: {mesa.length > 0 ? pontaDireita : 'Livre'}</span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5 py-2">
                {mesa.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-6">
                    A mesa está vazia. Selecione uma peça da sua mão para iniciar a corrente!
                  </p>
                ) : (
                  mesa.map((item) => {
                    const ehCarroca = item.a === item.b;
                    const recemAcertada = animAcerto && animAcerto.pecaId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={recemAcertada ? 'anim-domino-acerto' : ''}
                      >
                        <PecaDominoVisual
                          a={item.a}
                          b={item.b}
                          horizontal={!ehCarroca}
                          destaqueErro={Boolean(item.irregular)}
                          destaqueAcerto={Boolean(recemAcertada)}
                          tamanho="sm"
                          disabled
                        />
                      </div>
                    );
                  })
                )}
              </div>

              {/* Botões de ação na ponta Esquerda / Direita quando há peça selecionada */}
              {meuTurno && pecaSelecionada && (
                <div className="mt-3 pt-3 border-t border-emerald-800/50 flex flex-wrap items-center justify-center gap-2">
                  {mesa.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => jogarPecaNaPonta('direita')}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                    >
                      Colocar Primeira Peça [{pecaSelecionada.a}|{pecaSelecionada.b}]
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => jogarPecaNaPonta('esquerda')}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                      >
                        ← Jogar na Ponta Esquerda ({pontaEsquerda})
                      </button>
                      <button
                        type="button"
                        onClick={() => jogarPecaNaPonta('direita')}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                      >
                        Jogar na Ponta Direita ({pontaDireita}) →
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* MÃO DO JOGADOR ATUAL + AÇÕES DE COMPRAR DO MONTE / PASSAR */}
            {fase === 'JOGANDO' && (
              <div
                className={`bg-slate-900 border rounded-2xl p-4 space-y-3 transition-colors ${
                  meuTurno ? 'border-emerald-500/40' : 'border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-300">
                    Suas Peças ({minhaMao.length})
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {meuTurno && monte.length > 0 && (
                      <button
                        type="button"
                        onClick={comprarDoMonte}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        Comprar do Monte ({monte.length})
                      </button>
                    )}

                    {meuTurno && monte.length === 0 && (
                      <button
                        type="button"
                        onClick={passarAVez}
                        className="bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1 transition cursor-pointer"
                      >
                        <SkipForward size={14} /> Passar a Vez
                      </button>
                    )}
                  </div>
                </div>

                {meuTurno && !tenhoJogadaValida && (
                  <p className="text-[11px] text-amber-300">
                    {monte.length > 0
                      ? 'Você não possui peça que encaixe nas pontas. Compre do monte!'
                      : 'Você não possui peça que encaixe e o monte acabou. Clique em "Passar a Vez".'}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  {minhaMao.map((peca) => (
                    <PecaDominoVisual
                      key={peca.id}
                      a={peca.a}
                      b={peca.b}
                      selecionada={pecaSelecionadaId === peca.id}
                      exposta={Boolean(peca.exposta)}
                      disabled={!meuTurno}
                      onClick={() => {
                        if (!meuTurno) return;
                        const desmarcando = pecaSelecionadaId === peca.id;
                        if (desmarcando) {
                          tocarSom('clique');
                          setPecaSelecionadaId(null);
                        } else {
                          tocarSom('selecionar', { tom: 3 });
                          setPecaSelecionadaId(peca.id);
                        }
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* BANNER DE RODADA ANULADA */}
            {fase === 'ANULADA' && (
              <div className="bg-rose-950/50 border border-rose-500/60 rounded-xl p-4 text-center space-y-3">
                <div className="flex items-center justify-center gap-2 text-base font-bold text-rose-300">
                  <AlertTriangle size={22} className="text-rose-400 shrink-0" />
                  <span>Rodada Anulada!</span>
                </div>
                <p className="text-xs text-slate-200">{motivoAnulacao}</p>
                <p className="text-[11px] text-amber-300 animate-pulse">
                  Redistribuindo as peças para reiniciar a rodada...
                </p>
                {souAdmin && (
                  <button
                    type="button"
                    onClick={reiniciarRodadaAnuladaAgora}
                    className="bg-rose-600 hover:bg-rose-500 transition font-semibold text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={15} /> Reiniciar Agora
                  </button>
                )}
              </div>
            )}

            {/* BANNER DE VITÓRIA E BOTÃO DE NOVA PARTIDA */}
            {fase === 'FINALIZADO' && vencedorInfo && (
              <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 text-center space-y-3 shadow-[0_0_25px_rgba(16,185,129,0.18)]">
                <div className="flex items-center justify-center gap-2 text-base font-bold text-amber-300">
                  <Trophy size={22} className="text-amber-400 shrink-0 animate-bounce" />
                  <span>{vencedorInfo.motivo}</span>
                </div>
                <p className="text-[11px] text-indigo-300">
                  Na próxima partida, o sistema sorteará aleatoriamente quem começa!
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
          </div>
        )}
      </div>
    </div>
  );
}
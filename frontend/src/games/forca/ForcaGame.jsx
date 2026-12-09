import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Users,
  CheckCircle2,
  XCircle,
  Send,
  Sparkles,
  HelpCircle,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

const ALFABETO_PADRAO = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I',
  'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R',
  'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
];

const LETRAS_ESPECIAIS_BR = [
  'Ç', 'Ã', 'Õ', 'Á', 'É', 'Í', 'Ó', 'Ú', 'Â', 'Ê', 'Ô', 'À', 'Ü',
];

const TODAS_LETRAS_BR = [...ALFABETO_PADRAO, ...LETRAS_ESPECIAIS_BR];

const MAX_ERROS = 6;

const PARTES_CORPO_NOMES = [
  'Cabeça',
  'Tronco',
  'Braço esquerdo',
  'Braço direito',
  'Perna esquerda',
  'Perna direita',
];

function normalizarPalavraEntrada(texto) {
  return texto.trim().replace(/\s+/g, ' ').toUpperCase();
}

function ehCaractereFixo(char) {
  return char === ' ' || char === '-';
}

function verificarPalavraCompleta(palavraSecreta, letrasCorretas) {
  if (!palavraSecreta) return false;
  const corretasSet = new Set(letrasCorretas.map((l) => l.toUpperCase()));
  for (const char of palavraSecreta.toUpperCase()) {
    if (ehCaractereFixo(char)) continue;
    if (!corretasSet.has(char)) return false;
  }
  return true;
}

function contarOcorrenciasLetra(palavraSecreta, letra) {
  if (!palavraSecreta || !letra) return 0;
  const alvo = letra.toUpperCase();
  let total = 0;
  for (const char of palavraSecreta.toUpperCase()) {
    if (char === alvo) total += 1;
  }
  return total;
}

function BonecoForcaSVG({ erros, ultimaParteAnimada }) {
  return (
    <svg
      viewBox="0 0 220 240"
      className="w-44 h-48 sm:w-52 sm:h-56 mx-auto select-none"
      aria-label={`Boneco da forca com ${erros} de ${MAX_ERROS} erros`}
    >
      {/* Base e estrutura da forca */}
      <line x1="20" y1="222" x2="130" y2="222" stroke="#64748b" strokeWidth="6" strokeLinecap="round" />
      <line x1="55" y1="222" x2="55" y2="24" stroke="#64748b" strokeWidth="6" strokeLinecap="round" />
      <line x1="55" y1="24" x2="148" y2="24" stroke="#64748b" strokeWidth="6" strokeLinecap="round" />
      <line x1="55" y1="56" x2="88" y2="24" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
      {/* Corda */}
      <line x1="148" y1="24" x2="148" y2="52" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />

      {/* 1. Cabeça */}
      {erros >= 1 && (
        <g className={ultimaParteAnimada === 1 ? 'anim-parte-forca' : ''}>
          <circle
            cx="148"
            cy="74"
            r="21"
            fill="#0f172a"
            stroke={erros >= MAX_ERROS ? '#fb7185' : '#f8fafc'}
            strokeWidth="4"
          />
          {erros >= MAX_ERROS ? (
            <>
              <path d="M139,68 L144,73 M144,68 L139,73" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M152,68 L157,73 M157,68 L152,73" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M141,83 Q148,78 155,83" fill="none" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="141" cy="71" r="2" fill="#f8fafc" />
              <circle cx="155" cy="71" r="2" fill="#f8fafc" />
            </>
          )}
        </g>
      )}

      {/* 2. Tronco */}
      {erros >= 2 && (
        <line
          x1="148"
          y1="95"
          x2="148"
          y2="152"
          stroke={erros >= MAX_ERROS ? '#fb7185' : '#f8fafc'}
          strokeWidth="4.5"
          strokeLinecap="round"
          className={ultimaParteAnimada === 2 ? 'anim-parte-forca' : ''}
        />
      )}

      {/* 3. Braço esquerdo */}
      {erros >= 3 && (
        <line
          x1="148"
          y1="108"
          x2="118"
          y2="136"
          stroke={erros >= MAX_ERROS ? '#fb7185' : '#f8fafc'}
          strokeWidth="4.5"
          strokeLinecap="round"
          className={ultimaParteAnimada === 3 ? 'anim-parte-forca' : ''}
        />
      )}

      {/* 4. Braço direito */}
      {erros >= 4 && (
        <line
          x1="148"
          y1="108"
          x2="178"
          y2="136"
          stroke={erros >= MAX_ERROS ? '#fb7185' : '#f8fafc'}
          strokeWidth="4.5"
          strokeLinecap="round"
          className={ultimaParteAnimada === 4 ? 'anim-parte-forca' : ''}
        />
      )}

      {/* 5. Perna esquerda */}
      {erros >= 5 && (
        <line
          x1="148"
          y1="152"
          x2="124"
          y2="192"
          stroke={erros >= MAX_ERROS ? '#fb7185' : '#f8fafc'}
          strokeWidth="4.5"
          strokeLinecap="round"
          className={ultimaParteAnimada === 5 ? 'anim-parte-forca' : ''}
        />
      )}

      {/* 6. Perna direita */}
      {erros >= 6 && (
        <line
          x1="148"
          y1="152"
          x2="172"
          y2="192"
          stroke="#fb7185"
          strokeWidth="4.5"
          strokeLinecap="round"
          className={ultimaParteAnimada === 6 ? 'anim-parte-forca' : ''}
        />
      )}
    </svg>
  );
}

export default function ForcaGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('ESCOLHENDO_PALAVRA'); // 'ESCOLHENDO_PALAVRA' | 'JOGANDO' | 'FINALIZADO'
  const [papelPalavra, setPapelPalavra] = useState('admin'); // 'admin' | 'convidado'
  const [palavraSecreta, setPalavraSecreta] = useState('');
  const [letrasCorretas, setLetrasCorretas] = useState([]);
  const [letrasErradas, setLetrasErradas] = useState([]);
  const [letraPendente, setLetraPendente] = useState(null);
  const [vencedorPapel, setVencedorPapel] = useState(null); // 'admin' | 'convidado' | null
  const [motivoFim, setMotivoFim] = useState('');
  const [placar, setPlacar] = useState({ admin: 0, convidado: 0 });
  const [mudo, setMudo] = useState(() => estaMudo());

  // Inputs locais
  const [textoPalavraInput, setTextoPalavraInput] = useState('');
  const [letraDigitadaInput, setLetraDigitadaInput] = useState('');
  const [avisoLocal, setAvisoLocal] = useState('');

  // Estados de animação intuitiva
  const [animAcerto, setAnimAcerto] = useState(null); // { letra, key }
  const [animErro, setAnimErro] = useState(null); // { letra, parteNumero, key }

  const jogadoresAnterioresRef = useRef(totalJogadores);

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;
  const meuPapel = souAdmin ? 'admin' : 'convidado';
  const souDesafiante = papelPalavra === meuPapel;
  const souAdivinhador = !souDesafiante;

  const erros = letrasErradas.length;

  // Trilha sonora própria do Jogo da Forca
  useEffect(() => {
    iniciarTrilha('forca');
    return () => pararTrilha();
  }, []);

  // Som discreto quando o Convidado entra na sala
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
      iniciarTrilha('forca');
      tocarSom('clique');
    }
  };

  const dispararAnimacoes = (evento) => {
    if (!evento) return;
    const stamp = Date.now() + Math.random();
    if (evento.tipo === 'acerto') {
      setAnimAcerto({ letra: evento.letra, key: stamp });
      setTimeout(() => setAnimAcerto(null), 900);
    } else if (evento.tipo === 'erro') {
      setAnimErro({
        letra: evento.letra,
        parteNumero: evento.parteNumero,
        key: stamp,
      });
      setTimeout(() => setAnimErro(null), 900);
    }
  };

  const aplicarEstado = (dados, comAnimacao = false) => {
    if (!dados) return;

    if (dados.fase) {
      setFase((faseAnterior) => {
        if (comAnimacao && dados.fase !== faseAnterior) {
          if (dados.fase === 'JOGANDO' && faseAnterior === 'ESCOLHENDO_PALAVRA') {
            tocarSom('inicio-partida');
          } else if (dados.fase === 'FINALIZADO' && dados.vencedorPapel) {
            tocarSom(dados.vencedorPapel === meuPapel ? 'vitoria' : 'derrota');
          }
        }
        return dados.fase;
      });
    }

    if (dados.papelPalavra) setPapelPalavra(dados.papelPalavra);
    if (dados.palavraSecreta !== undefined) setPalavraSecreta(dados.palavraSecreta);
    if (Array.isArray(dados.letrasCorretas)) setLetrasCorretas(dados.letrasCorretas);
    if (Array.isArray(dados.letrasErradas)) setLetrasErradas(dados.letrasErradas);
    if (dados.letraPendente !== undefined) {
      setLetraPendente((pendenteAnterior) => {
        if (comAnimacao && dados.letraPendente && dados.letraPendente !== pendenteAnterior) {
          tocarSom('alerta');
        }
        return dados.letraPendente;
      });
    }
    if (dados.vencedorPapel !== undefined) setVencedorPapel(dados.vencedorPapel);
    if (dados.motivoFim !== undefined) setMotivoFim(dados.motivoFim);
    if (dados.placar) setPlacar(dados.placar);
    setAvisoLocal('');

    if (comAnimacao && dados.ultimaAnimacao) {
      if (dados.fase !== 'FINALIZADO') {
        if (dados.ultimaAnimacao.tipo === 'acerto') {
          const totalCorretas = Array.isArray(dados.letrasCorretas)
            ? dados.letrasCorretas.length
            : 1;
          tocarSom('acerto', { combo: totalCorretas });
        } else if (dados.ultimaAnimacao.tipo === 'erro') {
          tocarSom('erro');
        }
      }
      dispararAnimacoes(dados.ultimaAnimacao);
    }
  };

  useEffect(() => {
    if (!socket) return;

    const aoAtualizarJogo = (dados) => {
      if (dados?.autorId && dados.autorId === socket.id) return;
      aplicarEstado(dados, true);
    };
    const aoSincronizarForca = (dados) => aplicarEstado(dados, false);

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-forca', aoSincronizarForca);

    socket.emit('sincronizar-forca', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-forca', aoSincronizarForca);
    };
  }, [socket, codigoSala, meuPapel]);

  // Lançar a palavra digitada para iniciar a rodada
  const confirmarPalavraSecreta = (e) => {
    if (e) e.preventDefault();
    if (!souDesafiante || fase !== 'ESCOLHENDO_PALAVRA') return;
    if (totalJogadores < 2) {
      tocarSom('erro');
      setAvisoLocal('Aguarde o Convidado entrar na sala antes de iniciar a palavra.');
      return;
    }

    const limpa = normalizarPalavraEntrada(textoPalavraInput);
    const temAlgumaLetra = [...limpa].some((c) => !ehCaractereFixo(c));
    if (!limpa || !temAlgumaLetra) {
      tocarSom('erro');
      setAvisoLocal('Digite pelo menos uma palavra válida.');
      return;
    }

    const novoEstado = {
      autorId: socket?.id,
      fase: 'JOGANDO',
      papelPalavra,
      palavraSecreta: limpa,
      letrasCorretas: [],
      letrasErradas: [],
      letraPendente: null,
      vencedorPapel: null,
      motivoFim: '',
      placar,
      ultimaAnimacao: null,
    };

    setTextoPalavraInput('');
    aplicarEstado(novoEstado, true);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  // Adivinhador escolhe uma letra no card ou pelo campo de digitação
  const enviarPalpiteLetra = (letraBruta) => {
    if (!souAdivinhador || fase !== 'JOGANDO') return;
    if (totalJogadores < 2) return;
    if (letraPendente) {
      tocarSom('erro');
      setAvisoLocal(`Aguarde a confirmação da letra "${letraPendente}" antes de escolher outra.`);
      return;
    }

    const letra = (letraBruta || '').trim().toUpperCase();
    if (!letra || letra.length !== 1 || ehCaractereFixo(letra)) {
      tocarSom('erro');
      setAvisoLocal('Escolha ou digite uma única letra válida.');
      return;
    }

    if (letrasCorretas.includes(letra) || letrasErradas.includes(letra)) {
      tocarSom('erro');
      setAvisoLocal(`A letra "${letra}" já foi usada nesta rodada.`);
      return;
    }

    tocarSom('selecionar', { tom: 3 });

    const novoEstado = {
      autorId: socket?.id,
      fase: 'JOGANDO',
      papelPalavra,
      palavraSecreta,
      letrasCorretas,
      letrasErradas,
      letraPendente: letra,
      vencedorPapel: null,
      motivoFim: '',
      placar,
      ultimaAnimacao: null,
    };

    setLetraDigitadaInput('');
    aplicarEstado(novoEstado, false);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  const aoSubmeterCampoLetra = (e) => {
    e.preventDefault();
    enviarPalpiteLetra(letraDigitadaInput);
  };

  // Quem criou a palavra confirma que a letra escolhida existe na palavra
  const confirmarLetraPendente = () => {
    if (!souDesafiante || fase !== 'JOGANDO' || !letraPendente) return;

    const ocorrencias = contarOcorrenciasLetra(palavraSecreta, letraPendente);
    if (ocorrencias === 0) {
      tocarSom('erro');
      setAvisoLocal(
        `A letra "${letraPendente}" não aparece na sua palavra secreta. Clique em Recusar.`
      );
      return;
    }

    const novasCorretas = [...letrasCorretas, letraPendente];
    const venceuAdivinhador = verificarPalavraCompleta(palavraSecreta, novasCorretas);
    const papelGanhador = papelPalavra === 'admin' ? 'convidado' : 'admin';

    const novoPlacar = { ...placar };
    if (venceuAdivinhador) {
      novoPlacar[papelGanhador] += 1;
    }

    const novoEstado = {
      autorId: socket?.id,
      fase: venceuAdivinhador ? 'FINALIZADO' : 'JOGANDO',
      papelPalavra,
      palavraSecreta,
      letrasCorretas: novasCorretas,
      letrasErradas,
      letraPendente: null,
      vencedorPapel: venceuAdivinhador ? papelGanhador : null,
      motivoFim: venceuAdivinhador
        ? `${papelGanhador === 'admin' ? 'O Admin' : 'O Convidado'} descobriu a palavra completa!`
        : '',
      placar: novoPlacar,
      ultimaAnimacao: {
        tipo: 'acerto',
        letra: letraPendente,
      },
    };

    aplicarEstado(novoEstado, true);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  // Quem criou a palavra recusa a letra (adiciona parte ao boneco)
  const recusarLetraPendente = () => {
    if (!souDesafiante || fase !== 'JOGANDO' || !letraPendente) return;

    const ocorrencias = contarOcorrenciasLetra(palavraSecreta, letraPendente);
    if (ocorrencias > 0) {
      tocarSom('erro');
      setAvisoLocal(
        `Atenção: a letra "${letraPendente}" está na sua palavra (${ocorrencias}x)! Clique em Confirmar.`
      );
      return;
    }

    const novasErradas = [...letrasErradas, letraPendente];
    const novoTotalErros = novasErradas.length;
    const enforcou = novoTotalErros >= MAX_ERROS;

    const novoPlacar = { ...placar };
    if (enforcou) {
      novoPlacar[papelPalavra] += 1;
    }

    const novoEstado = {
      autorId: socket?.id,
      fase: enforcou ? 'FINALIZADO' : 'JOGANDO',
      papelPalavra,
      palavraSecreta,
      letrasCorretas,
      letrasErradas: novasErradas,
      letraPendente: null,
      vencedorPapel: enforcou ? papelPalavra : null,
      motivoFim: enforcou
        ? `O boneco foi completado! ${
            papelPalavra === 'admin' ? 'O Admin' : 'O Convidado'
          } venceu com a palavra "${palavraSecreta}".`
        : '',
      placar: novoPlacar,
      ultimaAnimacao: {
        tipo: 'erro',
        letra: letraPendente,
        parteNumero: novoTotalErros,
      },
    };

    aplicarEstado(novoEstado, true);
    socket?.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  const jogarNovamente = () => {
    tocarSom('troca-papel');
    socket?.emit('nova-rodada-forca', { codigoSala });
  };

  // Quebra a palavra/frase em palavras para renderizar '_' por letra e respeitar espaços
  const palavrasSeparadas = useMemo(() => {
    if (!palavraSecreta) return [];
    return palavraSecreta.split(' ');
  }, [palavraSecreta]);

  const totalLetrasPalavra = useMemo(() => {
    return [...palavraSecreta].filter((c) => !ehCaractereFixo(c)).length;
  }, [palavraSecreta]);

  const nomeDesafiante = papelPalavra === 'admin' ? 'Admin' : 'Convidado';
  const nomeAdivinhador = papelPalavra === 'admin' ? 'Convidado' : 'Admin';

  const mensagemVencedor =
    vencedorPapel === 'admin'
      ? 'O Admin venceu a partida!'
      : vencedorPapel === 'convidado'
      ? 'O Convidado venceu a partida!'
      : null;

  const minhaAcaoAgora =
    totalJogadores >= 2 &&
    ((fase === 'ESCOLHENDO_PALAVRA' && souDesafiante) ||
      (fase === 'JOGANDO' && souDesafiante && Boolean(letraPendente)) ||
      (fase === 'JOGANDO' && souAdivinhador && !letraPendente));

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative">
      <style>{`
        @keyframes forcaParteSurge {
          0% { opacity: 0; transform: scale(0.65); }
          65% { opacity: 1; transform: scale(1.12); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes forcaAcertoPop {
          0% { transform: translateY(8px) scale(0.7); opacity: 0.3; }
          60% { transform: translateY(-4px) scale(1.18); opacity: 1; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes forcaShakeErro {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .anim-parte-forca {
          transform-origin: center;
          animation: forcaParteSurge 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-acerto-letra {
          animation: forcaAcertoPop 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-erro-card {
          animation: forcaShakeErro 0.45s ease-in-out;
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
            <Type className="text-amber-400" /> Jogo da Forca
          </h1>

          <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
            <Users size={14} /> {totalJogadores} / 2 jogadores
          </span>
        </div>

        <div className="text-center text-xs text-slate-400 mb-4">
          Sala: <span className="font-mono text-emerald-300 font-bold">{codigoSala}</span>
        </div>

        {/* Placar */}
        <div className="grid grid-cols-2 gap-3 mb-5 text-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block">Admin</span>
              <span className="text-[11px] text-slate-500">
                {papelPalavra === 'admin' ? 'Escreve a palavra' : 'Adivinha as letras'}
              </span>
            </div>
            <strong className="text-2xl text-emerald-400 font-mono">{placar.admin}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block">Convidado</span>
              <span className="text-[11px] text-slate-500">
                {papelPalavra === 'convidado' ? 'Escreve a palavra' : 'Adivinha as letras'}
              </span>
            </div>
            <strong className="text-2xl text-amber-400 font-mono">{placar.convidado}</strong>
          </div>
        </div>

        {/* Barra de papel na rodada */}
        <div
          className={`bg-slate-900 border rounded-xl px-4 py-3 mb-5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm transition-colors ${
            minhaAcaoAgora
              ? 'border-emerald-500/60 shadow-[0_0_15px_rgba(16,185,129,0.12)]'
              : 'border-slate-700'
          }`}
        >
          <div>
            <span className="text-slate-400 text-[11px] block">Você é</span>
            <strong className="text-emerald-300">
              {souAdmin ? 'Admin' : 'Convidado'} ·{' '}
              {souDesafiante ? 'Desafiante (Palavra)' : 'Adivinhador (Letras)'}
            </strong>
          </div>
          <div className="text-right">
            <span className="text-slate-400 text-[11px] block">Status da rodada</span>
            {totalJogadores < 2 ? (
              <strong className="text-amber-400">Aguardando Convidado entrar...</strong>
            ) : fase === 'ESCOLHENDO_PALAVRA' ? (
              <strong className="text-amber-300">
                {souDesafiante
                  ? 'Digite e lance a palavra!'
                  : `Aguardando ${nomeDesafiante} definir a palavra...`}
              </strong>
            ) : fase === 'FINALIZADO' ? (
              <strong className="text-emerald-400">Rodada encerrada</strong>
            ) : letraPendente ? (
              <strong className="text-amber-300">
                {souDesafiante
                  ? `Confirme ou recuse a letra "${letraPendente}"`
                  : `Aguardando ${nomeDesafiante} confirmar "${letraPendente}"...`}
              </strong>
            ) : (
              <strong className="text-emerald-400">
                {souAdivinhador
                  ? 'Sua vez! Escolha ou digite uma letra'
                  : `Vez de ${nomeAdivinhador} escolher uma letra`}
              </strong>
            )}
          </div>
        </div>

        {avisoLocal && (
          <div className="mb-4 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs rounded-xl px-3.5 py-2.5 text-center">
            {avisoLocal}
          </div>
        )}

        {/* ETAPA 1: DEFINIÇÃO DA PALAVRA (SEM LIMITE DE CARACTERES) */}
        {fase === 'ESCOLHENDO_PALAVRA' && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center space-y-4">
            {souDesafiante ? (
              <form onSubmit={confirmarPalavraSecreta} className="space-y-4">
                <div className="inline-flex items-center gap-1.5 text-amber-300 text-sm font-bold">
                  <Sparkles size={18} /> Sua vez de criar a palavra da Forca
                </div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Digite abaixo uma palavra ou frase (sem limite de caracteres, com acentos,{' '}
                  <strong>Ç</strong> e espaços se quiser). O sistema criará os traços{' '}
                  <strong>_</strong> automaticamente para {nomeAdivinhador}.
                </p>

                <div className="flex flex-col sm:flex-row gap-2 max-w-lg mx-auto">
                  <input
                    type="text"
                    value={textoPalavraInput}
                    onChange={(e) => setTextoPalavraInput(e.target.value)}
                    placeholder="Digite a palavra ou frase secreta..."
                    className="flex-1 bg-slate-800 border border-slate-600 focus:border-emerald-400 focus:outline-none rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={totalJogadores < 2}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold px-5 py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Send size={16} /> Lançar Palavra
                  </button>
                </div>
              </form>
            ) : (
              <div className="py-5 space-y-2">
                <p className="text-base font-semibold text-amber-300 animate-pulse">
                  Aguardando {nomeDesafiante} digitar e lançar a palavra secreta...
                </p>
                <p className="text-xs text-slate-400">
                  Assim que a palavra for lançada, os traços <strong>_</strong> e o card do
                  alfabeto brasileiro aparecerão aqui.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ETAPA 2 E 3: TABULEIRO DA FORCA + TRAÇOS '_' + CARD DO ALFABETO BRASILEIRO */}
        {fase !== 'ESCOLHENDO_PALAVRA' && (
          <div className="space-y-5">
            {/* Feedback animado de acerto ou erro */}
            {animAcerto && (
              <div
                key={animAcerto.key}
                className="anim-acerto-letra bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center"
              >
                Letra <strong>"{animAcerto.letra}"</strong> confirmada na palavra!
              </div>
            )}

            {animErro && (
              <div
                key={animErro.key}
                className="anim-erro-card bg-rose-500/20 border border-rose-400/60 text-rose-200 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5 text-center"
              >
                Letra <strong>"{animErro.letra}"</strong> recusada! Parte adicionada:{' '}
                <strong>{PARTES_CORPO_NOMES[(animErro.parteNumero || 1) - 1]}</strong> (
                {animErro.parteNumero}/{MAX_ERROS})
              </div>
            )}

            {/* Painel com Boneco da Forca + Info de Erros / Palavra do Desafiante */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-slate-900 border border-slate-700 rounded-2xl p-4">
              <div className={animErro ? 'anim-erro-card' : ''}>
                <BonecoForcaSVG
                  erros={erros}
                  ultimaParteAnimada={animErro ? animErro.parteNumero : null}
                />
              </div>

              <div className="space-y-3 text-left text-xs">
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3">
                  <span className="text-slate-400 block mb-1">
                    Erros do boneco ({erros} / {MAX_ERROS})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PARTES_CORPO_NOMES.map((parte, idx) => {
                      const ativa = erros >= idx + 1;
                      return (
                        <span
                          key={parte}
                          className={`px-2 py-0.5 rounded-md text-[11px] border ${
                            ativa
                              ? 'bg-rose-500/20 border-rose-400/60 text-rose-200 font-semibold'
                              : 'bg-slate-900 border-slate-700 text-slate-500'
                          }`}
                        >
                          {idx + 1}. {parte}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Quem criou a palavra vê a própria palavra secreta para conferir */}
                {souDesafiante && (
                  <div className="bg-indigo-950/50 border border-indigo-500/40 rounded-xl p-3">
                    <span className="text-indigo-300 block text-[11px] mb-0.5">
                      Sua palavra secreta ({totalLetrasPalavra}{' '}
                      {totalLetrasPalavra === 1 ? 'letra' : 'letras'}):
                    </span>
                    <strong className="text-sm sm:text-base font-mono tracking-wider text-white break-words">
                      {palavraSecreta}
                    </strong>
                  </div>
                )}

                {letrasErradas.length > 0 && (
                  <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3">
                    <span className="text-slate-400 block text-[11px] mb-1">
                      Letras recusadas:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {letrasErradas.map((l) => (
                        <span
                          key={l}
                          className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 font-mono font-bold"
                        >
                          {l}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Exibição dos traços '_' com letras corretas por cima e espaços respeitados */}
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
              <div className="text-center text-[11px] text-slate-400 mb-3">
                {totalLetrasPalavra} {totalLetrasPalavra === 1 ? 'letra' : 'letras'}
                {palavrasSeparadas.length > 1 ? ` · ${palavrasSeparadas.length} palavras` : ''}
              </div>

              <div className="flex flex-wrap items-end justify-center gap-x-6 gap-y-4">
                {palavrasSeparadas.map((palavra, pIdx) => (
                  <div key={pIdx} className="flex flex-wrap items-end justify-center gap-1.5 sm:gap-2">
                    {[...palavra].map((char, cIdx) => {
                      const revelada =
                        ehCaractereFixo(char) ||
                        letrasCorretas.includes(char) ||
                        fase === 'FINALIZADO';
                      const recemRevelada =
                        animAcerto && animAcerto.letra === char && letrasCorretas.includes(char);

                      return (
                        <div
                          key={`${pIdx}-${cIdx}`}
                          className="flex flex-col items-center w-7 sm:w-9 select-none"
                        >
                          {/* Letra que fica por cima do '_' */}
                          <span
                            className={`h-8 sm:h-9 flex items-center justify-center text-xl sm:text-2xl font-extrabold font-mono ${
                              revelada
                                ? fase === 'FINALIZADO' && !letrasCorretas.includes(char) && !ehCaractereFixo(char)
                                  ? 'text-rose-300'
                                  : 'text-emerald-300'
                                : 'text-transparent'
                            } ${recemRevelada ? 'anim-acerto-letra' : ''}`}
                          >
                            {revelada ? char : '•'}
                          </span>
                          {/* Traço '_' embaixo de cada letra */}
                          <span className="text-slate-400 font-mono font-bold text-lg leading-none -mt-1">
                            {char === '-' ? ' ' : '_'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* PAINEL DE CONFIRMAÇÃO PARA QUEM CRIOU A PALAVRA */}
            {fase === 'JOGANDO' && souDesafiante && (
              <div
                className={`bg-slate-900 border rounded-2xl p-5 text-center transition-colors ${
                  letraPendente ? 'border-amber-400/60' : 'border-slate-700'
                }`}
              >
                {letraPendente ? (
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-wider">
                      <HelpCircle size={16} /> {nomeAdivinhador} escolheu uma letra
                    </div>

                    <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-3xl font-extrabold font-mono text-amber-300 shadow-lg">
                      {letraPendente}
                    </div>

                    <p className="text-xs text-slate-300">
                      A letra <strong>"{letraPendente}"</strong> existe na sua palavra secreta?
                    </p>

                    <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                      <button
                        type="button"
                        onClick={confirmarLetraPendente}
                        className="bg-emerald-600 hover:bg-emerald-500 transition font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CheckCircle2 size={18} /> Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={recusarLetraPendente}
                        className="bg-rose-600 hover:bg-rose-500 transition font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <XCircle size={18} /> Recusar
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-slate-300 animate-pulse">
                    Aguardando {nomeAdivinhador} escolher uma letra no card do alfabeto brasileiro...
                  </p>
                )}
              </div>
            )}

            {/* CARD DO ALFABETO BRASILEIRO + CAMPO DE DIGITAÇÃO PARA O ADIVINHADOR */}
            {fase === 'JOGANDO' && souAdivinhador && (
              <div
                className={`bg-slate-900 border rounded-2xl p-4 sm:p-5 space-y-4 transition-colors ${
                  !letraPendente ? 'border-emerald-500/40' : 'border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    Alfabeto Brasileiro (clique ou digite uma letra)
                  </span>

                  {/* Campo de digitação rápida de letra */}
                  <form onSubmit={aoSubmeterCampoLetra} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={1}
                      value={letraDigitadaInput}
                      onChange={(e) => setLetraDigitadaInput(e.target.value)}
                      disabled={Boolean(letraPendente) || totalJogadores < 2}
                      placeholder="Letra..."
                      className="w-20 bg-slate-800 border border-slate-600 focus:border-emerald-400 focus:outline-none rounded-lg px-2.5 py-1.5 text-center text-sm font-mono uppercase text-white placeholder-slate-500 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={Boolean(letraPendente) || totalJogadores < 2}
                      className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer disabled:cursor-not-allowed"
                    >
                      Enviar
                    </button>
                  </form>
                </div>

                {letraPendente && (
                  <div className="bg-amber-500/15 border border-amber-400/50 rounded-xl px-3.5 py-2.5 text-center text-xs text-amber-200 animate-pulse">
                    Você escolheu a letra <strong>"{letraPendente}"</strong>. Aguardando{' '}
                    {nomeDesafiante} confirmar ou recusar...
                  </div>
                )}

                {/* Grade das letras do alfabeto brasileiro */}
                <div className="space-y-2.5">
                  <div className="grid grid-cols-7 sm:grid-cols-9 gap-1.5">
                    {TODAS_LETRAS_BR.map((letra) => {
                      const foiCorreta = letrasCorretas.includes(letra);
                      const foiErrada = letrasErradas.includes(letra);
                      const estaPendente = letraPendente === letra;
                      const desabilitada =
                        foiCorreta || foiErrada || Boolean(letraPendente) || totalJogadores < 2;

                      return (
                        <button
                          key={letra}
                          type="button"
                          onClick={() => enviarPalpiteLetra(letra)}
                          disabled={desabilitada}
                          className={`py-2 rounded-lg font-mono font-bold text-sm transition border ${
                            foiCorreta
                              ? 'bg-emerald-600/30 border-emerald-400 text-emerald-300 cursor-not-allowed'
                              : foiErrada
                              ? 'bg-rose-600/25 border-rose-500/60 text-rose-400 line-through cursor-not-allowed'
                              : estaPendente
                              ? 'bg-amber-500/30 border-amber-400 text-amber-200 animate-pulse cursor-not-allowed'
                              : desabilitada
                              ? 'bg-slate-800/50 border-slate-800 text-slate-500 cursor-not-allowed'
                              : 'bg-slate-800 hover:bg-emerald-600/30 border-slate-600 hover:border-emerald-400 text-white cursor-pointer'
                          }`}
                        >
                          {letra}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* BANNER DE VITÓRIA E BOTÃO DE NOVA PARTIDA */}
            {fase === 'FINALIZADO' && (
              <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 text-center space-y-3 shadow-[0_0_25px_rgba(16,185,129,0.18)]">
                <div className="flex items-center justify-center gap-2 text-base font-bold text-amber-300">
                  <Trophy size={22} className="text-amber-400 shrink-0 animate-bounce" />
                  <span>{mensagemVencedor}</span>
                </div>
                {motivoFim && <p className="text-xs text-slate-300">{motivoFim}</p>}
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
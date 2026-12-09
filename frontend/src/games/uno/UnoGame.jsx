import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Users,
  Play,
  Medal,
  Sparkles,
  CheckCircle2,
  XCircle,
  Layers,
  RefreshCw,
  Volume2,
  VolumeX,
  Crown,
} from 'lucide-react';
import CartaUno from './CartaUno';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

// =====================================================================
// CONSTANTES E CONFIGURAÇÕES DO BARALHO OFICIAL DE UNO (108 CARTAS)
// =====================================================================
export const CORES_UNO = {
  vermelho: {
    id: 'vermelho',
    nome: 'Vermelho',
    bg: 'bg-red-600',
    bgGrad: 'from-red-500 to-red-700',
    border: 'border-red-400',
    ring: 'ring-red-500/60',
    text: 'text-red-400',
    hex: '#dc2626',
    glow: 'rgba(239, 68, 68, 0.45)',
  },
  azul: {
    id: 'azul',
    nome: 'Azul',
    bg: 'bg-blue-600',
    bgGrad: 'from-blue-500 to-blue-700',
    border: 'border-blue-400',
    ring: 'ring-blue-500/60',
    text: 'text-blue-400',
    hex: '#2563eb',
    glow: 'rgba(59, 130, 246, 0.45)',
  },
  verde: {
    id: 'verde',
    nome: 'Verde',
    bg: 'bg-emerald-600',
    bgGrad: 'from-emerald-500 to-emerald-700',
    border: 'border-emerald-400',
    ring: 'ring-emerald-500/60',
    text: 'text-emerald-400',
    hex: '#16a34a',
    glow: 'rgba(34, 197, 94, 0.45)',
  },
  amarelo: {
    id: 'amarelo',
    nome: 'Amarelo',
    bg: 'bg-yellow-400',
    bgGrad: 'from-yellow-300 to-amber-500',
    border: 'border-yellow-300',
    ring: 'ring-yellow-400/60',
    text: 'text-yellow-300',
    hex: '#eab308',
    glow: 'rgba(250, 204, 21, 0.45)',
  },
  preto: {
    id: 'preto',
    nome: 'Coringa',
    bg: 'bg-slate-900',
    bgGrad: 'from-slate-800 to-slate-950',
    border: 'border-slate-500',
    ring: 'ring-purple-500/60',
    text: 'text-purple-300',
    hex: '#0f172a',
    glow: 'rgba(168, 85, 247, 0.45)',
  },
};

const LISTA_CORES_BASE = ['vermelho', 'azul', 'verde', 'amarelo'];

export function criarBaralhoUno108() {
  const baralho = [];
  let seq = 1;

  for (const cor of LISTA_CORES_BASE) {
    // 1 carta '0' por cor
    baralho.push({
      id: `uno-${seq++}-${cor}-0`,
      cor,
      tipo: 'numero',
      valor: '0',
      pontos: 0,
    });

    // 2 cartas de cada número de '1' a '9' por cor
    for (let n = 1; n <= 9; n++) {
      for (let copia = 0; copia < 2; copia++) {
        baralho.push({
          id: `uno-${seq++}-${cor}-${n}-${copia}`,
          cor,
          tipo: 'numero',
          valor: String(n),
          pontos: n,
        });
      }
    }

    // 2 cartas '+2' (Comprar 2), 2 'inverter' (Inverter), 2 'bloquear' (Pular) por cor
    const especiaisCor = [
      { tipo: 'mais2', valor: '+2', pontos: 20 },
      { tipo: 'inverter', valor: 'inverter', pontos: 20 },
      { tipo: 'bloquear', valor: 'bloquear', pontos: 20 },
    ];

    for (const esp of especiaisCor) {
      for (let copia = 0; copia < 2; copia++) {
        baralho.push({
          id: `uno-${seq++}-${cor}-${esp.tipo}-${copia}`,
          cor,
          tipo: esp.tipo,
          valor: esp.valor,
          pontos: esp.pontos,
        });
      }
    }
  }

  // 4 cartas Coringa e 4 cartas Coringa +4 (total = 108 cartas)
  for (let i = 0; i < 4; i++) {
    baralho.push({
      id: `uno-${seq++}-coringa-${i}`,
      cor: 'preto',
      tipo: 'coringa',
      valor: 'coringa',
      pontos: 50,
    });
    baralho.push({
      id: `uno-${seq++}-coringa4-${i}`,
      cor: 'preto',
      tipo: 'coringa4',
      valor: 'coringa4',
      pontos: 50,
    });
  }

  return baralho;
}

export function cartaUnoCompativel(carta, cartaTopo, corAtiva) {
  if (!carta || !cartaTopo) return true;
  if (carta.cor === 'preto') return true;
  if (corAtiva && carta.cor === corAtiva) return true;
  if (carta.valor === cartaTopo.valor) return true;
  return false;
}

// =====================================================================
// MÃOS CARTUNESCAS GRANDES + BRAÇOS SIMÉTRICOS EM TOM DE PELE
// =====================================================================
function SvgMaoCartunesca({ espelhada = false, className = '' }) {
  return (
    <svg
      viewBox="0 0 84 76"
      fill="none"
      className={`${espelhada ? '-scale-y-100' : ''} ${className}`}
      aria-hidden="true"
    >
      {/* Punho arredondado conectado ao braço */}
      <rect
        x="4"
        y="22"
        width="18"
        height="32"
        rx="9"
        fill="#f8fafc"
        stroke="#1e293b"
        strokeWidth="4"
      />
      <line
        x1="13"
        y1="25"
        x2="13"
        y2="51"
        stroke="#cbd5e1"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Palma e 4 dedos cartunescos volumosos */}
      <path
        d="M18 23
           C23 17, 32 16, 40 18
           L59 15
           C65 14, 69 18, 68 23
           C67 27, 62 29, 55 29
           L72 30
           C78 30, 81 35, 80 40
           C79 44, 74 46, 67 46
           L56 46
           L68 48
           C74 49, 76 54, 74 58
           C72 62, 66 63, 59 61
           L42 57
           C39 64, 33 69, 26 68
           C21 67, 19 62, 22 56
           L25 50
           C19 46, 17 39, 18 32 Z"
        fill="#fffdf9"
        stroke="#1e293b"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Sombra suave na borda inferior da palma */}
      <path
        d="M24 51 C31 55, 44 56, 62 58"
        stroke="#e2e8f0"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Divisórias entre os dedos */}
      <path
        d="M46 28.5 L57 29 M46 45.5 L58 46"
        stroke="#1e293b"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* 3 traços característicos no dorso da mão */}
      <path
        d="M27 31 L39 30"
        stroke="#1e293b"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M27 38 L41 38"
        stroke="#1e293b"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M27 45 L39 46"
        stroke="#1e293b"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BracoEMaoDireitaAnimada({
  anguloCentroDeg,
  jogando = false,
  cartaNaMao = null,
  ehVezDele = false,
}) {
  return (
    <div
      style={{
        transform: `rotate(${anguloCentroDeg}deg)`,
        transformOrigin: '0px 0px',
      }}
      className="pointer-events-none select-none relative w-0 h-0"
    >
      {/* PARTE 1 DO BRAÇO (COR DE PELE): Sempre ancorada na base (idêntica ao braço esquerdo) */}
      <div
        style={{
          background: 'linear-gradient(180deg, #f6c49b 0%, #e5a170 65%, #cf8450 100%)',
        }}
        className="absolute -left-2 -top-2 w-8 h-3.5 rounded-full border-[2.5px] border-slate-900 shadow"
      />

      {jogando ? (
        /* PARTE 2 DO BRAÇO (COR DE PELE): Estica até a mesa na vez de jogar e depois recolhe */
        <div
          style={{
            background: 'linear-gradient(180deg, #f6c49b 0%, #e5a170 65%, #cf8450 100%)',
          }}
          className="absolute left-3 -top-2 h-3.5 rounded-r-full border-y-[2.5px] border-r-[2.5px] border-slate-900 shadow anim-braco-esticar"
        >
          {/* Mão direita grande na ponta do braço esticado */}
          <div className="absolute -right-11 sm:-right-12 -top-4 w-11 h-11 sm:w-12 sm:h-12 drop-shadow-[0_6px_8px_rgba(0,0,0,0.55)] anim-mao-esticar">
            {cartaNaMao && (
              <div className="absolute left-5 top-1 z-0 anim-carta-na-mao">
                <CartaUno carta={cartaNaMao} tamanho="xs" disabled comSom={false} />
              </div>
            )}
            <SvgMaoCartunesca className="w-full h-full relative z-10" />
          </div>
        </div>
      ) : (
        /* EM REPOUSO: Exatamente igual ao braço esquerdo */
        <div
          className={`absolute left-3 -top-6 w-11 h-11 sm:w-12 sm:h-12 drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)] transition-transform duration-300 ${
            ehVezDele ? 'scale-105 translate-x-1' : ''
          }`}
        >
          <SvgMaoCartunesca className="w-full h-full" />
        </div>
      )}
    </div>
  );
}

function MaoEsquerdaBase({ anguloCentroDeg, ehVezDele = false }) {
  return (
    <div
      style={{
        transform: `rotate(${anguloCentroDeg}deg)`,
        transformOrigin: '0px 0px',
      }}
      className="pointer-events-none select-none relative w-0 h-0"
    >
      {/* Pequeno antebraço em tom de pele ancorado na base esquerda */}
      <div
        style={{
          background: 'linear-gradient(180deg, #f6c49b 0%, #e5a170 65%, #cf8450 100%)',
        }}
        className="absolute -left-2 -top-2 w-8 h-3.5 rounded-full border-[2.5px] border-slate-900 shadow"
      />
      {/* Mão esquerda cartunesca grande descansando na borda */}
      <div
        className={`absolute left-3 -top-6 w-11 h-11 sm:w-12 sm:h-12 drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)] transition-transform duration-300 ${
          ehVezDele ? 'scale-105 translate-x-1' : ''
        }`}
      >
        <SvgMaoCartunesca espelhada className="w-full h-full" />
      </div>
    </div>
  );
}

// =====================================================================
// COMPONENTE PRINCIPAL DO JOGO UNO (2 A 10 JOGADORES)
// =====================================================================
export default function UnoGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('AGUARDANDO_INICIO'); // 'AGUARDANDO_INICIO' | 'JOGANDO' | 'FINALIZADO'
  const [jogadores, setJogadores] = useState([]);
  const [maos, setMaos] = useState({});
  const [monteCount, setMonteCount] = useState(0);
  const [cartaTopo, setCartaTopo] = useState(null);
  const [corAtiva, setCorAtiva] = useState('vermelho');
  const [direcao, setDirecao] = useState(1); // 1 = horário, -1 = anti-horário
  const [turnoIndex, setTurnoIndex] = useState(0);
  const [aguardandoCor, setAguardandoCor] = useState(false);
  const [comprouNaVez, setComprouNaVez] = useState(false);
  const [numeroPartida, setNumeroPartida] = useState(1);
  const [classificacao, setClassificacao] = useState([]);
  const [placarGeral, setPlacarGeral] = useState({});
  const [avisoLocal, setAvisoLocal] = useState('');
  const [mudo, setMudo] = useState(() => estaMudo());

  // Estados de animação intuitiva (acerto, erro e esticada da mão até a mesa)
  const [bannerJogada, setBannerJogada] = useState(null);
  const [jogadaAnimada, setJogadaAnimada] = useState(null); // { autorId, autorNome, carta, key }
  const [cartaArremessada, setCartaArremessada] = useState(null);
  const ultimoAnimTsRef = useRef(null);
  const totalNaSalaAnteriorRef = useRef(0);
  const direcaoAnteriorRef = useRef(1);

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;
  const totalNaSala = Math.max(totalJogadores, jogadores.length);

  // Trilha sonora própria do UNO Oficial
  useEffect(() => {
    iniciarTrilha('uno');
    return () => pararTrilha();
  }, []);

  // Som discreto quando um novo jogador entra na sala
  useEffect(() => {
    if (totalNaSalaAnteriorRef.current > 0 && totalNaSala > totalNaSalaAnteriorRef.current) {
      tocarSom('entrada');
    }
    totalNaSalaAnteriorRef.current = totalNaSala;
  }, [totalNaSala]);

  const handleAlternarSom = () => {
    const novoMudo = alternarMudo();
    setMudo(novoMudo);
    if (!novoMudo) {
      iniciarTrilha('uno');
      tocarSom('clique');
    }
  };

  const dispararAnimacaoFeedback = (anim) => {
    if (!anim || !anim.texto) return;
    if (anim.ts && ultimoAnimTsRef.current === anim.ts) return;
    if (anim.ts) ultimoAnimTsRef.current = anim.ts;

    const animKey = anim.ts || Date.now() + Math.random();

    // Efeitos sonoros sincronizados com o resultado da jogada
    if (anim.tipo === 'erro') {
      tocarSom('erro');
    } else if (anim.tipo === 'uno') {
      tocarSom('alerta');
    } else if (anim.tipo === 'acerto') {
      const tipoCarta = anim.carta?.tipo;
      if (tipoCarta === 'mais2' || tipoCarta === 'coringa4') {
        tocarSom('acerto', { combo: 5 });
      } else if (tipoCarta === 'inverter' || tipoCarta === 'bloquear') {
        tocarSom('troca-papel');
      } else {
        tocarSom('acerto', { combo: 2 });
      }
    }

    setBannerJogada({
      tipo: anim.tipo || 'acerto',
      texto: anim.texto,
      key: animKey,
    });

    const jogouCarta =
      Boolean(anim.autorId) &&
      (anim.tipo === 'acerto' || (anim.tipo === 'uno' && Boolean(anim.carta)));

    if (jogouCarta) {
      setJogadaAnimada({
        autorId: anim.autorId,
        autorNome: anim.autorNome || '',
        carta: anim.carta || null,
        key: animKey,
      });

      // Dispara o pouso da carta na mesa exatamente no ápice em que a mão esticada solta a carta
      setTimeout(() => {
        if (anim.carta) {
          tocarSom('peca-mover');
          setCartaArremessada({
            carta: anim.carta,
            autorNome: anim.autorNome || '',
            key: animKey,
          });
        }
      }, 460);

      // Finaliza o ciclo esticar -> jogar -> recolher
      setTimeout(() => {
        setJogadaAnimada((atual) => (atual && atual.key === animKey ? null : atual));
        setCartaArremessada((atual) => (atual && atual.key === animKey ? null : atual));
      }, 1150);
    }

    setTimeout(() => {
      setBannerJogada((atual) => (atual && atual.texto === anim.texto ? null : atual));
    }, 2800);
  };

  const aplicarEstadoServidor = (dados) => {
    if (!dados) return;

    if (dados.fase) {
      setFase((faseAnterior) => {
        if (dados.fase !== faseAnterior) {
          if (dados.fase === 'JOGANDO' && faseAnterior === 'AGUARDANDO_INICIO') {
            tocarSom('inicio-partida');
          } else if (dados.fase === 'FINALIZADO' && Array.isArray(dados.classificacao) && dados.classificacao.length > 0) {
            const primeiro = dados.classificacao[0];
            tocarSom(primeiro.id === socket?.id ? 'vitoria' : 'derrota');
          }
        }
        return dados.fase;
      });
    }

    if (Array.isArray(dados.jogadores)) setJogadores(dados.jogadores);
    if (dados.maos) setMaos(dados.maos);
    if (typeof dados.monteCount === 'number') {
      setMonteCount(dados.monteCount);
    } else if (Array.isArray(dados.monte)) {
      setMonteCount(dados.monte.length);
    }
    if (dados.cartaTopo !== undefined) setCartaTopo(dados.cartaTopo);
    if (dados.corAtiva) setCorAtiva(dados.corAtiva);
    if (dados.direcao === 1 || dados.direcao === -1) {
      if (direcaoAnteriorRef.current !== dados.direcao) {
        direcaoAnteriorRef.current = dados.direcao;
      }
      setDirecao(dados.direcao);
    }
    if (typeof dados.turnoIndex === 'number') setTurnoIndex(dados.turnoIndex);
    if (typeof dados.aguardandoCor === 'boolean') setAguardandoCor(dados.aguardandoCor);
    if (typeof dados.comprouNaVez === 'boolean') setComprouNaVez(dados.comprouNaVez);
    if (typeof dados.numeroPartida === 'number') setNumeroPartida(dados.numeroPartida);
    if (Array.isArray(dados.classificacao)) setClassificacao(dados.classificacao);
    if (dados.placarGeral) setPlacarGeral(dados.placarGeral);
    if (dados.ultimaAnimacao) dispararAnimacaoFeedback(dados.ultimaAnimacao);
    setAvisoLocal('');
  };

  useEffect(() => {
    if (!socket) return;

    const aoAtualizarJogo = (dados) => aplicarEstadoServidor(dados);
    const aoEstadoUno = (dados) => aplicarEstadoServidor(dados);
    const aoErro = ({ mensagem }) => {
      if (mensagem) {
        tocarSom('erro');
        setAvisoLocal(mensagem);
      }
    };

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-uno', aoEstadoUno);
    socket.on('erro', aoErro);

    socket.emit('sincronizar-uno', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-uno', aoEstadoUno);
      socket.off('erro', aoErro);
    };
  }, [socket, codigoSala]);

  // =====================================================================
  // DADOS DERIVADOS DA PARTIDA
  // =====================================================================
  const jogadorDaVez = jogadores[turnoIndex] || null;
  const minhaVez = fase === 'JOGANDO' && jogadorDaVez?.id === socket?.id;
  const minhaMao = maos[socket?.id] || [];
  const meuJogador = jogadores.find((j) => j.id === socket?.id) || null;

  // Quem começa a próxima partida (1ª = Admin; seguintes = ordem de chegada)
  const indiceProximoInicial =
    jogadores.length > 0 ? (numeroPartida - 1) % jogadores.length : 0;
  const jogadorQueInicia = jogadores[indiceProximoInicial] || jogadores[0] || null;

  // Posicionamento dos jogadores ao redor da Mesa Grande e Redonda
  // O jogador local fica sempre na base (6 horas / 90°) para facilitar a visualização
  const assentosMesaRedonda = useMemo(() => {
    const n = jogadores.length;
    if (n === 0) return [];
    const meuIdx = jogadores.findIndex((j) => j.id === socket?.id);
    const offsetBase = meuIdx >= 0 ? meuIdx : 0;

    return jogadores.map((jog, idxReal) => {
      const idxRelativo = (idxReal - offsetBase + n) % n;
      const anguloRad = Math.PI / 2 + (idxRelativo * Math.PI * 2) / n;
      const raioPct = n <= 4 ? 39 : 41.5;
      const leftPct = 50 + Math.cos(anguloRad) * raioPct;
      const topPct = 50 + Math.sin(anguloRad) * raioPct;

      // Vetor unitário apontando da base do jogador para o centro da mesa (50%, 50%)
      const dirCentroX = -Math.cos(anguloRad);
      const dirCentroY = -Math.sin(anguloRad);
      const anguloParaCentroDeg = (Math.atan2(dirCentroY, dirCentroX) * 180) / Math.PI;

      return {
        ...jog,
        idxReal,
        idxRelativo,
        leftPct,
        topPct,
        anguloParaCentroDeg,
        qtdCartas: (maos[jog.id] || []).length,
      };
    });
  }, [jogadores, maos, socket?.id]);

  // =====================================================================
  // AÇÕES DO JOGADOR E DO ADMIN
  // =====================================================================
  const iniciarPartidaAdmin = () => {
    if (!souAdmin) return;
    if (totalNaSala < 2) {
      tocarSom('erro');
      setAvisoLocal('São necessários pelo menos 2 jogadores na sala para iniciar.');
      return;
    }
    const baralho = criarBaralhoUno108();
    socket?.emit('iniciar-uno', { codigoSala, baralho });
  };

  const jogarCarta = (carta) => {
    if (!minhaVez) {
      tocarSom('erro');
      setAvisoLocal('Aguarde a sua vez para jogar uma carta!');
      return;
    }
    if (aguardandoCor) {
      tocarSom('erro');
      setAvisoLocal('Escolha primeiro a cor do Coringa!');
      return;
    }
    setAvisoLocal('');
    socket?.emit('jogar-carta-uno', { codigoSala, cartaId: carta.id });
  };

  const escolherCorCoringa = (corEscolhida, idxCor = 0) => {
    if (!minhaVez || !aguardandoCor) return;
    tocarSom('selecionar', { tom: idxCor + 2 });
    socket?.emit('escolher-cor-uno', { codigoSala, cor: corEscolhida });
  };

  const comprarCartaMonte = () => {
    if (!minhaVez) {
      tocarSom('erro');
      setAvisoLocal('Você só pode comprar cartas na sua vez!');
      return;
    }
    if (aguardandoCor) {
      tocarSom('erro');
      setAvisoLocal('Escolha primeiro a cor do Coringa!');
      return;
    }
    if (comprouNaVez) {
      tocarSom('erro');
      setAvisoLocal('Você já comprou uma carta nesta rodada. Jogue ou passe a vez.');
      return;
    }
    tocarSom('troca-papel');
    setAvisoLocal('');
    socket?.emit('comprar-carta-uno', { codigoSala });
  };

  const passarVez = () => {
    if (!minhaVez || !comprouNaVez || aguardandoCor) return;
    tocarSom('clique');
    socket?.emit('passar-vez-uno', { codigoSala });
  };

  const gritarUno = () => {
    if (!meuJogador || meuJogador.finalizado) return;
    tocarSom('alerta');
    socket?.emit('gritar-uno', { codigoSala });
  };

  const iniciarNovaPartidaAdmin = () => {
    if (!souAdmin) return;
    tocarSom('troca-papel');
    const baralho = criarBaralhoUno108();
    socket?.emit('nova-rodada-uno', { codigoSala, baralho });
  };

  const infoCorAtual = CORES_UNO[corAtiva] || CORES_UNO.vermelho;

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-3 sm:p-4 relative">
      <style>{`
        :root {
          --alcance-braco-uno: clamp(96px, 24vw, 165px);
        }
        @keyframes unoAcertoPop {
          0% { transform: scale(0.86); opacity: 0; }
          60% { transform: scale(1.04); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes unoErroShake {
          0%, 100% { transform: translateX(0); }
          18% { transform: translateX(-7px); }
          36% { transform: translateX(7px); }
          54% { transform: translateX(-5px); }
          72% { transform: translateX(5px); }
        }
        @keyframes unoCartaVoando {
          0% { transform: scale(1.18) rotate(-8deg); opacity: 0.85; }
          60% { transform: scale(0.96) rotate(3deg); opacity: 1; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        @keyframes unoOndaMesa {
          0% { transform: scale(0.7); opacity: 0.85; }
          100% { transform: scale(1.65); opacity: 0; }
        }
        /* Parte 2 do braço direito (cor de pele): sai da base, estica até a mesa e recolhe */
        @keyframes unoBracoEsticaRecolhe {
          0% { width: 12px; }
          40% { width: var(--alcance-braco-uno); }
          55% { width: var(--alcance-braco-uno); }
          100% { width: 12px; }
        }
        /* Mão cartunesca grande dá um leve impulso ao soltar a carta na mesa */
        @keyframes unoMaoSoltaCarta {
          0% { transform: scale(1) rotate(0deg); }
          40% { transform: scale(1.16) rotate(-6deg); }
          48% { transform: scale(1.2) rotate(8deg); }
          60% { transform: scale(1.06) rotate(0deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        /* Carta acompanhando a ponta da mão até ser largada na mesa */
        @keyframes unoCartaNaMao {
          0% { opacity: 1; transform: scale(1) rotate(12deg); }
          43% { opacity: 1; transform: scale(1.08) rotate(4deg); }
          49% { opacity: 0; transform: scale(0.95) rotate(0deg); }
          100% { opacity: 0; }
        }
        .anim-uno-acerto {
          animation: unoAcertoPop 0.42s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-uno-erro {
          animation: unoErroShake 0.45s ease-in-out;
        }
        .anim-uno-carta-mesa {
          animation: unoCartaVoando 0.4s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-uno-onda-mesa {
          animation: unoOndaMesa 0.65s ease-out forwards;
        }
        .anim-braco-esticar {
          animation: unoBracoEsticaRecolhe 1.1s cubic-bezier(0.25, 1, 0.35, 1) forwards;
        }
        .anim-mao-esticar {
          animation: unoMaoSoltaCarta 1.1s cubic-bezier(0.25, 1, 0.35, 1) forwards;
        }
        .anim-carta-na-mao {
          animation: unoCartaNaMao 1.1s ease-out forwards;
        }
      `}</style>

      <button
        type="button"
        onClick={voltarHome}
        className="absolute top-4 left-4 flex items-center gap-2 text-slate-400 hover:text-white transition cursor-pointer z-20"
      >
        <ArrowLeft size={20} /> Sair da Sala
      </button>

      <button
        type="button"
        onClick={handleAlternarSom}
        title={mudo ? 'Ativar trilha e efeitos sonoros' : 'Silenciar jogo'}
        className="absolute top-4 right-4 flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-full text-xs text-slate-300 transition cursor-pointer z-20"
      >
        {mudo ? (
          <VolumeX size={16} className="text-rose-400" />
        ) : (
          <Volume2 size={16} className="text-emerald-400" />
        )}
        <span className="hidden sm:inline">{mudo ? 'Mudo' : 'Som'}</span>
      </button>

      <div className="bg-slate-800 p-4 sm:p-6 rounded-2xl shadow-2xl max-w-6xl w-full border border-slate-700 mt-8 sm:mt-4">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-amber-400 flex items-center gap-2">
            <Sparkles className="text-red-400" /> UNO Oficial
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            {meuJogador && (
              <span className="bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs font-semibold text-emerald-300">
                Ordem #{meuJogador.ordemChegada}: {meuJogador.nome}
              </span>
            )}
            <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
              <Users size={14} /> {totalNaSala} / 10 jogadores
            </span>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400 mb-4">
          Sala: <span className="font-mono text-amber-300 font-bold">{codigoSala}</span> · Partida #
          {numeroPartida} · Baralho completo de 108 cartas · Vence quem zerar as cartas primeiro!
        </div>

        {avisoLocal && (
          <div className="mb-4 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs rounded-xl px-3.5 py-2.5 text-center">
            {avisoLocal}
          </div>
        )}

        {/* =============================================================== */}
        {/* ETAPA 1: SALA DE ESPERA (ORDEM DE CHEGADA E INÍCIO PELO ADMIN)  */}
        {/* =============================================================== */}
        {fase === 'AGUARDANDO_INICIO' && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 sm:p-6 space-y-6">
            <div className="text-center space-y-1">
              <h2 className="text-lg font-bold text-amber-300">
                Mesa Redonda Preparada (Ordem de Chegada)
              </h2>
              <p className="text-xs text-slate-400">
                Cada jogador recebe <strong>7 cartas</strong>. Na 1ª partida o{' '}
                <strong>Admin</strong> começa; nas seguintes, a abertura passa para o próximo
                jogador pela ordem de chegada!
              </p>
            </div>

            {/* Lista de jogadores ordenados por chegada (1º ao 10º) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {jogadores.map((j, idx) => {
                const ehInicial = idx === indiceProximoInicial;
                return (
                  <div
                    key={j.id}
                    className={`rounded-xl p-3 border flex items-center justify-between gap-2 ${
                      j.id === socket?.id
                        ? 'bg-emerald-500/15 border-emerald-400/60'
                        : 'bg-slate-800 border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono text-amber-300 block">
                        Chegada #{j.ordemChegada || idx + 1}
                      </span>
                      <strong className="text-sm text-slate-100 truncate block">
                        {j.nome} {j.id === socket?.id ? '(Você)' : ''}
                      </strong>
                    </div>
                    {ehInicial && (
                      <span
                        title="Inicia esta partida"
                        className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded-full shrink-0"
                      >
                        Abre
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Amostra das cartas oficiais usando CartaUno.jsx */}
            <div className="flex flex-wrap items-center justify-center gap-3 py-2">
              <CartaUno
                carta={{ id: 'demo-1', cor: 'vermelho', tipo: 'numero', valor: '7' }}
                tamanho="sm"
                onClick={() => {}}
              />
              <CartaUno
                carta={{ id: 'demo-2', cor: 'azul', tipo: 'mais2', valor: '+2' }}
                tamanho="sm"
                onClick={() => {}}
              />
              <CartaUno
                carta={{ id: 'demo-3', cor: 'verde', tipo: 'inverter', valor: 'inverter' }}
                tamanho="sm"
                onClick={() => {}}
              />
              <CartaUno
                carta={{ id: 'demo-4', cor: 'amarelo', tipo: 'bloquear', valor: 'bloquear' }}
                tamanho="sm"
                onClick={() => {}}
              />
              <CartaUno
                carta={{ id: 'demo-5', cor: 'preto', tipo: 'coringa4', valor: 'coringa4' }}
                tamanho="sm"
                onClick={() => {}}
              />
              <CartaUno verso tamanho="sm" onClick={() => {}} />
            </div>

            {/* Botão exclusivo do Admin para iniciar */}
            <div className="text-center">
              {souAdmin ? (
                <button
                  type="button"
                  onClick={iniciarPartidaAdmin}
                  disabled={totalNaSala < 2}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold px-7 py-3.5 rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-lg"
                >
                  <Play size={18} />
                  {totalNaSala < 2
                    ? 'Aguardando pelo menos 2 jogadores...'
                    : `Iniciar Partida (${totalNaSala} jogadores)`}
                </button>
              ) : (
                <p className="text-xs text-amber-300 animate-pulse">
                  Aguardando o Admin iniciar a partida (abertura com{' '}
                  <strong>{jogadorQueInicia?.nome || 'Admin'}</strong>)...
                </p>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* ETAPA 2 E 3: MESA GRANDE E REDONDA + MÃO + CLASSIFICAÇÃO        */}
        {/* =============================================================== */}
        {fase !== 'AGUARDANDO_INICIO' && (
          <div className="space-y-4">
            {/* Banner de Vitória Final (quando resta apenas 1 jogador com cartas) */}
            {fase === 'FINALIZADO' && classificacao.length > 0 && (
              <div className="bg-slate-900 border-2 border-amber-400/70 rounded-2xl p-4 text-center space-y-2.5 shadow-[0_0_25px_rgba(251,191,36,0.18)]">
                <div className="flex items-center justify-center gap-2 text-base sm:text-xl font-extrabold text-amber-300">
                  <Trophy size={26} className="text-amber-400 shrink-0 animate-bounce" />
                  <span>
                    {classificacao[0].nome} terminou em 1º lugar e venceu a partida!
                  </span>
                </div>

                {souAdmin ? (
                  <button
                    type="button"
                    onClick={iniciarNovaPartidaAdmin}
                    className="bg-emerald-600 hover:bg-emerald-500 transition font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw size={16} /> Nova Partida (Próximo na ordem inicia)
                  </button>
                ) : (
                  <p className="text-xs text-slate-400">
                    Aguardando o Admin iniciar a próxima partida...
                  </p>
                )}
              </div>
            )}

            {/* Banner animado de Acerto ou Erro de Carta */}
            {bannerJogada && (
              <div
                key={bannerJogada.key}
                className={`rounded-xl px-4 py-2.5 text-center text-xs sm:text-sm font-bold border flex items-center justify-center gap-2 ${
                  bannerJogada.tipo === 'erro'
                    ? 'anim-uno-erro bg-rose-500/20 border-rose-400 text-rose-200'
                    : bannerJogada.tipo === 'uno'
                    ? 'anim-uno-acerto bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'anim-uno-acerto bg-emerald-500/20 border-emerald-400 text-emerald-200'
                }`}
              >
                {bannerJogada.tipo === 'erro' ? (
                  <XCircle size={18} className="text-rose-400 shrink-0" />
                ) : (
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                )}
                <span>{bannerJogada.texto}</span>
              </div>
            )}

            {/* Barra de Status do Turno, Cor Ativa e Direção */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Vez atual:</span>
                <strong
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    minhaVez
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 animate-pulse'
                      : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  {fase === 'FINALIZADO'
                    ? 'Partida encerrada'
                    : minhaVez
                    ? 'Sua vez de jogar!'
                    : `${jogadorDaVez?.nome || '...'} (#${jogadorDaVez?.ordemChegada || 1})`}
                </strong>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                  <span className="text-slate-400">Cor ativa:</span>
                  <span
                    className={`w-3 h-3 rounded-full ${infoCorAtual.bg} border border-white`}
                  />
                  <strong className={infoCorAtual.text}>{infoCorAtual.nome}</strong>
                </span>

                <span className="inline-flex items-center gap-1 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700 text-slate-300">
                  <RefreshCw
                    size={13}
                    className={direcao === 1 ? 'text-sky-400' : 'text-amber-400 -scale-x-100'}
                  />
                  {direcao === 1 ? 'Sentido Horário' : 'Anti-horário'}
                </span>
              </div>
            </div>

            {/* Grade Principal: Mesa Grande Redonda + Tabela de Classificação / Placar Geral */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* COLUNA DA MESA GRANDE E REDONDA + MÃO DO JOGADOR */}
              <div className="lg:col-span-8 space-y-4">
                {/* MESA GRANDE E REDONDA */}
                <div className="relative w-full max-w-[650px] aspect-square mx-auto flex items-center justify-center select-none">
                  {/* Superfície Circular da Mesa */}
                  <div
                    style={{
                      boxShadow: `0 0 45px ${infoCorAtual.glow}, inset 0 0 60px rgba(2, 6, 23, 0.85)`,
                    }}
                    className={`w-[92%] h-[92%] rounded-full bg-gradient-to-br from-emerald-900 via-teal-950 to-slate-950 border-[10px] border-amber-900/80 ring-4 ${infoCorAtual.ring} relative flex items-center justify-center transition-all duration-500`}
                  >
                    {/* Anel decorativo interno da mesa */}
                    <div className="w-[74%] h-[74%] rounded-full border border-dashed border-emerald-400/25 pointer-events-none" />

                    {/* CENTRO DA MESA: MONTE DE CARTAS RESTANTES + PILHA DE DESCARTE */}
                    <div className="absolute flex items-center justify-center gap-5 sm:gap-8 z-10">
                      {/* MONTE DE COMPRAS + QUANTIDADE RESTANTE */}
                      <div className="flex flex-col items-center gap-1.5">
                        <button
                          type="button"
                          onClick={comprarCartaMonte}
                          disabled={!minhaVez || aguardandoCor || comprouNaVez}
                          title={
                            minhaVez && !comprouNaVez
                              ? 'Clique para comprar 1 carta do monte'
                              : 'Monte de compras'
                          }
                          className={`relative group transition-transform ${
                            minhaVez && !aguardandoCor && !comprouNaVez
                              ? 'hover:scale-105 cursor-pointer ring-2 ring-amber-400 rounded-xl'
                              : 'cursor-default'
                          }`}
                        >
                          {/* Efeito de pilha 3D no monte */}
                          {monteCount > 2 && (
                            <div className="absolute -top-1.5 -left-1.5 opacity-70 pointer-events-none">
                              <CartaUno verso tamanho="md" comSom={false} />
                            </div>
                          )}
                          {monteCount > 1 && (
                            <div className="absolute -top-0.5 -left-0.5 opacity-85 pointer-events-none">
                              <CartaUno verso tamanho="md" comSom={false} />
                            </div>
                          )}
                          <CartaUno verso tamanho="md" comSom={false} />
                        </button>

                        <span className="bg-slate-950/90 border border-slate-700 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold text-amber-300 flex items-center gap-1 shadow">
                          <Layers size={11} /> Monte: {monteCount}
                        </span>
                      </div>

                      {/* DESCARTE (CARTA ATUAL NA MESA) */}
                      <div className="flex flex-col items-center gap-1.5 relative">
                        <div className="relative">
                          {cartaArremessada && (
                            <div
                              key={`onda-${cartaArremessada.key}`}
                              className={`absolute inset-0 rounded-xl border-4 ${infoCorAtual.border} pointer-events-none anim-uno-onda-mesa`}
                            />
                          )}
                          {cartaTopo ? (
                            <div
                              key={cartaArremessada?.key || cartaTopo.id}
                              className={cartaArremessada ? 'anim-uno-carta-mesa' : ''}
                            >
                              <CartaUno
                                carta={cartaTopo}
                                tamanho="md"
                                corAtiva={corAtiva}
                                disabled
                                comSom={false}
                              />
                            </div>
                          ) : (
                            <div className="w-20 h-28 sm:w-24 sm:h-36 rounded-xl border-2 border-dashed border-slate-600 flex items-center justify-center text-[10px] text-slate-400">
                              Mesa
                            </div>
                          )}
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shadow bg-slate-950/90 ${infoCorAtual.border} ${infoCorAtual.text}`}
                        >
                          Cor: {infoCorAtual.nome}
                        </span>
                      </div>
                    </div>

                    {/* POSICIONAMENTO DOS JOGADORES (2 A 10) AO REDOR DA MESA REDONDA */}
                    {assentosMesaRedonda.map((assento) => {
                      const ehVezDele =
                        fase === 'JOGANDO' && jogadorDaVez?.id === assento.id;
                      const ehEu = assento.id === socket?.id;
                      const jogandoAgora = jogadaAnimada?.autorId === assento.id;
                      const maxMiniCartas = Math.min(assento.qtdCartas, 7);

                      return (
                        <div
                          key={assento.id}
                          style={{
                            left: `${assento.leftPct}%`,
                            top: `${assento.topPct}%`,
                            transform: 'translate(-50%, -50%)',
                          }}
                          className={`absolute flex flex-col items-center gap-1 ${
                            jogandoAgora ? 'z-30' : 'z-20'
                          }`}
                        >
                          {/* Âncora das Mãos Cartunescas Grandes e Braços Simétricos em Tom de Pele */}
                          <div className="relative w-28 h-8 flex items-center justify-center pointer-events-none">
                            {/* Braço e Mão Esquerda */}
                            <div className="absolute left-3 top-2">
                              <MaoEsquerdaBase
                                anguloCentroDeg={assento.anguloParaCentroDeg}
                                ehVezDele={ehVezDele}
                              />
                            </div>

                            {/* Braço e Mão Direita (igual ao esquerdo em repouso; estica apenas na vez ao jogar) */}
                            <div
                              key={jogandoAgora ? jogadaAnimada.key : `idle-${assento.id}`}
                              className="absolute right-4 top-2"
                            >
                              <BracoEMaoDireitaAnimada
                                anguloCentroDeg={assento.anguloParaCentroDeg}
                                jogando={jogandoAgora}
                                cartaNaMao={jogandoAgora ? jogadaAnimada.carta : null}
                                ehVezDele={ehVezDele}
                              />
                            </div>
                          </div>

                          {/* Cartas viradas do jogador na mesa (ou badge de finalizado) */}
                          {assento.finalizado ? (
                            <span className="bg-amber-400 text-slate-950 font-extrabold text-[10px] px-2 py-0.5 rounded-full shadow flex items-center gap-1">
                              <Crown size={11} /> {assento.posicaoFinal}º Lugar
                            </span>
                          ) : (
                            <div className="flex items-center justify-center -space-x-4 h-11">
                              {Array.from({ length: maxMiniCartas }).map((_, idxCarta) => (
                                <CartaUno
                                  key={idxCarta}
                                  verso
                                  tamanho="xs"
                                  comSom={false}
                                  className="shadow-sm"
                                />
                              ))}
                            </div>
                          )}

                          {/* Etiqueta do jogador na mesa */}
                          <div
                            className={`px-2.5 py-1 rounded-xl border text-[11px] leading-tight text-center shadow-lg backdrop-blur-sm whitespace-nowrap transition-all duration-300 ${
                              ehVezDele
                                ? 'bg-emerald-600/95 border-emerald-300 text-white ring-2 ring-emerald-300/70 scale-105'
                                : ehEu
                                ? 'bg-slate-900/95 border-amber-400/70 text-amber-200'
                                : 'bg-slate-900/90 border-slate-700 text-slate-200'
                            }`}
                          >
                            <div className="font-bold flex items-center justify-center gap-1">
                              <span className="font-mono text-[10px] opacity-80">
                                #{assento.ordemChegada}
                              </span>
                              <span>{ehEu ? `${assento.nome} (Você)` : assento.nome}</span>
                            </div>

                            {!assento.finalizado && (
                              <div className="text-[10px] font-mono opacity-90 flex items-center justify-center gap-1">
                                <span>
                                  {assento.qtdCartas}{' '}
                                  {assento.qtdCartas === 1 ? 'carta' : 'cartas'}
                                </span>
                                {assento.qtdCartas === 1 && (
                                  <span className="bg-red-600 text-white px-1 rounded font-black animate-bounce">
                                    UNO!
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* MODAL DE ESCOLHA DE COR DO CORINGA / CORINGA +4 */}
                {minhaVez && aguardandoCor && (
                  <div className="bg-slate-950/95 border-2 border-purple-400 rounded-2xl p-4 text-center space-y-3 shadow-2xl">
                    <p className="text-sm font-bold text-purple-200">
                      Escolha a nova cor para continuar a partida:
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-md mx-auto">
                      {LISTA_CORES_BASE.map((corKey, idxCor) => {
                        const c = CORES_UNO[corKey];
                        return (
                          <button
                            key={corKey}
                            type="button"
                            onClick={() => escolherCorCoringa(corKey, idxCor)}
                            className={`${c.bg} hover:opacity-90 text-white font-extrabold py-2.5 px-3 rounded-xl shadow-lg border-2 border-white/70 cursor-pointer transition transform hover:scale-105`}
                          >
                            {c.nome}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* MÃO DO JOGADOR LOCAL (SUAS CARTAS VISÍVEIS + AÇÕES) */}
                <div
                  className={`bg-slate-900 border rounded-2xl p-4 space-y-3 transition-all duration-300 ${
                    minhaVez && !aguardandoCor
                      ? 'border-emerald-400/70 shadow-[0_0_24px_rgba(16,185,129,0.14)]'
                      : 'border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
                      <span>Suas Cartas ({minhaMao.length}):</span>
                      {minhaVez && !aguardandoCor && (
                        <span className="text-[11px] text-emerald-300 font-normal">
                          Clique em uma carta para jogar (se errar a combinação, passa a vez!)
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {minhaMao.length > 0 && minhaMao.length <= 2 && !meuJogador?.finalizado && (
                        <button
                          type="button"
                          onClick={gritarUno}
                          className="bg-red-600 hover:bg-red-500 text-white font-black text-xs px-3 py-1.5 rounded-xl inline-flex items-center gap-1 cursor-pointer shadow"
                        >
                          <Volume2 size={14} /> Gritar UNO!
                        </button>
                      )}

                      {minhaVez && !aguardandoCor && !comprouNaVez && (
                        <button
                          type="button"
                          onClick={comprarCartaMonte}
                          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-xl inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Layers size={14} /> Comprar Carta
                        </button>
                      )}

                      {minhaVez && !aguardandoCor && comprouNaVez && (
                        <button
                          type="button"
                          onClick={passarVez}
                          className="bg-slate-700 hover:bg-slate-600 text-white font-semibold text-xs px-3 py-1.5 rounded-xl cursor-pointer"
                        >
                          Passar a Vez
                        </button>
                      )}
                    </div>
                  </div>

                  {meuJogador?.finalizado ? (
                    <div className="text-center py-4 text-xs text-amber-300 font-semibold">
                      Você já zerou todas as suas cartas e garantiu o{' '}
                      <strong>{meuJogador.posicaoFinal}º lugar</strong>! Aguarde os demais
                      jogadores terminarem.
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 pt-1">
                      {minhaMao.map((carta) => {
                        const podeJogar =
                          minhaVez &&
                          !aguardandoCor &&
                          cartaUnoCompativel(carta, cartaTopo, corAtiva);

                        return (
                          <CartaUno
                            key={carta.id}
                            carta={carta}
                            tamanho="md"
                            jogavel={podeJogar}
                            disabled={!minhaVez || aguardandoCor}
                            onClick={() => jogarCarta(carta)}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* COLUNA DIREITA: CLASSIFICAÇÃO (1º AO 10º) + PLACAR GERAL DE PONTOS */}
              <div className="lg:col-span-4 space-y-4">
                {/* 1. TABELA DE CLASSIFICAÇÃO DA PARTIDA */}
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Medal size={15} className="text-amber-400" /> Classificação (1º ao{' '}
                      {jogadores.length}º)
                    </h2>
                    <span className="text-[11px] text-slate-400">Partida #{numeroPartida}</span>
                  </div>

                  <div className="divide-y divide-slate-800 text-xs">
                    {jogadores.map((jog, idx) => {
                      const itemClassificado = classificacao.find((c) => c.id === jog.id);
                      const qtdCartas = (maos[jog.id] || []).length;

                      return (
                        <div
                          key={jog.id}
                          className={`py-2.5 px-2 flex items-center justify-between gap-2 ${
                            jog.id === socket?.id ? 'bg-slate-800/75 rounded-xl' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center font-mono font-bold text-[11px] shrink-0 ${
                                itemClassificado?.posicao === 1
                                  ? 'bg-amber-400 text-slate-950'
                                  : itemClassificado
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                              }`}
                            >
                              {itemClassificado ? `${itemClassificado.posicao}º` : `#${idx + 1}`}
                            </span>

                            <div className="min-w-0">
                              <div className="font-semibold text-slate-100 truncate">
                                {jog.nome} {jog.id === socket?.id ? '(Você)' : ''}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {itemClassificado
                                  ? itemClassificado.posicao === 1
                                    ? 'Vencedor da rodada!'
                                    : `Finalizou em ${itemClassificado.posicao}º`
                                  : `${qtdCartas} ${qtdCartas === 1 ? 'carta' : 'cartas'} na mão`}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-[10px] text-slate-500 block">Pontos</span>
                            <strong className="font-mono text-emerald-400">
                              +{itemClassificado?.pontosPartida ?? jog.pontosPartida ?? 0}
                            </strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. PLACAR GERAL (PONTOS ACUMULADOS EM TODAS AS PARTIDAS) */}
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <Trophy size={15} className="text-emerald-400" /> Placar Geral (Pontos)
                    </h2>
                    <span className="text-[11px] text-slate-400">Acumulado</span>
                  </div>

                  <div className="divide-y divide-slate-800 text-xs">
                    {jogadores
                      .map((j) => ({
                        id: j.id,
                        nome: j.nome,
                        pontos: placarGeral[j.nome]?.pontos || 0,
                        vitorias: placarGeral[j.nome]?.vitorias || 0,
                      }))
                      .sort((a, b) => b.pontos - a.pontos || b.vitorias - a.vitorias)
                      .map((reg) => (
                        <div
                          key={reg.id}
                          className="py-2 px-1 flex items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-semibold text-slate-200">{reg.nome}</span>
                            <span className="text-[11px] text-slate-400 ml-2">
                              ({reg.vitorias} {reg.vitorias === 1 ? 'vitória' : 'vitórias'})
                            </span>
                          </div>
                          <strong className="font-mono text-amber-400 text-sm">
                            {reg.pontos} pts
                          </strong>
                        </div>
                      ))}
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
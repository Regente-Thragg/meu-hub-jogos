import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  RotateCw,
  Trophy,
  Users,
  Crosshair,
  Shield,
  Shuffle,
  CheckCircle2,
  Flame,
  Waves,
  Skull,
  Volume2,
  VolumeX,
  Anchor,
  Compass,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

const TAMANHO = 10;
const LETRAS_LINHAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const COLUNAS_NUMEROS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Configurações oficiais dos dois padrões
export const MODOS_BATALHA_NAVAL = {
  classico: {
    id: 'classico',
    nome: 'Clássico Moderno (5 navios · 17 casas)',
    descricao: 'Frota oficial de 5 navios. Navios podem encostar lado a lado.',
    permitirEncostar: true,
    frota: [
      { uid: 'pa-1', nome: 'Porta-aviões', tamanho: 5, cor: 'bg-indigo-500 border-indigo-300' },
      { uid: 'en-1', nome: 'Encouraçado', tamanho: 4, cor: 'bg-sky-500 border-sky-300' },
      { uid: 'cr-1', nome: 'Cruzador', tamanho: 3, cor: 'bg-teal-500 border-teal-300' },
      { uid: 'sb-1', nome: 'Submarino', tamanho: 3, cor: 'bg-emerald-500 border-emerald-300' },
      { uid: 'ds-1', nome: 'Destroier', tamanho: 2, cor: 'bg-amber-500 border-amber-300' },
    ],
  },
  tradicional: {
    id: 'tradicional',
    nome: 'Tradicional Papel e Caneta (10 navios · 20 casas)',
    descricao: 'Frota tradicional de 10 navios. Exige 1 casa de distância entre navios.',
    permitirEncostar: false,
    frota: [
      { uid: 'en-1', nome: 'Encouraçado', tamanho: 4, cor: 'bg-sky-500 border-sky-300' },
      { uid: 'cr-1', nome: 'Cruzador #1', tamanho: 3, cor: 'bg-teal-500 border-teal-300' },
      { uid: 'cr-2', nome: 'Cruzador #2', tamanho: 3, cor: 'bg-teal-500 border-teal-300' },
      { uid: 'sb-1', nome: 'Submarino #1', tamanho: 2, cor: 'bg-emerald-500 border-emerald-300' },
      { uid: 'sb-2', nome: 'Submarino #2', tamanho: 2, cor: 'bg-emerald-500 border-emerald-300' },
      { uid: 'sb-3', nome: 'Submarino #3', tamanho: 2, cor: 'bg-emerald-500 border-emerald-300' },
      { uid: 'rb-1', nome: 'Rebocador #1', tamanho: 1, cor: 'bg-amber-500 border-amber-300' },
      { uid: 'rb-2', nome: 'Rebocador #2', tamanho: 1, cor: 'bg-amber-500 border-amber-300' },
      { uid: 'rb-3', nome: 'Rebocador #3', tamanho: 1, cor: 'bg-amber-500 border-amber-300' },
      { uid: 'rb-4', nome: 'Rebocador #4', tamanho: 1, cor: 'bg-amber-500 border-amber-300' },
    ],
  },
};

// ---------------------------------------------------------------------
// ÍCONES DAS PARTES DOS NAVIOS (SVG): proa, meio e popa de cada embarcação
// ---------------------------------------------------------------------
const PALETA_NAVIO = {
  pa: { casco: '#4f46e5', conves: '#a5b4fc' },
  en: { casco: '#0369a1', conves: '#7dd3fc' },
  cr: { casco: '#0f766e', conves: '#5eead4' },
  sb: { casco: '#047857', conves: '#6ee7b7' },
  ds: { casco: '#b45309', conves: '#fcd34d' },
  rb: { casco: '#c2410c', conves: '#fdba74' },
};

function tipoDoNavio(n) {
  const pre = String(n?.uid || '').split('-')[0];
  if (PALETA_NAVIO[pre]) return pre;
  const nome = String(n?.nome || '').toLowerCase();
  if (nome.startsWith('porta')) return 'pa';
  if (nome.startsWith('encou')) return 'en';
  if (nome.startsWith('cruz')) return 'cr';
  if (nome.startsWith('subm')) return 'sb';
  if (nome.startsWith('destr')) return 'ds';
  return 'rb';
}

// A proa fica sempre no fim do navio (direita na horizontal, embaixo na vertical)
function PecaNavio({ tipo, idx, total, orient = 'H', className = '' }) {
  const p = PALETA_NAVIO[tipo] || PALETA_NAVIO.cr;
  const unico = total === 1;
  const proa = !unico && idx === total - 1;
  const popa = !unico && idx === 0;
  const meio = !unico && !proa && !popa && idx === Math.floor((total - 1) / 2);
  const extra = !unico && !proa && !popa && !meio;

  let casco;
  let conves;
  if (tipo === 'sb') {
    casco = unico
      ? 'M6 24 Q6 15 16 15 H34 Q44 15 44 24 Q44 33 34 33 H16 Q6 33 6 24Z'
      : proa
      ? 'M0 15 H30 Q46 15 46 24 Q46 33 30 33 H0Z'
      : popa
      ? 'M48 15 H16 Q4 15 4 24 Q4 33 16 33 H48Z'
      : 'M0 15 H48 V33 H0Z';
  } else {
    casco = unico
      ? 'M3 14 H30 Q46 16 47 24 Q46 32 30 34 H3Z'
      : proa
      ? 'M0 12 H26 Q44 14 48 24 Q44 34 26 36 H0Z'
      : popa
      ? 'M48 12 H12 Q3 12 1 17 V31 Q3 36 12 36 H48Z'
      : 'M0 12 H48 V36 H0Z';
    conves = unico
      ? 'M5 18 H30 Q41 19 43 24 Q41 29 30 30 H5Z'
      : proa
      ? 'M0 17 H26 Q38 18 42 24 Q38 30 26 31 H0Z'
      : popa
      ? 'M48 17 H12 Q5 17 4 20 V28 Q5 31 12 31 H48Z'
      : 'M0 17 H48 V31 H0Z';
  }

  const aviao = tipo === 'pa' && (popa || extra);
  const torreSub = tipo === 'sb' && (meio || (total === 2 && popa));

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      style={{ transform: orient === 'V' ? 'rotate(90deg)' : undefined }}
      aria-hidden="true"
    >
      <path d={casco} fill={p.casco} stroke="#0f172a" strokeOpacity="0.55" strokeWidth="1.5" />
      {tipo === 'sb' ? (
        <rect x={popa ? 10 : 0} y="18" width={48 - (popa ? 10 : 0) - (proa ? 12 : 0)} height="3.5" fill="#fff" opacity="0.18" />
      ) : (
        <path d={conves} fill={p.conves} opacity="0.92" />
      )}

      {tipo === 'pa' && (
        <g>
          {!aviao && (
            <line x1={popa ? 8 : 0} x2={proa ? 34 : 48} y1="24" y2="24" stroke="#fff" strokeWidth="1.6" strokeDasharray="5 4" />
          )}
          {proa && <path d="M30 18 L40 24 L30 30" fill="none" stroke="#fff" strokeWidth="1.8" />}
          {meio && (
            <g>
              <rect x="14" y="8" width="18" height="10" rx="2" fill="#1e293b" />
              <rect x="18" y="3" width="3" height="6" fill="#64748b" />
              <circle cx="27" cy="13" r="2.4" fill="#38bdf8" />
            </g>
          )}
          {aviao && (
            <path d="M10 24 H38 M28 24 L21 14 M28 24 L21 34 M37 24 L33 19 M37 24 L33 29" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          )}
        </g>
      )}

      {tipo === 'en' && (
        <g>
          {(popa || proa) && (
            <g>
              <circle cx="22" cy="24" r="6.5" fill="#1e293b" />
              <circle cx="22" cy="24" r="3" fill="#64748b" />
              <rect x="24" y="20.4" width="21" height="2.8" fill="#0f172a" />
              <rect x="24" y="24.8" width="21" height="2.8" fill="#0f172a" />
            </g>
          )}
          {!popa && !proa && (
            <g>
              <rect x="12" y="16" width="24" height="16" rx="3" fill="#334155" />
              <circle cx="24" cy="24" r="5" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
              <rect x="21" y="10" width="6" height="7" fill="#94a3b8" />
            </g>
          )}
        </g>
      )}

      {tipo === 'cr' && (
        <g>
          {proa && (
            <g>
              <circle cx="22" cy="24" r="5.5" fill="#1e293b" />
              <rect x="24" y="22.6" width="18" height="2.8" fill="#0f172a" />
            </g>
          )}
          {meio && (
            <g>
              <rect x="11" y="15" width="24" height="18" rx="3" fill="#334155" />
              <rect x="14" y="19" width="18" height="5" fill="#bae6fd" />
              <rect x="22" y="8" width="3" height="8" fill="#94a3b8" />
            </g>
          )}
          {popa && (
            <g>
              <circle cx="26" cy="24" r="7" fill="none" stroke="#fff" strokeWidth="1.6" />
              <path d="M23 20 V28 M29 20 V28 M23 24 H29" stroke="#fff" strokeWidth="1.6" />
            </g>
          )}
        </g>
      )}

      {tipo === 'sb' && (
        <g>
          {torreSub && (
            <g>
              <rect x="15" y="7" width="18" height="11" rx="4" fill="#065f46" stroke="#0f172a" strokeOpacity="0.6" />
              <rect x="23.5" y="0.5" width="2.5" height="7" fill="#94a3b8" />
              <rect x="23.5" y="0.5" width="8" height="2.5" fill="#94a3b8" />
            </g>
          )}
          {!meio && (
            <g>
              <circle cx="17" cy="24" r="3" fill="#bae6fd" stroke="#0f172a" strokeOpacity="0.5" />
              <circle cx="31" cy="24" r="3" fill="#bae6fd" stroke="#0f172a" strokeOpacity="0.5" />
            </g>
          )}
          {popa && <path d="M7 17 L2 10 L12 15Z M7 31 L2 38 L12 33Z" fill="#064e3b" />}
        </g>
      )}

      {tipo === 'ds' && (
        <g>
          {proa && (
            <g>
              <circle cx="20" cy="24" r="5" fill="#1e293b" />
              <rect x="22" y="22.6" width="17" height="2.8" fill="#0f172a" />
            </g>
          )}
          {popa && (
            <g>
              <rect x="13" y="17" width="16" height="14" rx="3" fill="#334155" />
              <rect x="19" y="9" width="3" height="9" fill="#94a3b8" />
              <rect x="33" y="20" width="9" height="3" fill="#0f172a" />
              <rect x="33" y="25" width="9" height="3" fill="#0f172a" />
            </g>
          )}
        </g>
      )}

      {tipo === 'rb' && (
        <g>
          <rect x="13" y="16" width="17" height="16" rx="3" fill="#fff7ed" stroke="#0f172a" strokeOpacity="0.5" />
          <rect x="16" y="19" width="11" height="5" fill="#38bdf8" />
          <rect x="17" y="8" width="7" height="9" fill="#dc2626" />
          <rect x="16" y="6" width="9" height="3" fill="#111827" />
          <circle cx="41" cy="24" r="3.2" fill="#1f2937" />
        </g>
      )}
    </svg>
  );
}

// Peça de um navio dentro de uma casa específica (descobre proa/meio/popa e orientação)
function PecaDoNavio({ navio, l, c, className = 'absolute inset-0 w-full h-full pointer-events-none' }) {
  const ordenadas = [...(navio.celulas || [])].sort((a, b) => a.l - b.l || a.c - b.c);
  const idx = Math.max(0, ordenadas.findIndex((x) => x.l === l && x.c === c));
  const orient = ordenadas.length > 1 && ordenadas[0].l !== ordenadas[1].l ? 'V' : 'H';
  return (
    <PecaNavio
      tipo={tipoDoNavio(navio)}
      idx={idx}
      total={ordenadas.length || navio.tamanho || 1}
      orient={orient}
      className={className}
    />
  );
}

function formatarCoord(l, c) {
  return `${LETRAS_LINHAS[l]}${c + 1}`;
}

function criarGradeVazia() {
  return Array.from({ length: TAMANHO }, () => Array(TAMANHO).fill(null));
}

function validarPosicionamento(grade, l, c, tamanho, orientacao, permitirEncostar) {
  const celulas = [];
  for (let i = 0; i < tamanho; i++) {
    const nl = orientacao === 'V' ? l + i : l;
    const nc = orientacao === 'H' ? c + i : c;
    if (nl < 0 || nl >= TAMANHO || nc < 0 || nc >= TAMANHO) {
      return { valido: false, celulas: [] };
    }
    celulas.push({ l: nl, c: nc });
  }

  for (const { l: cl, c: cc } of celulas) {
    if (grade[cl][cc] !== null) {
      return { valido: false, celulas };
    }
    if (!permitirEncostar) {
      for (let dl = -1; dl <= 1; dl++) {
        for (let dc = -1; dc <= 1; dc++) {
          const vl = cl + dl;
          const vc = cc + dc;
          if (vl >= 0 && vl < TAMANHO && vc >= 0 && vc < TAMANHO) {
            if (grade[vl][vc] !== null) {
              return { valido: false, celulas };
            }
          }
        }
      }
    }
  }

  return { valido: true, celulas };
}

function gerarFrotaAleatoria(modoId) {
  const cfg = MODOS_BATALHA_NAVAL[modoId] || MODOS_BATALHA_NAVAL.classico;

  for (let tentativa = 0; tentativa < 80; tentativa++) {
    const grade = criarGradeVazia();
    const naviosPosicionados = [];
    let sucessoTotal = true;

    for (const navio of cfg.frota) {
      let colocado = false;
      for (let t = 0; t < 150; t++) {
        const orientacao = Math.random() < 0.5 ? 'H' : 'V';
        const l = Math.floor(Math.random() * TAMANHO);
        const c = Math.floor(Math.random() * TAMANHO);
        const res = validarPosicionamento(
          grade,
          l,
          c,
          navio.tamanho,
          orientacao,
          cfg.permitirEncostar
        );
        if (res.valido) {
          res.celulas.forEach(({ l: cl, c: cc }) => {
            grade[cl][cc] = navio.uid;
          });
          naviosPosicionados.push({
            uid: navio.uid,
            nome: navio.nome,
            tamanho: navio.tamanho,
            cor: navio.cor,
            celulas: res.celulas,
          });
          colocado = true;
          break;
        }
      }
      if (!colocado) {
        sucessoTotal = false;
        break;
      }
    }

    if (sucessoTotal) {
      return { grade, navios: naviosPosicionados };
    }
  }

  return { grade: criarGradeVazia(), navios: [] };
}

export default function BatalhaNavalGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [fase, setFase] = useState('POSICIONAMENTO'); // 'POSICIONAMENTO' | 'COMBATE' | 'FINALIZADO'
  const [modoId, setModoId] = useState('classico');
  const [turnoPapel, setTurnoPapel] = useState('admin'); // 'admin' | 'convidado'
  const [vencedorPapel, setVencedorPapel] = useState(null);
  const [placar, setPlacar] = useState({ admin: 0, convidado: 0 });
  const [numeroPartida, setNumeroPartida] = useState(1);

  // Status de prontidão e combate vindos do servidor
  const [prontoAdmin, setProntoAdmin] = useState(false);
  const [prontoConvidado, setProntoConvidado] = useState(false);
  const [disparosAdmin, setDisparosAdmin] = useState([]); // [{ l, c, acerto, afundou, nomeNavio }]
  const [disparosConvidado, setDisparosConvidado] = useState([]);
  const [naviosAfundadosAdmin, setNaviosAfundadosAdmin] = useState([]); // navios do admin afundados pelo convidado
  const [naviosAfundadosConvidado, setNaviosAfundadosConvidado] = useState([]); // navios do convidado afundados pelo admin
  const [frotaReveladaOponente, setFrotaReveladaOponente] = useState([]);

  // Estado local de posicionamento da própria frota
  const [minhaGrade, setMinhaGrade] = useState(() => criarGradeVazia());
  const [meusNavios, setMeusNavios] = useState([]);
  const [orientacao, setOrientacao] = useState('H'); // 'H' | 'V'
  const [hoverCasa, setHoverCasa] = useState(null);
  const [frotaEnviada, setFrotaEnviada] = useState(false);

  // Feedback visual e sonoro do último tiro
  const [bannerTiro, setBannerTiro] = useState(null);
  const [ultimoTiroAnim, setUltimoTiroAnim] = useState(null);
  const [mudo, setMudo] = useState(() => estaMudo());

  const ultimoAnimTsRef = useRef(null);
  const totalJogadoresAnteriorRef = useRef(0);
  const faseAnteriorRef = useRef('POSICIONAMENTO');

  const souAdmin = lider ? lider === socket?.id : totalJogadores === 1;
  const meuPapel = souAdmin ? 'admin' : 'convidado';
  const modoConfig = MODOS_BATALHA_NAVAL[modoId] || MODOS_BATALHA_NAVAL.classico;

  const minhaVez =
    fase === 'COMBATE' && totalJogadores >= 2 && turnoPapel === meuPapel;

  const meusDisparos = souAdmin ? disparosAdmin : disparosConvidado;
  const disparosRecebidos = souAdmin ? disparosConvidado : disparosAdmin;
  const naviosInimigosAfundados = souAdmin
    ? naviosAfundadosConvidado
    : naviosAfundadosAdmin;

  // Trilha sonora marítima/radar
  useEffect(() => {
    iniciarTrilha('naval');
    return () => pararTrilha();
  }, []);

  // Som de entrada do convidado
  useEffect(() => {
    if (
      totalJogadoresAnteriorRef.current > 0 &&
      totalJogadores > totalJogadoresAnteriorRef.current
    ) {
      tocarSom('entrada');
    }
    totalJogadoresAnteriorRef.current = totalJogadores;
  }, [totalJogadores]);

  // Atalho de teclado R para girar o navio
  useEffect(() => {
    const aoTeclar = (e) => {
      if ((e.key === 'r' || e.key === 'R') && fase === 'POSICIONAMENTO' && !frotaEnviada) {
        tocarSom('clique');
        setOrientacao((o) => (o === 'H' ? 'V' : 'H'));
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [fase, frotaEnviada]);

  const handleAlternarSom = () => {
    const novoMudo = alternarMudo();
    setMudo(novoMudo);
    if (!novoMudo) {
      iniciarTrilha('naval');
      tocarSom('clique');
    }
  };

  const dispararFeedbackTiro = useCallback((anim) => {
    if (!anim || !anim.texto) return;
    if (anim.ts && ultimoAnimTsRef.current === anim.ts) return;
    if (anim.ts) ultimoAnimTsRef.current = anim.ts;

    const key = anim.ts || Date.now() + Math.random();
    setBannerTiro({ ...anim, key });
    setUltimoTiroAnim({
      l: anim.l,
      c: anim.c,
      alvoPapel: anim.alvoPapel,
      acerto: anim.acerto,
      afundou: anim.afundou,
      key,
    });

    if (anim.afundou) {
      tocarSom('acerto', { combo: 6 });
    } else if (anim.acerto) {
      tocarSom('acerto', { combo: 2 });
    } else {
      tocarSom('peca-mover');
    }

    setTimeout(() => {
      setUltimoTiroAnim((atual) => (atual && atual.key === key ? null : atual));
    }, 650);

    setTimeout(() => {
      setBannerTiro((atual) => (atual && atual.key === key ? null : atual));
    }, 3000);
  }, []);

  const aplicarEstadoServidor = useCallback(
    (dados) => {
      if (!dados) return;

      if (dados.modoId && MODOS_BATALHA_NAVAL[dados.modoId]) {
        setModoId((prevModo) => {
          if (prevModo !== dados.modoId && dados.fase === 'POSICIONAMENTO') {
            setMinhaGrade(criarGradeVazia());
            setMeusNavios([]);
            setFrotaEnviada(false);
          }
          return dados.modoId;
        });
      }

      if (dados.fase) {
        if (dados.fase === 'POSICIONAMENTO' && faseAnteriorRef.current !== 'POSICIONAMENTO') {
          setMinhaGrade(criarGradeVazia());
          setMeusNavios([]);
          setFrotaEnviada(false);
          setBannerTiro(null);
          setUltimoTiroAnim(null);
          setFrotaReveladaOponente([]);
        } else if (dados.fase === 'COMBATE' && faseAnteriorRef.current === 'POSICIONAMENTO') {
          tocarSom('inicio-partida');
        } else if (dados.fase === 'FINALIZADO' && faseAnteriorRef.current !== 'FINALIZADO') {
          tocarSom(dados.vencedorPapel === meuPapel ? 'vitoria' : 'derrota');
        }
        faseAnteriorRef.current = dados.fase;
        setFase(dados.fase);
      }

      if (dados.turnoPapel) setTurnoPapel(dados.turnoPapel);
      if (dados.vencedorPapel !== undefined) setVencedorPapel(dados.vencedorPapel);
      if (dados.placar) setPlacar(dados.placar);
      if (typeof dados.numeroPartida === 'number') setNumeroPartida(dados.numeroPartida);

      if (typeof dados.prontoAdmin === 'boolean') {
        setProntoAdmin(dados.prontoAdmin);
        if (souAdmin) setFrotaEnviada(dados.prontoAdmin);
      }
      if (typeof dados.prontoConvidado === 'boolean') {
        setProntoConvidado(dados.prontoConvidado);
        if (!souAdmin) setFrotaEnviada(dados.prontoConvidado);
      }

      if (Array.isArray(dados.disparosAdmin)) setDisparosAdmin(dados.disparosAdmin);
      if (Array.isArray(dados.disparosConvidado)) setDisparosConvidado(dados.disparosConvidado);
      if (Array.isArray(dados.naviosAfundadosAdmin)) {
        setNaviosAfundadosAdmin(dados.naviosAfundadosAdmin);
      }
      if (Array.isArray(dados.naviosAfundadosConvidado)) {
        setNaviosAfundadosConvidado(dados.naviosAfundadosConvidado);
      }

      // Se o servidor devolveu a própria frota em caso de reconexão
      if (Array.isArray(dados.minhaFrotaSalva) && dados.minhaFrotaSalva.length > 0) {
        const gradeRec = criarGradeVazia();
        dados.minhaFrotaSalva.forEach((n) => {
          n.celulas.forEach(({ l, c }) => {
            gradeRec[l][c] = n.uid;
          });
        });
        setMinhaGrade(gradeRec);
        setMeusNavios(dados.minhaFrotaSalva);
        setFrotaEnviada(true);
      }

      if (Array.isArray(dados.frotaReveladaOponente)) {
        setFrotaReveladaOponente(dados.frotaReveladaOponente);
      }

      if (dados.ultimoTiro) {
        dispararFeedbackTiro(dados.ultimoTiro);
      }
    },
    [meuPapel, souAdmin, dispararFeedbackTiro]
  );

  useEffect(() => {
    if (!socket) return;

    const aoAtualizar = (dados) => aplicarEstadoServidor(dados);
    socket.on('atualizar-jogo', aoAtualizar);
    socket.on('estado-batalha-naval', aoAtualizar);

    socket.emit('sincronizar-batalha-naval', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizar);
      socket.off('estado-batalha-naval', aoAtualizar);
    };
  }, [socket, codigoSala, aplicarEstadoServidor]);

  // Próximo navio pendente na lista de posicionamento
  const proximoNavioParaPosicionar = useMemo(() => {
    const colocados = new Set(meusNavios.map((n) => n.uid));
    return modoConfig.frota.find((n) => !colocados.has(n.uid)) || null;
  }, [meusNavios, modoConfig]);

  // Pré-visualização das células sob o cursor na grade de posicionamento
  const previewPosicionamento = useMemo(() => {
    if (
      fase !== 'POSICIONAMENTO' ||
      frotaEnviada ||
      !hoverCasa ||
      !proximoNavioParaPosicionar
    ) {
      return { valido: false, celulas: [] };
    }
    return validarPosicionamento(
      minhaGrade,
      hoverCasa.l,
      hoverCasa.c,
      proximoNavioParaPosicionar.tamanho,
      orientacao,
      modoConfig.permitirEncostar
    );
  }, [
    fase,
    frotaEnviada,
    hoverCasa,
    proximoNavioParaPosicionar,
    minhaGrade,
    orientacao,
    modoConfig.permitirEncostar,
  ]);

  const alterarModoAdmin = (novoModo) => {
    if (!souAdmin || fase !== 'POSICIONAMENTO') return;
    tocarSom('troca-papel');
    setModoId(novoModo);
    setMinhaGrade(criarGradeVazia());
    setMeusNavios([]);
    setFrotaEnviada(false);
    socket?.emit('configurar-modo-batalha-naval', { codigoSala, modoId: novoModo });
  };

  const clicarCasaPosicionamento = (l, c) => {
    if (fase !== 'POSICIONAMENTO' || frotaEnviada) return;

    // Se clicar em um navio já posicionado, remove-o para reposicionar
    const uidExistente = minhaGrade[l][c];
    if (uidExistente) {
      tocarSom('clique');
      const novaGrade = minhaGrade.map((row) =>
        row.map((val) => (val === uidExistente ? null : val))
      );
      setMinhaGrade(novaGrade);
      setMeusNavios((prev) => prev.filter((n) => n.uid !== uidExistente));
      return;
    }

    if (!proximoNavioParaPosicionar) return;

    const validacao = validarPosicionamento(
      minhaGrade,
      l,
      c,
      proximoNavioParaPosicionar.tamanho,
      orientacao,
      modoConfig.permitirEncostar
    );

    if (!validacao.valido) {
      tocarSom('erro');
      return;
    }

    tocarSom('selecionar', { tom: meusNavios.length + 1 });
    const novaGrade = minhaGrade.map((row) => [...row]);
    validacao.celulas.forEach(({ l: cl, c: cc }) => {
      novaGrade[cl][cc] = proximoNavioParaPosicionar.uid;
    });

    setMinhaGrade(novaGrade);
    setMeusNavios((prev) => [
      ...prev,
      {
        uid: proximoNavioParaPosicionar.uid,
        nome: proximoNavioParaPosicionar.nome,
        tamanho: proximoNavioParaPosicionar.tamanho,
        cor: proximoNavioParaPosicionar.cor,
        celulas: validacao.celulas,
      },
    ]);
  };

  const posicionarAleatoriamente = () => {
    if (fase !== 'POSICIONAMENTO' || frotaEnviada) return;
    tocarSom('troca-papel');
    const { grade, navios } = gerarFrotaAleatoria(modoId);
    setMinhaGrade(grade);
    setMeusNavios(navios);
  };

  const limparFrotaLocal = () => {
    if (fase !== 'POSICIONAMENTO' || frotaEnviada) return;
    tocarSom('clique');
    setMinhaGrade(criarGradeVazia());
    setMeusNavios([]);
  };

  const confirmarFrota = () => {
    if (fase !== 'POSICIONAMENTO' || frotaEnviada) return;
    if (meusNavios.length < modoConfig.frota.length) {
      tocarSom('erro');
      return;
    }
    tocarSom('inicio-partida');
    setFrotaEnviada(true);
    socket?.emit('confirmar-frota-batalha-naval', {
      codigoSala,
      navios: meusNavios,
    });
  };

  const ambosProntos = prontoAdmin && prontoConvidado;

  const iniciarBatalha = () => {
    if (!souAdmin || fase !== 'POSICIONAMENTO' || !frotaEnviada || totalJogadores < 2) return;
    tocarSom('inicio-partida');
    socket?.emit('iniciar-batalha-naval', { codigoSala });
    // Reenvia a frota: garante que o servidor reavalie o início com as duas frotas registradas
    socket?.emit('confirmar-frota-batalha-naval', { codigoSala, navios: meusNavios });
  };

  const atirarNoOponente = (l, c) => {
    if (!minhaVez) return;
    const jaAtirouAqui = meusDisparos.some((d) => d.l === l && d.c === c);
    if (jaAtirouAqui) {
      tocarSom('erro');
      return;
    }
    socket?.emit('disparar-batalha-naval', { codigoSala, l, c });
  };

  const iniciarNovaPartida = () => {
    tocarSom('troca-papel');
    socket?.emit('nova-rodada-batalha-naval', { codigoSala });
  };

  // Mapas rápidos para renderizar os dois tabuleiros 10x10
  const mapaDisparosRecebidos = useMemo(() => {
    const m = new Map();
    disparosRecebidos.forEach((d) => m.set(`${d.l},${d.c}`, d));
    return m;
  }, [disparosRecebidos]);

  const mapaMeusDisparos = useMemo(() => {
    const m = new Map();
    meusDisparos.forEach((d) => m.set(`${d.l},${d.c}`, d));
    return m;
  }, [meusDisparos]);

  const mapaNaviosPorUid = useMemo(() => {
    const m = new Map();
    meusNavios.forEach((n) => m.set(n.uid, n));
    return m;
  }, [meusNavios]);

  const mapaFrotaRevelada = useMemo(() => {
    const m = new Map();
    frotaReveladaOponente.forEach((n) => {
      n.celulas.forEach(({ l, c }) => m.set(`${l},${c}`, n));
    });
    return m;
  }, [frotaReveladaOponente]);

  const todosNaviosPosicionados = meusNavios.length === modoConfig.frota.length;
  const totalCasasFrota = modoConfig.frota.reduce((acc, n) => acc + n.tamanho, 0);

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-3 sm:p-4 relative">
      <style>{`
        @keyframes bnExplosion {
          0% { transform: scale(0.4); opacity: 0.3; }
          55% { transform: scale(1.28); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes bnSplash {
          0% { transform: scale(0.5); opacity: 0.9; }
          100% { transform: scale(1.25); opacity: 0.85; }
        }
        .anim-bn-hit {
          animation: bnExplosion 0.42s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .anim-bn-miss {
          animation: bnSplash 0.35s ease-out;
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

      <div className="bg-slate-800 p-4 sm:p-6 rounded-2xl shadow-2xl max-w-6xl w-full border border-slate-700 mt-10 sm:mt-6">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-sky-400 flex items-center gap-2">
            <Anchor className="text-amber-400" /> Batalha Naval
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs font-semibold text-emerald-300">
              Você: {souAdmin ? 'Admin' : 'Convidado'}
            </span>
            <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
              <Users size={14} /> {totalJogadores} / 2 jogadores
            </span>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400 mb-4">
          Sala: <span className="font-mono text-sky-300 font-bold">{codigoSala}</span> · Partida #
          {numeroPartida} · Tabuleiro 10×10 (A–J × 1–10)
        </div>

        {/* Placar */}
        <div className="grid grid-cols-2 gap-3 max-w-md mx-auto mb-5 text-xs">
          <div
            className={`bg-slate-900 border rounded-xl p-2.5 text-center transition ${
              fase === 'COMBATE' && turnoPapel === 'admin'
                ? 'border-sky-400/70 shadow-[0_0_15px_rgba(56,189,248,0.16)]'
                : 'border-slate-700'
            }`}
          >
            <span className="text-slate-400 block">Vitórias Admin</span>
            <strong className="text-xl text-sky-400 font-mono">{placar.admin}</strong>
          </div>
          <div
            className={`bg-slate-900 border rounded-xl p-2.5 text-center transition ${
              fase === 'COMBATE' && turnoPapel === 'convidado'
                ? 'border-amber-400/70 shadow-[0_0_15px_rgba(251,191,36,0.16)]'
                : 'border-slate-700'
            }`}
          >
            <span className="text-slate-400 block">Vitórias Convidado</span>
            <strong className="text-xl text-amber-400 font-mono">{placar.convidado}</strong>
          </div>
        </div>

        {/* Seletor de Padrão de Frota (Admin escolhe durante o posicionamento) */}
        {fase === 'POSICIONAMENTO' && (
          <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-3.5 mb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                <Compass size={15} /> Padrão da Frota:
              </span>
              {!souAdmin && (
                <span className="text-[11px] text-slate-400">
                  Definido pelo Admin da sala
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Object.values(MODOS_BATALHA_NAVAL).map((m) => {
                const ativo = m.id === modoId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!souAdmin || frotaEnviada}
                    onClick={() => alterarModoAdmin(m.id)}
                    className={`p-3 rounded-xl border text-left transition ${
                      ativo
                        ? 'bg-sky-500/15 border-sky-400 text-white'
                        : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:border-slate-500'
                    } ${souAdmin && !frotaEnviada ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <div className="font-bold text-xs sm:text-sm text-slate-100">{m.nome}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{m.descricao}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* ETAPA 1: POSICIONAMENTO DA FROTA                                */}
        {/* =============================================================== */}
        {fase === 'POSICIONAMENTO' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Grade 10x10 de Posicionamento */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2">
                <Shield size={15} className="text-sky-400" />
                <span>Sua Frota ({meusNavios.length}/{modoConfig.frota.length} navios)</span>
              </div>

              <div
                onMouseLeave={() => setHoverCasa(null)}
                className="bg-slate-950 p-2 sm:p-3 rounded-2xl border border-slate-700 shadow-xl select-none"
              >
                {/* Cabeçalho de colunas 1 a 10 */}
                <div className="grid grid-cols-11 gap-1 mb-1">
                  <div className="w-6 h-6 sm:w-8 sm:h-8" />
                  {COLUNAS_NUMEROS.map((num) => (
                    <div
                      key={num}
                      className="w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center text-[10px] sm:text-xs font-mono font-bold text-slate-400"
                    >
                      {num}
                    </div>
                  ))}
                </div>

                {/* Linhas A a J */}
                {LETRAS_LINHAS.map((letra, l) => (
                  <div key={letra} className="grid grid-cols-11 gap-1 mb-1 last:mb-0">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center text-[10px] sm:text-xs font-mono font-bold text-slate-400">
                      {letra}
                    </div>

                    {COLUNAS_NUMEROS.map((_, c) => {
                      const uidNavio = minhaGrade[l][c];
                      const navioObj = uidNavio ? mapaNaviosPorUid.get(uidNavio) : null;
                      const noPreview = previewPosicionamento.celulas.some(
                        (p) => p.l === l && p.c === c
                      );

                      return (
                        <button
                          key={`${l}-${c}`}
                          type="button"
                          onMouseEnter={() => setHoverCasa({ l, c })}
                          onClick={() => clicarCasaPosicionamento(l, c)}
                          disabled={frotaEnviada}
                          title={
                            navioObj
                              ? `${navioObj.nome} (${formatarCoord(l, c)}) - Clique para remover`
                              : formatarCoord(l, c)
                          }
                          className={`relative overflow-hidden w-6 h-6 sm:w-8 sm:h-8 rounded border transition-all flex items-center justify-center ${
                            navioObj
                              ? 'bg-sky-950/80 border-sky-600/70 shadow-sm'
                              : noPreview
                              ? previewPosicionamento.valido
                                ? 'bg-emerald-500/45 border-emerald-300 scale-105'
                                : 'bg-rose-500/45 border-rose-400'
                              : 'bg-sky-950/70 border-sky-900/80 hover:border-sky-500'
                          } ${frotaEnviada ? 'cursor-default' : 'cursor-pointer'}`}
                        >
                          {navioObj && <PecaDoNavio navio={navioObj} l={l} c={c} />}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-slate-400 mt-2 text-center">
                Clique na água para posicionar o navio atual ou clique sobre um navio para removê-lo.
              </p>
            </div>

            {/* Painel lateral da frota e controles */}
            <div className="lg:col-span-5 bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Frota ({totalCasasFrota} casas)
                </span>

                {!frotaEnviada && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        tocarSom('clique');
                        setOrientacao((o) => (o === 'H' ? 'V' : 'H'));
                      }}
                      className="bg-slate-800 hover:bg-slate-700 border border-slate-600 px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCw size={13} />
                      {orientacao === 'H' ? 'Horizontal' : 'Vertical'}
                    </button>

                    <button
                      type="button"
                      onClick={posicionarAleatoriamente}
                      className="bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/50 text-indigo-200 px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Shuffle size={13} /> Aleatório
                    </button>

                    {meusNavios.length > 0 && (
                      <button
                        type="button"
                        onClick={limparFrotaLocal}
                        className="bg-slate-800 hover:bg-rose-950/60 border border-slate-700 text-slate-300 px-2 py-1 rounded-lg text-xs cursor-pointer"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Lista dos navios da frota */}
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {modoConfig.frota.map((navio) => {
                  const posicionado = meusNavios.some((n) => n.uid === navio.uid);
                  const ehAtual = proximoNavioParaPosicionar?.uid === navio.uid && !frotaEnviada;

                  return (
                    <div
                      key={navio.uid}
                      className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between ${
                        posicionado
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                          : ehAtual
                          ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                          : 'bg-slate-800/80 border-slate-700 text-slate-300'
                      }`}
                    >
                      <span className="font-semibold">{navio.nome}</span>
                      <div className="flex items-center gap-2">
                        <div className="flex">
                          {Array.from({ length: navio.tamanho }).map((_, i) => (
                            <PecaNavio
                              key={i}
                              tipo={tipoDoNavio(navio)}
                              idx={i}
                              total={navio.tamanho}
                              className="w-5 h-5"
                            />
                          ))}
                        </div>
                        {posicionado && <CheckCircle2 size={14} className="text-emerald-400" />}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Status de prontidão dos dois jogadores */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Admin:</span>
                  <strong className={prontoAdmin ? 'text-emerald-400' : 'text-amber-300'}>
                    {prontoAdmin ? 'Frota Pronta ✓' : 'Posicionando...'}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Convidado:</span>
                  <strong className={prontoConvidado ? 'text-emerald-400' : 'text-amber-300'}>
                    {totalJogadores < 2
                      ? 'Aguardando entrar na sala...'
                      : prontoConvidado
                      ? 'Frota Pronta ✓'
                      : 'Posicionando...'}
                  </strong>
                </div>
              </div>

              {!frotaEnviada ? (
                <button
                  type="button"
                  onClick={confirmarFrota}
                  disabled={!todosNaviosPosicionados}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 transition font-semibold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-lg"
                >
                  <CheckCircle2 size={18} />
                  {todosNaviosPosicionados
                    ? 'Confirmar Posição da Frota'
                    : `Posicione todos os navios (${meusNavios.length}/${modoConfig.frota.length})`}
                </button>
              ) : (
                <div className="space-y-2">
                  {souAdmin && totalJogadores >= 2 ? (
                    <button
                      type="button"
                      onClick={iniciarBatalha}
                      disabled={!ambosProntos}
                      className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 disabled:bg-slate-700 disabled:text-slate-400 transition font-bold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-lg"
                    >
                      <Crosshair size={18} />
                      {ambosProntos ? 'Iniciar Batalha!' : 'Aguardando o convidado ficar pronto...'}
                    </button>
                  ) : (
                    <div className="text-center text-xs text-emerald-300 font-semibold py-2 animate-pulse">
                      {ambosProntos
                        ? 'Os dois estão prontos! Aguardando o Admin iniciar a batalha...'
                        : 'Frota confirmada! Aguardando o oponente finalizar o posicionamento...'}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* ETAPA 2 E 3: COMBATE NAVAL E RESULTADO FINAL                    */}
        {/* =============================================================== */}
        {fase !== 'POSICIONAMENTO' && (
          <div className="space-y-4">
            {/* Banner de Vitória Final */}
            {fase === 'FINALIZADO' && vencedorPapel && (
              <div className="bg-slate-900 border-2 border-amber-400/70 rounded-2xl p-4 text-center space-y-2.5 shadow-[0_0_25px_rgba(251,191,36,0.18)]">
                <div className="flex items-center justify-center gap-2 text-base sm:text-xl font-extrabold text-amber-300">
                  <Trophy size={24} className="text-amber-400 shrink-0 animate-bounce" />
                  <span>
                    {vencedorPapel === meuPapel
                      ? 'Vitória! Você afundou toda a frota inimiga!'
                      : `Derrota! O ${vencedorPapel === 'admin' ? 'Admin' : 'Convidado'} afundou sua frota!`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={iniciarNovaPartida}
                  className="bg-emerald-600 hover:bg-emerald-500 transition font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw size={16} /> Nova Partida
                </button>
              </div>
            )}

            {/* Banner do Último Disparo */}
            {bannerTiro && (
              <div
                key={bannerTiro.key}
                className={`rounded-xl px-4 py-2 text-center text-xs sm:text-sm font-bold border flex items-center justify-center gap-2 ${
                  bannerTiro.afundou
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : bannerTiro.acerto
                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                    : 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                }`}
              >
                {bannerTiro.afundou ? (
                  <Skull size={17} className="text-amber-300 shrink-0" />
                ) : bannerTiro.acerto ? (
                  <Flame size={17} className="text-rose-400 shrink-0" />
                ) : (
                  <Waves size={17} className="text-sky-300 shrink-0" />
                )}
                <span>{bannerTiro.texto}</span>
              </div>
            )}

            {/* Barra de Turno */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-slate-400 mr-2">Modo:</span>
                <strong className="text-sky-300">{modoConfig.nome}</strong>
              </div>

              <div>
                {fase === 'FINALIZADO' ? (
                  <strong className="text-emerald-400">Batalha encerrada</strong>
                ) : minhaVez ? (
                  <strong className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 px-3 py-1 rounded-lg animate-pulse">
                    Sua vez de disparar! Clique no radar inimigo
                  </strong>
                ) : (
                  <strong className="text-amber-300">
                    Aguardando disparo do {turnoPapel === 'admin' ? 'Admin' : 'Convidado'}...
                  </strong>
                )}
              </div>
            </div>

            {/* Duas Matrizes 10x10 lado a lado */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* MATRIZ 1: SUA FROTA (Onde o oponente atira) */}
              <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-3 sm:p-4 flex flex-col items-center">
                <div className="w-full flex items-center justify-between text-xs mb-2.5">
                  <span className="font-bold text-sky-300 flex items-center gap-1.5">
                    <Shield size={15} /> Sua Frota
                  </span>
                  <span className="text-slate-400">
                    Restantes:{' '}
                    <strong className="text-emerald-400 font-mono">
                      {modoConfig.frota.length -
                        (souAdmin ? naviosAfundadosAdmin.length : naviosAfundadosConvidado.length)}
                      /{modoConfig.frota.length}
                    </strong>
                  </span>
                </div>

                <div className="bg-slate-950 p-2 rounded-xl border border-slate-800 select-none">
                  <div className="grid grid-cols-11 gap-1 mb-1">
                    <div className="w-5 h-5 sm:w-7 sm:h-7" />
                    {COLUNAS_NUMEROS.map((num) => (
                      <div
                        key={num}
                        className="w-5 h-5 sm:w-7 sm:h-7 flex items-center justify-center text-[10px] font-mono text-slate-400"
                      >
                        {num}
                      </div>
                    ))}
                  </div>

                  {LETRAS_LINHAS.map((letra, l) => (
                    <div key={letra} className="grid grid-cols-11 gap-1 mb-1 last:mb-0">
                      <div className="w-5 h-5 sm:w-7 sm:h-7 flex items-center justify-center text-[10px] font-mono text-slate-400">
                        {letra}
                      </div>

                      {COLUNAS_NUMEROS.map((_, c) => {
                        const uidNavio = minhaGrade[l][c];
                        const navioObj = uidNavio ? mapaNaviosPorUid.get(uidNavio) : null;
                        const tiroAqui = mapaDisparosRecebidos.get(`${l},${c}`);
                        const animAqui =
                          ultimoTiroAnim &&
                          ultimoTiroAnim.alvoPapel === meuPapel &&
                          ultimoTiroAnim.l === l &&
                          ultimoTiroAnim.c === c;

                        return (
                          <div
                            key={`${l}-${c}`}
                            title={formatarCoord(l, c)}
                            className={`relative overflow-hidden w-5 h-5 sm:w-7 sm:h-7 rounded border flex items-center justify-center ${
                              tiroAqui?.acerto
                                ? 'bg-rose-600/85 border-rose-300'
                                : tiroAqui
                                ? 'bg-slate-800 border-slate-600'
                                : navioObj
                                ? 'bg-sky-950/80 border-sky-600/70'
                                : 'bg-sky-950/60 border-sky-900/70'
                            } ${
                              animAqui
                                ? tiroAqui?.acerto
                                  ? 'anim-bn-hit'
                                  : 'anim-bn-miss'
                                : ''
                            }`}
                          >
                            {navioObj && (
                              <PecaDoNavio
                                navio={navioObj}
                                l={l}
                                c={c}
                                className={`absolute inset-0 w-full h-full pointer-events-none ${
                                  tiroAqui?.acerto ? 'opacity-45' : ''
                                }`}
                              />
                            )}
                            {tiroAqui?.acerto ? (
                              <Flame size={13} className="relative text-amber-200" />
                            ) : tiroAqui ? (
                              <span className="relative w-2 h-2 rounded-full bg-sky-400/80" />
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* MATRIZ 2: RADAR DE ATAQUE (Seus disparos contra o oponente) */}
              <div
                className={`bg-slate-900/90 border rounded-2xl p-3 sm:p-4 flex flex-col items-center transition ${
                  minhaVez
                    ? 'border-emerald-400/70 shadow-[0_0_24px_rgba(16,185,129,0.14)]'
                    : 'border-slate-700'
                }`}
              >
                <div className="w-full flex items-center justify-between text-xs mb-2.5">
                  <span className="font-bold text-rose-300 flex items-center gap-1.5">
                    <Crosshair size={15} /> Radar Inimigo (Ataque)
                  </span>
                  <span className="text-slate-400">
                    Afundados:{' '}
                    <strong className="text-amber-400 font-mono">
                      {naviosInimigosAfundados.length}/{modoConfig.frota.length}
                    </strong>
                  </span>
                </div>

                <div className="bg-slate-950 p-2 rounded-xl border border-slate-800 select-none">
                  <div className="grid grid-cols-11 gap-1 mb-1">
                    <div className="w-5 h-5 sm:w-7 sm:h-7" />
                    {COLUNAS_NUMEROS.map((num) => (
                      <div
                        key={num}
                        className="w-5 h-5 sm:w-7 sm:h-7 flex items-center justify-center text-[10px] font-mono text-slate-400"
                      >
                        {num}
                      </div>
                    ))}
                  </div>

                  {LETRAS_LINHAS.map((letra, l) => (
                    <div key={letra} className="grid grid-cols-11 gap-1 mb-1 last:mb-0">
                      <div className="w-5 h-5 sm:w-7 sm:h-7 flex items-center justify-center text-[10px] font-mono text-slate-400">
                        {letra}
                      </div>

                      {COLUNAS_NUMEROS.map((_, c) => {
                        const tiroAqui = mapaMeusDisparos.get(`${l},${c}`);
                        const navioRevelado = mapaFrotaRevelada.get(`${l},${c}`);
                        const podeAtirar = minhaVez && !tiroAqui;
                        const animAqui =
                          ultimoTiroAnim &&
                          ultimoTiroAnim.alvoPapel !== meuPapel &&
                          ultimoTiroAnim.l === l &&
                          ultimoTiroAnim.c === c;

                        return (
                          <button
                            key={`${l}-${c}`}
                            type="button"
                            onClick={() => atirarNoOponente(l, c)}
                            disabled={!podeAtirar}
                            title={
                              tiroAqui
                                ? `${formatarCoord(l, c)}: ${tiroAqui.acerto ? 'Fogo!' : 'Água'}`
                                : `Disparar em ${formatarCoord(l, c)}`
                            }
                            className={`relative overflow-hidden w-5 h-5 sm:w-7 sm:h-7 rounded border flex items-center justify-center transition ${
                              tiroAqui?.afundou
                                ? 'bg-amber-600/85 border-amber-300'
                                : tiroAqui?.acerto
                                ? 'bg-rose-600/85 border-rose-300'
                                : tiroAqui
                                ? 'bg-slate-800 border-slate-600'
                                : navioRevelado
                                ? 'bg-sky-950/60 border-sky-600/60'
                                : podeAtirar
                                ? 'bg-slate-900 border-slate-700 hover:bg-emerald-950 hover:border-emerald-400 hover:scale-105 cursor-pointer'
                                : 'bg-slate-900/70 border-slate-800 cursor-default'
                            } ${
                              animAqui
                                ? tiroAqui?.acerto
                                  ? 'anim-bn-hit'
                                  : 'anim-bn-miss'
                                : ''
                            }`}
                          >
                            {navioRevelado && (
                              <PecaDoNavio
                                navio={navioRevelado}
                                l={l}
                                c={c}
                                className={`absolute inset-0 w-full h-full pointer-events-none ${
                                  tiroAqui ? 'opacity-40' : 'opacity-90'
                                }`}
                              />
                            )}
                            {tiroAqui?.afundou ? (
                              <Skull size={13} className="relative text-white" />
                            ) : tiroAqui?.acerto ? (
                              <Flame size={13} className="relative text-amber-200" />
                            ) : tiroAqui ? (
                              <span className="relative w-2 h-2 rounded-full bg-sky-400" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
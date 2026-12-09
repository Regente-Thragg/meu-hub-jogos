import React from 'react';
import { tocarSom } from '../../utils/audio';

// Todas as classes do Tailwind estão escritas por extenso para garantir
// que o compilador gere todos os estilos corretamente.
export const TEMAS_COR_UNO = {
  vermelho: {
    nome: 'Vermelho',
    fundo: 'bg-gradient-to-br from-red-500 via-red-600 to-rose-700',
    texto: 'text-red-600',
    anel: 'ring-red-400 shadow-red-500/40',
    badge: 'bg-red-600 text-white border-red-300',
    tomSom: 1,
  },
  azul: {
    nome: 'Azul',
    fundo: 'bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700',
    texto: 'text-blue-600',
    anel: 'ring-sky-400 shadow-blue-500/40',
    badge: 'bg-blue-600 text-white border-sky-300',
    tomSom: 3,
  },
  verde: {
    nome: 'Verde',
    fundo: 'bg-gradient-to-br from-emerald-500 via-green-600 to-teal-700',
    texto: 'text-green-600',
    anel: 'ring-emerald-400 shadow-emerald-500/40',
    badge: 'bg-green-600 text-white border-emerald-300',
    tomSom: 5,
  },
  amarelo: {
    nome: 'Amarelo',
    fundo: 'bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500',
    texto: 'text-amber-600',
    anel: 'ring-yellow-300 shadow-amber-400/40',
    badge: 'bg-amber-400 text-slate-950 border-yellow-100',
    tomSom: 7,
  },
  preto: {
    nome: 'Coringa',
    fundo: 'bg-gradient-to-br from-slate-800 via-slate-900 to-black',
    texto: 'text-slate-900',
    anel: 'ring-amber-300 shadow-amber-400/30',
    badge: 'bg-slate-900 text-amber-300 border-amber-300',
    tomSom: 8,
  },
};

const TAMANHOS_CARTA = {
  xs: {
    caixa: 'w-9 h-14 rounded-lg border-2',
    canto: 'text-[9px] leading-none',
    centroTexto: 'text-base',
    iconeCanto: 10,
    iconeCentro: 20,
    unoVerso: 'text-[9px] px-1.5 py-0.5',
  },
  sm: {
    caixa: 'w-14 h-20 rounded-xl border-2',
    canto: 'text-[11px] leading-none',
    centroTexto: 'text-2xl',
    iconeCanto: 12,
    iconeCentro: 28,
    unoVerso: 'text-xs px-2 py-0.5',
  },
  md: {
    caixa: 'w-20 h-28 sm:w-24 sm:h-36 rounded-xl border-[3px]',
    canto: 'text-xs sm:text-sm leading-none',
    centroTexto: 'text-3xl sm:text-4xl',
    iconeCanto: 14,
    iconeCentro: 38,
    unoVerso: 'text-sm sm:text-base px-2.5 py-1',
  },
  lg: {
    caixa: 'w-28 h-40 sm:w-32 sm:h-48 rounded-2xl border-4',
    canto: 'text-base sm:text-lg leading-none',
    centroTexto: 'text-5xl sm:text-6xl',
    iconeCanto: 18,
    iconeCentro: 50,
    unoVerso: 'text-lg sm:text-xl px-3.5 py-1.5',
  },
};

export function descreverCartaUno(carta) {
  if (!carta) return 'Carta de UNO';
  const corNome = TEMAS_COR_UNO[carta.cor]?.nome || '';
  if (carta.tipo === 'numero') return `${carta.valor} ${corNome}`;
  if (carta.tipo === 'mais2') return `+2 ${corNome}`;
  if (carta.tipo === 'inverter') return `Inverter ${corNome}`;
  if (carta.tipo === 'bloquear') return `Pular ${corNome}`;
  if (carta.tipo === 'coringa') return 'Coringa';
  if (carta.tipo === 'coringa4') return 'Coringa +4';
  return String(carta.valor || 'Carta de UNO');
}

function IconeBloquear({ size = 24, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3.2" />
      <line x1="5.8" y1="18.2" x2="18.2" y2="5.8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

function IconeInverter({ size = 24, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7 7H17M17 7L13.5 3.5M17 7L13.5 10.5"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17 17H7M7 17L10.5 13.5M7 17L10.5 20.5"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IlustracaoMaisDois({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect
        x="8"
        y="12"
        width="18"
        height="24"
        rx="3.5"
        transform="rotate(-10 8 12)"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="2.6"
      />
      <rect
        x="17"
        y="8"
        width="18"
        height="24"
        rx="3.5"
        transform="rotate(8 17 8)"
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth="2.6"
      />
      <text
        x="25"
        y="24"
        textAnchor="middle"
        fontSize="11"
        fontWeight="900"
        fill="currentColor"
        fontFamily="system-ui, sans-serif"
      >
        +2
      </text>
    </svg>
  );
}

function IlustracaoCoringa({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
      <path d="M24,24 L24,7 A17,17 0 0,1 41,24 Z" fill="#ef4444" />
      <path d="M24,24 L41,24 A17,17 0 0,1 24,41 Z" fill="#3b82f6" />
      <path d="M24,24 L24,41 A17,17 0 0,1 7,24 Z" fill="#facc15" />
      <path d="M24,24 L7,24 A17,17 0 0,1 24,7 Z" fill="#22c55e" />
      <circle cx="24" cy="24" r="17" stroke="#0f172a" strokeWidth="2.2" />
    </svg>
  );
}

function IlustracaoCoringaMaisQuatro({ size = 42 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" fill="none" aria-hidden="true">
      <rect x="9" y="16" width="14" height="20" rx="3" transform="rotate(-18 9 16)" fill="#22c55e" stroke="#ffffff" strokeWidth="2" />
      <rect x="16" y="11" width="14" height="20" rx="3" transform="rotate(-6 16 11)" fill="#3b82f6" stroke="#ffffff" strokeWidth="2" />
      <rect x="23" y="12" width="14" height="20" rx="3" transform="rotate(8 23 12)" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
      <rect x="29" y="17" width="14" height="20" rx="3" transform="rotate(20 29 17)" fill="#facc15" stroke="#ffffff" strokeWidth="2" />
    </svg>
  );
}

function IndiceCanto({ carta, size }) {
  if (!carta) return null;
  if (carta.tipo === 'numero') {
    const precisaSublinhado = carta.valor === '6' || carta.valor === '9';
    return (
      <span className={precisaSublinhado ? 'underline decoration-2 underline-offset-2' : ''}>
        {carta.valor}
      </span>
    );
  }
  if (carta.tipo === 'mais2') return <span>+2</span>;
  if (carta.tipo === 'coringa4') return <span>+4</span>;
  if (carta.tipo === 'bloquear') return <IconeBloquear size={size} />;
  if (carta.tipo === 'inverter') return <IconeInverter size={size} />;
  if (carta.tipo === 'coringa') {
    return (
      <span className="inline-block w-3 h-3 rounded-full border border-white bg-gradient-to-tr from-yellow-400 via-red-500 to-blue-500" />
    );
  }
  return <span>{carta.valor}</span>;
}

function ConteudoCentral({ carta, tema, cfg }) {
  if (!carta) return null;

  if (carta.tipo === 'numero') {
    const precisaSublinhado = carta.valor === '6' || carta.valor === '9';
    return (
      <span
        className={`font-black tracking-tighter select-none drop-shadow-[0_2px_0_rgba(15,23,42,0.22)] ${tema.texto} ${cfg.centroTexto} ${
          precisaSublinhado ? 'underline decoration-[3px] underline-offset-4' : ''
        }`}
      >
        {carta.valor}
      </span>
    );
  }

  if (carta.tipo === 'mais2') {
    return (
      <div className={tema.texto}>
        <IlustracaoMaisDois size={cfg.iconeCentro} />
      </div>
    );
  }

  if (carta.tipo === 'bloquear') {
    return (
      <div className={tema.texto}>
        <IconeBloquear size={cfg.iconeCentro} />
      </div>
    );
  }

  if (carta.tipo === 'inverter') {
    return (
      <div className={tema.texto}>
        <IconeInverter size={cfg.iconeCentro} />
      </div>
    );
  }

  if (carta.tipo === 'coringa') {
    return <IlustracaoCoringa size={cfg.iconeCentro} />;
  }

  if (carta.tipo === 'coringa4') {
    return <IlustracaoCoringaMaisQuatro size={cfg.iconeCentro} />;
  }

  return <span className={`font-black ${tema.texto} ${cfg.centroTexto}`}>{carta.valor}</span>;
}

export default function CartaUno({
  carta,
  verso = false,
  tamanho = 'md',
  corAtiva = null,
  jogavel = false,
  selecionada = false,
  onClick,
  disabled = false,
  comSom = true,
  className = '',
  style,
}) {
  const cfg = TAMANHOS_CARTA[tamanho] || TAMANHOS_CARTA.md;
  const interativo = typeof onClick === 'function' && !disabled;

  const handleClick = (e) => {
    if (disabled || typeof onClick !== 'function') return;
    if (comSom) {
      if (verso || !carta) {
        tocarSom('peca-mover');
      } else {
        const temaSom = TEMAS_COR_UNO[carta.cor] || TEMAS_COR_UNO.preto;
        tocarSom('selecionar', { tom: temaSom.tomSom });
      }
    }
    onClick(e);
  };

  // Verso da carta (monte de compras ou cartas ocultas dos oponentes)
  if (verso || !carta) {
    const Tag = onClick ? 'button' : 'div';
    return (
      <Tag
        type={onClick ? 'button' : undefined}
        onClick={onClick ? handleClick : undefined}
        disabled={onClick ? disabled : undefined}
        style={style}
        aria-label="Carta virada para baixo"
        className={`relative select-none overflow-hidden border-white bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 shadow-lg flex items-center justify-center transition-all duration-200 ${
          cfg.caixa
        } ${
          interativo
            ? 'cursor-pointer hover:-translate-y-1.5 hover:shadow-[0_10px_22px_rgba(251,191,36,0.28)] active:scale-95'
            : ''
        } ${className}`}
      >
        <div className="absolute inset-1 rounded-lg border border-red-500/40 pointer-events-none" />
        <div className="-rotate-[24deg] rounded-full bg-gradient-to-r from-red-600 via-red-500 to-amber-500 border-2 border-amber-200 shadow-md flex items-center justify-center">
          <span className={`font-black italic tracking-wider text-yellow-200 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.9)] ${cfg.unoVerso}`}>
            UNO
          </span>
        </div>
      </Tag>
    );
  }

  const tema = TEMAS_COR_UNO[carta.cor] || TEMAS_COR_UNO.preto;
  const temaCorAtiva = corAtiva && TEMAS_COR_UNO[corAtiva] ? TEMAS_COR_UNO[corAtiva] : null;
  const mostrarSeloCorAtiva =
    carta.cor === 'preto' && corAtiva && corAtiva !== 'preto' && temaCorAtiva;

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick ? handleClick : undefined}
      disabled={onClick ? disabled : undefined}
      style={style}
      title={descreverCartaUno(carta)}
      aria-label={descreverCartaUno(carta)}
      className={`relative select-none overflow-hidden border-white shadow-lg flex items-center justify-center transition-all duration-200 ${
        cfg.caixa
      } ${tema.fundo} ${
        jogavel && !disabled
          ? 'cursor-pointer ring-2 ring-white/95 shadow-[0_0_16px_rgba(255,255,255,0.34)] hover:-translate-y-3 hover:scale-105 hover:shadow-2xl active:scale-95'
          : interativo
          ? 'cursor-pointer hover:-translate-y-1.5 active:scale-95'
          : ''
      } ${selecionada ? 'ring-4 ring-yellow-300 -translate-y-3 scale-105' : ''} ${
        mostrarSeloCorAtiva ? `ring-4 ${temaCorAtiva.anel}` : ''
      } ${className}`}
    >
      {/* Brilho diagonal sutil */}
      <div className="absolute inset-0 bg-gradient-to-tr from-black/15 via-transparent to-white/25 pointer-events-none" />

      {/* Índice superior esquerdo */}
      <div
        className={`absolute top-1 left-1.5 font-black text-white drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)] flex items-center justify-center ${cfg.canto}`}
      >
        <IndiceCanto carta={carta} size={cfg.iconeCanto} />
      </div>

      {/* Oval branco central */}
      <div className="w-[78%] h-[68%] -rotate-[22deg] rounded-[999px] bg-white/95 shadow-inner flex items-center justify-center border border-slate-200/80">
        <div className="rotate-[22deg] flex items-center justify-center">
          <ConteudoCentral carta={carta} tema={tema} cfg={cfg} />
        </div>
      </div>

      {/* Índice inferior direito invertido */}
      <div
        className={`absolute bottom-1 right-1.5 rotate-180 font-black text-white drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)] flex items-center justify-center ${cfg.canto}`}
      >
        <IndiceCanto carta={carta} size={cfg.iconeCanto} />
      </div>

      {/* Indicador de cor escolhida quando há um Coringa ativo na mesa */}
      {mostrarSeloCorAtiva && (
        <span
          className={`absolute bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide border shadow ${temaCorAtiva.badge}`}
        >
          {temaCorAtiva.nome}
        </span>
      )}
    </Tag>
  );
}
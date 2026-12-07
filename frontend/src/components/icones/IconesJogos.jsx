import React from 'react';

// Ícones próprios de cada jogo (SVG), usados no menu.
// Para um novo jogo, crie um novo ícone aqui e registre em src/games/catalogo.js

export function IconeOrigami({ size = 64, className = '' }) {
  const bolsos = [
    { x: 6,  y: 6,  c1: '#f87171', c2: '#dc2626' },
    { x: 34, y: 6,  c1: '#60a5fa', c2: '#2563eb' },
    { x: 6,  y: 34, c1: '#34d399', c2: '#059669' },
    { x: 34, y: 34, c1: '#fcd34d', c2: '#f59e0b' },
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        {bolsos.map((b, i) => (
          <linearGradient key={i} id={`ico-ori-${i}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={b.c1} />
            <stop offset="1" stopColor={b.c2} />
          </linearGradient>
        ))}
      </defs>
      <path d="M32,22 L42,32 L32,42 L22,32 Z" fill="#0f172a" />
      {bolsos.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={b.y} width="24" height="24" rx="5" fill={`url(#ico-ori-${i})`} />
          <path d={`M${b.x + 2},${b.y + 2} L${b.x + 22},${b.y + 2} L${b.x + 2},${b.y + 22} Z`} fill="rgba(0,0,0,0.16)" />
          <path d={`M${b.x + 22},${b.y + 2} L${b.x + 2},${b.y + 22}`} stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

export function IconeStop({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ico-stop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#f97316" />
        </linearGradient>
      </defs>
      <path d="M22,4 H42 L60,22 V42 L42,60 H22 L4,42 V22 Z" fill="url(#ico-stop)" stroke="#fde68a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M24,9 H40 L55,24 V40 L40,55 H24 L9,40 V24 Z" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" strokeLinejoin="round" />
      <text x="32" y="38" textAnchor="middle" fontSize="15" fontWeight="800" fill="#1e293b" fontFamily="system-ui, sans-serif">STOP</text>
    </svg>
  );
}

export function IconeVelha({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ico-velha-grade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#818cf8" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      {/* Grade 3x3 */}
      <path
        d="M24,8 V56 M40,8 V56 M8,24 H56 M8,40 H56"
        stroke="url(#ico-velha-grade)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* X no canto superior esquerdo */}
      <path
        d="M11,11 L19,19 M19,11 L11,19"
        stroke="#34d399"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* O no centro */}
      <circle
        cx="32"
        cy="32"
        r="4.5"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="3.5"
      />
    </svg>
  );
}

export function IconeDama({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ico-dama-peca-escura" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#334155" />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="ico-dama-peca-clara" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8fafc" />
          <stop offset="1" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>
      {/* Peça clara atrás à esquerda */}
      <circle cx="24" cy="38" r="16" fill="url(#ico-dama-peca-clara)" stroke="#94a3b8" strokeWidth="2.5" />
      <circle cx="24" cy="38" r="10.5" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
      {/* Peça escura na frente à direita */}
      <circle cx="40" cy="27" r="16" fill="url(#ico-dama-peca-escura)" stroke="#fb7185" strokeWidth="2.5" />
      <circle cx="40" cy="27" r="10.5" fill="none" stroke="#64748b" strokeWidth="1.5" />
      {/* Coroa de Dama */}
      <path
        d="M33,31 L35,22 L40,26 L45,22 L47,31 Z"
        fill="#fbbf24"
        stroke="#fef08a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconeXadrez({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ico-xadrez-peca" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8fafc" />
          <stop offset="1" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="ico-xadrez-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#0e7490" />
        </linearGradient>
      </defs>
      {/* Silhueta do Cavalo de Xadrez */}
      <path
        d="M22,45 C22,36 27,31 29,26 C25,27 20,28 18,25 C16,22 21,16 27,13 L31,8 L34,12 C41,15 45,24 43,36 L42,45 Z"
        fill="url(#ico-xadrez-peca)"
        stroke="#22d3ee"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Detalhe da crina */}
      <path
        d="M35,15 C39,19 41,26 39,36"
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Olho */}
      <circle cx="27" cy="18" r="1.8" fill="#0f172a" />
      {/* Base da peça */}
      <rect x="19" y="45" width="26" height="4" rx="2" fill="url(#ico-xadrez-base)" />
      <rect x="15" y="50" width="34" height="6" rx="3" fill="#0f172a" stroke="#22d3ee" strokeWidth="2" />
    </svg>
  );
}

export function IconeForca({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ico-forca-haste" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      {/* Base e estrutura da forca */}
      <path
        d="M11,55 H39 M21,55 V10 H46 M21,19 L30,10"
        fill="none"
        stroke="url(#ico-forca-haste)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Corda */}
      <line x1="46" y1="10" x2="46" y2="19" stroke="#fbbf24" strokeWidth="2.8" strokeLinecap="round" />
      {/* Cabeça */}
      <circle cx="46" cy="24.5" r="5.5" fill="#0f172a" stroke="#f8fafc" strokeWidth="2.5" />
      {/* Tronco */}
      <line x1="46" y1="30" x2="46" y2="43" stroke="#f8fafc" strokeWidth="2.8" strokeLinecap="round" />
      {/* Braços */}
      <path d="M39,36 L46,32.5 L53,36" fill="none" stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* Pernas */}
      <path d="M40.5,51 L46,43 L51.5,51" fill="none" stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconeDomino({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ico-domino-peca" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffbeb" />
          <stop offset="1" stopColor="#fde68a" />
        </linearGradient>
      </defs>
      <g transform="rotate(-14 32 32)">
        {/* Corpo da peça de dominó */}
        <rect
          x="18"
          y="7"
          width="28"
          height="50"
          rx="5"
          fill="url(#ico-domino-peca)"
          stroke="#f97316"
          strokeWidth="2.6"
        />
        {/* Divisória central */}
        <line
          x1="21"
          y1="32"
          x2="43"
          y2="32"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Metade superior (3 pontos) */}
        <circle cx="25" cy="14" r="2.3" fill="#0f172a" />
        <circle cx="32" cy="19.5" r="2.3" fill="#0f172a" />
        <circle cx="39" cy="25" r="2.3" fill="#0f172a" />
        {/* Metade inferior (5 pontos) */}
        <circle cx="25" cy="39" r="2.3" fill="#0f172a" />
        <circle cx="39" cy="39" r="2.3" fill="#0f172a" />
        <circle cx="32" cy="44.5" r="2.3" fill="#0f172a" />
        <circle cx="25" cy="50" r="2.3" fill="#0f172a" />
        <circle cx="39" cy="50" r="2.3" fill="#0f172a" />
      </g>
    </svg>
  );
}

export function IconeCacaPalavra({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Grade de letras */}
      <rect
        x="7"
        y="7"
        width="43"
        height="43"
        rx="7"
        fill="#0f172a"
        stroke="#38bdf8"
        strokeWidth="2.4"
      />
      {/* Destaque de palavra encontrada na primeira linha */}
      <rect
        x="11"
        y="12"
        width="35"
        height="10"
        rx="5"
        fill="rgba(56, 189, 248, 0.32)"
        stroke="#38bdf8"
        strokeWidth="1.4"
      />
      {/* Letras da grade */}
      <g
        fontFamily="monospace"
        fontWeight="800"
        fontSize="9.5"
        textAnchor="middle"
        fill="#e2e8f0"
      >
        <text x="17" y="20" fill="#7dd3fc">S</text>
        <text x="28.5" y="20" fill="#7dd3fc">O</text>
        <text x="40" y="20" fill="#7dd3fc">L</text>

        <text x="17" y="32">M</text>
        <text x="28.5" y="32">A</text>
        <text x="40" y="32">R</text>

        <text x="17" y="44">P</text>
        <text x="28.5" y="44">A</text>
      </g>
      {/* Lupa no canto inferior direito */}
      <circle
        cx="45"
        cy="45"
        r="9.5"
        fill="#0f172a"
        stroke="#fbbf24"
        strokeWidth="2.8"
      />
      <line
        x1="52"
        y1="52"
        x2="58"
        y2="58"
        stroke="#fbbf24"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconeCruzadinha({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Coluna vertical */}
      <rect x="20" y="8" width="12" height="12" rx="2.5" fill="#1e293b" stroke="#e879f9" strokeWidth="2" />
      <rect x="20" y="32" width="12" height="12" rx="2.5" fill="#1e293b" stroke="#e879f9" strokeWidth="2" />
      <rect x="20" y="44" width="12" height="12" rx="2.5" fill="#1e293b" stroke="#e879f9" strokeWidth="2" />

      {/* Linha horizontal */}
      <rect x="8" y="20" width="12" height="12" rx="2.5" fill="#1e293b" stroke="#f472b6" strokeWidth="2" />
      <rect x="32" y="20" width="12" height="12" rx="2.5" fill="#1e293b" stroke="#f472b6" strokeWidth="2" />
      <rect x="44" y="20" width="12" height="12" rx="2.5" fill="#1e293b" stroke="#f472b6" strokeWidth="2" />

      {/* Casa de cruzamento destacada */}
      <rect
        x="20"
        y="20"
        width="12"
        height="12"
        rx="2.5"
        fill="rgba(232, 121, 249, 0.35)"
        stroke="#fbbf24"
        strokeWidth="2.2"
      />

      <g fontFamily="monospace" fontWeight="800" fontSize="8.5" textAnchor="middle" fill="#f8fafc">
        <text x="26" y="17">A</text>
        <text x="14" y="29">C</text>
        <text x="26" y="29" fill="#fde047">R</text>
        <text x="38" y="29">U</text>
        <text x="50" y="29">Z</text>
        <text x="26" y="41">T</text>
        <text x="26" y="53">E</text>
      </g>
    </svg>
  );
}

export function IconeMemoria({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Carta de trás (virada) */}
      <g transform="rotate(-10 24 32)">
        <rect
          x="10"
          y="12"
          width="26"
          height="36"
          rx="5"
          fill="#1e293b"
          stroke="#a3e635"
          strokeWidth="2.4"
        />
        <text
          x="23"
          y="35"
          textAnchor="middle"
          fontSize="16"
          fontWeight="800"
          fill="#a3e635"
          fontFamily="system-ui, sans-serif"
        >
          ?
        </text>
      </g>

      {/* Carta da frente (revelada com estrela) */}
      <g transform="rotate(8 40 34)">
        <rect
          x="27"
          y="15"
          width="26"
          height="36"
          rx="5"
          fill="#0f172a"
          stroke="#34d399"
          strokeWidth="2.4"
        />
        <path
          d="M40,23 L42.4,28.2 L48,29 L43.9,32.9 L44.9,38.5 L40,35.8 L35.1,38.5 L36.1,32.9 L32,29 L37.6,28.2 Z"
          fill="#fbbf24"
          stroke="#fef08a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function IconeMinhoca({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Corpo/Caminho da minhoca (estilo melancia: borda verde, meio claro, centro vermelho) */}
      <path
        d="M 13,49 Q 29,48 26,36 T 39,21"
        fill="none"
        stroke="#15803d"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d="M 13,49 Q 29,48 26,36 T 39,21"
        fill="none"
        stroke="#4ade80"
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      <path
        d="M 13,49 Q 29,48 26,36 T 39,21"
        fill="none"
        stroke="#ef4444"
        strokeWidth="6.2"
        strokeLinecap="round"
      />

      {/* Sementes ao longo do corpo */}
      <circle cx="18" cy="47.5" r="1.1" fill="#0f172a" />
      <circle cx="25.5" cy="40.5" r="1.1" fill="#0f172a" />
      <circle cx="25.5" cy="31" r="1.1" fill="#0f172a" />
      <circle cx="31.5" cy="24.5" r="1.1" fill="#0f172a" />

      {/* Cabeça da minhoca */}
      <circle cx="39" cy="21" r="7.5" fill="#15803d" />
      <circle cx="39" cy="21" r="5.3" fill="#ef4444" />

      {/* Olhos */}
      <circle cx="37.5" cy="18.2" r="2" fill="#ffffff" />
      <circle cx="38" cy="18" r="1" fill="#0f172a" />
      <circle cx="41.5" cy="22" r="2" fill="#ffffff" />
      <circle cx="42" cy="21.8" r="1" fill="#0f172a" />

      {/* Frutinha brilhante à frente */}
      <circle cx="51" cy="13.5" r="4.5" fill="#fbbf24" stroke="#fef08a" strokeWidth="1.2" />
      <path d="M51,9 C52,6.5 54.5,6.5 55,8.5" fill="none" stroke="#34d399" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconeUno({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Carta de trás (azul) */}
      <g transform="rotate(-14 25 33)">
        <rect
          x="11"
          y="11"
          width="27"
          height="42"
          rx="5"
          fill="#2563eb"
          stroke="#ffffff"
          strokeWidth="2.4"
        />
        <ellipse
          cx="24.5"
          cy="32"
          rx="9.5"
          ry="14.5"
          transform="rotate(20 24.5 32)"
          fill="#ffffff"
        />
        <text
          x="24.5"
          y="36.5"
          textAnchor="middle"
          fontSize="13"
          fontWeight="900"
          fill="#2563eb"
          fontFamily="system-ui, sans-serif"
        >
          7
        </text>
      </g>

      {/* Carta da frente (vermelha com oval UNO) */}
      <g transform="rotate(10 39 33)">
        <rect
          x="26"
          y="11"
          width="27"
          height="42"
          rx="5"
          fill="#dc2626"
          stroke="#ffffff"
          strokeWidth="2.4"
        />
        <ellipse
          cx="39.5"
          cy="32"
          rx="10"
          ry="15"
          transform="rotate(22 39.5 32)"
          fill="#0f172a"
          stroke="#fde047"
          strokeWidth="1.5"
        />
        <text
          x="39.5"
          y="35"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="900"
          fill="#fde047"
          fontFamily="system-ui, sans-serif"
        >
          UNO
        </text>
      </g>
    </svg>
  );
}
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

export function IconeBatalhaNaval({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ico-naval-mar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0c4a6e" />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      {/* Grade / Radar naval */}
      <rect
        x="7"
        y="7"
        width="50"
        height="50"
        rx="9"
        fill="url(#ico-naval-mar)"
        stroke="#38bdf8"
        strokeWidth="2.5"
      />
      <path
        d="M23.6,7 V57 M40.3,7 V57 M7,23.6 H57 M7,40.3 H57"
        stroke="rgba(56, 189, 248, 0.25)"
        strokeWidth="1.5"
      />
      {/* Navio estilizado */}
      <path
        d="M15,36 L49,36 L44,44 L20,44 Z"
        fill="#38bdf8"
        stroke="#e0f2fe"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="26" y="27" width="12" height="9" rx="2" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="1.5" />
      <line x1="32" y1="18" x2="32" y2="27" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
      {/* Mira / impacto */}
      <circle cx="45" cy="19" r="5" fill="none" stroke="#fbbf24" strokeWidth="2.2" />
      <circle cx="45" cy="19" r="1.8" fill="#fb7185" />
    </svg>
  );
}

export function IconePPT({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Pedra (canto inferior esquerdo) */}
      <polygon
        points="11,48 8,39 14,31 23,30 29,36 27,46 18,49"
        fill="#a8a29e"
        stroke="#fbbf24"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Papel (canto superior direito) */}
      <g transform="rotate(10 42 22)">
        <rect
          x="31"
          y="10"
          width="22"
          height="26"
          rx="3.5"
          fill="#e0f2fe"
          stroke="#38bdf8"
          strokeWidth="2.2"
        />
        <line x1="35" y1="17" x2="49" y2="17" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
        <line x1="35" y1="23" x2="47" y2="23" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
        <line x1="35" y1="29" x2="44" y2="29" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
      </g>
      {/* Tesoura (cruzada no centro/base) */}
      <circle cx="35" cy="48" r="4" fill="none" stroke="#fb7185" strokeWidth="2.4" />
      <circle cx="46" cy="48" r="4" fill="none" stroke="#fb7185" strokeWidth="2.4" />
      <line x1="37.5" y1="45" x2="47" y2="33" stroke="#fda4af" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="43.5" y1="45" x2="34" y2="33" stroke="#fda4af" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function IconeQuebraCabeca({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Grade de peças do quebra-cabeça */}
      <rect
        x="8"
        y="8"
        width="48"
        height="48"
        rx="8"
        fill="#0f172a"
        stroke="#34d399"
        strokeWidth="2.4"
      />
      {/* Peça superior esquerda */}
      <path
        d="M11,11 H31 V16 A4,4 0 0,0 31,24 V31 H24 A4,4 0 0,1 16,31 H11 Z"
        fill="#10b981"
        stroke="#a7f3d0"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Peça superior direita */}
      <path
        d="M33,11 H53 V31 H48 A4,4 0 0,0 40,31 H33 V24 A4,4 0 0,1 33,16 Z"
        fill="#38bdf8"
        stroke="#bae6fd"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Peça inferior esquerda */}
      <path
        d="M11,33 H16 A4,4 0 0,0 24,33 H31 V40 A4,4 0 0,1 31,48 V53 H11 Z"
        fill="#f59e0b"
        stroke="#fde68a"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Peça inferior direita (encaixe destacado) */}
      <path
        d="M33,33 H40 A4,4 0 0,1 48,33 H53 V53 H33 V48 A4,4 0 0,0 33,40 Z"
        fill="#a855f7"
        stroke="#e9d5ff"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconeHillside({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ico-hill-ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f172a" />
          <stop offset="1" stopColor="#1e3a5f" />
        </linearGradient>
        <linearGradient id="ico-hill-morro" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#10b981" />
          <stop offset="1" stopColor="#065f46" />
        </linearGradient>
      </defs>
      {/* Fundo arredondado */}
      <rect
        x="6"
        y="6"
        width="52"
        height="52"
        rx="11"
        fill="url(#ico-hill-ceu)"
        stroke="#fbbf24"
        strokeWidth="2.4"
      />
      {/* Montanha ao fundo */}
      <path
        d="M8,43 L23,24 L36,37 L46,27 L56,41 V50 H8 Z"
        fill="rgba(56, 189, 248, 0.22)"
      />
      {/* Colina principal */}
      <path
        d="M8,52 Q26,48 39,35 T56,24 V52 A4,4 0 0,1 52,56 H12 A4,4 0 0,1 8,52 Z"
        fill="url(#ico-hill-morro)"
      />
      {/* Grama da superfície */}
      <path
        d="M8,51 Q26,47 39,34 T56,23"
        fill="none"
        stroke="#4ade80"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Carro subindo a ladeira inclinado */}
      <g transform="translate(33, 31) rotate(-32)">
        {/* Chama de nitro N2O */}
        <polygon points="-14,-2 -23,-4 -18,0 -22,3 -14,2" fill="#38bdf8" />
        {/* Capacete do piloto */}
        <circle cx="-1" cy="-9.5" r="3.4" fill="#fde047" stroke="#0f172a" strokeWidth="1" />
        {/* Carroceria */}
        <rect x="-13" y="-7" width="26" height="8.5" rx="3" fill="#ef4444" stroke="#fecaca" strokeWidth="1.2" />
        {/* Cabine / capô */}
        <rect x="-6" y="-11" width="12" height="4.5" rx="2" fill="#f59e0b" />
        {/* Rodas */}
        <circle cx="-8" cy="3.5" r="4.3" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
        <circle cx="8" cy="3.5" r="4.3" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export function IconeRevoada({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Céu e grama em pixel art */}
      <rect x="6" y="6" width="52" height="52" rx="6" fill="#4aa8ff" stroke="#bae6fd" strokeWidth="2" />
      <rect x="6" y="38" width="52" height="20" fill="#4caf3c" />
      <rect x="6" y="46" width="52" height="12" rx="0" fill="#2f7d32" />
      <rect x="40" y="14" width="10" height="10" fill="#fff3a0" />
      {/* Pato em voo */}
      <rect x="16" y="26" width="4" height="4" fill="#2b2b2b" />
      <rect x="18" y="24" width="14" height="9" fill="#2b2b2b" />
      <rect x="20" y="31" width="9" height="2" fill="#e8d8b0" />
      <rect x="30" y="20" width="8" height="8" fill="#1f7a3a" />
      <rect x="37" y="23" width="6" height="3" fill="#f0a020" />
      <rect x="34" y="22" width="2" height="2" fill="#ffffff" />
      <rect x="21" y="16" width="9" height="8" fill="#9a9a9a" />
      {/* Mira */}
      <circle cx="34" cy="28" r="11" fill="none" stroke="#ef4444" strokeWidth="2" />
      <path d="M34 13 V20 M34 36 V43 M19 28 H26 M42 28 H49" stroke="#ef4444" strokeWidth="2" />
    </svg>
  );
}
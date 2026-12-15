import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Maximize2, Minimize2, Smartphone, Tablet, Laptop, Monitor, Tv, Volume2, VolumeX } from 'lucide-react';
import { tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

// =====================================================================
// REVOADA RETRÔ — jogo solo inspirado nos clássicos de tiro ao pato.
// Canvas 256x224 com escala autoadaptativa (3x a 6x) e passo fixo 60 FPS.
// =====================================================================
const W = 256;
const H = 224;
const ESC_BASE = 4; // grade de sub-pixel 16-bit
const CHAO = 176; // linha da grama
const RODADAS = 10;
const CHAVE_RECORDE = 'revoada-retro:recorde';

const CENARIOS = [
  { nome: 'Campo Ensolarado', ceu: ['#4aa8ff', '#bfe6ff'], astro: { t: 'sol', x: 204, y: 30, c: '#fff3a0' }, colina: '#3f9b3a', colina2: '#2f7d32', chao: '#4caf3c', deco: 'arvores', clima: 'nuvens', copa: '#1f6b2a' },
  { nome: 'Pântano do Entardecer', ceu: ['#6a2f7f', '#ffb25a'], astro: { t: 'sol', x: 64, y: 96, c: '#ffd27a' }, colina: '#2d5a3d', colina2: '#1f4430', chao: '#3a6b45', deco: 'juncos', clima: 'nuvens', copa: '#1f4430' },
  { nome: 'Floresta Nevada', ceu: ['#8fb8e8', '#eaf6ff'], astro: { t: 'sol', x: 200, y: 34, c: '#ffffff' }, colina: '#cfe3f5', colina2: '#a9c6e0', chao: '#f2f8ff', deco: 'pinheiros', clima: 'neve', copa: '#1f5a3a' },
  { nome: 'Deserto Escarlate', ceu: ['#e8602c', '#ffe08a'], astro: { t: 'sol', x: 128, y: 74, c: '#fff0b0' }, colina: '#c4572e', colina2: '#9a3f22', chao: '#e0b060', deco: 'cactos', clima: 'poeira', copa: '#2a8a3a' },
  { nome: 'Noite Estrelada', ceu: ['#050a24', '#1e2f66'], astro: { t: 'lua', x: 54, y: 34, c: '#f4f1d0' }, colina: '#142a3a', colina2: '#0d1c2a', chao: '#1d4a35', deco: 'arvores', clima: 'estrelas', copa: '#0d2a22' },
];

const PATOS = {
  preto: { corpo: '#2b2b2b', cab: '#1f7a3a', asa: '#6a6a6a' },
  azul: { corpo: '#2a4fb0', cab: '#1a2f80', asa: '#7f9ff5' },
  vermelho: { corpo: '#b02a2a', cab: '#6a1a1a', asa: '#f08080' },
  dourado: { corpo: '#e0b020', cab: '#fff070', asa: '#fff4a0' },
};

// ---------------------------------------------------------------------
// DETECÇÃO INTELIGENTE DE DISPOSITIVO E VIEWPORT
// ---------------------------------------------------------------------
function detectarDispositivo() {
  if (typeof window === 'undefined') {
    return {
      tipo: 'desktop',
      rotulo: 'Desktop',
      toque: false,
      retrato: false,
      escInterna: 4,
      margemAlvo: 2.5,
      dica: 'Clique para atirar · 3 tiros por rodada · P pausar · F tela cheia',
    };
  }

  const w = window.innerWidth;
  const h = window.innerHeight;
  const menorLado = Math.min(w, h);
  const maiorLado = Math.max(w, h);
  const retrato = h > w;
  const ua = navigator.userAgent || '';

  const toque =
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window ||
    (navigator.maxTouchPoints || 0) > 0;

  const ehTvUa = /SmartTV|SMART-TV|Tizen|Web0S|WebOS|Android TV|BRAVIA|AppleTV|CrKey|AFT|HbbTV|NetCast|Viera|Xbox|PlayStation/i.test(ua);
  const ehTvTela = !toque && (maiorLado >= 2560 || (maiorLado >= 1920 && window.devicePixelRatio <= 1.25 && menorLado >= 1050 && ehTvUa));

  if (ehTvUa || ehTvTela) {
    return {
      tipo: 'tv',
      rotulo: 'Smart TV',
      toque: false,
      retrato: false,
      escInterna: 6, // 1536x1344 para telas grandes 1080p/4K
      margemAlvo: 4,
      dica: 'Setas / Controle: mirar · OK / Enter: atirar · F: tela cheia',
    };
  }

  if (toque && menorLado < 600) {
    return {
      tipo: 'smartphone',
      rotulo: 'Smartphone',
      toque: true,
      retrato,
      escInterna: 3, // 768x672: leve na GPU mobile e nítido na tela do celular
      margemAlvo: 5.5, // compensa a largura do dedo no toque
      dica: 'Toque para atirar · Arraste o dedo para mirar',
    };
  }

  if (toque && menorLado >= 600) {
    return {
      tipo: 'tablet',
      rotulo: 'Tablet',
      toque: true,
      retrato,
      escInterna: 4,
      margemAlvo: 4.5,
      dica: 'Toque para atirar · Arraste para mirar · 3 tiros por rodada',
    };
  }

  if (maiorLado < 1680) {
    return {
      tipo: 'laptop',
      rotulo: 'Laptop',
      toque: false,
      retrato,
      escInterna: 4,
      margemAlvo: 2.5,
      dica: 'Clique para atirar · 3 tiros por rodada · P pausar · F tela cheia',
    };
  }

  return {
    tipo: 'desktop',
    rotulo: 'Desktop',
    toque: false,
    retrato,
    escInterna: 5, // 1280x1120 para monitores Full HD / QHD / 4K
    margemAlvo: 2.5,
    dica: 'Clique para atirar · 3 tiros por rodada · P pausar · F tela cheia',
  };
}

const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mistura = (a, b, t) => {
  const A = hex2rgb(a);
  const B = hex2rgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
};
const rnd = (s) => {
  const x = Math.sin(s * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const R = (c, x, y, w, h, cor) => {
  c.fillStyle = cor;
  c.fillRect(Math.round(x * ESC_BASE) / ESC_BASE, Math.round(y * ESC_BASE) / ESC_BASE, w, h);
};
const RO = (c, x, y, w, h, cor) => {
  R(c, x - 0.5, y - 0.5, w + 1, h + 1, '#101010');
  R(c, x, y, w, h, cor);
};
const clara = (cor, t = 0.28) => mistura(cor, '#ffffff', t);
const escura = (cor, t = 0.3) => mistura(cor, '#000000', t);
const T = (c, s, x, y, size, cor, al = 'left') => {
  c.font = `bold ${size}px monospace`;
  c.textAlign = al;
  c.textBaseline = 'top';
  c.fillStyle = '#000';
  c.fillText(s, x + 1, y + 1);
  c.fillStyle = cor;
  c.fillText(s, x, y);
};
const pad = (n, d = 6) => String(Math.max(0, Math.floor(n))).padStart(d, '0');

// ---------------------------------------------------------------------
// CENÁRIOS (pré-renderizados conforme a escala do dispositivo)
// ---------------------------------------------------------------------
const cacheFundo = {};
const cacheGrama = {};

function montarFundo(i, esc) {
  const cv = document.createElement('canvas');
  cv.width = W * esc;
  cv.height = H * esc;
  const c = cv.getContext('2d');
  c.scale(esc, esc);
  const S = CENARIOS[i];
  for (let y = 0; y < CHAO; y += 1) R(c, 0, y, W, 1, mistura(S.ceu[0], S.ceu[1], y / CHAO));

  const a = S.astro;
  for (let dy = -12; dy <= 12; dy += 1) {
    for (let dx = -12; dx <= 12; dx += 1) {
      const d = dx * dx + dy * dy;
      if (d <= 144) R(c, a.x + dx, a.y + dy, 1, 1, d > 110 ? escura(a.c, 0.08) : a.c);
    }
  }
  if (a.t === 'lua') {
    R(c, a.x - 6, a.y - 4, 4, 4, '#d6d2a8');
    R(c, a.x + 2, a.y + 2, 4, 4, '#d6d2a8');
  }

  for (let x = 0; x < W; x += 1) {
    const h1 = 34 + 10 * Math.sin(x * 0.03 + i) + 6 * Math.sin(x * 0.09);
    R(c, x, CHAO - h1 - 8, 1, h1 + 8, S.colina2);
    R(c, x, CHAO - h1 - 8, 1, 1, clara(S.colina2, 0.18));
    const h2 = 18 + 8 * Math.sin(x * 0.05 + 2 + i);
    R(c, x, CHAO - h2, 1, h2, S.colina);
    R(c, x, CHAO - h2, 1, 1, clara(S.colina, 0.2));
  }

  R(c, 0, CHAO, W, H - CHAO, S.chao);
  const pos = [18, 66, 118, 172, 228];
  if (S.deco === 'arvores') {
    pos.forEach((x) => {
      R(c, x, CHAO - 22, 4, 22, '#6b3f1d');
      R(c, x - 10, CHAO - 44, 24, 14, S.copa);
      R(c, x - 6, CHAO - 52, 16, 10, mistura(S.copa, '#ffffff', 0.12));
      R(c, x - 8, CHAO - 32, 20, 10, S.copa);
    });
  } else if (S.deco === 'juncos') {
    R(c, 0, CHAO - 4, W, 4, '#3a7a9a');
    for (let x = 2; x < W; x += 7) {
      const h = 14 + Math.floor(rnd(x) * 16);
      R(c, x, CHAO - h, 2, h, '#5a4a2a');
      R(c, x - 1, CHAO - h - 2, 4, 7, '#7a4a1e');
    }
  } else if (S.deco === 'pinheiros') {
    pos.forEach((x) => {
      R(c, x, CHAO - 8, 4, 8, '#5a3a1a');
      for (let k = 0; k < 4; k += 1) {
        R(c, x - 12 + k * 3, CHAO - 14 - k * 10, 28 - k * 6, 10, S.copa);
        R(c, x - 12 + k * 3, CHAO - 14 - k * 10, 28 - k * 6, 3, '#ffffff');
      }
    });
  } else if (S.deco === 'cactos') {
    R(c, 20, CHAO - 50, 56, 50, S.colina2);
    R(c, 20, CHAO - 50, 56, 4, '#d8764a');
    pos.forEach((x, k) => {
      if (k % 2 === 0) return;
      R(c, x, CHAO - 32, 6, 32, S.copa);
      R(c, x - 6, CHAO - 22, 6, 4, S.copa);
      R(c, x - 6, CHAO - 28, 4, 10, S.copa);
      R(c, x + 6, CHAO - 18, 6, 4, S.copa);
      R(c, x + 8, CHAO - 26, 4, 12, S.copa);
    });
  }
  for (let k = 0; k < 40; k += 1) R(c, rnd(k + i) * W, CHAO + 4 + rnd(k * 3 + i) * (H - CHAO - 4), 2, 1, mistura(S.chao, '#000000', 0.18));
  return cv;
}

function montarGrama(i, esc) {
  const cv = document.createElement('canvas');
  cv.width = W * esc;
  cv.height = H * esc;
  const c = cv.getContext('2d');
  c.scale(esc, esc);
  const S = CENARIOS[i];
  const g1 = mistura(S.chao, '#000000', 0.38);
  const g2 = mistura(S.chao, '#ffffff', 0.08);
  R(c, 0, CHAO + 8, W, 20, g1);
  for (let x = 0; x < W; x += 1.5) {
    const h = 8 + Math.floor(rnd(x + i * 7) * 14);
    R(c, x, CHAO + 12 - h, 1.5, h + 4, Math.round(x / 1.5) % 2 ? g1 : g2);
    R(c, x, CHAO + 12 - h, 1.5, 1, clara(g2, 0.25));
  }
  return cv;
}

const fundo = (i, esc) => (cacheFundo[`${i}_${esc}`] ||= montarFundo(i, esc));
const grama = (i, esc) => (cacheGrama[`${i}_${esc}`] ||= montarGrama(i, esc));

// ---------------------------------------------------------------------
// SPRITES (pixel art 16-bit com sub-pixels)
// ---------------------------------------------------------------------
const partes = (c, lista, contorno = 0.45) => {
  lista.forEach(([x, y, w, h]) => R(c, x - contorno, y - contorno, w + contorno * 2, h + contorno * 2, '#101010'));
  lista.forEach(([x, y, w, h, cor]) => R(c, x, y, w, h, cor));
};

function desenharPato(c, p, t) {
  const cor = PATOS[p.tipo];
  c.save();
  c.translate(Math.round(p.x + 12), Math.round(p.y + 8));
  if (p.estado === 'caindo') c.rotate(Math.PI / 2);
  else if (p.dir < 0) c.scale(-1, 1);
  c.translate(-12, -8);
  const f = p.estado === 'atingido' ? 0 : Math.floor(t / 5 + p.fase) % 3;
  const asa = f === 0 ? [6, -1, 8, 7] : f === 1 ? [5, 4, 10, 3] : [6, 11, 8, 6];
  partes(c, [
    [0, 6.5, 3.5, 2.5, cor.corpo],
    [2, 5, 13, 8, cor.corpo],
    [13, 1, 7, 7, cor.cab],
    [19.5, 4, 4.5, 3, '#f0a020'],
    [...asa, cor.asa],
  ]);
  R(c, 2, 5, 13, 1.5, clara(cor.corpo));
  R(c, 3, 11.5, 11, 1.5, escura(cor.corpo));
  R(c, 4, 9.5, 9, 2, '#e8d8b0');
  R(c, 13, 1, 7, 1.5, clara(cor.cab, 0.35));
  R(c, 12.5, 7.5, 3, 1, '#ffffff');
  R(c, 19.5, 5.5, 4.5, 1, '#c07010');
  R(c, asa[0], asa[1], asa[2], 1.5, clara(cor.asa, 0.4));
  R(c, 0, 6.5, 2, 1, clara(cor.corpo, 0.2));
  if (p.estado === 'atingido' || p.estado === 'caindo') {
    R(c, 16, 3, 2.5, 2.5, '#ffffff');
    R(c, 16.5, 3.5, 1.5, 1.5, '#ff2020');
  } else {
    R(c, 16, 3, 2.5, 2.5, '#ffffff');
    R(c, 17, 3.5, 1.5, 2, '#000000');
  }
  if (p.tipo === 'dourado' && Math.floor(t / 4) % 2 === 0) {
    R(c, 8, 6, 1.5, 1.5, '#ffffff');
    R(c, 12, 10, 1, 1, '#ffffff');
  }
  c.restore();
}

function desenharCao(c, cao, t) {
  const bob = cao.estado === 'andando' ? (Math.floor(t / 6) % 2) * 1.5 : 0;
  const tom = '#c8803c';
  const rindo = cao.estado === 'rindo';
  const fareja = cao.estado === 'farejando';
  const hy = rindo ? -22 + (Math.floor(t / 5) % 2) * 2 : fareja ? -14 + (Math.floor(t / 8) % 2) : -20 + bob;
  const pe = cao.estado === 'andando' ? Math.floor(t / 6) % 2 : 0;
  c.save();
  c.translate(Math.round(cao.x), Math.round(cao.y));
  partes(c, [
    [-14, -14 + bob, 24, 10, tom],
    [-18, -16 + bob, 5, 3, tom],
    [8, hy, 12, 10, tom],
    [18, hy + 4, 6, 5, '#e0a060'],
    [6, hy, 4, 9, '#7a3a14'],
    [-12 + pe * 2, -4, 4, 4, '#a8682c'],
    [4 - pe * 2, -4, 4, 4, '#a8682c'],
  ]);
  R(c, -14, -6 + bob, 24, 2, '#f0d0a0');
  R(c, -14, -14 + bob, 24, 1.5, clara(tom, 0.25));
  R(c, -6, -12.5 + bob, 5, 4, '#a8682c');
  R(c, 8, hy, 12, 1.5, clara(tom, 0.25));
  R(c, 22, hy + 3, 3, 3, '#111111');
  R(c, 14, hy + 2, 2.5, 2.5, '#ffffff');
  R(c, 15, hy + 2.5, 1.5, 2, '#111111');
  if (rindo) R(c, 17, hy + 8, 6, 3, '#ffffff');
  if (cao.estado === 'carregando') {
    cao.carga.forEach((tipo, k) => {
      const cor = PATOS[tipo];
      const ox = -4 + k * 14;
      partes(c, [
        [ox, -44, 4, 14, cor.corpo],
        [ox - 1, -50, 6, 6, cor.cab],
        [ox + 1, -34, 2, 4, '#f0a020'],
        [ox - 4, -42, 4, 4, cor.asa],
        [ox + 4, -42, 4, 4, cor.asa],
      ]);
    });
    R(c, 6, -30, 3, 10, tom);
    R(c, 12, -30, 3, 10, tom);
  }
  c.restore();
}

function desenharMoita(c, x, jig, S) {
  const g2 = S.copa;
  const g1 = escura(g2, 0.25);
  const g3 = clara(g2, 0.22);
  c.save();
  c.translate(jig, 0);
  partes(c, [
    [x - 18, CHAO - 6, 38, 16, g1],
    [x - 14, CHAO - 14, 30, 12, g2],
    [x - 8, CHAO - 20, 18, 8, g2],
  ]);
  R(c, x - 10, CHAO - 12, 6, 3, g3);
  R(c, x + 2, CHAO - 18, 6, 3, g3);
  R(c, x + 8, CHAO - 9, 5, 3, g3);
  R(c, x - 16, CHAO - 1, 5, 2, g3);
  R(c, x - 4, CHAO - 4, 4, 2, g1);
  R(c, x + 12, CHAO - 3, 4, 2, g1);
  if (S.deco === 'pinheiros') R(c, x - 8, CHAO - 20, 18, 3, '#ffffff');
  c.restore();
}

// ---------------------------------------------------------------------
// CAÇADOR (textura 16-bit, animações vivas, 2 braços e arma anti-serrilhada)
// ---------------------------------------------------------------------
const PIVO = { x: 40, y: 173 }; // ombro do caçador
const BTN_NOVO = { x: 38, y: 118, w: 86, h: 22 };
const BTN_LOBBY = { x: 132, y: 118, w: 86, h: 22 };
const dentro = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

function angAlvo(mx, my) {
  const dx = mx - PIVO.x;
  const dy = my - PIVO.y;
  if (dy > -2) return dx >= 0 ? -0.08 : -Math.PI + 0.08;
  return Math.atan2(dy, dx);
}

function desenharCacador(c, G) {
  const a = G.angArma;
  const rec = G.recuo;
  const t = G.t;
  const viradoEsq = Math.cos(a) < 0;

  const resp = Math.sin(t * 0.085) * 0.55;
  const vento = Math.sin(t * 0.17) * 0.9;
  const recTronco = -rec * 0.22;
  const piscando = t % 175 < 4;

  const comemorando =
    (G.fase === 'resultado' && G.cao.estado === 'carregando') ||
    G.fase === 'nivelOk' ||
    G.fase === 'vitoria';
  const contrariado =
    (G.fase === 'resultado' && G.cao.estado === 'rindo') ||
    G.fase === 'gameover';

  const angLocal = viradoEsq
    ? Math.atan2(Math.sin(a), -Math.cos(a))
    : Math.atan2(Math.sin(a), Math.cos(a));
  const tiltCabeca = Math.max(-0.24, Math.min(0.14, angLocal * 0.26)) - rec * 0.018;

  const pele = '#f2be8c';
  const peleLuz = '#ffd8b0';
  const peleSombra = '#c98c58';
  const camisa = '#b83226';
  const camisaEscura = '#7d1b14';
  const camisaClara = '#df5446';
  const colete = '#5c6e3b';
  const coleteEscuro = '#3b4824';
  const coleteClaro = '#7c9152';
  const calca = '#314678';
  const calcaEscura = '#1e2c4f';
  const calcaClara = '#4c67a6';
  const bota = '#5a3216';
  const botaEscura = '#361c0a';
  const botaClara = '#844e26';
  const bone = '#e06c18';
  const boneEscuro = '#9c4308';
  const boneClaro = '#ff9642';

  c.save();
  c.translate(PIVO.x, 196);

  R(c, -9.5, -1, 19, 2.2, 'rgba(0, 0, 0, 0.34)');
  R(c, -7, -0.5, 14, 1.5, 'rgba(0, 0, 0, 0.22)');

  c.save();
  if (viradoEsq) c.scale(-1, 1);

  partes(c, [
    [-6.5, -3.5, 5.5, 3.5, bota],
    [1, -3.5, 6, 3.5, bota],
    [-5.5, -13.5, 4.2, 10, calca],
    [1.2, -13.5, 4.3, 10, calca],
  ], 0.35);

  R(c, -6.5, -1, 5.5, 1, botaEscura);
  R(c, 1, -1, 6, 1, botaEscura);
  R(c, -5.5, -3.5, 4, 1, botaClara);
  R(c, 2, -3.5, 4.5, 1, botaClara);

  R(c, -5.5, -13.5, 1.2, 10, calcaEscura);
  R(c, 1.2, -13.5, 1.2, 10, calcaEscura);
  R(c, 4.2, -11, 1.2, 5, calcaClara);
  R(c, -2.5, -9, 1.5, 2, calcaClara);
  R(c, 3.5, -9, 1.8, 2, calcaClara);

  c.save();
  c.translate(recTronco, resp);

  partes(c, [
    [-6.8, -26.5, 13.6, 13.5, camisa],
    [-6.5, -26.5, 5.5, 13, colete],
    [2.2, -26.5, 4.5, 13, colete],
  ], 0.35);

  R(c, -1, -26, 3.2, 12.5, camisaClara);
  R(c, -1, -24.5, 3.2, 1.5, camisaEscura);
  R(c, -1, -21, 3.2, 1.5, camisaEscura);
  R(c, -1, -17.5, 3.2, 1.5, camisaEscura);
  R(c, 0.2, -26, 1, 12.5, camisaEscura);

  R(c, -6.5, -26.5, 1.5, 13, coleteEscuro);
  R(c, 5.2, -26.5, 1.5, 13, coleteEscuro);
  R(c, -5, -26, 3.5, 1.2, coleteClaro);
  R(c, 2.5, -26, 3.5, 1.2, coleteClaro);
  R(c, -5.5, -22, 4, 0.8, coleteEscuro);
  R(c, -5.5, -18.5, 4, 0.8, coleteEscuro);
  R(c, 3.1, -22.5, 1, 2.6, '#d93829');
  R(c, 3.1, -23.3, 1, 0.9, '#ffd24c');
  R(c, 4.5, -22.5, 1, 2.6, '#d93829');
  R(c, 4.5, -23.3, 1, 0.9, '#ffd24c');

  R(c, -6.8, -14.8, 13.6, 2.1, '#2b180c');
  R(c, -0.5, -15, 3.2, 2.5, '#f2c138');
  R(c, 0.3, -14.3, 1.6, 1.1, '#8c5e12');

  partes(c, [
    [-8.8, -26.2 + vento * 0.4, 3, 2.2, '#d62828'],
    [-5.2, -27.5, 10.4, 2.2, '#e63946'],
  ], 0.3);
  R(c, -4.5, -27.3, 8, 0.8, '#ff758f');

  c.save();
  c.translate(0, -27.5);
  c.rotate(tiltCabeca);

  partes(c, [
    [-4.3, -8.2, 8.8, 8.2, pele],
    [-5.2, -5.2, 1.4, 2.6, peleSombra],
    [-5.6, -11.4, 11.4, 3.8, bone],
    [2.5, -9.2, 5.5, 1.8, boneEscuro],
  ], 0.35);

  R(c, -4.3, -8.2, 1.6, 8.2, peleSombra);
  R(c, 2.8, -7.8, 1.4, 6.5, peleLuz);
  R(c, -4.3, -3.2, 1.4, 3.2, '#5c3317');
  R(c, 4.2, -4.6, 1.1, 1.6, pele);

  R(c, -5.2, -11.4, 10.6, 1.1, boneClaro);
  R(c, -1, -12.3, 2.2, 1, boneClaro);
  R(c, 2.8, -9.2, 4.8, 0.7, '#c85a12');
  R(c, -4.8, -8.8, 2.5, 2.8, boneEscuro);

  const olharY = Math.max(-0.6, Math.min(0.4, angLocal * 0.6));
  if (piscando) {
    R(c, 0.4, -5.6, 2.3, 0.8, '#2b180c');
  } else if (comemorando) {
    R(c, 0.5, -6.2, 2.2, 0.8, '#101010');
    R(c, 0.2, -5.5, 0.8, 0.7, '#101010');
    R(c, 2.3, -5.5, 0.8, 0.7, '#101010');
  } else {
    R(c, 0.4, -6.3, 2.4, 2.2, '#ffffff');
    R(c, 1.5, -6 + olharY, 1.3, 1.6, '#101010');
    R(c, 1.7, -5.9 + olharY, 0.5, 0.5, '#ffffff');
  }

  R(
    c,
    0.2,
    contrariado ? -7.2 : comemorando ? -7.7 : -7.4,
    2.8,
    0.85,
    '#4a2610'
  );

  if (comemorando) {
    R(c, 0.8, -2.5, 2.6, 1.3, '#8c1d18');
    R(c, 1, -2.4, 2.2, 0.5, '#ffffff');
  } else if (contrariado) {
    R(c, 0.8, -2.1, 2.4, 0.8, '#7a3b24');
    R(c, -3.5, -7.2 + (t % 16) * 0.12, 1.2, 2, '#7dd3fc');
  } else {
    R(c, 1, -2.2, 2.1, 0.75, '#8c4a2b');
  }

  c.restore();
  c.restore();
  c.restore();

  c.save();
  c.translate(0, -23 + resp);
  c.rotate(a);
  if (viradoEsq) c.scale(1, -1);
  c.translate(-rec * 0.65, 0);

  partes(c, [
    [-4.5, -2.4, 6.5, 4.2, camisaEscura],
    [-1.5, -1.8, 4.5, 3.2, peleSombra],
  ], 0.3);

  partes(c, [
    [-7.5, -2.3, 8.5, 4.6, '#6e3b18'],
    [-0.5, -1.7, 7.5, 3.2, '#475569'],
    [6.5, -1.6, 21, 2.7, '#1e293b'],
    [8.5, 0.5, 7.5, 2.1, '#7c431c'],
  ], 0.3);

  R(c, -7.5, -2.3, 1.3, 4.6, '#1f1209');
  R(c, -6, -1.8, 5, 1.1, '#9c5a2b');
  R(c, 0.5, -1.1, 4.8, 1.5, '#94a3b8');
  R(c, 2, 1.3, 2.4, 1.1, '#cbd5e1');
  R(c, 6.5, -1.6, 21, 0.85, '#64748b');
  R(c, 26.2, -2.3, 1.2, 0.8, '#facc15');

  partes(c, [
    [1.2, -1.4, 2.8, 3, pele],
    [10.2, -0.4, 3.6, 3.4, pele],
  ], 0.3);
  R(c, 10.6, -0.2, 2.8, 0.9, peleLuz);
  R(c, 11, 2.1, 2.2, 0.7, peleSombra);

  if (rec > 4) {
    R(c, 27.8, -4.2, 6, 8.4, '#fde047');
    R(c, 29, -2.2, 8.5, 4.4, '#ffffff');
    R(c, 31, -5.5, 3.5, 2, 'rgba(255, 255, 255, 0.7)');
    R(c, 31, 3.5, 3.5, 2, 'rgba(255, 255, 255, 0.7)');
  }

  c.restore();
  c.restore();

  const corGrama = escura(CENARIOS[G.cenario].chao, 0.32);
  R(c, PIVO.x - 8, 194.5, 2, 2.5, corGrama);
  R(c, PIVO.x - 1, 195, 2.5, 2, corGrama);
  R(c, PIVO.x + 6, 194.5, 2, 2.5, corGrama);
}

function desenharMira(c, m) {
  [['#000000', 0.5], ['#ffffff', 0]].forEach(([cor, o]) => {
    R(c, m.x - 8 + o, m.y - 0.5 + o, 5, 1, cor);
    R(c, m.x + 3 + o, m.y - 0.5 + o, 5, 1, cor);
    R(c, m.x - 0.5 + o, m.y - 8 + o, 1, 5, cor);
    R(c, m.x - 0.5 + o, m.y + 3 + o, 1, 5, cor);
  });
  R(c, m.x - 0.5, m.y - 0.5, 1, 1, '#ff3030');
}

function desenharBotao(c, b, texto, cor, ativo) {
  RO(c, b.x, b.y, b.w, b.h, ativo ? clara(cor, 0.3) : cor);
  R(c, b.x, b.y, b.w, 2, clara(cor, 0.45));
  T(c, texto, b.x + b.w / 2, b.y + 7, 8, '#ffffff', 'center');
}

// ---------------------------------------------------------------------
// ESTADO E REGRAS
// ---------------------------------------------------------------------
const lerRecorde = () => {
  try {
    return Number(localStorage.getItem(CHAVE_RECORDE)) || 0;
  } catch {
    return 0;
  }
};

const novoJogo = () => ({
  fase: 'menu', timer: 0, t: 0, nivel: 1, nivelInicial: 1, rodada: 0, pontos: 0, combo: 0,
  acertos: 0, meta: 0, patosTotal: 0, historico: [], patos: [], tiros: 3, espera: 0,
  particulas: [], textos: [], shake: 0, flash: 0, tiroFx: null, cenario: 0, recorde: lerRecorde(),
  pausado: false, bonusNivel: 0, mira: { x: 128, y: 80 }, angArma: -1.2, recuo: 0,
  margemAlvo: 3, teclas: {},
  cao: { x: -30, y: CHAO + 4, estado: 'oculto', carga: [] },
});

const params = (n) => ({
  vel: 0.85 + 0.19 * (n - 1),
  tempo: Math.round(60 * (7.2 - 0.38 * (n - 1))),
  patos: n <= 2 ? 1 : 2,
  pDourado: 0.04 + 0.012 * n,
});

function iniciarNivel(G, n) {
  const P = params(n);
  G.nivel = n;
  G.cenario = Math.floor((n - 1) / 2);
  G.rodada = 0;
  G.acertos = 0;
  G.patosTotal = RODADAS * P.patos;
  G.meta = Math.ceil(G.patosTotal * (0.55 + 0.035 * n));
  G.historico = Array(G.patosTotal).fill('p');
  G.cao = { x: -30, y: CHAO + 4, estado: 'oculto', carga: [] };
  G.moita = null;
  G.fase = 'aviso';
  G.timer = 130;
  tocarSom('inicio-partida');
}

function novaRodada(G) {
  G.rodada += 1;
  G.tiros = 3;
  G.patos = [];
  G.combo = 0;
  G.fase = 'intro';
  G.timer = G.rodada === 1 ? 210 : 40;
  G.introTotal = G.timer;
  if (G.rodada === 1) {
    G.moita = { x: 100 + Math.random() * 100, jigAte: 0 };
    G.cao = { x: -30, y: CHAO + 4, estado: 'andando', carga: [] };
  } else {
    G.cao = { x: G.moita.x - 6, y: CHAO + 14, estado: 'oculto', carga: [] };
  }
}

function lancarPatos(G) {
  const P = params(G.nivel);
  for (let k = 0; k < P.patos; k += 1) {
    const dourado = Math.random() < P.pDourado;
    const tipo = dourado ? 'dourado' : ['preto', 'azul', 'vermelho'][Math.min(2, Math.floor(Math.random() * (1 + G.nivel / 4)))];
    const dir = Math.random() < 0.5 ? -1 : 1;
    const vel = P.vel * (dourado ? 1.35 : tipo === 'vermelho' ? 1.15 : 1);
    const ang = 0.9 + Math.random() * 0.4;
    G.patos.push({
      tipo, dir, vel, fase: Math.random() * 3, estado: 'voando', acertou: false, cong: 0, virar: 30,
      idx: (G.rodada - 1) * P.patos + k,
      x: G.moita.x - 10 + k * 14, y: CHAO - 34,
      vx: dir * vel * Math.cos(ang), vy: -vel * Math.sin(ang),
    });
  }
  G.fase = 'voo';
  G.timer = P.tempo;
  G.espera = 0;
  tocarSom('quack');
}

function acertar(G, p) {
  const valor = Math.round((500 + 100 * (G.nivel - 1)) * (p.tipo === 'dourado' ? 3 : 1) * (1 + 0.1 * Math.min(5, G.combo)));
  p.estado = 'atingido';
  p.cong = 22;
  p.vx = 0;
  p.vy = 0;
  p.acertou = true;
  G.combo += 1;
  G.pontos += valor;
  G.acertos += 1;
  G.historico[p.idx] = 'a';
  G.flash = 3;
  G.textos.push({ s: `+${valor}`, x: p.x + 12, y: p.y, vida: 50, cor: p.tipo === 'dourado' ? '#ffe040' : '#ffffff' });
  for (let k = 0; k < 9; k += 1) {
    G.particulas.push({ x: p.x + 12, y: p.y + 8, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.4, vida: 40, cor: k % 2 ? '#ffffff' : PATOS[p.tipo].corpo, g: 0.08 });
  }
  tocarSom('pato-atingido');
  if (p.tipo === 'dourado') tocarSom('dourado');
}

function atirar(G, mx, my) {
  if (G.fase !== 'voo' || G.pausado) return;
  if (G.tiros <= 0) {
    tocarSom('sem-municao');
    return;
  }
  G.tiros -= 1;
  tocarSom('tiro');
  G.shake = 3;
  G.angArma = angAlvo(mx, my);
  G.recuo = 7;
  G.tiroFx = {
    x: mx,
    y: my,
    t: 4,
    ox: PIVO.x + Math.cos(G.angArma) * 28,
    oy: PIVO.y + Math.sin(G.angArma) * 28,
  };
  if (G.tiros === 0) G.espera = 26;
  const m = G.margemAlvo;
  const alvo = G.patos.find(
    (p) => p.estado === 'voando' && mx >= p.x - m && mx <= p.x + 24 + m && my >= p.y - m && my <= p.y + 16 + m
  );
  if (alvo) acertar(G, alvo);
  else G.combo = 0;
}

function terminarRodada(G) {
  const pousados = G.patos.filter((p) => p.estado === 'pousado');
  G.fase = 'resultado';
  G.timer = 110;
  if (pousados.length) {
    G.cao = { x: G.moita.x - 6, y: CHAO + 14, estado: 'carregando', carga: pousados.map((p) => p.tipo) };
    tocarSom('cao-pula');
    if (pousados.length === G.patos.length) {
      const bonus = 300 * G.nivel;
      G.pontos += bonus;
      G.textos.push({ s: `PERFEITO! +${bonus}`, x: W / 2, y: 90, vida: 90, cor: '#7dffa0' });
      tocarSom('perfeito');
    }
  } else {
    G.cao = { x: G.moita.x - 6, y: CHAO + 14, estado: 'rindo', carga: [] };
    tocarSom('cao-ri');
  }
}

function terminarNivel(G) {
  G.bonusNivel = G.acertos === G.patosTotal ? 10000 : 0;
  G.pontos += G.bonusNivel;
  if (G.acertos >= G.meta) {
    if (G.nivel >= 10) {
      G.fase = 'vitoria';
      tocarSom('vitoria');
    } else {
      G.fase = 'nivelOk';
      G.timer = 200;
      tocarSom('vitoria');
    }
  } else {
    G.fase = 'gameover';
    tocarSom('derrota');
  }
  if (G.pontos > G.recorde) {
    G.recorde = G.pontos;
    try {
      localStorage.setItem(CHAVE_RECORDE, String(G.pontos));
    } catch {
      /* ignora */
    }
  }
}

function atualizar(G) {
  if (G.pausado) return;
  G.t += 1;
  if (G.shake > 0) G.shake -= 1;
  if (G.flash > 0) G.flash -= 1;
  if (G.tiroFx && --G.tiroFx.t <= 0) G.tiroFx = null;
  if (G.recuo > 0) G.recuo -= 1;

  // Movimento da mira por controle remoto de TV (setas), teclado (WASD) ou gamepad
  const velMira = 3.2;
  let dx = 0;
  let dy = 0;
  if (G.teclas.ArrowLeft || G.teclas.KeyA) dx -= 1;
  if (G.teclas.ArrowRight || G.teclas.KeyD) dx += 1;
  if (G.teclas.ArrowUp || G.teclas.KeyW) dy -= 1;
  if (G.teclas.ArrowDown || G.teclas.KeyS) dy += 1;

  if (navigator.getGamepads) {
    const pads = navigator.getGamepads();
    const gp = pads && pads[0];
    if (gp) {
      if (Math.abs(gp.axes[0]) > 0.2) dx += gp.axes[0];
      if (Math.abs(gp.axes[1]) > 0.2) dy += gp.axes[1];
      if (gp.buttons[14]?.pressed) dx -= 1;
      if (gp.buttons[15]?.pressed) dx += 1;
      if (gp.buttons[12]?.pressed) dy -= 1;
      if (gp.buttons[13]?.pressed) dy += 1;
    }
  }

  if (dx !== 0 || dy !== 0) {
    G.mira.x = Math.max(4, Math.min(W - 4, G.mira.x + dx * velMira));
    G.mira.y = Math.max(4, Math.min(CHAO - 2, G.mira.y + dy * velMira));
  }

  let difAng = angAlvo(G.mira.x, G.mira.y) - G.angArma;
  while (difAng > Math.PI) difAng -= Math.PI * 2;
  while (difAng < -Math.PI) difAng += Math.PI * 2;
  G.angArma += difAng * 0.4;
  G.particulas = G.particulas.filter((q) => {
    q.x += q.vx;
    q.y += q.vy;
    q.vy += q.g;
    return --q.vida > 0;
  });
  G.textos = G.textos.filter((x) => {
    x.y -= 0.5;
    return --x.vida > 0;
  });

  if (G.fase === 'aviso') {
    if (--G.timer <= 0) novaRodada(G);
  } else if (G.fase === 'intro') {
    G.timer -= 1;
    if (G.rodada > 1) {
      if (G.timer <= 0) {
        G.moita.jigAte = G.t + 30;
        lancarPatos(G);
      }
      return;
    }
    const p = 1 - G.timer / G.introTotal;
    const bx = G.moita.x;
    const lerp = (a0, b0, q) => a0 + (b0 - a0) * q;
    G.cao.y = CHAO + 4;
    if (p < 0.45) {
      G.cao.estado = 'andando';
      G.cao.x = lerp(-30, bx - 60, p / 0.45);
    } else if (p < 0.6) {
      G.cao.estado = 'farejando';
      G.cao.x = bx - 60;
    } else if (p < 0.75) {
      G.cao.estado = 'andando';
      G.cao.x = lerp(bx - 60, bx - 28, (p - 0.6) / 0.15);
    } else if (p < 0.9) {
      const q = (p - 0.75) / 0.15;
      if (G.cao.estado !== 'pulando') tocarSom('cao-pula');
      G.cao.estado = 'pulando';
      G.cao.x = lerp(bx - 28, bx + 2, q);
      G.cao.y = CHAO + 4 - Math.sin(q * Math.PI) * 26 + q * 18;
    } else {
      G.cao.estado = 'oculto';
      G.moita.jigAte = G.t + 2;
    }
    if (G.timer <= 0) {
      G.moita.jigAte = G.t + 30;
      lancarPatos(G);
    }
  } else if (G.fase === 'voo') {
    G.timer -= 1;
    if (G.tiros <= 0) G.espera -= 1;
    const fugir = G.timer <= 0 || (G.tiros <= 0 && G.espera <= 0);
    G.patos.forEach((p) => {
      if (p.estado === 'voando') {
        if (fugir) {
          p.estado = 'fugindo';
          return;
        }
        p.x += p.vx;
        p.y += p.vy;
        if (--p.virar <= 0) {
          const ang = 0.3 + Math.random() * 0.9;
          const sx = Math.random() < 0.4 ? -Math.sign(p.vx) : Math.sign(p.vx);
          const sy = Math.random() < 0.55 ? -1 : 1;
          p.vx = sx * p.vel * Math.cos(ang);
          p.vy = sy * p.vel * Math.sin(ang);
          p.dir = sx;
          p.virar = 25 + Math.random() * 40;
          if (Math.random() < 0.25) tocarSom('quack');
        }
        if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx); p.dir = 1; }
        if (p.x > W - 26) { p.x = W - 26; p.vx = -Math.abs(p.vx); p.dir = -1; }
        if (p.y < 4) { p.y = 4; p.vy = Math.abs(p.vy); }
        if (p.y > CHAO - 34) { p.y = CHAO - 34; p.vy = -Math.abs(p.vy); }
      } else if (p.estado === 'fugindo') {
        p.y -= 2.4;
        p.x += p.vx * 0.3;
        if (p.y < -24) p.estado = 'sumiu';
      } else if (p.estado === 'atingido') {
        if (--p.cong <= 0) {
          p.estado = 'caindo';
          tocarSom('queda-pato');
        }
      } else if (p.estado === 'caindo') {
        p.y += 3.2;
        if (p.y >= CHAO - 10) {
          p.estado = 'pousado';
          tocarSom('impacto-chao');
          for (let k = 0; k < 6; k += 1) G.particulas.push({ x: p.x + 12, y: CHAO - 4, vx: (Math.random() - 0.5) * 2, vy: -Math.random(), vida: 24, cor: '#c8b078', g: 0.05 });
        }
      }
    });
    if (G.patos.every((p) => p.estado === 'pousado' || p.estado === 'sumiu')) terminarRodada(G);
  } else if (G.fase === 'resultado') {
    if (G.cao.estado === 'rindo' && G.t % 12 === 0 && G.timer > 30) tocarSom('cao-ri', { tom: 0 });
    if (G.timer > 20 && G.cao.y > CHAO - 12) G.cao.y -= 2;
    else if (G.timer <= 20) G.cao.y += 2;
    if (--G.timer <= 0) {
      if (G.rodada >= RODADAS) {
        G.fase = 'saida';
        G.cao = { x: G.moita.x - 6, y: CHAO + 4, estado: 'andando', carga: [] };
      } else {
        novaRodada(G);
      }
    }
  } else if (G.fase === 'saida') {
    G.cao.x += 1.8;
    if (G.cao.x > W + 40) terminarNivel(G);
  } else if (G.fase === 'nivelOk') {
    if (--G.timer <= 0) iniciarNivel(G, G.nivel + 1);
  }
}

// ---------------------------------------------------------------------
// DESENHO
// ---------------------------------------------------------------------
function desenharClima(c, G, S) {
  const t = G.t;
  if (S.clima === 'nuvens') {
    for (let k = 0; k < 3; k += 1) {
      const x = ((t * 0.1 + k * 110) % (W + 60)) - 40;
      const y = 22 + k * 24;
      R(c, x, y + 4, 36, 8, 'rgba(255,255,255,0.85)');
      R(c, x + 6, y, 22, 8, 'rgba(255,255,255,0.85)');
    }
  } else if (S.clima === 'estrelas') {
    for (let k = 0; k < 46; k += 1) {
      if ((t / 20 + k) % 7 < 6) R(c, rnd(k) * W, rnd(k + 50) * (CHAO - 60), 1, 1, '#ffffff');
    }
  } else if (S.clima === 'neve') {
    for (let k = 0; k < 60; k += 1) {
      const x = rnd(k) * W + Math.sin(t / 30 + k) * 6;
      const y = (t * 0.5 * (0.6 + rnd(k + 9)) + rnd(k + 3) * H) % (CHAO + 20);
      R(c, x, y, 2, 2, '#ffffff');
    }
  } else if (S.clima === 'poeira') {
    for (let k = 0; k < 16; k += 1) R(c, (rnd(k) * W + t * (0.4 + rnd(k + 2))) % W, 90 + rnd(k + 7) * 70, 2, 1, 'rgba(255,230,160,0.7)');
  }
}

function desenhar(c, G, esc) {
  const S = CENARIOS[G.cenario];
  c.setTransform(esc, 0, 0, esc, 0, 0);
  c.save();
  c.imageSmoothingEnabled = false;
  if (G.shake > 0) c.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 4));
  c.drawImage(fundo(G.cenario, esc), 0, 0, W, H);
  desenharClima(c, G, S);

  G.patos.forEach((p) => {
    if (p.estado !== 'sumiu' && p.estado !== 'pousado') desenharPato(c, p, G.t);
  });
  if (G.cao.estado !== 'oculto') desenharCao(c, G.cao, G.t);
  if (G.moita) desenharMoita(c, G.moita.x, G.t < G.moita.jigAte ? Math.round((Math.random() - 0.5) * 3) : 0, S);
  c.drawImage(grama(G.cenario, esc), 0, 0, W, H);
  desenharCacador(c, G);

  G.particulas.forEach((q) => R(c, q.x, q.y, 2, 2, q.cor));
  G.textos.forEach((x) => T(c, x.s, x.x, x.y, 8, x.cor, 'center'));
  if (G.tiroFx) {
    c.strokeStyle = 'rgba(255,240,160,0.8)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(G.tiroFx.ox, G.tiroFx.oy);
    c.lineTo(G.tiroFx.x, G.tiroFx.y);
    c.stroke();
    R(c, G.tiroFx.x - 4, G.tiroFx.y - 0.5, 8, 1, '#ffffff');
    R(c, G.tiroFx.x - 0.5, G.tiroFx.y - 4, 1, 8, '#ffffff');
  }
  if (!G.pausado && !['menu', 'gameover', 'vitoria'].includes(G.fase)) desenharMira(c, G.mira);
  if (G.flash > 0) R(c, 0, 0, W, CHAO, 'rgba(255,255,255,0.22)');

  // HUD
  R(c, 0, 198, W, 26, '#000000');
  R(c, 0, 198, W, 1, '#444444');
  T(c, 'TIROS', 6, 202, 7, '#ffffff');
  for (let k = 0; k < 3; k += 1) R(c, 8 + k * 7, 212, 4, 8, k < G.tiros ? '#ffd34a' : '#3a3a3a');
  T(c, `ACERTOS  META ${G.meta}`, 52, 202, 7, '#ffffff');
  const larg = Math.min(8, Math.floor(130 / Math.max(1, G.patosTotal)));
  G.historico.forEach((h, k) => R(c, 52 + k * (larg + 1), 212, larg, 8, h === 'a' ? '#ff4a4a' : h === 'e' ? '#555555' : '#ffffff'));
  T(c, `${pad(G.pontos)}`, 250, 202, 9, '#ffffff', 'right');
  T(c, `NIVEL ${G.nivel}  RODADA ${Math.min(G.rodada, RODADAS)}/${RODADAS}`, 250, 213, 7, '#9be7ff', 'right');
  c.restore();

  // Telas
  const faixa = (l1, l2, l3) => {
    R(c, 28, 62, 200, 70, 'rgba(0,0,0,0.72)');
    T(c, l1, W / 2, 70, 14, '#ffe040', 'center');
    if (l2) T(c, l2, W / 2, 96, 8, '#ffffff', 'center');
    if (l3) T(c, l3, W / 2, 112, 8, '#9be7ff', 'center');
  };
  if (G.fase === 'menu') {
    R(c, 0, 0, W, H, 'rgba(0,0,0,0.45)');
    T(c, 'REVOADA', W / 2, 38, 28, '#ffe040', 'center');
    T(c, 'RETRÔ', W / 2, 68, 28, '#ff6a3a', 'center');
    T(c, `RECORDE ${pad(G.recorde)}`, W / 2, 118, 9, '#ffffff', 'center');
    if (Math.floor(G.t / 30) % 2 === 0) T(c, 'CLIQUE OU TOQUE PARA JOGAR', W / 2, 138, 9, '#7dffa0', 'center');
    T(c, 'Mouse, toque ou controle · P: pausar', W / 2, 172, 7, '#cccccc', 'center');
  } else if (G.fase === 'aviso') {
    faixa(`NÍVEL ${G.nivel}`, S.nome, `META: ${G.meta} de ${G.patosTotal} patos`);
  } else if (G.fase === 'nivelOk') {
    faixa('NÍVEL COMPLETO!', `${G.acertos} de ${G.patosTotal} patos`, G.bonusNivel ? `RODADA PERFEITA +${G.bonusNivel}` : 'Prepare-se para o próximo!');
  } else if (G.fase === 'gameover' || G.fase === 'vitoria') {
    R(c, 28, 52, 200, 100, 'rgba(0,0,0,0.78)');
    T(c, G.fase === 'vitoria' ? 'VOCÊ ZEROU!' : 'FIM DE JOGO', W / 2, 60, 15, '#ffe040', 'center');
    T(c, `Pontos: ${pad(G.pontos)}   Nível ${G.nivel}`, W / 2, 86, 8, '#ffffff', 'center');
    T(c, G.pontos >= G.recorde && G.pontos > 0 ? 'NOVO RECORDE!' : `Recorde: ${pad(G.recorde)}`, W / 2, 100, 8, '#9be7ff', 'center');
    desenharBotao(c, BTN_NOVO, 'NOVO JOGO', '#2e9e4a', dentro(BTN_NOVO, G.mira.x, G.mira.y));
    desenharBotao(c, BTN_LOBBY, 'LOBBY', '#3a6ad0', dentro(BTN_LOBBY, G.mira.x, G.mira.y));
  }
  if (G.fase === 'resultado' && G.cao.estado === 'rindo') T(c, 'HA HA HA!', G.cao.x, G.cao.y - 50, 8, '#ffffff', 'center');
  if (G.pausado) {
    R(c, 0, 0, W, H, 'rgba(0,0,0,0.6)');
    T(c, 'PAUSADO', W / 2, 90, 20, '#ffe040', 'center');
    T(c, 'Pressione P ou toque para continuar', W / 2, 120, 8, '#ffffff', 'center');
  }
}

// ---------------------------------------------------------------------
// COMPONENTE
// ---------------------------------------------------------------------
const ICONES_DISPOSITIVO = {
  smartphone: Smartphone,
  tablet: Tablet,
  laptop: Laptop,
  desktop: Monitor,
  tv: Tv,
};

export default function HuntGame({ voltarHome }) {
  const containerRef = useRef(null);
  const palcoRef = useRef(null);
  const canvasRef = useRef(null);
  const jogoRef = useRef(null);
  if (!jogoRef.current) jogoRef.current = novoJogo();

  const [faseUi, setFaseUi] = useState('menu');
  const [mudo, setMudo] = useState(() => estaMudo());
  const [nivelInicial, setNivelInicial] = useState(1);
  const [perfil, setPerfil] = useState(() => detectarDispositivo());
  const [telaCheiaNativa, setTelaCheiaNativa] = useState(false);
  const [dimCanvas, setDimCanvas] = useState(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth - 16 : 768;
    const h = typeof window !== 'undefined' ? window.innerHeight - 84 : 672;
    const esc = Math.max(0.5, Math.min(w / W, h / H));
    return { width: Math.floor(W * esc), height: Math.floor(H * esc) };
  });

  // Sincroniza tolerância de mira conforme o dispositivo detectado
  useEffect(() => {
    jogoRef.current.margemAlvo = perfil.margemAlvo;
  }, [perfil.margemAlvo]);

  // Solicita / alterna Fullscreen nativo do navegador com suporte multiplataforma
  const entrarTelaCheia = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    const ativo = document.fullscreenElement || document.webkitFullscreenElement;
    if (ativo) return;
    try {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
    } catch {
      /* Fallback: o layout fixed inset-0 h-dvh já preenche 100% da tela */
    }
  }, []);

  const alternarTelaCheia = useCallback(async () => {
    tocarSom('clique');
    const ativo = document.fullscreenElement || document.webkitFullscreenElement;
    try {
      if (ativo) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      } else {
        await entrarTelaCheia();
      }
    } catch {
      /* ignora se bloqueado pelo sistema */
    }
  }, [entrarTelaCheia]);

  // Recalcula o perfil do dispositivo e o tamanho exato do canvas para preencher 100% do palco
  useLayoutEffect(() => {
    const recalcular = () => {
      setPerfil(detectarDispositivo());
      setTelaCheiaNativa(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
      const palco = palcoRef.current;
      if (!palco) return;
      const rect = palco.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const esc = Math.min(rect.width / W, rect.height / H);
      setDimCanvas({
        width: Math.max(160, Math.floor(W * esc)),
        height: Math.max(140, Math.floor(H * esc)),
      });
    };

    recalcular();
    const obs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recalcular) : null;
    if (obs && palcoRef.current) obs.observe(palcoRef.current);

    window.addEventListener('resize', recalcular);
    window.addEventListener('orientationchange', recalcular);
    document.addEventListener('fullscreenchange', recalcular);
    document.addEventListener('webkitfullscreenchange', recalcular);

    return () => {
      obs?.disconnect();
      window.removeEventListener('resize', recalcular);
      window.removeEventListener('orientationchange', recalcular);
      document.removeEventListener('fullscreenchange', recalcular);
      document.removeEventListener('webkitfullscreenchange', recalcular);
    };
  }, []);

  // Loop principal em 60 FPS fixos
  useEffect(() => {
    const G = jogoRef.current;
    const cv = canvasRef.current;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    let raf;
    let ultimo = performance.now();
    let acc = 0;
    let faseVista = G.fase;
    const PASSO = 1000 / 60;

    const loop = (agora) => {
      acc += Math.min(100, agora - ultimo);
      ultimo = agora;
      while (acc >= PASSO) {
        atualizar(G);
        acc -= PASSO;
      }
      desenhar(ctx, G, perfil.escInterna);
      if (G.fase !== faseVista) {
        faseVista = G.fase;
        setFaseUi(G.fase);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const aoTeclar = (e) => {
      G.teclas[e.code] = true;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.key === 'p' || e.key === 'P') {
        if (!['menu', 'gameover', 'vitoria'].includes(G.fase)) G.pausado = !G.pausado;
      } else if (e.key === 'f' || e.key === 'F') {
        alternarTelaCheia();
      } else if (e.key === 'm' || e.key === 'M') {
        setMudo(alternarMudo());
      } else if (e.code === 'Enter' || e.code === 'Space') {
        // Suporte a botão OK de controle remoto de TV / teclado
        if (G.pausado) {
          G.pausado = false;
        } else if (G.fase === 'menu') {
          tocarSom('clique');
          G.pontos = 0;
          iniciarNivel(G, G.nivelInicial);
          entrarTelaCheia();
        } else if (G.fase === 'gameover' || G.fase === 'vitoria') {
          tocarSom('clique');
          if (dentro(BTN_LOBBY, G.mira.x, G.mira.y)) {
            G.fase = 'menu';
            G.patos = [];
            G.cenario = 0;
            G.moita = null;
            G.cao.estado = 'oculto';
          } else {
            G.pontos = 0;
            G.patos = [];
            iniciarNivel(G, G.nivelInicial);
          }
        } else {
          atirar(G, G.mira.x, G.mira.y);
        }
      }
    };

    const aoSoltarTecla = (e) => {
      G.teclas[e.code] = false;
    };

    const aoOcultar = () => {
      if (document.hidden && !['menu', 'gameover', 'vitoria'].includes(G.fase)) G.pausado = true;
    };

    window.addEventListener('keydown', aoTeclar);
    window.addEventListener('keyup', aoSoltarTecla);
    document.addEventListener('visibilitychange', aoOcultar);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', aoTeclar);
      window.removeEventListener('keyup', aoSoltarTecla);
      document.removeEventListener('visibilitychange', aoOcultar);
    };
  }, [perfil.escInterna, alternarTelaCheia, entrarTelaCheia]);

  const posicao = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  };

  const aoMover = (e) => {
    jogoRef.current.mira = posicao(e);
  };

  const aoApontar = (e) => {
    const G = jogoRef.current;
    const { x: mx, y: my } = posicao(e);
    G.mira = { x: mx, y: my };
    if (G.pausado) {
      G.pausado = false;
      return;
    }
    if (G.fase === 'menu') {
      tocarSom('clique');
      G.pontos = 0;
      iniciarNivel(G, G.nivelInicial);
      if (perfil.toque || perfil.tipo === 'tv') entrarTelaCheia();
    } else if (G.fase === 'gameover' || G.fase === 'vitoria') {
      if (dentro(BTN_NOVO, mx, my)) {
        tocarSom('clique');
        G.pontos = 0;
        G.patos = [];
        iniciarNivel(G, G.nivelInicial);
      } else if (dentro(BTN_LOBBY, mx, my)) {
        tocarSom('clique');
        G.fase = 'menu';
        G.patos = [];
        G.cenario = 0;
        G.moita = null;
        G.cao.estado = 'oculto';
      }
    } else {
      atirar(G, mx, my);
    }
  };

  const mudarNivel = (e) => {
    const n = Number(e.target.value);
    setNivelInicial(n);
    jogoRef.current.nivelInicial = n;
  };

  const sairParaHome = async () => {
    const ativo = document.fullscreenElement || document.webkitFullscreenElement;
    if (ativo) {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      } catch {
        /* ignora */
      }
    }
    voltarHome();
  };

  const IconeDisp = ICONES_DISPOSITIVO[perfil.tipo] || Monitor;
  const ehTv = perfil.tipo === 'tv';

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 w-screen h-dvh bg-slate-950 text-white flex flex-col overflow-hidden select-none overscroll-none ${
        ehTv ? 'p-4 sm:p-6' : ''
      }`}
      style={{
        paddingTop: ehTv ? undefined : 'env(safe-area-inset-top)',
        paddingBottom: ehTv ? undefined : 'env(safe-area-inset-bottom)',
        paddingLeft: ehTv ? undefined : 'env(safe-area-inset-left)',
        paddingRight: ehTv ? undefined : 'env(safe-area-inset-right)',
      }}
    >
      {/* Barra superior compacta e responsiva */}
      <header className="shrink-0 w-full bg-slate-900/90 border-b border-slate-800/80 px-2.5 sm:px-5 py-1.5 sm:py-2 flex items-center justify-between gap-2 z-10">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={sairParaHome}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full px-2.5 sm:px-3 py-1 text-xs text-slate-200 transition cursor-pointer shrink-0"
          >
            <ArrowLeft size={14} />
            <span>Voltar</span>
          </button>

          <span
            title={`Modo otimizado para ${perfil.rotulo}`}
            className="hidden xs:inline-flex sm:inline-flex items-center gap-1 bg-slate-800/80 border border-slate-700/80 rounded-full px-2.5 py-1 text-[11px] text-slate-300 shrink-0"
          >
            <IconeDisp size={12} className="text-amber-400" />
            <span>{perfil.rotulo}</span>
          </span>
        </div>

        <h1 className="text-xs sm:text-base font-bold text-amber-400 truncate">
          🦆 Revoada Retrô
        </h1>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {faseUi === 'menu' && (
            <label className="flex items-center gap-1 text-xs text-slate-300">
              <span className="hidden sm:inline">Nível</span>
              <select
                value={nivelInicial}
                onChange={mudarNivel}
                aria-label="Selecionar nível inicial"
                className="bg-slate-800 border border-slate-700 rounded-lg px-1.5 sm:px-2 py-1 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                {Array.from({ length: 10 }, (_, k) => (
                  <option key={k + 1} value={k + 1}>
                    {k + 1}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={alternarTelaCheia}
            title={telaCheiaNativa ? 'Sair da tela cheia (F)' : 'Tela cheia (F)'}
            aria-label={telaCheiaNativa ? 'Sair da tela cheia' : 'Tela cheia'}
            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full p-1.5 sm:p-2 transition cursor-pointer text-slate-200 hover:text-amber-300"
          >
            {telaCheiaNativa ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>

          <button
            type="button"
            onClick={() => setMudo(alternarMudo())}
            title={mudo ? 'Ativar som (M)' : 'Silenciar (M)'}
            aria-label={mudo ? 'Ativar som' : 'Silenciar'}
            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full p-1.5 sm:p-2 transition cursor-pointer"
          >
            {mudo ? <VolumeX size={15} className="text-rose-400" /> : <Volume2 size={15} className="text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Palco central autoadaptativo: ocupa 100% da altura/largura disponível sem cortar nem rolar */}
      <main
        ref={palcoRef}
        className="flex-1 min-h-0 w-full flex flex-col items-center justify-center p-1.5 sm:p-2.5 overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          width={W * perfil.escInterna}
          height={H * perfil.escInterna}
          onPointerDown={aoApontar}
          onPointerMove={aoMover}
          className="rounded-lg sm:rounded-xl border-2 sm:border-4 border-slate-700/90 shadow-2xl bg-black block"
          style={{
            width: `${dimCanvas.width}px`,
            height: `${dimCanvas.height}px`,
            imageRendering: 'pixelated',
            cursor: ['menu', 'gameover', 'vitoria'].includes(faseUi) ? 'pointer' : 'none',
            touchAction: 'none',
          }}
        />
      </main>

      {/* Rodapé adaptativo conforme o dispositivo */}
      <footer className="shrink-0 px-3 py-1 bg-slate-900/70 border-t border-slate-800/60 text-[11px] sm:text-xs text-slate-400 text-center truncate">
        {perfil.tipo === 'smartphone' && perfil.retrato
          ? 'Dica: gire o celular na horizontal para tela máxima · Toque para atirar'
          : perfil.dica}
      </footer>
    </div>
  );
}
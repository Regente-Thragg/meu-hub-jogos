import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  Sparkles,
  PenTool,
  Shuffle,
  Eye,
  EyeOff,
  CheckCircle2,
  Grid,
  Volume2,
  VolumeX,
  Lock,
  Layers,
  Image as ImageIcon,
  Upload,
  FolderHeart,
  Trash2,
} from 'lucide-react';
import { iniciarTrilha, pararTrilha, tocarSom, alternarMudo, estaMudo } from '../../utils/audio';

const CHAVE_SEUS_MODELOS_STORAGE = 'gaming_hub_quebra_cabeca_seus_modelos_v1';

const TAMANHOS_QUEBRA_CABECA = [
  { id: 12, label: '12 peças', cols: 4, rows: 3, nivel: 'Fácil' },
  { id: 24, label: '24 peças', cols: 6, rows: 4, nivel: 'Médio' },
  { id: 48, label: '48 peças', cols: 8, rows: 6, nivel: 'Difícil' },
  { id: 100, label: '100 peças', cols: 10, rows: 10, nivel: 'Mestre' },
];

// 50 modelos fixos e exclusivos renderizados proceduralmente em alta definição
const MODELOS_FIXOS = [
  { id: 1, titulo: 'Pôr do Sol na Praia', tema: 'paisagem', paleta: ['#f97316', '#facc15', '#0284c7', '#fde047'], seed: 101 },
  { id: 2, titulo: 'Montanhas Nevadas', tema: 'montanha', paleta: ['#1e3a8a', '#3b82f6', '#f8fafc', '#0f172a'], seed: 102 },
  { id: 3, titulo: 'Aurora Boreal', tema: 'aurora', paleta: ['#020617', '#10b981', '#06b6d4', '#a855f7'], seed: 103 },
  { id: 4, titulo: 'Floresta Encantada', tema: 'floresta', paleta: ['#064e3b', '#10b981', '#84cc16', '#fef08a'], seed: 104 },
  { id: 5, titulo: 'Deserto das Dunas', tema: 'deserto', paleta: ['#ea580c', '#f59e0b', '#fef3c7', '#7c2d12'], seed: 105 },
  { id: 6, titulo: 'Cachoeira Tropical', tema: 'cachoeira', paleta: ['#0f766e', '#2dd4bf', '#38bdf8', '#15803d'], seed: 106 },
  { id: 7, titulo: 'Noite Estrelada no Lago', tema: 'lago', paleta: ['#090d16', '#1d4ed8', '#93c5fd', '#fde047'], seed: 107 },
  { id: 8, titulo: 'Vale das Cerejeiras', tema: 'cerejeira', paleta: ['#fbcfe8', '#f472b6', '#be185d', '#4ade80'], seed: 108 },
  { id: 9, titulo: 'Vulcão em Erupção', tema: 'vulcao', paleta: ['#18181b', '#dc2626', '#f97316', '#fde047'], seed: 109 },
  { id: 10, titulo: 'Fundo do Mar', tema: 'oceano', paleta: ['#0c4a6e', '#0284c7', '#38bdf8', '#fb7185'], seed: 110 },
  { id: 11, titulo: 'Planeta Saturno', tema: 'planeta', paleta: ['#090d16', '#eab308', '#f97316', '#a855f7'], seed: 201 },
  { id: 12, titulo: 'Galáxia Espiral', tema: 'galaxia', paleta: ['#030712', '#6366f1', '#ec4899', '#38bdf8'], seed: 202 },
  { id: 13, titulo: 'Foguete Decolando', tema: 'foguete', paleta: ['#0f172a', '#ef4444', '#f8fafc', '#f59e0b'], seed: 203 },
  { id: 14, titulo: 'Eclipse Solar', tema: 'eclipse', paleta: ['#020617', '#f59e0b', '#fef08a', '#312e81'], seed: 204 },
  { id: 15, titulo: 'Nebulosa Cósmica', tema: 'nebulosa', paleta: ['#1e1b4b', '#db2777', '#06b6d4', '#fde047'], seed: 205 },
  { id: 16, titulo: 'Lua Cheia Mística', tema: 'lua', paleta: ['#0f172a', '#cbd5e1', '#f8fafc', '#475569'], seed: 206 },
  { id: 17, titulo: 'Chuva de Meteoros', tema: 'meteoro', paleta: ['#090d16', '#38bdf8', '#facc15', '#818cf8'], seed: 207 },
  { id: 18, titulo: 'Estação Orbital', tema: 'orbital', paleta: ['#020617', '#94a3b8', '#22d3ee', '#3b82f6'], seed: 208 },
  { id: 19, titulo: 'Sol Radiante', tema: 'sol', paleta: ['#7c2d12', '#ea580c', '#facc15', '#fef9c3'], seed: 209 },
  { id: 20, titulo: 'Constelação de Cristal', tema: 'constelacao', paleta: ['#0f172a', '#2dd4bf', '#a78bfa', '#f8fafc'], seed: 210 },
  { id: 21, titulo: 'Gato Geométrico', tema: 'gato', paleta: ['#1e293b', '#f59e0b', '#fbbf24', '#38bdf8'], seed: 301 },
  { id: 22, titulo: 'Coruja da Sabedoria', tema: 'coruja', paleta: ['#312e81', '#a855f7', '#facc15', '#f472b6'], seed: 302 },
  { id: 23, titulo: 'Borboleta Monarca', tema: 'borboleta', paleta: ['#fef3c7', '#f97316', '#18181b', '#facc15'], seed: 303 },
  { id: 24, titulo: 'Peixe Palhaço no Coral', tema: 'peixe', paleta: ['#0369a1', '#f97316', '#ffffff', '#fb7185'], seed: 304 },
  { id: 25, titulo: 'Raposa do Outono', tema: 'raposa', paleta: ['#431407', '#ea580c', '#fff7ed', '#16a34a'], seed: 305 },
  { id: 26, titulo: 'Baleia Azul', tema: 'baleia', paleta: ['#0c4a6e', '#3b82f6', '#bae6fd', '#0284c7'], seed: 306 },
  { id: 27, titulo: 'Tucano Tropical', tema: 'tucano', paleta: ['#14532d', '#18181b', '#facc15', '#f97316'], seed: 307 },
  { id: 28, titulo: 'Tartaruga Marinha', tema: 'tartaruga', paleta: ['#064e3b', '#10b981', '#34d399', '#0284c7'], seed: 308 },
  { id: 29, titulo: 'Pinguim no Gelo', tema: 'pinguim', paleta: ['#bae6fd', '#0f172a', '#ffffff', '#f97316'], seed: 309 },
  { id: 30, titulo: 'Leão Dourado', tema: 'leao', paleta: ['#78350f', '#d97706', '#fbbf24', '#fef3c7'], seed: 310 },
  { id: 31, titulo: 'Castelo Medieval', tema: 'castelo', paleta: ['#1e1b4b', '#64748b', '#f59e0b', '#cbd5e1'], seed: 401 },
  { id: 32, titulo: 'Farol na Tempestade', tema: 'farol', paleta: ['#0f172a', '#ef4444', '#ffffff', '#facc15'], seed: 402 },
  { id: 33, titulo: 'Cidade Neon Cyberpunk', tema: 'cyberpunk', paleta: ['#090d16', '#ec4899', '#06b6d4', '#a855f7'], seed: 403 },
  { id: 34, titulo: 'Pirâmides do Egito', tema: 'piramide', paleta: ['#1d4ed8', '#f59e0b', '#fde047', '#b45309'], seed: 404 },
  { id: 35, titulo: 'Templo Japonês', tema: 'templo', paleta: ['#fecdd3', '#dc2626', '#18181b', '#f8fafc'], seed: 405 },
  { id: 36, titulo: 'Ponte sobre o Rio', tema: 'ponte', paleta: ['#0284c7', '#e11d48', '#f8fafc', '#10b981'], seed: 406 },
  { id: 37, titulo: 'Roda-Gigante Iluminada', tema: 'rodagigante', paleta: ['#172554', '#f43f5e', '#facc15', '#38bdf8'], seed: 407 },
  { id: 38, titulo: 'Moinho Holandês', tema: 'moinho', paleta: ['#38bdf8', '#16a34a', '#b45309', '#facc15'], seed: 408 },
  { id: 39, titulo: 'Balões na Capadócia', tema: 'baloes', paleta: ['#fdba74', '#ef4444', '#3b82f6', '#facc15'], seed: 409 },
  { id: 40, titulo: 'Vila Colorida', tema: 'vila', paleta: ['#0ea5e9', '#f43f5e', '#facc15', '#10b981'], seed: 410 },
  { id: 41, titulo: 'Mandala Solar', tema: 'mandala', paleta: ['#31102f', '#f43f5e', '#f59e0b', '#fde047'], seed: 501 },
  { id: 42, titulo: 'Vitral de Catedral', tema: 'vitral', paleta: ['#1e1b4b', '#3b82f6', '#10b981', '#f43f5e'], seed: 502 },
  { id: 43, titulo: 'Cubos Isométricos', tema: 'cubos', paleta: ['#0f172a', '#22d3ee', '#818cf8', '#f472b6'], seed: 503 },
  { id: 44, titulo: 'Ondas Retrô Synthwave', tema: 'synthwave', paleta: ['#1e1b4b', '#ec4899', '#f97316', '#06b6d4'], seed: 504 },
  { id: 45, titulo: 'Arco-Íris Vibrante', tema: 'arcoiris', paleta: ['#38bdf8', '#ef4444', '#facc15', '#22c55e'], seed: 505 },
  { id: 46, titulo: 'Barco à Vela', tema: 'barco', paleta: ['#0284c7', '#f8fafc', '#ef4444', '#facc15'], seed: 506 },
  { id: 47, titulo: 'Guitarra Acústica', tema: 'guitarra', paleta: ['#451a03', '#d97706', '#fef3c7', '#f59e0b'], seed: 507 },
  { id: 48, titulo: 'Relógio Antigo', tema: 'relogio', paleta: ['#1c1917', '#eab308', '#fef9c3', '#78350f'], seed: 508 },
  { id: 49, titulo: 'Cristais Mágicos', tema: 'cristais', paleta: ['#090d16', '#a855f7', '#22d3ee', '#f472b6'], seed: 509 },
  { id: 50, titulo: 'Coroa Imperial do Hub', tema: 'coroa', paleta: ['#0f172a', '#facc15', '#10b981', '#f43f5e'], seed: 510 },
];

function carregarSeusModelosSalvos() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const bruto = window.localStorage.getItem(CHAVE_SEUS_MODELOS_STORAGE);
      if (bruto) {
        const parsed = JSON.parse(bruto);
        if (Array.isArray(parsed)) {
          return parsed.filter((item) => item && typeof item.imagemDataUrl === 'string' && item.titulo);
        }
      }
    }
  } catch {
    // Ignora falhas de leitura do storage
  }
  return [];
}

function salvarSeusModelos(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CHAVE_SEUS_MODELOS_STORAGE, JSON.stringify(lista));
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function criarRng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function desenharArteEmCanvas(canvas, modelo) {
  const largura = canvas.width;
  const altura = canvas.height;
  const ctx = canvas.getContext('2d');
  const rng = criarRng(modelo.seed);
  const [c1, c2, c3, c4] = modelo.paleta;

  const bg = ctx.createLinearGradient(0, 0, largura, altura);
  bg.addColorStop(0, c1);
  bg.addColorStop(0.55, c2);
  bg.addColorStop(1, c3);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, largura, altura);

  const cx = largura * (0.35 + rng() * 0.3);
  const cy = altura * (0.3 + rng() * 0.3);

  const radial = ctx.createRadialGradient(cx, cy, 10, cx, cy, largura * 0.45);
  radial.addColorStop(0, c4);
  radial.addColorStop(0.45, `${c3}88`);
  radial.addColorStop(1, 'transparent');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, largura, altura);

  if (
    modelo.tema === 'paisagem' ||
    modelo.tema === 'montanha' ||
    modelo.tema === 'deserto' ||
    modelo.tema === 'piramide' ||
    modelo.tema === 'vulcao'
  ) {
    ctx.fillStyle = c4;
    ctx.beginPath();
    ctx.arc(largura * 0.72, altura * 0.25, largura * 0.072, 0, Math.PI * 2);
    ctx.fill();

    for (let camada = 0; camada < 3; camada++) {
      ctx.fillStyle = camada === 0 ? `${c1}cc` : camada === 1 ? `${c2}dd` : c1;
      ctx.beginPath();
      ctx.moveTo(0, altura);
      const baseY = altura * (0.48 + camada * 0.14);
      const picos = 3 + camada;
      for (let i = 0; i <= picos; i++) {
        const px = (largura / picos) * i;
        const py = baseY - (i % 2 === 0 ? altura * 0.07 : altura * (0.19 - camada * 0.03)) * (0.7 + rng() * 0.5);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(largura, altura);
      ctx.closePath();
      ctx.fill();
    }
  } else if (
    modelo.tema === 'planeta' ||
    modelo.tema === 'galaxia' ||
    modelo.tema === 'nebulosa' ||
    modelo.tema === 'eclipse' ||
    modelo.tema === 'constelacao' ||
    modelo.tema === 'lua' ||
    modelo.tema === 'sol'
  ) {
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = i % 3 === 0 ? c4 : '#ffffff';
      ctx.globalAlpha = 0.35 + rng() * 0.65;
      ctx.beginPath();
      ctx.arc(rng() * largura, rng() * altura, 1 + rng() * (largura * 0.004), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(largura * 0.5, altura * 0.5, largura * 0.134, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = c4;
    ctx.lineWidth = Math.max(4, largura * 0.018);
    ctx.beginPath();
    ctx.ellipse(largura * 0.5, altura * 0.5, largura * 0.258, altura * 0.088, -0.32, 0, Math.PI * 2);
    ctx.stroke();
  } else if (
    modelo.tema === 'mandala' ||
    modelo.tema === 'vitral' ||
    modelo.tema === 'cristais' ||
    modelo.tema === 'coroa' ||
    modelo.tema === 'relogio'
  ) {
    const centroX = largura / 2;
    const centroY = altura / 2;
    for (let anel = 5; anel >= 1; anel--) {
      const raio = anel * (largura * 0.065);
      const petalas = 12;
      for (let p = 0; p < petalas; p++) {
        const ang = (Math.PI * 2 * p) / petalas + anel * 0.18;
        ctx.fillStyle = [c2, c3, c4, '#ffffff'][anel % 4];
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(
          centroX + Math.cos(ang) * raio * 0.65,
          centroY + Math.sin(ang) * raio * 0.65,
          raio * 0.34,
          raio * 0.16,
          ang,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  } else {
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = [c1, c2, c3, c4][i % 4];
      ctx.globalAlpha = 0.28 + rng() * 0.45;
      const rx = rng() * largura;
      const ry = rng() * altura;
      const r = largura * (0.037 + rng() * 0.106);
      ctx.beginPath();
      if (i % 2 === 0) {
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
      } else {
        ctx.roundRect(rx - r / 2, ry - r / 2, r * 1.2, r * 0.85, 16);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(3, largura * 0.009);
  ctx.strokeRect(largura * 0.015, altura * 0.015, largura * 0.97, altura * 0.97);
}

function gerarImagemModelo(modelo, largura = 800, altura = 600) {
  if (modelo && modelo.imagemDataUrl) {
    return modelo.imagemDataUrl;
  }
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  desenharArteEmCanvas(canvas, modelo);
  return canvas.toDataURL('image/png');
}

function normalizarFotoParaCanvas(img, largura = 800, altura = 600, qualidade = 0.86) {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, largura, altura);

  const imgW = img.naturalWidth || img.width || largura;
  const imgH = img.naturalHeight || img.height || altura;
  const escala = Math.max(largura / imgW, altura / imgH);
  const drawW = imgW * escala;
  const drawH = imgH * escala;
  const offsetX = (largura - drawW) / 2;
  const offsetY = (altura - drawH) / 2;

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  return canvas.toDataURL('image/jpeg', qualidade);
}

// Gera a grade de bordas de jigsaw (+1 = aba/pontinha para fora, -1 = encaixe/cavidade para dentro, 0 = borda externa)
function gerarGradeBordas(cols, rows, seed) {
  const rng = criarRng(seed * 7919 + cols * 97 + rows * 31);
  const horizontal = Array.from({ length: rows - 1 }, () =>
    Array.from({ length: cols }, () => (rng() < 0.5 ? 1 : -1))
  );
  const vertical = Array.from({ length: rows }, () =>
    Array.from({ length: cols - 1 }, () => (rng() < 0.5 ? 1 : -1))
  );

  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (__, c) => ({
      top: r === 0 ? 0 : -horizontal[r - 1][c],
      right: c === cols - 1 ? 0 : vertical[r][c],
      bottom: r === rows - 1 ? 0 : horizontal[r][c],
      left: c === 0 ? 0 : -vertical[r][c - 1],
    }))
  );
}

function tracarArestaJigsaw(ctx, x1, y1, x2, y2, sinal, tabDepth) {
  if (sinal === 0) {
    ctx.lineTo(x2, y2);
    return;
  }

  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = uy;
  const ny = -ux;
  const d = sinal * tabDepth;

  const p = (t, nOffset) => [
    x1 + ux * (len * t) + nx * nOffset,
    y1 + uy * (len * t) + ny * nOffset,
  ];

  const [a0x, a0y] = p(0.32, 0);
  const [b1x, b1y] = p(0.36, d * 0.28);
  const [b2x, b2y] = p(0.28, d * 0.96);
  const [topX, topY] = p(0.5, d * 1.15);

  const [c1x, c1y] = p(0.72, d * 0.96);
  const [c2x, c2y] = p(0.64, d * 0.28);
  const [a1x, a1y] = p(0.68, 0);

  ctx.lineTo(a0x, a0y);
  ctx.bezierCurveTo(b1x, b1y, b2x, b2y, topX, topY);
  ctx.bezierCurveTo(c1x, c1y, c2x, c2y, a1x, a1y);
  ctx.lineTo(x2, y2);
}

function criarCaminhoPeca(ctx, x0, y0, w, h, bordas) {
  const tab = Math.min(w, h) * 0.21;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  tracarArestaJigsaw(ctx, x0, y0, x0 + w, y0, bordas.top, tab);
  tracarArestaJigsaw(ctx, x0 + w, y0, x0 + w, y0 + h, bordas.right, tab);
  tracarArestaJigsaw(ctx, x0 + w, y0 + h, x0, y0 + h, bordas.bottom, tab);
  tracarArestaJigsaw(ctx, x0, y0 + h, x0, y0, bordas.left, tab);
  ctx.closePath();
}

function gerarSpritesPecasComFonte(fonteCanvas, cols, rows, gradeBordas) {
  const baseW = fonteCanvas.width;
  const baseH = fonteCanvas.height;
  const cellW = baseW / cols;
  const cellH = baseH / rows;
  const pad = Math.ceil(Math.min(cellW, cellH) * 0.28);

  const sprites = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bordas = gradeBordas[r][c];
      const pCanvas = document.createElement('canvas');
      pCanvas.width = Math.ceil(cellW + pad * 2);
      pCanvas.height = Math.ceil(cellH + pad * 2);
      const pCtx = pCanvas.getContext('2d');

      pCtx.save();
      criarCaminhoPeca(pCtx, pad, pad, cellW, cellH, bordas);
      pCtx.clip();

      pCtx.drawImage(
        fonteCanvas,
        -c * cellW + pad,
        -r * cellH + pad,
        baseW,
        baseH
      );

      pCtx.lineWidth = Math.max(2, Math.min(cellW, cellH) * 0.032);
      pCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      pCtx.stroke();

      pCtx.lineWidth = Math.max(1.5, Math.min(cellW, cellH) * 0.02);
      pCtx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      pCtx.stroke();
      pCtx.restore();

      pCtx.save();
      criarCaminhoPeca(pCtx, pad, pad, cellW, cellH, bordas);
      pCtx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      pCtx.lineWidth = 1.5;
      pCtx.stroke();
      pCtx.restore();

      sprites.push(pCanvas.toDataURL('image/png'));
    }
  }

  return { sprites, padRatio: pad / cellW };
}

function gerarModeloIATemporario() {
  const paletasIA = [
    ['#0f172a', '#22d3ee', '#f472b6', '#fde047'],
    ['#1e1b4b', '#34d399', '#818cf8', '#fb923c'],
    ['#3b0764', '#e879f9', '#38bdf8', '#facc15'],
    ['#064e3b', '#2dd4bf', '#f43f5e', '#fef08a'],
    ['#172554', '#60a5fa', '#a78bfa', '#4ade80'],
  ];
  const temasIA = ['galaxia', 'mandala', 'paisagem', 'cristais', 'synthwave'];
  const adjetivos = ['Quântico', 'Infinito', 'Nebuloso', 'Prismático', 'Etéreo', 'Cósmico'];
  const substantivos = ['Horizonte', 'Sonho', 'Mosaico', 'Universo', 'Portal', 'Jardim'];

  const paleta = paletasIA[Math.floor(Math.random() * paletasIA.length)];
  const tema = temasIA[Math.floor(Math.random() * temasIA.length)];
  const adj = adjetivos[Math.floor(Math.random() * adjetivos.length)];
  const sub = substantivos[Math.floor(Math.random() * substantivos.length)];

  return {
    id: `ia-${Date.now()}`,
    titulo: `${sub} ${adj} (IA)`,
    etiqueta: 'IA ✨',
    temporarioIA: true,
    tema,
    paleta,
    seed: Math.floor(Math.random() * 900000) + 100000,
  };
}

function criarEstadoInicial(total, seed) {
  const rng = criarRng(seed + total * 13);
  const ordem = Array.from({ length: total }, (_, i) => i);
  for (let i = ordem.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
  }

  const dispersao = {};
  for (let pecaId = 0; pecaId < total; pecaId++) {
    dispersao[pecaId] = {
      dx: (rng() - 0.5) * 28,
      dy: (rng() - 0.5) * 26,
      rot: (rng() - 0.5) * 24,
    };
  }

  return {
    encaixadas: Array(total).fill(null),
    soltas: ordem,
    dispersao,
  };
}

export default function QuebraCabecaGame({ voltarHome }) {
  const [seusModelos, setSeusModelos] = useState(() => carregarSeusModelosSalvos());
  const [modeloAtivo, setModeloAtivo] = useState(MODELOS_FIXOS[0]);
  const [tamanhoId, setTamanhoId] = useState(12);
  const [rodadaSeed, setRodadaSeed] = useState(1);
  const [abaGaleria, setAbaGaleria] = useState('padrao'); // 'padrao' | 'seus-modelos'
  const [avisoUpload, setAvisoUpload] = useState('');

  const tamanhoConfig = useMemo(
    () => TAMANHOS_QUEBRA_CABECA.find((t) => t.id === tamanhoId) || TAMANHOS_QUEBRA_CABECA[0],
    [tamanhoId]
  );

  const [estadoJogo, setEstadoJogo] = useState(() => criarEstadoInicial(12, 1));
  const [pecaSelecionadaId, setPecaSelecionadaId] = useState(null);
  const [slotErro, setSlotErro] = useState(null);
  const [mostrarGuia, setMostrarGuia] = useState(false);
  const [mostrarGaleria, setMostrarGaleria] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [pecaRecemEncaixada, setPecaRecemEncaixada] = useState(null);
  const [mudo, setMudo] = useState(() => estaMudo());
  const [modelosZeradosConsecutivos, setModelosZeradosConsecutivos] = useState([]);

  const inputArquivoRef = useRef(null);
  const erroTimeoutRef = useRef(null);
  const snapTimeoutRef = useRef(null);

  const desbloqueouIA = modelosZeradosConsecutivos.length >= 50;

  const imagemAtualUrl = useMemo(() => {
    if (typeof document === 'undefined') return '';
    return gerarImagemModelo(modeloAtivo, 800, 600);
  }, [modeloAtivo]);

  const miniaturas50 = useMemo(() => {
    if (typeof document === 'undefined') return {};
    const mapa = {};
    MODELOS_FIXOS.forEach((m) => {
      mapa[m.id] = gerarImagemModelo(m, 160, 120);
    });
    return mapa;
  }, []);

  const gradeBordas = useMemo(
    () => gerarGradeBordas(tamanhoConfig.cols, tamanhoConfig.rows, modeloAtivo.seed + rodadaSeed),
    [tamanhoConfig.cols, tamanhoConfig.rows, modeloAtivo.seed, rodadaSeed]
  );

  const [spritesState, setSpritesState] = useState({ sprites: [], padRatio: 0.25 });

  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (modeloAtivo.imagemDataUrl) {
      let cancelado = false;
      const img = new Image();
      img.onload = () => {
        if (cancelado) return;
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 600;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 800, 600);
        setSpritesState(
          gerarSpritesPecasComFonte(canvas, tamanhoConfig.cols, tamanhoConfig.rows, gradeBordas)
        );
      };
      img.src = modeloAtivo.imagemDataUrl;
      return () => {
        cancelado = true;
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    desenharArteEmCanvas(canvas, modeloAtivo);
    setSpritesState(
      gerarSpritesPecasComFonte(canvas, tamanhoConfig.cols, tamanhoConfig.rows, gradeBordas)
    );
  }, [modeloAtivo, tamanhoConfig.cols, tamanhoConfig.rows, gradeBordas]);

  useEffect(() => {
    iniciarTrilha('memoria');
    return () => {
      pararTrilha();
      if (erroTimeoutRef.current) clearTimeout(erroTimeoutRef.current);
      if (snapTimeoutRef.current) clearTimeout(snapTimeoutRef.current);
    };
  }, []);

  const handleAlternarSom = () => {
    const novoMudo = alternarMudo();
    setMudo(novoMudo);
    if (!novoMudo) {
      iniciarTrilha('memoria');
      tocarSom('clique');
    }
  };

  const iniciarNovaMontagem = useCallback((novoModelo, novoTamanhoId) => {
    const cfg = TAMANHOS_QUEBRA_CABECA.find((t) => t.id === novoTamanhoId) || TAMANHOS_QUEBRA_CABECA[0];
    const novaSeed = Math.floor(Math.random() * 100000) + 1;
    setModeloAtivo(novoModelo);
    setTamanhoId(cfg.id);
    setRodadaSeed(novaSeed);
    setEstadoJogo(criarEstadoInicial(cfg.id, novaSeed));
    setPecaSelecionadaId(null);
    setSlotErro(null);
    setConcluido(false);
    setPecaRecemEncaixada(null);
  }, []);

  const selecionarModelo = (modelo) => {
    tocarSom('selecionar', { tom: 3 });
    iniciarNovaMontagem(modelo, tamanhoId);
    setMostrarGaleria(false);
  };

  const excluirModeloProprio = (e, modeloId) => {
    e.stopPropagation();
    tocarSom('clique');
    const atualizada = seusModelos.filter((m) => m.id !== modeloId);
    setSeusModelos(atualizada);
    salvarSeusModelos(atualizada);

    if (modeloAtivo.id === modeloId) {
      iniciarNovaMontagem(atualizada[0] || MODELOS_FIXOS[0], tamanhoId);
    }
  };

  const handleArquivoSelecionado = (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;

    const nomeLimpo = arquivo.name.replace(/\.[^.]+$/, '') || 'Minha Foto';
    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const imagemNormalizada = normalizarFotoParaCanvas(img, 800, 600, 0.85);
        const novoModeloUsuario = {
          id: `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          titulo: nomeLimpo.slice(0, 36),
          personalizado: true,
          imagemDataUrl: imagemNormalizada,
          seed: Math.floor(Math.random() * 900000) + 100000,
        };

        const novaLista = [novoModeloUsuario, ...seusModelos];
        const salvouNoStorage = salvarSeusModelos(novaLista);
        setSeusModelos(novaLista);
        setAbaGaleria('seus-modelos');

        if (!salvouNoStorage) {
          setAvisoUpload('Foto carregada nesta sessão (limite de armazenamento do navegador atingido).');
        } else {
          setAvisoUpload('');
        }

        tocarSom('entrada');
        iniciarNovaMontagem(novoModeloUsuario, tamanhoId);
      };

      img.onerror = () => {
        tocarSom('erro');
        setAvisoUpload('Não foi possível ler essa imagem. Tente um arquivo PNG, JPG ou JPEG.');
      };

      img.src = String(reader.result || '');
    };

    reader.onerror = () => {
      tocarSom('erro');
      setAvisoUpload('Erro ao abrir o arquivo selecionado.');
    };

    reader.readAsDataURL(arquivo);
  };

  const alterarTamanho = (novoId) => {
    if (novoId === tamanhoId && !concluido) return;
    tocarSom('troca-papel');
    iniciarNovaMontagem(modeloAtivo, novoId);
  };

  const embaralharNovamente = () => {
    tocarSom('troca-papel');
    const novaSeed = Math.floor(Math.random() * 100000) + 1;
    setRodadaSeed(novaSeed);
    setEstadoJogo(criarEstadoInicial(tamanhoConfig.id, novaSeed));
    setPecaSelecionadaId(null);
    setSlotErro(null);
    setConcluido(false);
  };

  const gerarComIA = () => {
    if (!desbloqueouIA) return;
    tocarSom('inicio-partida');
    const modeloIA = gerarModeloIATemporario();
    iniciarNovaMontagem(modeloIA, tamanhoId);
  };

  const clicarPecaSolta = (pecaId) => {
    if (concluido) return;
    if (pecaSelecionadaId === pecaId) {
      tocarSom('clique');
      setPecaSelecionadaId(null);
      return;
    }
    tocarSom('selecionar', { tom: 2 });
    setPecaSelecionadaId(pecaId);
    setSlotErro(null);
  };

  const clicarPosicaoTabuleiro = (slotIndex) => {
    if (concluido) return;

    if (estadoJogo.encaixadas[slotIndex] !== null) {
      if (pecaSelecionadaId !== null) {
        tocarSom('erro');
        setSlotErro(slotIndex);
        if (erroTimeoutRef.current) clearTimeout(erroTimeoutRef.current);
        erroTimeoutRef.current = setTimeout(() => setSlotErro(null), 400);
      }
      return;
    }

    if (pecaSelecionadaId === null) {
      tocarSom('clique');
      return;
    }

    if (pecaSelecionadaId !== slotIndex) {
      tocarSom('erro');
      setSlotErro(slotIndex);
      setPecaSelecionadaId(null);
      if (erroTimeoutRef.current) clearTimeout(erroTimeoutRef.current);
      erroTimeoutRef.current = setTimeout(() => setSlotErro(null), 450);
      return;
    }

    const novasEncaixadas = [...estadoJogo.encaixadas];
    novasEncaixadas[slotIndex] = pecaSelecionadaId;
    const novasSoltas = estadoJogo.soltas.filter((id) => id !== pecaSelecionadaId);

    const encaixadasCount = novasEncaixadas.filter((v) => v !== null).length;
    const finalizou = novasSoltas.length === 0;

    setEstadoJogo((prev) => ({
      ...prev,
      encaixadas: novasEncaixadas,
      soltas: novasSoltas,
    }));
    setPecaSelecionadaId(null);
    setSlotErro(null);

    setPecaRecemEncaixada(slotIndex);
    if (snapTimeoutRef.current) clearTimeout(snapTimeoutRef.current);
    snapTimeoutRef.current = setTimeout(() => setPecaRecemEncaixada(null), 500);

    if (finalizou) {
      setConcluido(true);
      tocarSom('vitoria');
      if (!modeloAtivo.temporarioIA && !modeloAtivo.personalizado) {
        setModelosZeradosConsecutivos((prev) =>
          prev.includes(modeloAtivo.id) ? prev : [...prev, modeloAtivo.id]
        );
      }
    } else {
      tocarSom('acerto', { combo: Math.min(8, Math.max(1, encaixadasCount)) });
    }
  };

  const avancarProximoModelo = () => {
    tocarSom('selecionar', { tom: 4 });
    if (modeloAtivo.temporarioIA) {
      gerarComIA();
      return;
    }
    if (modeloAtivo.personalizado && seusModelos.length > 0) {
      const idxAtual = seusModelos.findIndex((m) => m.id === modeloAtivo.id);
      const proximo = seusModelos[(idxAtual + 1) % seusModelos.length];
      iniciarNovaMontagem(proximo, tamanhoId);
      return;
    }
    const idxAtual = MODELOS_FIXOS.findIndex((m) => m.id === modeloAtivo.id);
    const proximo = MODELOS_FIXOS[(idxAtual + 1) % MODELOS_FIXOS.length];
    iniciarNovaMontagem(proximo, tamanhoId);
  };

  const totalEncaixadas = useMemo(
    () => estadoJogo.encaixadas.filter((v) => v !== null).length,
    [estadoJogo.encaixadas]
  );

  const { sprites, padRatio } = spritesState;
  const spriteEscala = 1 + padRatio * 2;
  const spriteOffsetPct = -padRatio * 100;

  const colunasCampoSoltas =
    tamanhoConfig.id <= 12 ? 4 : tamanhoConfig.id <= 24 ? 6 : tamanhoConfig.id <= 48 ? 8 : 10;

  const badgeModelo = modeloAtivo.temporarioIA
    ? 'Modelo Temporário IA'
    : modeloAtivo.personalizado
    ? 'Seus modelos'
    : `Modelo #${String(modeloAtivo.id).padStart(2, '0')}`;

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <style>{`
        @keyframes qcSnapGlow {
          0% { transform: scale(0.9); filter: brightness(1.35); }
          50% { transform: scale(1.06); filter: brightness(1.25) drop-shadow(0 0 12px rgba(52, 211, 153, 0.9)); }
          100% { transform: scale(1); filter: brightness(1); }
        }
        @keyframes qcShakeErro {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        @keyframes qcConfettiFall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(105vh) rotate(540deg); opacity: 0; }
        }
        .anim-qc-snap {
          animation: qcSnapGlow 0.48s cubic-bezier(0.22, 1, 0.36, 1);
          z-index: 25;
        }
        .anim-qc-erro {
          animation: qcShakeErro 0.35s ease-in-out;
        }
        .qc-confetti {
          position: fixed;
          top: 0;
          width: 9px;
          height: 14px;
          border-radius: 2px;
          pointer-events: none;
          z-index: 40;
          animation: qcConfettiFall 2.6s ease-in forwards;
        }
      `}</style>

      <input
        ref={inputArquivoRef}
        type="file"
        accept="image/png,image/jpeg,.png,.jpg,.jpeg,.img"
        onChange={handleArquivoSelecionado}
        className="hidden"
      />

      {concluido &&
        Array.from({ length: 28 }).map((_, i) => (
          <span
            key={i}
            className="qc-confetti"
            style={{
              left: `${(i * 3.6) % 100}%`,
              backgroundColor: ['#34d399', '#fbbf24', '#38bdf8', '#f472b6', '#a78bfa'][i % 5],
              animationDelay: `${(i % 7) * 0.12}s`,
            }}
          />
        ))}

      <button
        type="button"
        onClick={voltarHome}
        className="absolute top-4 left-4 flex items-center gap-2 text-slate-400 hover:text-white transition cursor-pointer z-10"
      >
        <ArrowLeft size={20} /> Voltar ao Menu
      </button>

      <button
        type="button"
        onClick={handleAlternarSom}
        title={mudo ? 'Ativar efeitos sonoros' : 'Silenciar efeitos sonoros'}
        className="absolute top-4 right-4 flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-full text-xs text-slate-300 transition cursor-pointer z-10"
      >
        {mudo ? (
          <VolumeX size={16} className="text-rose-400" />
        ) : (
          <Volume2 size={16} className="text-emerald-400" />
        )}
        <span className="hidden sm:inline">{mudo ? 'Mudo' : 'Som'}</span>
      </button>

      <div className="bg-slate-800 p-5 sm:p-7 rounded-2xl shadow-2xl max-w-5xl w-full border border-slate-700 mt-10 sm:mt-6">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-emerald-400 flex items-center gap-2">
              <Grid className="text-amber-400" /> Quebra-Cabeça
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Modo Solo · Escolha modelos do jogo ou anexe suas próprias fotos
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-full text-xs text-slate-300">
              Modelos zerados:{' '}
              <strong className="text-emerald-400 font-mono">
                {modelosZeradosConsecutivos.length}/50
              </strong>
            </span>

            {desbloqueouIA ? (
              <button
                type="button"
                onClick={gerarComIA}
                title="Gerar um novo modelo aleatório temporário com IA"
                className="flex items-center gap-1.5 bg-linear-to-r from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 text-white font-semibold px-3.5 py-1.5 rounded-full text-xs shadow-lg transition cursor-pointer animate-pulse"
              >
                <PenTool size={14} />
                <Sparkles size={14} className="text-amber-300" />
                <span>Criar com IA</span>
              </button>
            ) : (
              <div
                title="Zere os 50 modelos consecutivamente para liberar o Lápis com IA"
                className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-700/80 text-slate-500 px-3 py-1.5 rounded-full text-xs select-none"
              >
                <Lock size={13} />
                <PenTool size={13} />
                <span className="hidden sm:inline">IA (50/50)</span>
              </div>
            )}
          </div>
        </div>

        {/* Barra de seleção: Modelo atual, Anexar Foto e Ações */}
        <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-3.5 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={imagemAtualUrl}
              alt={modeloAtivo.titulo}
              className="w-14 h-11 object-cover rounded-lg border border-slate-600 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {badgeModelo}
                </span>
                {!modeloAtivo.temporarioIA &&
                  !modeloAtivo.personalizado &&
                  modelosZeradosConsecutivos.includes(modeloAtivo.id) && (
                    <span className="text-[11px] text-amber-300 flex items-center gap-1">
                      <CheckCircle2 size={13} /> Concluído
                    </span>
                  )}
              </div>
              <h2 className="font-bold text-sm sm:text-base text-white mt-0.5">
                {modeloAtivo.titulo}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                tocarSom('clique');
                inputArquivoRef.current?.click();
              }}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer"
            >
              <Upload size={15} />
              <span>Anexar Foto</span>
            </button>

            <button
              type="button"
              onClick={() => {
                tocarSom('clique');
                setMostrarGaleria((v) => !v);
              }}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer"
            >
              <ImageIcon size={15} />
              {mostrarGaleria ? 'Fechar Modelos' : 'Escolher Modelo'}
            </button>

            <button
              type="button"
              onClick={() => {
                tocarSom('clique');
                setMostrarGuia((v) => !v);
              }}
              className={`flex items-center gap-1.5 border text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer ${
                mostrarGuia
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {mostrarGuia ? <EyeOff size={15} /> : <Eye size={15} />}
              <span>Guia</span>
            </button>

            <button
              type="button"
              onClick={embaralharNovamente}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer"
            >
              <Shuffle size={15} />
              <span>Embaralhar</span>
            </button>
          </div>
        </div>

        {avisoUpload && (
          <div className="mb-4 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200">
            {avisoUpload}
          </div>
        )}

        {/* Seletor dos 4 Tamanhos */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Layers size={15} className="text-emerald-400" />
            <span>Quantidade de peças:</span>
          </div>

          <div className="grid grid-cols-4 gap-2 w-full sm:w-auto">
            {TAMANHOS_QUEBRA_CABECA.map((t) => {
              const ativo = t.id === tamanhoId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => alterarTamanho(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    ativo
                      ? 'bg-emerald-600 border-emerald-400 text-white shadow-md'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Galeria com abas: Modelos do Jogo vs. Seus modelos */}
        {mostrarGaleria && (
          <div className="bg-slate-950/90 border border-slate-700 rounded-2xl p-4 mb-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    tocarSom('clique');
                    setAbaGaleria('padrao');
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    abaGaleria === 'padrao'
                      ? 'bg-indigo-600 border-indigo-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <ImageIcon size={14} />
                  <span>Modelos do Jogo (50)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    tocarSom('clique');
                    setAbaGaleria('seus-modelos');
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    abaGaleria === 'seus-modelos'
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <FolderHeart size={14} />
                  <span>Seus modelos ({seusModelos.length})</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    tocarSom('clique');
                    inputArquivoRef.current?.click();
                  }}
                  className="flex items-center gap-1 text-xs text-emerald-300 hover:text-emerald-200 font-semibold cursor-pointer"
                >
                  <Upload size={13} /> Nova Foto
                </button>

                {desbloqueouIA && (
                  <button
                    type="button"
                    onClick={() => {
                      gerarComIA();
                      setMostrarGaleria(false);
                    }}
                    className="flex items-center gap-1 text-xs text-fuchsia-300 hover:text-fuchsia-200 font-semibold cursor-pointer"
                  >
                    <PenTool size={13} /> Gerar Temporário com IA
                  </button>
                )}
              </div>
            </div>

            {abaGaleria === 'padrao' ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {MODELOS_FIXOS.map((m) => {
                  const selecionadoAtual =
                    !modeloAtivo.temporarioIA &&
                    !modeloAtivo.personalizado &&
                    modeloAtivo.id === m.id;
                  const jaZerado = modelosZeradosConsecutivos.includes(m.id);

                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => selecionarModelo(m)}
                      className={`group relative rounded-xl overflow-hidden border text-left transition cursor-pointer ${
                        selecionadoAtual
                          ? 'border-emerald-400 ring-2 ring-emerald-400/50'
                          : 'border-slate-800 hover:border-slate-500'
                      }`}
                    >
                      <img
                        src={miniaturas50[m.id]}
                        alt={m.titulo}
                        className="w-full h-20 object-cover group-hover:scale-105 transition duration-300"
                      />
                      <div className="p-1.5 bg-slate-900">
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                          <span>#{String(m.id).padStart(2, '0')}</span>
                          {jaZerado && <CheckCircle2 size={12} className="text-emerald-400" />}
                        </div>
                        <p className="text-[11px] font-semibold text-slate-200 truncate">
                          {m.titulo}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : seusModelos.length === 0 ? (
              <div className="py-10 px-4 text-center border border-dashed border-slate-800 rounded-xl">
                <FolderHeart size={28} className="mx-auto text-slate-500 mb-2" />
                <p className="text-sm font-semibold text-slate-300">
                  Nenhuma foto salva em &ldquo;Seus modelos&rdquo; ainda
                </p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Anexe uma imagem do seu aparelho (PNG, JPG ou JPEG) para criar seu quebra-cabeça.
                </p>
                <button
                  type="button"
                  onClick={() => inputArquivoRef.current?.click()}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  <Upload size={14} /> Anexar Foto Agora
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {seusModelos.map((m) => {
                  const selecionadoAtual = modeloAtivo.id === m.id;
                  return (
                    <div
                      key={m.id}
                      onClick={() => selecionarModelo(m)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selecionarModelo(m);
                        }
                      }}
                      className={`group relative rounded-xl overflow-hidden border text-left transition cursor-pointer ${
                        selecionadoAtual
                          ? 'border-emerald-400 ring-2 ring-emerald-400/50'
                          : 'border-slate-800 hover:border-slate-500'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => excluirModeloProprio(e, m.id)}
                        title="Remover modelo salvo"
                        className="absolute top-1.5 right-1.5 z-10 bg-slate-950/80 hover:bg-rose-600 text-slate-200 hover:text-white p-1 rounded-lg transition cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>

                      <img
                        src={m.imagemDataUrl}
                        alt={m.titulo}
                        className="w-full h-20 object-cover group-hover:scale-105 transition duration-300"
                      />
                      <div className="p-1.5 bg-slate-900">
                        <div className="text-[10px] font-mono text-emerald-400">
                          SEU MODELO
                        </div>
                        <p className="text-[11px] font-semibold text-slate-200 truncate">
                          {m.titulo}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Área de Montagem: Tabuleiro + Campo de Peças Espalhadas */}
        <div className="space-y-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-2">
              <span>
                {pecaSelecionadaId !== null
                  ? `Peça #${pecaSelecionadaId + 1} selecionada — clique na posição correta dela no tabuleiro`
                  : 'Clique em uma peça espalhada abaixo e depois clique na posição correta dela no tabuleiro'}
              </span>
              <span>
                Encaixadas:{' '}
                <strong className="text-emerald-400 font-mono">
                  {totalEncaixadas} / {tamanhoConfig.id}
                </strong>
              </span>
            </div>

            <div
              className="relative aspect-4/3 max-w-2xl mx-auto w-full bg-slate-950/90 rounded-2xl border-2 border-slate-700 shadow-2xl select-none"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${tamanhoConfig.cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${tamanhoConfig.rows}, minmax(0, 1fr))`,
              }}
            >
              {mostrarGuia && !concluido && (
                <div
                  className="absolute inset-0 pointer-events-none opacity-25 rounded-2xl overflow-hidden z-0"
                  style={{
                    backgroundImage: `url(${imagemAtualUrl})`,
                    backgroundSize: '100% 100%',
                  }}
                />
              )}

              {estadoJogo.encaixadas.map((pecaEncaixadaId, slotIndex) => {
                const estaEncaixada = pecaEncaixadaId !== null;
                const podeReceberClique = pecaSelecionadaId !== null && !estaEncaixada && !concluido;
                const erroNesteSlot = slotErro === slotIndex;
                const snapNesteSlot = pecaRecemEncaixada === slotIndex;

                return (
                  <button
                    key={slotIndex}
                    type="button"
                    onClick={() => clicarPosicaoTabuleiro(slotIndex)}
                    disabled={concluido}
                    aria-label={`Posição ${slotIndex + 1}`}
                    className={`relative w-full h-full focus:outline-none transition-colors ${
                      estaEncaixada ? 'cursor-default z-10' : 'cursor-pointer z-10'
                    } ${!estaEncaixada && !concluido ? 'border border-dashed border-slate-800/90' : ''} ${
                      podeReceberClique ? 'hover:bg-emerald-500/15 hover:border-emerald-400/60' : ''
                    } ${erroNesteSlot ? 'anim-qc-erro bg-rose-500/20 border-rose-400' : ''} ${
                      snapNesteSlot ? 'anim-qc-snap' : ''
                    }`}
                  >
                    {estaEncaixada ? (
                      <img
                        src={sprites[pecaEncaixadaId]}
                        alt={`Peça ${pecaEncaixadaId + 1}`}
                        draggable={false}
                        className="pointer-events-none select-none max-w-none"
                        style={{
                          position: 'absolute',
                          left: `${spriteOffsetPct}%`,
                          top: `${spriteOffsetPct}%`,
                          width: `${spriteEscala * 100}%`,
                          height: `${spriteEscala * 100}%`,
                        }}
                      />
                    ) : (
                      <span className="text-[10px] font-mono text-slate-600/80 pointer-events-none select-none">
                        {slotIndex + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {!concluido && (
            <div className="bg-slate-950/75 border border-slate-700/90 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                <span className="font-semibold text-slate-300">
                  Peças espalhadas ({estadoJogo.soltas.length} restantes)
                </span>
                {pecaSelecionadaId !== null && (
                  <button
                    type="button"
                    onClick={() => setPecaSelecionadaId(null)}
                    className="text-amber-300 hover:text-amber-200 underline cursor-pointer"
                  >
                    Cancelar seleção
                  </button>
                )}
              </div>

              <div
                className="grid gap-3 sm:gap-4 items-center justify-items-center py-2"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(colunasCampoSoltas, Math.max(2, estadoJogo.soltas.length))}, minmax(0, 1fr))`,
                }}
              >
                {estadoJogo.soltas.map((pecaId) => {
                  const disp = estadoJogo.dispersao[pecaId] || { dx: 0, dy: 0, rot: 0 };
                  const selecionada = pecaSelecionadaId === pecaId;
                  const r = Math.floor(pecaId / tamanhoConfig.cols);
                  const c = pecaId % tamanhoConfig.cols;

                  return (
                    <button
                      key={pecaId}
                      type="button"
                      onClick={() => clicarPecaSolta(pecaId)}
                      title={`Peça (linha ${r + 1}, coluna ${c + 1})`}
                      className={`relative aspect-4/3 w-full max-w-[116px] flex items-center justify-center focus:outline-none cursor-pointer transition-transform duration-150 ${
                        selecionada ? 'z-30 scale-110' : 'hover:z-20 hover:scale-105'
                      }`}
                      style={{
                        transform: `translate(${disp.dx}px, ${disp.dy}px) rotate(${selecionada ? 0 : disp.rot}deg) ${
                          selecionada ? 'scale(1.12)' : ''
                        }`,
                      }}
                    >
                      <img
                        src={sprites[pecaId]}
                        alt={`Peça ${pecaId + 1}`}
                        draggable={false}
                        className="pointer-events-none select-none max-w-none drop-shadow-md"
                        style={{
                          width: `${spriteEscala * 100}%`,
                          height: `${spriteEscala * 100}%`,
                          filter: selecionada
                            ? 'drop-shadow(0 0 10px rgba(251, 191, 36, 0.95)) brightness(1.12)'
                            : undefined,
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {concluido && (
            <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-[0_0_25px_rgba(16,185,129,0.16)]">
              <div className="flex items-center gap-3 text-center sm:text-left">
                <CheckCircle2 size={28} className="text-emerald-400 shrink-0 animate-bounce" />
                <div>
                  <h3 className="font-bold text-base text-emerald-300">
                    Quebra-Cabeça Concluído!
                  </h3>
                  <p className="text-xs text-slate-400">
                    {modeloAtivo.temporarioIA
                      ? 'Modelo temporário criado por IA finalizado com sucesso!'
                      : `Você montou "${modeloAtivo.titulo}" (${tamanhoConfig.label}).`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-center">
                {desbloqueouIA && (
                  <button
                    type="button"
                    onClick={gerarComIA}
                    className="bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <PenTool size={15} /> Gerar com IA
                  </button>
                )}
                <button
                  type="button"
                  onClick={avancarProximoModelo}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer shadow-lg"
                >
                  {modeloAtivo.temporarioIA ? 'Novo Modelo IA' : 'Próximo Modelo'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
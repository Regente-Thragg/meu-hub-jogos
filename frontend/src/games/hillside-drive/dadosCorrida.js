// =====================================================================
// DADOS, BALANCEAMENTO E GERADOR DE PISTA - HILLSIDE DRIVE RACING
// =====================================================================

export const DISTANCIAS_DISPONIVEIS = [500, 1000, 1500];

export const CONFIG_PADRAO_HILLSIDE = {
  efeitosSonoros: true,
  efeitosEspeciais: true,
  fps: 'auto', // '30' | '60' | 'auto'
  resolucao: 100, // 50 a 100 (%)
  textura: 'alta', // 'baixa' | 'media' | 'alta'
};

// ---------------------------------------------------------------------
// 4 CARROS INSPIRADOS EM MODELOS REAIS (todos usam o motor sintetizado)
// ---------------------------------------------------------------------
export const CARROS_HILLSIDE = [
  {
    id: 'aston-valkyrie',
    modeloVisual: 'valkyrie',
    nome: 'Aston Martin Valkyrie',
    categoria: 'Hipercarro V12',
    descricao:
      'Aerodinâmica extrema com túneis Venturi, arrancada explosiva e a maior velocidade final da pista.',
    corPrimaria: '#059669', // Aston Racing Green
    corSecundaria: '#a3e635', // Detalhes aerodinâmicos Lime
    corInterior: '#0f172a',
    raioRoda: 9.2,
    distanciaEixos: 34,
    alturaChassi: 11,
    velocidadeMax: 44.5,
    aceleracao: 69.0,
    consumoCombustivel: 9.4,
    controleAr: 5.4,
    absorcaoObstaculo: 0.52,
    notaPotencia: 9.9,
    notaEconomia: 6.4,
  },
  {
    id: 'ferrari-f40',
    modeloVisual: 'f40',
    nome: 'Ferrari F40 Competizione',
    categoria: 'Superesportivo Biturbo',
    descricao:
      'Frente em cunha clássica e asa traseira alta; retomada fulminante após saltos e curvas de nível.',
    corPrimaria: '#dc2626', // Rosso Corsa
    corSecundaria: '#18181b', // Entradas NACA e detalhes em carbono
    corInterior: '#fef08a',
    raioRoda: 9.2,
    distanciaEixos: 33,
    alturaChassi: 12,
    velocidadeMax: 43.2,
    aceleracao: 66.8,
    consumoCombustivel: 8.6,
    controleAr: 5.6,
    absorcaoObstaculo: 0.58,
    notaPotencia: 9.3,
    notaEconomia: 7.2,
  },
  {
    id: 'porsche-911-dakar',
    modeloVisual: 'dakar',
    nome: 'Porsche 911 Dakar',
    categoria: 'Cupê Rally Off-Road',
    descricao:
      'Suspensão elevada, faróis auxiliares no capô e tração equilibrada para encarar rampas e quedas d’água.',
    corPrimaria: '#f8fafc', // Branco Rally
    corSecundaria: '#0284c7', // Faixas esportivas azul/vermelho
    corDetalhes: '#ef4444',
    corInterior: '#1e293b',
    raioRoda: 10.0,
    distanciaEixos: 31,
    alturaChassi: 15,
    velocidadeMax: 41.4,
    aceleracao: 64.0,
    consumoCombustivel: 7.7,
    controleAr: 5.9,
    absorcaoObstaculo: 0.76,
    notaPotencia: 8.5,
    notaEconomia: 8.3,
  },
  {
    id: 'ford-bronco-raptor',
    modeloVisual: 'bronco',
    nome: 'Ford Bronco Raptor',
    categoria: '4x4 Extremo Baja',
    descricao:
      'Pneus cravudos gigantes e suspensão reforçada; supera pedras e troncos perdendo pouquíssima velocidade.',
    corPrimaria: '#ea580c', // Code Orange
    corSecundaria: '#1e293b', // Para-lamas alargados e santantônio
    corInterior: '#334155',
    raioRoda: 11.4,
    distanciaEixos: 32,
    alturaChassi: 18,
    velocidadeMax: 39.6,
    aceleracao: 61.5,
    consumoCombustivel: 6.7,
    controleAr: 5.7,
    absorcaoObstaculo: 0.92,
    notaPotencia: 7.8,
    notaEconomia: 9.4,
  },
];

// ---------------------------------------------------------------------
// 3 MAPAS COM PAISAGEM DINÂMICA EM CAMADAS, QUEDAS D'ÁGUA E CAVERNAS
// ---------------------------------------------------------------------
export const MAPAS_HILLSIDE = [
  {
    id: 'vale-esmeralda',
    nome: 'Vale das Colinas',
    icone: '🌲',
    descricao:
      'Serra verde com cachoeiras cristalinas, troncos caídos, túneis de pedra e cavernas úmidas.',
    ceuTopo: '#0c4a6e',
    ceuMeio: '#0284c7',
    ceuBase: '#bae6fd',
    corSol: '#fef08a',
    corNuvem: 'rgba(255, 255, 255, 0.78)',
    corMontanhaDistante: '#1e3a5f',
    corMontanhaFundo: ['#1e3a5f', '#14532d', '#1e293b'],
    corMontanhaFrente: '#15803d',
    corSolo: '#451a03',
    corRochaSubsolo: '#292524',
    corSuperficie: '#22c55e',
    corEstrada: '#78350f',
    corParticula: '#86efac',
    corAgua: '#38bdf8',
    corCaverna: '#1c1917',
    amplitudeBase: 48,
    frequenciaBase: 0.037,
  },
  {
    id: 'deserto-canyon',
    nome: 'Cânion Escarlate',
    icone: '🏜️',
    descricao:
      'Desfiladeiros avermelhados com desabamentos de rochas, oásis com queda d’água e minas escavadas.',
    ceuTopo: '#431407',
    ceuMeio: '#c2410c',
    ceuBase: '#fed7aa',
    corSol: '#fde047',
    corNuvem: 'rgba(254, 215, 170, 0.55)',
    corMontanhaDistante: '#7c2d12',
    corMontanhaFundo: ['#7c2d12', '#9a3412', '#581c87'],
    corMontanhaFrente: '#b45309',
    corSolo: '#78350f',
    corRochaSubsolo: '#431407',
    corSuperficie: '#f59e0b',
    corEstrada: '#92400e',
    corParticula: '#fde68a',
    corAgua: '#0ea5e9',
    corCaverna: '#29150c',
    amplitudeBase: 55,
    frequenciaBase: 0.041,
  },
  {
    id: 'geleira-alpina',
    nome: 'Pico Nevado',
    icone: '🏔️',
    descricao:
      'Encostas alpinas com cascatas glaciais, blocos de gelo, túneis alpinos e grutas congeladas.',
    ceuTopo: '#082f49',
    ceuMeio: '#0369a1',
    ceuBase: '#e0f2fe',
    corSol: '#ffffff',
    corNuvem: 'rgba(240, 249, 255, 0.85)',
    corMontanhaDistante: '#0c4a6e',
    corMontanhaFundo: ['#0c4a6e', '#1e3a8a', '#1e293b'],
    corMontanhaFrente: '#38bdf8',
    corSolo: '#1e293b',
    corRochaSubsolo: '#0f172a',
    corSuperficie: '#e0f2fe',
    corEstrada: '#475569',
    corParticula: '#ffffff',
    corAgua: '#7dd3fc',
    corCaverna: '#082f49',
    amplitudeBase: 58,
    frequenciaBase: 0.039,
  },
];

// ---------------------------------------------------------------------
// CONDIÇÕES ALEATÓRIAS DA PISTA (sorteadas a cada nova partida)
// ---------------------------------------------------------------------
export const CONDICOES_PISTA = [
  {
    id: 'seco-ideal',
    nome: 'Pista Seca',
    icone: '☀️',
    clima: 'limpo',
    multVelocidade: 1.0,
    multAderencia: 1.0,
    multConsumo: 1.0,
    vento: 0,
  },
  {
    id: 'chuva-escorregadia',
    nome: 'Chuva Leve',
    icone: '🌧️',
    clima: 'chuva',
    multVelocidade: 0.96,
    multAderencia: 0.88,
    multConsumo: 1.04,
    vento: 0.8,
  },
  {
    id: 'vento-favor',
    nome: 'Vento a Favor',
    icone: '🍃',
    clima: 'limpo',
    multVelocidade: 1.05,
    multAderencia: 1.0,
    multConsumo: 0.96,
    vento: -2.2,
  },
  {
    id: 'vento-contra',
    nome: 'Rajadas de Vento',
    icone: '💨',
    clima: 'vento',
    multVelocidade: 0.95,
    multAderencia: 0.97,
    multConsumo: 1.06,
    vento: 2.4,
  },
  {
    id: 'nevasca-fina',
    nome: 'Gelo Fino',
    icone: '❄️',
    clima: 'neve',
    multVelocidade: 0.98,
    multAderencia: 0.85,
    multConsumo: 1.05,
    vento: 1.0,
  },
];

// Gerador pseudoaleatório determinístico (mantém pista e obstáculos iguais na sala)
function criarGeradorSeed(seedInicial) {
  let s = seedInicial % 2147483647 || 12345;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// =====================================================================
// GERAÇÃO PROCEDURAL DA PISTA, OBSTÁCULOS, TÚNEIS, CAVERNAS E ITENS
// =====================================================================
export function gerarPistaHillside(mapaId, distanciaTotal, seed, condicaoId) {
  const mapa = MAPAS_HILLSIDE.find((m) => m.id === mapaId) || MAPAS_HILLSIDE[0];
  const rand = criarGeradorSeed(seed + distanciaTotal + mapa.id.length * 97);

  const fase1 = rand() * Math.PI * 2;
  const fase2 = rand() * Math.PI * 2;
  const fase3 = rand() * Math.PI * 2;
  const fatorCondicao = condicaoId === 'chuva-escorregadia' ? 1.06 : 1.0;

  const comprimentoAmostras = distanciaTotal + 160;
  const alturas = new Float32Array(comprimentoAmostras + 1);
  const yBase = 310;

  for (let m = 0; m <= comprimentoAmostras; m += 1) {
    // Reta inicial plana para a largada (0m a 28m)
    if (m <= 28) {
      alturas[m] = yBase;
      continue;
    }

    const fatorLargada = Math.min(1, (m - 28) / 35);
    const progresso = Math.min(1, m / distanciaTotal);

    let multAltura = 0.8;
    let obstaculoExtra = 0;

    if (progresso < 0.35) {
      multAltura = 0.82;
      obstaculoExtra = Math.sin(m * 0.14 + fase3) * 4.5;
    } else if (progresso < 0.7) {
      multAltura = 1.1;
      obstaculoExtra = Math.sin(m * 0.19 + fase2) * 9.0;
    } else {
      multAltura = 1.24;
      obstaculoExtra =
        Math.sin(m * 0.25 + fase1) * 10.5 + Math.cos(m * 0.11 + fase3) * 9.5;
    }

    // Reta final mais limpa nos últimos 55m para disputa de chegada com N2O
    const fatorChegada =
      m > distanciaTotal - 55
        ? Math.max(0.25, (distanciaTotal + 25 - m) / 80)
        : 1;

    const amp = mapa.amplitudeBase * multAltura * fatorCondicao;
    const freq = mapa.frequenciaBase;

    const ondaPrincipal = Math.sin(m * freq + fase1) * amp;
    const ondaMedia = Math.sin(m * (freq * 2.15) + fase2) * (amp * 0.42);
    const deslocamentoY =
      (ondaPrincipal + ondaMedia + obstaculoExtra) * fatorLargada * fatorChegada;

    alturas[m] = yBase + deslocamentoY;
  }

  const alturaNoX = (x) => {
    if (x <= 0) return alturas[0];
    if (x >= comprimentoAmostras) return alturas[comprimentoAmostras];
    const idx = Math.floor(x);
    const frac = x - idx;
    return alturas[idx] * (1 - frac) + alturas[idx + 1] * frac;
  };

  const inclinacaoNoX = (x) => {
    const dx = 1.5;
    const y1 = alturaNoX(Math.max(0, x - dx));
    const y2 = alturaNoX(Math.min(comprimentoAmostras, x + dx));
    return Math.atan2(y2 - y1, dx * 2);
  };

  // -------------------------------------------------------------------
  // 1. TÚNEIS E CAVERNAS (trechos cobertos com teto e estalactites)
  // -------------------------------------------------------------------
  const trechosCobertos = [];
  let cursorTrecho = 115 + Math.floor(rand() * 35);
  let idTrecho = 1;
  let alternarTipo = rand() > 0.5 ? 'tunel' : 'caverna';

  while (cursorTrecho < distanciaTotal - 165) {
    const comprimentoTrecho = 46 + Math.floor(rand() * 26); // 46m a 72m
    const xFim = Math.min(distanciaTotal - 115, cursorTrecho + comprimentoTrecho);

    if (xFim - cursorTrecho >= 35) {
      const estalactites = [];
      if (alternarTipo === 'caverna') {
        for (let sx = cursorTrecho + 12; sx < xFim - 10; sx += 13 + Math.floor(rand() * 8)) {
          estalactites.push({
            x: sx,
            comprimento: 18 + Math.floor(rand() * 16),
          });
        }
      }

      trechosCobertos.push({
        id: idTrecho,
        tipo: alternarTipo, // 'tunel' | 'caverna'
        xInicio: cursorTrecho,
        xFim,
        alturaTeto: alternarTipo === 'tunel' ? 92 : 104,
        estalactites,
      });

      idTrecho += 1;
      alternarTipo = alternarTipo === 'tunel' ? 'caverna' : 'tunel';
    }

    cursorTrecho = xFim + 145 + Math.floor(rand() * 75);
  }

  // Helper para checar se um ponto está dentro de túnel ou caverna
  const estaEmTrechoCoberto = (x) =>
    trechosCobertos.some((t) => x >= t.xInicio - 10 && x <= t.xFim + 10);

  // -------------------------------------------------------------------
  // 2. OBSTÁCULOS NA PISTA (Pedras, Troncos e Quedas d'Água)
  // -------------------------------------------------------------------
  const obstaculos = [];
  let posObs = 68 + Math.floor(rand() * 20);
  let idObs = 1;

  while (posObs < distanciaTotal - 95) {
    const dentroCoberto = estaEmTrechoCoberto(posObs);
    const sorteio = rand();

    if (!dentroCoberto && sorteio < 0.28) {
      // Queda d'água / Riacho atravessando a pista
      const larguraAgua = 14 + Math.floor(rand() * 8); // 14m a 22m
      obstaculos.push({
        id: idObs,
        tipo: 'cachoeira',
        x: posObs,
        largura: larguraAgua,
        altura: 150,
      });
      idObs += 1;
      posObs += larguraAgua + 34 + Math.floor(rand() * 18);
    } else if (!dentroCoberto && sorteio < 0.64) {
      // Tronco caído na pista
      const empilhado = rand() > 0.68;
      obstaculos.push({
        id: idObs,
        tipo: 'tronco',
        x: posObs,
        largura: empilhado ? 3.2 : 2.4,
        altura: empilhado ? 15 : 11,
        empilhado,
      });
      idObs += 1;
      posObs += 32 + Math.floor(rand() * 20);
    } else {
      // Pedra / Rocha na pista (aparece tanto ao ar livre quanto dentro de cavernas)
      const grande = rand() > 0.62;
      obstaculos.push({
        id: idObs,
        tipo: 'pedra',
        x: posObs,
        largura: grande ? 3.4 : 2.3,
        altura: grande ? 16 : 11,
        grande,
      });
      idObs += 1;
      posObs += 30 + Math.floor(rand() * 20);
    }
  }

  // -------------------------------------------------------------------
  // 3. TANQUES DE COMBUSTÍVEL E CILINDRO DE NITRO (N2O)
  // -------------------------------------------------------------------
  const tanquesCombustivel = [];
  let posTanque = 180;
  let idTanque = 1;
  while (posTanque < distanciaTotal - 140) {
    tanquesCombustivel.push({
      id: idTanque,
      x: posTanque,
    });
    posTanque += 195;
    idTanque += 1;
  }

  const nitros = [
    {
      id: 1,
      x: Math.max(70, distanciaTotal - 110),
    },
  ];

  return {
    alturaNoX,
    inclinacaoNoX,
    tanquesCombustivel,
    nitros,
    obstaculos,
    trechosCobertos,
  };
}
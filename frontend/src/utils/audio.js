// =====================================================================
// MOTOR DE ÁUDIO DO GAMING HUB (WEB AUDIO API - ZERO DEPENDÊNCIAS)
// Arquivo: frontend/src/utils/audio.js
// =====================================================================

const CHAVE_MUDO_STORAGE = 'gaming_hub_audio_mudo';

let audioCtx = null;
let mudo = false;
let listenersDesbloqueioAtivos = false;

// Carrega preferência de som salva no navegador
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    mudo = window.localStorage.getItem(CHAVE_MUDO_STORAGE) === 'true';
  }
} catch {
  mudo = false;
}

function obterContextoAudio() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

function registrarDesbloqueioAutoplay() {
  if (listenersDesbloqueioAtivos || typeof window === 'undefined') return;
  listenersDesbloqueioAtivos = true;

  const desbloquear = () => {
    const ctx = obterContextoAudio();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!ctx || ctx.state === 'running') {
      window.removeEventListener('pointerdown', desbloquear);
      window.removeEventListener('keydown', desbloquear);
      listenersDesbloqueioAtivos = false;
    }
  };

  window.addEventListener('pointerdown', desbloquear, { passive: true });
  window.addEventListener('keydown', desbloquear, { passive: true });
}

// =====================================================================
// SINTETIZADOR DE NOTAS E ENVELOPES SUAVES
// =====================================================================
function tocarNota({
  freq = 440,
  freqFinal = null,
  duracao = 0.16,
  atraso = 0,
  tipo = 'sine',
  volume = 0.14,
  filtroHz = 2600,
}) {
  if (mudo) return;
  const ctx = obterContextoAudio();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    registrarDesbloqueioAutoplay();
    ctx.resume().catch(() => {});
    if (ctx.state === 'suspended') return;
  }

  const agora = ctx.currentTime + atraso;

  const osc = ctx.createOscillator();
  const filtro = ctx.createBiquadFilter();
  const ganho = ctx.createGain();

  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, agora);
  if (freqFinal && freqFinal > 0) {
    osc.frequency.exponentialRampToValueAtTime(freqFinal, agora + duracao);
  }

  filtro.type = 'lowpass';
  filtro.frequency.setValueAtTime(filtroHz, agora);

  // Envelope ADSR suave para evitar estalos
  const pico = Math.max(0.0001, volume);
  ganho.gain.setValueAtTime(0.0001, agora);
  ganho.gain.linearRampToValueAtTime(pico, agora + Math.min(0.018, duracao * 0.25));
  ganho.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);

  osc.connect(filtro);
  filtro.connect(ganho);
  ganho.connect(ctx.destination);

  osc.start(agora);
  osc.stop(agora + duracao + 0.02);
}

// =====================================================================
// TRILHA SONORA REMOVIDA (MANTIDO APENAS PARA COMPATIBILIDADE)
// =====================================================================
export function pararTrilha() {
  // Sem trilha sonora ativa
}

export function iniciarTrilha() {
  // Sem trilha sonora ativa
}

// =====================================================================
// EFEITOS SONOROS E ESPECIAIS PADRONIZADOS DOS JOGOS
// =====================================================================
export function tocarSom(tipo, opcoes = {}) {
  if (mudo) return;

  const tom = Number(opcoes.tom) || 0;
  const combo = Math.min(8, Math.max(1, Number(opcoes.combo) || 1));
  const fatorTom = Math.pow(1.059463, tom); // semitons musicais

  switch (tipo) {
    case 'clique':
      tocarNota({
        freq: 620 * fatorTom,
        freqFinal: 420 * fatorTom,
        duracao: 0.065,
        tipo: 'sine',
        volume: 0.12,
      });
      break;

    case 'selecionar':
      tocarNota({
        freq: 520 * fatorTom,
        freqFinal: 740 * fatorTom,
        duracao: 0.09,
        tipo: 'triangle',
        volume: 0.13,
      });
      break;

    case 'peca-mover':
      tocarNota({
        freq: 260,
        freqFinal: 130,
        duracao: 0.09,
        tipo: 'triangle',
        volume: 0.18,
        filtroHz: 950,
      });
      break;

    case 'troca-papel':
      tocarNota({
        freq: 360,
        freqFinal: 540,
        duracao: 0.11,
        tipo: 'sine',
        volume: 0.12,
      });
      tocarNota({
        freq: 540,
        freqFinal: 680,
        duracao: 0.11,
        atraso: 0.06,
        tipo: 'sine',
        volume: 0.11,
      });
      break;

    case 'entrada':
      tocarNota({ freq: 523.25, duracao: 0.11, tipo: 'sine', volume: 0.13 });
      tocarNota({ freq: 783.99, duracao: 0.18, atraso: 0.09, tipo: 'sine', volume: 0.14 });
      break;

    case 'inicio-partida': {
      const notasInicio = [523.25, 659.25, 783.99, 1046.5];
      notasInicio.forEach((f, idx) => {
        tocarNota({
          freq: f,
          duracao: idx === 3 ? 0.28 : 0.11,
          atraso: idx * 0.085,
          tipo: 'triangle',
          volume: 0.15,
        });
      });
      break;
    }

    case 'acerto': {
      const multCombo = Math.pow(1.06, combo - 1);
      tocarNota({
        freq: 587.33 * multCombo,
        duracao: 0.11,
        tipo: 'triangle',
        volume: 0.15,
      });
      tocarNota({
        freq: 880 * multCombo,
        duracao: 0.22,
        atraso: 0.08,
        tipo: 'triangle',
        volume: 0.16,
      });
      break;
    }

    case 'erro':
      tocarNota({
        freq: 210,
        freqFinal: 165,
        duracao: 0.14,
        tipo: 'sawtooth',
        volume: 0.11,
        filtroHz: 750,
      });
      tocarNota({
        freq: 175,
        freqFinal: 135,
        duracao: 0.18,
        atraso: 0.11,
        tipo: 'sawtooth',
        volume: 0.11,
        filtroHz: 700,
      });
      break;

    case 'alerta':
      tocarNota({
        freq: 880,
        duracao: 0.09,
        tipo: 'triangle',
        volume: 0.16,
      });
      tocarNota({
        freq: 987.77,
        duracao: 0.12,
        atraso: 0.11,
        tipo: 'triangle',
        volume: 0.16,
      });
      break;

    case 'vitoria': {
      const fanfarra = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      fanfarra.forEach((f, idx) => {
        tocarNota({
          freq: f,
          duracao: idx === fanfarra.length - 1 ? 0.42 : 0.12,
          atraso: idx * 0.1,
          tipo: 'triangle',
          volume: 0.17,
        });
      });
      break;
    }

    case 'derrota': {
      const descida = [440, 392, 349.23, 293.66];
      descida.forEach((f, idx) => {
        tocarNota({
          freq: f,
          duracao: idx === descida.length - 1 ? 0.38 : 0.15,
          atraso: idx * 0.13,
          tipo: 'sine',
          volume: 0.15,
          filtroHz: 1100,
        });
      });
      break;
    }

    // Efeitos adicionais de corrida (Hillside Drive Racing)
    case 'largada-corrida':
      tocarNota({ freq: 440, duracao: 0.14, tipo: 'sine', volume: 0.15 });
      tocarNota({ freq: 880, duracao: 0.3, atraso: 0.16, tipo: 'triangle', volume: 0.18 });
      break;

    case 'combustivel':
      tocarNota({ freq: 390, freqFinal: 580, duracao: 0.11, tipo: 'sine', volume: 0.15 });
      tocarNota({
        freq: 580,
        freqFinal: 790,
        duracao: 0.15,
        atraso: 0.09,
        tipo: 'triangle',
        volume: 0.16,
      });
      break;

    case 'turbo':
      tocarNota({
        freq: 250,
        freqFinal: 940,
        duracao: 0.48,
        tipo: 'sawtooth',
        volume: 0.15,
        filtroHz: 2200,
      });
      break;

    case 'capotar':
      tocarNota({
        freq: 170,
        freqFinal: 48,
        duracao: 0.28,
        tipo: 'sawtooth',
        volume: 0.18,
        filtroHz: 850,
      });
      break;

    // Efeitos do jogo de tiro ao pato (Revoada Retrô)
    case 'tiro':
      tocarNota({ freq: 900, freqFinal: 90, duracao: 0.14, tipo: 'sawtooth', volume: 0.2, filtroHz: 2400 });
      tocarNota({ freq: 140, freqFinal: 50, duracao: 0.2, tipo: 'square', volume: 0.1, filtroHz: 500 });
      break;

    case 'sem-municao':
      tocarNota({ freq: 300, freqFinal: 260, duracao: 0.05, tipo: 'square', volume: 0.09, filtroHz: 1200 });
      break;

    case 'quack':
      tocarNota({ freq: 420, freqFinal: 300, duracao: 0.09, tipo: 'sawtooth', volume: 0.1, filtroHz: 1400 });
      tocarNota({ freq: 380, freqFinal: 260, duracao: 0.1, atraso: 0.11, tipo: 'sawtooth', volume: 0.1, filtroHz: 1300 });
      break;

    case 'pato-atingido':
      tocarNota({ freq: 700, freqFinal: 200, duracao: 0.18, tipo: 'square', volume: 0.13, filtroHz: 1800 });
      break;

    case 'queda-pato':
      tocarNota({ freq: 1200, freqFinal: 260, duracao: 0.55, tipo: 'sine', volume: 0.12 });
      break;

    case 'impacto-chao':
      tocarNota({ freq: 120, freqFinal: 55, duracao: 0.12, tipo: 'triangle', volume: 0.2, filtroHz: 500 });
      break;

    case 'cao-ri':
      [0, 1, 2, 3, 4, 5].forEach((i) => {
        tocarNota({
          freq: i % 2 ? 430 : 520,
          freqFinal: i % 2 ? 400 : 480,
          duracao: 0.08,
          atraso: i * 0.1,
          tipo: 'square',
          volume: 0.09,
          filtroHz: 1500,
        });
      });
      break;

    case 'cao-pula':
      tocarNota({ freq: 300, freqFinal: 620, duracao: 0.12, tipo: 'square', volume: 0.1, filtroHz: 1600 });
      tocarNota({ freq: 340, freqFinal: 560, duracao: 0.1, atraso: 0.16, tipo: 'square', volume: 0.1, filtroHz: 1600 });
      break;

    case 'dourado':
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
        tocarNota({ freq: f, duracao: 0.14, atraso: i * 0.07, tipo: 'triangle', volume: 0.12 });
      });
      break;

    case 'perfeito':
      [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
        tocarNota({ freq: f, duracao: i === 3 ? 0.3 : 0.1, atraso: i * 0.09, tipo: 'triangle', volume: 0.14 });
      });
      break;

    default:
      tocarNota({ freq: 520, duracao: 0.08, tipo: 'sine', volume: 0.1 });
      break;
  }
}

// =====================================================================
// CONTROLE GLOBAL DE MUDO / SOM
// =====================================================================
export function estaMudo() {
  return mudo;
}

export function alternarMudo() {
  mudo = !mudo;

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CHAVE_MUDO_STORAGE, String(mudo));
    }
  } catch {
    // Ignora restrições de storage em modo privado
  }

  return mudo;
}
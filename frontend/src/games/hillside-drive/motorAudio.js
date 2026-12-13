// =====================================================================
// MOTOR DE ÁUDIO SINTETIZADO REALISTA - SUMMIT RUSH / HILLSIDE DRIVE
// Síntese de combustão interna multicamadas, câmbio de 6 marchas,
// eco em túneis/cavernas, som contínuo de cachoeira/chuva/neve e
// impactos específicos de pedra, tronco e água.
// =====================================================================

let audioCtx = null;
let estadoMotor = null;
let bufferRuidoCompartilhado = null;

// Perfis acústicos individuais para cada modelo de veículo
const PERFIS_MOTOR = {
  valkyrie: {
    freqIdle: 48,        // V12 aspirado de alta rotação
    freqMax: 168,
    multHarmonica: 1.5,  // Quinta justa metálica típica de V12
    multPulso: 1.5,
    temTurbo: false,
    aberturaFiltro: 2550,
    ressonanciaBody: 175,
  },
  f40: {
    freqIdle: 41,        // V8 Biturbo rasgado
    freqMax: 142,
    multHarmonica: 2.0,
    multPulso: 1.0,
    temTurbo: true,
    aberturaFiltro: 2250,
    ressonanciaBody: 145,
  },
  dakar: {
    freqIdle: 43,        // Flat-6 Boxer encorpado
    freqMax: 148,
    multHarmonica: 1.5,
    multPulso: 1.0,
    temTurbo: false,
    aberturaFiltro: 2050,
    ressonanciaBody: 155,
  },
  bronco: {
    freqIdle: 35,        // V6 EcoBoost Off-Road grave
    freqMax: 124,
    multHarmonica: 2.0,
    multPulso: 0.75,
    temTurbo: true,
    aberturaFiltro: 1750,
    ressonanciaBody: 120,
  },
};

function obterAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Gera um buffer de ruído rosa/marrom suave para fluxo de ar, escapamento, clima e impactos
function obterBufferRuido(ctx) {
  if (bufferRuidoCompartilhado && bufferRuidoCompartilhado.sampleRate === ctx.sampleRate) {
    return bufferRuidoCompartilhado;
  }

  const tamanho = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
  const dados = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < tamanho; i += 1) {
    const branco = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + branco * 0.099046;
    b1 = 0.963 * b1 + branco * 0.2965164;
    b2 = 0.57 * b2 + branco * 1.0526913;
    dados[i] = (b0 + b1 + b2 + branco * 0.1848) * 0.22;
  }

  bufferRuidoCompartilhado = buffer;
  return buffer;
}

// Curva de saturação analógica que simula a ressonância metálica do coletor e escapamento
function criarCurvaSaturacaoEscape(intensidade = 2.4) {
  const amostras = 1024;
  const curva = new Float32Array(amostras);
  const norm = Math.tanh(intensidade);
  for (let i = 0; i < amostras; i += 1) {
    const x = (i * 2) / amostras - 1;
    curva[i] = Math.tanh(x * intensidade) / norm;
  }
  return curva;
}

// Calcula a rotação normalizada (0..1) simulando uma caixa de 6 marchas
function calcularRpmComMarchas(velocidadeKmh, acelerando, noAr, nitroAtivo) {
  const vel = Math.max(0, velocidadeKmh);

  if (noAr && (acelerando || nitroAtivo)) {
    return nitroAtivo ? 0.98 : 0.9;
  }

  const limitesMarchas = [0, 34, 64, 95, 126, 156, 220];
  let marcha = 0;
  while (marcha < 5 && vel >= limitesMarchas[marcha + 1]) {
    marcha += 1;
  }

  const velMin = limitesMarchas[marcha];
  const velMax = limitesMarchas[marcha + 1];
  const progressoMarcha = Math.max(0, Math.min(1, (vel - velMin) / (velMax - velMin)));

  const pisoGiro = marcha === 0 ? 0.08 : 0.36;
  const tetoGiro = nitroAtivo ? 0.99 : 0.94;
  let rpm = pisoGiro + progressoMarcha * (tetoGiro - pisoGiro);

  if (acelerando || nitroAtivo) {
    rpm = Math.min(1, rpm + 0.06);
  }

  return Math.max(0.06, Math.min(1, rpm));
}

// Gera pipocos/estouros graves no escapamento ao tirar o pé do acelerador em alta
function dispararEstouroEscape(ctx, destino, agora) {
  const qtdPipocos = 1 + Math.floor(Math.random() * 2);

  for (let i = 0; i < qtdPipocos; i += 1) {
    const t0 = agora + i * (0.065 + Math.random() * 0.05);
    const dur = 0.075;

    const ruido = ctx.createBufferSource();
    ruido.buffer = obterBufferRuido(ctx);

    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(220 + Math.random() * 140, t0);
    filtro.Q.setValueAtTime(1.8, t0);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(0.24, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    ruido.connect(filtro);
    filtro.connect(gain);
    gain.connect(destino);

    ruido.start(t0, Math.random() * 1.2, dur + 0.02);
    ruido.stop(t0 + dur + 0.02);
  }
}

// =====================================================================
// INICIA O MOTOR SINTETIZADO + AMBIENTES (ECO, CACHOEIRA, CHUVA E NEVE)
// =====================================================================
export function iniciarMotorAudio(carro = null) {
  pararMotorAudio();
  const ctx = obterAudioContext();
  if (!ctx) return;

  const modeloId = carro?.modeloVisual || 'f40';
  const perfil = PERFIS_MOTOR[modeloId] || PERFIS_MOTOR.f40;
  const agora = ctx.currentTime;
  const freqIdle = perfil.freqIdle;
  const bufferRuido = obterBufferRuido(ctx);

  // 1. Camadas de combustão dos cilindros
  const oscCilindro1 = ctx.createOscillator();
  oscCilindro1.type = 'sawtooth';
  oscCilindro1.frequency.setValueAtTime(freqIdle, agora);

  const oscCilindro2 = ctx.createOscillator();
  oscCilindro2.type = 'triangle';
  oscCilindro2.frequency.setValueAtTime(freqIdle * perfil.multHarmonica, agora);

  const oscSubGrave = ctx.createOscillator();
  oscSubGrave.type = 'sine';
  oscSubGrave.frequency.setValueAtTime(freqIdle * 0.5, agora);

  const ganhoCil1 = ctx.createGain();
  ganhoCil1.gain.setValueAtTime(0.58, agora);

  const ganhoCil2 = ctx.createGain();
  ganhoCil2.gain.setValueAtTime(0.42, agora);

  const ganhoSub = ctx.createGain();
  ganhoSub.gain.setValueAtTime(0.75, agora);

  // 2. Modulador de pulso dos pistões
  const ganhoCombustao = ctx.createGain();
  ganhoCombustao.gain.setValueAtTime(0.68, agora);

  const oscPulso = ctx.createOscillator();
  oscPulso.type = 'sine';
  oscPulso.frequency.setValueAtTime(freqIdle * perfil.multPulso, agora);

  const ganhoModPulso = ctx.createGain();
  ganhoModPulso.gain.setValueAtTime(0.28, agora);

  oscPulso.connect(ganhoModPulso);
  ganhoModPulso.connect(ganhoCombustao.gain);

  // 3. Saturação e ressonância do sistema de escapamento
  const saturadorEscape = ctx.createWaveShaper();
  saturadorEscape.curve = criarCurvaSaturacaoEscape(2.3);
  saturadorEscape.oversample = '2x';

  const ressonadorBody = ctx.createBiquadFilter();
  ressonadorBody.type = 'peaking';
  ressonadorBody.frequency.setValueAtTime(perfil.ressonanciaBody, agora);
  ressonadorBody.Q.setValueAtTime(2.4, agora);
  ressonadorBody.gain.setValueAtTime(6.5, agora);

  const filtroEscape = ctx.createBiquadFilter();
  filtroEscape.type = 'lowpass';
  filtroEscape.frequency.setValueAtTime(290, agora);
  filtroEscape.Q.setValueAtTime(2.1, agora);

  // 4. Fluxo mecânico de ar (admissão + sopro do escapamento)
  const fonteAr = ctx.createBufferSource();
  fonteAr.buffer = bufferRuido;
  fonteAr.loop = true;

  const filtroAr = ctx.createBiquadFilter();
  filtroAr.type = 'bandpass';
  filtroAr.frequency.setValueAtTime(420, agora);
  filtroAr.Q.setValueAtTime(1.1, agora);

  const ganhoAr = ctx.createGain();
  ganhoAr.gain.setValueAtTime(0.035, agora);

  // 5. Assovio da turbina
  const oscTurbo = ctx.createOscillator();
  oscTurbo.type = 'sine';
  oscTurbo.frequency.setValueAtTime(1600, agora);

  const ganhoTurbo = ctx.createGain();
  ganhoTurbo.gain.setValueAtTime(0.0005, agora);

  // 6. Barramento do motor + Eco de Túnel/Caverna (Delay com realimentação)
  const busMotor = ctx.createGain();
  busMotor.gain.setValueAtTime(1.0, agora);

  const delayEcho = ctx.createDelay(1.0);
  delayEcho.delayTime.setValueAtTime(0.145, agora);

  const filtroEcho = ctx.createBiquadFilter();
  filtroEcho.type = 'lowpass';
  filtroEcho.frequency.setValueAtTime(1350, agora);

  const ganhoFeedbackEcho = ctx.createGain();
  ganhoFeedbackEcho.gain.setValueAtTime(0.42, agora);

  const ganhoWetEcho = ctx.createGain();
  ganhoWetEcho.gain.setValueAtTime(0.0001, agora);

  const ganhoMestre = ctx.createGain();
  ganhoMestre.gain.setValueAtTime(0.001, agora);
  ganhoMestre.gain.exponentialRampToValueAtTime(0.18, agora + 0.16);

  // 7. Camadas contínuas de Som Ambiente (Cachoeira, Chuva e Vento/Neve)
  const ganhoAmbienteMestre = ctx.createGain();
  ganhoAmbienteMestre.gain.setValueAtTime(0.001, agora);
  ganhoAmbienteMestre.gain.exponentialRampToValueAtTime(0.95, agora + 0.25);

  // 7a. Cachoeira (rugido grave + espuma)
  const fonteCachoeira = ctx.createBufferSource();
  fonteCachoeira.buffer = bufferRuido;
  fonteCachoeira.loop = true;

  const filtroCachoeira = ctx.createBiquadFilter();
  filtroCachoeira.type = 'lowpass';
  filtroCachoeira.frequency.setValueAtTime(920, agora);
  filtroCachoeira.Q.setValueAtTime(0.9, agora);

  const ganhoCachoeira = ctx.createGain();
  ganhoCachoeira.gain.setValueAtTime(0.0001, agora);

  // 7b. Chuva contínua
  const fonteChuva = ctx.createBufferSource();
  fonteChuva.buffer = bufferRuido;
  fonteChuva.loop = true;

  const filtroChuva = ctx.createBiquadFilter();
  filtroChuva.type = 'bandpass';
  filtroChuva.frequency.setValueAtTime(2200, agora);
  filtroChuva.Q.setValueAtTime(0.75, agora);

  const ganhoChuva = ctx.createGain();
  ganhoChuva.gain.setValueAtTime(0.0001, agora);

  // 7c. Vento ao ar livre / Ventania gelada de neve
  const fonteVento = ctx.createBufferSource();
  fonteVento.buffer = bufferRuido;
  fonteVento.loop = true;

  const filtroVento = ctx.createBiquadFilter();
  filtroVento.type = 'bandpass';
  filtroVento.frequency.setValueAtTime(420, agora);
  filtroVento.Q.setValueAtTime(2.6, agora);

  const ganhoVento = ctx.createGain();
  ganhoVento.gain.setValueAtTime(0.0001, agora);

  // Conexões do Motor + Eco
  oscCilindro1.connect(ganhoCil1);
  oscCilindro2.connect(ganhoCil2);
  oscSubGrave.connect(ganhoSub);

  ganhoCil1.connect(ganhoCombustao);
  ganhoCil2.connect(ganhoCombustao);
  ganhoSub.connect(ganhoCombustao);

  ganhoCombustao.connect(saturadorEscape);
  saturadorEscape.connect(ressonadorBody);
  ressonadorBody.connect(filtroEscape);
  filtroEscape.connect(busMotor);

  fonteAr.connect(filtroAr);
  filtroAr.connect(ganhoAr);
  ganhoAr.connect(busMotor);

  oscTurbo.connect(ganhoTurbo);
  ganhoTurbo.connect(busMotor);

  // Sinal direto (dry) + Sinal com eco de caverna/túnel (wet)
  busMotor.connect(ganhoMestre);
  busMotor.connect(delayEcho);
  delayEcho.connect(filtroEcho);
  filtroEcho.connect(ganhoFeedbackEcho);
  ganhoFeedbackEcho.connect(delayEcho);
  filtroEcho.connect(ganhoWetEcho);
  ganhoWetEcho.connect(ganhoMestre);

  ganhoMestre.connect(ctx.destination);

  // Conexões dos Sons Ambientes
  fonteCachoeira.connect(filtroCachoeira);
  filtroCachoeira.connect(ganhoCachoeira);
  ganhoCachoeira.connect(ganhoAmbienteMestre);

  fonteChuva.connect(filtroChuva);
  filtroChuva.connect(ganhoChuva);
  ganhoChuva.connect(ganhoAmbienteMestre);

  fonteVento.connect(filtroVento);
  filtroVento.connect(ganhoVento);
  ganhoVento.connect(ganhoAmbienteMestre);

  ganhoAmbienteMestre.connect(ctx.destination);

  // Inicia todos os osciladores e loops
  oscCilindro1.start(agora);
  oscCilindro2.start(agora);
  oscSubGrave.start(agora);
  oscPulso.start(agora);
  fonteAr.start(agora);
  oscTurbo.start(agora);
  fonteCachoeira.start(agora, 0.1);
  fonteChuva.start(agora, 0.7);
  fonteVento.start(agora, 1.4);

  estadoMotor = {
    perfil,
    oscCilindro1,
    oscCilindro2,
    oscSubGrave,
    oscPulso,
    ganhoModPulso,
    filtroEscape,
    filtroAr,
    ganhoAr,
    oscTurbo,
    ganhoTurbo,
    busMotor,
    delayEcho,
    ganhoWetEcho,
    ganhoMestre,
    ganhoAmbienteMestre,
    ganhoCachoeira,
    ganhoChuva,
    filtroVento,
    ganhoVento,
    fatorAmbienteCoberto: 0,
    estavaAcelerando: false,
    ultimoEstouroMs: 0,
  };
}

// =====================================================================
// ATUALIZA GIRO, MARCHAS, ECO DE TÚNEL/CAVERNA E AMBIENTES EM TEMPO REAL
// =====================================================================
export function atualizarMotorAudio({
  rpmNorm = 0.12,
  velocidadeKmh = 0,
  emMovimento = false,
  acelerando = false,
  nitroAtivo = false,
  noAr = false,
  capotado = false,
  semCombustivel = false,
  mudo = false,
  clima = 'limpo',
  fatorAmbienteCoberto = 0,
  proximidadeCachoeira = 0,
}) {
  if (!estadoMotor || !audioCtx) return;

  const agora = audioCtx.currentTime;
  const {
    perfil,
    oscCilindro1,
    oscCilindro2,
    oscSubGrave,
    oscPulso,
    ganhoModPulso,
    filtroEscape,
    filtroAr,
    ganhoAr,
    oscTurbo,
    ganhoTurbo,
    busMotor,
    ganhoWetEcho,
    ganhoMestre,
    ganhoAmbienteMestre,
    ganhoCachoeira,
    ganhoChuva,
    filtroVento,
    ganhoVento,
  } = estadoMotor;

  const cobertura = Math.max(0, Math.min(1, fatorAmbienteCoberto));
  estadoMotor.fatorAmbienteCoberto = cobertura;

  if (mudo) {
    ganhoMestre.gain.setTargetAtTime(0.0001, agora, 0.03);
    ganhoAmbienteMestre.gain.setTargetAtTime(0.0001, agora, 0.04);
    estadoMotor.estavaAcelerando = false;
    return;
  }

  // Atualiza Sons Ambientes (Cachoeira, Chuva, Vento de Neve e Brisa ao Ar Livre)
  ganhoAmbienteMestre.gain.setTargetAtTime(0.95, agora, 0.08);

  const proxAgua = Math.max(0, Math.min(1, proximidadeCachoeira));
  ganhoCachoeira.gain.setTargetAtTime(
    proxAgua > 0.01 ? 0.002 + Math.pow(proxAgua, 1.35) * 0.25 : 0.0001,
    agora,
    0.08
  );

  // Chuva e vento ficam mais abafados quando o carro entra em túnel ou caverna
  const fatorArLivre = 1 - cobertura * 0.82;
  const agoraMs = performance.now();

  if (clima === 'chuva') {
    ganhoChuva.gain.setTargetAtTime(0.11 * fatorArLivre, agora, 0.12);
    filtroVento.frequency.setTargetAtTime(340, agora, 0.15);
    ganhoVento.gain.setTargetAtTime(0.03 * fatorArLivre, agora, 0.15);
  } else if (clima === 'neve') {
    ganhoChuva.gain.setTargetAtTime(0.0001, agora, 0.12);
    // Uivo lento do vento gelado nas montanhas nevadas
    const freqVentoNeve = 360 + Math.sin(agoraMs * 0.0014) * 145 + Math.min(140, velocidadeKmh * 1.1);
    filtroVento.frequency.setTargetAtTime(freqVentoNeve, agora, 0.18);
    ganhoVento.gain.setTargetAtTime(0.14 * fatorArLivre, agora, 0.15);
  } else {
    // Tempo limpo: brisa suave ao ar livre proporcional à velocidade
    ganhoChuva.gain.setTargetAtTime(0.0001, agora, 0.12);
    const velNorm = Math.max(0, Math.min(1, velocidadeKmh / 150));
    filtroVento.frequency.setTargetAtTime(280 + velNorm * 320, agora, 0.15);
    ganhoVento.gain.setTargetAtTime((0.015 + velNorm * 0.055) * fatorArLivre, agora, 0.15);
  }

  // Eco acústico dentro de túneis e cavernas
  ganhoWetEcho.gain.setTargetAtTime(
    cobertura > 0.02 ? 0.001 + cobertura * 0.52 : 0.0001,
    agora,
    0.06
  );

  if (capotado) {
    ganhoMestre.gain.setTargetAtTime(0.0001, agora, 0.03);
    estadoMotor.estavaAcelerando = false;
    return;
  }

  const tracaoAtiva = !semCombustivel && (acelerando || nitroAtivo);
  const movendo = Boolean(emMovimento || velocidadeKmh > 3);

  // Estouro realista no escapamento ao aliviar o pé em alta velocidade (com eco na caverna!)
  if (
    estadoMotor.estavaAcelerando &&
    !tracaoAtiva &&
    velocidadeKmh > 46 &&
    agoraMs - estadoMotor.ultimoEstouroMs > 950
  ) {
    estadoMotor.ultimoEstouroMs = agoraMs;
    dispararEstouroEscape(audioCtx, busMotor, agora);
  }
  estadoMotor.estavaAcelerando = tracaoAtiva;

  const rpmMarcha = calcularRpmComMarchas(velocidadeKmh, acelerando, noAr, nitroAtivo);
  const rpmEfetivo = Math.max(rpmMarcha, Math.min(1, rpmNorm * 0.85));

  const tremorIdle = !movendo && !tracaoAtiva ? Math.sin(agoraMs * 0.017) * 1.4 : 0;

  const freqBase =
    perfil.freqIdle +
    rpmEfetivo * (perfil.freqMax - perfil.freqIdle) +
    (nitroAtivo ? 24 : 0) +
    tremorIdle;

  let corteFiltro = 290 + rpmEfetivo * 480;
  let volumeMestre = 0.14;
  let volumeAr = 0.03 + rpmEfetivo * 0.04;
  let volumeTurbo = 0.0005;
  const profundidadePulso = Math.max(0.06, 0.3 - rpmEfetivo * 0.22);

  if (tracaoAtiva) {
    corteFiltro = 620 + rpmEfetivo * perfil.aberturaFiltro + (nitroAtivo ? 750 : 0);
    volumeMestre = nitroAtivo ? 0.24 : 0.2;
    volumeAr = 0.07 + rpmEfetivo * 0.11 + (nitroAtivo ? 0.08 : 0);
    if (perfil.temTurbo || nitroAtivo) {
      volumeTurbo = nitroAtivo ? 0.032 : Math.max(0.001, (rpmEfetivo - 0.35) * 0.022);
    }
  } else if (movendo) {
    corteFiltro = 340 + rpmEfetivo * 520;
    volumeMestre = 0.155;
    volumeAr = 0.045 + rpmEfetivo * 0.05;
  }

  oscCilindro1.frequency.setTargetAtTime(freqBase, agora, 0.028);
  oscCilindro2.frequency.setTargetAtTime(freqBase * perfil.multHarmonica, agora, 0.028);
  oscSubGrave.frequency.setTargetAtTime(freqBase * 0.5, agora, 0.028);
  oscPulso.frequency.setTargetAtTime(freqBase * perfil.multPulso, agora, 0.028);

  ganhoModPulso.gain.setTargetAtTime(profundidadePulso, agora, 0.04);
  filtroEscape.frequency.setTargetAtTime(corteFiltro, agora, 0.035);

  filtroAr.frequency.setTargetAtTime(380 + rpmEfetivo * 1550, agora, 0.04);
  ganhoAr.gain.setTargetAtTime(volumeAr, agora, 0.04);

  oscTurbo.frequency.setTargetAtTime(
    1750 + rpmEfetivo * 3600 + (nitroAtivo ? 900 : 0),
    agora,
    0.05
  );
  ganhoTurbo.gain.setTargetAtTime(volumeTurbo, agora, 0.05);

  ganhoMestre.gain.setTargetAtTime(volumeMestre, agora, 0.03);
}

// =====================================================================
// ENCERRA O ÁUDIO DO MOTOR E AMBIENTES COM SEGURANÇA
// =====================================================================
export function pararMotorAudio() {
  if (!estadoMotor) return;

  const atual = estadoMotor;
  estadoMotor = null;

  try {
    if (audioCtx) {
      if (atual.ganhoMestre) atual.ganhoMestre.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      if (atual.ganhoAmbienteMestre) {
        atual.ganhoAmbienteMestre.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      }
    }
    atual.oscCilindro1.stop();
    atual.oscCilindro2.stop();
    atual.oscSubGrave.stop();
    atual.oscPulso.stop();
    atual.fonteAr.stop();
    atual.oscTurbo.stop();
    atual.fonteCachoeira.stop();
    atual.fonteChuva.stop();
    atual.fonteVento.stop();
  } catch {
    /* osciladores já finalizados */
  }
}

// =====================================================================
// EFEITOS SONOROS PONTUAIS (PEDRA, TRONCO, ÁGUA, NITRO, LARGADA, ETC.)
// =====================================================================
export function tocarEfeitoCorrida(tipo, ativado = true) {
  if (!ativado) return;
  const ctx = obterAudioContext();
  if (!ctx) return;

  const agora = ctx.currentTime;
  const emCavernaOuTunel = (estadoMotor?.fatorAmbienteCoberto || 0) > 0.15;

  // Envia o efeito para a saída principal e, se estiver em caverna/túnel, também para o eco!
  const conectarComEcoSeCoberto = (node) => {
    node.connect(ctx.destination);
    if (emCavernaOuTunel && estadoMotor?.delayEcho) {
      node.connect(estadoMotor.delayEcho);
    }
  };

  const tocarNota = (freq, inicio, duracao, onda = 'triangle', volume = 0.16, freqFim = null) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = onda;
    osc.frequency.setValueAtTime(freq, inicio);
    if (freqFim) {
      osc.frequency.exponentialRampToValueAtTime(freqFim, inicio + duracao);
    }

    gain.gain.setValueAtTime(0.001, inicio);
    gain.gain.exponentialRampToValueAtTime(volume, inicio + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);

    osc.connect(gain);
    conectarComEcoSeCoberto(gain);
    osc.start(inicio);
    osc.stop(inicio + duracao + 0.02);
  };

  const tocarRuidoFiltrado = (
    inicio,
    duracao,
    tipoFiltro,
    freqInicio,
    freqFim,
    q,
    volume
  ) => {
    const src = ctx.createBufferSource();
    src.buffer = obterBufferRuido(ctx);

    const filtro = ctx.createBiquadFilter();
    filtro.type = tipoFiltro;
    filtro.frequency.setValueAtTime(freqInicio, inicio);
    if (freqFim) {
      filtro.frequency.exponentialRampToValueAtTime(freqFim, inicio + duracao);
    }
    filtro.Q.setValueAtTime(q, inicio);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, inicio);
    gain.gain.exponentialRampToValueAtTime(volume, inicio + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);

    src.connect(filtro);
    filtro.connect(gain);
    conectarComEcoSeCoberto(gain);

    src.start(inicio, Math.random() * 1.4, duracao + 0.02);
    src.stop(inicio + duracao + 0.02);
  };

  switch (tipo) {
    case 'beep':
      tocarNota(440, agora, 0.16, 'sine', 0.18);
      break;

    case 'largada':
      tocarNota(880, agora, 0.36, 'triangle', 0.22);
      tocarNota(1108.73, agora + 0.04, 0.32, 'sine', 0.14);
      break;

    case 'combustivel':
      tocarNota(380, agora, 0.11, 'sine', 0.18, 560);
      tocarNota(560, agora + 0.1, 0.16, 'triangle', 0.2, 780);
      break;

    case 'item':
      tocarNota(587.33, agora, 0.12, 'triangle', 0.18);
      tocarNota(880, agora + 0.09, 0.22, 'sine', 0.2);
      break;

    case 'nitro':
      tocarRuidoFiltrado(agora, 0.65, 'bandpass', 900, 3200, 1.4, 0.32);
      tocarNota(260, agora, 0.55, 'sawtooth', 0.15, 980);
      break;

    case 'flip':
      tocarNota(523.25, agora, 0.1, 'triangle', 0.18);
      tocarNota(659.25, agora + 0.08, 0.1, 'triangle', 0.18);
      tocarNota(783.99, agora + 0.16, 0.18, 'triangle', 0.22);
      break;

    case 'pedra':
      // Estalo mineral seco + cascalho rolando sob os pneus
      tocarNota(145, agora, 0.14, 'sine', 0.28, 44);
      tocarRuidoFiltrado(agora, 0.16, 'bandpass', 1850, 720, 2.4, 0.38);
      tocarRuidoFiltrado(agora + 0.04, 0.14, 'bandpass', 2600, 1100, 3.0, 0.24);
      break;

    case 'pedra_rolar':
      // Atrito curto de pneus passando sobre rocha
      tocarRuidoFiltrado(agora, 0.12, 'bandpass', 1650, 880, 2.2, 0.22);
      break;

    case 'tronco':
      // Batida oca ressonante de madeira + estalo da casca
      tocarNota(215, agora, 0.16, 'triangle', 0.34, 92);
      tocarNota(135, agora + 0.02, 0.18, 'sine', 0.28, 58);
      tocarRuidoFiltrado(agora, 0.14, 'bandpass', 820, 340, 1.8, 0.28);
      break;

    case 'tronco_rolar':
      // Ressonância curta de madeira ao transpor o tronco
      tocarNota(190, agora, 0.11, 'triangle', 0.2, 95);
      break;

    case 'impacto':
      tocarNota(125, agora, 0.22, 'sine', 0.3, 36);
      tocarRuidoFiltrado(agora, 0.18, 'lowpass', 950, 180, 1.2, 0.32);
      break;

    case 'agua':
      // Respingo forte ao entrar na correnteza da queda d'água
      tocarRuidoFiltrado(agora, 0.36, 'bandpass', 650, 1650, 1.5, 0.32);
      tocarRuidoFiltrado(agora + 0.04, 0.32, 'lowpass', 480, 220, 0.9, 0.24);
      break;

    case 'capotar':
      tocarNota(145, agora, 0.34, 'sine', 0.35, 32);
      tocarRuidoFiltrado(agora, 0.38, 'bandpass', 1100, 210, 1.1, 0.42);
      break;

    case 'alerta':
      tocarNota(330, agora, 0.12, 'square', 0.14);
      tocarNota(260, agora + 0.14, 0.16, 'square', 0.14);
      break;

    case 'vitoria':
      tocarNota(523.25, agora, 0.14, 'triangle', 0.2);
      tocarNota(659.25, agora + 0.13, 0.14, 'triangle', 0.2);
      tocarNota(783.99, agora + 0.26, 0.14, 'triangle', 0.22);
      tocarNota(1046.5, agora + 0.4, 0.42, 'triangle', 0.25);
      break;

    default:
      break;
  }
}
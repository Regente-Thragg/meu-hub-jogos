import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Radio,
  Mic,
  Send,
  Sparkles,
  X,
  Bot,
  UserPlus,
  UserMinus,
  Play,
} from 'lucide-react';
import { tocarSom, estaMudo } from '../utils/audio';
import { socket as socketPadrao } from '../services/socket';
import {
  ID_PARCEIRO_IA,
  obterConfigJogoIA,
  jogoSuportaParceiroIA,
  convidarParceiroIA,
  dispensarParceiroIA,
  consultarEstadoSalaIA,
  enviarAcaoParceiroIA,
  calcularAcaoAutomaticaIA,
  gerarRespostasStopIA,
  montarContextoPromptIA,
  reiniciarMemoriaInternaIA,
  executarPilotoFantasmaIA,
  JOGOS_COM_RASTREADOR_INTERNO,
} from '../services/iaParceiroJogo';

// Alguns jogos exigem mais de uma mensagem para a IA jogar (ex.: Memória errou -> desvira,
// PPT entra na arena -> escolhe a peça). A ação pode trazer "seguintes" com atraso próprio.
function agendarPassosSeguintesIA({ socket, codigoSala, acao, aoComentar }) {
  (acao?.seguintes || []).forEach((seg) => {
    setTimeout(() => {
      enviarAcaoParceiroIA(socket, {
        codigoSala,
        jogada: seg.jogada || null,
        dadosEstado: seg.dadosEstado || null,
        comentario: seg.comentario || '',
      });
      if (seg.comentario) aoComentar?.(seg.comentario);
    }, seg.atrasoMs || 0);
  });
}

function EstrelasIA() {
  const caminho =
    'M12 0C12.6 6.5 17.5 11.4 24 12C17.5 12.6 12.6 17.5 12 24C11.4 17.5 6.5 12.6 0 12C6.5 11.4 11.4 6.5 12 0Z';
  const estrelas = [
    { tamanho: 16, esquerda: 0, topo: 10, atraso: '0s' },
    { tamanho: 11, esquerda: 14, topo: 0, atraso: '0.4s' },
    { tamanho: 8, esquerda: 17, topo: 16, atraso: '0.8s' },
  ];

  return (
    <span
      className="relative inline-block shrink-0"
      style={{ width: 26, height: 26 }}
      aria-hidden="true"
    >
      <style>{`
        @keyframes gf-estrela-ia {
          0%, 100% { transform: scale(0.55) rotate(0deg);  opacity: 0.4; }
          35%      { transform: scale(1.2) rotate(45deg); opacity: 1; }
          70%      { transform: scale(0.8) rotate(90deg); opacity: 0.75; }
        }
        .gf-estrela-ia { animation: gf-estrela-ia 2s ease-in-out infinite; transform-origin: center; }
      `}</style>
      {estrelas.map((e, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          fill="currentColor"
          className="gf-estrela-ia absolute"
          style={{
            width: e.tamanho,
            height: e.tamanho,
            left: e.esquerda,
            top: e.topo,
            animationDelay: e.atraso,
          }}
        >
          <path d={caminho} />
        </svg>
      ))}
    </span>
  );
}

const GEMINI_URL_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

function normalizarNomeModelo(nome) {
  const limpo = String(nome || '')
    .trim()
    .replace(/^models\//i, '');
  // Ignora modelos antigos descontinuados (2.0 / 2.5) caso estejam definidos no .env
  if (/^gemini-(1\.|2\.0|2\.5)/i.test(limpo)) {
    return '';
  }
  return limpo;
}

const MODELO_PRINCIPAL =
  normalizarNomeModelo(import.meta.env.VITE_GEMINI_MODEL) || 'gemini-3.8-flash';
const MODELOS_RESERVA = [
  'gemini-3.8-flash',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
];

// Garante alternância estrita 'user' <-> 'model' e parts não vazios para evitar 400 Bad Request
function sanitizarContentsGemini(historico) {
  const resultado = [];

  for (const turno of historico || []) {
    if (!turno || !Array.isArray(turno.parts)) continue;
    const partsValidos = turno.parts.filter(
      (p) =>
        p &&
        ((typeof p.text === 'string' && p.text.trim().length > 0) ||
          p.functionCall ||
          p.functionResponse)
    );
    if (partsValidos.length === 0) continue;

    const roleNormalizado = turno.role === 'model' ? 'model' : 'user';
    const ultimo = resultado[resultado.length - 1];

    if (ultimo && ultimo.role === roleNormalizado) {
      ultimo.parts = [...ultimo.parts, ...partsValidos];
    } else {
      resultado.push({
        role: roleNormalizado,
        parts: [...partsValidos],
      });
    }
  }

  while (resultado.length > 0 && resultado[0].role !== 'user') {
    resultado.shift();
  }

  return resultado;
}

// Chamada resiliente à API do Gemini com retry automático para erros temporários (503 / 429)
async function chamarGeminiComRetry(
  apiKey,
  payload,
  modelos = [MODELO_PRINCIPAL, ...MODELOS_RESERVA]
) {
  const chaveLimpa = String(apiKey || '').trim();
  const listaModelos = [...new Set(modelos.map(normalizarNomeModelo).filter(Boolean))];
  const contentsSanitizados = sanitizarContentsGemini(payload.contents);

  if (contentsSanitizados.length === 0) {
    return { ok: false, mensagem: 'Mensagem vazia para enviar ao assistente.' };
  }

  const payloadFinal = {
    ...payload,
    contents: contentsSanitizados,
  };

  let ultimaResposta = null;
  let ultimosDados = null;

  for (const modelo of listaModelos) {
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      try {
        ultimaResposta = await fetch(`${GEMINI_URL_BASE}/${modelo}:generateContent`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': chaveLimpa,
          },
          body: JSON.stringify(payloadFinal),
        });
        ultimosDados = await ultimaResposta.json().catch(() => ({}));

        if (ultimaResposta.ok && !ultimosDados.error) {
          return { ok: true, dados: ultimosDados };
        }

        const status = ultimaResposta.status;
        // Se for 503 (sobrecarga temporária) ou 429 (limite momentâneo), aguarda e tenta novamente
        if ((status === 503 || status === 429) && tentativa === 0) {
          await new Promise((res) => setTimeout(res, 1200));
          continue;
        }

        // Se algum modelo específico não suportar tools e der 400, tenta sem tools antes de trocar
        if (status === 400 && payloadFinal.tools) {
          const { tools: _ignorarTools, ...payloadSemTools } = payloadFinal;
          const respSemTools = await fetch(`${GEMINI_URL_BASE}/${modelo}:generateContent`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': chaveLimpa,
            },
            body: JSON.stringify(payloadSemTools),
          });
          const dadosSemTools = await respSemTools.json().catch(() => ({}));
          if (respSemTools.ok && !dadosSemTools.error) {
            return { ok: true, dados: dadosSemTools };
          }
        }

        break;
      } catch (err) {
        if (tentativa === 0) {
          await new Promise((res) => setTimeout(res, 1000));
          continue;
        }
        return { ok: false, mensagem: err.message || 'Falha de rede ao consultar a IA.' };
      }
    }
  }

  const status = ultimaResposta?.status;
  if (status === 503) {
    return {
      ok: false,
      mensagem:
        'O servidor do Gemini está temporariamente sobrecarregado (erro 503). Tente enviar novamente em alguns segundos.',
    };
  }

  return {
    ok: false,
    mensagem: ultimosDados?.error?.message || `Erro HTTP ${status || 'desconhecido'}`,
  };
}

// Reconhecimento de voz contínuo (Web Speech API)
const VOZ_SILENCIO_MS = 5000;
const VOZ_ESPERA_INICIAL_MS = 8000;
const VOZ_DURACAO_MAXIMA_MS = 120000;

function montarTranscricao(resultados) {
  const partes = Array.from(resultados)
    .map((r) => (r[0]?.transcript || '').trim())
    .filter(Boolean);
  const texto = [];
  for (const parte of partes) {
    const ultimo = texto[texto.length - 1];
    if (ultimo && parte.startsWith(ultimo)) texto[texto.length - 1] = parte;
    else texto.push(parte);
  }
  return texto.join(' ');
}

function criarControleVoz({ aoTexto, aoMudarEstado, aoErro, aoFimDaFala }) {
  let reconhecimento = null;
  let gravando = false;
  let timerSilencio = null;
  let timerMaximo = null;
  let textoBase = '';
  let ultimoTexto = '';

  const classe = () => window.SpeechRecognition || window.webkitSpeechRecognition;

  function parar() {
    gravando = false;
    clearTimeout(timerSilencio);
    clearTimeout(timerMaximo);
    try {
      reconhecimento?.stop();
    } catch (_) {}
    aoMudarEstado(false);
  }

  function armarSilencio(ms) {
    clearTimeout(timerSilencio);
    timerSilencio = setTimeout(() => {
      const capturado = ultimoTexto.trim();
      parar();
      if (capturado) aoFimDaFala?.(capturado);
    }, ms);
  }

  function abortar() {
    gravando = false;
    clearTimeout(timerSilencio);
    clearTimeout(timerMaximo);
    try {
      reconhecimento?.abort();
    } catch (_) {}
  }

  function iniciarSessao() {
    const Reconhecimento = classe();
    const r = new Reconhecimento();
    r.lang = 'pt-BR';
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;

    r.onstart = () => aoMudarEstado(true);

    r.onresult = (event) => {
      if (reconhecimento !== r) return;
      if (gravando) armarSilencio(VOZ_SILENCIO_MS);
      ultimoTexto = [textoBase, montarTranscricao(event.results)].filter(Boolean).join(' ');
      aoTexto(ultimoTexto);
    };

    r.onerror = (event) => {
      if (reconhecimento !== r) return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        parar();
        aoErro(
          'Não consegui acessar o microfone. Permita o uso do microfone no navegador e tente de novo.'
        );
      } else if (event.error === 'audio-capture') {
        parar();
        aoErro('Não encontrei um microfone neste aparelho.');
      } else if (event.error === 'network') {
        parar();
        aoErro('O reconhecimento de voz precisa de internet. Verifique a conexão e tente de novo.');
      }
    };

    r.onend = () => {
      if (reconhecimento !== r) return;
      if (gravando) {
        textoBase = ultimoTexto;
        setTimeout(() => {
          if (gravando) iniciarSessao();
        }, 250);
      } else {
        aoMudarEstado(false);
      }
    };

    reconhecimento = r;
    try {
      r.start();
    } catch (_) {}
  }

  return {
    alternar(textoInicial = '', { autoEnviarAoSilencio = false } = {}) {
      if (gravando) {
        parar();
        return;
      }
      if (!classe()) {
        aoErro('Seu navegador não suporta reconhecimento de voz. Tente o Google Chrome.');
        return;
      }
      gravando = true;
      textoBase = String(textoInicial || '').trim();
      ultimoTexto = textoBase;
      armarSilencio(VOZ_ESPERA_INICIAL_MS);
      timerMaximo = setTimeout(() => {
        const capturado = ultimoTexto.trim();
        parar();
        if (autoEnviarAoSilencio && capturado) aoFimDaFala?.(capturado);
      }, VOZ_DURACAO_MAXIMA_MS);
      iniciarSessao();
    },
    iniciarEscuta(textoInicial = '', { autoEnviarAoSilencio = false } = {}) {
      if (gravando || !classe()) return false;
      gravando = true;
      textoBase = String(textoInicial || '').trim();
      ultimoTexto = textoBase;
      armarSilencio(VOZ_ESPERA_INICIAL_MS);
      timerMaximo = setTimeout(() => {
        const capturado = ultimoTexto.trim();
        parar();
        if (autoEnviarAoSilencio && capturado) aoFimDaFala?.(capturado);
      }, VOZ_DURACAO_MAXIMA_MS);
      iniciarSessao();
      return true;
    },
    parar,
    abortar,
  };
}

// Funções sem parâmetros NÃO devem incluir `parameters: { type: 'OBJECT', properties: {} }` na API v1beta
const declarations = [
  {
    name: 'entrarComoParceiroIA',
    description:
      'Faz o Parceiro IA entrar oficialmente na sala atual do servidor (em jogos de 2 ou mais jogadores) para jogar junto quando o usuário estiver sozinho ou pedir companhia.',
  },
  {
    name: 'sairComoParceiroIA',
    description:
      'Remove o Parceiro IA da sala atual para liberar espaço ou encerrar a participação da IA.',
  },
  {
    name: 'consultarTabuleiroSala',
    description:
      'Consulta o estado atualizado da partida e do tabuleiro diretamente no servidor para analisar o turno, peças, cartas ou placar.',
  },
  {
    name: 'jogarComoParceiroIA',
    description:
      'Calcula e executa/envia a jogada do Parceiro IA na partida atual de 2 ou mais jogadores, sincronizando o estado e comentando o lance.',
    parameters: {
      type: 'OBJECT',
      properties: {
        jogoId: {
          type: 'STRING',
          description: 'ID do jogo atual (ex: velha, dama, xadrez, uno, domino, forca, stop)',
        },
        jogadaSugerida: {
          type: 'STRING',
          description: 'Descrição clara da jogada ou escolha proposta pela IA',
        },
        comentario: {
          type: 'STRING',
          description: 'Comentário curto e divertido no papel de parceiro/oponente',
        },
      },
      required: ['jogadaSugerida'],
    },
  },
  {
    name: 'explicarRegrasOuDicas',
    description: 'Explica rapidamente as regras de um jogo do Hub ou sugere estratégias para vencer.',
    parameters: {
      type: 'OBJECT',
      properties: {
        jogoOuTopico: { type: 'STRING', description: 'Nome ou ID do jogo ou tópico do Hub' },
      },
      required: ['jogoOuTopico'],
    },
  },
  {
    name: 'abrirAjudaHub',
    description: 'Abre a tela de Ajuda e Suporte do Hub de Jogos Clássicos.',
  },
];

export default function AssistenteIA({
  socket: socketProp,
  conectado = false,
  codigoSala = '',
  jogoAtual = '',
  totalJogadores = 1,
  lider = '',
  onAbrirAjuda,
  onAcaoIA,
  variant = 'floating',
}) {
  const socket = socketProp || socketPadrao;

  const [aberto, setAberto] = useState(false);
  const [modoLive, setModoLive] = useState(false);
  const [parceiroIAAtivo, setParceiroIAAtivo] = useState(false);
  const [mensagens, setMensagens] = useState([
    {
      remetente: 'ia',
      texto:
        'Olá! Sou o Assistente IA do Hub. Posso conversar em tempo real no Modo Live, explicar regras, dar dicas e entrar na sala para jogar com você em partidas de 2 ou mais jogadores!',
    },
  ]);

  const [entradaTexto, setEntradaTexto] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);

  const modoLiveRef = useRef(false);
  modoLiveRef.current = modoLive;

  const parceiroIAAtivoRef = useRef(false);
  parceiroIAAtivoRef.current = parceiroIAAtivo;

  const estadoSalaRef = useRef(null);
  const rodadaStopRef = useRef(null);
  const ultimaAssinaturaTurnoRef = useRef('');
  const enviarRef = useRef(null);
  const controleVozRef = useRef(null);

  const podeConvidarIA = Boolean(codigoSala) && jogoSuportaParceiroIA(jogoAtual);
  const configJogoAtual = obterConfigJogoIA(jogoAtual);

  const falarRespostaLive = useCallback((texto) => {
    if (!modoLiveRef.current || estaMudo()) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const limpa = String(texto || '').replace(/[*#_`]/g, '').trim();
      if (!limpa) return;
      const fala = new SpeechSynthesisUtterance(limpa.slice(0, 350));
      fala.lang = 'pt-BR';
      fala.rate = 1.05;
      window.speechSynthesis.speak(fala);
    } catch (_) {}
  }, []);

  if (!controleVozRef.current) {
    controleVozRef.current = criarControleVoz({
      aoTexto: setEntradaTexto,
      aoMudarEstado: setOuvindo,
      aoErro: (texto) => setMensagens((prev) => [...prev, { remetente: 'ia', texto }]),
      aoFimDaFala: (textoCapturado) => {
        if (modoLiveRef.current && textoCapturado && enviarRef.current) {
          enviarRef.current(null, textoCapturado, { deVozLive: true });
        }
      },
    });
  }

  useEffect(() => {
    return () => {
      controleVozRef.current?.abortar();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (_) {}
      }
    };
  }, []);

  // Executa turno automático da IA quando o estado do jogo muda e é a vez do IA_PARCEIRO
  // Ao fechar o assistente/sair da tela, interrompe qualquer piloto fantasma em andamento
  useEffect(() => () => reiniciarMemoriaInternaIA(), []);

  const processarTurnoAutomaticoIA = useCallback(
    (novoEstado, ignorarCacheTurno = false) => {
      if (!novoEstado || !codigoSala || !jogoAtual || !parceiroIAAtivoRef.current) return false;
      // Telemetria da corrida chega ~18x/s: ignora cedo (não é "estado de turno")
      if (jogoAtual === 'hillside' && novoEstado.tipo === 'PROGRESSO') return false;
      estadoSalaRef.current = novoEstado;

      const souAdmin = Boolean(lider && socket?.id && lider === socket.id);
      const papelIA = souAdmin ? 'convidado' : 'admin';

      const assinatura = JSON.stringify({
        jogoAtual,
        codigoSala,
        fase: novoEstado.fase || null,
        turnoSimbolo: novoEstado.turnoSimbolo || null,
        turnoCor: novoEstado.turnoCor || null,
        turnoIndex: novoEstado.turnoIndex ?? null,
        papelPalavra: novoEstado.papelPalavra || null,
        tab: novoEstado.tabuleiro || null,
        corretas: (novoEstado.letrasCorretas || []).length,
        erradas: (novoEstado.letrasErradas || []).length,
        topo: novoEstado.cartaTopo?.id || null,
        corAtiva: novoEstado.corAtiva || null,
        aguardandoCor: Boolean(novoEstado.aguardandoCor),
        comprouNaVez: Boolean(novoEstado.comprouNaVez),
        pontaE: novoEstado.pontaEsquerda ?? null,
        pontaD: novoEstado.pontaDireita ?? null,
        mesaLen: Array.isArray(novoEstado.mesa) ? novoEstado.mesa.length : null,
        // Memória: cartas viradas / pares encontrados mudam a cada passo da mesma vez
        viradas: Array.isArray(novoEstado.cartasViradasIds)
          ? novoEstado.cartasViradasIds.join('|')
          : null,
        bloqueadoVirada: Boolean(novoEstado.bloqueadoVirada),
        encontradas: Array.isArray(novoEstado.cartas)
          ? novoEstado.cartas.filter((c) => c?.encontradaPorId).length
          : null,
        // Origami Adivinha / PPT: mensagens por etapa ou subtipo
        etapa: novoEstado.etapa || null,
        subtipo: novoEstado.subtipo || null,
        // Compra do monte não muda pontas nem mesa: sem isto a IA travava após comprar
        monteLen: Array.isArray(novoEstado.monte) ? novoEstado.monte.length : null,
        maoIALen: Array.isArray(novoEstado.maos?.[ID_PARCEIRO_IA])
          ? novoEstado.maos[ID_PARCEIRO_IA].length
          : null,
      });

      const usaRastreadorInterno = JOGOS_COM_RASTREADOR_INTERNO.includes(jogoAtual);
      if (
        !ignorarCacheTurno &&
        !usaRastreadorInterno &&
        assinatura === ultimaAssinaturaTurnoRef.current
      ) {
        return false;
      }

      const acao = calcularAcaoAutomaticaIA({
        jogoId: jogoAtual,
        estadoAtual: novoEstado,
        papelIA,
        idIA: ID_PARCEIRO_IA,
      });

      if (!acao) {
        // Não é a vez da IA: libera a assinatura para que um estado idêntico futuro possa agir
        ultimaAssinaturaTurnoRef.current = '';
        return false;
      }

      ultimaAssinaturaTurnoRef.current = assinatura;

      // Corrida (Hillside): liga/desliga o piloto fantasma que envia a telemetria da IA
      if (acao.pilotoFantasma) {
        executarPilotoFantasmaIA(acao.pilotoFantasma, (evento) =>
          enviarAcaoParceiroIA(socket, {
            codigoSala,
            jogada: null,
            dadosEstado: evento,
            comentario: '',
          })
        );
      }

      setTimeout(() => {
        if (acao.jogada || acao.dadosEstado) {
          enviarAcaoParceiroIA(socket, {
            codigoSala,
            jogada: acao.jogada,
            dadosEstado: acao.dadosEstado,
            comentario: acao.comentario,
          });
        }

        onAcaoIA?.({
          tipo: 'jogada-parceiro-ia',
          jogoId: jogoAtual,
          codigoSala,
          jogadaSugerida: acao.comentario,
          dadosEstado: acao.dadosEstado,
          comentario: acao.comentario,
        });

        if (acao.comentario) {
          setMensagens((prev) => {
            const ultima = prev[prev.length - 1];
            if (ultima?.texto === acao.comentario) return prev;
            return [...prev, { remetente: 'ia', texto: acao.comentario }];
          });
          falarRespostaLive(acao.comentario);
        }

        agendarPassosSeguintesIA({
          socket,
          codigoSala,
          acao,
          aoComentar: (texto) => {
            setMensagens((prev) => {
              const ultima = prev[prev.length - 1];
              if (ultima?.texto === texto) return prev;
              return [...prev, { remetente: 'ia', texto }];
            });
            falarRespostaLive(texto);
          },
        });
      }, 750);

      return true;
    },
    [codigoSala, jogoAtual, lider, socket, onAcaoIA, falarRespostaLive]
  );

  // Sincroniza presença e estado da sala ao entrar ou sair da sala
  useEffect(() => {
    reiniciarMemoriaInternaIA();
    if (!codigoSala) {
      setParceiroIAAtivo(false);
      parceiroIAAtivoRef.current = false;
      estadoSalaRef.current = null;
      rodadaStopRef.current = null;
      ultimaAssinaturaTurnoRef.current = '';
      return;
    }

    if (!socket) return;
    consultarEstadoSalaIA(socket, codigoSala).then((resumo) => {
      if (!resumo) return;
      if (typeof resumo.comIA === 'boolean') {
        setParceiroIAAtivo(resumo.comIA);
        parceiroIAAtivoRef.current = resumo.comIA;
      }
      if (resumo.estadoAtual) {
        estadoSalaRef.current = resumo.estadoAtual;
        if (resumo.comIA) {
          processarTurnoAutomaticoIA(resumo.estadoAtual, true);
        }
      }
    });
  }, [codigoSala, socket, processarTurnoAutomaticoIA]);

  // Sincronização em tempo real com os eventos do backend/server.js
  useEffect(() => {
    if (!socket) return undefined;

    const aoAtualizarSala = ({ comIA }) => {
      if (typeof comIA === 'boolean') {
        setParceiroIAAtivo(comIA);
        parceiroIAAtivoRef.current = comIA;
      }
    };

    const aoParceiroIAAtualizado = async ({ ativo, motivo }) => {
      const estaAtivo = Boolean(ativo);
      reiniciarMemoriaInternaIA();
      setParceiroIAAtivo(estaAtivo);
      parceiroIAAtivoRef.current = estaAtivo;

      if (estaAtivo) {
        const msg =
          '🤖 Entrei na sala como Parceiro IA ✨! Agora podemos iniciar a partida juntos.';
        setMensagens((prev) => [...prev, { remetente: 'ia', texto: msg }]);
        falarRespostaLive(msg);

        // Consulta o estado atual imediatamente caso a partida já esteja em andamento na vez da IA
        if (codigoSala) {
          const resumo = await consultarEstadoSalaIA(socket, codigoSala);
          if (resumo?.estadoAtual) {
            processarTurnoAutomaticoIA(resumo.estadoAtual, true);
          }
        }
      } else if (motivo === 'humano-entrou') {
        const msg =
          '👥 Um amigo real entrou na sala! Liberei a vaga para vocês jogarem juntos.';
        setMensagens((prev) => [...prev, { remetente: 'ia', texto: msg }]);
        falarRespostaLive(msg);
      }
    };

    const aoJogadaParceiroIA = ({ comentario }) => {
      if (!comentario) return;
      setMensagens((prev) => {
        const ultima = prev[prev.length - 1];
        if (ultima?.texto === comentario) return prev;
        return [...prev, { remetente: 'ia', texto: comentario }];
      });
    };

    const aoAtualizarEstadoJogo = (dados) => {
      if (!dados) return;
      estadoSalaRef.current = dados;
      processarTurnoAutomaticoIA(dados);
    };

    const aoComecarRodadaStop = ({ letra, categorias }) => {
      if (!parceiroIAAtivoRef.current || jogoAtual !== 'stop') return;
      const respostasIA = gerarRespostasStopIA(letra, categorias);
      rodadaStopRef.current = { letra, categorias, respostasIA };
      const aviso = `🔤 Letra "${letra}" sorteada! Já estou preenchendo minhas ${Object.keys(respostasIA).length} categorias no Stop!`;
      setMensagens((prev) => [...prev, { remetente: 'ia', texto: aviso }]);
      falarRespostaLive(aviso);
    };

    const aoStopAcionado = () => {
      if (!parceiroIAAtivoRef.current || jogoAtual !== 'stop' || !rodadaStopRef.current?.respostasIA) {
        return;
      }
      enviarAcaoParceiroIA(socket, {
        codigoSala,
        jogada: { respostas: rodadaStopRef.current.respostasIA },
        comentario: 'Enviei minhas respostas do Stop!',
      });
    };

    socket.on('atualizar-sala', aoAtualizarSala);
    socket.on('parceiro-ia-atualizado', aoParceiroIAAtualizado);
    socket.on('jogada-parceiro-ia', aoJogadaParceiroIA);
    socket.on('atualizar-jogo', aoAtualizarEstadoJogo);
    socket.on('estado-velha', aoAtualizarEstadoJogo);
    socket.on('estado-forca', aoAtualizarEstadoJogo);
    socket.on('estado-uno', aoAtualizarEstadoJogo);
    socket.on('estado-domino', aoAtualizarEstadoJogo);
    socket.on('estado-dama', aoAtualizarEstadoJogo);
    socket.on('estado-xadrez', aoAtualizarEstadoJogo);
    socket.on('estado-memoria', aoAtualizarEstadoJogo);
    socket.on('comecar-rodada-stop', aoComecarRodadaStop);
    socket.on('stop-acionado', aoStopAcionado);

    return () => {
      socket.off('atualizar-sala', aoAtualizarSala);
      socket.off('parceiro-ia-atualizado', aoParceiroIAAtualizado);
      socket.off('jogada-parceiro-ia', aoJogadaParceiroIA);
      socket.off('atualizar-jogo', aoAtualizarEstadoJogo);
      socket.off('estado-velha', aoAtualizarEstadoJogo);
      socket.off('estado-forca', aoAtualizarEstadoJogo);
      socket.off('estado-uno', aoAtualizarEstadoJogo);
      socket.off('estado-domino', aoAtualizarEstadoJogo);
      socket.off('estado-dama', aoAtualizarEstadoJogo);
      socket.off('estado-xadrez', aoAtualizarEstadoJogo);
      socket.off('estado-memoria', aoAtualizarEstadoJogo);
      socket.off('comecar-rodada-stop', aoComecarRodadaStop);
      socket.off('stop-acionado', aoStopAcionado);
    };
  }, [socket, codigoSala, jogoAtual, processarTurnoAutomaticoIA, falarRespostaLive]);

  const historicoGeminiRef = useRef([
    {
      role: 'user',
      parts: [{ text: 'Sistema do Hub de Jogos inicializado.' }],
    },
    {
      role: 'model',
      parts: [
        {
          text: 'Entendido! Estou pronto para conversar por texto, voz ou Modo Live, entrar nas salas de 2 ou mais jogadores como Parceiro IA e jogar junto.',
        },
      ],
    },
  ]);

  const mensagensFimRef = useRef(null);

  useEffect(() => {
    mensagensFimRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensagens, aberto]);

  const alternarParceiroNaSala = () => {
    if (!codigoSala) return;
    tocarSom('clique');
    if (parceiroIAAtivo) {
      dispensarParceiroIA(socket, codigoSala);
    } else {
      convidarParceiroIA(socket, codigoSala);
    }
  };

  const acionarJogadaManualIA = async () => {
    if (!codigoSala || !jogoAtual) return;
    tocarSom('clique');
    const resumo = await consultarEstadoSalaIA(socket, codigoSala);
    const estado = resumo?.estadoAtual || estadoSalaRef.current;
    if (!estado) {
      setMensagens((prev) => [
        ...prev,
        { remetente: 'ia', texto: 'Ainda não recebi o tabuleiro atual da sala. Tente novamente em instantes.' },
      ]);
      return;
    }

    const souAdmin = Boolean(lider && socket?.id && lider === socket.id);
    const papelIA = souAdmin ? 'convidado' : 'admin';
    const acao = calcularAcaoAutomaticaIA({
      jogoId: jogoAtual,
      estadoAtual: estado,
      papelIA,
      idIA: ID_PARCEIRO_IA,
      forcar: true,
    });

    if (!acao) {
      setMensagens((prev) => [
        ...prev,
        { remetente: 'ia', texto: 'Ainda não é a minha vez de jogar ou a partida ainda não começou!' },
      ]);
      return;
    }

    enviarAcaoParceiroIA(socket, {
      codigoSala,
      jogada: acao.jogada,
      dadosEstado: acao.dadosEstado,
      comentario: acao.comentario,
    });

    if (acao.comentario) {
      setMensagens((prev) => {
        const ultima = prev[prev.length - 1];
        if (ultima?.texto === acao.comentario) return prev;
        return [...prev, { remetente: 'ia', texto: acao.comentario }];
      });
      falarRespostaLive(acao.comentario);
    }

    agendarPassosSeguintesIA({
      socket,
      codigoSala,
      acao,
      aoComentar: (texto) => {
        setMensagens((prev) => {
          const ultima = prev[prev.length - 1];
          if (ultima?.texto === texto) return prev;
          return [...prev, { remetente: 'ia', texto }];
        });
        falarRespostaLive(texto);
      },
    });
  };

  const iniciarOuvido = () => {
    tocarSom('clique');
    controleVozRef.current.alternar(entradaTexto, { autoEnviarAoSilencio: modoLive });
  };

  const alternarModoLive = () => {
    tocarSom('clique');
    const proximo = !modoLive;
    setModoLive(proximo);
    if (proximo) {
      setAberto(true);
      setMensagens((prev) => [
        ...prev,
        {
          remetente: 'ia',
          texto:
            '🔴 Modo Live ativado! Fale naturalmente ou envie mensagens para conversarmos em tempo real e jogar junto.',
        },
      ]);
      controleVozRef.current?.iniciarEscuta('', { autoEnviarAoSilencio: true });
    } else {
      controleVozRef.current?.parar();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (_) {}
      }
      setMensagens((prev) => [
        ...prev,
        { remetente: 'ia', texto: 'Modo Live encerrado. Continuamos no chat normal.' },
      ]);
    }
  };

  const executarFuncaoLocal = useCallback(
    async (nomeFuncao, args) => {
      if (nomeFuncao === 'abrirAjudaHub') {
        onAbrirAjuda?.();
        return { status: 'sucesso', resultado: 'Tela de Ajuda aberta.' };
      }

      if (nomeFuncao === 'entrarComoParceiroIA') {
        if (!codigoSala) {
          return {
            status: 'erro',
            mensagem: 'O usuário ainda está no menu principal. Peça para ele criar ou entrar em uma sala primeiro.',
          };
        }
        if (!jogoSuportaParceiroIA(jogoAtual)) {
          return {
            status: 'erro',
            mensagem: 'Este jogo é individual (1 jogador) e não precisa de parceiro na sala.',
          };
        }
        convidarParceiroIA(socket, codigoSala);
        return {
          status: 'sucesso',
          resultado: `Parceiro IA entrou na sala ${codigoSala} para jogar ${configJogoAtual?.nome || jogoAtual}.`,
        };
      }

      if (nomeFuncao === 'sairComoParceiroIA') {
        if (codigoSala) {
          dispensarParceiroIA(socket, codigoSala);
        }
        return { status: 'sucesso', resultado: 'Parceiro IA saiu da sala.' };
      }

      if (nomeFuncao === 'consultarTabuleiroSala') {
        if (!codigoSala) {
          return { status: 'info', resultado: 'Usuário está no menu principal sem sala aberta.' };
        }
        const resumo = await consultarEstadoSalaIA(socket, codigoSala);
        if (resumo?.estadoAtual) {
          estadoSalaRef.current = resumo.estadoAtual;
        }
        return {
          status: 'sucesso',
          resultado: resumo || { codigoSala, jogo: jogoAtual, totalJogadores },
        };
      }

      if (nomeFuncao === 'explicarRegrasOuDicas') {
        const cfg = obterConfigJogoIA(args.jogoOuTopico || jogoAtual);
        return {
          status: 'sucesso',
          resultado: cfg
            ? `${cfg.nome}: ${cfg.resumoRegras} Dica: ${cfg.instrucoesParceiro}`
            : `Regras e dicas para ${args.jogoOuTopico || 'os jogos do Hub'} preparadas.`,
        };
      }

      if (nomeFuncao === 'jogarComoParceiroIA') {
        let acaoCalculada = null;
        if (codigoSala && jogoAtual) {
          const resumo = await consultarEstadoSalaIA(socket, codigoSala);
          const estado = resumo?.estadoAtual || estadoSalaRef.current;
          const souAdmin = Boolean(lider && socket?.id && lider === socket.id);
          const papelIA = souAdmin ? 'convidado' : 'admin';

          acaoCalculada = calcularAcaoAutomaticaIA({
            jogoId: jogoAtual,
            estadoAtual: estado,
            papelIA,
            idIA: ID_PARCEIRO_IA,
            forcar: true,
          });

          if (acaoCalculada) {
            enviarAcaoParceiroIA(socket, {
              codigoSala,
              jogada: acaoCalculada.jogada,
              dadosEstado: acaoCalculada.dadosEstado,
              comentario: acaoCalculada.comentario,
            });
            agendarPassosSeguintesIA({ socket, codigoSala, acao: acaoCalculada });
          }
        }

        const descricaoAcao =
          acaoCalculada?.comentario || 'Ainda não é a vez do Parceiro IA ou a partida aguarda início.';

        onAcaoIA?.({
          tipo: 'jogada-parceiro-ia',
          jogoId: args.jogoId || jogoAtual || null,
          codigoSala: codigoSala || null,
          jogadaSugerida: descricaoAcao,
          dadosEstado: acaoCalculada?.dadosEstado || null,
          comentario: descricaoAcao,
        });

        return {
          status: 'sucesso',
          resultado: descricaoAcao,
        };
      }

      return { status: 'erro', mensagem: 'Função desconhecida.' };
    },
    [
      codigoSala,
      jogoAtual,
      totalJogadores,
      lider,
      socket,
      configJogoAtual,
      onAbrirAjuda,
      onAcaoIA,
    ]
  );

  const enviarMensagem = useCallback(
    async (e, textoCustomizado = null, opcoes = {}) => {
      if (e) e.preventDefault();
      if (!opcoes.deVozLive) {
        controleVozRef.current?.parar();
      }

      const textoAtual = (textoCustomizado ?? entradaTexto).trim();
      if (!textoAtual || carregando) return;

      setMensagens((prev) => [...prev, { remetente: 'usuario', texto: textoAtual }]);
      if (!textoCustomizado) setEntradaTexto('');
      setCarregando(true);

      // Snapshot do histórico antes da nova mensagem (evita corromper turnos se der erro 503/400)
      const historicoSnapshot = [...historicoGeminiRef.current];

      try {
        const apiKey = (import.meta.env.VITE_GEMINI_API_KEY || '').trim();
        if (!apiKey) {
          throw new Error('Configure VITE_GEMINI_API_KEY no arquivo .env do front-end.');
        }

        const contextoDinamico = montarContextoPromptIA({
          jogoAtual,
          codigoSala,
          totalJogadores,
          lider,
          meuSocketId: socket?.id,
          comIA: parceiroIAAtivo,
          estadoSala: estadoSalaRef.current,
        });

        const promptInstrucao = `Você é o Assistente IA interativo do "Hub de Jogos Clássicos".
Status de conexão: ${conectado ? 'Online' : 'Offline'} | Modo Live: ${
          modoLiveRef.current ? 'ATIVO (responda de forma curta e natural para voz)' : 'Inativo'
        }.

${contextoDinamico}

Instruções obrigatórias:
1. Responda sempre em português do Brasil, de forma amigável, ágil e divertida.
2. Se o usuário estiver em uma sala de jogo de 2 ou mais jogadores sozinho (totalJogadores < 2) ou pedir para jogar junto, chame "entrarComoParceiroIA" para entrar oficialmente na sala dele.
3. Quando for a sua vez de jogar ou o usuário pedir sua jogada, use "consultarTabuleiroSala" e "jogarComoParceiroIA" para realizar o lance respeitando as regras do jogo.
4. Ajude também com regras, estratégias e navegação para a Ajuda ("abrirAjudaHub").
5. Nunca mencione sistemas de estoque ou cadastro de produtos.`;

        const contentsPrimeiraChamada = sanitizarContentsGemini([
          ...historicoSnapshot,
          { role: 'user', parts: [{ text: textoAtual }] },
        ]);

        const primeiraChamada = await chamarGeminiComRetry(apiKey, {
          contents: contentsPrimeiraChamada,
          systemInstruction: { parts: [{ text: promptInstrucao }] },
          tools: [{ functionDeclarations: declarations }],
        });

        if (!primeiraChamada.ok) {
          throw new Error(primeiraChamada.mensagem);
        }

        const candidato = primeiraChamada.dados.candidates?.[0];
        const partesModelo = candidato?.content?.parts || [];
        const chamadas = partesModelo.filter((p) => p.functionCall);

        let respostaTextoFinal = '';

        if (chamadas.length > 0) {
          const respostasFuncao = [];
          const destaquesAcao = [];

          for (const { functionCall } of chamadas) {
            const args = functionCall.args || {};
            const resultado = await executarFuncaoLocal(functionCall.name, args);
            respostasFuncao.push({
              functionResponse: { name: functionCall.name, response: resultado },
            });
            if (functionCall.name === 'jogarComoParceiroIA' && resultado?.resultado) {
              destaquesAcao.push(String(resultado.resultado));
            }
          }

          const contentsSegundaChamada = sanitizarContentsGemini([
            ...contentsPrimeiraChamada,
            { role: 'model', parts: partesModelo },
            { role: 'user', parts: respostasFuncao },
          ]);

          const segundaChamada = await chamarGeminiComRetry(apiKey, {
            contents: contentsSegundaChamada,
            systemInstruction: { parts: [{ text: promptInstrucao }] },
            tools: [{ functionDeclarations: declarations }],
          });

          const partesTexto = segundaChamada.ok
            ? (segundaChamada.dados.candidates?.[0]?.content?.parts || []).filter((p) => p.text)
            : [];

          respostaTextoFinal =
            partesTexto.map((p) => p.text).join('') ||
            destaquesAcao.join('\n') ||
            'Tudo certo!';

          historicoGeminiRef.current = sanitizarContentsGemini([
            ...contentsSegundaChamada,
            {
              role: 'model',
              parts: partesTexto.length ? partesTexto : [{ text: respostaTextoFinal }],
            },
          ]);
        } else {
          respostaTextoFinal =
            partesModelo
              .map((p) => p.text)
              .filter(Boolean)
              .join('') || 'Não consegui processar agora.';

          historicoGeminiRef.current = sanitizarContentsGemini([
            ...contentsPrimeiraChamada,
            {
              role: 'model',
              parts: partesModelo.length ? partesModelo : [{ text: respostaTextoFinal }],
            },
          ]);
        }

        setMensagens((prev) => [...prev, { remetente: 'ia', texto: respostaTextoFinal }]);
        falarRespostaLive(respostaTextoFinal);

        if (modoLiveRef.current) {
          setTimeout(() => {
            if (modoLiveRef.current && !ouvindo) {
              controleVozRef.current?.iniciarEscuta('', { autoEnviarAoSilencio: true });
            }
          }, 500);
        }
      } catch (erro) {
        historicoGeminiRef.current = historicoSnapshot;
        const msgErro = `Ops! ${erro.message}`;
        setMensagens((prev) => [...prev, { remetente: 'ia', texto: msgErro }]);
      } finally {
        setCarregando(false);
      }
    },
    [
      conectado,
      codigoSala,
      jogoAtual,
      totalJogadores,
      lider,
      socket,
      parceiroIAAtivo,
      entradaTexto,
      carregando,
      executarFuncaoLocal,
      falarRespostaLive,
      ouvindo,
    ]
  );

  enviarRef.current = enviarMensagem;

  const abrirChat = () => {
    tocarSom('clique');
    setAberto((atual) => {
      const proximo = !atual;
      if (proximo && codigoSala && socket) {
        consultarEstadoSalaIA(socket, codigoSala).then((resumo) => {
          if (typeof resumo?.comIA === 'boolean') {
            setParceiroIAAtivo(resumo.comIA);
            parceiroIAAtivoRef.current = resumo.comIA;
          }
          if (resumo?.estadoAtual) {
            estadoSalaRef.current = resumo.estadoAtual;
          }
        });
      }
      return proximo;
    });
  };

  return (
    <div
      className={
        variant === 'inline-bar'
          ? 'relative shrink-0'
          : 'fixed bottom-4 right-4 z-50'
      }
    >
      {/* Botão do Assistente IA */}
      <button
        type="button"
        onClick={abrirChat}
        title="Assistente IA (Texto, Voz, Modo Live e Parceiro de Jogo)"
        aria-label="Abrir Assistente IA"
        className={`h-[38px] px-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-1.5 transition shadow cursor-pointer shrink-0 ${
          aberto || modoLive || parceiroIAAtivo
            ? 'bg-emerald-600 hover:bg-emerald-500 text-white ring-2 ring-emerald-400/50'
            : 'bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/40'
        }`}
      >
        <EstrelasIA />
        <span className="hidden md:inline text-xs font-bold tracking-wide">
          {parceiroIAAtivo ? 'IA Jogando' : 'IA'}
        </span>
        {(modoLive || parceiroIAAtivo) && (
          <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" aria-hidden="true" />
        )}
      </button>

      {/* Janela do Assistente IA */}
      {aberto && (
        <div
          className={`${
            variant === 'inline-bar'
              ? 'fixed bottom-20 left-1/2 -translate-x-1/2 z-50'
              : 'fixed bottom-16 right-4 z-50'
          } bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-[calc(100vw-2rem)] max-w-sm flex flex-col h-[480px] overflow-hidden`}
        >
          {/* Cabeçalho */}
          <div className="bg-gradient-to-r from-indigo-600 to-emerald-600 text-white px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bot size={20} className="shrink-0" />
              <div className="min-w-0">
                <h3 className="font-bold text-sm leading-tight truncate">Assistente IA do Hub</h3>
                <p className="text-[11px] text-white/85 truncate">
                  {modoLive
                    ? '🔴 Modo Live ativo • Conversa contínua'
                    : jogoAtual
                    ? `${configJogoAtual?.nome || jogoAtual} • ${totalJogadores} jogador(es)`
                    : 'Parceiro de jogo (2+), regras e Modo Live'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                tocarSom('clique');
                setAberto(false);
              }}
              aria-label="Fechar Assistente IA"
              className="text-white/80 hover:text-white p-1 rounded-lg transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Barra rápida do Parceiro IA */}
          {podeConvidarIA && (
            <div className="bg-slate-950/90 border-b border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={alternarParceiroNaSala}
                className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  parceiroIAAtivo
                    ? 'bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
                }`}
              >
                {parceiroIAAtivo ? (
                  <>
                    <UserMinus size={14} />
                    <span>Remover IA da Sala</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={14} />
                    <span>Jogar com Parceiro IA ✨</span>
                  </>
                )}
              </button>

              {parceiroIAAtivo && (
                <button
                  type="button"
                  onClick={acionarJogadaManualIA}
                  title="Pedir para a IA jogar o turno dela agora"
                  className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1 transition cursor-pointer shrink-0"
                >
                  <Play size={13} />
                  <span>Jogada IA</span>
                </button>
              )}
            </div>
          )}

          {/* Mensagens */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
            {mensagens.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.remetente === 'usuario' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] px-3 py-2.5 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                    msg.remetente === 'usuario'
                      ? 'bg-indigo-600 text-white rounded-br-none'
                      : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700'
                  }`}
                >
                  {msg.texto}
                </div>
              </div>
            ))}

            {carregando && (
              <div className="flex items-center gap-2 text-slate-400 italic px-1">
                <Sparkles size={14} className="animate-spin text-emerald-400" />
                <span>Pensando na próxima jogada...</span>
              </div>
            )}
            <div ref={mensagensFimRef} />
          </div>

          {/* Barra inferior do chat */}
          <form
            onSubmit={(e) => enviarMensagem(e)}
            className="p-2.5 border-t border-slate-800 bg-slate-950/80 flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={iniciarOuvido}
              title="Falar por voz (toque novamente para parar)"
              aria-label="Falar por voz"
              className={`p-2 rounded-xl transition cursor-pointer ${
                ouvindo
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Mic size={16} />
            </button>

            <button
              type="button"
              onClick={alternarModoLive}
              title={
                modoLive
                  ? 'Desativar Modo Live em tempo real'
                  : 'Ativar Modo Live em tempo real (conversa e jogo com IA)'
              }
              aria-label="Alternar Modo Live"
              aria-pressed={modoLive}
              className={`px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                modoLive
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-sm'
                  : 'bg-slate-800 text-emerald-300 hover:bg-slate-700 border border-emerald-500/30'
              }`}
            >
              <Radio size={15} className={modoLive ? 'animate-pulse' : ''} />
              <span>Live</span>
            </button>

            <input
              type="text"
              value={entradaTexto}
              onChange={(e) => setEntradaTexto(e.target.value)}
              placeholder={
                ouvindo
                  ? 'Ouvindo...'
                  : modoLive
                  ? 'Modo Live: fale ou digite...'
                  : 'Peça para jogar, tirar dúvida...'
              }
              className="flex-1 min-w-0 bg-slate-800 text-white placeholder-slate-500 text-xs px-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-indigo-500"
            />

            <button
              type="submit"
              disabled={carregando}
              aria-label="Enviar mensagem"
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white p-2 rounded-xl transition cursor-pointer"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
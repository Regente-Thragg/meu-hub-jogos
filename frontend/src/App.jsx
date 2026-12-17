import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { socket } from './services/socket';
import { JOGOS } from './games/catalogo';
import ToastContainer from './components/Toast';
import MenuJogos from './components/MenuJogos';
import Ajuda from './components/Ajuda';
import CentralComunicados from './components/CentralComunicados';
import AssistenteIA from './components/AssistenteIA';
import {
  iniciarTrilha,
  pararTrilha,
  tocarSom,
  alternarMudo,
  estaMudo,
} from './utils/audio';

// Sala atual guardada na aba, para retomar depois de recarregar ou reconectar
const CHAVE_SESSAO = 'hub:sala';
const CHAVE_VERSAO_VISTA = 'hub:ultima_versao_vista';
const VERSAO_ATUAL_HUB = 'v2.5';

const ehJogoSolo = (idJogo) => {
  if (!idJogo) return false;
  if (idJogo === 'quebra-cabeca') return true;
  const item = JOGOS.find((j) => j.id === idJogo);
  return Boolean(item?.solo);
};

const lerSessao = () => {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO));
  } catch {
    return null;
  }
};
const salvarSessao = (dados) => {
  try {
    sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(dados));
  } catch {
    /* ignora */
  }
};
const limparSessao = () => {
  try {
    sessionStorage.removeItem(CHAVE_SESSAO);
  } catch {
    /* ignora */
  }
};

export default function App() {
  const [conectado, setConectado] = useState(socket.connected);
  const [codigoSala, setCodigoSala] = useState('');
  const [inputSala, setInputSala] = useState('');
  const [emJogo, setEmJogo] = useState(false);
  const [ajudaAberta, setAjudaAberta] = useState(false);
  const [comunicadosAbertos, setComunicadosAbertos] = useState(false);
  const [temNovidadeNaoLida, setTemNovidadeNaoLida] = useState(() => {
    try {
      return localStorage.getItem(CHAVE_VERSAO_VISTA) !== VERSAO_ATUAL_HUB;
    } catch {
      return true;
    }
  });
  const [jogoAtual, setJogoAtual] = useState(''); // id do jogo (veja src/games/catalogo.js)
  const [modoSoloAtivo, setModoSoloAtivo] = useState(false);
  const [totalJogadores, setTotalJogadores] = useState(1);
  const [lider, setLider] = useState('');
  const [toasts, setToasts] = useState([]);
  const [mudo, setMudo] = useState(() => estaMudo());
  // Se havia uma sala guardada, mostra "Reconectando..." em vez do menu até o servidor responder
  const [reconectando, setReconectando] = useState(() => !!lerSessao());

  // Guarda o total anterior para saber se alguém entrou ou saiu
  const totalRef = useRef(1);

  const removerToast = useCallback((id) => {
    setToasts((atual) => atual.filter((t) => t.id !== id));
  }, []);

  // tipo: 'sucesso' | 'erro' | 'info'
  const notificar = useCallback(
    (mensagem, tipo = 'info') => {
      const id = Date.now() + Math.random();
      setToasts((atual) => [...atual, { id, mensagem, tipo }]);
      setTimeout(() => removerToast(id), 4000);
    },
    [removerToast]
  );

  // Sincroniza estado de áudio e controla a trilha do lobby quando fora de partida
  useEffect(() => {
    setMudo(estaMudo());
    if (!emJogo && !reconectando) {
      iniciarTrilha('default');
      return () => pararTrilha();
    }
    return undefined;
  }, [emJogo, reconectando]);

  const handleAlternarSomMenu = () => {
    const novoMudo = alternarMudo();
    setMudo(novoMudo);
    if (!novoMudo) {
      iniciarTrilha('default');
      tocarSom('clique');
    }
  };

  const abrirComunicados = () => {
    tocarSom('clique');
    setComunicadosAbertos(true);
    setTemNovidadeNaoLida(false);
    try {
      localStorage.setItem(CHAVE_VERSAO_VISTA, VERSAO_ATUAL_HUB);
    } catch {
      /* ignora */
    }
  };

  useEffect(() => {
    // Se existe uma sala guardada, pede ao servidor para devolver a vaga
    const tentarRetomarSessao = () => {
      const sessao = lerSessao();
      if (sessao?.codigoSala) {
        socket.emit('reconectar-sala', { codigoSala: sessao.codigoSala });
      }
    };

    const aoConectar = () => {
      setConectado(true);
      tentarRetomarSessao(); // roda na primeira conexão (página recarregada) e em cada reconexão
    };
    const aoDesconectar = () => setConectado(false);
    socket.on('connect', aoConectar);
    socket.on('disconnect', aoDesconectar);
    // O socket pode ter conectado ANTES deste efeito rodar; sincroniza o estado atual
    setConectado(socket.connected);
    if (socket.connected) tentarRetomarSessao();

    // Admin: sala criada
    socket.on('sala-criada', ({ codigoSala, lider, totalJogadores, jogo }) => {
      const total = totalJogadores ?? 1;
      totalRef.current = total;
      setAjudaAberta(false);
      setComunicadosAbertos(false);
      setModoSoloAtivo(false);
      setCodigoSala(codigoSala);
      setLider(lider);
      setTotalJogadores(total);
      if (jogo) setJogoAtual(jogo);
      salvarSessao({ codigoSala, jogo });
      setEmJogo(true);
      tocarSom('entrada');
      notificar(`Sala ${codigoSala} criada! Compartilhe o código.`, 'sucesso');
    });

    // Participante: servidor confirmou a entrada
    socket.on('sala-entrada', ({ codigoSala, lider, totalJogadores, jogo }) => {
      totalRef.current = totalJogadores;
      setAjudaAberta(false);
      setComunicadosAbertos(false);
      setModoSoloAtivo(false);
      setCodigoSala(codigoSala);
      setLider(lider);
      setTotalJogadores(totalJogadores);
      if (jogo) setJogoAtual(jogo);
      salvarSessao({ codigoSala, jogo });
      setEmJogo(true);
      tocarSom('entrada');
      notificar('Você entrou na sala!', 'sucesso');
    });

    // Voltou para a mesma vaga (recarregou a página ou a conexão caiu e voltou)
    socket.on('sala-reconectada', ({ codigoSala, lider, totalJogadores, jogo }) => {
      totalRef.current = totalJogadores;
      setAjudaAberta(false);
      setComunicadosAbertos(false);
      setModoSoloAtivo(false);
      setCodigoSala(codigoSala);
      setLider(lider);
      setTotalJogadores(totalJogadores);
      if (jogo) setJogoAtual(jogo);
      salvarSessao({ codigoSala, jogo });
      setEmJogo(true);
      setReconectando(false);
      tocarSom('entrada');
      notificar('Reconectado à sala!', 'sucesso');
    });

    // A vaga já foi liberada (ou a sala não existe mais)
    socket.on('sessao-expirada', () => {
      limparSessao();
      setReconectando(false);
      setEmJogo(false);
      setModoSoloAtivo(false);
      setCodigoSala('');
      setLider('');
      setJogoAtual('');
      setTotalJogadores(1);
      totalRef.current = 1;
      tocarSom('alerta');
      notificar('Sua sala não existe mais ou a vaga expirou. Entre novamente.', 'info');
    });

    // Contagem e líder atualizados (para todos na sala)
    socket.on('atualizar-sala', ({ totalJogadores, lider }) => {
      if (totalJogadores !== undefined) {
        if (totalJogadores > totalRef.current) {
          notificar('Novo participante entrou na sala!', 'sucesso');
        }
        if (totalJogadores < totalRef.current) {
          notificar('Um participante saiu da sala.', 'info');
        }
        totalRef.current = totalJogadores;
        setTotalJogadores(totalJogadores);
      }
      if (lider) setLider(lider);
    });

    socket.on('mudar-lideranca', ({ novoLider }) => {
      setLider(novoLider);
      tocarSom('troca-papel');
      notificar('Os papéis foram invertidos!', 'info');
    });

    socket.on('sala-encerrada', () => {
      limparSessao();
      setEmJogo(false);
      setModoSoloAtivo(false);
      setCodigoSala('');
      setLider('');
      setJogoAtual('');
      totalRef.current = 1;
      tocarSom('alerta');
      notificar('O admin saiu e a sala foi encerrada.', 'info');
    });

    socket.on('erro', ({ mensagem }) => {
      tocarSom('erro');
      notificar(mensagem, 'erro');
    });

    return () => {
      socket.off('connect', aoConectar);
      socket.off('disconnect', aoDesconectar);
      socket.off('sala-criada');
      socket.off('sala-entrada');
      socket.off('sala-reconectada');
      socket.off('sessao-expirada');
      socket.off('atualizar-sala');
      socket.off('mudar-lideranca');
      socket.off('sala-encerrada');
      socket.off('erro');
    };
  }, [notificar]);

  const criarSala = (idJogo) => {
    tocarSom('clique');
    if (ehJogoSolo(idJogo)) {
      limparSessao();
      setAjudaAberta(false);
      setComunicadosAbertos(false);
      setModoSoloAtivo(true);
      setCodigoSala('');
      setLider('');
      setTotalJogadores(1);
      totalRef.current = 1;
      setJogoAtual(idJogo);
      setEmJogo(true);
      return;
    }

    const codigo = Math.random().toString(36).substring(2, 6).toUpperCase();
    socket.emit('criar-sala', { codigoSala: codigo, jogo: idJogo });
  };

  const entrarSala = (e) => {
    e.preventDefault();
    if (!inputSala.trim()) return;
    tocarSom('clique');
    // Só emite; o jogo abre quando o servidor responder 'sala-entrada'
    socket.emit('entrar-sala', inputSala.trim().toUpperCase());
  };

  const voltarHome = () => {
    tocarSom('clique');
    if (!modoSoloAtivo) {
      socket.emit('sair-sala');
    }
    limparSessao();
    setEmJogo(false);
    setAjudaAberta(false);
    setComunicadosAbertos(false);
    setModoSoloAtivo(false);
    setCodigoSala('');
    setLider('');
    setJogoAtual('');
    setTotalJogadores(1);
    totalRef.current = 1;
  };

  // Desiste de retomar a sala e volta ao menu
  const cancelarReconexao = () => {
    tocarSom('clique');
    limparSessao();
    setReconectando(false);
  };

  const JogoAtual = JOGOS.find((j) => j.id === jogoAtual)?.Componente;

  // Novidades e Áudio: agora são entregues ao MenuJogos, que os mostra ao lado do status "Conectado"
  const acoesTopo = (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={abrirComunicados}
        title="Novidades e atualizações do Hub"
        aria-label="Novidades e atualizações do Hub"
        className="relative flex items-center gap-1.5 bg-slate-800/95 hover:bg-slate-700 border border-slate-700 hover:border-emerald-500/50 px-2.5 xl:px-3 py-1.5 rounded-full text-xs text-slate-200 shadow-lg backdrop-blur-sm transition cursor-pointer"
      >
        <Sparkles size={16} className="text-amber-400" />
        <span className="hidden xl:inline">Novidades</span>
        {temNovidadeNaoLida && (
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        )}
      </button>

      <button
        type="button"
        onClick={handleAlternarSomMenu}
        title={mudo ? 'Ativar trilha e efeitos sonoros' : 'Silenciar som do hub'}
        aria-label={mudo ? 'Ativar trilha e efeitos sonoros' : 'Silenciar som do hub'}
        className="flex items-center gap-1.5 bg-slate-800/95 hover:bg-slate-700 border border-slate-700 px-2.5 xl:px-3 py-1.5 rounded-full text-xs text-slate-300 shadow-lg backdrop-blur-sm transition cursor-pointer"
      >
        {mudo ? (
          <VolumeX size={16} className="text-rose-400" />
        ) : (
          <Volume2 size={16} className="text-emerald-400" />
        )}
        <span className="hidden xl:inline">{mudo ? 'Mudo' : 'Som'}</span>
      </button>
    </div>
  );

  if (reconectando) {
    return (
      <>
        <ToastContainer toasts={toasts} remover={removerToast} />
        <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center gap-4 p-4">
          <div className="w-14 h-14 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-lg text-emerald-300">Reconectando à sua sala...</p>
          <button
            type="button"
            onClick={cancelarReconexao}
            className="text-sm text-slate-400 hover:text-white underline cursor-pointer"
          >
            Cancelar e voltar ao menu
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <ToastContainer toasts={toasts} remover={removerToast} />

      {/* Faixa de aviso quando a conexão cai no meio de uma partida multiplayer */}
      {emJogo && !modoSoloAtivo && !conectado && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-amber-500 text-slate-900 font-semibold text-sm px-4 py-2 rounded-full shadow-lg animate-pulse">
          Conexão perdida. Reconectando...
        </div>
      )}

      {emJogo && JogoAtual ? (
        <>
          {modoSoloAtivo ? (
            <JogoAtual voltarHome={voltarHome} />
          ) : (
            <JogoAtual
              socket={socket}
              codigoSala={codigoSala}
              voltarHome={voltarHome}
              totalJogadores={totalJogadores}
              lider={lider}
            />
          )}
          <AssistenteIA
            variant="floating"
            conectado={conectado}
            codigoSala={codigoSala}
            jogoAtual={jogoAtual}
            totalJogadores={modoSoloAtivo ? 1 : totalJogadores}
            lider={lider}
            onAbrirAjuda={() => {
              voltarHome();
              setAjudaAberta(true);
            }}
          />
        </>
      ) : ajudaAberta ? (
        <Ajuda aoVoltar={() => setAjudaAberta(false)} />
      ) : (
        <MenuJogos
          conectado={conectado}
          aoCriarSala={criarSala}
          inputSala={inputSala}
          setInputSala={setInputSala}
          aoEntrarSala={entrarSala}
          aoAbrirAjuda={() => setAjudaAberta(true)}
          acoesTopo={acoesTopo}
          acaoAssistenteIA={
            <AssistenteIA
              variant="inline-bar"
              conectado={conectado}
              codigoSala={codigoSala}
              jogoAtual={jogoAtual}
              totalJogadores={totalJogadores}
              lider={lider}
              onAbrirAjuda={() => setAjudaAberta(true)}
            />
          }
        />
      )}

      {/* Gaveta lateral com o histórico completo de atualizações do Hub */}
      <CentralComunicados
        aberto={comunicadosAbertos}
        onFechar={() => setComunicadosAbertos(false)}
      />
    </>
  );
}
import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  Gamepad2,
  Volume2,
  Wrench,
  ShieldCheck,
  Bot,
} from 'lucide-react';
import { tocarSom } from '../utils/audio';

const ATUALIZACOES_HUB = [
  {
    id: 'v2.10',
    versao: 'v2.10',
    categoria: 'jogos',
    tag: 'Motores de IA',
    data: 'Atualização Atual',
    titulo: '🧠 Novos Motores de IA: Damas, Xadrez e Summit Rush Racing',
    texto:
      'Adicionados três módulos dedicados de motor de IA em frontend/src/services/ — iaMotorDama.js (Damas), iaMotorXadrez.js (Xadrez) e iaMotorHillside.js (Summit Rush Racing) — trabalhando junto ao iaParceiroJogo.js para dar suporte especializado ao Parceiro IA nessas partidas.',
  },
  {
    id: 'v2.9',
    versao: 'v2.9',
    categoria: 'jogos',
    tag: 'Parceiro IA Multiplayer',
    data: 'IA nas Salas',
    titulo: '✨ Parceiro IA nas Salas (2+ Jogadores) & Estabilidade Gemini',
    texto:
      'Integração do serviço iaParceiroJogo.js com o servidor (IA_PARCEIRO) para destravar e jogar partidas reais com você — incluindo UNO (Coringa, +4 e aviso de UNO automáticos), Batalha Naval, Stop!, Jogo da Minhoca, Dominó, Jogo da Velha, Forca e Pedra, Papel e Tesoura, com liberação automática da vaga quando um amigo real entra. Também atualizamos os modelos do Gemini (gemini-3.8-flash / gemini-flash-latest / gemini-flash-lite-latest) com retry para erros 503/429 e sanitização do histórico.',
  },
  {
    id: 'v2.8',
    versao: 'v2.8',
    categoria: 'sistema',
    tag: 'Inteligência Artificial',
    data: 'Assistente & Voz',
    titulo: '🤖 Assistente IA do Hub, Ditado por Voz e Modo Live',
    texto:
      'Estreia do AssistenteIA.jsx conectado ao Google Gemini, posicionado ao lado direito de "Entrar" na barra inferior e flutuante nas partidas. Traz conversa por texto, ditado contínuo por voz (Web Speech API), Modo Live com respostas em voz alta (respeitando o botão Som/Mudo), explicação de regras e atalhos automáticos via Function Calling.',
  },
  {
    id: 'v2.7',
    versao: 'v2.7',
    categoria: 'jogos',
    tag: 'Novo Jogo Solo',
    data: 'Grand Finale',
    titulo: '🦆 Revoada Retrô (17º Jogo) & Caçador Animado 16-bit',
    texto:
      'Estreia do clássico de tiro ao alvo Revoada Retrô (1 jogador) com 10 níveis progressivos, 5 cenários climáticos dinâmicos, caçador 16-bit animado com mira de 180° responsiva para mouse, trackpad e toque, patos dourados, recorde salvo no navegador e efeitos sonoros exclusivos.',
  },
  {
    id: 'v2.6',
    versao: 'v2.6',
    categoria: 'sistema',
    tag: 'Interface & Acesso Rápido',
    data: 'Melhoria de Navegação',
    titulo: '⌨️ Barra Fixa de Código de Sala no Rodapé',
    texto:
      'O campo "Já tem um código?" agora permanece fixo na parte inferior da tela inicial enquanto você navega pelo catálogo, permitindo entrar rapidamente na sala de um amigo sem precisar rolar até o final da página.',
  },
  {
    id: 'v2.5',
    versao: 'v2.5',
    categoria: 'jogos',
    tag: 'Novo Jogo & Áudio',
    data: 'Atualização Recente',
    titulo: '🏔️ Summit Rush Racing (16º Jogo) & Motor de Áudio Procedural',
    texto:
      'Estreia do Summit Rush Racing (1 a 4 jogadores) com 4 veículos exclusivos, pistas procedurais, obstáculos físicos (pedras, troncos e cachoeiras), cavernas subterrâneas, manobras aéreas, Nitro (N2O) e motor de áudio procedural próprio sem dependências externas.',
  },
  {
    id: 'v2.4',
    versao: 'v2.4',
    categoria: 'sistema',
    tag: 'Interface & Suporte',
    data: 'Melhoria de Navegação',
    titulo: '🔍 Busca por Nome, Tela de Ajuda e Central de Atualizações',
    texto:
      'Adicionado o campo "Filtrar por Nome" no catálogo (com busca inteligente que ignora acentos e maiúsculas), o botão e página de Ajuda com perguntas frequentes (FAQ) e canais de suporte, além desta Central de Atualizações.',
  },
  {
    id: 'v2.3',
    versao: 'v2.3',
    categoria: 'sistema',
    tag: 'Áudio & Efeitos',
    data: 'Motor Sonoro Global',
    titulo: '🔊 Sistema de Efeitos Sonoros, Especiais e Controle de Mudo',
    texto:
      'Implementação do sintetizador nativo via Web Audio API com zero dependências externas: efeitos sonoros e especiais em todos os jogos (escala musical nos cards, combos de acerto, alertas de tempo, inversão de papéis, fanfarras de vitória/derrota) e botão global Som/Mudo salvo no navegador.',
  },
  {
    id: 'v2.2',
    versao: 'v2.2',
    categoria: 'jogos',
    tag: 'Novos Jogos & Solo',
    data: 'Expansão de Modos',
    titulo: '🚢 Batalha Naval, Pedra, Papel e Tesoura e Quebra-Cabeça',
    texto:
      'Inclusão de Batalha Naval (2 jogadores), Pedra, Papel e Tesoura (1 a 3 jogadores) e Quebra-Cabeça (1 jogador), inaugurando o suporte nativo a partidas solo instantâneas sem precisar criar sala multiplayer.',
  },
  {
    id: 'v2.1',
    versao: 'v2.1',
    categoria: 'jogos',
    tag: 'Novos Jogos',
    data: 'Arena & Cartas',
    titulo: '🃏 UNO Oficial, Jogo da Minhoca e Jogo da Memória',
    texto:
      'Chegada do UNO Oficial (2 a 10 jogadores com cartas especiais), Jogo da Minhoca (arena para 2 a 8 jogadores com 16 frutas) e Jogo da Memória (2 a 4 jogadores com classificação em tempo real).',
  },
  {
    id: 'v2.0',
    versao: 'v2.0',
    categoria: 'jogos',
    tag: 'Salas em Massa',
    data: 'Até 30 Jogadores',
    titulo: '🧩 Dominó Tradicional, Caça-Palavras e Palavras Cruzadas',
    texto:
      'Lançamento do Dominó Tradicional (2 a 4 jogadores) e dos desafios de Caça-Palavras e Palavras Cruzadas com geração automática de tabuleiros e suporte ampliado para até 30 jogadores simultâneos na mesma sala.',
  },
  {
    id: 'v1.5',
    versao: 'v1.5',
    categoria: 'jogos',
    tag: 'Tabuleiros & Correções',
    data: 'Clássicos de Estratégia',
    titulo: '♟️ Damas, Xadrez (Regra Brasileira) e Jogo da Forca',
    texto:
      'Adição de Damas e Xadrez seguindo a Regra Brasileira (com promoção de peças e detecção de xeque-mate), Jogo da Forca e melhorias na sincronização de turnos e inversão de papéis entre Admin e Convidado.',
  },
  {
    id: 'v1.2',
    versao: 'v1.2',
    categoria: 'sistema',
    tag: 'Estabilidade',
    data: 'Infraestrutura',
    titulo: '🔄 Reconexão Automática de Sala e Notificações em Tempo Real',
    texto:
      'Implementação da recuperação automática de vaga ao recarregar a página ou oscilar a conexão, sistema de notificações Toast para entrada/saída de participantes e encerramento seguro de salas.',
  },
  {
    id: 'v1.0',
    versao: 'v1.0',
    categoria: 'jogos',
    tag: 'Lançamento',
    data: 'Versão Inicial',
    titulo: '🎮 Estreia do Hub: Origami Adivinha, Stop! e Jogo da Velha',
    texto:
      'Lançamento oficial do Hub de Jogos Clássicos com salas multiplayer em tempo real via código e os três primeiros jogos da plataforma: Origami Adivinha, Stop! (Adedonha) e Jogo da Velha.',
  },
];

export default function CentralComunicados({ aberto, onFechar }) {
  const [filtro, setFiltro] = useState('todos');

  useEffect(() => {
    if (!aberto) return undefined;

    const aoPressionarTecla = (e) => {
      if (e.key === 'Escape') {
        tocarSom('clique');
        onFechar();
      }
    };

    window.addEventListener('keydown', aoPressionarTecla);
    return () => window.removeEventListener('keydown', aoPressionarTecla);
  }, [aberto, onFechar]);

  if (!aberto) return null;

  const handleFechar = () => {
    tocarSom('clique');
    onFechar();
  };

  const handleTrocarFiltro = (novoFiltro) => {
    tocarSom('clique');
    setFiltro(novoFiltro);
  };

  const listaFiltrada =
    filtro === 'todos'
      ? ATUALIZACOES_HUB
      : ATUALIZACOES_HUB.filter((item) => item.categoria === filtro);

  const renderIconeTag = (item) => {
    if (item.id === 'v2.8' || item.id === 'v2.9' || item.id === 'v2.10') {
      return <Bot size={12} />;
    }
    return item.categoria === 'jogos' ? (
      <Gamepad2 size={12} />
    ) : (
      <Wrench size={12} />
    );
  };

  return (
    <div
      onClick={handleFechar}
      className="fixed inset-0 bg-black/70 z-50 flex justify-end backdrop-blur-xs transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-label="Central de Atualizações do Hub"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 text-slate-100 w-full max-w-md h-full shadow-2xl flex flex-col justify-between border-l border-slate-800"
      >
        {/* Cabeçalho */}
        <div className="p-4 border-b border-slate-800 bg-slate-950/60 space-y-3">
          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Sparkles size={18} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">
                  Novidades e Atualizações
                </h3>
                <p className="text-[11px] text-slate-400">
                  Histórico completo de jogos, recursos e melhorias do Hub
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFechar}
              title="Fechar painel"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {/* Filtros rápidos */}
          <div className="flex items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => handleTrocarFiltro('todos')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filtro === 'todos'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Todas ({ATUALIZACOES_HUB.length})
            </button>
            <button
              type="button"
              onClick={() => handleTrocarFiltro('jogos')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filtro === 'jogos'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Gamepad2 size={13} />
              Jogos
            </button>
            <button
              type="button"
              onClick={() => handleTrocarFiltro('sistema')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filtro === 'sistema'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Volume2 size={13} />
              Sistema & Áudio
            </button>
          </div>
        </div>

        {/* Lista de Atualizações (Somente Leitura) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {listaFiltrada.map((item, index) => {
            const destaqueMaisRecente = filtro === 'todos' && index === 0;

            return (
              <div key={item.id} className="space-y-1.5">
                <div className="flex justify-between items-center text-[11px] px-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                    {renderIconeTag(item)}
                    {item.tag}
                  </span>
                  <span className="text-slate-400 font-mono text-[10px]">
                    {item.versao} • {item.data}
                  </span>
                </div>

                <div
                  className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-1.5 transition ${
                    destaqueMaisRecente
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-slate-100 shadow-md'
                      : 'bg-slate-800/75 border-slate-700/80 text-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-white text-[13px]">
                      {item.titulo}
                    </h4>
                    {destaqueMaisRecente && (
                      <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        Novo
                      </span>
                    )}
                  </div>
                  <p className="text-slate-300">{item.texto}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Rodapé Informativo */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <div className="p-2.5 rounded-xl bg-slate-800/70 border border-slate-700/70 text-[11px] text-slate-400 flex items-center justify-center gap-2 text-center">
            <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
            <span>
              Canal oficial de notas de versão do Hub de Jogos Clássicos.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
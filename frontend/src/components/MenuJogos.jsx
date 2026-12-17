import React, { useMemo, useRef, useState } from 'react';
import { Users, ArrowRight, LogIn, Plus, Search, X, HelpCircle } from 'lucide-react';
import { JOGOS } from '../games/catalogo';
import { tocarSom } from '../utils/audio';

const normalizarTexto = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export default function MenuJogos({
  conectado,
  aoCriarSala,
  inputSala,
  setInputSala,
  aoEntrarSala,
  aoAbrirAjuda,
  acoesTopo,
  acaoAssistenteIA,
}) {
  const ultimoHoverRef = useRef(0);
  const [filtroNome, setFiltroNome] = useState('');

  const aoPassarMouseCard = (indice) => {
    const agora = Date.now();
    if (agora - ultimoHoverRef.current < 140) return;
    ultimoHoverRef.current = agora;
    tocarSom('selecionar', { tom: indice % 6 });
  };

  const jogosFiltrados = useMemo(() => {
    const termo = normalizarTexto(filtroNome);
    if (!termo) return JOGOS;
    return JOGOS.filter((jogo) => normalizarTexto(jogo.nome).includes(termo));
  }, [filtroNome]);

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Cabeçalho: Ajuda, status de conexão e, ao lado, Novidades e Som (vindos do App.jsx) */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-xl shadow-lg shrink-0">
              🎲
            </div>
            <div className="leading-tight">
              <h1 className="text-lg font-bold text-emerald-400">Hub de Jogos Clássicos</h1>
              <p className="text-xs text-slate-400">Relembre os clássicos do recreio online!</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                tocarSom('clique');
                aoAbrirAjuda?.();
              }}
              title="Central de Ajuda e Suporte"
              aria-label="Central de Ajuda e Suporte"
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-emerald-500/50 rounded-full px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-emerald-300 transition cursor-pointer"
            >
              <HelpCircle size={15} className="text-emerald-400" />
              <span className="hidden sm:inline">Ajuda</span>
            </button>

            <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-full px-3 py-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${conectado ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
              <span className="text-xs text-slate-300">{conectado ? 'Conectado' : 'Desconectado'}</span>
            </div>

            {acoesTopo}
          </div>
        </div>
      </header>

      {/* Conteúdo rolável com espaço extra no rodapé para não cobrir os últimos cards */}
      <main className="max-w-5xl mx-auto px-4 pt-10 pb-36 sm:pb-28">
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold mb-1">Escolha um jogo</h2>
              <p className="text-sm text-slate-400">Crie uma sala e compartilhe o código com seus amigos.</p>
            </div>

            <div className="relative w-full sm:w-72 md:w-80 sm:ml-auto shrink-0">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={filtroNome}
                onChange={(e) => setFiltroNome(e.target.value)}
                placeholder="Filtrar por Nome..."
                aria-label="Filtrar por Nome"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-9 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition shadow-sm"
              />
              {filtroNome && (
                <button
                  type="button"
                  onClick={() => {
                    tocarSom('clique');
                    setFiltroNome('');
                  }}
                  title="Limpar busca"
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          {jogosFiltrados.length === 0 ? (
            <div className="bg-slate-800/70 border border-slate-700 rounded-2xl p-8 text-center">
              <p className="font-semibold text-slate-300">
                Nenhum jogo encontrado para “{filtroNome}”
              </p>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Tente buscar por outro nome ou limpe o filtro para ver todos os jogos.
              </p>
              <button
                type="button"
                onClick={() => {
                  tocarSom('clique');
                  setFiltroNome('');
                }}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
              >
                Limpar filtro
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {jogosFiltrados.map(({ id, nome, descricao, jogadores, Icone, tema }, indice) => (
                <article
                  key={id}
                  onMouseEnter={() => aoPassarMouseCard(indice)}
                  className={`group flex flex-col bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden shadow-lg transition hover:-translate-y-1 hover:shadow-2xl ${tema.borda}`}
                >
                  <div className={`h-36 bg-linear-to-br ${tema.faixa} flex items-center justify-center`}>
                    <div className="transition duration-300 group-hover:scale-110 group-hover:-rotate-3 drop-shadow-lg">
                      <Icone size={80} />
                    </div>
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="text-lg font-bold mb-1">{nome}</h3>
                    <p className="text-sm text-slate-400 mb-4 flex-1">{descricao}</p>

                    <span className={`inline-flex items-center gap-1.5 self-start bg-slate-900 border border-slate-700 rounded-full px-3 py-1 text-xs mb-4 ${tema.chip}`}>
                      <Users size={14} /> {jogadores}
                    </span>

                    <button
                      type="button"
                      onClick={() => aoCriarSala(id)}
                      disabled={!conectado}
                      className={`w-full ${tema.botao} font-semibold py-2.5 rounded-xl shadow transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      Criar sala <ArrowRight size={18} className="transition group-hover:translate-x-1" />
                    </button>
                  </div>
                </article>
              ))}

              {/* Espaço reservado para os próximos jogos */}
              {!filtroNome.trim() && (
                <div className="flex flex-col items-center justify-center text-center border-2 border-dashed border-slate-700 rounded-2xl p-8 text-slate-500 min-h-64">
                  <div className="w-14 h-14 rounded-full bg-slate-800 flex items-center justify-center mb-3">
                    <Plus size={26} />
                  </div>
                  <p className="font-semibold text-slate-400">Mais jogos em breve</p>
                  <p className="text-xs mt-1">Novos clássicos chegando ao hub.</p>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Barra fixa na parte inferior central para entrar em uma sala + Assistente IA */}
      <section
        aria-label="Entrar em uma sala e Assistente IA"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-800 bg-slate-900/95 backdrop-blur-md shadow-[0_-10px_30px_rgba(0,0,0,0.45)]"
      >
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <div className="hidden md:flex items-center gap-2.5 mr-1">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 flex items-center justify-center shrink-0">
              <LogIn size={18} />
            </div>
            <div className="leading-tight">
              <h2 className="font-bold text-sm">Já tem um código?</h2>
              <p className="text-xs text-slate-400">Entre na sala de um amigo.</p>
            </div>
          </div>

          <form onSubmit={aoEntrarSala} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Código"
              value={inputSala}
              onChange={(e) => setInputSala(e.target.value)}
              aria-label="Código da Sala"
              className="w-28 sm:w-36 bg-slate-950/90 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white uppercase placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono tracking-wider"
              maxLength={4}
            />
            <button
              type="submit"
              disabled={!conectado}
              className="h-[38px] bg-indigo-600 hover:bg-indigo-500 transition px-5 rounded-xl text-sm font-semibold cursor-pointer shadow disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              Entrar
            </button>
          </form>

          {/* Ícone/botão do Assistente IA fixo imediatamente à direita do botão Entrar */}
          {acaoAssistenteIA}
        </div>
      </section>
    </div>
  );
}
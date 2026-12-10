import React from 'react';
import { ArrowLeft, HelpCircle, MessageCircle, ExternalLink, Sparkles } from 'lucide-react';
import { tocarSom } from '../utils/audio';

export default function Ajuda({ aoVoltar }) {
  const canaisContato = [
    {
      nome: 'WhatsApp',
      descricao: 'Atendimento rápido e direto via mensagem para dúvidas ou sugestões.',
      icone: (
        <svg className="w-8 h-8 text-emerald-400" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
        </svg>
      ),
      cardEstilo: 'border-emerald-500/30 hover:border-emerald-500/70 bg-emerald-950/20',
      botaoEstilo: 'bg-emerald-600 hover:bg-emerald-500 text-white',
      link: 'https://wa.me/5567998047098?text=Ol%C3%A1,%20preciso%20de%20suporte%20no%20Hub%20de%20Jogos%20Cl%C3%A1ssicos!',
      botaoTexto: 'Enviar Mensagem',
    },
    {
      nome: 'Instagram',
      descricao: 'Acompanhe novidades, novos jogos e bastidores do projeto.',
      icone: (
        <svg className="w-8 h-8 text-pink-400" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      ),
      cardEstilo: 'border-pink-500/30 hover:border-pink-500/70 bg-pink-950/20',
      botaoEstilo: 'bg-pink-600 hover:bg-pink-500 text-white',
      link: 'https://www.instagram.com/victorhugo.stack?srtk=MTUyczI3OHYyYzI4bQ==',
      botaoTexto: 'Seguir no Instagram',
    },
    {
      nome: 'Facebook',
      descricao: 'Conecte-se, compartilhe feedbacks e tire dúvidas pela página.',
      icone: (
        <svg className="w-8 h-8 text-blue-400" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M9 8H6v4h3v12h5V12h3.642L18 8h-4V6.333C14 5.373 14.5 5 15.5 5H18V0h-3.808C10.59 0 9 1.581 9 4.75V8z" />
        </svg>
      ),
      cardEstilo: 'border-blue-500/30 hover:border-blue-500/70 bg-blue-950/20',
      botaoEstilo: 'bg-blue-600 hover:bg-blue-500 text-white',
      link: 'https://www.facebook.com/share/1CYbyJV9xE/',
      botaoTexto: 'Acessar Facebook',
    },
  ];

  const duvidasFrequentes = [
    {
      pergunta: 'Como criar uma sala e convidar meus amigos?',
      resposta:
        'Escolha qualquer jogo multiplayer na tela inicial e clique em "Criar sala". Um código de 4 caracteres será gerado automaticamente — basta compartilhá-lo para que seus amigos entrem pelo campo "Já tem um código?".',
    },
    {
      pergunta: 'Existem jogos para jogar sozinho (modo solo)?',
      resposta:
        'Sim! O Quebra-Cabeça funciona 100% no modo solo e inicia na hora sem precisar de código de sala. Além disso, Pedra, Papel e Tesoura permite jogar de 1 a 3 jogadores.',
    },
    {
      pergunta: 'O que acontece se eu atualizar a página durante uma partida?',
      resposta:
        'Sua sessão fica salva na aba do navegador. Ao recarregar ou reconectar, o Hub tenta devolver sua vaga automaticamente na mesma sala sem interromper o jogo.',
    },
    {
      pergunta: 'O que acontece se o Admin sair da sala?',
      resposta:
        'Quem cria a sala é o Admin da partida. Se o Admin sair, a sala é encerrada para todos os participantes. Em jogos como Origami Adivinha, também é possível inverter os papéis durante a rodada.',
    },
    {
      pergunta: 'Como ativar ou silenciar a música e os efeitos sonoros?',
      resposta:
        'Use o botão "Som / Mudo" no canto superior direito da tela. Cada jogo possui sua própria trilha e efeitos, e a sua preferência fica salva automaticamente.',
    },
    {
      pergunta: 'Como encontrar um jogo rapidamente no catálogo?',
      resposta:
        'Na tela inicial, utilize o campo "Filtrar por Nome..." ao lado de "Escolha um jogo" para pesquisar pelo título em tempo real, mesmo sem digitar acentos.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Cabeçalho (com respiro à direita para o botão fixo de Som/Mudo do App.jsx) */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 pr-20 sm:pr-28 xl:pr-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-xl shadow-lg shrink-0">
              🎲
            </div>
            <div className="leading-tight">
              <h1 className="text-lg font-bold text-emerald-400">Hub de Jogos Clássicos</h1>
              <p className="text-xs text-slate-400">Central de Ajuda e Suporte</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              tocarSom('clique');
              aoVoltar?.();
            }}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full px-4 py-1.5 text-xs font-semibold text-slate-200 hover:text-white transition cursor-pointer shrink-0"
          >
            <ArrowLeft size={15} className="text-emerald-400" />
            <span>Voltar aos Jogos</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10 space-y-10">
        {/* Título da página */}
        <section>
          <h2 className="text-2xl font-bold flex items-center gap-2 mb-1">
            <HelpCircle className="text-emerald-400" size={26} />
            Central de Ajuda e Suporte
          </h2>
          <p className="text-sm text-slate-400">
            Precisa de ajuda com alguma sala, encontrou algum problema ou quer falar com o desenvolvedor? Escolha um canal abaixo.
          </p>
        </section>

        {/* Grid de Canais de Contato Direto */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {canaisContato.map((canal) => (
            <article
              key={canal.nome}
              className={`p-6 rounded-2xl border shadow-lg flex flex-col justify-between transition hover:-translate-y-1 ${canal.cardEstilo}`}
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-slate-900/80 border border-slate-700/80 flex items-center justify-center">
                  {canal.icone}
                </div>
                <h3 className="font-bold text-lg text-white">{canal.nome}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{canal.descricao}</p>
              </div>

              <div className="pt-6">
                <a
                  href={canal.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => tocarSom('clique')}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold shadow transition ${canal.botaoEstilo}`}
                >
                  {canal.botaoTexto} <ExternalLink size={14} />
                </a>
              </div>
            </article>
          ))}
        </section>

        {/* Perguntas Frequentes (FAQ) */}
        <section className="bg-slate-800 border border-slate-700 rounded-2xl p-6 md:p-8 space-y-6 shadow-lg">
          <div className="flex items-center gap-2">
            <MessageCircle className="text-emerald-400" size={20} />
            <h3 className="text-lg font-bold text-white">Perguntas Frequentes (FAQ)</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {duvidasFrequentes.map((faq) => (
              <div
                key={faq.pergunta}
                className="p-5 rounded-xl bg-slate-900/80 border border-slate-700/80 space-y-2"
              >
                <h4 className="font-semibold text-sm text-emerald-300">{faq.pergunta}</h4>
                <p className="text-xs text-slate-300 leading-relaxed">{faq.resposta}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Rodapé Informativo */}
        <section className="bg-slate-800/60 border border-slate-700 rounded-2xl p-6 text-center space-y-2">
          <h4 className="text-sm font-bold text-emerald-400 flex items-center justify-center gap-1.5">
            <Sparkles size={15} /> Hub de Jogos Clássicos
          </h4>
          <p className="text-xs text-slate-400">
            Relembre os clássicos do recreio online em partidas rápidas direto pelo navegador.
          </p>
        </section>
      </main>
    </div>
  );
}
import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, RotateCcw, Trophy, Users, Grid3X3 } from 'lucide-react';

const LINHAS_VITORIA = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const TABULEIRO_VAZIO = Array(9).fill(null);

function avaliarTabuleiro(tabuleiro) {
  for (const linha of LINHAS_VITORIA) {
    const [a, b, c] = linha;
    if (tabuleiro[a] && tabuleiro[a] === tabuleiro[b] && tabuleiro[a] === tabuleiro[c]) {
      return { vencedorSimbolo: tabuleiro[a], linhaVencedora: linha, empate: false };
    }
  }
  if (tabuleiro.every((casa) => casa !== null)) {
    return { vencedorSimbolo: null, linhaVencedora: [], empate: true };
  }
  return { vencedorSimbolo: null, linhaVencedora: [], empate: false };
}

export default function VelhaGame({
  socket,
  codigoSala,
  voltarHome,
  totalJogadores = 1,
  lider = '',
}) {
  const [tabuleiro, setTabuleiro] = useState(TABULEIRO_VAZIO);
  const [turnoSimbolo, setTurnoSimbolo] = useState('X'); // 'X' = Admin, 'O' = Convidado
  const [vencedorSimbolo, setVencedorSimbolo] = useState(null);
  const [linhaVencedora, setLinhaVencedora] = useState([]);
  const [empate, setEmpate] = useState(false);
  const [placar, setPlacar] = useState({ admin: 0, convidado: 0, empates: 0 });

  // O admin joga com 'X' e o convidado com 'O'
  const souAdmin = lider ? lider === socket.id : totalJogadores === 1;
  const meuSimbolo = souAdmin ? 'X' : 'O';
  const meuTurno =
    totalJogadores >= 2 &&
    !vencedorSimbolo &&
    !empate &&
    turnoSimbolo === meuSimbolo;

  const estadoRef = useRef({
    tabuleiro,
    turnoSimbolo,
    vencedorSimbolo,
    linhaVencedora,
    empate,
    placar,
  });
  estadoRef.current = {
    tabuleiro,
    turnoSimbolo,
    vencedorSimbolo,
    linhaVencedora,
    empate,
    placar,
  };

  const aplicarEstado = (dados) => {
    if (!dados) return;
    if (Array.isArray(dados.tabuleiro)) setTabuleiro(dados.tabuleiro);
    if (dados.turnoSimbolo) setTurnoSimbolo(dados.turnoSimbolo);
    if (dados.vencedorSimbolo !== undefined) setVencedorSimbolo(dados.vencedorSimbolo);
    if (Array.isArray(dados.linhaVencedora)) setLinhaVencedora(dados.linhaVencedora);
    if (dados.empate !== undefined) setEmpate(dados.empate);
    if (dados.placar) setPlacar(dados.placar);
  };

  useEffect(() => {
    const aoAtualizarJogo = (dados) => {
      aplicarEstado(dados);
    };

    const aoSincronizarVelha = (dados) => {
      if (dados) {
        aplicarEstado(dados);
      } else {
        // Caso o servidor ainda não tenha estado salvo para velha, envia o atual se for o admin
        socket.emit('acao-jogo', {
          codigoSala,
          dados: estadoRef.current,
        });
      }
    };

    socket.on('atualizar-jogo', aoAtualizarJogo);
    socket.on('estado-velha', aoSincronizarVelha);

    socket.emit('sincronizar-velha', { codigoSala });

    return () => {
      socket.off('atualizar-jogo', aoAtualizarJogo);
      socket.off('estado-velha', aoSincronizarVelha);
    };
  }, [socket, codigoSala]);

  const jogarCasa = (indice) => {
    if (!meuTurno) return;
    if (tabuleiro[indice] !== null) return;

    const novoTabuleiro = [...tabuleiro];
    novoTabuleiro[indice] = meuSimbolo;

    const resultado = avaliarTabuleiro(novoTabuleiro);
    const proximoTurno = meuSimbolo === 'X' ? 'O' : 'X';

    const novoPlacar = { ...placar };
    if (resultado.vencedorSimbolo === 'X') {
      novoPlacar.admin += 1;
    } else if (resultado.vencedorSimbolo === 'O') {
      novoPlacar.convidado += 1;
    } else if (resultado.empate) {
      novoPlacar.empates += 1;
    }

    const novoEstado = {
      tabuleiro: novoTabuleiro,
      turnoSimbolo: resultado.vencedorSimbolo || resultado.empate ? turnoSimbolo : proximoTurno,
      vencedorSimbolo: resultado.vencedorSimbolo,
      linhaVencedora: resultado.linhaVencedora,
      empate: resultado.empate,
      placar: novoPlacar,
    };

    aplicarEstado(novoEstado);
    socket.emit('acao-jogo', { codigoSala, dados: novoEstado });
  };

  const reiniciarPartida = () => {
    const proximoInicial = turnoSimbolo === 'X' ? 'O' : 'X';
    const estadoLimpo = {
      tabuleiro: TABULEIRO_VAZIO,
      turnoSimbolo: proximoInicial,
      vencedorSimbolo: null,
      linhaVencedora: [],
      empate: false,
      placar,
    };

    aplicarEstado(estadoLimpo);
    socket.emit('acao-jogo', { codigoSala, dados: estadoLimpo });
  };

  const quemVenceuTexto =
    vencedorSimbolo === 'X'
      ? 'O Admin (X) venceu a partida!'
      : vencedorSimbolo === 'O'
      ? 'O Convidado (O) venceu a partida!'
      : null;

  const papelTurnoAtual = turnoSimbolo === 'X' ? 'Admin (X)' : 'Convidado (O)';

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4">
      <button
        onClick={voltarHome}
        className="absolute top-4 left-4 flex items-center gap-2 text-slate-400 hover:text-white transition cursor-pointer"
      >
        <ArrowLeft size={20} /> Sair da Sala
      </button>

      <div className="bg-slate-800 p-8 rounded-2xl shadow-2xl max-w-lg w-full text-center border border-slate-700">
        <h1 className="text-3xl font-bold mb-1 text-emerald-400 flex items-center justify-center gap-2">
          <Grid3X3 className="text-amber-400" /> Jogo da Velha
        </h1>

        <div className="flex items-center justify-center gap-3 text-sm text-slate-400 mb-5">
          <span>
            Sala: <span className="font-mono text-emerald-300 font-bold">{codigoSala}</span>
          </span>
          <span className="flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-700 text-xs text-amber-300">
            <Users size={14} /> {totalJogadores} / 2 jogadores
          </span>
        </div>

        {/* Identificação do jogador na sala */}
        <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-3 mb-5 flex items-center justify-between text-xs sm:text-sm">
          <div>
            <span className="text-slate-400 block text-[11px]">Você é</span>
            <strong className="text-emerald-300">
              {souAdmin ? 'Admin' : 'Convidado'} ({meuSimbolo})
            </strong>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block text-[11px]">Status da partida</span>
            {totalJogadores < 2 ? (
              <strong className="text-amber-400">Aguardando Convidado...</strong>
            ) : quemVenceuTexto ? (
              <strong className="text-emerald-400">{quemVenceuTexto}</strong>
            ) : empate ? (
              <strong className="text-amber-300">Empate (Deu Velha)!</strong>
            ) : meuTurno ? (
              <strong className="text-emerald-400">Sua vez de jogar!</strong>
            ) : (
              <strong className="text-slate-300">Vez de {papelTurnoAtual}</strong>
            )}
          </div>
        </div>

        {/* Placar */}
        <div className="grid grid-cols-3 gap-2 mb-6 text-xs">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-2.5">
            <span className="text-slate-400 block">Admin (X)</span>
            <strong className="text-lg text-emerald-400 font-mono">{placar.admin}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-2.5">
            <span className="text-slate-400 block">Empates</span>
            <strong className="text-lg text-slate-300 font-mono">{placar.empates}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-2.5">
            <span className="text-slate-400 block">Convidado (O)</span>
            <strong className="text-lg text-amber-400 font-mono">{placar.convidado}</strong>
          </div>
        </div>

        {/* Grade 3x3 */}
        <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto mb-6">
          {tabuleiro.map((valor, indice) => {
            const fazParteDaVitoria = linhaVencedora.includes(indice);
            const podeClicar = meuTurno && valor === null;

            return (
              <button
                key={indice}
                type="button"
                onClick={() => jogarCasa(indice)}
                disabled={!podeClicar}
                className={`aspect-square rounded-xl text-4xl font-extrabold flex items-center justify-center transition border ${
                  fazParteDaVitoria
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300 scale-105'
                    : valor === 'X'
                    ? 'bg-slate-900 border-slate-700 text-emerald-400'
                    : valor === 'O'
                    ? 'bg-slate-900 border-slate-700 text-amber-400'
                    : podeClicar
                    ? 'bg-slate-900 border-slate-700 hover:border-emerald-500/70 hover:bg-slate-900/70 cursor-pointer'
                    : 'bg-slate-900/60 border-slate-800 cursor-not-allowed'
                }`}
              >
                {valor}
              </button>
            );
          })}
        </div>

        {/* Banner de resultado e botão de reiniciar */}
        {(quemVenceuTexto || empate) && (
          <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-center gap-2 text-base font-bold text-amber-300">
              <Trophy size={20} className="text-amber-400" />
              <span>{quemVenceuTexto || 'Deu velha! Ninguém venceu esta rodada.'}</span>
            </div>

            <button
              type="button"
              onClick={reiniciarPartida}
              className="w-full bg-emerald-600 hover:bg-emerald-500 transition font-semibold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <RotateCcw size={18} /> Jogar Novamente
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
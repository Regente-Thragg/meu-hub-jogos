import AdivinhaGame from './adivinha/AdivinhaGame';
import StopGame from './stop/StopGame';
import VelhaGame from './velha/VelhaGame';
import DamaGame from './dama/DamaGame';
import XadrezGame from './xadrez/XadrezGame';
import ForcaGame from './forca/ForcaGame';
import {
  IconeOrigami,
  IconeStop,
  IconeVelha,
  IconeDama,
  IconeXadrez,
  IconeForca,
} from '../components/icones/IconesJogos';

// =====================================================================
// CATÁLOGO DE JOGOS
// Para publicar um novo jogo no menu:
//   1. crie o componente em src/games/<nome>/ (ele recebe: socket,
//      codigoSala, voltarHome, totalJogadores e lider)
//   2. crie um ícone em components/icones/IconesJogos.jsx
//   3. adicione um objeto aqui embaixo
//   4. no backend/server.js, inclua o id do jogo em LIMITES
// As classes do Tailwind precisam estar escritas por extenso (não montar
// com template string), senão o Tailwind não as encontra.
// =====================================================================
export const JOGOS = [
  {
    id: 'adivinha',
    nome: 'Origami Adivinha',
    descricao: 'O clássico do recreio: escolha uma cor e um número e descubra o seu destino.',
    jogadores: '2 jogadores',
    Icone: IconeOrigami,
    Componente: AdivinhaGame,
    tema: {
      faixa: 'from-emerald-500/25 to-teal-500/5',
      borda: 'hover:border-emerald-500/60',
      botao: 'bg-emerald-600 hover:bg-emerald-500 text-white',
      chip: 'text-emerald-300',
    },
  },
  {
    id: 'stop',
    nome: 'Stop! (Adedonha)',
    descricao: 'Uma letra é sorteada e você preenche as categorias antes que alguém grite Stop!',
    jogadores: '2 a 4 jogadores',
    Icone: IconeStop,
    Componente: StopGame,
    tema: {
      faixa: 'from-amber-500/25 to-orange-500/5',
      borda: 'hover:border-amber-500/60',
      botao: 'bg-amber-500 hover:bg-amber-400 text-slate-900',
      chip: 'text-amber-300',
    },
  },
  {
    id: 'velha',
    nome: 'Jogo da Velha',
    descricao: 'Alinhe três símbolos no tabuleiro e vença o duelo entre Admin e Convidado.',
    jogadores: '2 jogadores',
    Icone: IconeVelha,
    Componente: VelhaGame,
    tema: {
      faixa: 'from-indigo-500/25 to-sky-500/5',
      borda: 'hover:border-indigo-500/60',
      botao: 'bg-indigo-600 hover:bg-indigo-500 text-white',
      chip: 'text-indigo-300',
    },
  },
  {
    id: 'dama',
    nome: 'Jogo de Damas',
    descricao: 'Capture peças na Regra Brasileira, promova Damas e vença o duelo em 2 jogadores.',
    jogadores: '2 jogadores',
    Icone: IconeDama,
    Componente: DamaGame,
    tema: {
      faixa: 'from-rose-500/25 to-amber-500/5',
      borda: 'hover:border-rose-500/60',
      botao: 'bg-rose-600 hover:bg-rose-500 text-white',
      chip: 'text-rose-300',
    },
  },
  {
    id: 'xadrez',
    nome: 'Jogo de Xadrez',
    descricao: 'Domine o tabuleiro na Regra Brasileira, proteja o seu Rei e vença por xeque-mate.',
    jogadores: '2 jogadores',
    Icone: IconeXadrez,
    Componente: XadrezGame,
    tema: {
      faixa: 'from-cyan-500/25 to-teal-500/5',
      borda: 'hover:border-cyan-500/60',
      botao: 'bg-cyan-600 hover:bg-cyan-500 text-white',
      chip: 'text-cyan-300',
    },
  },
  {
    id: 'forca',
    nome: 'Jogo da Forca',
    descricao: 'Descubra a palavra secreta letra por letra antes que o boneco seja completado.',
    jogadores: '2 jogadores',
    Icone: IconeForca,
    Componente: ForcaGame,
    tema: {
      faixa: 'from-violet-500/25 to-purple-500/5',
      borda: 'hover:border-violet-500/60',
      botao: 'bg-violet-600 hover:bg-violet-500 text-white',
      chip: 'text-violet-300',
    },
  },
];
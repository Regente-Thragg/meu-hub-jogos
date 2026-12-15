import AdivinhaGame from './adivinha/AdivinhaGame';
import StopGame from './stop/StopGame';
import VelhaGame from './velha/VelhaGame';
import DamaGame from './dama/DamaGame';
import XadrezGame from './xadrez/XadrezGame';
import ForcaGame from './forca/ForcaGame';
import DominoGame from './domino/DominoGame';
import CacaPalavraGame from './caca-palavra/CacaPalavraGame';
import CruzadinhaGame from './cruzadinha/CruzadinhaGame';
import MemoriaGame from './memoria/MemoriaGame';
import MinhocaGame from './minhoca/MinhocaGame';
import UnoGame from './uno/UnoGame';
import BatalhaNavalGame from './batalha-naval/BatalhaNavalGame';
import PPTGame from './pedra-papel-tesoura/PPTGame';
import QuebraCabecaGame from './quebra-cabeca/QuebraCabecaGame';
import HillsideGame from './hillside-drive/HillsideGame';
import HuntGame from './duck-hunt/HuntGame';
import {
  IconeOrigami,
  IconeStop,
  IconeVelha,
  IconeDama,
  IconeXadrez,
  IconeForca,
  IconeDomino,
  IconeCacaPalavra,
  IconeCruzadinha,
  IconeMemoria,
  IconeMinhoca,
  IconeUno,
  IconeBatalhaNaval,
  IconePPT,
  IconeQuebraCabeca,
  IconeHillside,
  IconeRevoada,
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
    nome: 'Damas',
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
    nome: 'Xadrez',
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
  {
    id: 'domino',
    nome: 'Dominó Tradicional',
    descricao: 'Encaixe as 28 peças nas pontas da mesa no modo recreativo e bata sua mão primeiro.',
    jogadores: '2 a 4 jogadores',
    Icone: IconeDomino,
    Componente: DominoGame,
    tema: {
      faixa: 'from-orange-500/25 to-amber-500/5',
      borda: 'hover:border-orange-500/60',
      botao: 'bg-orange-600 hover:bg-orange-500 text-white',
      chip: 'text-orange-300',
    },
  },
  {
    id: 'caca-palavra',
    nome: 'Caça-Palavras',
    descricao: 'Encontre todas as palavras escondidas no tabuleiro antes dos outros jogadores.',
    jogadores: '2 a 30 jogadores',
    Icone: IconeCacaPalavra,
    Componente: CacaPalavraGame,
    tema: {
      faixa: 'from-sky-500/25 to-blue-500/5',
      borda: 'hover:border-sky-500/60',
      botao: 'bg-sky-600 hover:bg-sky-500 text-white',
      chip: 'text-sky-300',
    },
  },
  {
    id: 'cruzadinha',
    nome: 'Palavras Cruzadas',
    descricao: 'Resolva as dicas horizontais e verticais na árvore gerada automaticamente.',
    jogadores: '2 a 30 jogadores',
    Icone: IconeCruzadinha,
    Componente: CruzadinhaGame,
    tema: {
      faixa: 'from-fuchsia-500/25 to-pink-500/5',
      borda: 'hover:border-fuchsia-500/60',
      botao: 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white',
      chip: 'text-fuchsia-300',
    },
  },
  {
    id: 'memoria',
    nome: 'Jogo da Memória',
    descricao: 'Vire as cartas de animais e frutas, forme os pares e lidere a classificação.',
    jogadores: '2 a 4 jogadores',
    Icone: IconeMemoria,
    Componente: MemoriaGame,
    tema: {
      faixa: 'from-lime-500/25 to-emerald-500/5',
      borda: 'hover:border-lime-500/60',
      botao: 'bg-lime-600 hover:bg-lime-500 text-white',
      chip: 'text-lime-300',
    },
  },
  {
    id: 'minhoca',
    nome: 'Jogo da Minhoca',
    descricao: 'Escolha uma das 16 frutas, devore os oponentes na arena e seja o último sobrevivente.',
    jogadores: '2 a 8 jogadores',
    Icone: IconeMinhoca,
    Componente: MinhocaGame,
    tema: {
      faixa: 'from-teal-500/25 to-emerald-500/5',
      borda: 'hover:border-teal-500/60',
      botao: 'bg-teal-600 hover:bg-teal-500 text-white',
      chip: 'text-teal-300',
    },
  },
  {
    id: 'uno',
    nome: 'UNO Oficial',
    descricao: 'Combine cores ou números, use cartas especiais e zere sua mão antes dos outros jogadores.',
    jogadores: '2 a 10 jogadores',
    Icone: IconeUno,
    Componente: UnoGame,
    tema: {
      faixa: 'from-red-500/25 to-yellow-500/5',
      borda: 'hover:border-red-500/60',
      botao: 'bg-red-600 hover:bg-red-500 text-white',
      chip: 'text-red-300',
    },
  },
  {
    id: 'batalha-naval',
    nome: 'Batalha Naval',
    descricao: 'Posicione sua frota e acerte os tiros no tabuleiro adversário.',
    jogadores: '2 jogadores',
    Icone: IconeBatalhaNaval,
    Componente: BatalhaNavalGame,
    tema: {
      faixa: 'from-sky-500/25 to-cyan-500/5',
      borda: 'hover:border-sky-500/60',
      botao: 'bg-sky-600 hover:bg-sky-500 text-white',
      chip: 'text-sky-300',
    },
  },
  {
    id: 'pedra-papel-tesoura',
    nome: 'Pedra, Papel e Tesoura',
    descricao: 'Escolha sua peça na arena e veja qual tipo domina o campo.',
    jogadores: '1 a 3 jogadores',
    Icone: IconePPT,
    Componente: PPTGame,
    tema: {
      faixa: 'from-amber-500/25 to-yellow-500/5',
      borda: 'hover:border-amber-500/60',
      botao: 'bg-amber-500 hover:bg-amber-400 text-slate-900',
      chip: 'text-amber-300',
    },
  },
  {
    id: 'quebra-cabeca',
    nome: 'Quebra-Cabeça',
    descricao: 'Monte as peças para completar a imagem.',
    jogadores: '1 jogador',
    Icone: IconeQuebraCabeca,
    Componente: QuebraCabecaGame,
    tema: {
      faixa: 'from-emerald-500/25 to-lime-500/5',
      borda: 'hover:border-emerald-500/60',
      botao: 'bg-emerald-600 hover:bg-emerald-500 text-white',
      chip: 'text-emerald-300',
    },
  },
  {
    id: 'hillside',
    nome: 'Summit Rush Racing',
    descricao: 'Encare morros, pedras, troncos, cachoeiras e cavernas subterrâneas com 4 veículos exclusivos, manobras no ar e Nitro (N2O).',
    jogadores: '1 a 4 jogadores',
    Icone: IconeHillside,
    Componente: HillsideGame,
    tema: {
      faixa: 'from-amber-500/25 to-emerald-500/5',
      borda: 'hover:border-amber-500/60',
      botao: 'bg-amber-500 hover:bg-amber-400 text-slate-900',
      chip: 'text-amber-300',
    },
  },
  {
    id: 'duck-hunt',
    nome: 'Revoada Retrô',
    descricao: 'Mire, atire e derrube os patos em 5 cenários e 10 níveis, com cão caçador, patos dourados e recorde.',
    jogadores: '1 jogador',
    solo: true,
    Icone: IconeRevoada,
    Componente: HuntGame,
    tema: {
      faixa: 'from-lime-500/25 to-sky-500/5',
      borda: 'hover:border-lime-500/60',
      botao: 'bg-lime-600 hover:bg-lime-500 text-white',
      chip: 'text-lime-300',
    },
  },
];
🎲 Hub de Jogos Clássicos

Plataforma web de jogos clássicos online com modos solo e multiplayer em tempo real via código de sala, sistema global de áudio e efeitos sonoros nativos, Central de Ajuda, Central de Atualizações e Assistente IA com ditado por voz, Modo Live e Parceiro IA apoiado por motores dedicados para partidas multiplayer.

Projeto com arquitetura separada (backend/ + frontend/), sem banco de dados: todas as salas e estados de partida são gerenciados em memória no servidor Node.js com Socket.IO.

🎮 Catálogo de Jogos (17 Jogos)

#

Jogo

ID (catalogo.js / LIMITES)

Jogadores

Modo

Destaques

1

Origami Adivinha

adivinha

2 jogadores

Multiplayer

Clássico do recreio com cores, números e inversão de papéis

2

Stop! (Adedonha)

stop

2 a 4 jogadores

Multiplayer

Sorteio de letra, 3 a 8 categorias e suporte ao Parceiro IA

3

Jogo da Velha

velha

2 jogadores

Multiplayer

Duelo Admin x Convidado com sincronização de tabuleiro e Parceiro IA

4

Damas

dama

2 jogadores

Multiplayer

Regra Brasileira, promoção de Damas e motor dedicado (iaMotorDama.js)

5

Xadrez

xadrez

2 jogadores

Multiplayer

Regra Brasileira, promoção de peças, detecção de xeque-mate e motor dedicado (iaMotorXadrez.js)

6

Jogo da Forca

forca

2 jogadores

Multiplayer

Descoberta de palavra secreta letra por letra com Parceiro IA

7

Dominó Tradicional

domino

2 a 4 jogadores

Multiplayer

28 peças, monte automático e suporte ao Parceiro IA

8

Caça-Palavras

caca-palavra

2 a 30 jogadores

Multiplayer

Disputa simultânea com geração automática de tabuleiro e ranking

9

Palavras Cruzadas

cruzadinha

2 a 30 jogadores

Multiplayer

Árvore gerada automaticamente com classificação do 1º ao 30º

10

Jogo da Memória

memoria

2 a 4 jogadores

Multiplayer

18 cartas de animais e frutas com classificação em tempo real

11

Jogo da Minhoca

minhoca

2 a 8 jogadores

Multiplayer

16 frutas exclusivas, 5 vidas, modo espectador e Parceiro IA

12

UNO Oficial

uno

2 a 10 jogadores

Multiplayer

Cartas especiais, Coringa/+4, aviso de UNO e Parceiro IA

13

Batalha Naval

batalha-naval

2 jogadores

Multiplayer

Posicionamento de frota, turnos e Parceiro IA automático

14

Pedra, Papel e Tesoura

pedra-papel-tesoura

1 a 3 jogadores

Solo / Multi

Duelo na arena com suporte a Parceiro IA

15

Quebra-Cabeça

quebra-cabeca

1 jogador

Solo

Abertura instantânea sem código de sala ou servidor

16

Summit Rush Racing

hillside

1 a 4 jogadores

Solo / Multi

4 veículos, pistas procedurais, cavernas, manobras aéreas, Nitro (N2O), áudio procedural próprio e motor de IA dedicado (iaMotorHillside.js)

17

Revoada Retrô

duck-hunt

1 jogador

Solo

10 níveis, 5 cenários climáticos, caçador 16-bit animado, mira 180°, patos dourados e recorde no navegador

✨ Recursos Implementados

Salas Multiplayer e Reconexão Automática: criação de salas com código de 4 caracteres, controle de limite por jogo (LIMITES), inversão de papéis/liderança, notificações Toast em tempo real, encerramento seguro pelo Admin e recuperação automática da vaga ao recarregar a página ou oscilar a conexão (sessionStorage).

Modo Solo Nativo: jogos individuais (1 jogador) iniciam imediatamente no navegador sem gerar código de sala nem exibir faixa de reconexão multiplayer.

Assistente IA, Voz e Modo Live (AssistenteIA.jsx):

Integrado à API do Google Gemini (v1beta) utilizando gemini-3.8-flash como modelo principal e gemini-flash-latest / gemini-flash-lite-latest como reserva (ignorando modelos legados 1.x, 2.0 e 2.5).

Retry automático para erros temporários (503 / 429), sanitização do histórico (user ↔ model) e snapshot de reversão para evitar 400 Bad Request.

Botão integrado imediatamente à direita de Entrar na barra inferior do menu (variant="inline-bar") e flutuante dentro das partidas (variant="floating").

Reconhecimento de voz contínuo via Web Speech API e leitura de respostas em voz alta via SpeechSynthesis no Modo Live (respeitando o estado global Som/Mudo).

Function Calling para entrar/sair da sala como parceiro, consultar o tabuleiro, executar jogadas, explicar regras/estratégias e abrir a tela de Ajuda.

Parceiro IA nas Salas e Motores Dedicados (frontend/src/services/ + backend/server.js):

Participante virtual IA_PARCEIRO (Parceiro IA ✨) para salas de 2 ou mais jogadores, elevando a contagem para destravar partidas quando o usuário está sozinho e sem permitir que a IA assuma a liderança.

iaParceiroJogo.js: catálogo IA, mapeamento de eventos Socket.IO (adicionar-parceiro-ia, remover-parceiro-ia, consultar-estado-sala, acao-parceiro-ia, parceiro-ia-atualizado e jogada-parceiro-ia) e coordenação das jogadas automáticas — incluindo UNO, Batalha Naval, Stop!, Jogo da Minhoca, Dominó, Jogo da Velha, Forca e Pedra, Papel e Tesoura.

iaMotorDama.js: motor de IA dedicado para Damas (Regra Brasileira).

iaMotorXadrez.js: motor de IA dedicado para Xadrez (Regra Brasileira).

iaMotorHillside.js: motor de IA dedicado para Summit Rush Racing.

Liberação automática da vaga quando um amigo real entra na sala usando o código.

Sistema de Áudio e Efeitos Especiais (utils/audio.js): sintetizador nativo via Web Audio API (zero dependências externas) com trilha ambiente do menu, trilhas por jogo, escala musical nos cards, combos de acerto, alertas de tempo, inversão de papéis, fanfarras de vitória/derrota e controle global Som/Mudo salvo no navegador — além do motor de áudio procedural exclusivo do Summit Rush Racing.

Busca por Nome (MenuJogos.jsx): campo Filtrar por Nome... com normalização inteligente que ignora acentos e maiúsculas/minúsculas.

Barra Fixa de Código de Sala: o acesso Já tem um código? permanece fixo na parte inferior da tela inicial enquanto o usuário navega pelo catálogo, acompanhado pelo botão do Assistente IA.

Central de Ajuda (Ajuda.jsx): página dedicada com perguntas frequentes (FAQ) do Hub e canais de suporte (Facebook, Instagram e WhatsApp).

Central de Comunicados (CentralComunicados.jsx): gaveta lateral em tema escuro acessível pelo botão Novidades no cabeçalho, com:

Histórico completo de versões (v1.0 a v2.9) em modo somente leitura;

Filtros por categoria (Todas, Jogos e Sistema & Áudio);

Destaque visual Novo para a atualização mais recente;

Fechamento por botão ✕, clique fora do painel, tecla ESC ou ao entrar/criar uma sala;

Indicador de novidade não lida controlado no App.jsx via localStorage (VERSAO_ATUAL_HUB).

🛠️ Tecnologias Utilizadas

Front-end: React, Vite, Tailwind CSS, Lucide React (lucide-react), socket.io-client

Back-end: Node.js (ES Modules), Express, Socket.IO, CORS, Nodemon (dev)

Áudio e Voz: Web Audio API, Web Speech API (SpeechRecognition / speechSynthesis)

Inteligência Artificial: Google Gemini REST API (v1beta/models) + motores locais em JavaScript

📁 Estrutura do Projeto

meu-hub-jogos/
├── backend/
│   ├── .env                         # PORT
│   ├── package.json                 # "type": "module", scripts start/dev
│   └── server.js                    # Servidor Express + Socket.IO + regras das salas e IA_PARCEIRO
│
├── frontend/
│   ├── .env                         # VITE_BACKEND_URL, VITE_GEMINI_API_KEY, VITE_GEMINI_MODEL
│   ├── package.json
│   └── src/
│       ├── App.jsx                  # Orquestração de salas, modo solo, áudio, Ajuda, Central e IA
│       ├── components/
│       │   ├── Ajuda.jsx            # FAQ e canais de suporte (Facebook, Instagram e WhatsApp)
│       │   ├── AssistenteIA.jsx     # Chat Gemini, voz, Modo Live e controles do Parceiro IA
│       │   ├── CentralComunicados.jsx # Gaveta lateral de novidades e notas de versão
│       │   ├── MenuJogos.jsx        # Catálogo, busca por nome e barra fixa inferior
│       │   ├── Toast.jsx            # Notificações em tempo real
│       │   └── icones/
│       │       └── IconesJogos.jsx  # Ícones personalizados dos jogos
│       ├── games/
│       │   ├── catalogo.js          # Registro central dos 17 jogos e temas Tailwind
│       │   ├── adivinha/
│       │   ├── stop/
│       │   ├── velha/
│       │   ├── dama/
│       │   ├── xadrez/
│       │   ├── forca/
│       │   ├── domino/
│       │   ├── caca-palavra/
│       │   ├── cruzadinha/
│       │   ├── memoria/
│       │   ├── minhoca/
│       │   ├── uno/
│       │   ├── batalha-naval/
│       │   ├── pedra-papel-tesoura/
│       │   ├── quebra-cabeca/
│       │   └── hillside-drive/      # Summit Rush Racing
│       ├── services/
│       │   ├── iaMotorDama.js       # Motor de IA dedicado para Damas
│       │   ├── iaMotorHillside.js   # Motor de IA dedicado para Summit Rush Racing
│       │   ├── iaMotorXadrez.js     # Motor de IA dedicado para Xadrez
│       │   ├── iaParceiroJogo.js    # Catálogo IA, eventos Socket e cálculo de jogadas
│       │   └── socket.js            # Instância global do socket.io-client
│       └── utils/
│           └── audio.js             # Trilhas, efeitos sonoros e controle global Som/Mudo
│
└── README.md


⚙️ Variáveis de Ambiente

Crie os arquivos .env localmente (nunca envie .env ou chaves de API para o Git):

backend/.env

PORT=3001


frontend/.env

VITE_BACKEND_URL=http://localhost:3001
VITE_GEMINI_API_KEY=sua_chave_do_google_ai_studio
VITE_GEMINI_MODEL=gemini-3.8-flash


VITE_GEMINI_MODEL é opcional: caso não seja informado (ou contenha um modelo antigo 1.x, 2.0 ou 2.5), o AssistenteIA.jsx utiliza automaticamente gemini-3.8-flash com fallback para gemini-flash-latest e gemini-flash-lite-latest. Sempre reinicie o servidor do Vite após alterar o .env.

🚀 Como Executar Localmente

1. Back-end

cd backend
npm install
npm run dev     # desenvolvimento (nodemon)
# ou
npm start       # execução padrão (node server.js)


O servidor sobe por padrão na porta 3001.

2. Front-end

Em outro terminal:

cd frontend
npm install
npm run dev


Acesse o endereço exibido pelo Vite no terminal (com o back-end rodando em paralelo).

🌐 Deploy

Back-end (Render):

Root Directory: backend

Build Command: npm install

Start Command: node server.js

A porta é obtida automaticamente via process.env.PORT.

Front-end (ex.: Vercel):

Configure VITE_BACKEND_URL apontando para a URL pública do back-end no Render.

Configure VITE_GEMINI_API_KEY (e opcionalmente VITE_GEMINI_MODEL) nas variáveis de ambiente do painel de deploy.

➕ Como Adicionar um Novo Jogo

Conforme documentado em frontend/src/games/catalogo.js:

Crie o componente do jogo em frontend/src/games/<nome>/ (recebendo socket, codigoSala, voltarHome, totalJogadores e lider para multiplayer, ou apenas voltarHome para modo solo).

Crie o ícone em frontend/src/components/icones/IconesJogos.jsx.

Registre o objeto do jogo em JOGOS dentro de frontend/src/games/catalogo.js (com as classes Tailwind escritas por extenso).

Inclua o id do jogo em LIMITES no backend/server.js.

(Opcional) Adicione o mapeamento em frontend/src/services/iaParceiroJogo.js (ou crie um motor dedicado em frontend/src/services/) e registre a nota de versão na CentralComunicados.jsx.

📜 Histórico de Atualizações

v2.9 — Parceiro IA nas Salas (2+ Jogadores), Motores Dedicados & Estabilidade Gemini: serviço iaParceiroJogo.js, participante virtual IA_PARCEIRO no servidor, motores dedicados para Damas (iaMotorDama.js), Xadrez (iaMotorXadrez.js) e Summit Rush Racing (iaMotorHillside.js), execução real de jogadas (incluindo UNO automático com Coringa/+4 e aviso de UNO), liberação automática de vaga para amigos reais e migração para modelos ativos do Gemini (gemini-3.8-flash / gemini-flash-latest / gemini-flash-lite-latest) com retry para erros 503/429 e sanitização do histórico.

v2.8 — Assistente IA do Hub, Ditado por Voz e Modo Live: novo componente AssistenteIA.jsx integrado ao Google Gemini, posicionado ao lado direito de Entrar no menu e flutuante nas partidas, com voz (Web Speech API), Modo Live falado (speechSynthesis) e Function Calling.

v2.7 — Revoada Retrô (17º Jogo) & Caçador Animado 16-bit: lançamento do jogo solo de tiro ao alvo com 10 níveis, 5 cenários climáticos, mira 180°, patos dourados, recorde no navegador e efeitos exclusivos.

v2.6 — Barra Fixa de Código de Sala no Rodapé: campo Já tem um código? fixado na base da tela inicial para acesso rápido durante a navegação pelo catálogo.

v2.5 — Summit Rush Racing (16º Jogo) & Áudio Procedural: corrida para 1 a 4 jogadores com 4 veículos, pistas procedurais, obstáculos, cavernas, manobras aéreas, Nitro (N2O) e motor de áudio procedural próprio.

v2.4 — Busca por Nome, Tela de Ajuda e Central de Comunicados: filtro inteligente no catálogo, página de Ajuda (FAQ + Facebook, Instagram e WhatsApp) e gaveta lateral de atualizações (CentralComunicados.jsx) integrada ao cabeçalho com alerta de novidade não lida.

v2.3 — Efeitos Sonoros, Especiais e Controle de Mudo: sintetizador global via Web Audio API com botão Som/Mudo salvo no navegador.

v2.2 — Batalha Naval, Pedra, Papel e Tesoura e Quebra-Cabeça: expansão do catálogo com suporte nativo ao modo solo.

v2.1 — UNO Oficial, Jogo da Minhoca e Jogo da Memória: partidas de 2 a 10 jogadores, arena com 16 frutas e ranking em tempo real.

v2.0 — Dominó Tradicional, Caça-Palavras e Palavras Cruzadas: salas ampliadas para até 30 jogadores simultâneos.

v1.5 — Damas, Xadrez (Regra Brasileira) e Jogo da Forca: clássicos de estratégia e sincronização aprimorada de turnos/papéis.

v1.2 — Reconexão Automática e Notificações Toast: recuperação automática de vaga e encerramento seguro de salas.

v1.0 — Lançamento do Hub: estreia com Origami Adivinha, Stop! (Adedonha) e Jogo da Velha.
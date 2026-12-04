import { io } from 'socket.io-client';

// Se estiver em produção, usa a URL do Render. Se não, usa localhost.
const URL = import.meta.env.PROD 
  ? 'https://meu-hub-jogos-backend.onrender.com' 
  : 'http://localhost:3001';

// Identificador estável do jogador nesta aba. O socket.id muda a cada reconexão,
// mas este id (guardado no sessionStorage) sobrevive a recarregar a página.
// Usamos sessionStorage (e não localStorage) para duas abas do mesmo PC
// continuarem sendo jogadores diferentes nos seus testes.
function obterIdJogador() {
  const novoId = () =>
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

  try {
    let id = sessionStorage.getItem('hub:playerId');
    if (!id) {
      id = novoId();
      sessionStorage.setItem('hub:playerId', id);
    }
    return id;
  } catch {
    return novoId(); // sessionStorage indisponível (modo restrito)
  }
}

export const idJogador = obterIdJogador();

export const socket = io(URL, {
  autoConnect: true,
  auth: { playerId: idJogador },
});
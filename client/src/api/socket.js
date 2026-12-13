import { io } from 'socket.io-client';
import { SOCKET_URL, getAccessToken } from './client';

let socketInstance = null;

export function getSocket() {
  if (socketInstance) return socketInstance;
  const token = getAccessToken();
  if (!token) return null;

  socketInstance = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

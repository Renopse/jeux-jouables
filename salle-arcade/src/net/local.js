// Réseau « local » : deux onglets du même navigateur se parlent (pratique pour tester à deux sur une machine).
export function connectLocal(room, { onMessage, onStatus }) {
  if (!('BroadcastChannel' in window)) return null;
  const ch = new BroadcastChannel('salle-arcade-' + room);
  ch.onmessage = (e) => onMessage(e.data);
  onStatus && onStatus('local');
  return { send: (m) => ch.postMessage(m), close: () => ch.close(), kind: 'local' };
}

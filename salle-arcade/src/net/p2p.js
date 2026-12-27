// Réseau « pair à pair » : deux navigateurs sur deux machines, reliés par WebRTC grâce à PeerJS.
// Le premier arrivé dans la salle en devient l'hôte ; le second s'y connecte. Aucun serveur à nous :
// PeerJS fournit gratuitement la mise en relation (0.peerjs.com). Les données passent ensuite en direct.
const PEERJS = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';

function loadPeerJS() {
  if (window.Peer) return Promise.resolve(window.Peer);
  return new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = PEERJS; s.async = true;
    s.onload = () => res(window.Peer); s.onerror = () => rej(new Error('PeerJS indisponible'));
    document.head.appendChild(s);
  });
}

export async function connectP2P(room, { onMessage, onStatus }) {
  const Peer = await loadPeerJS();
  const hostId = 'salle-arcade-' + room.toLowerCase().replace(/[^a-z0-9]/g, '');
  const conns = new Set();
  let peer = null, closed = false, retry = null;
  const wire = (c) => {
    c.on('open', () => { conns.add(c); onStatus('connecté'); onMessage({ t: 'peer-open' }); });
    c.on('data', (m) => onMessage(m));
    c.on('close', () => { conns.delete(c); onStatus(conns.size ? 'connecté' : 'en attente'); onMessage({ t: 'peer-close' }); if (!closed && !isHost) schedule(); });
    c.on('error', () => {});
  };
  let isHost = false;
  const schedule = () => { clearTimeout(retry); retry = setTimeout(start, 4000); };
  function start() {
    if (closed) return;
    if (peer) { try { peer.destroy(); } catch (e) {} }
    onStatus('recherche…');
    peer = new Peer(hostId);
    peer.on('open', () => { isHost = true; onStatus('en attente'); });
    peer.on('connection', wire);
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        // l'hôte existe déjà : on le rejoint
        isHost = false; try { peer.destroy(); } catch (e) {}
        peer = new Peer();
        peer.on('open', () => wire(peer.connect(hostId, { reliable: true })));
        peer.on('error', () => schedule());
      } else if (err.type === 'peer-unavailable' || err.type === 'network' || err.type === 'server-error') schedule();
    });
    peer.on('disconnected', () => { if (!closed) try { peer.reconnect(); } catch (e) { schedule(); } });
  }
  start();
  return {
    kind: 'p2p',
    send: (m) => conns.forEach((c) => { try { c.send(m); } catch (e) {} }),
    close: () => { closed = true; clearTimeout(retry); try { peer && peer.destroy(); } catch (e) {} },
  };
}

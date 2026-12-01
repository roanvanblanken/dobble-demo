/* Afzonderlijke browseropslag: geen netwerkverzoeken of leerlingbewijzen. */
window.WorkshopStorage = (() => {
  const key = 'dobble-demo.v1.workshop';
  let session, create, status = () => {}, received = () => {};
  function read() { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify({session}));
      status('saved', 'Demo lokaal bewaard', 'Alleen in deze browser bewaard. Er wordt niets naar schoolopslag verstuurd.');
    } catch { status('error', 'Alleen in dit tabblad', 'Browseropslag is niet beschikbaar of vol. Download je werk voordat je afsluit.'); }
  }
  async function fresh() { session = create(crypto.randomUUID(), 'demo'); persist(); received(session); return session; }
  return {
    key, proxy:'', round:'demo', roundClosed:null, dirty:false, conflict:false, readOnly:false,
    async start(factory, callback, remote) { create = factory; status = callback; received = remote; session = read()?.session; if (!session) return fresh(); persist(); return session; },
    change(value) { session = value; persist(); },
    async flush() { persist(); }, async retry() { persist(); },
    async load() { received(session); return session; },
    async discard() { localStorage.removeItem(key); }, clear() { localStorage.removeItem(key); },
    newIdentity:fresh, async switchIdentity() { received(session); },
    async recover() { throw Error('Deze demo bewaart alleen in deze browser. Herstellen op een ander apparaat is niet beschikbaar.'); },
    takeOver() {}, pause() {},
    profiles() { return session ? [{id:session.id, name:session.names.join(', ')}] : []; },
    recoveryCode:'Demo: alleen lokale opslag', hasExisting() { return Boolean(read()?.session); },
    download(value) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], {type:'application/json'}));
      link.download = 'dobble-demo-antwoorden.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
  };
})();

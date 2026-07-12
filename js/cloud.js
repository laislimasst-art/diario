/* ============================================================
   CLOUD.JS
   Sincronização entre aparelhos via Firebase Firestore.
   Não usa login/senha: usa um "código de sincronização" pessoal
   (uma string longa e única) que funciona como o ID do documento
   onde os dados ficam guardados. Quem não souber o código não
   encontra o documento.
   ============================================================ */

const Cloud = {
  app: null,
  db: null,
  ativo: false,
  codigo: null,
  sincronizando: false,

  configurado() {
    return FIREBASE_CONFIG.apiKey && !FIREBASE_CONFIG.apiKey.startsWith('COLE_AQUI');
  },

  _garantirApp() {
    if (this.app) return true;
    if (!this.configurado() || typeof firebase === 'undefined') return false;
    try {
      this.app = firebase.initializeApp(FIREBASE_CONFIG);
      this.db = firebase.firestore();
      return true;
    } catch (e) {
      console.error('Erro ao iniciar Firebase:', e);
      return false;
    }
  },

  iniciarAoAbrir() {
    const codigoSalvo = localStorage.getItem('evoluir_sync_codigo');
    if (codigoSalvo && this._garantirApp()) {
      this.codigo = codigoSalvo;
      this.ativo = true;
    }
  },

  conectar(codigo) {
    if (!codigo || codigo.trim().length < 6) {
      return { ok: false, msg: 'O código precisa ter pelo menos 6 caracteres.' };
    }
    if (!this._garantirApp()) {
      return { ok: false, msg: 'Configuração do Firebase não encontrada. Verifique js/firebase-config.js.' };
    }
    this.codigo = codigo.trim();
    localStorage.setItem('evoluir_sync_codigo', this.codigo);
    this.ativo = true;
    return { ok: true };
  },

  desconectar() {
    localStorage.removeItem('evoluir_sync_codigo');
    this.ativo = false;
    this.codigo = null;
  },

  async enviar(dados) {
    if (!this.ativo || !this.db) return false;
    this.sincronizando = true;
    try {
      const payload = JSON.parse(JSON.stringify(dados));
      payload._syncMeta = { atualizadoEm: new Date().toISOString() };
      await this.db.collection('evoluir_backups').doc(this.codigo).set({
        dados: JSON.stringify(payload),
        atualizadoEm: payload._syncMeta.atualizadoEm
      });
      this.sincronizando = false;
      return true;
    } catch (e) {
      console.error('Erro ao enviar dados para a nuvem:', e);
      this.sincronizando = false;
      return false;
    }
  },

  async buscar() {
    if (!this.ativo || !this.db) return null;
    try {
      const doc = await this.db.collection('evoluir_backups').doc(this.codigo).get();
      if (doc.exists) return JSON.parse(doc.data().dados);
      return null;
    } catch (e) {
      console.error('Erro ao buscar dados da nuvem:', e);
      return null;
    }
  },

  /* Decide se deve usar os dados locais ou os da nuvem com base em qual é mais recente */
  async sincronizarNaAbertura(dadosLocais) {
    if (!this.ativo) return { dados: dadosLocais, origem: 'local' };
    const dadosNuvem = await this.buscar();
    if (!dadosNuvem) {
      await this.enviar(dadosLocais);
      return { dados: dadosLocais, origem: 'local' };
    }
    const tsLocal = dadosLocais._syncMeta?.atualizadoEm || '1970-01-01';
    const tsNuvem = dadosNuvem._syncMeta?.atualizadoEm || '1970-01-01';
    if (new Date(tsNuvem) > new Date(tsLocal)) {
      return { dados: dadosNuvem, origem: 'nuvem' };
    }
    await this.enviar(dadosLocais);
    return { dados: dadosLocais, origem: 'local' };
  },

  /* Envia com um pequeno atraso para não disparar uma escrita a cada tecla digitada */
  _timeoutEnvio: null,
  enviarComAtraso(dados) {
    if (!this.ativo) return;
    clearTimeout(this._timeoutEnvio);
    this._timeoutEnvio = setTimeout(() => this.enviar(dados), 1500);
  }
};

/* ============================================================
   SCRIPT.JS
   Ponto de entrada do sistema: inicializa dados, aplica
   preferências (tema/fonte) e liga o roteamento por hash.
   ============================================================ */

const App = {

  async iniciar() {
    Storage.carregar();
    Cloud.iniciarAoAbrir();

    if (Cloud.ativo) {
      UI.toast('Sincronizando com a nuvem...');
      const resultado = await Cloud.sincronizarNaAbertura(Storage.data);
      Storage.data = resultado.dados;
      Storage._garantirEstrutura();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Storage.data));
      if (resultado.origem === 'nuvem') UI.toast('Dados atualizados a partir da nuvem ☁️');
    }

    this.aplicarPreferencias();

    const paginaInicial = location.hash ? location.hash.replace('#', '') : 'dashboard';
    UI.paginaAtual = PAGINAS.some(p => p.id === paginaInicial) ? paginaInicial : 'dashboard';

    UI.montarNav();
    UI.renderizarPagina();

    window.addEventListener('hashchange', () => {
      const pagina = location.hash.replace('#', '');
      if (PAGINAS.some(p => p.id === pagina)) {
        UI.paginaAtual = pagina;
        UI.montarNav();
        UI.renderizarPagina();
      }
    });

    // fecha modal clicando fora
    document.getElementById('overlay-modal').addEventListener('click', (e) => {
      if (e.target.id === 'overlay-modal') UI.fecharModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') UI.fecharModal();
    });

    UI.verificarConquistas();
  },

  aplicarPreferencias() {
    const cfg = Storage.data.config;
    document.body.setAttribute('data-tema', cfg.tema === 'escuro' ? 'escuro' : 'claro');
    const escalas = { pequeno: 0.9, medio: 1, grande: 1.15 };
    document.documentElement.style.setProperty('--font-scale', escalas[cfg.tamanhoFonte] || 1);

    const iconeToggle = document.getElementById('icone-tema');
    if (iconeToggle) iconeToggle.textContent = cfg.tema === 'escuro' ? '☀️' : '🌙';
  },

  alternarTema() {
    const cfg = Storage.data.config;
    cfg.tema = cfg.tema === 'escuro' ? 'claro' : 'escuro';
    Storage.salvar();
    this.aplicarPreferencias();
  }
};

document.addEventListener('DOMContentLoaded', () => App.iniciar());

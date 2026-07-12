/* ============================================================
   UI.JS
   Renderização de todas as páginas do sistema + modais + toasts.
   Todas as funções leem/escrevem em Storage.data e chamam
   Storage.salvar() após qualquer alteração.
   ============================================================ */

const PAGINAS = [
  { id: 'dashboard', label: 'Painel', icone: '🏠', grupo: 'principal' },
  { id: 'pesagens', label: 'Pesagens', icone: '⚖️', grupo: 'principal' },
  { id: 'evolucao', label: 'Evolução', icone: '📈', grupo: 'principal' },
  { id: 'medicacao', label: 'Medicação', icone: '💉', grupo: 'acompanhamento' },
  { id: 'consultas', label: 'Consultas', icone: '🗓️', grupo: 'acompanhamento' },
  { id: 'exames', label: 'Exames', icone: '🧪', grupo: 'acompanhamento' },
  { id: 'massa-muscular', label: 'Composição corporal', icone: '💪', grupo: 'acompanhamento' },
  { id: 'dieta', label: 'Dieta', icone: '🥗', grupo: 'rotina' },
  { id: 'agua', label: 'Água', icone: '💧', grupo: 'rotina' },
  { id: 'exercicios', label: 'Exercícios', icone: '🏃‍♀️', grupo: 'rotina' },
  { id: 'treino-casa', label: 'Treino em casa', icone: '🧘‍♀️', grupo: 'rotina' },
  { id: 'metas', label: 'Metas e conquistas', icone: '🏆', grupo: 'extra' },
  { id: 'timeline', label: 'Linha do tempo', icone: '🕰️', grupo: 'extra' },
  { id: 'relatorios', label: 'Relatórios', icone: '📄', grupo: 'extra' },
  { id: 'configuracoes', label: 'Configurações', icone: '⚙️', grupo: 'extra' },
];

const UI = {

  paginaAtual: 'dashboard',

  /* ---------------- Navegação ---------------- */
  irPara(pagina) {
    this.paginaAtual = pagina;
    location.hash = pagina;
    this.montarNav();
    this.renderizarPagina();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  montarNav() {
    const grupos = { principal: 'Principal', acompanhamento: 'Acompanhamento', rotina: 'Rotina diária', extra: 'Mais' };
    let htmlSidebar = '';
    let htmlBottom = '';
    const bottomIds = ['dashboard', 'pesagens', 'dieta', 'exercicios', 'evolucao'];

    Object.keys(grupos).forEach(g => {
      htmlSidebar += `<div class="nav-grupo-titulo">${grupos[g]}</div>`;
      PAGINAS.filter(p => p.grupo === g).forEach(p => {
        htmlSidebar += `<a href="#${p.id}" class="nav-item ${this.paginaAtual === p.id ? 'ativo' : ''}" onclick="UI.irPara('${p.id}');return false;">
          <span class="ic">${p.icone}</span><span>${p.label}</span></a>`;
      });
    });

    bottomIds.forEach(id => {
      const p = PAGINAS.find(x => x.id === id);
      htmlBottom += `<a href="#${p.id}" class="nav-item ${this.paginaAtual === p.id ? 'ativo' : ''}" onclick="UI.irPara('${p.id}');return false;">
        <span class="ic">${p.icone}</span><span>${p.label}</span></a>`;
    });

    document.getElementById('sidebar-nav').innerHTML = htmlSidebar;
    document.getElementById('bottom-nav').innerHTML = htmlBottom;
  },

  renderizarPagina() {
    const mapa = {
      'dashboard': this.renderDashboard,
      'pesagens': this.renderPesagens,
      'evolucao': this.renderEvolucao,
      'medicacao': this.renderMedicacao,
      'consultas': this.renderConsultas,
      'exames': this.renderExames,
      'massa-muscular': this.renderMassaMuscular,
      'dieta': this.renderDieta,
      'agua': this.renderAgua,
      'exercicios': this.renderExercicios,
      'treino-casa': this.renderTreinoCasa,
      'metas': this.renderMetas,
      'timeline': this.renderTimeline,
      'relatorios': this.renderRelatorios,
      'configuracoes': this.renderConfiguracoes,
    };
    const fn = mapa[this.paginaAtual] || this.renderDashboard;
    fn.call(this);
  },

  setMain(html) {
    document.getElementById('main-content').innerHTML = html;
  },

  /* ---------------- Toast ---------------- */
  toast(msg) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  },

  /* ---------------- Modal genérico ---------------- */
  abrirModal(titulo, corpoHtml, acoesHtml) {
    const overlay = document.getElementById('overlay-modal');
    overlay.innerHTML = `
      <div class="modal">
        <button class="btn-icone fechar" onclick="UI.fecharModal()">✕</button>
        <h3>${titulo}</h3>
        <div>${corpoHtml}</div>
        <div class="modal-acoes">${acoesHtml || ''}</div>
      </div>`;
    overlay.classList.add('aberto');
  },

  fecharModal() {
    document.getElementById('overlay-modal').classList.remove('aberto');
  },

  confirmar(mensagem, callback) {
    this.abrirModal('Confirmar ação', `<p class="texto-sec">${mensagem}</p>`, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-perigo" id="btn-confirmar-acao">Confirmar</button>
    `);
    document.getElementById('btn-confirmar-acao').onclick = () => { this.fecharModal(); callback(); };
  },

  /* ================= DASHBOARD ================= */
  renderDashboard() {
    const d = Storage.data;
    const cfg = d.config;
    const ultima = Calc.pesoAtual(d.pesagens);
    const pesoAtualVal = ultima ? ultima.peso : cfg.pesoInicial;
    const ord = Calc.pesagensOrdenadas(d.pesagens);
    const anterior = ord.length > 1 ? ord[ord.length - 2].peso : null;
    const diffUltima = anterior !== null ? Calc.diferencaEntre(pesoAtualVal, anterior) : null;
    const diffInicio = Calc.diferencaEntre(pesoAtualVal, cfg.pesoInicial);

    const kgPerdidos = Calc.kgPerdidos(cfg.pesoInicial, pesoAtualVal);
    const kgFaltam = Calc.kgFaltam(pesoAtualVal, cfg.pesoMeta);
    const percPerda = Calc.percentualPerda(cfg.pesoInicial, pesoAtualVal);
    const percMeta = Calc.percentualMeta(cfg.pesoInicial, pesoAtualVal, cfg.pesoMeta);
    const imc = Calc.imc(pesoAtualVal, cfg.altura);
    const hoje = Calc.hojeISO();
    const dias = Calc.diffDias(cfg.dataInicio, hoje);
    const semana = Calc.semanaDoTratamento(cfg.dataInicio, hoje);
    const previsao = Calc.previsaoMeta(d.pesagens, cfg.pesoMeta);

    const diasDieta = Object.keys(d.dieta.registros).length;
    const treinosRealizados = d.treinos.length;
    const consultasRealizadas = d.consultas.length;
    const totalAplicacoes = d.aplicacoes.length;

    this.setMain(`
      <div class="topbar">
        <div>
          <h1>Olá${cfg.nome ? ', ' + cfg.nome : ''} 👋</h1>
          <div class="data-hoje">${Calc.formatarDataExtensa(hoje)} · Dia ${dias} de tratamento · Semana ${semana}</div>
        </div>
        <div class="topbar-acoes">
          <button class="btn btn-secundario" onclick="UI.irPara('relatorios')">📄 Relatório</button>
          <button class="btn btn-primario" onclick="UI.modalNovaPesagem()">+ Nova pesagem</button>
        </div>
      </div>

      <div class="grid grid-4">
        ${this.statCard('⚖️', 'Peso atual', `${pesoAtualVal.toFixed(1)} <small>kg</small>`, diffUltima !== null ? this.tagVariacao(diffUltima, 'desde a última') : '')}
        ${this.statCard('🚩', 'Peso inicial', `${cfg.pesoInicial.toFixed(1)} <small>kg</small>`, '')}
        ${this.statCard('🎯', 'Meta', `${cfg.pesoMeta.toFixed(1)} <small>kg</small>`, `<span class="texto-sec">faltam ${kgFaltam.toFixed(1)} kg</span>`)}
        ${this.statCard('📉', 'Já perdidos', `${kgPerdidos.toFixed(1)} <small>kg</small>`, `<span class="texto-sec">${percPerda.toFixed(1)}% do peso inicial</span>`)}
      </div>

      <div class="grid grid-4 mt-16">
        ${this.statCard('📊', 'IMC atual', `${imc.toFixed(1)}`, `<span class="texto-sec">${Calc.classificacaoImc(imc)}</span>`)}
        ${this.statCard('🥗', 'Dias de dieta registrados', `${diasDieta}`, '')}
        ${this.statCard('🏃‍♀️', 'Treinos realizados', `${treinosRealizados}`, '')}
        ${this.statCard('💉', 'Aplicações totais', `${totalAplicacoes}`, `<span class="texto-sec">${consultasRealizadas} consultas</span>`)}
      </div>

      <div class="card mt-24">
        <div class="flex" style="justify-content:space-between;">
          <div>
            <div class="rotulo texto-sec">Progresso rumo à meta</div>
            <div style="font-family:var(--fonte-display); font-weight:700; font-size:1.3rem;">${percMeta.toFixed(0)}%</div>
          </div>
          <div class="texto-sec text-center">${previsao ? (previsao.includes('Meta') ? previsao : 'Previsão: ' + Calc.formatarData(previsao)) : 'Registre mais pesagens para estimar a previsão'}</div>
        </div>
        <div class="progresso-track mt-8"><div class="progresso-fill" style="width:${percMeta}%"></div></div>
      </div>

      <div class="grid grid-2 mt-24">
        <div class="card">
          <div class="secao-titulo" style="margin-top:0;"><h2>Evolução do peso</h2></div>
          <div class="grafico-wrap"><canvas id="chart-evolucao-dash"></canvas></div>
        </div>
        <div class="card">
          <div class="secao-titulo" style="margin-top:0;"><h2>Perda semanal (kg)</h2></div>
          <div class="grafico-wrap"><canvas id="chart-perda-semanal-dash"></canvas></div>
        </div>
      </div>
    `);

    if (d.pesagens.length > 0) {
      Charts.evolucaoPeso('chart-evolucao-dash', d.pesagens, cfg.pesoMeta);
      Charts.perdaSemanal('chart-perda-semanal-dash', d.pesagens);
    }
  },

  statCard(icone, rotulo, valorHtml, extraHtml) {
    return `<div class="card stat-card">
      <div class="icone-mini">${icone}</div>
      <div class="rotulo">${rotulo}</div>
      <div class="valor">${valorHtml}</div>
      ${extraHtml}
    </div>`;
  },

  tagVariacao(diff, sufixo) {
    if (diff === 0) return `<span class="texto-sec">estável ${sufixo}</span>`;
    const positivo = diff < 0; // perder peso é "positivo"
    return `<span class="variacao ${positivo ? 'positiva' : 'negativa'}">${diff > 0 ? '+' : ''}${diff} kg ${sufixo}</span>`;
  },

  /* ================= PESAGENS ================= */
  renderPesagens() {
    const d = Storage.data;
    const ord = [...Calc.pesagensOrdenadas(d.pesagens)].reverse();

    let itens = ord.map((p, idx) => {
      const anterior = ord[idx + 1];
      const diffAnt = anterior ? Calc.diferencaEntre(p.peso, anterior.peso) : null;
      const diffInicio = Calc.diferencaEntre(p.peso, d.config.pesoInicial);
      return `<div class="item-registro">
        <div class="principal">
          <div class="data">${Calc.formatarData(p.data)}</div>
          <div class="titulo">${p.peso.toFixed(1)} kg</div>
          <div class="detalhe">${p.obs || ''} ${diffAnt !== null ? `· ${diffAnt > 0 ? '+' : ''}${diffAnt} kg vs. anterior` : ''} · ${diffInicio > 0 ? '+' : ''}${diffInicio} kg desde o início</div>
        </div>
        <div class="acoes">
          <button class="btn-icone" onclick="UI.modalEditarPesagem('${p.id}')">✏️</button>
          <button class="btn-icone" onclick="UI.excluirPesagem('${p.id}')">🗑️</button>
        </div>
      </div>`;
    }).join('');

    if (!ord.length) itens = this.vazioEstado('⚖️', 'Nenhuma pesagem registrada ainda.');

    this.setMain(`
      <div class="topbar">
        <div><h1>Pesagens</h1><div class="data-hoje">Registre seu peso e acompanhe cada variação</div></div>
        <button class="btn btn-primario" onclick="UI.modalNovaPesagem()">+ Nova pesagem</button>
      </div>
      <div class="card">
        <div class="grafico-wrap"><canvas id="chart-pesagens-full"></canvas></div>
      </div>
      <div class="secao-titulo"><h2>Histórico</h2></div>
      <div class="lista-registro">${itens}</div>
    `);
    if (d.pesagens.length) Charts.evolucaoPeso('chart-pesagens-full', d.pesagens, d.config.pesoMeta);
  },

  vazioEstado(emoji, texto) {
    return `<div class="vazio-estado"><div class="emoji">${emoji}</div><div>${texto}</div></div>`;
  },

  modalNovaPesagem() {
    this.abrirModal('Nova pesagem', `
      <div class="campo"><label>Data</label><input type="date" id="f-data" value="${Calc.hojeISO()}"></div>
      <div class="campo"><label>Peso (kg)</label><input type="number" step="0.1" id="f-peso" placeholder="Ex: 79.5"></div>
      <div class="campo"><label>Observações</label><textarea id="f-obs" rows="2" placeholder="Opcional"></textarea></div>
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarNovaPesagem()">Salvar</button>
    `);
  },

  salvarNovaPesagem() {
    const peso = parseFloat(document.getElementById('f-peso').value);
    const data = document.getElementById('f-data').value;
    if (!peso || !data) { this.toast('Preencha data e peso.'); return; }
    Storage.data.pesagens.push({ id: uid(), data, peso, obs: document.getElementById('f-obs').value });
    Storage.salvar();
    this.fecharModal();
    this.toast('Pesagem registrada!');
    this.verificarConquistas();
    this.renderizarPagina();
  },

  modalEditarPesagem(id) {
    const p = Storage.data.pesagens.find(x => x.id === id);
    if (!p) return;
    this.abrirModal('Editar pesagem', `
      <div class="campo"><label>Data</label><input type="date" id="f-data" value="${p.data}"></div>
      <div class="campo"><label>Peso (kg)</label><input type="number" step="0.1" id="f-peso" value="${p.peso}"></div>
      <div class="campo"><label>Observações</label><textarea id="f-obs" rows="2">${p.obs || ''}</textarea></div>
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarEdicaoPesagem('${id}')">Salvar</button>
    `);
  },

  salvarEdicaoPesagem(id) {
    const p = Storage.data.pesagens.find(x => x.id === id);
    p.data = document.getElementById('f-data').value;
    p.peso = parseFloat(document.getElementById('f-peso').value);
    p.obs = document.getElementById('f-obs').value;
    Storage.salvar();
    this.fecharModal();
    this.toast('Pesagem atualizada!');
    this.renderizarPagina();
  },

  excluirPesagem(id) {
    this.confirmar('Deseja excluir esta pesagem? Essa ação não pode ser desfeita.', () => {
      Storage.data.pesagens = Storage.data.pesagens.filter(x => x.id !== id);
      Storage.salvar();
      this.toast('Pesagem excluída.');
      this.renderizarPagina();
    });
  },

  /* ================= MEDICAÇÃO ================= */
  renderMedicacao() {
    const d = Storage.data;
    const ord = [...d.aplicacoes].sort((a, b) => new Date(b.data) - new Date(a.data));
    const proxima = this.proximaAplicacaoPrevista();

    let itens = ord.map(a => `
      <div class="timeline-item">
        <div class="data">${Calc.formatarData(a.data)} · Semana ${a.semana}</div>
        <div class="titulo">${a.medicamento || 'Medicamento'} — ${a.doseMl} ml (${a.doseMg} mg)</div>
        <div class="desc">${a.local ? 'Local: ' + a.local + ' · ' : ''}${a.obs || ''}</div>
        <div class="mt-8"><button class="btn btn-sm btn-secundario" onclick="UI.modalEditarAplicacao('${a.id}')">Editar</button>
        <button class="btn btn-sm btn-secundario" onclick="UI.excluirAplicacao('${a.id}')">Excluir</button></div>
      </div>
    `).join('');
    if (!ord.length) itens = this.vazioEstado('💉', 'Nenhuma aplicação registrada ainda.');

    this.setMain(`
      <div class="topbar">
        <div><h1>Controle da medicação</h1><div class="data-hoje">Acompanhe doses e aplicações</div></div>
        <button class="btn btn-primario" onclick="UI.modalNovaAplicacao()">+ Nova aplicação</button>
      </div>
      <div class="grid grid-3">
        ${this.statCard('📅', 'Próxima aplicação prevista', proxima ? Calc.formatarData(proxima) : '—', '')}
        ${this.statCard('🔢', 'Semana atual', `${Calc.semanaDoTratamento(d.config.dataInicio, Calc.hojeISO())}`, '')}
        ${this.statCard('💉', 'Total de doses aplicadas', `${d.aplicacoes.length}`, '')}
      </div>
      <div class="secao-titulo"><h2>Linha do tempo de aplicações</h2></div>
      <div class="card"><div class="timeline">${itens}</div></div>
    `);
  },

  proximaAplicacaoPrevista() {
    const ord = [...Storage.data.aplicacoes].sort((a, b) => new Date(b.data) - new Date(a.data));
    if (!ord.length) return null;
    const ultima = new Date(ord[0].data + 'T00:00:00');
    ultima.setDate(ultima.getDate() + 7);
    return ultima.toISOString().slice(0, 10);
  },

  modalNovaAplicacao() {
    const semanaSugerida = Calc.semanaDoTratamento(Storage.data.config.dataInicio, Calc.hojeISO());
    this.abrirModal('Nova aplicação', `
      <div class="campo-linha">
        <div class="campo"><label>Data</label><input type="date" id="f-data" value="${Calc.hojeISO()}"></div>
        <div class="campo"><label>Semana</label><input type="number" id="f-semana" value="${semanaSugerida}"></div>
      </div>
      <div class="campo-linha">
        <div class="campo"><label>Dose (ml)</label><input type="number" step="0.1" id="f-ml" placeholder="Ex: 2.5"></div>
        <div class="campo"><label>Dose (mg)</label><input type="number" step="0.1" id="f-mg" placeholder="Ex: 15"></div>
      </div>
      <div class="campo"><label>Medicamento</label><input type="text" id="f-med" placeholder="Ex: TG"></div>
      <div class="campo"><label>Local da aplicação</label><input type="text" id="f-local" placeholder="Ex: abdômen"></div>
      <div class="campo"><label>Observações</label><textarea id="f-obs" rows="2"></textarea></div>
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarNovaAplicacao()">Salvar</button>
    `);
  },

  salvarNovaAplicacao() {
    const data = document.getElementById('f-data').value;
    if (!data) { this.toast('Informe a data.'); return; }
    Storage.data.aplicacoes.push({
      id: uid(), data,
      semana: parseInt(document.getElementById('f-semana').value) || 1,
      doseMl: parseFloat(document.getElementById('f-ml').value) || 0,
      doseMg: parseFloat(document.getElementById('f-mg').value) || 0,
      medicamento: document.getElementById('f-med').value,
      local: document.getElementById('f-local').value,
      obs: document.getElementById('f-obs').value
    });
    Storage.salvar();
    this.fecharModal();
    this.toast('Aplicação registrada!');
    this.renderizarPagina();
  },

  modalEditarAplicacao(id) {
    const a = Storage.data.aplicacoes.find(x => x.id === id);
    if (!a) return;
    this.abrirModal('Editar aplicação', `
      <div class="campo-linha">
        <div class="campo"><label>Data</label><input type="date" id="f-data" value="${a.data}"></div>
        <div class="campo"><label>Semana</label><input type="number" id="f-semana" value="${a.semana}"></div>
      </div>
      <div class="campo-linha">
        <div class="campo"><label>Dose (ml)</label><input type="number" step="0.1" id="f-ml" value="${a.doseMl}"></div>
        <div class="campo"><label>Dose (mg)</label><input type="number" step="0.1" id="f-mg" value="${a.doseMg}"></div>
      </div>
      <div class="campo"><label>Medicamento</label><input type="text" id="f-med" value="${a.medicamento || ''}"></div>
      <div class="campo"><label>Local da aplicação</label><input type="text" id="f-local" value="${a.local || ''}"></div>
      <div class="campo"><label>Observações</label><textarea id="f-obs" rows="2">${a.obs || ''}</textarea></div>
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarEdicaoAplicacao('${id}')">Salvar</button>
    `);
  },

  salvarEdicaoAplicacao(id) {
    const a = Storage.data.aplicacoes.find(x => x.id === id);
    a.data = document.getElementById('f-data').value;
    a.semana = parseInt(document.getElementById('f-semana').value) || 1;
    a.doseMl = parseFloat(document.getElementById('f-ml').value) || 0;
    a.doseMg = parseFloat(document.getElementById('f-mg').value) || 0;
    a.medicamento = document.getElementById('f-med').value;
    a.local = document.getElementById('f-local').value;
    a.obs = document.getElementById('f-obs').value;
    Storage.salvar();
    this.fecharModal();
    this.toast('Aplicação atualizada!');
    this.renderizarPagina();
  },

  excluirAplicacao(id) {
    this.confirmar('Deseja excluir esta aplicação?', () => {
      Storage.data.aplicacoes = Storage.data.aplicacoes.filter(x => x.id !== id);
      Storage.salvar();
      this.toast('Aplicação excluída.');
      this.renderizarPagina();
    });
  },

  /* ================= CONSULTAS ================= */
  renderConsultas() {
    const d = Storage.data;
    const ord = [...d.consultas].sort((a, b) => new Date(b.data) - new Date(a.data));
    let itens = ord.map(c => `
      <div class="item-registro">
        <div class="principal">
          <div class="data">${Calc.formatarData(c.data)}</div>
          <div class="titulo">${c.tipo}${c.peso ? ' · ' + c.peso + ' kg' : ''}</div>
          <div class="detalhe">${c.condutas ? 'Condutas: ' + c.condutas + ' ' : ''}${c.recomendacoes ? '· ' + c.recomendacoes : ''}</div>
        </div>
        <div class="acoes">
          <button class="btn-icone" onclick="UI.modalEditarConsulta('${c.id}')">✏️</button>
          <button class="btn-icone" onclick="UI.excluirConsulta('${c.id}')">🗑️</button>
        </div>
      </div>`).join('');
    if (!ord.length) itens = this.vazioEstado('🗓️', 'Nenhuma consulta registrada ainda.');

    this.setMain(`
      <div class="topbar">
        <div><h1>Consultas</h1><div class="data-hoje">Nutricionista, endocrinologista e retornos</div></div>
        <button class="btn btn-primario" onclick="UI.modalNovaConsulta()">+ Nova consulta</button>
      </div>
      <div class="lista-registro">${itens}</div>
    `);
  },

  modalNovaConsulta() {
    this.abrirModal('Nova consulta', `
      <div class="campo-linha">
        <div class="campo"><label>Data</label><input type="date" id="f-data" value="${Calc.hojeISO()}"></div>
        <div class="campo"><label>Tipo</label>
          <select id="f-tipo">
            <option>Nutricionista</option><option>Endocrinologista</option>
            <option>Médico</option><option>Retorno</option>
          </select>
        </div>
      </div>
      <div class="campo"><label>Peso (kg)</label><input type="number" step="0.1" id="f-peso"></div>
      <div class="campo"><label>Observações</label><textarea id="f-obs" rows="2"></textarea></div>
      <div class="campo"><label>Condutas</label><textarea id="f-condutas" rows="2"></textarea></div>
      <div class="campo"><label>Recomendações</label><textarea id="f-recom" rows="2"></textarea></div>
      <div class="campo"><label>Medicamentos</label><input type="text" id="f-medicamentos"></div>
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarNovaConsulta()">Salvar</button>
    `);
  },

  salvarNovaConsulta() {
    const data = document.getElementById('f-data').value;
    if (!data) { this.toast('Informe a data.'); return; }
    Storage.data.consultas.push({
      id: uid(), data, tipo: document.getElementById('f-tipo').value,
      peso: parseFloat(document.getElementById('f-peso').value) || null,
      obs: document.getElementById('f-obs').value,
      condutas: document.getElementById('f-condutas').value,
      recomendacoes: document.getElementById('f-recom').value,
      medicamentos: document.getElementById('f-medicamentos').value
    });
    if (document.getElementById('f-peso').value) {
      Storage.data.pesagens.push({ id: uid(), data, peso: parseFloat(document.getElementById('f-peso').value), obs: 'Registrado em consulta' });
    }
    Storage.salvar();
    this.fecharModal();
    this.toast('Consulta registrada!');
    this.renderizarPagina();
  },

  modalEditarConsulta(id) {
    const c = Storage.data.consultas.find(x => x.id === id);
    if (!c) return;
    this.abrirModal('Editar consulta', `
      <div class="campo-linha">
        <div class="campo"><label>Data</label><input type="date" id="f-data" value="${c.data}"></div>
        <div class="campo"><label>Tipo</label>
          <select id="f-tipo">
            ${['Nutricionista','Endocrinologista','Médico','Retorno'].map(t => `<option ${c.tipo===t?'selected':''}>${t}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="campo"><label>Peso (kg)</label><input type="number" step="0.1" id="f-peso" value="${c.peso || ''}"></div>
      <div class="campo"><label>Observações</label><textarea id="f-obs" rows="2">${c.obs || ''}</textarea></div>
      <div class="campo"><label>Condutas</label><textarea id="f-condutas" rows="2">${c.condutas || ''}</textarea></div>
      <div class="campo"><label>Recomendações</label><textarea id="f-recom" rows="2">${c.recomendacoes || ''}</textarea></div>
      <div class="campo"><label>Medicamentos</label><input type="text" id="f-medicamentos" value="${c.medicamentos || ''}"></div>
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarEdicaoConsulta('${id}')">Salvar</button>
    `);
  },

  salvarEdicaoConsulta(id) {
    const c = Storage.data.consultas.find(x => x.id === id);
    c.data = document.getElementById('f-data').value;
    c.tipo = document.getElementById('f-tipo').value;
    c.peso = parseFloat(document.getElementById('f-peso').value) || null;
    c.obs = document.getElementById('f-obs').value;
    c.condutas = document.getElementById('f-condutas').value;
    c.recomendacoes = document.getElementById('f-recom').value;
    c.medicamentos = document.getElementById('f-medicamentos').value;
    Storage.salvar();
    this.fecharModal();
    this.toast('Consulta atualizada!');
    this.renderizarPagina();
  },

  excluirConsulta(id) {
    this.confirmar('Deseja excluir esta consulta?', () => {
      Storage.data.consultas = Storage.data.consultas.filter(x => x.id !== id);
      Storage.salvar();
      this.toast('Consulta excluída.');
      this.renderizarPagina();
    });
  },

  /* ================= EXAMES ================= */
  MARCADORES_EXAME: [
    { chave: 'glicemia', nome: 'Glicemia', unidade: 'mg/dL' },
    { chave: 'hba1c', nome: 'Hemoglobina glicada', unidade: '%' },
    { chave: 'insulina', nome: 'Insulina', unidade: 'µU/mL' },
    { chave: 'colesterolTotal', nome: 'Colesterol total', unidade: 'mg/dL' },
    { chave: 'hdl', nome: 'HDL', unidade: 'mg/dL' },
    { chave: 'ldl', nome: 'LDL', unidade: 'mg/dL' },
    { chave: 'triglicerideos', nome: 'Triglicerídeos', unidade: 'mg/dL' },
    { chave: 'vitaminaD', nome: 'Vitamina D', unidade: 'ng/mL' },
    { chave: 'ferritina', nome: 'Ferritina', unidade: 'ng/mL' },
    { chave: 'tsh', nome: 'TSH', unidade: 'µUI/mL' },
    { chave: 't3', nome: 'T3', unidade: 'ng/dL' },
    { chave: 't4', nome: 'T4', unidade: 'ng/dL' },
    { chave: 'albumina', nome: 'Albumina', unidade: 'g/dL' },
    { chave: 'creatinina', nome: 'Creatinina', unidade: 'mg/dL' },
    { chave: 'proteinas', nome: 'Proteínas totais', unidade: 'g/dL' }
  ],

  renderExames() {
    const d = Storage.data;
    const ord = [...d.exames].sort((a, b) => new Date(b.data) - new Date(a.data));

    let itens = ord.map(ex => {
      const valoresPreenchidos = Object.entries(ex.valores || {}).filter(([k, v]) => v !== '' && v !== null && v !== undefined);
      return `<div class="item-registro">
        <div class="principal">
          <div class="data">${Calc.formatarData(ex.data)}</div>
          <div class="titulo">${ex.tipo}</div>
          <div class="detalhe">${valoresPreenchidos.length ? valoresPreenchidos.length + ' marcadores registrados' : (ex.obs || 'Sem valores lançados ainda')}${ex.arquivoNome ? ' · 📎 ' + ex.arquivoNome : ''}</div>
        </div>
        <div class="acoes">
          <button class="btn-icone" onclick="UI.modalEditarExame('${ex.id}')">✏️</button>
          <button class="btn-icone" onclick="UI.excluirExame('${ex.id}')">🗑️</button>
        </div>
      </div>`;
    }).join('');
    if (!ord.length) itens = this.vazioEstado('🧪', 'Nenhum exame registrado ainda.');

    const marcadoresComDados = this.MARCADORES_EXAME.filter(m =>
      d.exames.some(ex => ex.valores && ex.valores[m.chave] !== undefined && ex.valores[m.chave] !== '' && ex.valores[m.chave] !== null)
    );

    const graficosHtml = marcadoresComDados.map(m => `
      <div class="card">
        <div class="secao-titulo" style="margin-top:0;"><h2>${m.nome} <span class="texto-sec">(${m.unidade})</span></h2></div>
        <div class="grafico-wrap pequeno"><canvas id="chart-exame-${m.chave}"></canvas></div>
      </div>
    `).join('');

    this.setMain(`
      <div class="topbar">
        <div><h1>Exames</h1><div class="data-hoje">Anexe resultados e acompanhe marcadores ao longo do tempo</div></div>
        <button class="btn btn-primario" onclick="UI.modalNovoExame()">+ Novo exame</button>
      </div>
      <div class="lista-registro">${itens}</div>
      ${marcadoresComDados.length ? `<div class="secao-titulo"><h2>Comparativo de marcadores</h2></div><div class="grid grid-2">${graficosHtml}</div>` : ''}
    `);

    marcadoresComDados.forEach(m => {
      const pontos = d.exames.filter(ex => ex.valores && ex.valores[m.chave] !== undefined && ex.valores[m.chave] !== '')
        .map(ex => ({ data: ex.data, valor: parseFloat(ex.valores[m.chave]) }));
      Charts.marcadorExame(`chart-exame-${m.chave}`, pontos, m.unidade);
    });
  },

  formCamposExame(ex) {
    const v = ex ? ex.valores || {} : {};
    return this.MARCADORES_EXAME.map(m => `
      <div class="campo"><label>${m.nome} (${m.unidade})</label><input type="number" step="0.01" id="fex-${m.chave}" value="${v[m.chave] ?? ''}"></div>
    `).join('');
  },

  modalNovoExame() {
    this.abrirModal('Novo exame', `
      <div class="campo-linha">
        <div class="campo"><label>Data</label><input type="date" id="f-data" value="${Calc.hojeISO()}"></div>
        <div class="campo"><label>Tipo</label><input type="text" id="f-tipo" placeholder="Ex: Exames laboratoriais"></div>
      </div>
      <div class="campo"><label>Anexar arquivo (PDF ou imagem)</label><input type="file" id="f-arquivo" accept=".pdf,image/*"></div>
      <div class="campo"><label>Observações</label><textarea id="f-obs" rows="2"></textarea></div>
      <div class="secao-titulo" style="margin:16px 0 8px;"><h2 style="font-size:.95rem;">Valores (preencha o que tiver)</h2></div>
      ${this.formCamposExame(null)}
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarNovoExame()">Salvar</button>
    `);
  },

  _coletarValoresExame() {
    const valores = {};
    this.MARCADORES_EXAME.forEach(m => {
      const el = document.getElementById(`fex-${m.chave}`);
      if (el && el.value !== '') valores[m.chave] = parseFloat(el.value);
    });
    return valores;
  },

  salvarNovoExame() {
    const data = document.getElementById('f-data').value;
    if (!data) { this.toast('Informe a data.'); return; }
    const arquivoInput = document.getElementById('f-arquivo');
    const arquivoNome = arquivoInput.files.length ? arquivoInput.files[0].name : '';
    Storage.data.exames.push({
      id: uid(), data, tipo: document.getElementById('f-tipo').value || 'Exames laboratoriais',
      obs: document.getElementById('f-obs').value,
      arquivoNome,
      valores: this._coletarValoresExame()
    });
    Storage.salvar();
    this.fecharModal();
    this.toast('Exame registrado!');
    this.renderizarPagina();
  },

  modalEditarExame(id) {
    const ex = Storage.data.exames.find(x => x.id === id);
    if (!ex) return;
    this.abrirModal('Editar exame', `
      <div class="campo-linha">
        <div class="campo"><label>Data</label><input type="date" id="f-data" value="${ex.data}"></div>
        <div class="campo"><label>Tipo</label><input type="text" id="f-tipo" value="${ex.tipo}"></div>
      </div>
      <div class="campo"><label>Anexar arquivo (PDF ou imagem)</label><input type="file" id="f-arquivo" accept=".pdf,image/*"></div>
      ${ex.arquivoNome ? `<div class="texto-sec">Arquivo atual: 📎 ${ex.arquivoNome}</div>` : ''}
      <div class="campo"><label>Observações</label><textarea id="f-obs" rows="2">${ex.obs || ''}</textarea></div>
      <div class="secao-titulo" style="margin:16px 0 8px;"><h2 style="font-size:.95rem;">Valores</h2></div>
      ${this.formCamposExame(ex)}
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarEdicaoExame('${id}')">Salvar</button>
    `);
  },

  salvarEdicaoExame(id) {
    const ex = Storage.data.exames.find(x => x.id === id);
    ex.data = document.getElementById('f-data').value;
    ex.tipo = document.getElementById('f-tipo').value;
    ex.obs = document.getElementById('f-obs').value;
    const arquivoInput = document.getElementById('f-arquivo');
    if (arquivoInput.files.length) ex.arquivoNome = arquivoInput.files[0].name;
    ex.valores = this._coletarValoresExame();
    Storage.salvar();
    this.fecharModal();
    this.toast('Exame atualizado!');
    this.renderizarPagina();
  },

  excluirExame(id) {
    this.confirmar('Deseja excluir este exame?', () => {
      Storage.data.exames = Storage.data.exames.filter(x => x.id !== id);
      Storage.salvar();
      this.toast('Exame excluído.');
      this.renderizarPagina();
    });
  },

  /* ================= MASSA MUSCULAR / COMPOSIÇÃO CORPORAL ================= */
  renderMassaMuscular() {
    const d = Storage.data;
    const ord = [...d.medidas].sort((a, b) => new Date(b.data) - new Date(a.data));
    const ultima = ord[0];
    const penultima = ord[1];
    let alerta = '';
    if (ultima && penultima && ultima.massaMagra && penultima.massaMagra) {
      const perdaMagra = penultima.massaMagra - ultima.massaMagra;
      if (perdaMagra > 1) {
        alerta = `<div class="card mt-16" style="border-color:var(--vermelho-suave);">
          ⚠️ Atenção: perda de ${perdaMagra.toFixed(1)} kg de massa magra desde a última medição. Converse com sua equipe de saúde sobre ajustes na dieta e treino.
        </div>`;
      }
    }

    let itens = ord.map(m => `
      <div class="item-registro">
        <div class="principal">
          <div class="data">${Calc.formatarData(m.data)}</div>
          <div class="titulo">Magra: ${m.massaMagra ?? '—'} kg · Gorda: ${m.massaGorda ?? '—'} kg · Gordura: ${m.percGordura ?? '—'}%</div>
          <div class="detalhe">Circ. abdominal: ${m.circAbd ?? '—'} cm ${m.outrasMedidas ? '· ' + m.outrasMedidas : ''}</div>
        </div>
        <div class="acoes">
          <button class="btn-icone" onclick="UI.modalEditarMedida('${m.id}')">✏️</button>
          <button class="btn-icone" onclick="UI.excluirMedida('${m.id}')">🗑️</button>
        </div>
      </div>`).join('');
    if (!ord.length) itens = this.vazioEstado('💪', 'Nenhuma medição registrada ainda.');

    this.setMain(`
      <div class="topbar">
        <div><h1>Composição corporal</h1><div class="data-hoje">Massa magra, gordura e medidas</div></div>
        <button class="btn btn-primario" onclick="UI.modalNovaMedida()">+ Nova medição</button>
      </div>
      ${alerta}
      ${d.medidas.length ? `<div class="card mt-16"><div class="secao-titulo" style="margin-top:0;"><h2>Comparativo</h2></div><div class="grafico-wrap"><canvas id="chart-composicao"></canvas></div></div>` : ''}
      <div class="secao-titulo"><h2>Histórico</h2></div>
      <div class="lista-registro">${itens}</div>
    `);
    if (d.medidas.length) Charts.composicaoCorporal('chart-composicao', d.medidas);
  },

  camposMedida(m) {
    m = m || {};
    return `
      <div class="campo-linha">
        <div class="campo"><label>Massa magra (kg)</label><input type="number" step="0.1" id="f-magra" value="${m.massaMagra ?? ''}"></div>
        <div class="campo"><label>Massa gorda (kg)</label><input type="number" step="0.1" id="f-gorda" value="${m.massaGorda ?? ''}"></div>
      </div>
      <div class="campo-linha">
        <div class="campo"><label>% de gordura</label><input type="number" step="0.1" id="f-percgordura" value="${m.percGordura ?? ''}"></div>
        <div class="campo"><label>Circ. abdominal (cm)</label><input type="number" step="0.1" id="f-circabd" value="${m.circAbd ?? ''}"></div>
      </div>
      <div class="campo"><label>Outras medidas</label><textarea id="f-outras" rows="2">${m.outrasMedidas || ''}</textarea></div>
    `;
  },

  modalNovaMedida() {
    this.abrirModal('Nova medição', `
      <div class="campo"><label>Data</label><input type="date" id="f-data" value="${Calc.hojeISO()}"></div>
      ${this.camposMedida(null)}
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarNovaMedida()">Salvar</button>
    `);
  },

  salvarNovaMedida() {
    const data = document.getElementById('f-data').value;
    if (!data) { this.toast('Informe a data.'); return; }
    Storage.data.medidas.push({
      id: uid(), data,
      massaMagra: parseFloat(document.getElementById('f-magra').value) || null,
      massaGorda: parseFloat(document.getElementById('f-gorda').value) || null,
      percGordura: parseFloat(document.getElementById('f-percgordura').value) || null,
      circAbd: parseFloat(document.getElementById('f-circabd').value) || null,
      outrasMedidas: document.getElementById('f-outras').value
    });
    Storage.salvar();
    this.fecharModal();
    this.toast('Medição registrada!');
    this.renderizarPagina();
  },

  modalEditarMedida(id) {
    const m = Storage.data.medidas.find(x => x.id === id);
    if (!m) return;
    this.abrirModal('Editar medição', `
      <div class="campo"><label>Data</label><input type="date" id="f-data" value="${m.data}"></div>
      ${this.camposMedida(m)}
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarEdicaoMedida('${id}')">Salvar</button>
    `);
  },

  salvarEdicaoMedida(id) {
    const m = Storage.data.medidas.find(x => x.id === id);
    m.data = document.getElementById('f-data').value;
    m.massaMagra = parseFloat(document.getElementById('f-magra').value) || null;
    m.massaGorda = parseFloat(document.getElementById('f-gorda').value) || null;
    m.percGordura = parseFloat(document.getElementById('f-percgordura').value) || null;
    m.circAbd = parseFloat(document.getElementById('f-circabd').value) || null;
    m.outrasMedidas = document.getElementById('f-outras').value;
    Storage.salvar();
    this.fecharModal();
    this.toast('Medição atualizada!');
    this.renderizarPagina();
  },

  excluirMedida(id) {
    this.confirmar('Deseja excluir esta medição?', () => {
      Storage.data.medidas = Storage.data.medidas.filter(x => x.id !== id);
      Storage.salvar();
      this.toast('Medição excluída.');
      this.renderizarPagina();
    });
  },

  /* ================= DIETA ================= */
  renderDieta() {
    const d = Storage.data;
    const hoje = Calc.hojeISO();
    const refeicoes = d.dieta.refeicoes;
    if (!d.dieta.registros[hoje]) d.dieta.registros[hoje] = {};
    const registroHoje = d.dieta.registros[hoje];
    const adesaoHoje = Calc.adesaoDia(registroHoje, refeicoes.length);

    const linhasRefeicoes = refeicoes.map(r => {
      const status = registroHoje[r.id] || null;
      return `<div class="item-registro">
        <div class="principal">
          <div class="data">${r.horario}</div>
          <div class="titulo">${r.nome}</div>
          <div class="detalhe">${r.descricao || ''}</div>
        </div>
        <div class="chip-status">
          <button class="${status==='cumpri'?'ativo cumpri':''}" title="Cumpri" onclick="UI.marcarRefeicao('${r.id}','cumpri')">✅</button>
          <button class="${status==='parcial'?'ativo parcial':''}" title="Parcial" onclick="UI.marcarRefeicao('${r.id}','parcial')">➖</button>
          <button class="${status==='nao'?'ativo nao':''}" title="Não cumpri" onclick="UI.marcarRefeicao('${r.id}','nao')">❌</button>
        </div>
      </div>`;
    }).join('');

    // calendário do mês atual colorido pela adesão
    const calHtml = this.montarCalendarioDieta();

    // média semanal
    const seteDias = this.ultimosNDias(7);
    const percentuaisSemana = seteDias.map(dia => Calc.adesaoDia(d.dieta.registros[dia] || {}, refeicoes.length));
    const mediaSemana = percentuaisSemana.reduce((a, b) => a + b, 0) / percentuaisSemana.length;
    const diasCorretos = percentuaisSemana.filter(p => p >= 80).length;

    const cfg = d.config;
    const suplementos = d.suplementos || [];
    const linhasSuplementos = suplementos.map(s => `
      <div class="item-registro">
        <div class="principal">
          <div class="titulo">${s.nome}</div>
          <div class="detalhe">${s.dose}${s.obs ? ' · ' + s.obs : ''}</div>
        </div>
      </div>`).join('');

    this.setMain(`
      <div class="topbar">
        <div><h1>Dieta</h1><div class="data-hoje">Plano de ${cfg.nutricionista || 'nutricionista'}${cfg.proximaRevisaoDieta ? ' · próxima revisão em ' + Calc.formatarData(cfg.proximaRevisaoDieta) : ''}</div></div>
        <button class="btn btn-secundario" onclick="UI.modalEditarRefeicoes()">✏️ Editar refeições</button>
      </div>

      <div class="grid grid-3">
        <div class="card stat-card">
          <div class="rotulo texto-sec">Adesão de hoje</div>
          <div class="grafico-wrap pequeno"><canvas id="chart-donut-dieta"></canvas></div>
          <div class="text-center valor">${adesaoHoje.toFixed(0)}%</div>
        </div>
        ${this.statCard('📅', 'Dias corretos essa semana', `${diasCorretos}/7`, '')}
        ${this.statCard('📈', 'Média semanal', `${mediaSemana.toFixed(0)}%`, '')}
      </div>

      <div class="secao-titulo"><h2>Refeições de hoje — ${Calc.formatarData(hoje)}</h2></div>
      <div class="lista-registro">${linhasRefeicoes}</div>

      <div class="secao-titulo"><h2>Calendário do mês</h2></div>
      <div class="card">${calHtml}
        <div class="flex gap-12 mt-16">
          <span class="tag verde">🟢 Cumprida</span>
          <span class="tag amarelo">🟡 Parcial</span>
          <span class="tag vermelho">🔴 Não cumprida</span>
        </div>
      </div>

      ${suplementos.length ? `
      <div class="secao-titulo"><h2>Suplementação prescrita</h2></div>
      <div class="lista-registro">${linhasSuplementos}</div>
      ` : ''}

      <div class="secao-titulo"><h2>Orientações gerais</h2></div>
      <div class="card">
        <ul style="padding-left:18px; display:flex; flex-direction:column; gap:8px;" class="texto-sec">
          <li>Hidratação: ${(cfg.metaAguaMl/1000).toFixed(1)}L de água ao dia.</li>
          <li>Adoçantes naturais permitidos: stevia, eritritol, xilitol, taumatina.</li>
          <li>Migrar do sal convencional para o sal integral aos poucos.</li>
          <li>Chás liberados: 500ml a 1L por dia (hibisco, chá verde, camomila, cavalinha, entre outros).</li>
          <li>Trazer exames atualizados e lista de medicamentos em uso na próxima consulta.</li>
        </ul>
      </div>
    `);
    Charts.donutPercentual('chart-donut-dieta', Math.round(adesaoHoje), '#C98E93');
  },

  ultimosNDias(n) {
    const arr = [];
    for (let i = n - 1; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      arr.push(dt.toISOString().slice(0, 10));
    }
    return arr;
  },

  montarCalendarioDieta() {
    const d = Storage.data;
    const hoje = new Date();
    const ano = hoje.getFullYear(), mes = hoje.getMonth();
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();
    const nomesDias = ['D','S','T','Q','Q','S','S'];

    let html = `<div class="calendario">`;
    nomesDias.forEach(n => html += `<div class="dia-semana">${n}</div>`);
    for (let i = 0; i < primeiroDiaSemana; i++) html += `<div class="dia vazio"></div>`;

    for (let dia = 1; dia <= totalDias; dia++) {
      const iso = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
      const registro = d.dieta.registros[iso];
      let cor = '';
      if (registro) {
        const perc = Calc.adesaoDia(registro, d.dieta.refeicoes.length);
        cor = Calc.corDia(perc);
      }
      const ehHoje = iso === Calc.hojeISO();
      html += `<div class="dia ${cor} ${ehHoje ? 'hoje' : ''}" onclick="UI.irParaDiaDieta('${iso}')">${dia}</div>`;
    }
    html += `</div>`;
    return html;
  },

  irParaDiaDieta(iso) {
    const d = Storage.data;
    if (!d.dieta.registros[iso]) d.dieta.registros[iso] = {};
    const refeicoes = d.dieta.refeicoes;
    const registro = d.dieta.registros[iso];
    const linhas = refeicoes.map(r => {
      const status = registro[r.id] || null;
      return `<div class="item-registro">
        <div class="principal"><div class="titulo">${r.nome}</div><div class="detalhe">${r.horario}</div></div>
        <div class="chip-status">
          <button class="${status==='cumpri'?'ativo cumpri':''}" onclick="UI.marcarRefeicaoData('${iso}','${r.id}','cumpri')">✅</button>
          <button class="${status==='parcial'?'ativo parcial':''}" onclick="UI.marcarRefeicaoData('${iso}','${r.id}','parcial')">➖</button>
          <button class="${status==='nao'?'ativo nao':''}" onclick="UI.marcarRefeicaoData('${iso}','${r.id}','nao')">❌</button>
        </div>
      </div>`;
    }).join('');
    this.abrirModal(`Refeições de ${Calc.formatarData(iso)}`, `<div class="lista-registro">${linhas}</div>`, `
      <button class="btn btn-primario" onclick="UI.fecharModal()">Fechar</button>
    `);
  },

  marcarRefeicaoData(iso, refId, status) {
    const registro = Storage.data.dieta.registros[iso];
    registro[refId] = registro[refId] === status ? null : status;
    Storage.salvar();
    this.irParaDiaDieta(iso);
    this.renderizarPagina();
  },

  marcarRefeicao(refId, status) {
    this.marcarRefeicaoData(Calc.hojeISO(), refId, status);
    this.fecharModal();
  },

  modalEditarRefeicoes() {
    const refeicoes = Storage.data.dieta.refeicoes;
    const linhas = refeicoes.map((r, i) => `
      <div class="campo-linha">
        <div class="campo" style="flex:2;"><label>Refeição</label><input type="text" data-idx="${i}" class="edit-ref-nome" value="${r.nome}"></div>
        <div class="campo" style="flex:1;"><label>Horário</label><input type="time" data-idx="${i}" class="edit-ref-horario" value="${r.horario}"></div>
      </div>
      <div class="campo"><label>Descrição / itens</label><textarea data-idx="${i}" class="edit-ref-desc" rows="2">${r.descricao || ''}</textarea></div>
      <hr style="border:none;border-top:1px solid var(--borda-suave); margin:10px 0;">
    `).join('');
    this.abrirModal('Editar refeições da dieta', `
      <p class="texto-sec mt-8">Ajuste conforme o plano da sua nutricionista.</p>
      <div id="refeicoes-form" class="mt-16">${linhas}</div>
      <button class="btn btn-secundario w-full mt-8" onclick="UI.adicionarRefeicaoForm()">+ Adicionar refeição</button>
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarRefeicoes()">Salvar</button>
    `);
  },

  adicionarRefeicaoForm() {
    Storage.data.dieta.refeicoes.push({ id: uid(), nome: 'Nova refeição', horario: '12:00', descricao: '' });
    this.modalEditarRefeicoes();
  },

  salvarRefeicoes() {
    const nomes = document.querySelectorAll('.edit-ref-nome');
    const horarios = document.querySelectorAll('.edit-ref-horario');
    const descs = document.querySelectorAll('.edit-ref-desc');
    nomes.forEach((el, i) => {
      Storage.data.dieta.refeicoes[i].nome = el.value;
      Storage.data.dieta.refeicoes[i].horario = horarios[i].value;
      Storage.data.dieta.refeicoes[i].descricao = descs[i].value;
    });
    Storage.salvar();
    this.fecharModal();
    this.toast('Refeições atualizadas!');
    this.renderizarPagina();
  },

  /* ================= ÁGUA ================= */
  renderAgua() {
    const d = Storage.data;
    const hoje = Calc.hojeISO();
    const consumido = d.agua.registros[hoje] || 0;
    const meta = d.config.metaAguaMl;
    const perc = Calc.percentualAgua(consumido, meta);

    // últimos 7 dias
    const dias = this.ultimosNDias(7);
    const dadosSemana = dias.map(dia => d.agua.registros[dia] || 0);

    this.setMain(`
      <div class="topbar">
        <div><h1>Hidratação</h1><div class="data-hoje">Controle diário de água</div></div>
      </div>

      <div class="grid grid-2">
        <div class="card text-center">
          <div class="rotulo texto-sec">Hoje</div>
          <div class="copo-visual mt-16"><div class="nivel" style="height:${perc}%"></div></div>
          <div class="valor mt-16">${(consumido/1000).toFixed(2)} <small>/ ${(meta/1000).toFixed(1)} L</small></div>
          <div class="progresso-track mt-16"><div class="progresso-fill" style="width:${perc}%"></div></div>
          <div class="agua-botoes">
            <button class="btn btn-secundario" onclick="UI.addAgua(250)">+250 ml</button>
            <button class="btn btn-secundario" onclick="UI.addAgua(500)">+500 ml</button>
            <button class="btn btn-secundario" onclick="UI.addAgua(750)">+750 ml</button>
            <button class="btn btn-secundario" onclick="UI.addAgua(1000)">+1 L</button>
          </div>
          <button class="btn btn-secundario w-full mt-16" onclick="UI.resetAgua()">Zerar hoje</button>
        </div>
        <div class="card">
          <div class="secao-titulo" style="margin-top:0;"><h2>Últimos 7 dias</h2></div>
          <div class="grafico-wrap"><canvas id="chart-agua-semana"></canvas></div>
        </div>
      </div>
    `);

    Charts._destruir('chart-agua-semana');
    const ctx = document.getElementById('chart-agua-semana');
    if (ctx) {
      Charts.instancias['chart-agua-semana'] = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: dias.map(d2 => Calc.formatarData(d2).slice(0, 5)),
          datasets: [{ label: 'ml', data: dadosSemana, backgroundColor: '#D8B4B6', borderRadius: 8 }]
        },
        options: Charts._opcoesBase()
      });
    }
  },

  addAgua(ml) {
    const hoje = Calc.hojeISO();
    const d = Storage.data;
    d.agua.registros[hoje] = (d.agua.registros[hoje] || 0) + ml;
    Storage.salvar();
    this.toast(`+${ml} ml registrados 💧`);
    this.verificarConquistas();
    this.renderizarPagina();
  },

  resetAgua() {
    this.confirmar('Zerar o registro de água de hoje?', () => {
      Storage.data.agua.registros[Calc.hojeISO()] = 0;
      Storage.salvar();
      this.renderizarPagina();
    });
  },

  /* ================= EXERCÍCIOS ================= */
  TIPOS_TREINO: ['Academia', 'Treino em casa', 'Caminhada', 'Corrida', 'Bike', 'Alongamento', 'Funcional'],

  renderExercicios() {
    const d = Storage.data;
    const ord = [...d.treinos].sort((a, b) => new Date(b.data) - new Date(a.data));
    const semanaAtualChave = Calc.chaveSemana(Calc.hojeISO());
    const treinosSemana = d.treinos.filter(t => Calc.chaveSemana(t.data) === semanaAtualChave).length;
    const metaSemana = d.config.metaTreinosSemana;
    const totalCalorias = d.treinos.reduce((s, t) => s + (t.calorias || 0), 0);

    let itens = ord.map(t => `
      <div class="item-registro">
        <div class="principal">
          <div class="data">${Calc.formatarData(t.data)}</div>
          <div class="titulo">${t.tipo}</div>
          <div class="detalhe">${t.tempo ? t.tempo + ' min' : ''} ${t.calorias ? '· ~' + t.calorias + ' kcal' : ''} ${t.obs ? '· ' + t.obs : ''}</div>
        </div>
        <div class="acoes">
          <button class="btn-icone" onclick="UI.excluirTreino('${t.id}')">🗑️</button>
        </div>
      </div>`).join('');
    if (!ord.length) itens = this.vazioEstado('🏃‍♀️', 'Nenhum treino registrado ainda.');

    this.setMain(`
      <div class="topbar">
        <div><h1>Exercícios</h1><div class="data-hoje">Meta: ${metaSemana} treinos por semana</div></div>
        <button class="btn btn-primario" onclick="UI.modalNovoTreino()">+ Registrar treino</button>
      </div>

      <div class="card">
        <div class="flex" style="justify-content:space-between;">
          <div class="rotulo texto-sec">Treinos essa semana</div>
          <div class="texto-sec">${treinosSemana}/${metaSemana}</div>
        </div>
        <div class="progresso-track mt-8"><div class="progresso-fill" style="width:${Math.min(100,(treinosSemana/metaSemana)*100)}%"></div></div>
      </div>

      <div class="grid grid-3 mt-16">
        ${this.statCard('🔥', 'Calorias estimadas (total)', `${totalCalorias}`, '')}
        ${this.statCard('🏆', 'Total de treinos', `${d.treinos.length}`, '')}
        ${this.statCard('🧘‍♀️', 'Sem academia?', 'Treino em casa', `<button class="btn btn-sm btn-secundario mt-8" onclick="UI.irPara('treino-casa')">Ver treinos</button>`)}
      </div>

      <div class="card mt-16">
        <div class="secao-titulo" style="margin-top:0;"><h2>Treinos por semana (mês)</h2></div>
        <div class="grafico-wrap"><canvas id="chart-treinos-mes"></canvas></div>
      </div>

      <div class="secao-titulo"><h2>Histórico</h2></div>
      <div class="lista-registro">${itens}</div>
    `);
    if (d.treinos.length) Charts.treinosPorSemana('chart-treinos-mes', d.treinos);
  },

  modalNovoTreino() {
    this.abrirModal('Registrar treino', `
      <div class="campo-linha">
        <div class="campo"><label>Data</label><input type="date" id="f-data" value="${Calc.hojeISO()}"></div>
        <div class="campo"><label>Tipo</label>
          <select id="f-tipo">${this.TIPOS_TREINO.map(t => `<option>${t}</option>`).join('')}</select>
        </div>
      </div>
      <div class="campo-linha">
        <div class="campo"><label>Tempo (min)</label><input type="number" id="f-tempo" placeholder="Ex: 40"></div>
        <div class="campo"><label>Calorias estimadas</label><input type="number" id="f-calorias" placeholder="Ex: 250"></div>
      </div>
      <div class="campo"><label>Observações</label><textarea id="f-obs" rows="2"></textarea></div>
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarNovoTreino()">Salvar</button>
    `);
  },

  salvarNovoTreino() {
    const data = document.getElementById('f-data').value;
    if (!data) { this.toast('Informe a data.'); return; }
    Storage.data.treinos.push({
      id: uid(), data, tipo: document.getElementById('f-tipo').value,
      tempo: parseInt(document.getElementById('f-tempo').value) || 0,
      calorias: parseInt(document.getElementById('f-calorias').value) || 0,
      obs: document.getElementById('f-obs').value
    });
    Storage.salvar();
    this.fecharModal();
    this.toast('Treino registrado! 💪');
    this.verificarConquistas();
    this.renderizarPagina();
  },

  excluirTreino(id) {
    this.confirmar('Deseja excluir este treino?', () => {
      Storage.data.treinos = Storage.data.treinos.filter(x => x.id !== id);
      Storage.salvar();
      this.toast('Treino excluído.');
      this.renderizarPagina();
    });
  },

  /* ================= TREINO EM CASA ================= */
  renderTreinoCasa() {
    const treinos = Storage.data.treinosCasa;
    const cards = treinos.map(t => {
      const feitos = t.exercicios.filter(e => e.feito).length;
      return `<div class="card">
        <div class="secao-titulo" style="margin-top:0;">
          <h2>${t.nome}</h2>
          <span class="tag rose">${t.tempoTotal} · ~${t.calorias} kcal</span>
        </div>
        <div class="texto-sec mt-8"><strong>Aquecimento:</strong> ${t.aquecimento}</div>
        <div class="lista-registro mt-16">
          ${t.exercicios.map((e, i) => `
            <div class="item-registro">
              <div class="principal">
                <div class="titulo">${e.nome}</div>
                <div class="detalhe">${e.series} · descanso ${e.descanso}</div>
              </div>
              <button class="btn-icone ${e.feito ? 'ativo' : ''}" style="${e.feito ? 'background:var(--verde-suave);color:#fff;' : ''}" onclick="UI.toggleExercicioCasa('${t.id}', ${i})">${e.feito ? '✓' : ''}</button>
            </div>`).join('')}
        </div>
        <div class="progresso-track mt-16"><div class="progresso-fill" style="width:${(feitos/t.exercicios.length)*100}%"></div></div>
        <button class="btn btn-secundario w-full mt-16" onclick="UI.concluirTreinoCasa('${t.id}')">Marcar treino como concluído hoje</button>
      </div>`;
    }).join('');

    this.setMain(`
      <div class="topbar">
        <div><h1>Treino em casa</h1><div class="data-hoje">Treinos completos com peso corporal, sem equipamentos</div></div>
      </div>
      <div class="grid grid-2">${cards}</div>
    `);
  },

  toggleExercicioCasa(treinoId, idx) {
    const t = Storage.data.treinosCasa.find(x => x.id === treinoId);
    t.exercicios[idx].feito = !t.exercicios[idx].feito;
    Storage.salvar();
    this.renderizarPagina();
  },

  concluirTreinoCasa(treinoId) {
    const t = Storage.data.treinosCasa.find(x => x.id === treinoId);
    Storage.data.treinos.push({
      id: uid(), data: Calc.hojeISO(), tipo: 'Treino em casa',
      tempo: parseInt(t.tempoTotal) || 30, calorias: t.calorias,
      obs: t.nome
    });
    t.exercicios.forEach(e => e.feito = false);
    Storage.salvar();
    this.toast('Treino em casa concluído e registrado! 🎉');
    this.verificarConquistas();
    this.renderizarPagina();
  },

  /* ================= EVOLUÇÃO ================= */
  renderEvolucao() {
    const d = Storage.data;
    const cfg = d.config;
    const ultima = Calc.pesoAtual(d.pesagens);
    const pesoAtualVal = ultima ? ultima.peso : cfg.pesoInicial;
    const kgPerdidos = Calc.kgPerdidos(cfg.pesoInicial, pesoAtualVal);
    const kgFaltam = Calc.kgFaltam(pesoAtualVal, cfg.pesoMeta);
    const ritmo = Calc.ritmoSemanal(d.pesagens);
    const previsao = Calc.previsaoMeta(d.pesagens, cfg.pesoMeta);
    const percMeta = Calc.percentualMeta(cfg.pesoInicial, pesoAtualVal, cfg.pesoMeta);

    this.setMain(`
      <div class="topbar"><div><h1>Evolução</h1><div class="data-hoje">Sua jornada completa em um só lugar</div></div></div>

      <div class="grid grid-4">
        ${this.statCard('🚩', 'Peso inicial', `${cfg.pesoInicial.toFixed(1)} kg`, '')}
        ${this.statCard('⚖️', 'Peso atual', `${pesoAtualVal.toFixed(1)} kg`, '')}
        ${this.statCard('📉', 'Total perdido', `${kgPerdidos.toFixed(1)} kg`, '')}
        ${this.statCard('🎯', 'Falta para a meta', `${kgFaltam.toFixed(1)} kg`, '')}
      </div>

      <div class="card mt-16">
        <div class="flex" style="justify-content:space-between;">
          <div><div class="rotulo texto-sec">Progresso</div><div class="valor">${percMeta.toFixed(0)}%</div></div>
          <div class="texto-sec text-center">
            Ritmo médio: <strong>${ritmo > 0 ? ritmo.toFixed(2) + ' kg/semana' : '—'}</strong><br>
            ${previsao ? (previsao.includes('Meta') ? previsao : 'Previsão da meta: ' + Calc.formatarData(previsao)) : 'Registre mais pesagens para prever a meta'}
          </div>
        </div>
        <div class="progresso-track mt-8"><div class="progresso-fill" style="width:${percMeta}%"></div></div>
      </div>

      <div class="card mt-16">
        <div class="secao-titulo" style="margin-top:0;"><h2>Linha de tendência do peso</h2></div>
        <div class="grafico-wrap"><canvas id="chart-evolucao-full"></canvas></div>
      </div>
      <div class="card mt-16">
        <div class="secao-titulo" style="margin-top:0;"><h2>Perda semanal</h2></div>
        <div class="grafico-wrap"><canvas id="chart-perda-full"></canvas></div>
      </div>
    `);
    if (d.pesagens.length) {
      Charts.evolucaoPeso('chart-evolucao-full', d.pesagens, cfg.pesoMeta);
      Charts.perdaSemanal('chart-perda-full', d.pesagens);
    }
  },

  /* ================= TIMELINE ================= */
  renderTimeline() {
    const d = Storage.data;
    let eventos = [];
    d.consultas.forEach(c => eventos.push({ data: c.data, titulo: `Consulta — ${c.tipo}`, desc: c.peso ? `${c.peso} kg` : (c.obs || ''), icone: '🗓️' }));
    d.exames.forEach(e => eventos.push({ data: e.data, titulo: `Exame — ${e.tipo}`, desc: e.obs || '', icone: '🧪' }));
    d.pesagens.forEach(p => eventos.push({ data: p.data, titulo: `Pesagem — ${p.peso} kg`, desc: p.obs || '', icone: '⚖️' }));
    d.aplicacoes.forEach(a => eventos.push({ data: a.data, titulo: `Aplicação — Semana ${a.semana}`, desc: `${a.doseMl} ml / ${a.doseMg} mg`, icone: '💉' }));
    d.treinos.forEach(t => eventos.push({ data: t.data, titulo: `Treino — ${t.tipo}`, desc: t.obs || '', icone: '🏃‍♀️' }));

    eventos.sort((a, b) => new Date(b.data) - new Date(a.data));

    let html = eventos.map(ev => `
      <div class="timeline-item">
        <div class="data">${Calc.formatarData(ev.data)}</div>
        <div class="titulo">${ev.icone} ${ev.titulo}</div>
        <div class="desc">${ev.desc}</div>
      </div>`).join('');
    if (!eventos.length) html = this.vazioEstado('🕰️', 'Sua linha do tempo aparecerá aqui conforme você registrar dados.');

    this.setMain(`
      <div class="topbar"><div><h1>Linha do tempo</h1><div class="data-hoje">Todos os seus registros, em ordem cronológica</div></div></div>
      <div class="card"><div class="timeline">${html}</div></div>
    `);
  },

  /* ================= METAS E CONQUISTAS ================= */
  CONQUISTAS_DISPONIVEIS: [
    { id: 'c1', nome: 'Primeira pesagem', icone: '⚖️', condicao: d => d.pesagens.length >= 1 },
    { id: 'c2', nome: '5kg eliminados', icone: '🔥', condicao: d => Calc.kgPerdidos(d.config.pesoInicial, Calc.pesoAtual(d.pesagens)?.peso || d.config.pesoInicial) >= 5 },
    { id: 'c3', nome: '10kg eliminados', icone: '🏅', condicao: d => Calc.kgPerdidos(d.config.pesoInicial, Calc.pesoAtual(d.pesagens)?.peso || d.config.pesoInicial) >= 10 },
    { id: 'c4', nome: 'Meta atingida', icone: '🏆', condicao: d => (Calc.pesoAtual(d.pesagens)?.peso || d.config.pesoInicial) <= d.config.pesoMeta },
    { id: 'c5', nome: '10 treinos realizados', icone: '💪', condicao: d => d.treinos.length >= 10 },
    { id: 'c6', nome: 'Hidratação em dia', icone: '💧', condicao: d => Object.values(d.agua.registros).some(ml => ml >= d.config.metaAguaMl) },
    { id: 'c7', nome: '7 dias seguidos de dieta registrada', icone: '🥗', condicao: d => UI.ultimosNDias(7).every(dia => d.dieta.registros[dia]) }
  ],

  verificarConquistas() {
    const d = Storage.data;
    this.CONQUISTAS_DISPONIVEIS.forEach(c => {
      if (c.condicao(d) && !d.conquistas.includes(c.id)) {
        d.conquistas.push(c.id);
        this.toast(`🎉 Nova conquista: ${c.nome}!`);
      }
    });
    Storage.salvar();
  },

  renderMetas() {
    const d = Storage.data;
    this.verificarConquistas();
    const medalhas = this.CONQUISTAS_DISPONIVEIS.map(c => {
      const conquistada = d.conquistas.includes(c.id);
      return `<div class="medalha ${conquistada ? '' : 'bloqueada'}">
        <div class="icone">${c.icone}</div>
        <div class="nome">${c.nome}</div>
      </div>`;
    }).join('');

    const metas = d.metas.map(m => `
      <div class="item-registro">
        <div class="principal">
          <div class="titulo">${m.label}</div>
          <div class="detalhe">Tipo: ${m.tipo}</div>
        </div>
        <div class="acoes">
          <span class="tag ${m.concluida ? 'verde' : 'rose'}">${m.concluida ? 'Concluída' : 'Em progresso'}</span>
          <button class="btn-icone" onclick="UI.excluirMeta('${m.id}')">🗑️</button>
        </div>
      </div>`).join('');

    this.setMain(`
      <div class="topbar">
        <div><h1>Metas e conquistas</h1><div class="data-hoje">Sua motivação para continuar</div></div>
        <button class="btn btn-primario" onclick="UI.modalNovaMeta()">+ Nova meta</button>
      </div>
      <div class="secao-titulo"><h2>Conquistas</h2></div>
      <div class="grid grid-4">${medalhas}</div>
      <div class="secao-titulo"><h2>Metas cadastradas</h2></div>
      <div class="lista-registro">${metas || this.vazioEstado('🎯', 'Nenhuma meta cadastrada.')}</div>
    `);
  },

  modalNovaMeta() {
    this.abrirModal('Nova meta', `
      <div class="campo"><label>Descrição</label><input type="text" id="f-label" placeholder="Ex: Beber 2L de água todos os dias"></div>
      <div class="campo"><label>Tipo</label>
        <select id="f-tipo"><option value="peso">Peso</option><option value="treinos">Treinos</option><option value="agua">Água</option><option value="dieta">Dieta</option><option value="outro">Outro</option></select>
      </div>
      <div class="campo"><label>Valor alvo (opcional)</label><input type="number" id="f-alvo"></div>
    `, `
      <button class="btn btn-secundario" onclick="UI.fecharModal()">Cancelar</button>
      <button class="btn btn-primario" onclick="UI.salvarNovaMeta()">Salvar</button>
    `);
  },

  salvarNovaMeta() {
    const label = document.getElementById('f-label').value;
    if (!label) { this.toast('Descreva sua meta.'); return; }
    Storage.data.metas.push({
      id: uid(), label, tipo: document.getElementById('f-tipo').value,
      valorAlvo: parseFloat(document.getElementById('f-alvo').value) || null, concluida: false
    });
    Storage.salvar();
    this.fecharModal();
    this.toast('Meta adicionada!');
    this.renderizarPagina();
  },

  excluirMeta(id) {
    this.confirmar('Excluir esta meta?', () => {
      Storage.data.metas = Storage.data.metas.filter(x => x.id !== id);
      Storage.salvar();
      this.renderizarPagina();
    });
  },

  /* ================= RELATÓRIOS ================= */
  renderRelatorios() {
    this.setMain(`
      <div class="topbar"><div><h1>Relatórios</h1><div class="data-hoje">Gere um PDF completo para levar à sua consulta</div></div></div>
      <div class="card">
        <p class="texto-sec">O relatório inclui: resumo geral, evolução do peso, dieta, treinos, aplicações, consultas, exames e observações.</p>
        <div class="flex gap-12 mt-24" style="flex-wrap:wrap;">
          <button class="btn btn-primario" onclick="Reports.gerarPdfCompleto()">📄 Gerar relatório em PDF</button>
          <button class="btn btn-secundario" onclick="Reports.gerarExcel()">📊 Exportar Excel</button>
        </div>
      </div>
      <div class="secao-titulo"><h2>Backup dos dados</h2></div>
      <div class="card">
        <p class="texto-sec">Seus dados ficam salvos apenas neste navegador. Faça backups regularmente para não perder nada.</p>
        <div class="flex gap-12 mt-16" style="flex-wrap:wrap;">
          <button class="btn btn-secundario" onclick="Storage.exportarBackup(); UI.toast('Backup exportado!')">⬇️ Exportar backup (.json)</button>
          <label class="btn btn-secundario" style="cursor:pointer;">⬆️ Importar backup
            <input type="file" accept=".json" style="display:none;" onchange="UI.importarBackupArquivo(this)">
          </label>
        </div>
      </div>
    `);
  },

  importarBackupArquivo(input) {
    if (!input.files.length) return;
    this.confirmar('Importar este backup substituirá todos os dados atuais. Deseja continuar?', () => {
      Storage.importarBackup(input.files[0], (ok) => {
        if (ok) { this.toast('Backup importado com sucesso!'); this.renderizarPagina(); }
        else this.toast('Erro ao importar o arquivo.');
      });
    });
  },

  /* ================= CONFIGURAÇÕES ================= */
  renderConfiguracoes() {
    const cfg = Storage.data.config;
    this.setMain(`
      <div class="topbar"><div><h1>Configurações</h1><div class="data-hoje">Ajuste seus dados e preferências</div></div></div>

      <div class="card">
        <h2 class="mt-8" style="margin-bottom:16px;">Dados gerais</h2>
        <div class="campo"><label>Nome</label><input type="text" id="cfg-nome" value="${cfg.nome || ''}"></div>
        <div class="campo-linha">
          <div class="campo"><label>Peso inicial (kg)</label><input type="number" step="0.1" id="cfg-pesoInicial" value="${cfg.pesoInicial}"></div>
          <div class="campo"><label>Peso meta (kg)</label><input type="number" step="0.1" id="cfg-pesoMeta" value="${cfg.pesoMeta}"></div>
        </div>
        <div class="campo-linha">
          <div class="campo"><label>Altura (m)</label><input type="number" step="0.01" id="cfg-altura" value="${cfg.altura}"></div>
          <div class="campo"><label>Sexo</label>
            <select id="cfg-sexo"><option value="feminino" ${cfg.sexo==='feminino'?'selected':''}>Feminino</option><option value="masculino" ${cfg.sexo==='masculino'?'selected':''}>Masculino</option></select>
          </div>
        </div>
        <div class="campo"><label>Data de início do tratamento</label><input type="date" id="cfg-dataInicio" value="${cfg.dataInicio}"></div>
      </div>

      <div class="card mt-16">
        <h2 style="margin-bottom:16px;">Metas</h2>
        <div class="campo-linha">
          <div class="campo"><label>Meta semanal de perda (kg)</label><input type="number" step="0.1" id="cfg-metaSemanal" value="${cfg.metaSemanalKg}"></div>
          <div class="campo"><label>Meta de água (ml)</label><input type="number" step="50" id="cfg-metaAgua" value="${cfg.metaAguaMl}"></div>
        </div>
        <div class="campo"><label>Meta de treinos por semana</label><input type="number" id="cfg-metaTreinos" value="${cfg.metaTreinosSemana}"></div>
      </div>

      <div class="card mt-16">
        <h2 style="margin-bottom:16px;">Aparência</h2>
        <div class="campo-linha">
          <div class="campo"><label>Tema</label>
            <select id="cfg-tema"><option value="claro" ${cfg.tema==='claro'?'selected':''}>Claro</option><option value="escuro" ${cfg.tema==='escuro'?'selected':''}>Escuro</option></select>
          </div>
          <div class="campo"><label>Tamanho da fonte</label>
            <select id="cfg-fonte">
              <option value="pequeno" ${cfg.tamanhoFonte==='pequeno'?'selected':''}>Pequeno</option>
              <option value="medio" ${cfg.tamanhoFonte==='medio'?'selected':''}>Médio</option>
              <option value="grande" ${cfg.tamanhoFonte==='grande'?'selected':''}>Grande</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card mt-16">
        <h2 style="margin-bottom:8px;">Sincronização entre aparelhos</h2>
        <p class="texto-sec">Use o mesmo código em todos os aparelhos onde quiser ver os mesmos dados. Guarde esse código em local seguro — quem tiver o código consegue ver e editar seus dados.</p>
        <div id="area-sync" class="mt-16"></div>
      </div>

      <button class="btn btn-primario w-full mt-16" onclick="UI.salvarConfiguracoes()">Salvar configurações</button>

      <div class="card mt-24">
        <h2 style="margin-bottom:12px;">Dados de exemplo e zona de risco</h2>
        <div class="flex gap-12 mt-8" style="flex-wrap:wrap;">
          <button class="btn btn-secundario" onclick="UI.confirmarRestaurarExemplo()">🔄 Restaurar dados de exemplo</button>
          <button class="btn btn-perigo" onclick="UI.confirmarLimparTudo()">🗑️ Apagar todos os dados</button>
        </div>
      </div>
    `);
    this.renderAreaSync();
  },

  renderAreaSync() {
    const area = document.getElementById('area-sync');
    if (!area) return;

    if (!Cloud.configurado()) {
      area.innerHTML = `<div class="tag amarelo">⚠️ Sincronização ainda não configurada pelo desenvolvedor (falta preencher js/firebase-config.js)</div>`;
      return;
    }

    if (Cloud.ativo) {
      area.innerHTML = `
        <div class="tag verde">🟢 Sincronização ativa</div>
        <div class="campo mt-16"><label>Seu código de sincronização</label><input type="text" id="sync-codigo-atual" value="${Cloud.codigo}" readonly></div>
        <div class="flex gap-12 mt-8" style="flex-wrap:wrap;">
          <button class="btn btn-secundario" onclick="UI.sincronizarAgora()">🔄 Sincronizar agora</button>
          <button class="btn btn-perigo" onclick="UI.desconectarSync()">Desconectar deste aparelho</button>
        </div>
      `;
    } else {
      area.innerHTML = `
        <div class="tag rose">🔴 Sincronização desativada neste aparelho</div>
        <div class="campo mt-16"><label>Código de sincronização</label><input type="text" id="sync-codigo-novo" placeholder="Crie um código único, ex: lais-evoluir-8k2p9x"></div>
        <button class="btn btn-primario mt-8" onclick="UI.conectarSync()">Conectar</button>
        <p class="texto-sec mt-8">Dica: crie um código longo e só seu (letras, números). Use o mesmo código em todos os aparelhos.</p>
      `;
    }
  },

  conectarSync() {
    const codigo = document.getElementById('sync-codigo-novo').value;
    const resultado = Cloud.conectar(codigo);
    if (!resultado.ok) { this.toast(resultado.msg); return; }
    this.toast('Conectando e sincronizando...');
    Cloud.sincronizarNaAbertura(Storage.data).then(r => {
      Storage.data = r.dados;
      Storage._garantirEstrutura();
      Storage.salvar();
      this.toast(r.origem === 'nuvem' ? 'Dados recebidos da nuvem! ☁️' : 'Dados enviados para a nuvem! ☁️');
      this.renderizarPagina();
    });
  },

  desconectarSync() {
    this.confirmar('Desconectar a sincronização neste aparelho? Seus dados locais continuam salvos aqui, mas pararão de se atualizar automaticamente com os outros aparelhos.', () => {
      Cloud.desconectar();
      this.toast('Sincronização desconectada.');
      this.renderizarPagina();
    });
  },

  sincronizarAgora() {
    this.toast('Sincronizando...');
    Cloud.sincronizarNaAbertura(Storage.data).then(r => {
      Storage.data = r.dados;
      Storage._garantirEstrutura();
      Storage.salvar();
      this.toast(r.origem === 'nuvem' ? 'Dados atualizados a partir da nuvem! ☁️' : 'Tudo sincronizado! ☁️');
      this.renderizarPagina();
    });
  },

  salvarConfiguracoes() {
    const cfg = Storage.data.config;
    cfg.nome = document.getElementById('cfg-nome').value;
    cfg.pesoInicial = parseFloat(document.getElementById('cfg-pesoInicial').value) || cfg.pesoInicial;
    cfg.pesoMeta = parseFloat(document.getElementById('cfg-pesoMeta').value) || cfg.pesoMeta;
    cfg.altura = parseFloat(document.getElementById('cfg-altura').value) || cfg.altura;
    cfg.sexo = document.getElementById('cfg-sexo').value;
    cfg.dataInicio = document.getElementById('cfg-dataInicio').value || cfg.dataInicio;
    cfg.metaSemanalKg = parseFloat(document.getElementById('cfg-metaSemanal').value) || cfg.metaSemanalKg;
    cfg.metaAguaMl = parseFloat(document.getElementById('cfg-metaAgua').value) || cfg.metaAguaMl;
    cfg.metaTreinosSemana = parseInt(document.getElementById('cfg-metaTreinos').value) || cfg.metaTreinosSemana;
    cfg.tema = document.getElementById('cfg-tema').value;
    cfg.tamanhoFonte = document.getElementById('cfg-fonte').value;
    Storage.salvar();
    App.aplicarPreferencias();
    this.toast('Configurações salvas!');
  },

  confirmarRestaurarExemplo() {
    this.confirmar('Isso substituirá seus dados atuais pelos dados de exemplo. Deseja continuar?', () => {
      Storage.restaurarExemplo();
      this.toast('Dados de exemplo restaurados.');
      App.aplicarPreferencias();
      this.renderizarPagina();
    });
  },

  confirmarLimparTudo() {
    this.confirmar('Isso apagará TODOS os seus dados permanentemente. Deseja continuar?', () => {
      Storage.limparTudo();
      this.toast('Todos os dados foram apagados.');
      this.irPara('dashboard');
    });
  }
};

/* ============================================================
   CHARTS.JS
   Funções para desenhar gráficos com Chart.js.
   Mantém uma referência de cada instância para poder destruir
   e redesenhar sem vazar memória.
   ============================================================ */

const Charts = {
  instancias: {},

  _corRose: '#C98E93',
  _corRoseClaro: '#D8B4B6',
  _corCinza: '#666666',

  _destruir(id) {
    if (this.instancias[id]) {
      this.instancias[id].destroy();
      delete this.instancias[id];
    }
  },

  _opcoesBase(temEixoY = true) {
    const corTexto = getComputedStyle(document.body).getPropertyValue('--texto-secundario') || this._corCinza;
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false, labels: { color: corTexto } },
        tooltip: {
          backgroundColor: '#3D3A39',
          padding: 10,
          cornerRadius: 10,
          titleFont: { family: 'Inter' },
          bodyFont: { family: 'Inter' }
        }
      },
      scales: temEixoY ? {
        x: { grid: { display: false }, ticks: { color: corTexto, font: { family: 'Inter', size: 11 } } },
        y: { grid: { color: 'rgba(102,102,102,0.08)' }, ticks: { color: corTexto, font: { family: 'Inter', size: 11 } } }
      } : {}
    };
  },

  /* Gráfico de evolução de peso (linha) com linha de tendência e meta */
  evolucaoPeso(canvasId, pesagens, pesoMeta) {
    this._destruir(canvasId);
    const ord = Calc.pesagensOrdenadas(pesagens);
    const labels = ord.map(p => Calc.formatarData(p.data));
    const dados = ord.map(p => p.peso);
    const metaLinha = ord.map(() => pesoMeta);

    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    this.instancias[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Peso (kg)',
            data: dados,
            borderColor: this._corRose,
            backgroundColor: 'rgba(201,142,147,0.12)',
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: '#fff',
            pointBorderColor: this._corRose,
            pointBorderWidth: 2,
            borderWidth: 2.5
          },
          {
            label: 'Meta',
            data: metaLinha,
            borderColor: this._corRoseClaro,
            borderDash: [6, 6],
            pointRadius: 0,
            borderWidth: 1.5,
            fill: false
          }
        ]
      },
      options: this._opcoesBase()
    });
  },

  /* Gráfico de barras: perda semanal (kg) */
  perdaSemanal(canvasId, pesagens) {
    this._destruir(canvasId);
    const medias = Calc.mediaSemanal(pesagens);
    const labels = medias.map(m => m.semana.split('-')[1]);
    const dados = medias.map((m, i) => i === 0 ? 0 : Calc.arredondar(medias[i - 1].media - m.media, 2));

    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instancias[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Perda semanal (kg)',
          data: dados,
          backgroundColor: dados.map(v => v >= 0 ? this._corRose : '#D98E8E'),
          borderRadius: 8,
          maxBarThickness: 34
        }]
      },
      options: this._opcoesBase()
    });
  },

  /* Gráfico genérico de linha para um marcador de exame */
  marcadorExame(canvasId, pontos, unidade) {
    this._destruir(canvasId);
    const ord = [...pontos].sort((a, b) => new Date(a.data) - new Date(b.data));
    const labels = ord.map(p => Calc.formatarData(p.data));
    const dados = ord.map(p => p.valor);

    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instancias[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: unidade || '',
          data: dados,
          borderColor: this._corRose,
          backgroundColor: 'rgba(201,142,147,0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 4,
          borderWidth: 2
        }]
      },
      options: this._opcoesBase()
    });
  },

  /* Gráfico de composição corporal (massa magra x gorda) ao longo do tempo */
  composicaoCorporal(canvasId, medidas) {
    this._destruir(canvasId);
    const ord = [...medidas].sort((a, b) => new Date(a.data) - new Date(b.data));
    const labels = ord.map(m => Calc.formatarData(m.data));
    const magra = ord.map(m => m.massaMagra || null);
    const gorda = ord.map(m => m.massaGorda || null);

    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instancias[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'Massa magra (kg)', data: magra, borderColor: '#8FBF9F', backgroundColor: 'rgba(143,191,159,.12)', fill: true, tension: .3, pointRadius: 4, borderWidth: 2 },
          { label: 'Massa gorda (kg)', data: gorda, borderColor: '#D98E8E', backgroundColor: 'rgba(217,142,142,.12)', fill: true, tension: .3, pointRadius: 4, borderWidth: 2 }
        ]
      },
      options: { ...this._opcoesBase(), plugins: { ...this._opcoesBase().plugins, legend: { display: true, position: 'bottom' } } }
    });
  },

  /* Gráfico mensal de treinos (barras por semana) */
  treinosPorSemana(canvasId, treinos) {
    this._destruir(canvasId);
    const grupos = {};
    treinos.forEach(t => {
      const chave = Calc.chaveSemana(t.data);
      grupos[chave] = (grupos[chave] || 0) + 1;
    });
    const chaves = Object.keys(grupos).sort();
    const labels = chaves.map(k => k.split('-')[1]);
    const dados = chaves.map(k => grupos[k]);

    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instancias[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: { labels, datasets: [{ label: 'Treinos', data: dados, backgroundColor: this._corRoseClaro, borderRadius: 8, maxBarThickness: 30 }] },
      options: this._opcoesBase()
    });
  },

  /* Donut simples para percentual (adesão à dieta, água, etc.) */
  donutPercentual(canvasId, percentual, corPrincipal) {
    this._destruir(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instancias[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        datasets: [{
          data: [percentual, 100 - percentual],
          backgroundColor: [corPrincipal || this._corRose, 'rgba(102,102,102,0.08)'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '75%',
        plugins: { legend: { display: false }, tooltip: { enabled: false } }
      }
    });
  }
};

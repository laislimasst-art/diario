/* ============================================================
   STORAGE.JS
   Camada de persistência local (LocalStorage).
   Responsável por: modelo de dados, salvar/carregar, seed inicial,
   exportar/importar backup em JSON.
   ============================================================ */

const STORAGE_KEY = 'evoluir_app_data_v1';

/* ---------- Modelo de dados padrão ---------- */
function modeloVazio() {
  return {
    config: {
      nome: '',
      pesoInicial: 83.5,
      pesoMeta: 65,
      altura: 1.65,
      sexo: 'feminino',
      dataInicio: '2026-06-26',
      metaSemanalKg: 0.5,
      metaAguaMl: 2500,
      metaTreinosSemana: 3,
      nutricionista: 'Débora Venceslau — Nutrição Esportiva Funcional',
      proximaRevisaoDieta: '2026-08-16',
      diasPesagem: ['quarta'],
      diasAplicacao: ['sexta'],
      notificacoes: true,
      tema: 'claro',
      tamanhoFonte: 'medio'
    },
    pesagens: [],
    aplicacoes: [],
    consultas: [],
    exames: [],
    medidas: [],
    dieta: {
      refeicoes: [
        {
          id: 'ref1', nome: 'Café da manhã', horario: '07:30',
          descricao: 'Café/Chá + 1 fatia de pão integral (fermentação natural) + 1 ovo ou 1 fatia de queijo minas. OU Café/Chá + Aveioca + Creme de ricota.'
        },
        {
          id: 'ref2', nome: 'Almoço', horario: '12:30',
          descricao: 'Proteína: 1 filé/pedaço (100g) assado, grelhado ou cozido — frango sem pele, peixe, suíno ou carne bovina magra. Legumes: 4 colh. sopa. Verduras à vontade (pouco azeite/sal). Fruta: 1 laranja com bagaço ou tangerina.'
        },
        {
          id: 'ref3', nome: 'Lanche da tarde', horario: '16:00',
          descricao: 'Iogurte natural desnatado + maçã picada. OU 30g de whey protein isolado. OU 1 ovo cozido + fruta.'
        },
        {
          id: 'ref4', nome: 'Jantar', horario: '19:30',
          descricao: 'Proteína: 100g (frango, carne ou ovos). Carboidrato: 100g (batata doce, arroz integral, batata inglesa, aipim ou inhame). Legumes: 100g. Vegetais à vontade.'
        }
      ],
      registros: {} // { '2026-07-10': { ref1: 'cumpri'|'nao'|'parcial', obs:{ref1:'...'} } }
    },

    suplementos: [
      { id: 's1', nome: 'Creatina monohidratada', dose: '3g pela manhã, diluída em água', obs: 'Marcas: Nutrify, Vitafor' },
      { id: 's2', nome: 'Vitamina D', dose: 'Dprev 7.000 UI — 3x por semana', obs: '' },
      { id: 's3', nome: 'Ômega 3', dose: '2 cápsulas após o almoço', obs: '' },
      { id: 's4', nome: 'Fitoterápico', dose: '1 dose pela manhã (manipulado)', obs: '' }
    ],
    agua: {
      registros: {} // { '2026-07-10': ml }
    },
    treinos: [],
    metas: [
      { id: 'm1', tipo: 'peso', label: 'Chegar a 65kg', valorAlvo: 65, concluida: false },
      { id: 'm2', tipo: 'treinos', label: '3 treinos por semana', valorAlvo: 3, concluida: false },
      { id: 'm3', tipo: 'agua', label: 'Beber 2L de água por dia', valorAlvo: 2000, concluida: false }
    ],
    conquistas: [],
    treinosCasa: seedTreinosCasa()
  };
}

function seedTreinosCasa() {
  return [
    {
      id: 'A', nome: 'Treino A — Corpo inteiro',
      aquecimento: '5 min de polichinelo + rotação de ombros e quadril',
      tempoTotal: '35 min', calorias: 220,
      exercicios: [
        { nome: 'Agachamento livre', series: '3x15', descanso: '45s', feito: false },
        { nome: 'Flexão de braço (joelhos se necessário)', series: '3x10', descanso: '45s', feito: false },
        { nome: 'Afundo alternado', series: '3x12 cada perna', descanso: '45s', feito: false },
        { nome: 'Prancha abdominal', series: '3x30s', descanso: '30s', feito: false },
        { nome: 'Elevação de quadril (glúteo ponte)', series: '3x15', descanso: '30s', feito: false }
      ]
    },
    {
      id: 'B', nome: 'Treino B — Inferiores e glúteos',
      aquecimento: '5 min de marcha estacionária + mobilidade de quadril',
      tempoTotal: '30 min', calorias: 200,
      exercicios: [
        { nome: 'Agachamento sumô', series: '3x15', descanso: '45s', feito: false },
        { nome: 'Elevação pélvica unilateral', series: '3x10 cada lado', descanso: '45s', feito: false },
        { nome: 'Cadeira invisível (wall sit)', series: '3x30s', descanso: '30s', feito: false },
        { nome: 'Panturrilha em pé', series: '3x20', descanso: '30s', feito: false },
        { nome: 'Abdução de quadril deitada', series: '3x15 cada lado', descanso: '30s', feito: false }
      ]
    },
    {
      id: 'C', nome: 'Treino C — Superiores e core',
      aquecimento: '5 min de circundação de braços + gato-camelo',
      tempoTotal: '30 min', calorias: 190,
      exercicios: [
        { nome: 'Flexão inclinada (mãos elevadas)', series: '3x12', descanso: '45s', feito: false },
        { nome: 'Tríceps no banco/cadeira', series: '3x12', descanso: '45s', feito: false },
        { nome: 'Prancha lateral', series: '3x20s cada lado', descanso: '30s', feito: false },
        { nome: 'Superman (lombar)', series: '3x15', descanso: '30s', feito: false },
        { nome: 'Abdominal remador', series: '3x15', descanso: '30s', feito: false }
      ]
    },
    {
      id: 'D', nome: 'Treino D — Funcional e cardio leve',
      aquecimento: '5 min de corrida estacionária leve',
      tempoTotal: '35 min', calorias: 250,
      exercicios: [
        { nome: 'Burpee adaptado', series: '3x10', descanso: '45s', feito: false },
        { nome: 'Mountain climber', series: '3x30s', descanso: '30s', feito: false },
        { nome: 'Agachamento com salto (baixo impacto se preferir)', series: '3x12', descanso: '45s', feito: false },
        { nome: 'Prancha com toque no ombro', series: '3x30s', descanso: '30s', feito: false },
        { nome: 'Polichinelo', series: '3x30s', descanso: '30s', feito: false }
      ]
    }
  ];
}

/* ---------- Dados de exemplo fornecidos pela usuária ---------- */
function seedDadosIniciais() {
  const dados = modeloVazio();

  dados.consultas.push({
    id: uid(), data: '2026-06-23', tipo: 'Endocrinologista',
    peso: 83.5, obs: 'Consulta inicial', condutas: 'Início de acompanhamento',
    recomendacoes: '', medicamentos: ''
  });

  dados.aplicacoes.push({
    id: uid(), data: '2026-06-26', semana: 1, doseMl: 2.5, doseMg: 15,
    medicamento: 'TG', local: '', obs: 'Início do tratamento'
  });
  dados.pesagens.push({ id: uid(), data: '2026-06-26', peso: 83.5, obs: 'Início do tratamento (TG)' });

  dados.exames.push({
    id: uid(), data: '2026-06-29', tipo: 'Exames laboratoriais',
    valores: {}, arquivoNome: '', obs: 'Exames anexados posteriormente'
  });

  dados.consultas.push({
    id: uid(), data: '2026-07-02', tipo: 'Nutricionista',
    peso: 80.3, obs: 'Consulta com Débora Venceslau — plano alimentar entregue. Retorno em 45 dias.',
    condutas: 'Prescrição de plano alimentar, suplementação e hidratação (2,5L/dia).',
    recomendacoes: 'Migrar sal convencional para sal integral. Adoçantes naturais: stevia, eritritol, xilitol, taumatina.',
    medicamentos: 'Creatina 3g/dia, Vitamina D 7.000UI (3x/semana), Ômega 3, Fitoterápico manipulado'
  });
  dados.pesagens.push({ id: uid(), data: '2026-07-02', peso: 80.3, obs: 'Consulta com nutricionista' });

  dados.aplicacoes.push({
    id: uid(), data: '2026-07-03', semana: 2, doseMl: 2.5, doseMg: 15,
    medicamento: 'TG', local: '', obs: ''
  });

  dados.aplicacoes.push({
    id: uid(), data: '2026-07-10', semana: 3, doseMl: 2.5, doseMg: 15,
    medicamento: 'TG', local: '', obs: ''
  });
  dados.pesagens.push({ id: uid(), data: '2026-07-10', peso: 78.6, obs: 'Aplicação semana 3' });

  return dados;
}

/* ---------- Utilitário de ID ---------- */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------- Camada de persistência ---------- */
const Storage = {
  data: null,

  carregar() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        this.data = JSON.parse(raw);
        this._garantirEstrutura();
      } catch (e) {
        console.error('Erro ao carregar dados, iniciando com dados de exemplo.', e);
        this.data = seedDadosIniciais();
        this.salvar();
      }
    } else {
      this.data = seedDadosIniciais();
      this.salvar();
    }
    return this.data;
  },

  // Garante que backups antigos/incompletos ganhem campos novos sem quebrar
  _garantirEstrutura() {
    const vazio = modeloVazio();
    for (const chave in vazio) {
      if (!(chave in this.data)) this.data[chave] = vazio[chave];
    }
    if (!this.data.dieta) this.data.dieta = vazio.dieta;
    if (!this.data.agua) this.data.agua = vazio.agua;
    if (!this.data.treinosCasa || this.data.treinosCasa.length === 0) this.data.treinosCasa = vazio.treinosCasa;
    if (!this.data.suplementos) this.data.suplementos = vazio.suplementos;
  },

  salvar() {
    this.data._syncMeta = { atualizadoEm: new Date().toISOString() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    if (typeof Cloud !== 'undefined') Cloud.enviarComAtraso(this.data);
  },

  restaurarExemplo() {
    this.data = seedDadosIniciais();
    this.salvar();
  },

  limparTudo() {
    this.data = modeloVazio();
    this.salvar();
  },

  exportarBackup() {
    const blob = new Blob([JSON.stringify(this.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dataStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `backup_evoluir_${dataStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  importarBackup(file, callback) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const novosDados = JSON.parse(e.target.result);
        this.data = novosDados;
        this._garantirEstrutura();
        this.salvar();
        callback(true);
      } catch (err) {
        console.error(err);
        callback(false);
      }
    };
    reader.readAsText(file);
  }
};

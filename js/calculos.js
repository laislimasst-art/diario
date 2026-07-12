/* ============================================================
   CALCULOS.JS
   Funções puras de cálculo usadas em todo o sistema.
   ============================================================ */

const Calc = {

  /* ---------- Datas ---------- */
  hojeISO() {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  },

  diffDias(dataInicioISO, dataFimISO) {
    const a = new Date(dataInicioISO + 'T00:00:00');
    const b = new Date(dataFimISO + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  },

  formatarData(iso) {
    if (!iso) return '';
    const [ano, mes, dia] = iso.split('-');
    return `${dia}/${mes}/${ano}`;
  },

  formatarDataExtensa(iso) {
    const dias = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
    const meses = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
    const d = new Date(iso + 'T00:00:00');
    return `${dias[d.getDay()]}, ${d.getDate()} de ${meses[d.getMonth()]}`;
  },

  semanaDoTratamento(dataInicioISO, dataAtualISO) {
    const dias = this.diffDias(dataInicioISO, dataAtualISO);
    return Math.max(1, Math.floor(dias / 7) + 1);
  },

  /* ---------- Peso / IMC ---------- */
  imc(pesoKg, alturaM) {
    if (!pesoKg || !alturaM) return 0;
    return pesoKg / (alturaM * alturaM);
  },

  classificacaoImc(imc) {
    if (imc < 18.5) return 'Abaixo do peso';
    if (imc < 25) return 'Peso adequado';
    if (imc < 30) return 'Sobrepeso';
    if (imc < 35) return 'Obesidade grau I';
    if (imc < 40) return 'Obesidade grau II';
    return 'Obesidade grau III';
  },

  pesoAtual(pesagens) {
    if (!pesagens || pesagens.length === 0) return null;
    const ordenadas = [...pesagens].sort((a, b) => new Date(a.data) - new Date(b.data));
    return ordenadas[ordenadas.length - 1];
  },

  pesagensOrdenadas(pesagens) {
    return [...pesagens].sort((a, b) => new Date(a.data) - new Date(b.data));
  },

  kgPerdidos(pesoInicial, pesoAtual) {
    return Math.max(0, pesoInicial - pesoAtual);
  },

  kgFaltam(pesoAtual, pesoMeta) {
    return Math.max(0, pesoAtual - pesoMeta);
  },

  percentualPerda(pesoInicial, pesoAtual) {
    if (!pesoInicial) return 0;
    return ((pesoInicial - pesoAtual) / pesoInicial) * 100;
  },

  percentualMeta(pesoInicial, pesoAtual, pesoMeta) {
    const totalAlvo = pesoInicial - pesoMeta;
    if (totalAlvo <= 0) return 100;
    const perdido = pesoInicial - pesoAtual;
    return Math.min(100, Math.max(0, (perdido / totalAlvo) * 100));
  },

  /* Ritmo semanal médio de perda (kg/semana) com base nas últimas pesagens */
  ritmoSemanal(pesagens) {
    const ord = this.pesagensOrdenadas(pesagens);
    if (ord.length < 2) return 0;
    const primeira = ord[0];
    const ultima = ord[ord.length - 1];
    const semanas = Math.max(1 / 7, this.diffDias(primeira.data, ultima.data) / 7);
    return (primeira.peso - ultima.peso) / semanas;
  },

  /* Estimativa de data para atingir a meta, com base no ritmo atual */
  previsaoMeta(pesagens, pesoMeta) {
    const ritmo = this.ritmoSemanal(pesagens);
    const atual = this.pesoAtual(pesagens);
    if (!atual || ritmo <= 0) return null;
    const kgRestante = atual.peso - pesoMeta;
    if (kgRestante <= 0) return 'Meta atingida! 🎉';
    const semanasRestantes = kgRestante / ritmo;
    const dataFutura = new Date();
    dataFutura.setDate(dataFutura.getDate() + Math.round(semanasRestantes * 7));
    return dataFutura.toISOString().slice(0, 10);
  },

  mediaSemanal(pesagens) {
    // agrupa pesagens por semana ISO e retorna média de peso por semana
    const grupos = {};
    this.pesagensOrdenadas(pesagens).forEach(p => {
      const semana = this.chaveSemana(p.data);
      if (!grupos[semana]) grupos[semana] = [];
      grupos[semana].push(p.peso);
    });
    return Object.entries(grupos).map(([semana, pesos]) => ({
      semana,
      media: pesos.reduce((a, b) => a + b, 0) / pesos.length
    }));
  },

  chaveSemana(dataISO) {
    const d = new Date(dataISO + 'T00:00:00');
    const primeiraJan = new Date(d.getFullYear(), 0, 1);
    const numDia = Math.floor((d - primeiraJan) / 86400000);
    const semana = Math.ceil((numDia + primeiraJan.getDay() + 1) / 7);
    return `${d.getFullYear()}-S${semana}`;
  },

  /* ---------- Dieta ---------- */
  adesaoDia(registroDia, totalRefeicoes) {
    if (!registroDia || totalRefeicoes === 0) return 0;
    let pontos = 0;
    Object.values(registroDia).forEach(status => {
      if (typeof status !== 'string') return;
      if (status === 'cumpri') pontos += 1;
      else if (status === 'parcial') pontos += 0.5;
    });
    return (pontos / totalRefeicoes) * 100;
  },

  corDia(percentual) {
    if (percentual >= 80) return 'verde';
    if (percentual >= 40) return 'amarelo';
    return 'vermelho';
  },

  /* ---------- Água ---------- */
  percentualAgua(mlConsumido, metaMl) {
    if (!metaMl) return 0;
    return Math.min(100, (mlConsumido / metaMl) * 100);
  },

  /* ---------- Genéricos ---------- */
  arredondar(valor, casas = 1) {
    const f = Math.pow(10, casas);
    return Math.round(valor * f) / f;
  },

  diferencaEntre(atual, anterior) {
    if (anterior === undefined || anterior === null) return null;
    return Calc.arredondar(atual - anterior, 1);
  }
};

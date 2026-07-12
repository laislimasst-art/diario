/* ============================================================
   RELATORIOS.JS
   Geração de relatório em PDF (jsPDF) e planilha Excel (SheetJS).
   ============================================================ */

const Reports = {

  gerarPdfCompleto() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const d = Storage.data;
    const cfg = d.config;
    const corRose = [201, 142, 147];
    const corTexto = [61, 58, 57];
    let y = 20;
    const margem = 15;
    const largura = doc.internal.pageSize.getWidth() - margem * 2;

    const novaPaginaSeNecessario = (altura = 10) => {
      if (y + altura > 280) { doc.addPage(); y = 20; }
    };

    // Cabeçalho
    doc.setFillColor(...corRose);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 26, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('Relatório de acompanhamento', margem, 16);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Gerado em ${Calc.formatarData(Calc.hojeISO())}${cfg.nome ? ' · ' + cfg.nome : ''}`, margem, 22);
    y = 36;
    doc.setTextColor(...corTexto);

    // Resumo geral
    const ultima = Calc.pesoAtual(d.pesagens);
    const pesoAtual = ultima ? ultima.peso : cfg.pesoInicial;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text('Resumo geral', margem, y); y += 7;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    const linhasResumo = [
      `Peso inicial: ${cfg.pesoInicial} kg      Peso atual: ${pesoAtual} kg      Meta: ${cfg.pesoMeta} kg`,
      `Total perdido: ${Calc.kgPerdidos(cfg.pesoInicial, pesoAtual).toFixed(1)} kg (${Calc.percentualPerda(cfg.pesoInicial, pesoAtual).toFixed(1)}%)`,
      `IMC atual: ${Calc.imc(pesoAtual, cfg.altura).toFixed(1)} — ${Calc.classificacaoImc(Calc.imc(pesoAtual, cfg.altura))}`,
      `Dias de tratamento: ${Calc.diffDias(cfg.dataInicio, Calc.hojeISO())}      Semana atual: ${Calc.semanaDoTratamento(cfg.dataInicio, Calc.hojeISO())}`
    ];
    linhasResumo.forEach(l => { doc.text(l, margem, y); y += 6; });
    y += 4;

    // Evolução de peso (tabela)
    novaPaginaSeNecessario(20);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text('Evolução do peso', margem, y); y += 4;
    const corpoPesagens = Calc.pesagensOrdenadas(d.pesagens).map(p => [Calc.formatarData(p.data), p.peso.toFixed(1) + ' kg', p.obs || '']);
    doc.autoTable({
      startY: y, margin: { left: margem, right: margem },
      head: [['Data', 'Peso', 'Observações']], body: corpoPesagens.length ? corpoPesagens : [['—', '—', 'Sem registros']],
      theme: 'striped', headStyles: { fillColor: corRose }, styles: { fontSize: 9 }
    });
    y = doc.lastAutoTable.finalY + 12;

    // Aplicações
    novaPaginaSeNecessario(20);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text('Aplicações / Medicação', margem, y); y += 4;
    const corpoAplic = d.aplicacoes.map(a => [Calc.formatarData(a.data), 'S' + a.semana, `${a.doseMl} ml / ${a.doseMg} mg`, a.medicamento || '']);
    doc.autoTable({
      startY: y, margin: { left: margem, right: margem },
      head: [['Data', 'Semana', 'Dose', 'Medicamento']], body: corpoAplic.length ? corpoAplic : [['—', '—', '—', 'Sem registros']],
      theme: 'striped', headStyles: { fillColor: corRose }, styles: { fontSize: 9 }
    });
    y = doc.lastAutoTable.finalY + 12;

    // Consultas
    novaPaginaSeNecessario(20);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text('Consultas', margem, y); y += 4;
    const corpoConsultas = d.consultas.map(c => [Calc.formatarData(c.data), c.tipo, c.peso ? c.peso + ' kg' : '', (c.condutas || '').slice(0, 60)]);
    doc.autoTable({
      startY: y, margin: { left: margem, right: margem },
      head: [['Data', 'Tipo', 'Peso', 'Condutas']], body: corpoConsultas.length ? corpoConsultas : [['—', '—', '—', 'Sem registros']],
      theme: 'striped', headStyles: { fillColor: corRose }, styles: { fontSize: 9 }
    });
    y = doc.lastAutoTable.finalY + 12;

    // Exames
    novaPaginaSeNecessario(20);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text('Exames', margem, y); y += 4;
    const corpoExames = [];
    d.exames.forEach(ex => {
      const valores = Object.entries(ex.valores || {}).map(([k, v]) => {
        const m = UI.MARCADORES_EXAME.find(mm => mm.chave === k);
        return m ? `${m.nome}: ${v} ${m.unidade}` : `${k}: ${v}`;
      }).join(' · ');
      corpoExames.push([Calc.formatarData(ex.data), ex.tipo, valores || (ex.obs || '—')]);
    });
    doc.autoTable({
      startY: y, margin: { left: margem, right: margem },
      head: [['Data', 'Tipo', 'Valores']], body: corpoExames.length ? corpoExames : [['—', '—', 'Sem registros']],
      theme: 'striped', headStyles: { fillColor: corRose }, styles: { fontSize: 8 }
    });
    y = doc.lastAutoTable.finalY + 12;

    // Dieta - adesão semanal
    novaPaginaSeNecessario(20);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text('Adesão à dieta (últimos 7 dias)', margem, y); y += 4;
    const dietaCorpo = UI.ultimosNDias(7).map(dia => {
      const perc = Calc.adesaoDia(d.dieta.registros[dia] || {}, d.dieta.refeicoes.length);
      return [Calc.formatarData(dia), perc.toFixed(0) + '%'];
    });
    doc.autoTable({
      startY: y, margin: { left: margem, right: margem },
      head: [['Data', 'Adesão']], body: dietaCorpo, theme: 'striped', headStyles: { fillColor: corRose }, styles: { fontSize: 9 }
    });
    y = doc.lastAutoTable.finalY + 12;

    // Treinos
    novaPaginaSeNecessario(20);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text('Treinos', margem, y); y += 4;
    const corpoTreinos = d.treinos.map(t => [Calc.formatarData(t.data), t.tipo, (t.tempo || 0) + ' min', (t.calorias || 0) + ' kcal']);
    doc.autoTable({
      startY: y, margin: { left: margem, right: margem },
      head: [['Data', 'Tipo', 'Tempo', 'Calorias']], body: corpoTreinos.length ? corpoTreinos : [['—', '—', '—', 'Sem registros']],
      theme: 'striped', headStyles: { fillColor: corRose }, styles: { fontSize: 9 }
    });

    // Suplementação
    if (d.suplementos && d.suplementos.length) {
      novaPaginaSeNecessario(20);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
      doc.text('Suplementação prescrita', margem, y); y += 4;
      const corpoSuplementos = d.suplementos.map(s => [s.nome, s.dose, s.obs || '']);
      doc.autoTable({
        startY: y, margin: { left: margem, right: margem },
        head: [['Suplemento', 'Dose', 'Observações']], body: corpoSuplementos,
        theme: 'striped', headStyles: { fillColor: corRose }, styles: { fontSize: 9 }
      });
    }

    doc.save(`relatorio_evolucao_${Calc.hojeISO()}.pdf`);
    UI.toast('Relatório em PDF gerado!');
  },

  gerarExcel() {
    const d = Storage.data;
    const wb = XLSX.utils.book_new();

    const abaPesagens = Calc.pesagensOrdenadas(d.pesagens).map(p => ({ Data: p.data, 'Peso (kg)': p.peso, Observações: p.obs || '' }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(abaPesagens), 'Pesagens');

    const abaAplicacoes = d.aplicacoes.map(a => ({ Data: a.data, Semana: a.semana, 'Dose (ml)': a.doseMl, 'Dose (mg)': a.doseMg, Medicamento: a.medicamento, Local: a.local, Observações: a.obs }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(abaAplicacoes), 'Aplicações');

    const abaConsultas = d.consultas.map(c => ({ Data: c.data, Tipo: c.tipo, Peso: c.peso, Condutas: c.condutas, Recomendações: c.recomendacoes, Medicamentos: c.medicamentos, Observações: c.obs }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(abaConsultas), 'Consultas');

    const abaExames = [];
    d.exames.forEach(ex => {
      const linha = { Data: ex.data, Tipo: ex.tipo, Observações: ex.obs };
      UI.MARCADORES_EXAME.forEach(m => { if (ex.valores && ex.valores[m.chave] !== undefined) linha[m.nome] = ex.valores[m.chave]; });
      abaExames.push(linha);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(abaExames), 'Exames');

    const abaMedidas = d.medidas.map(m => ({ Data: m.data, 'Massa magra': m.massaMagra, 'Massa gorda': m.massaGorda, '% Gordura': m.percGordura, 'Circ. abdominal': m.circAbd, Outras: m.outrasMedidas }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(abaMedidas), 'Composição corporal');

    const abaTreinos = d.treinos.map(t => ({ Data: t.data, Tipo: t.tipo, 'Tempo (min)': t.tempo, Calorias: t.calorias, Observações: t.obs }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(abaTreinos), 'Treinos');

    const abaDieta = Object.keys(d.dieta.registros).sort().map(dia => ({
      Data: dia, 'Adesão (%)': Calc.adesaoDia(d.dieta.registros[dia], d.dieta.refeicoes.length).toFixed(0)
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(abaDieta), 'Dieta');

    const abaAgua = Object.keys(d.agua.registros).sort().map(dia => ({ Data: dia, 'Consumo (ml)': d.agua.registros[dia] }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(abaAgua), 'Água');

    if (d.suplementos && d.suplementos.length) {
      const abaSuplementos = d.suplementos.map(s => ({ Suplemento: s.nome, Dose: s.dose, Observações: s.obs || '' }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(abaSuplementos), 'Suplementos');
    }

    XLSX.writeFile(wb, `evolucao_completa_${Calc.hojeISO()}.xlsx`);
    UI.toast('Planilha Excel exportada!');
  }
};

let obras = [
  {
    id: 1,
    nome: 'Residencial Horizonte',
    endereco: 'Av. Tocantins, 1500 - Palmas',
    responsavel: 'Camila Rocha',
    status: 'Em andamento',
    inicio: '2026-04-02',
    previsaoFim: '2026-12-18',
  },
  {
    id: 2,
    nome: 'Centro Comercial Araguaia',
    endereco: 'Rua das Acacias, 88 - Araguaina',
    responsavel: 'Bruno Salles',
    status: 'Planejamento',
    inicio: '2026-05-10',
    previsaoFim: '2027-02-05',
  },
];

let materiais = [
  { id: 1, nome: 'Cimento CP II', unidade: 'saco', categoria: 'Agregados', custoUnitario: 38.9, qrCode: 'MAT-CIM-001' },
  { id: 2, nome: 'Aco CA-50 10mm', unidade: 'barra', categoria: 'Estrutura', custoUnitario: 52.5, qrCode: 'MAT-ACO-010' },
  { id: 3, nome: 'Bloco ceramico 9x19x29', unidade: 'un', categoria: 'Alvenaria', custoUnitario: 1.82, qrCode: 'MAT-BLC-929' },
  { id: 4, nome: 'Areia media', unidade: 'm3', categoria: 'Agregados', custoUnitario: 135, qrCode: 'MAT-ARE-MED' },
];

let estoque = [
  { id: 1, obraId: 1, materialId: 1, quantidadeAtual: 340, minimo: 120, atualizadoEm: '2026-05-22' },
  { id: 2, obraId: 1, materialId: 2, quantidadeAtual: 88, minimo: 40, atualizadoEm: '2026-05-22' },
  { id: 3, obraId: 1, materialId: 3, quantidadeAtual: 2200, minimo: 900, atualizadoEm: '2026-05-21' },
  { id: 4, obraId: 2, materialId: 1, quantidadeAtual: 95, minimo: 100, atualizadoEm: '2026-05-21' },
  { id: 5, obraId: 2, materialId: 4, quantidadeAtual: 34, minimo: 20, atualizadoEm: '2026-05-20' },
];

let movimentacoes = [
  { id: 1, obraId: 1, materialId: 1, tipo: 'entrada', quantidade: 500, data: '2026-05-01', origemDestino: 'Fornecedor Norte', solicitante: 'Almoxarife', observacao: 'Compra mensal' },
  { id: 2, obraId: 1, materialId: 1, tipo: 'saida', quantidade: 160, data: '2026-05-10', origemDestino: 'Torre A - concretagem', solicitante: 'Mestre de Obras', observacao: 'Pavimento 4' },
  { id: 3, obraId: 1, materialId: 3, tipo: 'saida', quantidade: 700, data: '2026-05-12', origemDestino: 'Alvenaria bloco 2', solicitante: 'Mestre de Obras', observacao: 'Consumo acima do planejado' },
  { id: 4, obraId: 2, materialId: 1, tipo: 'saida', quantidade: 55, data: '2026-05-18', origemDestino: 'Fundacao inicial', solicitante: 'Engenheiro', observacao: 'Baixa de estoque' },
];

let residuos = [
  { id: 1, obraId: 1, materialId: 1, quantidade: 18, motivo: 'Sacos rasgados por umidade', destino: 'Descarte controlado', data: '2026-05-14', custoEstimado: 700.2 },
  { id: 2, obraId: 1, materialId: 3, quantidade: 240, motivo: 'Quebra no transporte interno', destino: 'Reaproveitamento em enchimento', data: '2026-05-17', custoEstimado: 436.8 },
  { id: 3, obraId: 2, materialId: 4, quantidade: 2, motivo: 'Contaminacao por solo', destino: 'Bota-fora licenciado', data: '2026-05-19', custoEstimado: 270 },
];

const nextId = (items) => (items.length ? Math.max(...items.map((item) => item.id)) + 1 : 1);
const todayIso = () => new Date().toISOString().slice(0, 10);
const findMaterial = (id) => materiais.find((material) => material.id === Number(id));
const findObra = (id) => obras.find((obra) => obra.id === Number(id));

const hydrateEstoque = () =>
  estoque.map((item) => ({
    ...item,
    obra: findObra(item.obraId)?.nome ?? 'Obra nao encontrada',
    material: findMaterial(item.materialId)?.nome ?? 'Material nao encontrado',
    unidade: findMaterial(item.materialId)?.unidade ?? '',
    custoUnitario: findMaterial(item.materialId)?.custoUnitario ?? 0,
    valorAtual: Number((item.quantidadeAtual * (findMaterial(item.materialId)?.custoUnitario ?? 0)).toFixed(2)),
  }));

const hydrateMovimentacoes = () =>
  movimentacoes.map((item) => ({
    ...item,
    obra: findObra(item.obraId)?.nome ?? 'Obra nao encontrada',
    material: findMaterial(item.materialId)?.nome ?? 'Material nao encontrado',
    unidade: findMaterial(item.materialId)?.unidade ?? '',
  }));

const hydrateResiduos = () =>
  residuos.map((item) => ({
    ...item,
    obra: findObra(item.obraId)?.nome ?? 'Obra nao encontrada',
    material: findMaterial(item.materialId)?.nome ?? 'Material nao encontrado',
    unidade: findMaterial(item.materialId)?.unidade ?? '',
  }));

const upsertEstoque = ({ obraId, materialId, quantidade, tipo }) => {
  let item = estoque.find((entry) => entry.obraId === obraId && entry.materialId === materialId);

  if (!item) {
    item = {
      id: nextId(estoque),
      obraId,
      materialId,
      quantidadeAtual: 0,
      minimo: 0,
      atualizadoEm: todayIso(),
    };
    estoque.push(item);
  }

  const novaQuantidade = tipo === 'entrada' ? item.quantidadeAtual + quantidade : item.quantidadeAtual - quantidade;
  if (novaQuantidade < 0) {
    const material = findMaterial(materialId);
    throw Object.assign(new Error(`Estoque insuficiente para ${material?.nome ?? 'material selecionado'}.`), { status: 409 });
  }

  item.quantidadeAtual = Number(novaQuantidade.toFixed(2));
  item.atualizadoEm = todayIso();
  return item;
};

export function listObras() {
  return obras;
}

export function createObra(payload) {
  const item = {
    id: nextId(obras),
    nome: payload.nome,
    endereco: payload.endereco,
    responsavel: payload.responsavel,
    status: payload.status || 'Planejamento',
    inicio: payload.inicio || todayIso(),
    previsaoFim: payload.previsaoFim || '',
  };
  obras.push(item);
  return item;
}

export function updateObra(id, payload) {
  const item = obras.find((obra) => obra.id === Number(id));
  if (!item) return null;
  Object.assign(item, payload, { id: item.id });
  return item;
}

export function listMateriais() {
  return materiais;
}

export function createMaterial(payload) {
  const item = {
    id: nextId(materiais),
    nome: payload.nome,
    unidade: payload.unidade,
    categoria: payload.categoria,
    custoUnitario: Number(payload.custoUnitario || 0),
    qrCode: payload.qrCode || `MAT-${Date.now()}`,
  };
  materiais.push(item);
  return item;
}

export function updateMaterial(id, payload) {
  const item = materiais.find((material) => material.id === Number(id));
  if (!item) return null;
  Object.assign(item, payload, { id: item.id, custoUnitario: Number(payload.custoUnitario ?? item.custoUnitario) });
  return item;
}

export function listEstoque() {
  return hydrateEstoque();
}

export function listMovimentacoes() {
  return hydrateMovimentacoes().sort((a, b) => b.data.localeCompare(a.data));
}

export function createMovimentacao(payload) {
  const obraId = Number(payload.obraId);
  const materialId = Number(payload.materialId);
  const quantidade = Number(payload.quantidade);

  if (!findObra(obraId) || !findMaterial(materialId)) {
    throw Object.assign(new Error('Obra ou material inexistente.'), { status: 400 });
  }
  if (!Number.isFinite(quantidade) || quantidade <= 0) {
    throw Object.assign(new Error('Quantidade deve ser maior que zero.'), { status: 400 });
  }

  upsertEstoque({ obraId, materialId, quantidade, tipo: payload.tipo });
  const item = {
    id: nextId(movimentacoes),
    obraId,
    materialId,
    tipo: payload.tipo === 'entrada' ? 'entrada' : 'saida',
    quantidade,
    data: payload.data || todayIso(),
    origemDestino: payload.origemDestino || '',
    solicitante: payload.solicitante || 'Sistema',
    observacao: payload.observacao || '',
  };
  movimentacoes.push(item);
  return hydrateMovimentacoes().find((movimentacao) => movimentacao.id === item.id);
}

export function listResiduos() {
  return hydrateResiduos().sort((a, b) => b.data.localeCompare(a.data));
}

export function createResiduo(payload) {
  const obraId = Number(payload.obraId);
  const materialId = Number(payload.materialId);
  const quantidade = Number(payload.quantidade);
  const material = findMaterial(materialId);

  if (!findObra(obraId) || !material) {
    throw Object.assign(new Error('Obra ou material inexistente.'), { status: 400 });
  }
  if (!Number.isFinite(quantidade) || quantidade <= 0) {
    throw Object.assign(new Error('Quantidade deve ser maior que zero.'), { status: 400 });
  }

  const item = {
    id: nextId(residuos),
    obraId,
    materialId,
    quantidade,
    motivo: payload.motivo || 'Nao informado',
    destino: payload.destino || 'Triagem',
    data: payload.data || todayIso(),
    custoEstimado: Number((quantidade * material.custoUnitario).toFixed(2)),
  };
  residuos.push(item);
  return hydrateResiduos().find((residuo) => residuo.id === item.id);
}

export function getAlertas() {
  const alerts = [];
  hydrateEstoque().forEach((item) => {
    if (item.quantidadeAtual <= item.minimo) {
      alerts.push({
        id: `estoque-${item.id}`,
        tipo: 'Estoque baixo',
        severidade: item.quantidadeAtual < item.minimo ? 'critico' : 'atencao',
        mensagem: `${item.material} em ${item.obra} esta com ${item.quantidadeAtual} ${item.unidade}. Minimo: ${item.minimo}.`,
        data: item.atualizadoEm,
      });
    }
  });

  hydrateMovimentacoes()
    .filter((item) => item.tipo === 'saida' && item.quantidade >= 500)
    .forEach((item) => {
      alerts.push({
        id: `consumo-${item.id}`,
        tipo: 'Consumo elevado',
        severidade: 'atencao',
        mensagem: `${item.material} teve saida de ${item.quantidade} ${item.unidade} em ${item.obra}.`,
        data: item.data,
      });
    });

  hydrateResiduos()
    .filter((item) => item.custoEstimado >= 400)
    .forEach((item) => {
      alerts.push({
        id: `residuo-${item.id}`,
        tipo: 'Desperdicio relevante',
        severidade: 'critico',
        mensagem: `${item.material} gerou perda estimada de R$ ${item.custoEstimado.toFixed(2)} em ${item.obra}.`,
        data: item.data,
      });
    });

  return alerts.sort((a, b) => b.data.localeCompare(a.data));
}

export function getDashboard() {
  const saidas = movimentacoes.filter((item) => item.tipo === 'saida');
  const consumoPorMaterial = materiais.map((material) => {
    const quantidade = saidas
      .filter((movimentacao) => movimentacao.materialId === material.id)
      .reduce((total, movimentacao) => total + movimentacao.quantidade, 0);
    return {
      nome: material.nome,
      quantidade,
      custo: Number((quantidade * material.custoUnitario).toFixed(2)),
    };
  });

  const desperdicioPorObra = obras.map((obra) => {
    const custo = residuos
      .filter((residuo) => residuo.obraId === obra.id)
      .reduce((total, residuo) => total + residuo.custoEstimado, 0);
    return { nome: obra.nome, custo: Number(custo.toFixed(2)) };
  });

  const estoqueTotal = hydrateEstoque().reduce((total, item) => total + item.valorAtual, 0);
  const custoResiduo = residuos.reduce((total, item) => total + item.custoEstimado, 0);
  const totalSaidas = saidas.reduce((total, item) => total + item.quantidade, 0);

  return {
    indicadores: {
      obrasAtivas: obras.filter((obra) => obra.status !== 'Concluida').length,
      itensEstoque: estoque.length,
      valorEstoque: Number(estoqueTotal.toFixed(2)),
      custoResiduo: Number(custoResiduo.toFixed(2)),
      totalSaidas,
      alertas: getAlertas().length,
    },
    consumoPorMaterial,
    desperdicioPorObra,
    ultimasMovimentacoes: listMovimentacoes().slice(0, 5),
  };
}

// Melhorias opcionais: exportacao CSV, notificacoes em tempo real, RFID real, permissao granular por perfil e integracao com ERP.

import { useEffect, useMemo, useState } from 'react';
import QRCode from 'react-qr-code';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Construction,
  Factory,
  Filter,
  Gauge,
  LayoutDashboard,
  LineChart as LineChartIcon,
  ListChecks,
  LogOut,
  PackagePlus,
  Plus,
  QrCode,
  Recycle,
  Route,
  Save,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { initialScheduleSteps, materialDelayCauses, plannedEvolution } from './progressData.js';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const COLORS = ['#1677ff', '#0f9f6e', '#f59e0b', '#e11d48', '#6b7280'];

const roles = {
  engenheiro: {
    label: 'Engenheiro de Obras',
    icon: Construction,
    home: 'dashboard',
    description: 'Planeja consumo, acompanha obras e valida perdas criticas.',
    views: ['dashboard', 'progresso', 'obras', 'materiais', 'estoque', 'movimentacoes', 'sobras', 'alertas'],
  },
  mestre: {
    label: 'Mestre de Obras',
    icon: ClipboardList,
    home: 'movimentacoes',
    description: 'Requisita materiais, registra consumo de campo e informa sobras.',
    views: ['movimentacoes', 'progresso', 'estoque', 'sobras', 'alertas', 'dashboard'],
  },
  almoxarife: {
    label: 'Almoxarife',
    icon: Boxes,
    home: 'estoque',
    description: 'Controla entradas, baixas e rastreio por QR/RFID simulado.',
    views: ['estoque', 'movimentacoes', 'materiais', 'progresso', 'alertas', 'dashboard'],
  },
  gestor: {
    label: 'Gestor',
    icon: BarChart3,
    home: 'dashboard',
    description: 'Analisa indicadores, custos de desperdicio e alertas executivos.',
    views: ['dashboard', 'progresso', 'obras', 'estoque', 'sobras', 'alertas'],
  },
};

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'progresso', label: 'Evolução da Obra', icon: Route },
  { id: 'obras', label: 'Obras', icon: Building2 },
  { id: 'materiais', label: 'Materiais', icon: Factory },
  { id: 'estoque', label: 'Estoque', icon: Boxes },
  { id: 'movimentacoes', label: 'Entradas/Saidas', icon: PackagePlus },
  { id: 'sobras', label: 'Sobras/Residuos', icon: Recycle },
  { id: 'alertas', label: 'Alertas', icon: AlertTriangle },
];

const emptyObra = {
  nome: '',
  endereco: '',
  responsavel: '',
  status: 'Planejamento',
  inicio: '2026-05-23',
  previsaoFim: '2026-12-20',
};

const emptyMaterial = {
  nome: '',
  unidade: 'un',
  categoria: '',
  custoUnitario: '',
  qrCode: '',
};

const emptyMovimentacao = {
  obraId: '',
  materialId: '',
  tipo: 'saida',
  quantidade: '',
  data: '2026-05-23',
  origemDestino: '',
  solicitante: 'Mestre de Obras',
  observacao: '',
};

const emptyResiduo = {
  obraId: '',
  materialId: '',
  quantidade: '',
  data: '2026-05-23',
  motivo: '',
  destino: 'Triagem para reaproveitamento',
};

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

function formatNumber(value) {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value || 0);
}

function deriveScheduleStatus(step, percentualConcluido) {
  const percent = Number(percentualConcluido);
  if (percent >= 100) return step.diasAtraso > 0 ? 'Concluida com atraso' : 'Concluida';
  if (step.diasAtraso > 0) return 'Atrasada';
  if (percent > 0) return 'Em andamento';
  if (!step.inicioReal) return step.status === 'Pendente' ? 'Pendente' : 'Nao iniciada';
  return 'Pendente';
}

function normalizeScheduleStep(step) {
  const percentualConcluido = Math.min(100, Math.max(0, Number(step.percentualConcluido) || 0));
  return {
    ...step,
    percentualConcluido,
    status: deriveScheduleStatus(step, percentualConcluido),
    fimReal: percentualConcluido >= 100 ? step.fimReal || '2026-05-23' : step.fimReal,
  };
}

function getProgressStage(percent) {
  if (percent >= 100) return { label: 'Obra concluida', tone: 'bg-emerald-600', text: 'text-emerald-700' };
  if (percent >= 70) return { label: 'Reta final', tone: 'bg-blue-600', text: 'text-blue-700' };
  if (percent >= 40) return { label: 'Avanco intermediario', tone: 'bg-amber-500', text: 'text-amber-700' };
  return { label: 'Inicio da obra', tone: 'bg-slate-500', text: 'text-slate-700' };
}

function getScheduleSummary(steps) {
  const total = steps.length;
  const avancoGeral = total ? Math.round(steps.reduce((sum, step) => sum + step.percentualConcluido, 0) / total) : 0;
  const etapasConcluidas = steps.filter((step) => step.status === 'Concluida' || step.status === 'Concluida com atraso').length;
  const etapasEmAndamento = steps.filter((step) => step.status === 'Em andamento').length;
  const etapasAtrasadas = steps.filter((step) => step.status === 'Atrasada' || step.status === 'Concluida com atraso').length;
  const etapasPendentes = steps.filter((step) => step.status === 'Pendente' || step.status === 'Nao iniciada').length;
  const atrasoTotal = steps.reduce((sum, step) => sum + Number(step.diasAtraso || 0), 0);
  const ultimoMarco = steps.reduce((latest, step) => (step.fimPlanejado > latest ? step.fimPlanejado : latest), steps[0]?.fimPlanejado || '');
  const proximoMarco = steps
    .filter((step) => step.percentualConcluido < 100)
    .sort((a, b) => a.fimPlanejado.localeCompare(b.fimPlanejado))[0];

  return {
    obra: steps[0]?.obra || 'Todas as obras',
    avancoGeral,
    etapasConcluidas,
    etapasEmAndamento,
    etapasAtrasadas,
    etapasPendentes,
    previsaoConclusao: ultimoMarco,
    desvioMedioDias: total ? Math.round(atrasoTotal / total) : 0,
    proximoMarco: proximoMarco?.etapa || 'Sem marcos pendentes',
  };
}

function getEvolutionChartData(avancoGeral) {
  return plannedEvolution.map((item) => ({
    mes: item.mes,
    planejado: item.planejado,
    real: item.mes === 'Maio' ? avancoGeral : item.realBase,
  }));
}

async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.erro || 'Falha na API.');
  return data;
}

function Field({ label, id, children }) {
  return (
    <label className="grid gap-1 text-sm font-medium text-slate-700" htmlFor={id}>
      {label}
      {children}
    </label>
  );
}

function Input(props) {
  return (
    <input
      {...props}
      className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-obra-brand focus:ring-2 focus:ring-blue-100"
    />
  );
}

function Select(props) {
  return (
    <select
      {...props}
      className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-obra-brand focus:ring-2 focus:ring-blue-100"
    />
  );
}

function TextArea(props) {
  return (
    <textarea
      {...props}
      className="min-h-20 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-obra-brand focus:ring-2 focus:ring-blue-100"
    />
  );
}

function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles =
    variant === 'secondary'
      ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
      : 'bg-obra-brand text-white hover:bg-blue-700';
  return (
    <button
      {...props}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

function StatusBadge({ children, tone = 'neutral' }) {
  const tones = {
    neutral: 'bg-slate-100 text-slate-700',
    good: 'bg-emerald-50 text-emerald-700',
    warn: 'bg-amber-50 text-amber-700',
    danger: 'bg-rose-50 text-rose-700',
  };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

function LoginScreen({ onLogin }) {
  return (
    <main className="min-h-screen bg-obra-soft px-4 py-8">
      <section className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1 text-sm font-semibold text-obra-brand">
            <ShieldCheck size={16} aria-hidden="true" />
            Login falso para prototipo
          </div>
          <div>
            <h1 className="text-4xl font-bold leading-tight text-slate-950 sm:text-5xl">Plataforma Obra 360</h1>
            <p className="mt-4 max-w-xl text-lg text-slate-600">
              Controle inteligente de perdas, estoque e consumo de materiais para obras civis, com dados simulados e API REST.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm text-slate-700">
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <strong className="block text-2xl text-slate-950">4</strong>
              perfis operacionais
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <strong className="block text-2xl text-slate-950">7</strong>
              modulos integrados
            </div>
          </div>
        </div>

        <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
          {Object.entries(roles).map(([key, role]) => {
            const Icon = role.icon;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onLogin(key)}
                className="group rounded-md border border-slate-200 bg-white p-4 text-left transition hover:border-obra-brand hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-md bg-obra-soft text-obra-brand group-hover:bg-blue-50">
                  <Icon size={22} aria-hidden="true" />
                </div>
                <h2 className="text-base font-bold text-slate-950">{role.label}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{role.description}</p>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}

function Shell({ roleKey, currentView, setCurrentView, onLogout, children }) {
  const role = roles[roleKey];
  const RoleIcon = role.icon;
  const allowedItems = navItems.filter((item) => role.views.includes(item.id));

  return (
    <div className="min-h-screen bg-obra-soft text-slate-900">
      <aside className="fixed left-0 top-0 hidden h-screen w-72 border-r border-slate-200 bg-white p-4 lg:block">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-obra-brand text-white">
            <Construction size={24} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Plataforma</p>
            <p className="text-lg font-bold text-slate-950">Obra 360</p>
          </div>
        </div>

        <div className="mt-4 rounded-md bg-obra-soft p-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
            <RoleIcon size={18} aria-hidden="true" />
            {role.label}
          </div>
          <p className="mt-1 text-xs leading-5 text-slate-600">{role.description}</p>
        </div>

        <nav className="mt-5 grid gap-1" aria-label="Navegacao principal">
          {allowedItems.map((item) => {
            const Icon = item.icon;
            const active = item.id === currentView;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentView(item.id)}
                className={`flex h-11 items-center gap-3 rounded-md px-3 text-left text-sm font-semibold transition ${
                  active ? 'bg-blue-50 text-obra-brand' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onLogout}
          className="absolute bottom-4 left-4 right-4 flex h-10 items-center justify-center gap-2 rounded-md border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <LogOut size={18} aria-hidden="true" />
          Trocar perfil
        </button>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-bold">
              <Construction size={22} className="text-obra-brand" aria-hidden="true" />
              Obra 360
            </div>
            <Button variant="secondary" onClick={onLogout} className="px-3">
              <LogOut size={18} aria-label="Trocar perfil" />
            </Button>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {allowedItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentView(item.id)}
                  className={`flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-semibold ${
                    item.id === currentView ? 'bg-blue-50 text-obra-brand' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

function PageHeader({ title, subtitle, icon: Icon }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-md bg-blue-50 text-obra-brand">
          <Icon size={21} aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-slate-950">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </div>
    </div>
  );
}

function Dashboard({ dashboard, progressSummary, onViewProgress }) {
  const indicadores = dashboard?.indicadores || {};
  const cards = [
    { label: 'Obras ativas', value: indicadores.obrasAtivas, tone: 'text-obra-brand' },
    { label: 'Valor em estoque', value: formatCurrency(indicadores.valorEstoque), tone: 'text-emerald-700' },
    { label: 'Custo de residuos', value: formatCurrency(indicadores.custoResiduo), tone: 'text-rose-700' },
    { label: 'Alertas ativos', value: indicadores.alertas, tone: 'text-amber-700' },
  ];

  return (
    <>
      <PageHeader
        icon={LayoutDashboard}
        title="Dashboard executivo"
        subtitle="Indicadores de consumo, estoque e perdas calculados a partir dos dados simulados."
      />
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article key={card.label} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">{card.label}</p>
            <strong className={`mt-2 block text-2xl ${card.tone}`}>{card.value ?? 0}</strong>
          </article>
        ))}
      </section>

      {progressSummary ? (
        <section className="mt-6 rounded-md border border-blue-100 bg-white p-4 shadow-sm">
          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Route size={20} className="text-obra-brand" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-950">Resumo da evolução da obra</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-md bg-obra-soft p-3">
                  <p className="text-xs font-semibold uppercase text-slate-500">Avanco geral</p>
                  <strong className="mt-1 block text-2xl text-obra-brand">{progressSummary.avancoGeral}%</strong>
                </div>
                <div className="rounded-md bg-obra-soft p-3">
                  <p className="text-xs font-semibold uppercase text-slate-500">Etapas atrasadas</p>
                  <strong className="mt-1 block text-2xl text-rose-700">{progressSummary.etapasAtrasadas}</strong>
                </div>
                <div className="rounded-md bg-obra-soft p-3">
                  <p className="text-xs font-semibold uppercase text-slate-500">Proximo marco</p>
                  <strong className="mt-1 block text-sm text-slate-950">{progressSummary.proximoMarco}</strong>
                </div>
              </div>
            </div>
            <div className="rounded-md bg-blue-50 p-4">
              <p className="text-sm font-semibold text-slate-700">Cronograma conectado a materiais</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Acompanhe atrasos causados por falta, excesso ou desperdicio de insumos antes que virem paralisacao.
              </p>
              <Button type="button" className="mt-4" onClick={onViewProgress}>
                <Route size={18} aria-hidden="true" />
                Ver evolução da obra
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      <section className="mt-6 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">Consumo por material</h2>
          <div className="mt-4 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard?.consumoPorMaterial || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="nome" tickLine={false} interval={0} angle={-12} textAnchor="end" height={72} />
                <YAxis tickLine={false} />
                <Tooltip formatter={(value, name) => [name === 'custo' ? formatCurrency(value) : formatNumber(value), name]} />
                <Legend />
                <Bar dataKey="quantidade" name="Quantidade" fill="#1677ff" radius={[4, 4, 0, 0]} />
                <Bar dataKey="custo" name="Custo" fill="#0f9f6e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">Custo de desperdicio por obra</h2>
          <div className="mt-4 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dashboard?.desperdicioPorObra || []}
                  dataKey="custo"
                  nameKey="nome"
                  outerRadius={105}
                  label={(entry) => `${entry.nome}: ${formatCurrency(entry.custo)}`}
                >
                  {(dashboard?.desperdicioPorObra || []).map((entry, index) => (
                    <Cell key={entry.nome} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <article className="mt-6 rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-base font-bold text-slate-950">Ultimas movimentacoes</h2>
        <DataTable
          columns={['Data', 'Obra', 'Material', 'Tipo', 'Quantidade']}
          rows={(dashboard?.ultimasMovimentacoes || []).map((item) => [
            item.data,
            item.obra,
            item.material,
            <StatusBadge key={item.id} tone={item.tipo === 'entrada' ? 'good' : 'warn'}>{item.tipo}</StatusBadge>,
            `${formatNumber(item.quantidade)} ${item.unidade}`,
          ])}
        />
      </article>
    </>
  );
}

function DataTable({ columns, rows, empty = 'Nenhum registro encontrado.' }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-3 text-left font-bold text-slate-700">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {rows.length ? (
            rows.map((row, index) => (
              <tr key={index} className="hover:bg-slate-50">
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="px-4 py-3 text-slate-700">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td className="px-4 py-6 text-center text-slate-500" colSpan={columns.length}>
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function ObrasPage({ obras, onSave }) {
  const [form, setForm] = useState(emptyObra);
  const [editingId, setEditingId] = useState(null);

  const submit = (event) => {
    event.preventDefault();
    onSave(editingId, form).then(() => {
      setForm(emptyObra);
      setEditingId(null);
    });
  };

  return (
    <>
      <PageHeader icon={Building2} title="Obras" subtitle="Liste, cadastre e edite obras monitoradas pela plataforma." />
      <section className="grid gap-4 xl:grid-cols-[0.9fr_1.4fr]">
        <form onSubmit={submit} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-bold text-slate-950">{editingId ? 'Editar obra' : 'Criar obra'}</h2>
          <div className="grid gap-3">
            <Field label="Nome da obra" id="obra-nome">
              <Input id="obra-nome" required value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} />
            </Field>
            <Field label="Endereco" id="obra-endereco">
              <Input id="obra-endereco" required value={form.endereco} onChange={(event) => setForm({ ...form, endereco: event.target.value })} />
            </Field>
            <Field label="Responsavel" id="obra-responsavel">
              <Input id="obra-responsavel" required value={form.responsavel} onChange={(event) => setForm({ ...form, responsavel: event.target.value })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Status" id="obra-status">
                <Select id="obra-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  <option>Planejamento</option>
                  <option>Em andamento</option>
                  <option>Pausada</option>
                  <option>Concluida</option>
                </Select>
              </Field>
              <Field label="Inicio" id="obra-inicio">
                <Input id="obra-inicio" type="date" value={form.inicio} onChange={(event) => setForm({ ...form, inicio: event.target.value })} />
              </Field>
              <Field label="Previsao fim" id="obra-fim">
                <Input id="obra-fim" type="date" value={form.previsaoFim} onChange={(event) => setForm({ ...form, previsaoFim: event.target.value })} />
              </Field>
            </div>
            <Button type="submit">
              <Save size={18} aria-hidden="true" />
              Salvar obra
            </Button>
          </div>
        </form>

        <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">Obras cadastradas</h2>
          <DataTable
            columns={['Nome', 'Responsavel', 'Status', 'Periodo', 'Acao']}
            rows={obras.map((obra) => [
              obra.nome,
              obra.responsavel,
              <StatusBadge key={obra.id} tone={obra.status === 'Em andamento' ? 'good' : 'neutral'}>{obra.status}</StatusBadge>,
              `${obra.inicio} ate ${obra.previsaoFim}`,
              <Button
                key={obra.id}
                variant="secondary"
                className="h-8 px-3"
                onClick={() => {
                  setEditingId(obra.id);
                  setForm(obra);
                }}
              >
                Editar
              </Button>,
            ])}
          />
        </article>
      </section>
    </>
  );
}

function MateriaisPage({ materiais, onSave }) {
  const [form, setForm] = useState(emptyMaterial);
  const [editingId, setEditingId] = useState(null);
  const qrValue = form.qrCode || form.nome || 'OBRA360-MATERIAL';

  const submit = (event) => {
    event.preventDefault();
    onSave(editingId, form).then(() => {
      setForm(emptyMaterial);
      setEditingId(null);
    });
  };

  return (
    <>
      <PageHeader icon={Factory} title="Materiais" subtitle="Cadastre insumos, unidades, custos e identificador QR/RFID simulado." />
      <section className="grid gap-4 xl:grid-cols-[0.9fr_1.4fr]">
        <form onSubmit={submit} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-bold text-slate-950">{editingId ? 'Editar material' : 'Criar material'}</h2>
          <div className="grid gap-3">
            <Field label="Nome do material" id="mat-nome">
              <Input id="mat-nome" required value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Unidade" id="mat-unidade">
                <Select id="mat-unidade" value={form.unidade} onChange={(event) => setForm({ ...form, unidade: event.target.value })}>
                  <option>un</option>
                  <option>saco</option>
                  <option>barra</option>
                  <option>m3</option>
                  <option>kg</option>
                </Select>
              </Field>
              <Field label="Categoria" id="mat-categoria">
                <Input id="mat-categoria" required value={form.categoria} onChange={(event) => setForm({ ...form, categoria: event.target.value })} />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Custo unitario" id="mat-custo">
                <Input
                  id="mat-custo"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.custoUnitario}
                  onChange={(event) => setForm({ ...form, custoUnitario: event.target.value })}
                />
              </Field>
              <Field label="Codigo QR/RFID" id="mat-qrcode">
                <Input id="mat-qrcode" value={form.qrCode} onChange={(event) => setForm({ ...form, qrCode: event.target.value })} />
              </Field>
            </div>
            <div className="flex items-center gap-4 rounded-md bg-slate-50 p-3">
              <div className="h-24 w-24 bg-white p-2">
                <QRCode value={qrValue} size={80} aria-label="QR Code simulado do material" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                  <QrCode size={18} aria-hidden="true" />
                  QR de exemplo
                </div>
                <p className="mt-1 break-all text-xs text-slate-600">{qrValue}</p>
              </div>
            </div>
            <Button type="submit">
              <Save size={18} aria-hidden="true" />
              Salvar material
            </Button>
          </div>
        </form>

        <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">Insumos cadastrados</h2>
          <DataTable
            columns={['Material', 'Categoria', 'Unidade', 'Custo', 'Codigo', 'Acao']}
            rows={materiais.map((material) => [
              material.nome,
              material.categoria,
              material.unidade,
              formatCurrency(material.custoUnitario),
              material.qrCode,
              <Button
                key={material.id}
                variant="secondary"
                className="h-8 px-3"
                onClick={() => {
                  setEditingId(material.id);
                  setForm(material);
                }}
              >
                Editar
              </Button>,
            ])}
          />
        </article>
      </section>
    </>
  );
}

function EstoquePage({ estoque }) {
  return (
    <>
      <PageHeader icon={Boxes} title="Estoque por obra e material" subtitle="Visao atualizada a cada entrada, saida ou cadastro de perda." />
      <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <DataTable
          columns={['Obra', 'Material', 'Atual', 'Minimo', 'Valor estimado', 'Status']}
          rows={estoque.map((item) => {
            const low = item.quantidadeAtual <= item.minimo;
            return [
              item.obra,
              item.material,
              `${formatNumber(item.quantidadeAtual)} ${item.unidade}`,
              `${formatNumber(item.minimo)} ${item.unidade}`,
              formatCurrency(item.valorAtual),
              <StatusBadge key={item.id} tone={low ? 'danger' : 'good'}>{low ? 'Repor' : 'Saudavel'}</StatusBadge>,
            ];
          })}
        />
      </article>
    </>
  );
}

function MovimentacoesPage({ obras, materiais, movimentacoes, onCreate, message }) {
  const [form, setForm] = useState(emptyMovimentacao);

  const submit = (event) => {
    event.preventDefault();
    onCreate(form)
      .then(() => setForm(emptyMovimentacao))
      .catch(() => undefined);
  };

  return (
    <>
      <PageHeader icon={PackagePlus} title="Entradas e saidas" subtitle="Registre compras, requisicoes de campo e baixas de estoque com bloqueio de estoque negativo." />
      <section className="grid gap-4 xl:grid-cols-[0.9fr_1.4fr]">
        <form onSubmit={submit} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-bold text-slate-950">Nova movimentacao</h2>
          {message ? <p className="mb-3 rounded-md bg-rose-50 p-3 text-sm font-semibold text-rose-700">{message}</p> : null}
          <div className="grid gap-3">
            <Field label="Obra" id="mov-obra">
              <Select required id="mov-obra" value={form.obraId} onChange={(event) => setForm({ ...form, obraId: event.target.value })}>
                <option value="">Selecione</option>
                {obras.map((obra) => (
                  <option key={obra.id} value={obra.id}>
                    {obra.nome}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Material" id="mov-material">
              <Select required id="mov-material" value={form.materialId} onChange={(event) => setForm({ ...form, materialId: event.target.value })}>
                <option value="">Selecione</option>
                {materiais.map((material) => (
                  <option key={material.id} value={material.id}>
                    {material.nome} ({material.unidade})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Tipo" id="mov-tipo">
                <Select id="mov-tipo" value={form.tipo} onChange={(event) => setForm({ ...form, tipo: event.target.value })}>
                  <option value="saida">Saida</option>
                  <option value="entrada">Entrada</option>
                </Select>
              </Field>
              <Field label="Quantidade" id="mov-quantidade">
                <Input
                  required
                  id="mov-quantidade"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.quantidade}
                  onChange={(event) => setForm({ ...form, quantidade: event.target.value })}
                />
              </Field>
              <Field label="Data" id="mov-data">
                <Input id="mov-data" type="date" value={form.data} onChange={(event) => setForm({ ...form, data: event.target.value })} />
              </Field>
            </div>
            <Field label="Origem ou destino" id="mov-destino">
              <Input id="mov-destino" value={form.origemDestino} onChange={(event) => setForm({ ...form, origemDestino: event.target.value })} />
            </Field>
            <Field label="Solicitante" id="mov-solicitante">
              <Input id="mov-solicitante" value={form.solicitante} onChange={(event) => setForm({ ...form, solicitante: event.target.value })} />
            </Field>
            <Field label="Observacao" id="mov-observacao">
              <TextArea id="mov-observacao" value={form.observacao} onChange={(event) => setForm({ ...form, observacao: event.target.value })} />
            </Field>
            <Button type="submit">
              <Plus size={18} aria-hidden="true" />
              Registrar movimentacao
            </Button>
          </div>
        </form>

        <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">Historico</h2>
          <DataTable
            columns={['Data', 'Obra', 'Material', 'Tipo', 'Quantidade', 'Destino/Origem']}
            rows={movimentacoes.map((item) => [
              item.data,
              item.obra,
              item.material,
              <StatusBadge key={item.id} tone={item.tipo === 'entrada' ? 'good' : 'warn'}>{item.tipo}</StatusBadge>,
              `${formatNumber(item.quantidade)} ${item.unidade}`,
              item.origemDestino,
            ])}
          />
        </article>
      </section>
    </>
  );
}

function SobrasPage({ obras, materiais, residuos, onCreate }) {
  const [form, setForm] = useState(emptyResiduo);
  const selectedMaterial = materiais.find((material) => String(material.id) === String(form.materialId));
  const custoEstimado = selectedMaterial ? Number(form.quantidade || 0) * selectedMaterial.custoUnitario : 0;

  const submit = (event) => {
    event.preventDefault();
    onCreate(form).then(() => setForm(emptyResiduo));
  };

  return (
    <>
      <PageHeader icon={Recycle} title="Sobras e residuos" subtitle="Registre perdas, sobras reaproveitaveis e custo estimado de desperdicio." />
      <section className="grid gap-4 xl:grid-cols-[0.9fr_1.4fr]">
        <form onSubmit={submit} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-bold text-slate-950">Novo registro</h2>
          <div className="grid gap-3">
            <Field label="Obra" id="res-obra">
              <Select required id="res-obra" value={form.obraId} onChange={(event) => setForm({ ...form, obraId: event.target.value })}>
                <option value="">Selecione</option>
                {obras.map((obra) => (
                  <option key={obra.id} value={obra.id}>
                    {obra.nome}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Material" id="res-material">
              <Select required id="res-material" value={form.materialId} onChange={(event) => setForm({ ...form, materialId: event.target.value })}>
                <option value="">Selecione</option>
                {materiais.map((material) => (
                  <option key={material.id} value={material.id}>
                    {material.nome}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Quantidade" id="res-quantidade">
                <Input
                  required
                  id="res-quantidade"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.quantidade}
                  onChange={(event) => setForm({ ...form, quantidade: event.target.value })}
                />
              </Field>
              <Field label="Data" id="res-data">
                <Input id="res-data" type="date" value={form.data} onChange={(event) => setForm({ ...form, data: event.target.value })} />
              </Field>
            </div>
            <Field label="Motivo" id="res-motivo">
              <Input required id="res-motivo" value={form.motivo} onChange={(event) => setForm({ ...form, motivo: event.target.value })} />
            </Field>
            <Field label="Destino" id="res-destino">
              <Input id="res-destino" value={form.destino} onChange={(event) => setForm({ ...form, destino: event.target.value })} />
            </Field>
            <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-700">
              Custo estimado: <strong>{formatCurrency(custoEstimado)}</strong>
            </p>
            <Button type="submit">
              <Plus size={18} aria-hidden="true" />
              Registrar sobra/residuo
            </Button>
          </div>
        </form>

        <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">Registros recentes</h2>
          <DataTable
            columns={['Data', 'Obra', 'Material', 'Quantidade', 'Motivo', 'Custo']}
            rows={residuos.map((item) => [
              item.data,
              item.obra,
              item.material,
              `${formatNumber(item.quantidade)} ${item.unidade}`,
              item.motivo,
              formatCurrency(item.custoEstimado),
            ])}
          />
        </article>
      </section>
    </>
  );
}

function ProgressStatusBadge({ status }) {
  const statusMap = {
    Concluida: { label: 'Concluída', className: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
    'Concluida com atraso': { label: 'Concluída com atraso', className: 'bg-amber-50 text-amber-700 border-amber-100' },
    'Em andamento': { label: 'Em andamento', className: 'bg-blue-50 text-blue-700 border-blue-100' },
    Atrasada: { label: 'Atrasada', className: 'bg-rose-50 text-rose-700 border-rose-100' },
    Pendente: { label: 'Pendente', className: 'bg-slate-100 text-slate-700 border-slate-200' },
    'Nao iniciada': { label: 'Não iniciada', className: 'bg-zinc-100 text-zinc-700 border-zinc-200' },
  };
  const item = statusMap[status] || statusMap.Pendente;

  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${item.className}`}>{item.label}</span>;
}

function ProgressPage({ scheduleSteps, onUpdateProgress }) {
  const [filters, setFilters] = useState({
    obra: 'Todas',
    status: 'Todos',
    responsavel: 'Todos',
    inicio: '',
    fim: '',
  });

  const obras = [...new Set(scheduleSteps.map((step) => step.obra))];
  const responsaveis = [...new Set(scheduleSteps.map((step) => step.responsavel))];
  const statuses = ['Concluida', 'Concluida com atraso', 'Em andamento', 'Atrasada', 'Pendente', 'Nao iniciada'];

  const filteredSteps = scheduleSteps.filter((step) => {
    const matchObra = filters.obra === 'Todas' || step.obra === filters.obra;
    const matchStatus = filters.status === 'Todos' || step.status === filters.status;
    const matchResponsavel = filters.responsavel === 'Todos' || step.responsavel === filters.responsavel;
    const matchStart = !filters.inicio || step.fimPlanejado >= filters.inicio;
    const matchEnd = !filters.fim || step.inicioPlanejado <= filters.fim;
    return matchObra && matchStatus && matchResponsavel && matchStart && matchEnd;
  });

  const summary = getScheduleSummary(filteredSteps);
  const stage = getProgressStage(summary.avancoGeral);
  const chartData = getEvolutionChartData(summary.avancoGeral);
  const onTrack = filteredSteps.filter((step) => step.diasAtraso === 0 && step.percentualConcluido > 0);
  const late = filteredSteps.filter((step) => step.status === 'Atrasada' || step.status === 'Concluida com atraso');
  const remaining = filteredSteps.filter((step) => step.percentualConcluido < 100);

  const cards = [
    { label: 'Avanco geral da obra', value: `${summary.avancoGeral}%`, icon: Gauge, tone: 'text-obra-brand' },
    { label: 'Etapas concluidas', value: summary.etapasConcluidas, icon: CheckCircle2, tone: 'text-emerald-700' },
    { label: 'Etapas em andamento', value: summary.etapasEmAndamento, icon: TrendingUp, tone: 'text-blue-700' },
    { label: 'Etapas atrasadas', value: summary.etapasAtrasadas, icon: AlertTriangle, tone: 'text-rose-700' },
    { label: 'Etapas pendentes', value: summary.etapasPendentes, icon: ListChecks, tone: 'text-slate-700' },
    { label: 'Previsao de conclusao', value: summary.previsaoConclusao, icon: CalendarCheck, tone: 'text-emerald-700' },
    { label: 'Desvio medio', value: `${summary.desvioMedioDias} dias`, icon: CalendarClock, tone: 'text-amber-700' },
  ];

  return (
    <>
      <PageHeader
        icon={Route}
        title="Evolução da Obra"
        subtitle="Cronograma, progresso fisico e riscos de atraso conectados ao controle de materiais."
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <Icon size={19} className={card.tone} aria-hidden="true" />
              </div>
              <strong className={`mt-3 block text-2xl ${card.tone}`}>{card.value}</strong>
            </article>
          );
        })}
      </section>

      <section className="mt-6 rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-950">Avanco geral da obra: {summary.avancoGeral}%</h2>
            <p className={`mt-1 text-sm font-semibold ${stage.text}`}>{stage.label}</p>
          </div>
          <StatusBadge tone={summary.etapasAtrasadas > 0 ? 'warn' : 'good'}>
            {summary.etapasAtrasadas > 0 ? 'Acompanhamento necessario' : 'Cronograma em dia'}
          </StatusBadge>
        </div>
        <div className="mt-4 h-4 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${stage.tone} transition-all`}
            style={{ width: `${summary.avancoGeral}%` }}
            role="progressbar"
            aria-valuenow={summary.avancoGeral}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="Avanco geral da obra"
          />
        </div>
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Filter size={18} className="text-obra-brand" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-950">Filtros do cronograma</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Obra" id="filtro-obra">
              <Select id="filtro-obra" value={filters.obra} onChange={(event) => setFilters({ ...filters, obra: event.target.value })}>
                <option>Todas</option>
                {obras.map((obra) => (
                  <option key={obra}>{obra}</option>
                ))}
              </Select>
            </Field>
            <Field label="Status" id="filtro-status">
              <Select id="filtro-status" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
                <option>Todos</option>
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </Select>
            </Field>
            <Field label="Responsavel" id="filtro-responsavel">
              <Select
                id="filtro-responsavel"
                value={filters.responsavel}
                onChange={(event) => setFilters({ ...filters, responsavel: event.target.value })}
              >
                <option>Todos</option>
                {responsaveis.map((responsavel) => (
                  <option key={responsavel}>{responsavel}</option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Inicio do periodo" id="filtro-inicio">
                <Input id="filtro-inicio" type="date" value={filters.inicio} onChange={(event) => setFilters({ ...filters, inicio: event.target.value })} />
              </Field>
              <Field label="Fim do periodo" id="filtro-fim">
                <Input id="filtro-fim" type="date" value={filters.fim} onChange={(event) => setFilters({ ...filters, fim: event.target.value })} />
              </Field>
            </div>
          </div>
        </article>

        <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Target size={18} className="text-obra-brand" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-950">Leitura rapida do cronograma</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md bg-emerald-50 p-3">
              <p className="text-xs font-semibold uppercase text-emerald-700">Em dia</p>
              <strong className="mt-1 block text-xl text-emerald-800">{onTrack.length}</strong>
              <p className="mt-1 text-xs text-emerald-700">Etapas com progresso sem atraso.</p>
            </div>
            <div className="rounded-md bg-rose-50 p-3">
              <p className="text-xs font-semibold uppercase text-rose-700">Atrasadas</p>
              <strong className="mt-1 block text-xl text-rose-800">{late.length}</strong>
              <p className="mt-1 text-xs text-rose-700">Precisam de acao corretiva.</p>
            </div>
            <div className="rounded-md bg-slate-100 p-3">
              <p className="text-xs font-semibold uppercase text-slate-600">Ainda falta</p>
              <strong className="mt-1 block text-xl text-slate-900">{remaining.length}</strong>
              <p className="mt-1 text-xs text-slate-600">Etapas nao finalizadas.</p>
            </div>
          </div>
        </article>
      </section>

      <section className="mt-6 rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <LineChartIcon size={18} className="text-obra-brand" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-950">Evolucao planejada x real</h2>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" tickLine={false} />
              <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tickLine={false} />
              <Tooltip formatter={(value) => `${value}%`} />
              <Legend />
              <Line type="monotone" dataKey="planejado" name="Planejado" stroke="#64748b" strokeWidth={2} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="real" name="Real" stroke="#1677ff" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="mt-6 rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-base font-bold text-slate-950">Etapas do cronograma</h2>
        <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
          <table className="min-w-[1180px] divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                {[
                  'Etapa',
                  'Responsavel',
                  'Inicio planejado',
                  'Termino planejado',
                  'Inicio real',
                  'Termino real',
                  '% concluido',
                  'Status',
                  'Dias atraso',
                  'Materiais principais',
                  'Atualizar progresso',
                ].map((column) => (
                  <th key={column} scope="col" className="px-4 py-3 text-left font-bold text-slate-700">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredSteps.length ? (
              filteredSteps.map((step) => (
                <tr key={step.id} className="align-top hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{step.etapa}</td>
                  <td className="px-4 py-3 text-slate-700">{step.responsavel}</td>
                  <td className="px-4 py-3 text-slate-700">{step.inicioPlanejado}</td>
                  <td className="px-4 py-3 text-slate-700">{step.fimPlanejado}</td>
                  <td className="px-4 py-3 text-slate-700">{step.inicioReal || '-'}</td>
                  <td className="px-4 py-3 text-slate-700">{step.fimReal || '-'}</td>
                  <td className="px-4 py-3 text-slate-700">
                    <div className="min-w-28">
                      <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                        <span>{step.percentualConcluido}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-obra-brand" style={{ width: `${step.percentualConcluido}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <ProgressStatusBadge status={step.status} />
                  </td>
                  <td className={`px-4 py-3 font-semibold ${step.diasAtraso > 0 ? 'text-rose-700' : 'text-slate-700'}`}>
                    {step.diasAtraso}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <div className="flex max-w-xs flex-wrap gap-1.5">
                      {step.materiais.map((material) => (
                        <span key={material} className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                          {material}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Field label="Atualizar progresso" id={`progress-${step.id}`}>
                      <Input
                        id={`progress-${step.id}`}
                        type="number"
                        min="0"
                        max="100"
                        value={step.percentualConcluido}
                        onChange={(event) => onUpdateProgress(step.id, event.target.value)}
                      />
                    </Field>
                  </td>
                </tr>
              ))
              ) : (
                <tr>
                  <td className="px-4 py-6 text-center text-slate-500" colSpan={11}>
                    Nenhuma etapa encontrada para os filtros selecionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-6">
        <div className="mb-4 flex items-center gap-2">
          <AlertTriangle size={19} className="text-amber-600" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-950">Possiveis causas de atraso ligadas a materiais</h2>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          {materialDelayCauses.map((item) => (
            <article key={item.etapa} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-bold text-slate-950">{item.etapa}</h3>
                <StatusBadge tone={item.severidade === 'critico' ? 'danger' : item.severidade === 'atencao' ? 'warn' : 'neutral'}>
                  {item.severidade}
                </StatusBadge>
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800">{item.problema}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.impacto}</p>
              <p className="mt-3 rounded-md bg-blue-50 p-3 text-sm font-semibold text-blue-800">{item.acaoSugerida}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function AlertasPage({ alertas }) {
  const toneFor = (alerta) => (alerta.severidade === 'critico' ? 'danger' : 'warn');
  return (
    <>
      <PageHeader icon={AlertTriangle} title="Alertas automaticos" subtitle="Regras simuladas para estoque baixo, consumo elevado e desperdicio relevante." />
      <div className="grid gap-3">
        {alertas.map((alerta) => (
          <article key={alerta.id} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className={alerta.severidade === 'critico' ? 'text-rose-600' : 'text-amber-600'} size={20} aria-hidden="true" />
                  <h2 className="font-bold text-slate-950">{alerta.tipo}</h2>
                </div>
                <p className="mt-2 text-sm text-slate-700">{alerta.mensagem}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone={toneFor(alerta)}>{alerta.severidade}</StatusBadge>
                <span className="text-sm text-slate-500">{alerta.data}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function App() {
  const [roleKey, setRoleKey] = useState(null);
  const [currentView, setCurrentView] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [scheduleSteps, setScheduleSteps] = useState(() => {
    try {
      const stored = localStorage.getItem('obra360-schedule-steps');
      return stored ? JSON.parse(stored).map(normalizeScheduleStep) : initialScheduleSteps.map(normalizeScheduleStep);
    } catch {
      return initialScheduleSteps.map(normalizeScheduleStep);
    }
  });
  const [data, setData] = useState({
    obras: [],
    materiais: [],
    estoque: [],
    movimentacoes: [],
    residuos: [],
    alertas: [],
    dashboard: null,
  });

  const loadAll = async () => {
    setLoading(true);
    const [obras, materiais, estoque, movimentacoes, residuos, alertas, dashboard] = await Promise.all([
      api('/obras'),
      api('/materiais'),
      api('/estoque'),
      api('/movimentacoes'),
      api('/sobras'),
      api('/alertas'),
      api('/dashboard'),
    ]);
    setData({ obras, materiais, estoque, movimentacoes, residuos, alertas, dashboard });
    setLoading(false);
  };

  useEffect(() => {
    loadAll().catch((error) => {
      setMessage(error.message);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('obra360-schedule-steps', JSON.stringify(scheduleSteps));
    } catch {
      // localStorage pode estar indisponivel em navegadores restritos.
    }
  }, [scheduleSteps]);

  const role = roleKey ? roles[roleKey] : null;
  const activeView = useMemo(() => {
    if (!role) return currentView;
    return role.views.includes(currentView) ? currentView : role.home;
  }, [currentView, role]);

  const handleLogin = (key) => {
    setRoleKey(key);
    setCurrentView(roles[key].home);
  };

  const saveObra = async (id, payload) => {
    await api(id ? `/obras/${id}` : '/obras', { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
    await loadAll();
  };

  const saveMaterial = async (id, payload) => {
    await api(id ? `/materiais/${id}` : '/materiais', { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
    await loadAll();
  };

  const createMovimentacao = async (payload) => {
    setMessage('');
    try {
      await api('/movimentacoes', { method: 'POST', body: JSON.stringify(payload) });
      await loadAll();
    } catch (error) {
      setMessage(error.message);
      throw error;
    }
  };

  const createResiduo = async (payload) => {
    await api('/sobras', { method: 'POST', body: JSON.stringify(payload) });
    await loadAll();
  };

  const updateStepProgress = (id, value) => {
    setScheduleSteps((current) =>
      current.map((step) => {
        if (step.id !== id) return step;
        return normalizeScheduleStep({ ...step, percentualConcluido: value });
      }),
    );
  };

  const progressSummary = getScheduleSummary(scheduleSteps);

  const renderView = () => {
    if (loading) {
      return <div className="rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">Carregando dados...</div>;
    }

    const views = {
      dashboard: <Dashboard dashboard={data.dashboard} progressSummary={progressSummary} onViewProgress={() => setCurrentView('progresso')} />,
      progresso: <ProgressPage scheduleSteps={scheduleSteps} onUpdateProgress={updateStepProgress} />,
      obras: <ObrasPage obras={data.obras} onSave={saveObra} />,
      materiais: <MateriaisPage materiais={data.materiais} onSave={saveMaterial} />,
      estoque: <EstoquePage estoque={data.estoque} />,
      movimentacoes: (
        <MovimentacoesPage
          obras={data.obras}
          materiais={data.materiais}
          movimentacoes={data.movimentacoes}
          onCreate={createMovimentacao}
          message={message}
        />
      ),
      sobras: <SobrasPage obras={data.obras} materiais={data.materiais} residuos={data.residuos} onCreate={createResiduo} />,
      alertas: <AlertasPage alertas={data.alertas} />,
    };

    return views[activeView] || views.dashboard;
  };

  if (!roleKey) return <LoginScreen onLogin={handleLogin} />;

  return (
    <Shell roleKey={roleKey} currentView={activeView} setCurrentView={setCurrentView} onLogout={() => setRoleKey(null)}>
      {renderView()}
    </Shell>
  );
}

export default App;

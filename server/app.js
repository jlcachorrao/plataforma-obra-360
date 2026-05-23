import express from 'express';
import cors from 'cors';
import {
  createMaterial,
  createMovimentacao,
  createObra,
  createResiduo,
  getAlertas,
  getDashboard,
  listEstoque,
  listMateriais,
  listMovimentacoes,
  listObras,
  listResiduos,
  updateMaterial,
  updateObra,
} from './data.js';

const app = express();

app.use(cors());
app.use(express.json());

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'Plataforma Obra 360 API' });
});

app.get('/api/obras', (req, res) => res.json(listObras()));
app.post('/api/obras', (req, res) => res.status(201).json(createObra(req.body)));
app.put('/api/obras/:id', (req, res) => {
  const item = updateObra(req.params.id, req.body);
  if (!item) return res.status(404).json({ erro: 'Obra nao encontrada.' });
  return res.json(item);
});

app.get('/api/materiais', (req, res) => res.json(listMateriais()));
app.post('/api/materiais', (req, res) => res.status(201).json(createMaterial(req.body)));
app.put('/api/materiais/:id', (req, res) => {
  const item = updateMaterial(req.params.id, req.body);
  if (!item) return res.status(404).json({ erro: 'Material nao encontrado.' });
  return res.json(item);
});

app.get('/api/estoque', (req, res) => res.json(listEstoque()));
app.get('/api/movimentacoes', (req, res) => res.json(listMovimentacoes()));
app.post('/api/movimentacoes', asyncRoute((req, res) => res.status(201).json(createMovimentacao(req.body))));

app.get('/api/sobras', (req, res) => res.json(listResiduos()));
app.post('/api/sobras', asyncRoute((req, res) => res.status(201).json(createResiduo(req.body))));

app.get('/api/alertas', (req, res) => res.json(getAlertas()));
app.get('/api/dashboard', (req, res) => res.json(getDashboard()));

app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ erro: err.message || 'Erro interno.' });
});

export default app;

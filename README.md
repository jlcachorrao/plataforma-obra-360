# Plataforma Obra 360

Protótipo web full-stack para controle inteligente de perdas de materiais na construcao civil. O front-end usa React, Tailwind CSS, lucide-react, Recharts e react-qr-code. O back-end usa Node.js + Express e um banco JSON em memoria com dados simulados.

## Perfis

| Perfil | Uso principal | Paginas adequadas |
| --- | --- | --- |
| Engenheiro de Obras | Planejar e validar consumo da obra | Dashboard, Obras, Materiais, Estoque, Entradas/Saidas, Sobras/Residuos, Alertas |
| Mestre de Obras | Requisitar materiais e registrar consumo de campo | Entradas/Saidas, Estoque, Sobras/Residuos, Alertas, Dashboard |
| Almoxarife | Controlar estoque e rastreio de insumos | Estoque, Entradas/Saidas, Materiais, Alertas, Dashboard |
| Gestor | Ver indicadores e custos de desperdicio | Dashboard, Obras, Estoque, Sobras/Residuos, Alertas |

## Modelo de dados simulado

| Entidade | Campos | Exemplo |
| --- | --- | --- |
| obra | id, nome, endereco, responsavel, status, inicio, previsaoFim | `{ "id": 1, "nome": "Residencial Horizonte", "status": "Em andamento" }` |
| material | id, nome, unidade, categoria, custoUnitario, qrCode | `{ "id": 1, "nome": "Cimento CP II", "unidade": "saco", "custoUnitario": 38.9 }` |
| estoque | id, obraId, materialId, quantidadeAtual, minimo, atualizadoEm | `{ "id": 1, "obraId": 1, "materialId": 1, "quantidadeAtual": 340 }` |
| movimentacao | id, obraId, materialId, tipo, quantidade, data, origemDestino, solicitante, observacao | `{ "tipo": "saida", "quantidade": 160, "data": "2026-05-10" }` |
| residuo | id, obraId, materialId, quantidade, motivo, destino, data, custoEstimado | `{ "quantidade": 18, "motivo": "Sacos rasgados por umidade" }` |

## API REST

Base local: `http://localhost:3333/api`

| Endpoint | Exemplo de requisicao | Resposta esperada |
| --- | --- | --- |
| `GET /api/obras` | sem corpo | `200` + lista de obras |
| `POST /api/obras` | `{ "nome": "Torre Sul", "endereco": "Rua A, 10", "responsavel": "Ana", "status": "Planejamento", "inicio": "2026-05-23", "previsaoFim": "2026-10-30" }` | `201` + obra criada com `id` |
| `PUT /api/obras/1` | `{ "status": "Em andamento" }` | `200` + obra atualizada |
| `GET /api/materiais` | sem corpo | `200` + lista de materiais |
| `POST /api/materiais` | `{ "nome": "Brita 1", "unidade": "m3", "categoria": "Agregados", "custoUnitario": 180, "qrCode": "MAT-BRITA-001" }` | `201` + material criado |
| `PUT /api/materiais/1` | `{ "custoUnitario": 41.5 }` | `200` + material atualizado |
| `GET /api/estoque` | sem corpo | `200` + estoque hidratado com obra/material |
| `GET /api/movimentacoes` | sem corpo | `200` + historico |
| `POST /api/movimentacoes` | `{ "obraId": 1, "materialId": 1, "tipo": "saida", "quantidade": 20, "data": "2026-05-23", "origemDestino": "Torre A", "solicitante": "Mestre de Obras" }` | `201` + movimentacao criada; `409` se o estoque ficar negativo |
| `POST /api/sobras` | `{ "obraId": 1, "materialId": 3, "quantidade": 30, "motivo": "Quebra", "destino": "Reaproveitamento", "data": "2026-05-23" }` | `201` + sobra/residuo criado |
| `GET /api/alertas` | sem corpo | `200` + alertas automaticos |
| `GET /api/dashboard` | sem corpo | `200` + KPIs, consumo por material, desperdicio por obra e ultimas movimentacoes |

## Como rodar

```bash
npm install
npm run dev
```

Depois abra:

- Front-end: `http://127.0.0.1:5173`
- API: `http://localhost:3333/api/health`

Se quiser apontar o front para outra API durante o desenvolvimento, crie um `.env.local`:

```bash
VITE_API_URL=http://localhost:3333/api
```

Scripts uteis:

```bash
npm run api
npm run web
npm run build
npm run check
```

## Criterios de aceitacao

- O login falso permite entrar como Engenheiro, Mestre, Almoxarife ou Gestor.
- O menu muda conforme o perfil selecionado.
- Obras e materiais podem ser criados e editados.
- Entradas aumentam o estoque e saidas reduzem o estoque.
- Uma saida maior que o saldo disponivel retorna erro `409` e o estoque nao fica negativo.
- Alertas aparecem para estoque baixo, consumo elevado e desperdicio relevante.
- O Dashboard reflete dados simulados de consumo e residuos em graficos.
- O QR Code de material e renderizado a partir do campo de codigo.
- Layout responsivo, com labels nos campos e botoes com icones.

## Roteiro de demonstracao manual

1. Rode `npm install` e `npm run dev`.
2. Entre como `Almoxarife` e confira Estoque.
3. Va para Entradas/Saidas e registre uma entrada de `Cimento CP II`.
4. Volte ao Estoque e confirme o aumento do saldo.
5. Registre uma saida maior que o saldo disponivel e veja o bloqueio de estoque negativo.
6. Entre como `Mestre de Obras`, registre uma sobra/residuo e confira a lista.
7. Entre como `Gestor`, abra o Dashboard e veja graficos e KPIs atualizados.
8. Abra Alertas para ver estoque baixo, consumo elevado e desperdicio relevante.

<!-- Melhorias opcionais: exportar CSV, filtros por multiplas obras, visao mais granular por perfil, notificacoes em tempo real, upload de notas fiscais, leitura RFID/QR real e integracao com ERP. -->

## Deploy na Vercel

O projeto ja possui `api/index.js` para rodar o Express como Vercel Function e `vercel.json` com rewrite para `/api`.

### Via CLI

```bash
npm install
npm i -g vercel
vercel login
vercel
vercel --prod
```

Durante o primeiro deploy, confirme:

- Framework: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

### Via GitHub

1. Suba este repositorio para o GitHub.
2. No dashboard da Vercel, clique em `Add New... > Project`.
3. Importe o repositorio.
4. Use as configuracoes detectadas de Vite.
5. Clique em `Deploy`.

Depois do deploy, teste:

- `https://seu-projeto.vercel.app`
- `https://seu-projeto.vercel.app/api/health`

## Deploy da Versão 2 na Vercel

A Versão 2 adiciona a aba `Evolução da Obra`, com cronograma físico, filtros, atualização de progresso, gráfico planejado x real e causas de atraso ligadas a materiais.

### Rodar localmente

```bash
npm install
npm run dev
```

Abra:

- Front-end: `http://127.0.0.1:5173`
- API local: `http://localhost:3333/api/health`

### Testar o build antes do deploy

```bash
npm run build
```

Esse comando deve gerar a pasta `dist` sem erros. O projeto não depende de variáveis de ambiente obrigatórias para rodar na Vercel.

### Enviar alterações para o GitHub

```bash
git add .
git commit -m "feat: adiciona painel de evolução da obra"
git push origin main
```

Após o push para a branch conectada à Vercel, o deploy deve iniciar automaticamente no painel da Vercel. Quando finalizar, teste:

- `https://seu-projeto.vercel.app`
- `https://seu-projeto.vercel.app/api/health`

### Observações da V2

- A atualização de progresso das etapas usa estado local e `localStorage`, mantendo o MVP simples para apresentação.
- Os dados de cronograma ficam em `src/progressData.js`.
- O dashboard principal mostra um resumo da evolução e leva para a nova aba.
- Como o banco ainda é simulado, dados do backend podem reiniciar em deploys ou cold starts da Vercel.

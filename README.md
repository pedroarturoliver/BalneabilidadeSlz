# Balneabilidade São Luís

Painel com mapa interativo para consultar a balneabilidade das praias de São Luís (MA),
a partir dos laudos em PDF publicados pelo órgão ambiental.

## Stack

| Camada     | Tecnologia                                                        |
| ---------- | ----------------------------------------------------------------- |
| API        | Node.js 20+, Express 5, Zod, Pino, Helmet                         |
| Banco      | MongoDB 7 + Mongoose (índice geoespacial `2dsphere`)              |
| Coleta     | Axios + Cheerio (lista os PDFs), pdf-parse (texto), node-cron     |
| OCR        | pdfjs-dist (imagem do PDF) + tesseract.js (português)             |
| Frontend   | React 18, Vite, React-Leaflet (OpenStreetMap), TanStack Query     |
| Infra dev  | Docker Compose (Mongo + Mongo Express)                            |

## Arquitetura (MVC)

```
backend/src
├── config/        env (validado com Zod), logger, conexão Mongo
├── models/        Model: schemas Mongoose (MonitoringPoint, Report, Measurement)
├── repositories/  Model: acesso a dados (consultas Mongo isoladas)
├── services/      Model: regras de negócio (consulta + pipeline de sincronização)
├── views/         View: define o JSON/GeoJSON público que a API devolve
├── controllers/   Controller: request → service → view → response
├── routes/        rotas + validação de entrada
├── middlewares/   erros, validação, autenticação por API key
├── scraper/       coleta de links, extração de texto e parser dos PDFs
└── jobs/          sincronização agendada (cron)

frontend/src
├── services/      Model: cliente HTTP da API
├── hooks/         Controller: busca dados, estado da tela, filtros
└── components/    View: componentes só de renderização
```

### Fluxo de dados

```
Site oficial ──► scraper (links .pdf) ──► download ──► hash SHA-256 (deduplica)
             ──► pdf-parse (texto) ──► reportParser (status por ponto)
             ──► se a tabela for imagem: tableGrid (acha as células) ──► OCR célula a célula
             ──► MongoDB (reports + measurements) ──► API ──► React + Leaflet
```

## Como rodar

```bash
docker compose up -d                       # MongoDB em localhost:27017 (UI em :8081)
cp backend/.env.example backend/.env       # ajuste SOURCE_URL e ADMIN_API_KEY
cp frontend/.env.example frontend/.env
npm install
npm run seed                               # cadastra os pontos de monitoramento
npm run sync                               # baixa e processa os 10 laudos mais recentes (npm run sync 300 = histórico)
npm run import                             # ou: importa PDFs salvos em backend/laudos/
npm run dev                                # API :3333 + Web :5173
npm test                                   # testes rápidos
npm run test:ocr -w backend                # OCR de um laudo real (~20 s)
```

## Endpoints

| Método | Rota                               | Descrição                                     |
| ------ | ---------------------------------- | --------------------------------------------- |
| GET    | `/health`                          | Health check                                  |
| GET    | `/api/v1/points?status=&format=`   | Pontos com status atual (`format=geojson`)    |
| GET    | `/api/v1/points/:code/history`     | Histórico de um ponto                         |
| GET    | `/api/v1/summary`                  | Totais por status + último laudo              |
| GET    | `/api/v1/reports?page=&limit=`     | Laudos processados                            |
| POST   | `/api/v1/sync` (header `x-api-key`)| Dispara a sincronização                       |

## Observações sobre a fonte

- Página: https://www.sema.ma.gov.br/laudos-de-balneabilidade. O scraper entende os formatos de 2022 a 2026
  (título no link, título no parágrafo anterior, links do Google Drive).
- Os laudos são **escaneados**: a tabela é imagem, então o resultado vem do OCR. O modelo de português
  vem do pacote npm `@tesseract.js-data/por` (o OCR não precisa de internet).
- Se o certificado HTTPS do site estiver vencido, baixe os PDFs pelo navegador para `backend/laudos/`
  e rode `npm run import`.

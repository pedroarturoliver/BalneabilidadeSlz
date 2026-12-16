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
Site oficial ──► scraper (links .pdf) ──► já está no banco? (pula) ──► download ──► hash SHA-256
             ──► pdf-parse (texto) ──► reportParser (status por ponto)
             ──► se a tabela for imagem: tableGrid (acha as células) ──► OCR célula a célula
             ──► Markdown ──► compara com o do banco ──► MongoDB ──► API ──► React + Leaflet
```

## Como rodar

```bash
docker compose up -d                       # MongoDB em localhost:27017 (UI em :8081)
cp backend/.env.example backend/.env       # ajuste SOURCE_URL e ADMIN_API_KEY
cp frontend/.env.example frontend/.env
npm install
npm run seed                               # cadastra os pontos de monitoramento
npm run sync                               # verifica os 30 laudos mais recentes (-- --ano 2026 = o ano; -- --todos = a página toda)
npm run import                             # ou: importa PDFs salvos em backend/laudos/
npm run dev                                # API :3333 + Web :5173
npm test                                   # testes rápidos
npm run test:ocr -w backend                # OCR de um laudo real (~20 s)
```

## Sincronização automática

Com a API rodando (`npm run dev` ou `npm start`), os laudos novos entram sozinhos:

- **Ao subir a API** (`SYNC_ON_START=true`): pega o que saiu enquanto ela estava desligada.
- **Pelo cron** (`SYNC_CRON`, padrão `0 8,18 * * *`, horário de Fortaleza): verifica a página da SEMA duas vezes por dia.

Em cada verificação, o scraper lista os 30 laudos mais recentes e baixa **só os que ainda não foram
processados**. Os pontos de cada laudo novo são extraídos na hora.
Se um laudo falhar, ele é tentado de novo na próxima verificação.

### Laudos no banco (e o Markdown)

O PDF não é guardado: os dados de cada laudo ficam no MongoDB.

- Na verificação, um laudo listado no site **só é baixado se o banco não tiver laudo com o mesmo link
  ou o mesmo número**.
- Ao baixar, o PDF é lido em memória e vira um Markdown (período, coleta e tabela com a condição de
  cada ponto). Esse Markdown é **comparado com o que está no banco**: se for um laudo novo, é gravado;
  se mudou (outro resultado, data corrigida), o banco é atualizado; se é igual, nada muda.
- `npm run sync -- --reprocessar` baixa de novo os laudos já processados para fazer essa comparação
  (combine com `--ano 2026` ou `--todos`).

## Publicação (Vercel + MongoDB Atlas + GitHub Actions)

| Parte | Onde roda |
| ----- | --------- |
| Site (React) | Vercel, arquivos estáticos de `frontend/dist` |
| API (Express) | Vercel, função serverless em `api/index.js` (rotas `/api/*`) |
| Banco | MongoDB Atlas |
| Sincronização (download + OCR) | GitHub Actions, às 8h e 18h (`.github/workflows/sync.yml`) |

A sincronização não roda na Vercel porque o OCR demora mais que o limite de uma função serverless;
por isso lá o `POST /api/v1/sync` responde 501.

1. **Atlas:** crie um cluster gratuito (M0), um usuário do banco e, em *Network Access*, libere
   `0.0.0.0/0` (Vercel e GitHub Actions não têm IP fixo). Copie a connection string.
2. **Dados:** copie o banco local para o Atlas (com o `docker compose` rodando):
   ```bash
   docker exec balneabilidade-mongo sh -c \
     'mongodump --db balneabilidade --archive | mongorestore --uri "<connection string>" --archive'
   ```
3. **Vercel:** *Add New → Project*, importe o repositório (deixe a raiz do projeto; o `vercel.json`
   já diz como fazer o build) e cadastre as variáveis de ambiente:
   `MONGODB_URI`, `SOURCE_URL`, `ADMIN_API_KEY` (uma chave forte) e `NODE_ENV=production`.
4. **GitHub:** em *Settings → Secrets and variables → Actions*, crie o secret `MONGODB_URI`.
   Para testar, rode o workflow *Sincronizar laudos* na aba *Actions*.



| Método | Rota                               | Descrição                                     |
| ------ | ---------------------------------- | --------------------------------------------- |
| GET    | `/health`                          | Health check                                  |
| GET    | `/api/v1/points?status=&report=&format=` | Pontos com status atual, ou de um laudo (`report=<id>`) |
| GET    | `/api/v1/points/:code/history`     | Histórico de um ponto                         |
| GET    | `/api/v1/summary?report=`          | Totais por status + último laudo (ou o laudo escolhido) |
| GET    | `/api/v1/reports?page=&limit=&from=&to=` | Laudos processados, paginados (`from`/`to` = data do laudo, AAAA-MM-DD) |
| POST   | `/api/v1/sync` (header `x-api-key`)| Dispara a sincronização                       |

## Observações sobre a fonte

- Página: https://www.sema.ma.gov.br/laudos-de-balneabilidade. O scraper entende os formatos de 2022 a 2026
  (título no link, título no parágrafo anterior, links do Google Drive).
- Os laudos são **escaneados**: a tabela é imagem, então o resultado vem do OCR. O modelo de português
  vem do pacote npm `@tesseract.js-data/por` (o OCR não precisa de internet).
- Se o certificado HTTPS do site estiver vencido, baixe os PDFs pelo navegador para `backend/laudos/`
  e rode `npm run import`.

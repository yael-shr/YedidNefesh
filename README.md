# YedidNefesh
a full-stack digital platform dedicated to spiritual and Jewish content, short daily clips, and personal community stories. It combines channel management and social interactions with AI-powered recommendations, smart chapters, and a moderated advertising system

## Development

```powershell
npm ci --prefix server
npm ci --prefix client
npm run dev --prefix server
npm run dev --prefix client
```

Copy `server/.env.example` and `client/.env.example` to `.env` before running locally.

## Quality checks

```powershell
npm run lint --prefix server
npm test --prefix server
npm run lint --prefix client
npm test --prefix client
npm run build --prefix client
```

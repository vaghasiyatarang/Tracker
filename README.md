# Employee Working Hours Tracker: Frontend

Next.js 16 (App Router) frontend for the NestJS backend. This is the **foundation only**: routing, authentication,
API services and types. Pages contain placeholder content.

## Run

```bash
npm install
cp .env.example .env.local   # set BACKEND_API_URL
npm run dev                  # http://localhost:3001
```

The backend defaults to port 3000 and the frontend to 3001 (`next dev -p 3001`), so they do not clash.
Start the NestJS backend first (MongoDB replica set required, see the backend README).

## Limitations
- Logout removes the cookie, but the backend uses stateless tokens, so a copied token stays valid until it expires.
- Not yet verified by a build: this code was written without being able to run `npm install` / `next build`.

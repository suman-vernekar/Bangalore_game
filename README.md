# Namma Bengaluru Trail (MERN)
A clue-guessing game about places to visit in Bangalore.

## Run
1. Start MongoDB (local or Atlas).
2. Server: `cd server && cp .env.example .env` (set a long JWT_SECRET), then `npm i && npm run seed && npm run dev`
3. Client: `cd client && npm i && npm run dev` and open http://localhost:5173

## Security built in
- JWT (HS256, 2h) in httpOnly + SameSite=Strict + Secure(prod) cookie
- bcrypt (cost 12), generic login errors, no user enumeration
- helmet headers, strict CORS whitelist, CSRF custom-header check, 10kb body limit
- express-rate-limit: global 300/15min, auth 10/15min, game 40/min, upload 5/hour
- express-mongo-sanitize (NoSQL injection), hpp, express-validator (+escape)
- multer: memory storage, 2MB, 1 file, mimetype + magic-byte check, random filenames, served with nosniff + CSP
- Answers verified server-side with short-lived single-use signed tokens (no score cheating)
- Errors never leak stack traces

## Before going live
Use HTTPS, NODE_ENV=production, a secret manager for JWT_SECRET, MongoDB auth + IP allow-list, and serve client and API from the same domain.
"# Bangalore_game" 
"# Bangalore_game" 
"# Bangalore_game" 

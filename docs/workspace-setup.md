# Dhanlaxmi RO

- `frontend/`: React website, styles, images, public configuration and Vite build scripts.
- `backend/`: Express API, SMTP email delivery, email templates, tests and private `.env` configuration.

Run these commands in two terminals from the project root:

```powershell
cd backend
npm.cmd install
npm.cmd run dev
```

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Production enquiry forms use `https://api.dhanlaxmiro.services/api/enquiries`. Local development submits to `/api/enquiries` through Vite, which proxies to the same live backend without forwarding the browser Origin header. Set `VITE_API_URL` in `frontend/.env.local` to change the backend origin, then restart Vite or rebuild. For a local backend, use `VITE_API_URL=http://localhost:3009`. Existing SMTP settings are in `backend/.env`; a new installation can use `backend/.env.example`.

For production, run `npm.cmd run build` in `frontend`, then `npm.cmd start` in `backend`. The backend serves the built website and API.

See [frontend setup](../../frontend/README.md) and [backend setup](../README.md) for details.

VPS hosting configuration and launch steps are in [deploy/README.md](../deploy/README.md). These files are prepared locally and have not been installed on a remote VPS. Service pages include direct call, service-specific WhatsApp and callback actions.

# Profitly: Frontend (React + Vite)

The web app for **Using Data Analytics to Identify Factors Affecting the Profitability of Small Businesses**. All amounts are in Nigerian Naira (₦), and no sign-up is needed: open the app, enter your business details and get an instant analysis.

Backend (Django API): https://github.com/Dazzldgreat/Using-Data-Analytics-to-Identify-Factors-Affecting-the-Profitability-of-Small-Businesses-backend

## Pages

- **Analyse my business** (landing page): enter revenue, expenses, marketing spend, staff and years in business. You get your profit, margin, percentile rank, comparison with your industry and the top 25%, and recommendations in ₦.
- **Overview:** totals, average margin, factor correlations, scatter plot, margins by industry and key takeaways.
- **Profit factors:** correlation of each factor with profit margin, plus margin by quarter.
- **Industry view:** best and worst sectors, revenue share and a sortable industry table.
- **Business data:** add, edit, delete, search, filter, upload CSV and export CSV.
- **Settings** and **Help & support**.

## Run locally

Start the backend first (see the backend repository). It runs on port 8001. Then:

```powershell
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` requests to `http://127.0.0.1:8001` (see `vite.config.js`).

## Build

```powershell
npm run build
```

This creates `dist/`. If the frontend and backend folders sit side by side (`frontend/` and `backend/`), Django serves this build at http://127.0.0.1:8001.

## Tech

React 18, Vite 6, Recharts and lucide-react.

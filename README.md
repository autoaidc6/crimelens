# CrimeLens London MVP

CrimeLens is a modern, responsive web application for exploring official UK crime statistics in London boroughs. It is built to serve as the easiest place to view crime trends, interactive maps, and categorical breakdowns of incidents.

## Features
- **Search & Explore**: Instantly find London boroughs to view their statistics.
- **Interactive Maps**: Powered by MapLibre GL JS, featuring custom styling and marker visualizations.
- **Monthly Trends & Charts**: Powered by ECharts, providing pie charts for categories and line charts for temporal trends.
- **Modular Ingestion**: Built-in backend ingestion pipeline pulling directly from the official Police UK API into a durable SQLite database.
- **Modern UI**: Built with React, Tailwind CSS, and shadcn/ui.

## Architecture
- **Frontend**: React (Vite), React Router, TanStack Query, Tailwind CSS v4, ECharts, MapLibre.
- **Backend**: Express.js server providing REST APIs (`/api/boroughs`, `/api/crimes`, `/api/stats`).
- **Database**: SQLite3 via `better-sqlite3` for high-performance relational storage without the overhead of a dedicated cloud cluster.

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Seed the Database
The MVP uses local SQLite to store crime data. To populate the database with real official data from the Police UK API:
```bash
node ingest.mjs
```
This will fetch ~8000+ real incidents from Camden, Westminster, and Islington for a sample month (Nov 2023).

### 3. Start the Development Server
```bash
npm run dev
```
The application will be available on http://localhost:3000.

## Production Build
To build the application for production:
```bash
npm run build
npm start
```

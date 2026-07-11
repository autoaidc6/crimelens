import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import fs from 'fs';
import {
  BOROUGHS,
  getDatabaseCoverage,
  resetDatabase,
  getActiveTask,
  startBatchIngestion
} from './server/policeService';

const db = new Database('crimes.db');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS crimes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    crime_id TEXT UNIQUE,
    month TEXT,
    category TEXT,
    location_name TEXT,
    latitude REAL,
    longitude REAL,
    outcome TEXT,
    police_force TEXT,
    borough TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.post('/api/log', (req, res) => {
    console.error('CLIENT ERROR LOG:', req.body);
    fs.appendFileSync('client-errors.log', JSON.stringify(req.body) + '\n');
    res.sendStatus(200);
  });

  // Data ingestion endpoint
  app.post('/api/ingest', async (req, res) => {
    try {
      const { lat, lng, date, boroughSlug } = req.body;
      if (!lat || !lng || !date || !boroughSlug) {
        return res.status(400).json({ error: 'Missing parameters' });
      }

      console.log(`Ingesting data for ${boroughSlug} at ${lat}, ${lng} for ${date}`);
      const response = await fetch(`https://data.police.uk/api/crimes-street/all-crime?lat=${lat}&lng=${lng}&date=${date}`);
      
      if (!response.ok) {
        console.error('Police API failed:', response.status, response.statusText);
        return res.status(response.status).json({ error: 'Failed to fetch from Police UK API' });
      }

      const data = await response.json();
      console.log(`Fetched ${data.length} crimes`);

      const insert = db.prepare(`
        INSERT OR IGNORE INTO crimes (crime_id, month, category, location_name, latitude, longitude, outcome, police_force, borough)
        VALUES (@crime_id, @month, @category, @location_name, @latitude, @longitude, @outcome, @police_force, @borough)
      `);

      const insertMany = db.transaction((crimes) => {
        let count = 0;
        for (const crime of crimes) {
           if (!crime.id) continue;
           insert.run({
             crime_id: String(crime.id),
             month: crime.month,
             category: crime.category,
             location_name: crime.location?.street?.name || '',
             latitude: crime.location?.latitude ? parseFloat(crime.location.latitude) : null,
             longitude: crime.location?.longitude ? parseFloat(crime.location.longitude) : null,
             outcome: crime.outcome_status?.category || 'Unknown',
             police_force: 'Metropolitan Police',
             borough: boroughSlug
           });
           count++;
        }
        return count;
      });

      const count = insertMany(data);
      res.json({ message: 'Ingestion completed', count });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Ingestion failed' });
    }
  });

  // Police Ingestion Service endpoints
  app.get('/api/service/stats', (req, res) => {
    try {
      const coverage = getDatabaseCoverage(db);
      res.json(coverage);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/service/task', (req, res) => {
    res.json(getActiveTask());
  });

  app.post('/api/service/ingest', async (req, res) => {
    try {
      const { boroughSlugs, months, dryRun } = req.body;
      if (!Array.isArray(boroughSlugs) || !Array.isArray(months) || boroughSlugs.length === 0 || months.length === 0) {
        return res.status(400).json({ error: 'Invalid parameters. boroughSlugs and months are required arrays.' });
      }
      
      const task = await startBatchIngestion(db, boroughSlugs, months, { dryRun: !!dryRun });
      res.json(task);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post('/api/service/reset', (req, res) => {
    try {
      const result = resetDatabase(db);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/boroughs', async (req, res) => {
    res.json(BOROUGHS);
  });

  app.get('/api/borough/:slug', async (req, res) => {
     const borough = BOROUGHS.find(b => b.slug === req.params.slug);
     if (borough) {
       res.json(borough);
     } else {
       res.status(404).json({ error: 'Not found' });
     }
  });

  app.get('/api/crimes', async (req, res) => {
    try {
      const { borough, category, month, limit } = req.query;
      let query = 'SELECT * FROM crimes WHERE 1=1';
      const params: any[] = [];
      
      if (borough) {
        query += ' AND borough = ?';
        params.push(borough);
      }
      if (category) {
        query += ' AND category = ?';
        params.push(category);
      }
      if (month) {
        query += ' AND month = ?';
        params.push(month);
      }

      query += ' LIMIT ?';
      params.push(parseInt(limit as string) || 1000);
      
      const crimes = db.prepare(query).all(...params);
      res.json(crimes);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch crimes' });
    }
  });

  app.get('/api/stats', async (req, res) => {
    try {
        const { borough } = req.query;
        let query = 'SELECT * FROM crimes WHERE 1=1';
        const params: any[] = [];
        
        if (borough) {
            query += ' AND borough = ?';
            params.push(borough);
        }
        
        const crimes = db.prepare(query).all(...params) as any[];
        
        const total = crimes.length;
        const categories: Record<string, number> = {};
        const months: Record<string, number> = {};

        crimes.forEach(c => {
            categories[c.category] = (categories[c.category] || 0) + 1;
            months[c.month] = (months[c.month] || 0) + 1;
        });

        res.json({ total, categories, months });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to compute stats' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

import Database from 'better-sqlite3';

const db = new Database('crimes.db');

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

async function ingest() {
  const boroughs = [
    { slug: 'camden', lat: 51.5290, lng: -0.1255 },
    { slug: 'westminster', lat: 51.4973, lng: -0.1372 },
    { slug: 'islington', lat: 51.5416, lng: -0.1022 },
  ];

  for (const b of boroughs) {
    console.log(`Ingesting ${b.slug}...`);
    try {
      const response = await fetch(`https://data.police.uk/api/crimes-street/all-crime?lat=${b.lat}&lng=${b.lng}&date=2023-11`);
      const data = await response.json();
      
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
             borough: b.slug
           });
           count++;
        }
        return count;
      });

      const count = insertMany(data);
      console.log(`Result for ${b.slug}: ${count}`);
    } catch (e) {
      console.error(`Failed to ingest ${b.slug}:`, e);
    }
  }
}

ingest();

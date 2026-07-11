import Database from 'better-sqlite3';
import fs from 'fs';

export interface Borough {
  id: string;
  name: string;
  slug: string;
  population: number;
  area_km2: number;
  lat: number;
  lng: number;
}

export const BOROUGHS: Borough[] = [
  { id: 'camden', name: 'Camden', slug: 'camden', population: 262226, area_km2: 21.8, lat: 51.5290, lng: -0.1255 },
  { id: 'westminster', name: 'Westminster', slug: 'westminster', population: 269848, area_km2: 21.48, lat: 51.4973, lng: -0.1372 },
  { id: 'islington', name: 'Islington', slug: 'islington', population: 239400, area_km2: 14.86, lat: 51.5416, lng: -0.1022 },
  { id: 'hackney', name: 'Hackney', slug: 'hackney', population: 281120, area_km2: 19.06, lat: 51.5450, lng: -0.0553 },
  { id: 'southwark', name: 'Southwark', slug: 'southwark', population: 318830, area_km2: 28.85, lat: 51.5035, lng: -0.0804 },
  { id: 'lambeth', name: 'Lambeth', slug: 'lambeth', population: 326034, area_km2: 26.82, lat: 51.4607, lng: -0.1163 },
  { id: 'kensington-and-chelsea', name: 'Kensington & Chelsea', slug: 'kensington-and-chelsea', population: 156197, area_km2: 12.13, lat: 51.5020, lng: -0.1947 },
  { id: 'tower-hamlets', name: 'Tower Hamlets', slug: 'tower-hamlets', population: 310300, area_km2: 19.77, lat: 51.5099, lng: -0.0059 },
  { id: 'wandsworth', name: 'Wandsworth', slug: 'wandsworth', population: 329700, area_km2: 34.26, lat: 51.4567, lng: -0.1910 },
  { id: 'croydon', name: 'Croydon', slug: 'croydon', population: 385300, area_km2: 87.00, lat: 51.3714, lng: -0.0977 },
  { id: 'barnet', name: 'Barnet', slug: 'barnet', population: 389600, area_km2: 86.11, lat: 51.6252, lng: -0.1991 },
  { id: 'ealing', name: 'Ealing', slug: 'ealing', population: 341800, area_km2: 55.53, lat: 51.5130, lng: -0.3089 },
  { id: 'brent', name: 'Brent', slug: 'brent', population: 329800, area_km2: 43.24, lat: 51.5588, lng: -0.2817 },
  { id: 'haringey', name: 'Haringey', slug: 'haringey', population: 268600, area_km2: 29.60, lat: 51.5900, lng: -0.1110 },
  { id: 'newham', name: 'Newham', slug: 'newham', population: 353100, area_km2: 36.22, lat: 51.5077, lng: 0.0469 },
  { id: 'greenwich', name: 'Greenwich', slug: 'greenwich', population: 288200, area_km2: 47.35, lat: 51.4892, lng: 0.0648 },
  { id: 'lewisham', name: 'Lewisham', slug: 'lewisham', population: 301300, area_km2: 35.15, lat: 51.4452, lng: -0.0209 },
  { id: 'hounslow', name: 'Hounslow', slug: 'hounslow', population: 271500, area_km2: 55.98, lat: 51.4746, lng: -0.3610 },
  { id: 'richmond-upon-thames', name: 'Richmond upon Thames', slug: 'richmond-upon-thames', population: 198000, area_km2: 57.41, lat: 51.4479, lng: -0.3260 },
  { id: 'merton', name: 'Merton', slug: 'merton', population: 206500, area_km2: 37.62, lat: 51.4014, lng: -0.1958 }
];

export interface ActiveTask {
  status: 'idle' | 'running' | 'completed' | 'failed';
  progress: number;
  totalItems: number;
  processedItems: number;
  currentBorough: string;
  currentMonth: string;
  logs: string[];
  error?: string;
  startTime?: string;
  endTime?: string;
}

// Global state to track active background fetch tasks
let activeTask: ActiveTask = {
  status: 'idle',
  progress: 0,
  totalItems: 0,
  processedItems: 0,
  currentBorough: '',
  currentMonth: '',
  logs: []
};

// Helper utility to sleep for a specified duration (useful for rate limiting)
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function getActiveTask(): ActiveTask {
  return activeTask;
}

export function logToTask(message: string) {
  const timestamp = new Date().toISOString().substring(11, 19);
  const logLine = `[${timestamp}] ${message}`;
  console.log(`[POLICE-INGEST] ${message}`);
  activeTask.logs.push(logLine);
  // Keep logs at a reasonable limit
  if (activeTask.logs.length > 200) {
    activeTask.logs.shift();
  }
}

/**
 * Get comprehensive statistics of SQLite crimes database
 */
export function getDatabaseCoverage(db: Database.Database) {
  try {
    // Total crime count
    const totalRow = db.prepare('SELECT COUNT(*) as count FROM crimes').get() as { count: number };
    const totalCount = totalRow ? totalRow.count : 0;

    // Crime count per borough
    const boroughStats = db.prepare(`
      SELECT borough, COUNT(*) as count, MIN(month) as min_month, MAX(month) as max_month
      FROM crimes
      GROUP BY borough
    `).all() as Array<{ borough: string; count: number; min_month: string; max_month: string }>;

    // Map stats by borough slug
    const statsMap: Record<string, { count: number; minMonth: string; maxMonth: string }> = {};
    boroughStats.forEach((row) => {
      statsMap[row.borough] = {
        count: row.count,
        minMonth: row.min_month || 'N/A',
        maxMonth: row.max_month || 'N/A'
      };
    });

    // Populate results with all defined boroughs to return 0 if they don't exist in db
    const coverage = BOROUGHS.map((b) => {
      const bStat = statsMap[b.slug] || { count: 0, minMonth: 'N/A', maxMonth: 'N/A' };
      return {
        ...b,
        count: bStat.count,
        minMonth: bStat.minMonth,
        maxMonth: bStat.maxMonth
      };
    });

    return {
      totalCrimes: totalCount,
      boroughs: coverage
    };
  } catch (error: any) {
    console.error('Failed to get database coverage:', error);
    throw error;
  }
}

/**
 * Clear all crimes from database
 */
export function resetDatabase(db: Database.Database) {
  try {
    db.prepare('DELETE FROM crimes').run();
    logToTask('Database reset successfully. All crime records purged.');
    return { success: true, message: 'All crime records deleted.' };
  } catch (error: any) {
    console.error('Failed to reset database:', error);
    throw error;
  }
}

/**
 * Fetch crime data from Police UK API for a specific borough, coordinates, and month.
 */
export async function fetchAndIngestCrimeData(
  db: Database.Database,
  boroughSlug: string,
  lat: number,
  lng: number,
  date: string,
  options: { dryRun?: boolean } = {}
) {
  const boroughName = BOROUGHS.find((b) => b.slug === boroughSlug)?.name || boroughSlug;
  logToTask(`Initiating API fetch for ${boroughName} (${date}) at coordinates [${lat}, ${lng}]`);

  if (options.dryRun) {
    logToTask(`[Dry Run] Simulating fetch for ${boroughName}...`);
    await sleep(400);
    return { count: 120, inserted: 120, skipped: 0, message: 'Dry run completed' };
  }

  // Fetch from the official Police UK street level crime endpoint
  const url = `https://data.police.uk/api/crimes-street/all-crime?lat=${lat}&lng=${lng}&date=${date}`;
  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    logToTask(`API Error: ${response.status} ${response.statusText} - ${errorText}`);
    throw new Error(`Police UK API returned status ${response.status}: ${response.statusText}`);
  }

  const crimes = await response.json();
  if (!Array.isArray(crimes)) {
    throw new Error('Expected API response to be an array of crimes');
  }

  logToTask(`Received ${crimes.length} incidents from Police UK API. Committing to database...`);

  const insert = db.prepare(`
    INSERT OR IGNORE INTO crimes (crime_id, month, category, location_name, latitude, longitude, outcome, police_force, borough)
    VALUES (@crime_id, @month, @category, @location_name, @latitude, @longitude, @outcome, @police_force, @borough)
  `);

  let insertedCount = 0;
  let skippedCount = 0;

  const runTransaction = db.transaction((crimeList) => {
    for (const crime of crimeList) {
      if (!crime.id) {
        skippedCount++;
        continue;
      }
      
      const result = insert.run({
        crime_id: String(crime.id),
        month: crime.month || date,
        category: crime.category || 'other-crime',
        location_name: crime.location?.street?.name || 'Unknown Location',
        latitude: crime.location?.latitude ? parseFloat(crime.location.latitude) : null,
        longitude: crime.location?.longitude ? parseFloat(crime.location.longitude) : null,
        outcome: crime.outcome_status?.category || 'Unknown',
        police_force: 'Metropolitan Police',
        borough: boroughSlug
      });

      if (result.changes > 0) {
        insertedCount++;
      } else {
        skippedCount++;
      }
    }
  });

  runTransaction(crimes);

  logToTask(`Finished database commit. Inserted: ${insertedCount} new crimes, Skipped/Duplicates: ${skippedCount}.`);
  return {
    count: crimes.length,
    inserted: insertedCount,
    skipped: skippedCount
  };
}

/**
 * Execute background ingestion process for multiple boroughs and months with rate limit pacing.
 */
export async function startBatchIngestion(
  db: Database.Database,
  boroughSlugs: string[],
  months: string[],
  options: { dryRun?: boolean } = {}
) {
  if (activeTask.status === 'running') {
    throw new Error('An ingestion process is already running in the background.');
  }

  const totalSteps = boroughSlugs.length * months.length;
  activeTask = {
    status: 'running',
    progress: 0,
    totalItems: totalSteps,
    processedItems: 0,
    currentBorough: '',
    currentMonth: '',
    logs: [],
    startTime: new Date().toISOString()
  };

  logToTask(`Starting batch ingestion task for ${boroughSlugs.length} boroughs across ${months.length} months (${totalSteps} fetch calls total)`);
  if (options.dryRun) {
    logToTask('TASK RUNNING IN DRY RUN MODE (no database writes)');
  }

  // Non-blocking background execution
  (async () => {
    try {
      let stepCount = 0;
      for (const bSlug of boroughSlugs) {
        const borough = BOROUGHS.find((b) => b.slug === bSlug);
        if (!borough) {
          logToTask(`Warning: Borough slug "${bSlug}" not found in list. Skipping.`);
          stepCount += months.length;
          activeTask.processedItems = stepCount;
          activeTask.progress = Math.round((stepCount / totalSteps) * 100);
          continue;
        }

        activeTask.currentBorough = borough.name;

        for (const month of months) {
          activeTask.currentMonth = month;
          stepCount++;
          logToTask(`[Step ${stepCount}/${totalSteps}] Processing ${borough.name} for month ${month}`);

          try {
            await fetchAndIngestCrimeData(db, borough.slug, borough.lat, borough.lng, month, options);
          } catch (err: any) {
            logToTask(`Error during fetch for ${borough.name} (${month}): ${err.message}`);
          }

          // Update active task state
          activeTask.processedItems = stepCount;
          activeTask.progress = Math.round((stepCount / totalSteps) * 100);

          // Pacing to prevent hitting Police API rate limits (15 requests/sec). 
          // 800ms delay provides ample safety.
          if (stepCount < totalSteps) {
            logToTask('Enforcing API rate-limiting delay (800ms)...');
            await sleep(800);
          }
        }
      }

      activeTask.status = 'completed';
      activeTask.endTime = new Date().toISOString();
      activeTask.currentBorough = '';
      activeTask.currentMonth = '';
      logToTask(`Batch ingestion process successfully finished at ${activeTask.endTime}. Progress: 100%.`);
    } catch (e: any) {
      activeTask.status = 'failed';
      activeTask.endTime = new Date().toISOString();
      activeTask.error = e.message;
      logToTask(`CRITICAL: Ingestion task failed: ${e.message}`);
    }
  })();

  return activeTask;
}

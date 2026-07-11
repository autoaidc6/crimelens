import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Database, Play, CheckCircle2, AlertCircle, Trash2, 
  Loader2, Activity, RefreshCw, Layers, Calendar, CheckSquare, Square
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface BoroughCoverage {
  id: string;
  name: string;
  slug: string;
  population: number;
  area_km2: number;
  count: number;
  minMonth: string;
  maxMonth: string;
}

interface DatabaseStats {
  totalCrimes: number;
  boroughs: BoroughCoverage[];
}

interface ActiveTask {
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

const AVAILABLE_MONTHS = [
  '2024-03', '2024-02', '2024-01', 
  '2023-12', '2023-11', '2023-10', 
  '2023-09', '2023-08'
];

export default function DataManager() {
  const queryClient = useQueryClient();
  const consoleEndRef = useRef<HTMLDivElement>(null);

  const [selectedBoroughs, setSelectedBoroughs] = useState<string[]>(['camden', 'westminster']);
  const [selectedMonths, setSelectedMonths] = useState<string[]>(['2023-11']);
  const [dryRun, setDryRun] = useState(false);
  const [isPurging, setIsPurging] = useState(false);

  // Poll database coverage stats
  const { data: stats, refetch: refetchStats, isLoading: isLoadingStats } = useQuery<DatabaseStats>({
    queryKey: ['dbStats'],
    queryFn: async () => {
      const res = await fetch('/api/service/stats');
      if (!res.ok) throw new Error('Failed to load stats');
      return res.json();
    }
  });

  // Poll active ingestion task
  const { data: task, refetch: refetchTask } = useQuery<ActiveTask>({
    queryKey: ['activeTask'],
    queryFn: async () => {
      const res = await fetch('/api/service/task');
      if (!res.ok) throw new Error('Failed to load active task');
      return res.json();
    },
    refetchInterval: (query) => {
      const state = query.state.data;
      return state && state.status === 'running' ? 1000 : false;
    }
  });

  // Auto scroll logs when new items are added
  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [task?.logs]);

  // Handle task polling when running
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (task?.status === 'running') {
      interval = setInterval(() => {
        refetchTask();
        refetchStats();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [task?.status, refetchTask, refetchStats]);

  // Start ingestion mutation
  const startIngestMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/service/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boroughSlugs: selectedBoroughs,
          months: selectedMonths,
          dryRun
        })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to start ingestion');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeTask'] });
      queryClient.invalidateQueries({ queryKey: ['dbStats'] });
      refetchTask();
    }
  });

  // Clear database mutation
  const purgeMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/service/reset', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to clear database');
      return res.json();
    },
    onSuccess: () => {
      setIsPurging(false);
      queryClient.invalidateQueries({ queryKey: ['dbStats'] });
      queryClient.invalidateQueries({ queryKey: ['crimes'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      refetchStats();
    }
  });

  const handleBoroughToggle = (slug: string) => {
    setSelectedBoroughs(prev => 
      prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug]
    );
  };

  const handleMonthToggle = (month: string) => {
    setSelectedMonths(prev => 
      prev.includes(month) ? prev.filter(m => m !== month) : [...prev, month]
    );
  };

  const selectAllBoroughs = () => {
    if (!stats) return;
    const allSlugs = stats.boroughs.map(b => b.slug);
    setSelectedBoroughs(selectedBoroughs.length === allSlugs.length ? [] : allSlugs);
  };

  const triggerQuickSeed = async (type: 'demo' | 'full') => {
    if (task?.status === 'running') return;
    
    if (type === 'demo') {
      setSelectedBoroughs(['camden', 'westminster', 'islington']);
      setSelectedMonths(['2023-11']);
      setDryRun(false);
    } else {
      if (stats) {
        setSelectedBoroughs(stats.boroughs.map(b => b.slug));
        setSelectedMonths(['2023-11']);
        setDryRun(false);
      }
    }
    
    // Slight timeout so UI reflects selections first
    setTimeout(() => {
      startIngestMutation.mutate();
    }, 100);
  };

  const isTaskRunning = task?.status === 'running';

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8 bg-[#020617] text-slate-100 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h2 className="text-xs font-semibold text-blue-500 uppercase tracking-widest mb-1">Utility Console</h2>
          <h1 className="text-4xl font-extrabold tracking-tight text-white mb-2 flex items-center gap-3">
            <Database className="h-9 w-9 text-blue-500" />
            UK Police API Ingestion Utility
          </h1>
          <p className="text-sm text-slate-400">
            A real-time service manager to fetch street-level crime records, pace API requests to comply with rate-limiting, and populate the local database.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => { refetchStats(); refetchTask(); }}
            className="bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
            disabled={isLoadingStats}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingStats ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            variant="destructive" 
            size="sm"
            onClick={() => setIsPurging(true)}
            className="bg-red-950/40 text-red-400 border border-red-900/50 hover:bg-red-900 hover:text-white"
            disabled={isTaskRunning}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Purge Database
          </Button>
        </div>
      </div>

      {/* Database Purge Warning Modal */}
      {isPurging && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full bg-slate-900 border-slate-800 text-slate-100">
            <CardHeader>
              <CardTitle className="text-lg font-bold flex items-center gap-2 text-red-500">
                <AlertCircle className="h-5 w-5" />
                Confirm Data Purge
              </CardTitle>
              <CardDescription className="text-slate-400">
                Are you absolutely sure you want to delete all stored crime records from the database? This action is irreversible.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-end gap-3 pt-4">
              <Button 
                variant="outline" 
                onClick={() => setIsPurging(false)}
                className="bg-slate-950 border-slate-800 hover:bg-slate-800"
              >
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={() => purgeMutation.mutate()}
                disabled={purgeMutation.isPending}
                className="bg-red-600 hover:bg-red-500 text-white"
              >
                {purgeMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Purge All Data
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left/Middle Column: Configuration Panel */}
        <div className="lg:col-span-2 space-y-8">
          <Card className="bg-slate-900/40 border-slate-800 shadow-xl overflow-hidden">
            <CardHeader className="border-b border-slate-800/60 bg-slate-900/20 py-4">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-200">
                <Layers className="h-5 w-5 text-indigo-400" />
                Step 1: Select London Boroughs
              </CardTitle>
              <CardDescription className="text-slate-500">
                Choose which of the 20 supported London boroughs to query.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs text-slate-500 uppercase tracking-wider">
                  Selected: {selectedBoroughs.length} / {stats?.boroughs.length || 20}
                </span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={selectAllBoroughs}
                  className="h-8 text-xs text-blue-400 hover:text-blue-300 hover:bg-slate-800"
                >
                  {selectedBoroughs.length === (stats?.boroughs.length || 20) ? 'Deselect All' : 'Select All'}
                </Button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {stats?.boroughs.map((b) => {
                  const isSelected = selectedBoroughs.includes(b.slug);
                  return (
                    <button
                      key={b.slug}
                      onClick={() => handleBoroughToggle(b.slug)}
                      disabled={isTaskRunning}
                      className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                        isSelected 
                          ? 'bg-blue-600/10 border-blue-500 text-blue-400 shadow-[0_0_12px_rgba(37,99,235,0.15)]' 
                          : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="text-xs font-semibold truncate">{b.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Rows in DB: {b.count.toLocaleString()}</p>
                      </div>
                      <span className="ml-2 shrink-0">
                        {isSelected ? (
                          <CheckSquare className="h-4 w-4 text-blue-500" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-600" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Month Select */}
            <Card className="bg-slate-900/40 border-slate-800 shadow-xl">
              <CardHeader className="border-b border-slate-800/60 bg-slate-900/20 py-4">
                <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-200">
                  <Calendar className="h-5 w-5 text-emerald-400" />
                  Step 2: Select Target Months
                </CardTitle>
                <CardDescription className="text-slate-500">
                  Crime reports are indexed by month.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-2 gap-2">
                  {AVAILABLE_MONTHS.map((month) => {
                    const isSelected = selectedMonths.includes(month);
                    return (
                      <button
                        key={month}
                        onClick={() => handleMonthToggle(month)}
                        disabled={isTaskRunning}
                        className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                          isSelected 
                            ? 'bg-emerald-600/10 border-emerald-500 text-emerald-400' 
                            : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        <span className="text-xs font-semibold font-mono">{month}</span>
                        <span>
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-600" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Run Panel */}
            <Card className="bg-slate-900/40 border-slate-800 shadow-xl flex flex-col justify-between">
              <CardHeader className="border-b border-slate-800/60 bg-slate-900/20 py-4">
                <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-200">
                  <Activity className="h-5 w-5 text-amber-400" />
                  Step 3: Execution Control
                </CardTitle>
                <CardDescription className="text-slate-500">
                  Control the ingestion parameters.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 flex-1 flex flex-col justify-between gap-6">
                {/* Options */}
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <input 
                      type="checkbox" 
                      id="dryrun" 
                      checked={dryRun} 
                      onChange={(e) => setDryRun(e.target.checked)}
                      disabled={isTaskRunning}
                      className="mt-1 h-4 w-4 rounded border-slate-800 bg-slate-900 text-amber-500 focus:ring-amber-500"
                    />
                    <div>
                      <label htmlFor="dryrun" className="text-xs font-bold text-slate-200 cursor-pointer block">Simulation Mode (Dry Run)</label>
                      <span className="text-[10px] text-slate-500 leading-relaxed block mt-0.5">
                        Log connection & rate-limiting loops without writing actual records to SQLite.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Trigger Buttons */}
                <div className="space-y-3">
                  <Button 
                    onClick={() => startIngestMutation.mutate()}
                    disabled={isTaskRunning || selectedBoroughs.length === 0 || selectedMonths.length === 0}
                    className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(37,99,235,0.3)] disabled:opacity-50"
                  >
                    {startIngestMutation.isPending ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Play className="h-5 w-5 fill-current" />
                    )}
                    {isTaskRunning ? 'Ingestion In Progress...' : 'Start API Ingestion'}
                  </Button>
                  <p className="text-[10px] text-center text-slate-500 uppercase">
                    Estimated queries: {selectedBoroughs.length * selectedMonths.length} (complying with API rate limit)
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Column: Database Status & System Console Logs */}
        <div className="space-y-8">
          
          {/* Quick Seed Card */}
          <Card className="bg-slate-900/40 border-slate-800 shadow-xl">
            <CardHeader className="py-4">
              <CardTitle className="text-sm font-bold text-slate-300">Quick-Seed Shortcuts</CardTitle>
              <CardDescription className="text-xs">Fast-track populating your dataset with standard parameters.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => triggerQuickSeed('demo')}
                disabled={isTaskRunning}
                className="w-full bg-slate-950 hover:bg-slate-800 border-slate-800 text-xs flex justify-between px-4 py-3 h-auto"
              >
                <span className="text-slate-300 font-semibold">Demo Seed (3 boroughs, Nov 23)</span>
                <span className="text-blue-400 font-mono text-[10px]">~3,000 rows</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => triggerQuickSeed('full')}
                disabled={isTaskRunning}
                className="w-full bg-slate-950 hover:bg-slate-800 border-slate-800 text-xs flex justify-between px-4 py-3 h-auto"
              >
                <span className="text-slate-300 font-semibold">Full Seed (All 20 boroughs, Nov 23)</span>
                <span className="text-emerald-400 font-mono text-[10px]">~20,000 rows</span>
              </Button>
            </CardContent>
          </Card>

          {/* Database Summary */}
          <Card className="bg-slate-900/40 border-slate-800 shadow-xl overflow-hidden">
            <div className="bg-slate-950 border-b border-slate-800 p-4 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Database className="h-4 w-4 text-blue-500" />
                SQLite Summary
              </span>
              <span className="bg-blue-600/10 text-blue-400 border border-blue-500/20 rounded px-2 py-0.5 font-mono text-xs font-bold">
                {stats?.totalCrimes.toLocaleString() || 0} CRIMES
              </span>
            </div>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-800 max-h-[300px] overflow-y-auto">
                {stats?.boroughs.filter(b => b.count > 0).map((b) => (
                  <div key={b.slug} className="flex justify-between items-center p-3 text-xs bg-slate-900/10">
                    <div>
                      <p className="font-semibold text-slate-300">{b.name}</p>
                      <p className="text-[10px] text-slate-500">Range: {b.minMonth} to {b.maxMonth}</p>
                    </div>
                    <span className="font-mono font-bold bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-300">
                      {b.count.toLocaleString()} rows
                    </span>
                  </div>
                ))}
                {stats?.boroughs.filter(b => b.count > 0).length === 0 && (
                  <div className="p-8 text-center text-xs text-slate-500">
                    Local database is currently empty.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Real-time Task progress & Logs */}
          <Card className="bg-slate-950 border-slate-800 shadow-xl overflow-hidden flex flex-col h-[400px]">
            <div className="bg-slate-900/50 border-b border-slate-800 px-4 py-3 flex items-center justify-between shrink-0">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${isTaskRunning ? 'bg-amber-500 animate-pulse' : task?.status === 'completed' ? 'bg-emerald-500' : 'bg-slate-500'}`} />
                Ingestion Terminal Logs
              </span>
              {isTaskRunning && (
                <span className="text-xs font-bold text-amber-500 font-mono animate-pulse">
                  {task?.progress}%
                </span>
              )}
            </div>
            
            {/* Console output */}
            <div className="flex-1 bg-black p-4 font-mono text-[11px] text-slate-300 overflow-y-auto space-y-1.5 selection:bg-blue-600/30">
              {task?.logs && task.logs.length > 0 ? (
                task.logs.map((log, index) => {
                  let colorClass = 'text-slate-400';
                  if (log.includes('Error') || log.includes('Failed')) {
                    colorClass = 'text-red-400 font-semibold';
                  } else if (log.includes('committing') || log.includes('Successfully') || log.includes('Finished')) {
                    colorClass = 'text-emerald-400';
                  } else if (log.includes('Initiating') || log.includes('Step')) {
                    colorClass = 'text-blue-400';
                  } else if (log.includes('pacing') || log.includes('rate-limiting')) {
                    colorClass = 'text-amber-500/80';
                  }
                  return (
                    <div key={index} className={`${colorClass} break-all`}>
                      {log}
                    </div>
                  );
                })
              ) : (
                <div className="text-slate-600 italic text-center py-12">
                  System terminal is active. Logs will stream here during an API ingestion process.
                </div>
              )}
              <div ref={consoleEndRef} />
            </div>

            {/* Ingestion active info panel */}
            {isTaskRunning && (
              <div className="bg-slate-900 border-t border-slate-800 p-4 shrink-0 space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-300">
                  <span>Processing: {task?.currentBorough}</span>
                  <span className="font-mono">{task?.currentMonth}</span>
                </div>
                <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full transition-all duration-300"
                    style={{ width: `${task?.progress}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Done: {task?.processedItems} / {task?.totalItems} queries</span>
                  <span>Compliance Pacing Active</span>
                </div>
              </div>
            )}
          </Card>

        </div>
      </div>
    </div>
  );
}

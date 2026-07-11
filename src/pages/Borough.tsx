import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import ReactECharts from 'echarts-for-react';
import Map, { Marker, NavigationControl } from 'react-map-gl';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldAlert, Car, Home, ShoppingBag, Users, Frown, Shield, MapPin } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'violent-crime': <ShieldAlert className="h-4 w-4 text-red-500" />,
  'vehicle-crime': <Car className="h-4 w-4 text-blue-500" />,
  'burglary': <Home className="h-4 w-4 text-amber-500" />,
  'shoplifting': <ShoppingBag className="h-4 w-4 text-purple-500" />,
  'public-order': <Users className="h-4 w-4 text-orange-500" />,
  'anti-social-behaviour': <Frown className="h-4 w-4 text-slate-500" />,
  'default': <Shield className="h-4 w-4 text-slate-500" />
};

export default function BoroughPage() {
  const { slug } = useParams<{ slug: string }>();

  const { data: borough, isLoading: isLoadingBorough } = useQuery({
    queryKey: ['borough', slug],
    queryFn: async () => {
      const res = await fetch(`/api/borough/${slug}`);
      if (!res.ok) throw new Error('Not found');
      return res.json();
    }
  });

  const { data: stats, isLoading: isLoadingStats } = useQuery({
    queryKey: ['stats', slug],
    queryFn: async () => {
      const res = await fetch(`/api/stats?borough=${slug}`);
      if (!res.ok) throw new Error('Not found');
      return res.json();
    }
  });

  const { data: crimes, isLoading: isLoadingCrimes } = useQuery({
    queryKey: ['crimes', slug],
    queryFn: async () => {
      const res = await fetch(`/api/crimes?borough=${slug}&limit=500`);
      if (!res.ok) throw new Error('Not found');
      return res.json();
    }
  });

  if (isLoadingBorough || isLoadingStats) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8">
        <Skeleton className="h-16 w-1/3 bg-slate-800" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Skeleton className="h-32 w-full bg-slate-800" />
          <Skeleton className="h-32 w-full bg-slate-800" />
          <Skeleton className="h-32 w-full bg-slate-800" />
          <Skeleton className="h-32 w-full bg-slate-800" />
        </div>
        <Skeleton className="h-[400px] w-full bg-slate-800" />
      </div>
    );
  }

  if (!borough) {
    return <div className="p-8 text-center text-xl text-slate-400">Borough not found.</div>;
  }

  const categoryData = stats ? Object.entries(stats.categories).map(([name, value]) => ({ name: name.replace(/-/g, ' '), value })).sort((a, b) => (b.value as number) - (a.value as number)) : [];
  
  const trendData = stats ? Object.entries(stats.months).sort((a, b) => a[0].localeCompare(b[0])) : [];

  const pieOption = {
    tooltip: { trigger: 'item', backgroundColor: '#0f172a', borderColor: '#1e293b', textStyle: { color: '#f1f5f9' } },
    series: [
      {
        name: 'Crimes',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 10, borderColor: '#020617', borderWidth: 2 },
        label: { show: false, position: 'center' },
        emphasis: { label: { show: true, fontSize: 20, fontWeight: 'bold', color: '#f1f5f9' } },
        labelLine: { show: false },
        data: categoryData.slice(0, 10).map((d, i) => ({
          ...d,
          itemStyle: { color: i === 0 ? '#3b82f6' : i === 1 ? '#6366f1' : i === 2 ? '#8b5cf6' : i === 3 ? '#ec4899' : i === 4 ? '#ef4444' : '#64748b' }
        }))
      }
    ]
  };

  const lineOption = {
    tooltip: { trigger: 'axis', backgroundColor: '#0f172a', borderColor: '#1e293b', textStyle: { color: '#f1f5f9' } },
    xAxis: { type: 'category', data: trendData.map(d => d[0]), axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#1e293b' } }, axisLabel: { color: '#94a3b8' } },
    series: [{ data: trendData.map(d => d[1]), type: 'line', smooth: true, areaStyle: { color: '#3b82f6', opacity: 0.2 }, lineStyle: { color: '#3b82f6', width: 3 }, itemStyle: { color: '#3b82f6' }, symbolSize: 8 }]
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8 bg-[#020617] text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Borough Profile</h2>
          <div className="flex items-center gap-3">
             <h1 className="text-4xl font-bold tracking-tight text-white mb-2">{borough.name}</h1>
             <span className="bg-blue-500/10 text-blue-400 text-[10px] px-2 py-0.5 rounded-full border border-blue-500/20 translate-y-[-4px]">ACTIVE</span>
          </div>
          <p className="text-sm text-slate-400">London Borough</p>
        </div>
        <div className="flex items-center gap-4 text-sm text-slate-400">
          <div className="p-3 bg-slate-900/50 border border-slate-800 rounded-xl min-w-[120px]">
            <p className="text-[10px] text-slate-500 uppercase mb-1">Population</p>
            <span className="text-xl font-bold text-white">{borough.population.toLocaleString()}</span>
          </div>
          <div className="p-3 bg-slate-900/50 border border-slate-800 rounded-xl min-w-[120px]">
             <p className="text-[10px] text-slate-500 uppercase mb-1">Area</p>
            <span className="text-xl font-bold text-white">{borough.area_km2} km²</span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 flex flex-col">
          <div className="flex flex-row items-center justify-between mb-4">
            <h3 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Total Crimes</h3>
            <Shield className="h-4 w-4 text-slate-500" />
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-400">{stats?.total.toLocaleString() || 0}</div>
            <p className="text-[10px] text-slate-500 mt-1 uppercase">Recorded in dataset</p>
          </div>
        </div>
        {['anti-social-behaviour', 'violent-crime', 'vehicle-crime'].map(cat => (
           <div key={cat} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 flex flex-col">
            <div className="flex flex-row items-center justify-between mb-4">
              <h3 className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">{cat.replace(/-/g, ' ')}</h3>
              {CATEGORY_ICONS[cat] || CATEGORY_ICONS['default']}
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-200">{stats?.categories[cat]?.toLocaleString() || 0}</div>
              <p className="text-[10px] text-slate-500 mt-1 uppercase">Recorded incidents</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map */}
        <div className="lg:col-span-2 bg-slate-900/50 border border-slate-800 rounded-3xl overflow-hidden flex flex-col h-[600px] relative shadow-2xl">
          <div className="absolute top-4 left-4 z-10 bg-slate-950/80 backdrop-blur px-4 py-2 rounded-xl border border-slate-800">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Crime Map</p>
            <p className="text-[10px] text-slate-500">Sample of {crimes?.length || 0} incidents</p>
          </div>
          <div className="flex-1 w-full bg-[#0a0a1a] relative">
             <Map
                mapLib={maplibregl}
                initialViewState={{
                  longitude: borough.lng,
                  latitude: borough.lat,
                  zoom: 12.5
                }}
                mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
                style={{ width: '100%', height: '100%' }}
              >
                <NavigationControl position="top-right" />
                {crimes?.filter((c: any) => c.latitude && c.longitude).map((crime: any) => (
                  <Marker 
                    key={crime.crime_id || Math.random()} 
                    longitude={crime.longitude} 
                    latitude={crime.latitude}
                    anchor="center"
                  >
                    <div className="w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-[0_0_10px_rgba(59,130,246,0.8)] cursor-pointer hover:scale-150 hover:bg-blue-400 transition-all" title={`${crime.category} - ${crime.location_name}`} />
                  </Marker>
                ))}
              </Map>
          </div>
        </div>

        {/* Charts */}
        <div className="space-y-6 flex flex-col">
          <div className="flex-1 bg-slate-900 border border-slate-800 rounded-3xl p-4 flex flex-col shadow-xl">
            <div className="mb-4">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Crime Categories</h3>
              <p className="text-[10px] text-slate-500">Distribution of incidents</p>
            </div>
            <div className="flex-1 min-h-[200px]">
              <ReactECharts option={pieOption} style={{ height: '100%', width: '100%' }} />
            </div>
          </div>

          <div className="flex-1 bg-slate-900 border border-slate-800 rounded-3xl p-4 flex flex-col shadow-xl">
            <div className="mb-4">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Monthly Trend</h3>
              <p className="text-[10px] text-slate-500">Incidents over time</p>
            </div>
            <div className="flex-1 min-h-[200px]">
               <ReactECharts option={lineOption} style={{ height: '100%', width: '100%' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Map, { Marker, NavigationControl } from 'react-map-gl';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function InteractiveMap() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const { data: crimes } = useQuery({
    queryKey: ['crimes', 'all'],
    queryFn: async () => {
      const res = await fetch('/api/crimes?limit=2000');
      if (!res.ok) throw new Error('Not found');
      return res.json();
    }
  });

  const filteredCrimes = crimes?.filter((c: any) => selectedCategory === 'all' || c.category === selectedCategory) || [];

  return (
    <div className="relative w-full flex-1 flex flex-col md:flex-row bg-[#020617] text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-full md:w-72 border-r border-slate-800 bg-slate-950/50 p-6 flex flex-col gap-6 overflow-y-auto shrink-0 z-10">
        <div>
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Filter Feed</h2>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] text-slate-500 uppercase">Category</label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="bg-slate-900 border-slate-800 text-slate-200">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="anti-social-behaviour">Anti-social behaviour</SelectItem>
                  <SelectItem value="violent-crime">Violent crime</SelectItem>
                  <SelectItem value="vehicle-crime">Vehicle crime</SelectItem>
                  <SelectItem value="burglary">Burglary</SelectItem>
                  <SelectItem value="shoplifting">Shoplifting</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="mt-auto p-4 bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-xl">
          <p className="text-[10px] text-slate-500 uppercase mb-2">Active Feed</p>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-blue-400">{filteredCrimes.length}</span>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse"></div>
              <span className="text-[10px] text-slate-400">Live</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Map Area */}
      <section className="flex-1 relative flex flex-col p-4 gap-4 overflow-hidden">
        <div className="relative flex-1 bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl">
          <Map
            mapLib={maplibregl}
            initialViewState={{
              longitude: -0.1278,
              latitude: 51.5074,
              zoom: 11
            }}
            mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
            style={{ width: '100%', height: '100%' }}
          >
            <NavigationControl position="top-right" />
            {filteredCrimes.filter((c: any) => c.latitude && c.longitude).map((crime: any) => (
              <Marker 
                key={crime.crime_id || Math.random()} 
                longitude={crime.longitude} 
                latitude={crime.latitude}
              >
                <div 
                  className={`h-2.5 w-2.5 rounded-full shadow-[0_0_8px_currentColor] opacity-80 cursor-pointer ${
                    crime.category === 'violent-crime' ? 'bg-red-500 text-red-500' :
                    crime.category === 'vehicle-crime' ? 'bg-indigo-500 text-indigo-500' :
                    crime.category === 'burglary' ? 'bg-amber-500 text-amber-500' :
                    'bg-blue-500 text-blue-500'
                  }`} 
                  title={`${crime.category} - ${crime.location_name}`}
                />
              </Marker>
            ))}
          </Map>

          <div className="absolute bottom-4 left-4 bg-slate-950/80 backdrop-blur px-4 py-2 rounded-xl border border-slate-800">
            <p className="text-[10px] text-slate-500 uppercase mb-1">Legend</p>
            <div className="flex gap-4 items-center">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]"></div>
                <span className="text-[10px]">General</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>
                <span className="text-[10px]">Violent</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></div>
                <span className="text-[10px]">Vehicle</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

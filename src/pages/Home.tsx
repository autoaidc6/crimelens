import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, MapPin, TrendingUp, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface Borough {
  id: string;
  name: string;
  slug: string;
  population: number;
  area_km2: number;
}

export default function Home() {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const { data: boroughs, isLoading } = useQuery<Borough[]>({
    queryKey: ['boroughs'],
    queryFn: async () => {
      const res = await fetch('/api/boroughs');
      if (!res.ok) throw new Error('Network response was not ok');
      return res.json();
    }
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!search) return;
    const found = boroughs?.find(b => b.name.toLowerCase().includes(search.toLowerCase()));
    if (found) {
      navigate(`/borough/${found.slug}`);
    } else {
      navigate(`/borough/${search.toLowerCase().replace(/\s+/g, '-')}`);
    }
  };

  return (
    <div className="flex flex-col w-full flex-1 bg-[#020617] text-slate-100">
      {/* Hero Section */}
      <section className="relative w-full bg-[#020617] overflow-hidden py-24 lg:py-32 border-b border-slate-800">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-10 mix-blend-overlay"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="container mx-auto px-4 relative z-10 max-w-5xl text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Explore London Crime Data
          </h1>
          <p className="text-lg md:text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
            The easiest place to explore official crime statistics in London. Search your borough, view trends, and see exactly where crimes occur.
          </p>
          <form onSubmit={handleSearch} className="flex max-w-xl mx-auto relative shadow-[0_0_30px_rgba(37,99,235,0.15)] rounded-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
            <Input
              type="text"
              placeholder="Search for a London borough (e.g. Camden)"
              className="h-14 pl-12 pr-32 text-lg rounded-full border border-slate-700 bg-slate-900/80 backdrop-blur text-white placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-blue-500 transition-all shadow-inner"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button type="submit" className="absolute right-1.5 top-1.5 h-11 px-6 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]">
              Search
            </Button>
          </form>
        </div>
      </section>

      {/* Popular Boroughs */}
      <section className="py-16 bg-[#020617]">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Popular Boroughs</h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="animate-pulse bg-slate-900/50 border border-slate-800 rounded-2xl h-48 overflow-hidden">
                  <div className="h-24 bg-slate-800"></div>
                  <div className="p-4">
                    <div className="h-4 bg-slate-700 rounded w-1/2 mb-2"></div>
                    <div className="h-3 bg-slate-700 rounded w-1/3"></div>
                  </div>
                </div>
              ))
            ) : (
              boroughs?.map((borough) => (
                <Link to={`/borough/${borough.slug}`} key={borough.id}>
                  <Card className="bg-slate-900/50 border border-slate-800 rounded-2xl hover:bg-slate-900 hover:border-slate-700 transition-colors cursor-pointer group overflow-hidden shadow-none">
                    <div className="h-32 bg-slate-950 relative flex items-center justify-center border-b border-slate-800 group-hover:bg-blue-600/10 transition-colors">
                      <MapPin className="h-10 w-10 text-slate-700 group-hover:text-blue-500 transition-colors drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                    </div>
                    <CardHeader className="p-4">
                      <CardTitle className="text-lg text-slate-200 group-hover:text-blue-400 transition-colors">{borough.name}</CardTitle>
                      <CardDescription className="text-slate-500 text-xs mt-1">Pop: {borough.population.toLocaleString()}</CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-slate-900/20 border-t border-slate-800 mt-auto">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div className="flex flex-col items-center p-8 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <div className="h-16 w-16 rounded-full bg-blue-600/10 border border-blue-500/30 flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(37,99,235,0.2)]">
                <MapPin className="h-8 w-8 text-blue-400" />
              </div>
              <h3 className="text-sm font-semibold mb-3 text-slate-200 uppercase tracking-widest">Interactive Maps</h3>
              <p className="text-xs text-slate-500 leading-relaxed">View exact crime locations, heatmaps, and clusters across all of London in a dark immersive view.</p>
            </div>
            <div className="flex flex-col items-center p-8 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <div className="h-16 w-16 rounded-full bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(79,70,229,0.2)]">
                <TrendingUp className="h-8 w-8 text-indigo-400" />
              </div>
              <h3 className="text-sm font-semibold mb-3 text-slate-200 uppercase tracking-widest">Monthly Trends</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Analyze crime statistics over time with detailed charts and historical data overlays.</p>
            </div>
            <div className="flex flex-col items-center p-8 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <div className="h-16 w-16 rounded-full bg-emerald-600/10 border border-emerald-500/30 flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                <AlertTriangle className="h-8 w-8 text-emerald-400" />
              </div>
              <h3 className="text-sm font-semibold mb-3 text-slate-200 uppercase tracking-widest">Category Breakdown</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Filter and explore specific crime types, from burglary to anti-social behaviour.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

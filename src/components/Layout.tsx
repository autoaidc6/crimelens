import { Outlet, Link } from 'react-router-dom';
import { Shield, Search, Map as MapIcon, BarChart3, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Layout() {
  return (
    <div className="h-full flex flex-col bg-[#020617] text-slate-100 font-sans overflow-hidden">
      <header className="h-16 border-b border-slate-800 bg-[#020617]/80 backdrop-blur-md flex items-center justify-between px-6 shrink-0 z-50">
        <div className="container mx-auto flex items-center justify-between w-full max-w-none px-0">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(37,99,235,0.4)]">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">CrimeLens London</span>
          </Link>

          <nav className="hidden md:flex items-center space-x-6">
            <Link to="/" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">Home</Link>
            <Link to="/map" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">Live Feed</Link>
            <Link to="/manager" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">Data Manager</Link>
          </nav>

          <div className="flex items-center space-x-4">
            <div className="relative hidden md:flex items-center">
              <Search className="absolute left-3 w-4 h-4 text-slate-500" />
              <input
                type="search"
                placeholder="Search borough..."
                className="w-64 bg-slate-900 border border-slate-700 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-blue-500 transition-colors"
              />
              <div className="absolute right-2 px-2 py-1 bg-slate-800 rounded text-[10px] text-slate-500 font-mono">ENTER</div>
            </div>
            <Button variant="ghost" size="icon" className="md:hidden text-slate-400 hover:text-white">
              <Menu className="h-5 w-5" />
            </Button>
            <div className="hidden md:block h-8 w-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 shadow-[0_0_10px_rgba(59,130,246,0.3)] ml-2"></div>
          </div>
        </div>
      </header>
      
      <main className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 overflow-y-auto flex flex-col">
          <Outlet />
          
          <footer className="border-t border-slate-800 bg-[#020617] py-6 shrink-0 mt-auto">
            <div className="container mx-auto px-4 flex flex-col items-center justify-between gap-4 md:flex-row text-slate-500">
              <p className="text-xs text-center md:text-left">
                &copy; {new Date().getFullYear()} CrimeLens. MVP Phase 1. Data provided by official UK Police API.
              </p>
              <div className="flex items-center space-x-4 text-xs">
                <Link to="#" className="hover:text-slate-300">Privacy</Link>
                <Link to="#" className="hover:text-slate-300">Terms</Link>
              </div>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}

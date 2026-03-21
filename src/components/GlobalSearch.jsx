import { useState, useRef, useEffect } from 'react';
import { Search, Loader2, User, CheckSquare, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

export default function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ employees: [], tasks: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const searchSupabase = async () => {
      if (query.trim().length < 2) {
        setResults({ employees: [], tasks: [] });
        return;
      }

      setIsSearching(true);
      
      const [empRes, taskRes] = await Promise.all([
        supabase.from('employees').select('*').ilike('name', `%${query}%`).limit(5),
        supabase.from('tasks').select('*').ilike('title', `%${query}%`).limit(5)
      ]);

      setResults({
        employees: empRes.data || [],
        tasks: taskRes.data || []
      });
      
      setIsSearching(false);
    };

    const debounceTime = setTimeout(searchSupabase, 300);
    return () => clearTimeout(debounceTime);
  }, [query]);

  const handleSelect = (path) => {
    navigate(path);
    setIsOpen(false);
    setQuery('');
  };

  return (
    <div className="relative w-full max-w-md" ref={dropdownRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
        <input 
          type="text"
          className="w-full bg-surface/50 border border-borderline focus:bg-base focus:border-electric focus:ring-1 focus:ring-electric rounded-[8px] pl-10 pr-10 py-2.5 text-[13px] text-[var(--color-text)] transition-all placeholder:text-muted"
          placeholder="Search employees or tasks..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        {query && (
          <button 
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-[var(--color-text)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isOpen && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-surface border border-borderline shadow-[0_12px_32px_rgba(0,0,0,0.5)] rounded-[12px] overflow-hidden z-50 fade-enter">
          {isSearching ? (
            <div className="p-6 flex items-center justify-center text-muted">
              <Loader2 className="w-5 h-5 animate-spin mr-2 text-electric" />
              <span className="text-[13px]">Searching...</span>
            </div>
          ) : results.employees.length === 0 && results.tasks.length === 0 ? (
            <div className="p-6 text-center text-muted">
              <span className="text-[13px]">No results found for "{query}"</span>
            </div>
          ) : (
            <div className="max-h-[300px] overflow-y-auto w-full">
              {results.employees.length > 0 && (
                <div className="py-2">
                  <div className="px-3 mb-1">
                    <span className="text-[10px] uppercase font-bold text-muted tracking-widest pl-2">Employees</span>
                  </div>
                  {results.employees.map(emp => (
                    <button 
                      key={emp.id}
                      onClick={() => handleSelect('/employees')}
                      className="w-full text-left px-5 py-2 hover:bg-rowHover transition-colors flex items-center gap-3 group"
                    >
                      <User className="w-4 h-4 text-muted group-hover:text-electric transition-colors" />
                      <div>
                        <p className="text-[13px] text-title font-medium">{emp.name}</p>
                        <p className="text-[11px] text-muted">{emp.role}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.tasks.length > 0 && (
                <div className="py-2 border-t border-borderline">
                  <div className="px-3 mb-1 pt-1">
                    <span className="text-[10px] uppercase font-bold text-muted tracking-widest pl-2">Tasks</span>
                  </div>
                  {results.tasks.map(task => (
                    <button 
                      key={task.id}
                      onClick={() => handleSelect('/tasks')}
                      className="w-full text-left px-5 py-2 hover:bg-rowHover transition-colors flex items-center gap-3 group"
                    >
                      <CheckSquare className="w-4 h-4 text-muted group-hover:text-electric transition-colors" />
                      <div>
                        <p className="text-[13px] text-title font-medium">{task.title}</p>
                        <p className="text-[11px] text-muted capitalize">{task.status}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

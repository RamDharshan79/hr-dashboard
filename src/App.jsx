import { BrowserRouter as Router, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, CheckSquare, Clock, Zap } from 'lucide-react';
import EmployeeTable from './components/EmployeeTable';
import TaskBoard from './components/TaskBoard';
import AttendanceTracker from './components/AttendanceTracker';
import Overview from './components/Overview';
import GlobalSearch from './components/GlobalSearch';
import { Toaster } from 'react-hot-toast';
import { stringToColor, getInitials } from './lib/utils';

function Sidebar() {
  const location = useLocation();
  const navItems = [
    { path: '/overview', label: 'Overview', icon: LayoutDashboard },
    { path: '/employees', label: 'Employees', icon: Users },
    { path: '/tasks', label: 'Tasks', icon: CheckSquare },
    { path: '/attendance', label: 'Attendance', icon: Clock },
  ];

  return (
    <aside className="fixed bottom-0 left-0 right-0 z-50 md:relative md:flex md:w-[240px] bg-base/90 backdrop-blur-md md:bg-base border-t md:border-t-0 md:border-r border-borderline flex-row md:flex-col h-[70px] md:h-screen shrink-0 text-gray-300 pb-[env(safe-area-inset-bottom)]">
      <div className="hidden md:flex p-6 items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-electric/10 flex items-center justify-center border border-electric/30">
          <Zap className="text-electric w-4 h-4" strokeWidth={2.5} />
        </div>
        <h1 className="text-xl font-semibold text-title tracking-tight">HR Pulse</h1>
      </div>
      
      <div className="hidden md:block px-5 mb-3 mt-4">
        <p className="text-[11px] font-semibold text-muted uppercase tracking-[0.08em]">Main Menu</p>
      </div>
      
      <nav className="flex-1 flex flex-row md:flex-col px-2 md:px-3 gap-1 md:space-y-1 justify-around md:justify-start items-center md:items-stretch h-full">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 p-2 md:px-3 md:py-2.5 rounded-lg text-[10px] md:text-sm font-medium transition-all duration-200 group md:border-l-[3px] flex-1 md:flex-none justify-center md:justify-start ${
                isActive 
                ? 'md:bg-electric/10 text-electric md:border-electric bg-transparent' 
                : 'border-transparent text-gray-400 hover:md:bg-surface hover:text-gray-200'
              }`}
            >
              <item.icon className={`w-6 h-6 md:w-4 md:h-4 mb-0.5 md:mb-0 ${isActive ? 'text-electric drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'text-gray-500 group-hover:text-gray-300'}`} />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
      
      <div className="hidden md:block p-4 border-t border-borderline">
        <div className="flex items-center gap-3 bg-surface border border-borderline p-2 rounded-[12px] hover:border-gray-600 transition-colors cursor-pointer">
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs"
            style={{ backgroundColor: stringToColor('Admin User') }}
          >
            {getInitials('Admin User')}
          </div>
          <div className="text-sm overflow-hidden text-ellipsis whitespace-nowrap">
            <p className="font-semibold text-title leading-tight">Admin User</p>
            <p className="text-muted text-xs">Administrator</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

function MainLayout() {
  const location = useLocation();

  return (
    <div className="flex flex-col md:flex-row h-screen bg-base font-sans overflow-hidden text-gray-300">
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-borderline bg-base z-40 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-electric/10 flex items-center justify-center border border-electric/30">
            <Zap className="text-electric w-4 h-4" strokeWidth={2.5} />
          </div>
          <h1 className="text-lg font-semibold text-title tracking-tight">HR Pulse</h1>
        </div>
        <div 
          className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm"
          style={{ backgroundColor: stringToColor('Admin User') }}
        >
          {getInitials('Admin User')}
        </div>
      </div>

      <Sidebar />
      
      <main className="flex-1 overflow-y-auto overflow-x-hidden w-full relative pb-[80px] md:pb-0 flex flex-col">
        {/* Desktop / Desktop+Tablet Top Header */}
        <header className="sticky top-0 z-30 bg-base/80 backdrop-blur-md border-b border-borderline px-6 py-4 hidden md:flex items-center justify-between transition-colors duration-500">
          <div className="w-1/3 min-w-[200px]">
            <GlobalSearch />
          </div>
        </header>

        {/* Mobile Global Search Header */}
        <div className="md:hidden px-4 py-3 border-b border-borderline bg-base flex flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex-1">
            <GlobalSearch />
          </div>
        </div>

        <div key={location.pathname} className="fade-enter w-full min-h-full flex-1">
          <Routes>
            <Route path="/" element={<Navigate to="/overview" replace />} />
            <Route path="/overview" element={<Overview />} />
            <Route path="/employees" element={<EmployeeTable />} />
            <Route path="/tasks" element={<TaskBoard />} />
            <Route path="/attendance" element={<AttendanceTracker />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <>
      <Toaster 
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'var(--color-surface)',
            color: 'var(--color-title)',
            border: '1px solid var(--color-borderline)',
            boxShadow: '0 4px 24px var(--color-shadow)',
            borderRadius: '12px',
          },
        }}
      />
      <Router>
        <MainLayout />
      </Router>
    </>
  );
}

export default App;

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Users, CheckSquare, Clock, AlertTriangle, 
  Calendar, UserPlus, ClipboardList, CheckCircle2, FileText,
  ChevronRight, ArrowUpRight, ArrowDownRight, Loader2
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getInitials, stringToColor } from '../lib/utils';
import toast from 'react-hot-toast';

export default function Overview() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    tasksCompletedToday: 0,
    tasksOverdue: 0,
    employeesPresent: 0
  });

  const [lists, setLists] = useState({
    attendance: [],
    tasks: []
  });

  useEffect(() => {
    async function fetchDashboardData() {
      setLoading(true);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const startOfDay = today.toISOString();

      try {
        // --- Stats Data ---
        const { count: employeesCount } = await supabase
          .from('employees')
          .select('*', { count: 'exact', head: true });

        const { count: tasksDone } = await supabase
          .from('tasks')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'done');

        // Overdue tasks: Not done, created before today
        const { count: overdueCount } = await supabase
          .from('tasks')
          .select('*', { count: 'exact', head: true })
          .neq('status', 'done')
          .lt('created_at', startOfDay);

        const todayStr = new Date().toISOString().split('T')[0];

        const { data: attData } = await supabase
          .from('attendance')
          .select('employee_id')
          .eq('date', todayStr);

        const presentCount = attData ? new Set(attData.map(a => a.employee_id)).size : 0;

        setStats({
          totalEmployees: employeesCount || 0,
          tasksCompletedToday: tasksDone || 0,
          tasksOverdue: overdueCount || 0,
          employeesPresent: presentCount
        });

        // --- Lists Data ---
        const { data: recentAttendance } = await supabase
          .from('attendance')
          .select('*, employees(name)')
          .eq('date', todayStr)
          .order('clock_in', { ascending: false })
          .limit(5);

        const { data: recentTasks } = await supabase
          .from('tasks')
          .select('*, employees(name)')
          .in('status', ['pending', 'in_progress'])
          .order('created_at', { ascending: false })
          .limit(5);

        setLists({
          attendance: recentAttendance || [],
          tasks: recentTasks || []
        });

      } catch (error) {
        toast.error('Failed to load dashboard data');
        console.error(error);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const currentDate = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    month: 'long', 
    day: 'numeric' 
  });

  // Mock percentage changes for rich UI
  const statChanges = {
    employees: { value: '+4%', isPositive: true },
    attendance: { value: '+12%', isPositive: true },
    tasks: { value: '+24%', isPositive: true },
    overdue: { value: '-2%', isPositive: false },
  };

  const StatCard = ({ title, value, icon: Icon, colorClass, change }) => (
    <div className="glass-card p-6 flex flex-col justify-between min-h-[160px]">
      <div className="flex justify-between items-start mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-surface border border-borderline shadow-sm`}>
          <Icon className={`w-5 h-5 ${colorClass}`} />
        </div>
      </div>
      <div>
        <p className="text-[32px] font-bold text-title leading-tight mb-1">{value}</p>
        <p className="text-[13px] text-muted font-medium mb-3">{title}</p>
        
        <div className="flex items-center gap-1.5 pt-3 border-t border-borderline/50">
          {change.isPositive ? (
            <ArrowUpRight className="w-3.5 h-3.5 text-[#10B981]" />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5 text-[#EF4444]" />
          )}
          <span className={`text-[12px] font-semibold ${change.isPositive ? 'text-[#10B981]' : 'text-[#EF4444]'}`}>
            {change.value} <span className="text-muted font-normal ml-0.5">this week</span>
          </span>
        </div>
      </div>
    </div>
  );

  const QuickAction = ({ icon: Icon, label, onClick }) => (
    <button 
      onClick={onClick}
      className="glass-card bg-transparent border-borderline hover:bg-electric transition-colors group p-6 flex flex-col items-center justify-center text-center w-full"
    >
      <Icon className="w-6 h-6 mb-3 text-electric group-hover:text-white transition-colors" />
      <span className="text-[13px] font-medium text-[var(--color-text)] group-hover:text-white transition-colors">
        {label}
      </span>
    </button>
  );

  const formatTime = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-muted min-h-[500px]">
        <Loader2 className="w-8 h-8 animate-spin text-electric mb-4" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 fade-enter pb-24 md:pb-8">
      
      {/* 1. Welcome Banner */}
      <div className="glass-card p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center relative overflow-hidden bg-surface">
        <div className="absolute right-0 top-0 bottom-0 w-[40%] bg-gradient-to-l from-electric/15 to-transparent pointer-events-none" />
        
        <div className="relative z-10 mb-4 md:mb-0">
          <h1 className="text-[28px] md:text-[32px] font-bold text-title tracking-tight mb-1 flex items-center gap-2">
            {getGreeting()}, Admin 👋
          </h1>
          <p className="text-[14px] text-muted">Here's what's happening today in your workspace.</p>
        </div>
        
        <div className="relative z-10 flex items-center gap-3 bg-base border border-borderline px-5 py-3 rounded-xl shadow-sm">
          <Calendar className="w-5 h-5 text-electric" />
          <span className="text-[14px] font-semibold text-title">{currentDate}</span>
        </div>
      </div>

      {/* 2. Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Employees"
          value={stats.totalEmployees}
          icon={Users}
          colorClass="text-[#3B82F6]"
          change={statChanges.employees}
        />
        <StatCard 
          title="Present Today"
          value={stats.employeesPresent}
          icon={Clock}
          colorClass="text-[#8B5CF6]"
          change={statChanges.attendance}
        />
        <StatCard 
          title="Tasks Completed"
          value={stats.tasksCompletedToday}
          icon={CheckSquare}
          colorClass="text-[#10B981]"
          change={statChanges.tasks}
        />
        <StatCard 
          title="Tasks Overdue"
          value={stats.tasksOverdue}
          icon={AlertTriangle}
          colorClass="text-[#F59E0B]"
          change={statChanges.overdue}
        />
      </div>

      {/* 3. Quick Actions Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <QuickAction icon={UserPlus} label="Add Employee" onClick={() => navigate('/employees')} />
        <QuickAction icon={ClipboardList} label="Assign Task" onClick={() => navigate('/tasks')} />
        <QuickAction icon={CheckCircle2} label="Mark Attendance" onClick={() => navigate('/attendance')} />
        <QuickAction icon={FileText} label="Generate Report" onClick={() => toast.success('Report generation triggered')} />
      </div>

      {/* 4. Today's Snapshot Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left: Today's Attendance */}
        <div className="glass-card flex flex-col overflow-hidden">
          <div className="p-6 border-b border-borderline flex justify-between items-center bg-base/50">
            <h3 className="text-[16px] font-semibold text-title flex items-center gap-2">
              <Clock className="w-4 h-4 text-electric" />
              Today's Attendance
            </h3>
            <Link to="/attendance" className="text-[13px] font-medium text-electric hover:text-electric/80 flex items-center gap-1 transition-colors">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          
          <div className="flex-1 p-0">
            {lists.attendance.length === 0 ? (
              <div className="p-8 text-center text-muted text-[13px]">No attendance activity today.</div>
            ) : (
              <ul className="divide-y divide-borderline">
                {lists.attendance.map((att) => (
                  <li key={att.id} className="p-4 px-6 flex items-center justify-between hover:bg-rowHover transition-colors">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm"
                        style={{ backgroundColor: stringToColor(att.employees?.name || '?') }}
                      >
                        {getInitials(att.employees?.name || '?')}
                      </div>
                      <span className="font-medium text-[14px] text-gray-200">{att.employees?.name || 'Unknown'}</span>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[13px] font-bold text-title">{att.clock_in ? new Date(att.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}</span>
                      <span className={`text-[11px] font-semibold px-2 rounded mt-1 uppercase ${att.status === 'late' ? 'bg-yellow-500/10 text-yellow-500' : att.status === 'absent' ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'}`}>{att.status ? att.status.replace('_', ' ') : 'Present'}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right: Pending Tasks */}
        <div className="glass-card flex flex-col overflow-hidden">
          <div className="p-6 border-b border-borderline flex justify-between items-center bg-base/50">
            <h3 className="text-[16px] font-semibold text-title flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-orange-500" />
              Pending Tasks
            </h3>
            <Link to="/tasks" className="text-[13px] font-medium text-electric hover:text-electric/80 flex items-center gap-1 transition-colors">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          
          <div className="flex-1 p-0">
            {lists.tasks.length === 0 ? (
              <div className="p-8 text-center text-muted text-[13px]">No pending tasks.</div>
            ) : (
              <ul className="divide-y divide-borderline">
                {lists.tasks.map((task, i) => {
                  const priorityColor = i % 2 === 0 ? 'bg-orange-500' : 'bg-red-500'; // mock
                  const mockDue = new Date(task.created_at);
                  mockDue.setDate(mockDue.getDate() + 2);
                  
                  return (
                    <li key={task.id} className="p-4 px-6 flex items-center justify-between hover:bg-rowHover transition-colors">
                      <div className="flex items-start gap-3">
                        <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${priorityColor}`} />
                        <div>
                          <p className="text-[14px] font-medium text-title leading-tight mb-1 pr-4">{task.title}</p>
                          <div className="flex items-center gap-2 text-[12px]">
                            <span className="text-muted">{task.employees?.name || 'Unassigned'}</span>
                            <span className="text-borderline">•</span>
                            <span className="text-muted flex items-center gap-1">
                              Due <span className="font-medium text-[var(--color-text)]">{mockDue.toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}

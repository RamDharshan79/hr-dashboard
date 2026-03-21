import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Calendar, Search, Download, CheckCircle2, ChevronRight, 
  ChevronLeft, XCircle, AlertTriangle, FileSpreadsheet,
  UserCheck, LayoutGrid, List, Loader2, Save
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getInitials, stringToColor } from '../lib/utils';

const DEPARTMENTS = ['All', 'Engineering', 'HR', 'Sales', 'Operations', 'Marketing'];
const STATUS_OPTIONS = [
  { value: 'present', label: 'Present', color: 'bg-green-500/10 text-green-500' },
  { value: 'late', label: 'Late', color: 'bg-yellow-500/10 text-yellow-500' },
  { value: 'absent', label: 'Absent', color: 'bg-red-500/10 text-red-500' },
  { value: 'half_day', label: 'Half Day', color: 'bg-blue-500/10 text-[#3B82F6]' },
  { value: 'on_leave', label: 'On Leave', color: 'bg-purple-500/10 text-purple-500' }
];

export default function AttendanceTracker() {
  // UI State
  const [viewMode, setViewMode] = useState('daily'); // 'daily' or 'monthly'
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [isMarkModalOpen, setIsMarkModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  
  // Data State
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Modal Check-ins Form State
  const [bulkAttendance, setBulkAttendance] = useState({});

  // Pagination config
  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    fetchData();
  }, [selectedDate, viewMode]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: empData } = await supabase.from('employees').select('*').order('name');
      setEmployees(empData || []);

      if (viewMode === 'daily') {
        const { data: attData } = await supabase
          .from('attendance')
          .select('*, employees(name, department)')
          .eq('date', selectedDate);
        setAttendance(attData || []);
      } else {
        const [year, month] = selectedDate.split('-');
        const startDate = `${year}-${month}-01`;
        const endDate = new Date(year, month, 0).toISOString().split('T')[0];
        
        const { data: monthAttData } = await supabase
          .from('attendance')
          .select('*')
          .gte('date', startDate)
          .lte('date', endDate);
        setAttendance(monthAttData || []);
      }

      const { data: leaveData } = await supabase
        .from('leaves')
        .select('*, employees(name, department)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      
      setLeaves(leaveData || []);

    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (combinedList.length === 0) return toast.error('No data to export');
    const header = "Name,Department,Date,Clock In,Clock Out,Total Hours,Status\n";
    const rows = combinedList.map(item => {
      const cIn = item.attRecord?.clock_in ? new Date(item.attRecord.clock_in).toLocaleTimeString('en-US', { hour12: false }) : '--';
      const cOut = item.attRecord?.clock_out ? new Date(item.attRecord.clock_out).toLocaleTimeString('en-US', { hour12: false }) : '--';
      const hrs = item.attRecord?.total_hours || '--';
      return `"${item.name || 'Unknown'}","${item.department || '--'}","${selectedDate}","${cIn}","${cOut}","${hrs}","${item.status}"`;
    }).join("\n");
    
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-${selectedDate}.csv`;
    a.click();
    toast.success('Downloaded CSV');
  };

  const openMarkModal = () => {
    const defaults = {};
    employees.forEach(emp => {
      const existing = attendance.find(a => a.employee_id === emp.id);
      defaults[emp.id] = {
        status: existing ? existing.status : 'present',
        clock_in: existing && existing.clock_in ? new Date(existing.clock_in).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '',
        clock_out: existing && existing.clock_out ? new Date(existing.clock_out).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : ''
      };
    });
    setBulkAttendance(defaults);
    setIsMarkModalOpen(true);
  };

  const updateBulkAttendanceRow = (empId, field, value) => {
    setBulkAttendance(prev => ({
      ...prev,
      [empId]: {
        ...prev[empId],
        [field]: value
      }
    }));
  };

  const handleBulkSave = async () => {
    setActionLoading(true);
    const upserts = Object.keys(bulkAttendance).map(empId => {
      const row = bulkAttendance[empId];
      const cInIso = row.clock_in ? new Date(`${selectedDate}T${row.clock_in}:00`).toISOString() : null;
      const cOutIso = row.clock_out ? new Date(`${selectedDate}T${row.clock_out}:00`).toISOString() : null;
      
      let tHours = null;
      if (cInIso && cOutIso) {
        const diffHs = (new Date(cOutIso) - new Date(cInIso)) / 3600000;
        tHours = Number(diffHs.toFixed(2));
      }

      return {
        employee_id: empId,
        date: selectedDate,
        clock_in: cInIso,
        clock_out: cOutIso,
        total_hours: tHours,
        status: row.status,
        marked_by_hr: true
      };
    });

    const { error } = await supabase.from('attendance').upsert(upserts, { onConflict: 'employee_id,date' });
    if (error) {
      toast.error('Failed to save bulk attendance');
    } else {
      toast.success('Successfully logged attendance for ' + selectedDate);
      setIsMarkModalOpen(false);
      await fetchData();
    }
    setActionLoading(false);
  };

  const handleApproveLeave = async (leaveId, empId, fromDate, toDate) => {
    const { error: leaveErr } = await supabase.from('leaves').update({ status: 'approved' }).eq('id', leaveId);
    if (leaveErr) return toast.error('Failed to approve leave');
    
    let currDto = new Date(fromDate);
    const endDto = new Date(toDate);
    const attInserts = [];
    
    while (currDto <= endDto) {
      attInserts.push({
        employee_id: empId,
        date: currDto.toISOString().split('T')[0],
        status: 'on_leave',
        marked_by_hr: true
      });
      currDto.setDate(currDto.getDate() + 1);
    }
    
    await supabase.from('attendance').upsert(attInserts, { onConflict: 'employee_id,date' });
    toast.success('Leave approved and attendance tracked!');
    await fetchData();
  };

  const handleRejectLeave = async (leaveId) => {
    const { error } = await supabase.from('leaves').update({ status: 'rejected' }).eq('id', leaveId);
    if (error) toast.error('Failed to reject leave');
    else {
      toast.success('Leave rejected');
      await fetchData();
    }
  };

  const combinedList = useMemo(() => {
    if (viewMode !== 'daily') return [];
    let list = employees.map(emp => {
      const attRecord = attendance.find(a => a.employee_id === emp.id);
      return {
        ...emp,
        attRecord,
        status: attRecord && attRecord.status ? attRecord.status : 'absent' 
      };
    });

    if (searchQuery) {
      list = list.filter(e => (e.name || '').toLowerCase().includes(searchQuery.toLowerCase()));
    }
    if (deptFilter !== 'All') {
      list = list.filter(e => e.department === deptFilter);
    }
    return list;
  }, [employees, attendance, viewMode, searchQuery, deptFilter]);

  const statCounts = {
    total: combinedList.length,
    present: combinedList.filter(e => e.status === 'present').length,
    late: combinedList.filter(e => e.status === 'late').length,
    absent: combinedList.filter(e => e.status === 'absent').length,
    on_leave: combinedList.filter(e => e.status === 'on_leave' || e.status === 'half_day').length,
  };

  const totalPages = Math.ceil(combinedList.length / ITEMS_PER_PAGE) || 1;
  const paginatedList = combinedList.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const getDaysInMonth = () => {
    const [year, month] = selectedDate.split('-');
    const days = new Date(year, month, 0).getDate();
    return Array.from({ length: days }, (_, i) => {
      const d = (i + 1).toString().padStart(2, '0');
      return `${year}-${month}-${d}`;
    });
  };

  const calendarDays = viewMode === 'monthly' ? getDaysInMonth() : [];

  return (
    <div className="p-4 md:p-8 max-w-[1600px] mx-auto h-full flex flex-col fade-enter">
      
      {/* SECTION 1: Top Controls Bar */}
      <div className="glass-card p-5 shrink-0 flex flex-col md:flex-row items-center justify-between gap-4 mb-6 bg-surface shadow-sm">
        
        <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto">
          {/* View Toggle */}
          <div className="flex bg-[#1F1F2E] p-1 rounded-lg border border-borderline shrink-0">
            <button 
              onClick={() => setViewMode('daily')}
              className={`px-4 py-1.5 rounded-md text-[13px] font-medium transition-all ${viewMode === 'daily' ? 'bg-electric text-white shadow-sm' : 'text-muted hover:text-gray-300'}`}
            >
              <List className="w-4 h-4 inline-block mr-1.5" />Daily
            </button>
            <button 
              onClick={() => setViewMode('monthly')}
              className={`px-4 py-1.5 rounded-md text-[13px] font-medium transition-all ${viewMode === 'monthly' ? 'bg-electric text-white shadow-sm' : 'text-muted hover:text-gray-300'}`}
            >
              <LayoutGrid className="w-4 h-4 inline-block mr-1.5" />Monthly
            </button>
          </div>

          <div className="h-6 w-px bg-borderline shrink-0" />

          {/* Date Picker */}
          <div className="relative shrink-0">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
            <input 
              type={viewMode === 'daily' ? 'date' : 'month'}
              value={viewMode === 'daily' ? selectedDate : selectedDate.substring(0,7)}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedDate(viewMode === 'daily' ? val : `${val}-01`);
              }}
              className="glass-input pl-10 h-[38px] text-[13px] w-[150px] shadow-sm appearance-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {viewMode === 'daily' && (
            <>
              <div className="relative w-full md:w-[220px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
                <input 
                  type="text"
                  placeholder="Search employee..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="glass-input !pl-9 h-[38px] text-[13px] shadow-sm"
                />
              </div>
              <select 
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="glass-input h-[38px] text-[13px] shadow-sm w-[130px] appearance-none"
              >
                {DEPARTMENTS.map(d => <option key={d} value={d} className="bg-surface">{d}</option>)}
              </select>
            </>
          )}

          <div className="flex gap-2 shrink-0">
            <button onClick={handleExportCSV} className="glass-btn-secondary h-[38px] px-4 text-[13px] gap-2 flex items-center shadow-sm">
              <Download className="w-4 h-4" /> <span className="hidden md:inline">Export</span>
            </button>
            <button onClick={openMarkModal} className="glass-btn-primary h-[38px] px-5 text-[13px] gap-2 flex items-center shadow-sm">
              <UserCheck className="w-4 h-4" /> <span className="hidden xl:inline">Mark Attendance</span>
            </button>
          </div>
        </div>

      </div>

      {/* SECTION 2: Main Layout */}
      <div className="flex flex-col xl:flex-row gap-6 flex-1 min-h-0 mb-6">
        
        {/* Left Side: Display */}
        <div className="flex-1 glass-card flex flex-col overflow-hidden bg-surface relative">
          {loading && <div className="absolute inset-0 z-10 bg-base/50 backdrop-blur-sm flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-electric" /></div>}
          
          {viewMode === 'daily' ? (
            // --- DAILY VIEW TABLE ---
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead className="sticky top-0 z-20 bg-base/90 backdrop-blur-md shadow-sm">
                    <tr>
                      <th className="glass-header px-5 py-3.5 whitespace-nowrap">Employee</th>
                      <th className="glass-header px-5 py-3.5 whitespace-nowrap">Department</th>
                      <th className="glass-header px-5 py-3.5 whitespace-nowrap">Date</th>
                      <th className="glass-header px-5 py-3.5 whitespace-nowrap">Clock In</th>
                      <th className="glass-header px-5 py-3.5 whitespace-nowrap">Clock Out</th>
                      <th className="glass-header px-5 py-3.5 whitespace-nowrap">Total Hrs</th>
                      <th className="glass-header px-5 py-3.5 whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderline">
                    {paginatedList.length === 0 ? (
                      <tr><td colSpan="7" className="text-center p-12 text-muted text-[14px]">No employees matching criteria.</td></tr>
                    ) : paginatedList.map(emp => (
                      <tr key={emp.id} className="hover:bg-rowHover transition-colors group">
                        <td className="px-5 py-3.5 border-0 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-white font-bold text-[10px] shadow-sm ring-1 ring-borderline" style={{ backgroundColor: stringToColor(emp.name || '?') }}>
                              {getInitials(emp.name || '?')}
                            </div>
                            <span className="font-semibold text-title text-[13px]">{emp.name || 'Unknown User'}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 border-0 text-[13px] text-muted whitespace-nowrap">{emp.department || '--'}</td>
                        <td className="px-5 py-3.5 border-0 text-[13px] text-muted whitespace-nowrap font-mono">{selectedDate}</td>
                        <td className="px-5 py-3.5 border-0">
                          <span className="text-[13px] font-mono text-gray-300">
                            {emp.attRecord?.clock_in ? new Date(emp.attRecord.clock_in).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : '--:--'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 border-0">
                          <span className="text-[13px] font-mono text-gray-300">
                            {emp.attRecord?.clock_out ? new Date(emp.attRecord.clock_out).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : '--:--'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 border-0 font-semibold text-title text-[13px] whitespace-nowrap">
                          {emp.attRecord?.total_hours ? `${emp.attRecord.total_hours}h` : '--'}
                        </td>
                        <td className="px-5 py-3.5 border-0 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 rounded-[6px] text-[10px] font-bold uppercase tracking-wider ${STATUS_OPTIONS.find(o => o.value === emp.status)?.color || 'text-muted'}`}>
                            {(emp.status || 'absent').replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="border-t border-borderline p-4 flex items-center justify-between bg-surface mx-2 rounded-b-[12px] opacity-80 shrink-0">
                <span className="text-[12px] text-muted font-medium">Page {currentPage} of {totalPages}</span>
                <div className="flex gap-1">
                  <button disabled={currentPage === 1} onClick={() => setCurrentPage(c => c - 1)} className="p-1.5 rounded bg-[#1F1F2E] border border-borderline disabled:opacity-30 hover:bg-borderline text-gray-300">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(c => c + 1)} className="p-1.5 rounded bg-[#1F1F2E] border border-borderline disabled:opacity-30 hover:bg-borderline text-gray-300">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            // --- MONTHLY CALENDAR VIEW ---
            <div className="flex-1 p-6 h-full overflow-y-auto">
              <div className="grid grid-cols-7 gap-4">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                  <div key={d} className="text-center text-[11px] font-bold text-muted uppercase tracking-widest mb-2">{d}</div>
                ))}
                
                {/* Offset padding for first day of month */}
                {Array.from({ length: new Date(selectedDate.split('-')[0], selectedDate.split('-')[1] - 1, 1).getDay() }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-24 opacity-0" />
                ))}

                {calendarDays.map((isoStr) => {
                  const dayAttRecords = attendance.filter(a => a.date === isoStr);
                  const attRatio = dayAttRecords.length > 0 ? (dayAttRecords.filter(a => a.status === 'present').length / dayAttRecords.length) : 0;
                  
                  let dotColor = 'bg-[#1F1F2E] border-borderline'; // default empty
                  if (dayAttRecords.length > 0) {
                    if (attRatio > 0.8) dotColor = 'bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.4)] border-green-400';
                    else if (attRatio > 0.4) dotColor = 'bg-yellow-500 shadow-[0_0_12px_rgba(234,179,8,0.4)] border-yellow-400';
                    else dotColor = 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.4)] border-red-400';
                  }

                  return (
                    <button 
                      key={isoStr}
                      onClick={() => { setSelectedDate(isoStr); setViewMode('daily'); }}
                      className="h-24 glass-card bg-transparent border border-borderline hover:border-electric hover:bg-[#1F1F2E] transition-all flex flex-col p-3 items-start justify-between group"
                    >
                      <span className="text-[14px] font-bold text-muted group-hover:text-title transition-colors">
                        {parseInt(isoStr.split('-')[2])}
                      </span>
                      <div className={`w-3 h-3 rounded-full border shrink-0 ${dotColor} self-end`} title={`${dayAttRecords.length} records`} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Leave Requests */}
        <div className="w-full xl:w-[360px] glass-card flex flex-col overflow-hidden shrink-0 max-h-[800px] xl:h-full bg-[#15151D]">
          <div className="p-5 border-b border-borderline bg-surface/80 flex justify-between items-center z-10">
            <h3 className="font-semibold text-[15px] text-title flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-purple-500" />
              Pending Leaves
            </h3>
            <span className="bg-purple-500/20 text-purple-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {leaves.length} New
            </span>
          </div>

          <div className="p-5 overflow-y-auto flex-1 space-y-4 styled-scrollbar">
            {leaves.length === 0 ? (
              <div className="text-center opacity-50 p-8">
                <CheckCircle2 className="w-8 h-8 text-muted mx-auto mb-3" />
                <p className="text-[13px] text-muted font-medium">No pending requests.</p>
              </div>
            ) : leaves.map(leave => (
              <div key={leave.id} className="bg-base border border-borderline p-4 rounded-xl relative shadow-sm hover:border-purple-500/60 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-bold text-[14px] text-gray-200 leading-tight">{leave.employees?.name}</h4>
                    <p className="text-[11px] text-muted">{leave.employees?.department}</p>
                  </div>
                  <span className="bg-surface border border-borderline px-2 py-1 rounded-[6px] text-[10px] font-bold text-gray-300 uppercase tracking-widest">{leave.reason}</span>
                </div>
                
                <p className="text-[12px] font-medium text-electric mb-4">
                  {new Date(leave.from_date).toLocaleDateString(undefined, {month:'short', day:'numeric'})} - {new Date(leave.to_date).toLocaleDateString(undefined, {month:'short', day:'numeric'})}
                </p>

                <div className="flex gap-2">
                  <button onClick={() => handleApproveLeave(leave.id, leave.employee_id, leave.from_date, leave.to_date)} className="flex-1 bg-green-500/10 text-green-500 hover:bg-green-500/20 py-2 rounded-[8px] text-[12px] font-bold transition-colors">
                    Approve
                  </button>
                  <button onClick={() => handleRejectLeave(leave.id)} className="flex-1 bg-surface border border-borderline text-gray-400 hover:text-red-500 hover:border-red-500/30 py-2 rounded-[8px] text-[12px] font-bold transition-colors">
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* SECTION 3: Summary Bottom Row */}
      {viewMode === 'daily' && (
        <div className="shrink-0 grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="glass-card p-4 flex items-center justify-between">
            <span className="text-[12px] uppercase font-bold text-muted tracking-widest">Total Staff</span>
            <span className="text-[20px] font-black text-title">{statCounts.total}</span>
          </div>
          <div className="glass-card p-4 flex items-center justify-between border-b-2 border-green-500">
            <span className="text-[12px] uppercase font-bold text-muted tracking-widest flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-green-500" />Present</span>
            <span className="text-[20px] font-black text-title">{statCounts.present}</span>
          </div>
          <div className="glass-card p-4 flex items-center justify-between border-b-2 border-yellow-500">
            <span className="text-[12px] uppercase font-bold text-muted tracking-widest flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-yellow-500" />Late</span>
            <span className="text-[20px] font-black text-title">{statCounts.late}</span>
          </div>
          <div className="glass-card p-4 flex items-center justify-between border-b-2 border-red-500">
            <span className="text-[12px] uppercase font-bold text-muted tracking-widest flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-red-500" />Absent</span>
            <span className="text-[20px] font-black text-title">{statCounts.absent}</span>
          </div>
          <div className="glass-card p-4 flex items-center justify-between border-b-2 border-purple-500">
            <span className="text-[12px] uppercase font-bold text-muted tracking-widest flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-purple-500" />On Leave</span>
            <span className="text-[20px] font-black text-title">{statCounts.on_leave}</span>
          </div>
        </div>
      )}

      {/* SECTION 4: Mark Attendance Huge Modal */}
      {isMarkModalOpen && (
        <div className="absolute inset-0 z-50 flex justify-center p-4 md:p-8 pt-[100px] md:pt-16">
          <div className="absolute inset-0 bg-[#0F0F12]/90 backdrop-blur-md fade-enter" onClick={() => setIsMarkModalOpen(false)} />
          <div className="glass-card w-full max-w-[1100px] h-[calc(100vh-140px)] flex flex-col bg-surface border-borderline relative z-10 fade-enter shadow-[0_24px_48px_rgba(0,0,0,0.9)] overflow-hidden">
            
            <div className="p-6 border-b border-borderline flex justify-between items-center bg-base">
              <div>
                <h3 className="text-xl font-bold text-title flex items-center gap-2">Bulk Attendance log</h3>
                <p className="text-[13px] text-muted mt-1">Select statuses & exact timings for each employee on {selectedDate}</p>
              </div>
              <button onClick={() => setIsMarkModalOpen(false)} className="text-muted hover:text-white transition-colors bg-surface p-2 rounded-full border border-borderline">
                <XCircle className="w-5 h-5 text-title" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-0 styled-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-base z-10 border-b border-borderline rounded-t-xl">
                  <tr>
                    <th className="glass-header px-6 py-4">Employee</th>
                    <th className="glass-header px-6 py-4">Department</th>
                    <th className="glass-header px-6 py-4 w-[160px]">Clock In</th>
                    <th className="glass-header px-6 py-4 w-[160px]">Clock Out</th>
                    <th className="glass-header px-6 py-4 w-[200px]">Attendance Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderline/40">
                  {employees.map(emp => (
                    <tr key={emp.id} className="hover:bg-[#1A1A24] transition-colors group">
                      <td className="px-6 py-4 border-0">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full flex justify-center items-center text-white text-[10px] font-bold" style={{ backgroundColor: stringToColor(emp.name || '?') }}>{getInitials(emp.name || '?')}</div>
                          <span className="font-semibold text-[13px] text-title">{emp.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 border-0 text-[13px] text-muted">{emp.department || '--'}</td>
                      <td className="px-6 py-4 border-0">
                        <input 
                          type="time" 
                          className="glass-input h-9 py-0 px-3 text-[12px] font-mono text-gray-200 uppercase w-full max-w-[130px]" 
                          value={bulkAttendance[emp.id]?.clock_in} 
                          onChange={e => updateBulkAttendanceRow(emp.id, 'clock_in', e.target.value)} 
                        />
                      </td>
                      <td className="px-6 py-4 border-0">
                        <input 
                          type="time" 
                          className="glass-input h-9 py-0 px-3 text-[12px] font-mono text-gray-200 uppercase w-full max-w-[130px]" 
                          value={bulkAttendance[emp.id]?.clock_out} 
                          onChange={e => updateBulkAttendanceRow(emp.id, 'clock_out', e.target.value)} 
                        />
                      </td>
                      <td className="px-6 py-4 border-0">
                        <select 
                          className="glass-input h-9 py-0 px-3 text-[12px] font-bold w-full max-w-[160px] appearance-none"
                          value={bulkAttendance[emp.id]?.status || 'present'}
                          onChange={e => updateBulkAttendanceRow(emp.id, 'status', e.target.value)}
                        >
                          {STATUS_OPTIONS.map(opt => <option key={opt.value} value={opt.value} className="bg-surface text-[14px]">{opt.label}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-6 border-t border-borderline flex justify-end gap-3 bg-base">
              <button onClick={() => setIsMarkModalOpen(false)} className="glass-btn-secondary px-6">Cancel</button>
              <button 
                onClick={handleBulkSave} 
                disabled={actionLoading} 
                className="glass-btn-primary px-8 flex items-center gap-2"
              >
                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Register
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

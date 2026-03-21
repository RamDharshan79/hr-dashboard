import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, X, Loader2, ChevronLeft, ChevronRight, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { getInitials, stringToColor } from '../lib/utils';

export default function EmployeeTable() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [formData, setFormData] = useState({
    name: '', email: '', role: '', department: ''
  });
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 7;

  const fetchEmployees = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Failed to load employees');
      console.error(error);
    } else {
      setEmployees(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setAdding(true);

    const { error } = await supabase.from('employees').insert([formData]);

    if (error) {
      toast.error('Failed to add employee');
      console.error(error);
    } else {
      setFormData({ name: '', email: '', role: '', department: '' });
      setIsModalOpen(false);
      toast.success('Employee added successfully');
      fetchEmployees();
    }
    setAdding(false);
  };

  // Pagination Logic
  const indexOfLastRow = currentPage * rowsPerPage;
  const indexOfFirstRow = indexOfLastRow - rowsPerPage;
  const currentEmployees = employees.slice(indexOfFirstRow, indexOfLastRow);
  const totalPages = Math.ceil(employees.length / rowsPerPage);

  return (
    <div className="p-8 max-w-7xl mx-auto flex flex-col h-full relative">
      <div className="flex justify-between items-end mb-10">
        <div>
          <h2 className="text-[24px] font-semibold text-title tracking-tight mb-1">Team Directory</h2>
          <p className="text-[13px] text-muted">Manage your team members and roles.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="glass-btn-primary"
        >
          <Plus className="w-4 h-4" />
          Add Employee
        </button>
      </div>

      <div className="glass-card flex-1 flex flex-col mb-4 overflow-hidden relative">
        {loading ? (
          <div className="w-full h-[400px] skeleton rounded-none border-0" />
        ) : employees.length === 0 ? (
          <div className="h-[400px] flex items-center justify-center flex-col text-center px-4 fade-enter">
            <svg width="160" height="160" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-6 drop-shadow-2xl">
              <rect x="20" y="30" width="120" height="100" rx="16" fill="#1A1A24" stroke="#2A2A3A" strokeWidth="2" />
              <rect x="40" y="50" width="32" height="32" rx="16" fill="#6366F1" fillOpacity="0.1" stroke="#6366F1" strokeWidth="2" />
              <rect x="85" y="56" width="40" height="6" rx="3" fill="#3B3B4F" />
              <rect x="85" y="70" width="24" height="6" rx="3" fill="#2A2A3A" />
              
              <rect x="40" y="94" width="32" height="32" rx="16" fill="#0F0F12" stroke="#2A2A3A" strokeWidth="2" />
              <rect x="85" y="100" width="40" height="6" rx="3" fill="#3B3B4F" />
              <rect x="85" y="114" width="24" height="6" rx="3" fill="#2A2A3A" />
              
              <circle cx="120" cy="110" r="18" fill="#6366F1" />
              <path d="M120 102V118" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M112 110H128" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <h3 className="text-lg font-semibold text-title mb-2">No Employees Found</h3>
            <p className="text-[13px] text-muted max-w-sm mb-6 leading-relaxed">
              Your directory is currently empty. Get started by adding your first team member to populate this view.
            </p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="glass-btn-secondary"
            >
              Add First Employee
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead className="glass-header">
                  <tr>
                    <th className="px-6 py-4 font-medium border-b border-borderline">Employee</th>
                    <th className="px-6 py-4 font-medium border-b border-borderline">Role / Dept</th>
                    <th className="px-6 py-4 font-medium border-b border-borderline">Status</th>
                    <th className="px-6 py-4 font-medium border-b border-borderline text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderline">
                  {currentEmployees.map(emp => (
                    <tr key={emp.id} className="hover:bg-rowHover transition-colors duration-200">
                      <td className="px-6 py-4 flex items-center gap-4">
                        <div 
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm"
                          style={{ backgroundColor: stringToColor(emp.name || '') }}
                        >
                          {getInitials(emp.name || '')}
                        </div>
                        <div>
                          <div className="font-medium text-title text-sm">{emp.name}</div>
                          <div className="text-[13px] text-muted">{emp.email}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-title text-sm">{emp.role}</div>
                        <div className="text-[13px] text-muted">{emp.department}</div>
                      </td>
                      <td className="px-6 py-4">
                        {/* Simulating status logic since we don't track status in employees table yet */}
                        <span className="inline-flex items-center px-2.5 py-[2px] rounded-full text-[11px] font-medium bg-[#047857]/20 text-[#10B981] border border-[#10B981]/20">
                          Active
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[13px] text-muted text-right">
                        {new Date(emp.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-borderline flex items-center justify-between text-[13px] text-muted shrink-0">
                <p>Showing {indexOfFirstRow + 1} to {Math.min(indexOfLastRow, employees.length)} of {employees.length}</p>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-1 rounded bg-surface border border-borderline hover:bg-rowHover hover:text-white disabled:opacity-30 transition-all btn-micro"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-medium text-gray-400">{currentPage} / {totalPages}</span>
                  <button 
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-1 rounded bg-surface border border-borderline hover:bg-rowHover hover:text-white disabled:opacity-30 transition-all btn-micro"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {isModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-base/80 backdrop-blur-sm fade-enter" onClick={() => setIsModalOpen(false)} />
          <div className="glass-card w-full max-w-md bg-surface border-borderline relative z-10 fade-enter shadow-[0_24px_48px_rgba(0,0,0,0.8)]">
            <div className="flex justify-between items-center p-6 border-b border-borderline">
              <h3 className="text-lg font-semibold text-title">New Teammate</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted hover:text-title transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddEmployee} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-muted mb-1.5">Full Name</label>
                  <input type="text" name="name" required className="glass-input" placeholder="e.g. Jane Doe" value={formData.name} onChange={handleInputChange} />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-muted mb-1.5">Email Address</label>
                  <input type="email" name="email" required className="glass-input" placeholder="jane@company.com" value={formData.email} onChange={handleInputChange} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-medium text-muted mb-1.5">Role</label>
                    <input type="text" name="role" required className="glass-input" placeholder="e.g. Designer" value={formData.role} onChange={handleInputChange} />
                  </div>
                  <div>
                    <label className="block text-[13px] font-medium text-muted mb-1.5">Department</label>
                    <input type="text" name="department" required className="glass-input" placeholder="e.g. Product" value={formData.department} onChange={handleInputChange} />
                  </div>
                </div>
              </div>
              <div className="mt-8 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="glass-btn-secondary">Cancel</button>
                <button type="submit" disabled={adding} className="glass-btn-primary min-w-[120px]">
                  {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Clock, AlertCircle, Loader2, GripVertical, CheckSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { getInitials, stringToColor } from '../lib/utils';

const COLUMNS = [
  { id: 'pending', title: 'Pending', color: 'border-yellow-500/50', bg: 'bg-yellow-500/10' },
  { id: 'in_progress', title: 'In Progress', color: 'border-blue-500/50', bg: 'bg-blue-500/10' },
  { id: 'done', title: 'Done', color: 'border-green-500/50', bg: 'bg-green-500/10' }
];

const PRIORITIES = [
  { label: 'High', color: 'bg-red-500' },
  { label: 'Medium', color: 'bg-yellow-500' },
  { label: 'Low', color: 'bg-green-500' }
];

export default function TaskBoard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [addingTask, setAddingTask] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [formData, setFormData] = useState({
    title: '', description: '', status: 'pending', assigned_to: ''
  });

  const fetchTasksAndEmployees = async () => {
    setLoading(true);
    const { data: empData } = await supabase.from('employees').select('*').order('name');
    setEmployees(empData || []);

    const { data: taskData, error: taskError } = await supabase
      .from('tasks')
      .select(`*, employees (name)`)
      .order('created_at', { ascending: false });

    if (taskError) {
      toast.error('Failed to load tasks');
    } else {
      setTasks(taskData || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTasksAndEmployees();
  }, []);

  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData('taskId', taskId);
    setTimeout(() => setDraggedTaskId(taskId), 0);
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e, newStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    setDraggedTaskId(null);
    if (!taskId) return;

    // Optimistically update
    setTasks(prev => prev.map(task => 
      task.id === taskId ? { ...task, status: newStatus } : task
    ));

    const { error } = await supabase
      .from('tasks')
      .update({ status: newStatus })
      .eq('id', taskId);

    if (error) {
      toast.error('Failed to update task status');
      fetchTasksAndEmployees();
    } else {
      toast.success(`Task moved to ${newStatus}`);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    setAddingTask(true);
    
    // Strip description since the schema does not actually support it
    const payload = {
      title: formData.title,
      status: formData.status,
      assigned_to: formData.assigned_to || null
    };

    const { error } = await supabase.from('tasks').insert([payload]);

    if (error) {
      toast.error('Error creating task: ' + error.message);
    } else {
      setFormData({ title: '', description: '', status: 'pending', assigned_to: '' });
      setIsModalOpen(false);
      toast.success('Task created');
      fetchTasksAndEmployees();
    }
    setAddingTask(false);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto h-full flex flex-col relative">
      <div className="flex justify-between items-end mb-10 shrink-0">
        <div>
          <h2 className="text-[24px] font-semibold text-title tracking-tight mb-1">Board</h2>
          <p className="text-[13px] text-muted">Manage deliverables & lifecycle stages.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="glass-btn-primary">
          <Plus className="w-4 h-4" />
          Create Task
        </button>
      </div>

      <div className="flex flex-row overflow-x-auto lg:grid lg:grid-cols-3 gap-6 flex-1 min-h-[500px] snap-x snap-mandatory pb-6">
        {COLUMNS.map(column => {
          const colTasks = tasks.filter(t => t.status === column.id);
          return (
            <div 
              key={column.id} 
              className={`glass-card flex flex-col border-t-2 ${column.color} shrink-0 w-[85vw] md:w-[350px] lg:w-auto snap-center`}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, column.id)}
            >
              <div className="flex items-center gap-3 p-4 border-b border-borderline">
                <h3 className="text-[13px] font-semibold text-title uppercase tracking-widest">{column.title}</h3>
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${column.bg} text-white`}>
                  {loading ? '-' : colTasks.length}
                </span>
              </div>

              <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                {loading ? (
                  Array.from({length: 3}).map((_, i) => <div key={i} className="skeleton h-[120px] w-full" />)
                ) : colTasks.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-borderline rounded-[12px] p-6 text-center fade-enter opacity-70">
                    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-3">
                      <rect x="12" y="16" width="40" height="32" rx="6" fill="#1A1A24" stroke="#3B3B4F" strokeWidth="2" strokeDasharray="4 4" />
                      <path d="M24 32H40" stroke="#3B3B4F" strokeWidth="2" strokeLinecap="round" />
                      <circle cx="28" cy="24" r="2" fill="#6366F1" />
                    </svg>
                    <span className="text-muted text-[12px] uppercase tracking-wider font-semibold">Drop tasks here</span>
                  </div>
                ) : (
                  colTasks.map((task, i) => {
                    const priority = PRIORITIES[i % 3].color; // Mocking priority color
                    const mockDueDate = new Date(task.created_at);
                    mockDueDate.setDate(mockDueDate.getDate() + 3);

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onDragEnd={handleDragEnd}
                        className={`bg-[#1F1F2E] p-4 rounded-[12px] border border-borderline shadow-sm cursor-grab active:cursor-grabbing hover:border-electric transition-all card-hover group ${
                          draggedTaskId === task.id ? 'opacity-40 scale-95 border-dashed border-electric' : ''
                        }`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${priority} shrink-0`} title="Priority" />
                            <h4 className="font-semibold text-[14px] text-gray-200 leading-tight">
                              {task.title}
                            </h4>
                          </div>
                          <GripVertical className="w-4 h-4 text-borderline group-hover:text-gray-400 shrink-0 cursor-grab" />
                        </div>
                        {task.description && (
                          <p className="text-[13px] text-muted mb-4 line-clamp-2">
                            {task.description}
                          </p>
                        )}
                        <div className="flex items-center justify-between border-t border-borderline pt-4">
                          <div className="flex items-center gap-1.5 text-muted text-[11px] font-medium bg-base px-2 py-1 rounded-[6px]">
                            <Clock className="w-3.5 h-3.5" />
                            {mockDueDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </div>
                          <div 
                            className="w-7 h-7 rounded-full flex items-center justify-center text-white font-bold text-[10px] shadow-sm ml-auto ring-2 ring-surface border border-borderline"
                            style={{ backgroundColor: stringToColor(task.employees?.name || 'U') }}
                            title={task.employees?.name || 'Unassigned'}
                          >
                            {getInitials(task.employees?.name || 'Unassigned')}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-base/80 backdrop-blur-sm fade-enter" onClick={() => setIsModalOpen(false)} />
          <div className="glass-card w-full max-w-md bg-surface border-borderline relative z-10 fade-enter shadow-[0_24px_48px_rgba(0,0,0,0.8)]">
            <div className="flex justify-between items-center p-6 border-b border-borderline">
              <h3 className="text-lg font-semibold text-title">New Task</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted hover:text-title transition-colors">
                <AlertCircle className="w-5 h-5 rotate-45" />
              </button>
            </div>
            <form onSubmit={handleAddTask} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-muted mb-1.5">Task Title</label>
                  <input type="text" name="title" required className="glass-input" placeholder="e.g. Design homepage layout" value={formData.title} onChange={handleInputChange} />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-muted mb-1.5">Description</label>
                  <textarea name="description" rows="3" className="glass-input resize-none" placeholder="Details..." value={formData.description} onChange={handleInputChange} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-medium text-muted mb-1.5">Status</label>
                    <select name="status" className="glass-input appearance-none" value={formData.status} onChange={handleInputChange}>
                      {COLUMNS.map(c => <option key={c.id} value={c.id} className="bg-surface">{c.title}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[13px] font-medium text-muted mb-1.5">Assignee</label>
                    <select name="assigned_to" required className="glass-input appearance-none" value={formData.assigned_to} onChange={handleInputChange}>
                      <option value="" disabled className="bg-surface">Select</option>
                      {employees.map(emp => <option key={emp.id} value={emp.id} className="bg-surface">{emp.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="mt-8 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="glass-btn-secondary">Cancel</button>
                <button type="submit" disabled={addingTask} className="glass-btn-primary min-w-[120px]">
                  {addingTask ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

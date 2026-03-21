# 🧑‍💼 HR Task & Attendance Dashboard

A real-time HR management dashboard built to solve a genuine problem — small businesses managing their teams through WhatsApp and Excel sheets. This app gives HR managers a single, powerful view of tasks, attendance, and employees.

---


## 🧩 The Problem

Small businesses (50–200 employees) have no centralized system to:
- Assign and track employee tasks
- Monitor daily attendance and punctuality
- Manage leave requests
- Get a real-time overview of team activity

They rely on WhatsApp groups, Excel sheets, and manual follow-ups — leading to lost tasks, attendance errors, and zero accountability.

---

## ✅ The Solution

A clean, fast, real-time HR dashboard where managers can:
- Mark and manage daily attendance for all employees
- Assign tasks and track them on a Kanban board
- Approve or reject leave requests
- Get a daily snapshot of who's present, late, or absent

---

## ⚡ Tech Stack

| Technology | Purpose |
|---|---|
| **React + Vite** | Frontend framework — fast, component-based UI |
| **Supabase** | PostgreSQL database, Auth, and Realtime subscriptions |
| **Supabase MCP** | Direct Supabase integration via Model Context Protocol |
| **Autogravity** | AI-assisted code generation |
| **Tailwind CSS** | Utility-first styling |

---

## 📦 Features

### 🏠 Overview Page
- Welcome banner with current date
- 4 stat cards — Total Employees, Present Today, Pending Tasks, On Leave
- Quick action buttons — Add Employee, Assign Task, Mark Attendance
- Today's attendance snapshot (top 5 clock-ins)
- Pending tasks due today

### 👥 Employees
- Full employee directory with avatar initials, role, department
- Active / On Leave status badge per employee
- Add new employee via modal form

### ✅ Task Board
- Kanban board with 3 columns — Pending, In Progress, Done
- Drag and drop to update task status
- Each card shows assignee, due date, and priority
- Real-time updates across all sessions via Supabase Realtime

### 🕐 Attendance (HR View)
- HR marks attendance for all employees in one click
- Status options — Present, Late, Absent, Half Day, On Leave
- Daily attendance table with clock-in, clock-out, total hours
- Weekly summary with color-coded day pills
- Monthly calendar view with attendance pattern dots
- Leave request panel — approve or reject with one click
- Export attendance as CSV

---

## 🗄️ Database Schema

```sql
-- Employees
create table employees (
  id uuid default gen_random_uuid() primary key,
  name text,
  email text,
  role text,
  department text,
  created_at timestamp default now()
);

-- Tasks
create table tasks (
  id uuid default gen_random_uuid() primary key,
  title text,
  assigned_to uuid references employees(id),
  status text default 'pending',
  priority text default 'medium',
  due_date date,
  created_at timestamp default now()
);

-- Attendance
create table attendance (
  id uuid default gen_random_uuid() primary key,
  employee_id uuid references employees(id),
  date date default current_date,
  clock_in timestamp,
  clock_out timestamp,
  total_hours float,
  status text, -- present, late, absent, half_day, on_leave
  marked_by_hr boolean default true
);

-- Leaves
create table leaves (
  id uuid default gen_random_uuid() primary key,
  employee_id uuid references employees(id),
  from_date date,
  to_date date,
  reason text,
  status text default 'pending' -- pending, approved, rejected
);
```

---

## 🛠️ Getting Started

### Prerequisites
- Node.js v18+
- A Supabase account and project

### Installation

```bash
# Clone the repo
git clone https://github.com/yourusername/hr-dashboard.git
cd hr-dashboard

# Install dependencies
npm install

# Start the dev server
npm run dev
```

### Environment Variables

Create a `.env` file in the root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

## 🔐 Supabase Features Used

- **Auth** — Secure HR manager login
- **Realtime** — Live task and attendance updates without page refresh
- **Row Level Security (RLS)** — Employees can only access their own data
- **MCP Integration** — Direct database connection via Model Context Protocol

---

## 🗓️ Built In

This project was built as a **weekend project** — Saturday + Sunday — as an MVP to validate the idea and demonstrate real-world applicability.

---

## 🔮 Roadmap

- [ ] Payroll summary per employee
- [ ] Role-based access control (HR vs Manager vs Employee)
- [ ] Leave balance tracker
- [ ] Email notifications for leave approvals
- [ ] Mobile responsive layout

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first.

---

## 📄 License

MIT


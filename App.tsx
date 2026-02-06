import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Bus, Users, Bell, ShieldCheck, Menu, X } from 'lucide-react';
import DashboardHome from './components/DashboardHome';
import AttendanceView from './components/AttendanceView';
import BusTrackingView from './components/BusTrackingView';
import NotificationView from './components/NotificationView';
import { Toaster } from 'react-hot-toast';
import { Student } from './types';
import { MOCK_STUDENTS } from './constants';

// Navigation Component
const Sidebar = ({ isOpen, setIsOpen }: { isOpen: boolean; setIsOpen: (v: boolean) => void }) => {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: <LayoutDashboard size={20} />, label: 'Overview' },
    { path: '/attendance', icon: <Users size={20} />, label: 'Attendance' },
    { path: '/tracking', icon: <Bus size={20} />, label: 'Transport' },
    { path: '/notifications', icon: <Bell size={20} />, label: 'Alerts & AI' },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={`fixed inset-0 z-20 bg-black/50 transition-opacity lg:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-64 transform bg-slate-900 text-white transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between px-6 bg-slate-950">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <ShieldCheck className="text-blue-400" />
            <span>SafeRoute</span>
          </div>
          <button onClick={() => setIsOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <nav className="mt-8 px-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              {item.icon}
              <span className="font-medium">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-8 px-6 w-full">
          <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700">
            <h4 className="text-sm font-semibold text-slate-200">System Status</h4>
            <div className="mt-2 flex items-center gap-2 text-xs text-emerald-400">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Operational
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Initialize from LocalStorage or mock data
  const [students, setStudents] = useState<Student[]>(() => {
    try {
        const saved = localStorage.getItem('saferoute_students');
        return saved ? JSON.parse(saved) : MOCK_STUDENTS;
    } catch (e) {
        console.error("Failed to load students from storage", e);
        return MOCK_STUDENTS;
    }
  });
  
  // Persist changes
  useEffect(() => {
    try {
        localStorage.setItem('saferoute_students', JSON.stringify(students));
    } catch (e) {
        console.error("Failed to save students to storage", e);
    }
  }, [students]);

  return (
    <Router>
      <div className="flex h-screen bg-slate-50 overflow-hidden">
        <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
        
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {/* Top Header for Mobile */}
          <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:hidden">
            <div className="flex items-center gap-2 font-bold text-slate-800">
               <ShieldCheck className="text-blue-600" size={24}/> SafeRoute
            </div>
            <button onClick={() => setIsSidebarOpen(true)} className="text-slate-600">
              <Menu size={24} />
            </button>
          </header>

          <main className="flex-1 overflow-auto p-4 lg:p-8">
            <Routes>
              <Route path="/" element={<DashboardHome students={students} />} />
              <Route path="/attendance" element={<AttendanceView students={students} setStudents={setStudents} />} />
              <Route path="/tracking" element={<BusTrackingView />} />
              <Route path="/notifications" element={<NotificationView students={students} />} />
            </Routes>
          </main>
        </div>
        <Toaster position="top-right" />
      </div>
    </Router>
  );
};

export default App;
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, List, Map as MapIcon, Menu, X, Settings, TrainFront, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', label: 'Visão Geral', icon: <LayoutDashboard size={18} />, roles: [UserRole.PCM, UserRole.LIDER, UserRole.RONDA] },
    { path: '/new', label: 'Nova Inspeção', icon: <PlusCircle size={18} />, roles: [UserRole.PCM, UserRole.LIDER, UserRole.RONDA] },
    { path: '/list', label: 'Registros', icon: <List size={18} />, roles: [UserRole.PCM, UserRole.LIDER, UserRole.RONDA] },
    { path: '/map', label: 'Mapa', icon: <MapIcon size={18} />, roles: [UserRole.PCM, UserRole.LIDER, UserRole.RONDA] },
    { path: '/settings', label: 'Configurações', icon: <Settings size={18} />, roles: [UserRole.PCM] },
  ];

  const isActive = (path: string) => location.pathname === path;

  // Filter items based on user role
  // Fix: Using PERFIL_ACESSO instead of role
  const allowedItems = navItems.filter(item => user && item.roles.includes(user.PERFIL_ACESSO));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Professional Header - HIDDEN ON PRINT */}
      <header className="bg-slate-900 text-white shadow-xl border-b border-slate-800 sticky top-0 z-50 print:hidden">
        <div className="container mx-auto px-4 md:px-6 h-16 flex justify-between items-center">
          
          {/* Brand */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-9 h-9 bg-gradient-to-br from-yellow-400 to-amber-600 rounded-lg flex items-center justify-center text-slate-900 shadow-lg border border-white/10 group-hover:scale-105 transition-transform duration-200">
              <TrainFront size={20} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight leading-none text-white">CIEC</h1>
              <p className="text-[9px] text-yellow-500 font-bold tracking-widest uppercase">Engenharia & Confiabilidade</p>
            </div>
          </Link>
          
          {/* Mobile Menu Toggle */}
          <div className="md:hidden flex items-center gap-4">
            <button 
                className="text-slate-300 hover:text-white p-2 rounded-md hover:bg-slate-800 transition-colors"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            {allowedItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-slate-800 text-white shadow-inner border border-slate-700/50' 
                      : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                  }`}
                >
                  <span className={`${active ? 'text-yellow-500' : 'text-slate-400 group-hover:text-white'}`}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Profile / Logout (Desktop) */}
          <div className="hidden md:flex items-center border-l border-slate-700 pl-4 ml-4">
              <div className="text-right mr-3">
                  {/* Fix: Using NOME_COMPLETO and PERFIL_ACESSO */}
                  <p className="text-sm font-bold text-white leading-none">{user?.NOME_COMPLETO}</p>
                  <p className="text-[10px] text-yellow-500 font-mono uppercase mt-1 tracking-wider">{user?.PERFIL_ACESSO}</p>
              </div>
              <button 
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-white hover:bg-red-500/20 rounded-full transition-colors"
                title="Sair do Sistema"
              >
                  <LogOut size={18} />
              </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Dropdown */}
      {isMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 z-40 fixed w-full top-16 shadow-2xl print:hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-slate-300">
                      <UserIcon size={20} />
                  </div>
                  <div>
                      {/* Fix: Using NOME_COMPLETO and PERFIL_ACESSO */}
                      <p className="text-white font-bold">{user?.NOME_COMPLETO}</p>
                      <span className="text-xs text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded uppercase font-bold">{user?.PERFIL_ACESSO}</span>
                  </div>
              </div>
              <button onClick={handleLogout} className="text-slate-400 hover:text-white flex items-center gap-2 text-sm">
                  <LogOut size={16} /> Sair
              </button>
          </div>
          <div className="px-4 pt-2 pb-4 space-y-1">
            {allowedItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMenuOpen(false)}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive(item.path)
                    ? 'bg-yellow-500 text-slate-900 shadow-md'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-grow container mx-auto px-4 md:px-6 py-8">
        {children}
      </main>
      
      {/* Footer - HIDDEN ON PRINT */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-auto print:hidden">
        <div className="container mx-auto px-4 text-center flex flex-col items-center justify-center">
          <p className="text-slate-900 font-bold text-sm">CIEC - Centro de Inteligência de Engenharia e Confiabilidade</p>
          <p className="text-slate-500 text-xs mt-1">© 2025 FerroVia Control System. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
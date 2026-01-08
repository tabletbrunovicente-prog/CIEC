import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataService } from '../services/dataService';
import { useAuth } from '../contexts/AuthContext';
import { User, UserRole, UserStatus } from '../types';
import { TrainFront, Lock, Mail, ArrowRight, Loader, AlertCircle, Cpu, ShieldCheck } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [isRegistering, setIsRegistering] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsLoading(true);

    // Simulate Network Delay
    setTimeout(() => {
        if (isRegistering) {
            handleRegister();
        } else {
            handleLogin();
        }
        setIsLoading(false);
    }, 800);
  };

  const handleLogin = () => {
    const user = DataService.getUserByEmail(formData.email);
    
    // Fix: Using SENHA_HASH instead of password
    if (!user || user.SENHA_HASH !== formData.password) {
        setError('Credenciais inválidas. Verifique seu e-mail e senha.');
        return;
    }

    // Fix: Using STATUS_CONTA instead of status
    if (user.STATUS_CONTA === UserStatus.PENDING) {
        setError('Sua conta aguarda aprovação do administrador (PCM).');
        return;
    }

    if (user.STATUS_CONTA === UserStatus.BLOCKED) {
        setError('Acesso bloqueado. Contate a administração.');
        return;
    }

    login(user);
    navigate('/');
  };

  const handleRegister = () => {
    const existing = DataService.getUserByEmail(formData.email);
    if (existing) {
        setError('Este e-mail já está cadastrado.');
        return;
    }

    // Fix: Using correct uppercase properties for User object creation
    const newUser: User = {
        ID_USUARIO: uuidv4(),
        NOME_COMPLETO: formData.name,
        EMAIL: formData.email,
        SENHA_HASH: formData.password,
        PERFIL_ACESSO: UserRole.RONDA, // Default role for new signups
        STATUS_CONTA: UserStatus.PENDING, // Must be approved by PCM
        DATA_CADASTRO: new Date().toISOString()
    };

    DataService.saveUser(newUser);
    setSuccessMsg('Solicitação enviada ao CIEC. Aguarde aprovação.');
    setIsRegistering(false); // Switch back to login
    setFormData({ ...formData, password: '' });
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-inter">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl flex overflow-hidden min-h-[600px] border border-slate-800">
        
        {/* Left Side - Brand / Art */}
        <div className="hidden lg:flex flex-col justify-between bg-slate-900 w-1/2 p-12 text-white relative overflow-hidden">
            {/* Background Texture/Image Effect */}
            <div className="absolute inset-0 z-0">
                 <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-20 grayscale mix-blend-luminosity"></div>
                 <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-900/90 to-slate-800/90"></div>
                 {/* Geometric Overlay */}
                 <svg className="absolute top-0 right-0 opacity-10" width="400" height="400" viewBox="0 0 400 400">
                    <path d="M0 0 L400 0 L400 400 Z" fill="white"/>
                 </svg>
            </div>
            
            <div className="z-10 relative">
                <div className="flex items-center gap-4 mb-8">
                    <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-amber-600 rounded-xl flex items-center justify-center shadow-2xl border border-white/10 group">
                        <TrainFront size={36} className="text-slate-900 drop-shadow-sm group-hover:scale-110 transition-transform duration-500" />
                    </div>
                    <div>
                        <h1 className="text-4xl font-black tracking-tight text-white leading-none">CIEC</h1>
                        <div className="h-1 w-12 bg-yellow-500 mt-1 rounded-full"></div>
                    </div>
                </div>
                
                <div className="space-y-1 mb-8">
                    <p className="text-lg font-light text-slate-300">Centro de Inteligência de</p>
                    <p className="text-2xl font-bold text-white leading-tight">Engenharia e Confiabilidade</p>
                </div>
                
                <div className="bg-white/5 backdrop-blur-sm p-4 rounded-lg border border-white/10 max-w-sm">
                   <div className="flex items-center gap-3 mb-2">
                      <ShieldCheck size={18} className="text-emerald-400" />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Sistema Seguro</span>
                   </div>
                   <p className="text-xs text-slate-400 leading-relaxed">
                      Plataforma integrada para gestão de ativos, controle de anomalias e análise preditiva da malha ferroviária.
                   </p>
                </div>
            </div>

            <div className="z-10 relative">
                <div className="flex gap-8 text-xs font-medium text-slate-500 uppercase tracking-widest">
                    <span className="flex items-center gap-1 hover:text-yellow-500 transition-colors cursor-default"><Cpu size={12}/> Analytics</span>
                    <span className="flex items-center gap-1 hover:text-yellow-500 transition-colors cursor-default"><TrainFront size={12}/> Engineering</span>
                    <span className="flex items-center gap-1 hover:text-yellow-500 transition-colors cursor-default"><ShieldCheck size={12}/> Safety</span>
                </div>
            </div>
        </div>

        {/* Right Side - Form */}
        <div className="w-full lg:w-1/2 p-8 md:p-16 flex flex-col justify-center bg-white relative">
            <div className="max-w-sm mx-auto w-full relative z-10">
                
                <div className="mb-10">
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">
                        {isRegistering ? 'Solicitação de Acesso' : 'Portal do Colaborador'}
                    </h2>
                    <p className="text-slate-500 text-sm">
                        {isRegistering ? 'Informe seus dados para análise do PCM.' : 'Autentique-se para acessar o painel de controle.'}
                    </p>
                </div>

                {error && (
                    <div className="bg-red-50 text-red-700 p-4 rounded-lg text-sm mb-6 flex items-start gap-3 border-l-4 border-red-500 shadow-sm animate-in fade-in slide-in-from-top-2">
                        <AlertCircle size={18} className="mt-0.5 shrink-0"/> 
                        <span className="font-medium">{error}</span>
                    </div>
                )}
                {successMsg && (
                    <div className="bg-emerald-50 text-emerald-700 p-4 rounded-lg text-sm mb-6 flex items-start gap-3 border-l-4 border-emerald-500 shadow-sm animate-in fade-in slide-in-from-top-2">
                        <ShieldCheck size={18} className="mt-0.5 shrink-0"/> 
                        <span className="font-medium">{successMsg}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    {isRegistering && (
                        <div className="space-y-1.5 animate-in fade-in slide-in-from-left-2">
                            <label className="text-xs font-bold text-slate-600 uppercase tracking-wide ml-1">Nome Completo</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-yellow-600 transition-colors">
                                    <UserIcon className="h-5 w-5" />
                                </div>
                                <input 
                                    type="text" 
                                    required={isRegistering}
                                    className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 outline-none transition-all bg-slate-50 focus:bg-white placeholder:text-slate-400"
                                    placeholder="Ex: João da Silva"
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                />
                            </div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-600 uppercase tracking-wide ml-1">E-mail Corporativo</label>
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-yellow-600 transition-colors">
                                <Mail className="h-5 w-5" />
                            </div>
                            <input 
                                type="email" 
                                required
                                className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 outline-none transition-all bg-slate-50 focus:bg-white placeholder:text-slate-400"
                                placeholder="usuario@ciec.com.br"
                                value={formData.email}
                                onChange={e => setFormData({...formData, email: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-600 uppercase tracking-wide ml-1">Senha de Acesso</label>
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-yellow-600 transition-colors">
                                <Lock className="h-5 w-5" />
                            </div>
                            <input 
                                type="password" 
                                required
                                className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 outline-none transition-all bg-slate-50 focus:bg-white placeholder:text-slate-400"
                                placeholder="••••••••"
                                value={formData.password}
                                onChange={e => setFormData({...formData, password: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="pt-2">
                        <button 
                            type="submit" 
                            disabled={isLoading}
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 rounded-lg shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {isLoading ? <Loader className="animate-spin" size={20}/> : (
                                <>
                                    {isRegistering ? 'Enviar Solicitação' : 'Acessar Sistema'} <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </div>
                </form>

                <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                    <button 
                        onClick={() => { setIsRegistering(!isRegistering); setError(''); setSuccessMsg(''); }}
                        className="text-sm text-slate-500 hover:text-slate-900 font-medium transition-colors flex items-center justify-center gap-2 mx-auto group"
                    >
                        {isRegistering ? (
                            <>Já possui credenciais? <span className="text-blue-600 group-hover:underline">Fazer login</span></>
                        ) : (
                            <>Não possui acesso? <span className="text-blue-600 group-hover:underline">Solicitar cadastro</span></>
                        )}
                    </button>
                </div>
            </div>
            
            {/* Decoration */}
            <div className="absolute bottom-4 right-6 text-[10px] text-slate-300 font-mono">
                CIEC v2.0.4 &bull; Secure Connection
            </div>
        </div>
      </div>
    </div>
  );
};

// Simple User Icon component for the input field to fix missing import reference
const UserIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
    </svg>
);

export default Login;
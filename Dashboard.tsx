import React, { useState, useEffect, useMemo } from 'react';
import { DataService } from '../services/dataService';
import { Anomaly, AnomalyStatus, Asset, Responsible, Defect, Criticality } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area, LineChart, Line
} from 'recharts';
import { 
  Siren,
  ArrowRight,
  Clock,
  AlertTriangle,
  RotateCcw,
  HardHat,
  Monitor,
  Hammer,
  ClipboardCheck,
  Zap,
  TrendingUp,
  Map as MapIcon,
  Layers,
  Users,
  Target,
  ShieldAlert,
  CalendarDays,
  FileText,
  Printer,
  BarChart3
} from 'lucide-react';
import { ASSET_TYPES } from '../constants';

const Dashboard: React.FC = () => {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [responsibles, setResponsibles] = useState<Responsible[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  
  const [selectedYard, setSelectedYard] = useState<string>('ALL');

  useEffect(() => {
    setAnomalies(DataService.getAnomalies());
    setAssets(DataService.getAssets());
    setResponsibles(DataService.getResponsibles());
    setDefects(DataService.getDefects());
  }, []);

  // --- DATA MAPPING ---
  const assetsMap = useMemo(() => {
    const map: Record<string, Asset> = {};
    assets.forEach(a => map[a.id] = a);
    return map;
  }, [assets]);

  const defectsMap = useMemo(() => {
    const map: Record<string, Defect> = {};
    defects.forEach(d => map[d.code] = d);
    return map;
  }, [defects]);

  const yards = useMemo(() => {
    const ySet = new Set<string>();
    assets.forEach(a => ySet.add(a.yard));
    return Array.from(ySet).sort();
  }, [assets]);

  // --- FILTERED DATA ---
  const filteredAnomalies = useMemo(() => {
    if (selectedYard === 'ALL') return anomalies;
    // Fix: Using ID_ATIVO instead of assetId
    return anomalies.filter(a => assetsMap[a.ID_ATIVO]?.yard === selectedYard);
  }, [anomalies, selectedYard, assetsMap]);

  const activeAnomalies = useMemo(() => 
    // Fix: Using STATUS_ATUAL instead of status
    filteredAnomalies.filter(a => a.STATUS_ATUAL !== AnomalyStatus.NOT_PERTINENT),
    [filteredAnomalies]
  );

  const pendingAnomalies = useMemo(() => 
    // Fix: Using STATUS_ATUAL instead of status
    activeAnomalies.filter(a => a.STATUS_ATUAL !== AnomalyStatus.CLOSED),
    [activeAnomalies]
  );

  // --- KPI CALCULATIONS ---
  const totalInFilter = filteredAnomalies.length;
  const awaitingCount = activeAnomalies.filter(a => 
    // Fix: Using STATUS_ATUAL instead of status
    a.STATUS_ATUAL === AnomalyStatus.REGISTERED || a.STATUS_ATUAL === AnomalyStatus.VIEWED
  ).length;
  // Fix: Using STATUS_ATUAL instead of status
  const inExecutionCount = activeAnomalies.filter(a => a.STATUS_ATUAL === AnomalyStatus.IN_PROGRESS).length;

  const reprovedCount = useMemo(() => {
    let count = 0;
    filteredAnomalies.forEach(a => {
        // Fix: Using HISTORICO_ACOES instead of history
        if (a.HISTORICO_ACOES) {
            count += a.HISTORICO_ACOES.filter(h => h.type === 'REJECT').length;
        }
    });
    return count;
  }, [filteredAnomalies]);

  // Fix: Using CRITICIDADE and AFETA_SEGURANCA instead of criticality and affectsSafety
  const highPriority = activeAnomalies.filter(a => a.CRITICIDADE === Criticality.HIGH).length;
  const safetyImpact = activeAnomalies.filter(a => a.AFETA_SEGURANCA).length;

  // --- CHART DATA PREPARATION ---

  // 1. Top 5 Pátios
  const topYardsData = useMemo(() => {
    const counts: Record<string, number> = {};
    activeAnomalies.forEach(a => {
      // Fix: Using ID_ATIVO instead of assetId
      const yard = assetsMap[a.ID_ATIVO]?.yard || 'N/A';
      counts[yard] = (counts[yard] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [activeAnomalies, assetsMap]);

  // 2. Top 5 Ativos
  const topAssetsData = useMemo(() => {
    const counts: Record<string, number> = {};
    activeAnomalies.forEach(a => {
      // Fix: Using ID_ATIVO instead of assetId
      const equip = assetsMap[a.ID_ATIVO]?.equipment || 'N/A';
      counts[equip] = (counts[equip] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [activeAnomalies, assetsMap]);

  // 3. Top 5 Anomalias (Nomes completos)
  const topAnomaliesData = useMemo(() => {
    const counts: Record<string, number> = {};
    activeAnomalies.forEach(a => {
      // Fix: Using CODIGO_DEFEITO instead of defectCode
      const defect = defectsMap[a.CODIGO_DEFEITO];
      const name = defect?.name || a.CODIGO_DEFEITO;
      counts[name] = (counts[name] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [activeAnomalies, defectsMap]);

  // 4. Top 5 Líderes
  const topLeadersData = useMemo(() => {
    const counts: Record<string, number> = {};
    pendingAnomalies.forEach(a => {
      // Fix: Using ID_ATIVO instead of assetId
      const leader = assetsMap[a.ID_ATIVO]?.leader || 'Sem Líder';
      counts[leader] = (counts[leader] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [pendingAnomalies, assetsMap]);

  // 5. Família de Ativos
  const assetFamilyData = useMemo(() => {
    const counts: Record<string, number> = {};
    activeAnomalies.forEach(a => {
      // Fix: Using CODIGO_DEFEITO instead of defectCode
      const defect = defectsMap[a.CODIGO_DEFEITO];
      const family = defect?.assetType || 'OUTROS';
      counts[family] = (counts[family] || 0) + 1;
    });
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];
    return Object.entries(counts).map(([name, value], i) => ({ 
      name: name.split(' ')[0], 
      value, 
      color: colors[i % colors.length] 
    }));
  }, [activeAnomalies, defectsMap]);

  // 6. Aging
  const agingData = useMemo(() => {
    const buckets = { '0-7d': 0, '8-15d': 0, '16-30d': 0, '+30d': 0 };
    const now = new Date();
    pendingAnomalies.forEach(a => {
      // Fix: Using DATA_CRIACAO instead of createdAt
      const created = new Date(a.DATA_CRIACAO);
      const diffDays = Math.ceil(Math.abs(now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 7) buckets['0-7d']++;
      else if (diffDays <= 15) buckets['8-15d']++;
      else if (diffDays <= 30) buckets['16-30d']++;
      else buckets['+30d']++;
    });
    return Object.entries(buckets).map(([name, value]) => ({ name, value }));
  }, [pendingAnomalies]);

  // 7. Evolução
  const evolutionData = useMemo(() => {
    const days = [];
    for (let i = 14; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days.push(d.toISOString().split('T')[0]);
    }
    return days.map(day => ({
        name: day.split('-').slice(1).reverse().join('/'),
        // Fix: Using DATA_CRIACAO and DATA_ENCERRAMENTO
        Abertas: filteredAnomalies.filter(a => a.DATA_CRIACAO.startsWith(day)).length,
        Tratadas: filteredAnomalies.filter(a => a.DATA_ENCERRAMENTO?.startsWith(day)).length
    }));
  }, [filteredAnomalies]);

  // --- ACTIONS ---
  
  // Função aprimorada de impressão/PDF
  const handlePrint = (customTitle: string = "Relatorio_Tecnico_CIEC") => {
    const originalTitle = document.title;
    const yardText = selectedYard === 'ALL' ? 'Malha_Integral' : `Patio_${selectedYard}`;
    const dateText = new Date().toISOString().split('T')[0];
    
    document.title = `${customTitle}_${yardText}_${dateText}`;
    window.print();
    
    // Restaurar título original
    setTimeout(() => {
      document.title = originalTitle;
    }, 500);
  };

  // --- UI COMPONENTS ---

  const KPICard = ({ title, value, icon, subText, accentColor, isAlert, suffix = "" }: any) => (
    <div className={`bg-white p-6 rounded-[2.5rem] shadow-sm border ${isAlert && value > 0 ? 'border-red-200 bg-red-50/10' : 'border-slate-100'} flex flex-col justify-between hover:shadow-xl transition-all duration-500 h-full relative overflow-hidden group border-b-4 ${isAlert && value > 0 ? 'border-b-red-500' : 'border-b-slate-200'}`}>
      <div className={`absolute -right-4 -top-4 p-8 opacity-[0.03] group-hover:opacity-10 group-hover:scale-110 transition-all duration-700 ${accentColor}`}>
        {icon}
      </div>
      <div>
        <div className="flex items-center gap-3 mb-5">
            <div className={`p-2.5 rounded-2xl ${accentColor.replace('text', 'bg').replace('600', '100')} ${accentColor} shadow-inner`}>
                {React.cloneElement(icon, { size: 18 })}
            </div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</span>
        </div>
        <div className="flex items-baseline gap-1">
            <h3 className={`text-5xl font-black ${isAlert && value > 0 ? 'text-red-600' : 'text-slate-900'} leading-none tracking-tighter`}>{value}</h3>
            {suffix && <span className="text-xl font-bold text-slate-400">{suffix}</span>}
        </div>
      </div>
      <div className="mt-8 flex items-center justify-between">
         <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{subText}</span>
            <div className={`h-1 w-8 mt-1 rounded-full ${accentColor.replace('text', 'bg')}`}></div>
         </div>
         <ArrowRight size={14} className="text-slate-200 group-hover:text-slate-400 group-hover:translate-x-1 transition-all"/>
      </div>
    </div>
  );

  const ChartContainer = ({ title, icon, subtitle, children, className = "" }: any) => (
    <div className={`bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 flex flex-col hover:shadow-2xl hover:border-slate-200 transition-all duration-500 ${className}`}>
        <div className="flex items-start justify-between mb-10">
            <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-slate-50 rounded-2xl text-slate-600 shadow-inner">
                        {React.cloneElement(icon, { size: 20 })}
                    </div>
                    <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">{title}</h3>
                </div>
                {subtitle && <p className="text-[10px] text-slate-400 ml-[60px] font-bold uppercase tracking-widest leading-none">{subtitle}</p>}
            </div>
        </div>
        <div className="flex-grow min-h-[250px]">
            {children}
        </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-40 font-inter">
      
      {/* 1. Dashboard Header Command Center */}
      <div className="bg-slate-900 rounded-[4rem] p-10 md:p-16 text-white shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-blue-600/20 via-transparent to-transparent pointer-events-none"></div>
        <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-yellow-500/5 rounded-full blur-[100px] animate-pulse"></div>
        
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-12">
            <div className="flex-1">
                <div className="flex flex-wrap items-center gap-4 mb-8">
                    <span className="bg-yellow-500 text-slate-900 text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-[0.2em] shadow-xl shadow-yellow-500/20">Torre de Controle CIEC</span>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] flex items-center gap-2.5 bg-white/5 px-4 py-1.5 rounded-full border border-white/10">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,1)]"></div>
                        Status: Malha Sincronizada
                    </span>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] flex items-center gap-2 bg-white/5 px-4 py-1.5 rounded-full border border-white/10">
                        <CalendarDays size={12}/>
                        Atualizado: {new Date().toLocaleTimeString()}
                    </span>
                </div>
                <h1 className="text-6xl md:text-7xl font-black tracking-tighter mb-6 leading-[0.9] italic">
                    Confiabilidade <br/>técnica da <span className="text-yellow-500">Malha</span>
                </h1>
                <p className="text-slate-400 text-base max-w-xl font-medium leading-relaxed opacity-80">
                    Análise holística da integridade ferroviária. Dashboard centralizado para gestão de ativos e tratamento de anomalias.
                </p>
            </div>
            
            <div className="bg-white/5 backdrop-blur-3xl p-10 rounded-[3rem] border border-white/10 w-full lg:w-[400px] shadow-2xl group transition-all hover:bg-white/10 print:bg-slate-800 print:text-white">
                <div className="flex items-center gap-4 mb-6 text-yellow-500">
                    <MapIcon size={24} className="group-hover:rotate-12 transition-transform duration-500" />
                    <span className="text-xs font-black uppercase tracking-[0.3em]">Domínio Operacional</span>
                </div>
                <div className="relative print:hidden">
                    <select 
                        className="w-full bg-slate-800/80 border border-slate-700 text-white p-6 rounded-3xl font-black text-base outline-none focus:ring-4 focus:ring-yellow-500/50 transition-all appearance-none shadow-2xl cursor-pointer"
                        value={selectedYard}
                        onChange={(e) => setSelectedYard(e.target.value)}
                    >
                        <option value="ALL">MALHA INTEGRAL (SISTEMA)</option>
                        {yards.map(y => <option key={y} value={y}>PÁTIO: {y}</option>)}
                    </select>
                    <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                        <ArrowRight size={20} className="rotate-90" />
                    </div>
                </div>
                <div className="hidden print:block mb-6">
                    <p className="text-lg font-black text-yellow-500 uppercase">{selectedYard === 'ALL' ? 'Malha Integral' : `Pátio: ${selectedYard}`}</p>
                </div>

                <div className="mt-6 flex justify-between items-center px-2">
                    <div className="text-center">
                        <p className="text-[10px] font-black text-slate-500 uppercase mb-1">Ativos</p>
                        <p className="text-lg font-black text-white">{assets.length}</p>
                    </div>
                    <div className="w-px h-8 bg-slate-700"></div>
                    <div className="text-center">
                        <p className="text-[10px] font-black text-slate-500 uppercase mb-1">Pátios</p>
                        <p className="text-lg font-black text-white">{yards.length}</p>
                    </div>
                    <div className="w-px h-8 bg-slate-700"></div>
                    <div className="text-center">
                        <p className="text-[10px] font-black text-slate-500 uppercase mb-1">Inspetores</p>
                        <p className="text-lg font-black text-white">{responsibles.length}</p>
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* 2. KPIs Dinâmicos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        <KPICard title="Total Malha" value={totalInFilter} icon={<Layers />} accentColor="text-blue-600" subText="Filtrado" />
        <KPICard title="Aguardando" value={awaitingCount} icon={<Clock />} accentColor="text-amber-500" subText="Inicial" />
        <KPICard title="Em Execução" value={inExecutionCount} icon={<Hammer />} accentColor="text-indigo-600" subText="Em Campo" />
        <KPICard title="Reprovações" value={reprovedCount} icon={<RotateCcw />} accentColor="text-red-500" isAlert subText="Falhas Qualidade" />
        <KPICard title="Riscos SOS" value={safetyImpact} icon={<ShieldAlert />} accentColor="text-red-600" isAlert subText="Afeção Segur." />
      </div>

      {/* 3. Operational Grid Section 1 */}
      <div className="grid grid-cols-12 gap-8">
        <ChartContainer className="col-span-12 lg:col-span-6 xl:col-span-4" title="Ativos Vilões (Top 5)" icon={<HardHat />} subtitle="Equipamentos críticos">
            <div className="h-80 w-full mt-6">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topAssetsData} layout="vertical" margin={{ top: 0, right: 30, left: 60, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" tick={{fontSize: 9, fontWeight: 900, fill: '#64748b'}} width={100} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '24px', border: 'none'}} />
                        <Bar dataKey="value" fill="#6366f1" radius={[0, 10, 10, 0]} barSize={20}>
                             {topAssetsData.map((entry, index) => <Cell key={`cell-${index}`} fill={index === 0 ? '#4338ca' : '#6366f1'} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartContainer>

        <ChartContainer className="col-span-12 lg:col-span-6 xl:col-span-4" title="Pátios Críticos (Top 5)" icon={<MapIcon />} subtitle="Localidades em backlog">
            <div className="h-80 w-full mt-6">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topYardsData} margin={{ top: 10, right: 30, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} axisLine={false} tickLine={false} dy={10} />
                        <YAxis tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '24px', border: 'none'}} />
                        <Bar dataKey="value" fill="#3b82f6" radius={[10, 10, 0, 0]} barSize={45}>
                             {topYardsData.map((entry, index) => <Cell key={`cell-${index}`} fill={index === 0 ? '#1e40af' : '#3b82f6'} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartContainer>

        <ChartContainer className="col-span-12 lg:col-span-12 xl:col-span-4" title="Gestão de Líderes (Top 5)" icon={<Users />} subtitle="Pendências por gestor">
            <div className="h-80 w-full mt-6">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topLeadersData} layout="vertical" margin={{ top: 0, right: 30, left: 80, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" tick={{fontSize: 9, fontWeight: 900, fill: '#64748b'}} width={120} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '24px', border: 'none'}} />
                        <Bar dataKey="value" fill="#10b981" radius={[0, 10, 10, 0]} barSize={20}>
                             {topLeadersData.map((entry, index) => <Cell key={`cell-${index}`} fill={index === 0 ? '#065f46' : '#10b981'} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartContainer>
      </div>

      {/* 4. TOP 5 ANOMALIAS RECORRENTES */}
      <div className="grid grid-cols-12 gap-8">
        <ChartContainer className="col-span-12 lg:col-span-8" title="Top 5 Anomalias Recorrentes" icon={<BarChart3 />} subtitle="Ranking por nome técnico">
            <div className="h-80 w-full mt-6">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topAnomaliesData} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                        <XAxis type="number" hide />
                        <YAxis 
                            dataKey="name" 
                            type="category" 
                            tick={{fontSize: 9, fontWeight: 900, fill: '#475569'}} 
                            width={160} 
                            axisLine={false} 
                            tickLine={false} 
                        />
                        <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '24px', border: 'none'}} />
                        <Bar dataKey="value" fill="#f59e0b" radius={[0, 12, 12, 0]} barSize={25}>
                             {topAnomaliesData.map((entry, index) => <Cell key={`cell-${index}`} fill={index === 0 ? '#d97706' : '#f59e0b'} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartContainer>

        <ChartContainer className="col-span-12 lg:col-span-4" title="Severidade Malha" icon={<AlertTriangle />} subtitle="Criticidade ativa">
             <div className="h-80 w-full relative mt-6">
                 <div className="grid grid-cols-1 gap-4">
                     {[
                         { label: 'Alta Severidade', value: highPriority, color: 'bg-red-500', icon: <Siren size={14}/> },
                         // Fix: Using CRITICIDADE
                         { label: 'Média Severidade', value: activeAnomalies.filter(a => a.CRITICIDADE === Criticality.MEDIUM).length, color: 'bg-amber-500', icon: <AlertTriangle size={14}/> },
                         { label: 'Baixa Severidade', value: activeAnomalies.filter(a => a.CRITICIDADE === Criticality.LOW).length, color: 'bg-emerald-500', icon: <ClipboardCheck size={14}/> }
                     ].map((item, i) => (
                         <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:bg-white hover:shadow-lg transition-all duration-300">
                             <div className="flex items-center gap-3">
                                 <div className={`p-2 rounded-lg ${item.color} text-white`}>{item.icon}</div>
                                 <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{item.label}</span>
                             </div>
                             <span className="text-2xl font-black text-slate-900">{item.value}</span>
                         </div>
                     ))}
                 </div>
             </div>
        </ChartContainer>
      </div>

      <div className="grid grid-cols-12 gap-8">
        <ChartContainer className="col-span-12 lg:col-span-7" title="Aging do Backlog" icon={<Clock />} subtitle="Exposição temporal">
            <div className="h-80 w-full mt-6">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={agingData} margin={{ top: 10, right: 30, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} axisLine={false} tickLine={false} dy={10} />
                        <YAxis tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '24px', border: 'none'}} />
                        <Bar dataKey="value" fill="#ef4444" radius={[8, 8, 0, 0]} barSize={60}>
                             {agingData.map((entry, index) => <Cell key={`cell-${index}`} fill={index === 3 ? '#b91c1c' : '#ef4444'} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartContainer>

        <ChartContainer className="col-span-12 lg:col-span-5" title="Dinâmica de Controle" icon={<TrendingUp />} subtitle="14 dias (Entradas x Saídas)">
            <div className="h-80 w-full mt-6">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={evolutionData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                        <defs>
                            <linearGradient id="gradOpen" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="gradClosed" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <XAxis dataKey="name" tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{borderRadius: '24px', border: 'none'}} />
                        <Area type="monotone" dataKey="Abertas" stroke="#3b82f6" strokeWidth={4} fill="url(#gradOpen)" />
                        <Area type="monotone" dataKey="Tratadas" stroke="#10b981" strokeWidth={4} fill="url(#gradClosed)" />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </ChartContainer>
      </div>

    </div>
  );
};

export default Dashboard;
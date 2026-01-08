import React, { useState, useEffect, useMemo } from 'react';
import { DataService } from '../services/dataService';
import { Anomaly, Asset, Defect, Responsible, TrackSide, User, UserRole, UserStatus } from '../types';
import { ASSET_TYPES } from '../constants';
import { useAuth } from '../contexts/AuthContext';
import { 
  Database, 
  Trash2, 
  Edit2, 
  Save, 
  Plus, 
  UserCog,
  CheckCircle,
  XCircle,
  AlertCircle,
  MapPin,
  ClipboardList,
  Users,
  Layers,
  ShieldCheck,
  HardHat,
  Search,
  BarChart
} from 'lucide-react';

const generateId = () => {
  return 'ID-' + Math.random().toString(36).substr(2, 9).toUpperCase() + '-' + Date.now().toString(36);
};

const Settings: React.FC = () => {
  const { user } = useAuth();
  
  const [activeTab, setActiveTab] = useState<string>('users');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [assets, setAssets] = useState<Asset[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [responsibles, setResponsibles] = useState<Responsible[]>([]);
  const [sides, setSides] = useState<TrackSide[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);

  // Estados dos Formulários - ATIVOS
  const [formAssetSub, setFormAssetSub] = useState('');
  const [formAssetEquipment, setFormAssetEquipment] = useState('');
  const [formAssetYard, setFormAssetYard] = useState('');
  const [formAssetLeader, setFormAssetLeader] = useState('');
  const [formAssetCoordinator, setFormAssetCoordinator] = useState('');

  // Outros estados
  const [formDefectCode, setFormDefectCode] = useState('');
  const [formDefectName, setFormDefectName] = useState('');
  const [formDefectAssetType, setFormDefectAssetType] = useState(Object.values(ASSET_TYPES)[0]);
  const [formRespName, setFormRespName] = useState('');
  const [formRespRole, setFormRespRole] = useState<'Inspetor' | 'Líder' | 'Manutenção'>('Inspetor');
  const [formRespActive, setFormRespActive] = useState(true);
  const [formUserRole, setFormUserRole] = useState<UserRole>(UserRole.RONDA);
  const [formUserStatus, setFormUserStatus] = useState<UserStatus>(UserStatus.PENDING);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setAssets(DataService.getAssets() || []);
    setDefects(DataService.getDefects() || []);
    setResponsibles(DataService.getResponsibles() || []);
    setSides(DataService.getTrackSides() || []);
    setUsers(DataService.getUsers() || []);
    setAnomalies(DataService.getAnomalies() || []);
  };

  // Cálculos de volumetria individual
  const assetCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    anomalies.forEach(a => {
      // Fix: Using ID_ATIVO instead of assetId
      counts[a.ID_ATIVO] = (counts[a.ID_ATIVO] || 0) + 1;
    });
    return counts;
  }, [anomalies]);

  const defectCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    anomalies.forEach(a => {
      // Fix: Using CODIGO_DEFEITO instead of defectCode
      counts[a.CODIGO_DEFEITO] = (counts[a.CODIGO_DEFEITO] || 0) + 1;
    });
    return counts;
  }, [anomalies]);

  // Contagem total para o cabeçalho e card
  const totalItemsInView = useMemo(() => {
    if (activeTab === 'users') return users.length;
    if (activeTab === 'assets') return assets.length;
    if (activeTab === 'defects') return defects.length;
    if (activeTab === 'responsibles') return responsibles.length;
    return 0;
  }, [activeTab, users, assets, defects, responsibles]);

  const filteredItems = useMemo(() => {
      if (!searchTerm) {
          if (activeTab === 'users') return users;
          if (activeTab === 'assets') return assets;
          if (activeTab === 'defects') return defects;
          if (activeTab === 'responsibles') return responsibles;
          return [];
      }
      const term = searchTerm.toLowerCase();
      // Fix: Using NOME_COMPLETO and EMAIL instead of name and email
      if (activeTab === 'users') return users.filter(u => u.NOME_COMPLETO.toLowerCase().includes(term) || u.EMAIL.toLowerCase().includes(term));
      if (activeTab === 'assets') return assets.filter(a => a.equipment.toLowerCase().includes(term) || a.yard.toLowerCase().includes(term) || a.sub.includes(term));
      if (activeTab === 'defects') return defects.filter(d => d.code.toLowerCase().includes(term) || d.name.toLowerCase().includes(term));
      if (activeTab === 'responsibles') return responsibles.filter(r => r.name.toLowerCase().includes(term));
      return [];
  }, [activeTab, searchTerm, users, assets, defects, responsibles]);

  const resetForm = () => {
    setEditingId(null);
    setDeleteConfirm(false);
    setSearchTerm('');
    
    setFormAssetSub('');
    setFormAssetEquipment('');
    setFormAssetYard('');
    setFormAssetLeader('');
    setFormAssetCoordinator('');
    
    setFormDefectCode('');
    setFormDefectName('');
    setFormRespName('');
    setFormRespRole('Inspetor');
    setFormRespActive(true);
  };

  const handleSaveAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAssetSub || !formAssetEquipment || !formAssetYard) return alert("Por favor, preencha todos os campos obrigatórios.");
    
    const newAsset: Asset = { 
      id: editingId || generateId(), 
      sub: formAssetSub,
      equipment: formAssetEquipment, 
      yard: formAssetYard, 
      leader: formAssetLeader,
      coordinator: formAssetCoordinator
    };
    
    DataService.saveAsset(newAsset);
    refreshData(); 
    resetForm();
  };

  const handleSaveDefect = (e: React.FormEvent) => {
    e.preventDefault();
    const newDefect: Defect = { code: formDefectCode, name: formDefectName, assetType: formDefectAssetType };
    DataService.saveDefect(newDefect);
    refreshData(); resetForm();
  };

  const handleSaveResp = (e: React.FormEvent) => {
    e.preventDefault();
    const newResp: Responsible = { id: editingId || generateId(), name: formRespName, role: formRespRole, active: formRespActive };
    DataService.saveResponsible(newResp);
    refreshData(); resetForm();
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    // Fix: Using ID_USUARIO instead of id
    const currentUser = users.find(u => u.ID_USUARIO === editingId);
    if (!currentUser) return;
    // Fix: Using PERFIL_ACESSO and STATUS_CONTA instead of role and status
    const updatedUser: User = { ...currentUser, PERFIL_ACESSO: formUserRole, STATUS_CONTA: formUserStatus };
    DataService.saveUser(updatedUser);
    alert("Usuário atualizado com sucesso!");
    refreshData(); resetForm();
  };

  const handleDeleteClick = (e: React.MouseEvent, type: string) => {
    e.preventDefault(); e.stopPropagation(); 
    if (!editingId) return;
    if (!deleteConfirm) { setDeleteConfirm(true); return; }

    if (type === 'asset') DataService.deleteAsset(editingId);
    if (type === 'defect') DataService.deleteDefect(editingId);
    if (type === 'resp') DataService.deleteResponsible(editingId);

    refreshData(); resetForm();
  };

  const selectAsset = (item: Asset) => { 
    resetForm(); 
    setEditingId(item.id); 
    setFormAssetSub(item.sub);
    setFormAssetEquipment(item.equipment); 
    setFormAssetYard(item.yard); 
    setFormAssetLeader(item.leader);
    setFormAssetCoordinator(item.coordinator);
  };

  // Fix: Added missing selectDefect method
  const selectDefect = (item: Defect) => {
    resetForm();
    setEditingId(item.code);
    setFormDefectCode(item.code);
    setFormDefectName(item.name);
    setFormDefectAssetType(item.assetType);
  };

  // Fix: Added missing selectResponsible method
  const selectResponsible = (item: Responsible) => {
    resetForm();
    setEditingId(item.id);
    setFormRespName(item.name);
    setFormRespRole(item.role);
    setFormRespActive(item.active);
  };

  const selectUser = (item: User) => { 
    resetForm(); 
    // Fix: Using ID_USUARIO instead of id
    setEditingId(item.ID_USUARIO); 
    // Fix: Using PERFIL_ACESSO and STATUS_CONTA instead of role and status
    setFormUserRole(item.PERFIL_ACESSO); 
    setFormUserStatus(item.STATUS_CONTA); 
  };

  const renderDeleteButton = (type: string) => (
    <button 
      type="button" 
      onClick={(e) => handleDeleteClick(e, type)}
      className={`px-4 py-3 rounded-lg font-bold transition-all duration-200 flex items-center gap-2 ${deleteConfirm ? 'bg-red-600 text-white shadow-inner' : 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100'}`}
    >
      {deleteConfirm ? "Confirmar?" : <Trash2 size={20}/>}
    </button>
  );

  const getTabLabel = () => {
      const tab = [
          { id: 'users', label: 'Usuários' },
          { id: 'assets', label: 'Ativos' },
          { id: 'defects', label: 'Defeitos' },
          { id: 'responsibles', label: 'Equipe' },
      ].find(t => t.id === activeTab);
      return tab ? tab.label : '';
  };

  return (
    <div className="max-w-7xl mx-auto pb-24 space-y-6">
      <div className="flex items-center gap-2 pt-2">
        <div className="p-2 bg-blue-600 rounded-lg text-white"><Database size={24} /></div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">CIEC - Centro de Inteligência</h2>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        {[
          { id: 'users', label: 'Gestão de Usuários', icon: <UserCog size={18}/> },
          { id: 'assets', label: 'Cadastro de Ativos', icon: <ClipboardList size={18}/> },
          { id: 'defects', label: 'Catálogo de Defeitos', icon: <AlertCircle size={18}/> },
          { id: 'responsibles', label: 'Equipe de Campo', icon: <Users size={18}/> },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); resetForm(); }}
            className={`px-6 py-3 rounded-t-xl font-bold text-sm flex items-center gap-2 transition-all border-t border-x ${activeTab === tab.id ? 'bg-slate-900 text-white border-slate-900 shadow-lg -mb-px relative z-10' : 'bg-white text-slate-500 hover:bg-slate-50 border-transparent hover:text-slate-800'}`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* SIDEBAR */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* CARTÃO LATERAL DE RESUMO */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-2xl shadow-xl border border-slate-700 text-white overflow-hidden relative group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
                  <BarChart size={80} strokeWidth={1}/>
              </div>
              <div className="relative z-10">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Total de Registros</p>
                  <div className="flex items-baseline gap-2">
                      <h4 className="text-4xl font-black text-white leading-none">{totalItemsInView}</h4>
                      <span className="text-sm font-bold text-slate-400">{getTabLabel()}</span>
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-700/50 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                      <span className="text-[10px] font-bold text-slate-300 uppercase">Banco de Dados Sincronizado</span>
                  </div>
              </div>
          </div>

          {/* FORM CARD */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-fit">
            <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-6 pb-4 border-b">
              {editingId ? <Edit2 size={16} className="text-orange-500"/> : <Plus size={16} className="text-blue-600"/>}
              {editingId ? 'Editar Cadastro' : 'Novo Registro'}
            </h3>

            {activeTab === 'assets' && (
               <form onSubmit={handleSaveAsset} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Cod Sub *</label>
                  <input type="text" className="w-full border-slate-200 border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white" value={formAssetSub} onChange={e => setFormAssetSub(e.target.value)} placeholder="Ex: 46"/>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Equipamento *</label>
                  <input type="text" className="w-full border-slate-200 border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white" value={formAssetEquipment} onChange={e => setFormAssetEquipment(e.target.value)} placeholder="Ex: 46psn2docouro"/>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Pátio *</label>
                  <input type="text" className="w-full border-slate-200 border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white" value={formAssetYard} onChange={e => setFormAssetYard(e.target.value)} placeholder="Ex: PSN"/>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Líder</label>
                  <input type="text" className="w-full border-slate-200 border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white" value={formAssetLeader} onChange={e => setFormAssetLeader(e.target.value)} placeholder="Ex: JOSE CARLOS DIAS"/>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Coordenador</label>
                  <input type="text" className="w-full border-slate-200 border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white" value={formAssetCoordinator} onChange={e => setFormAssetCoordinator(e.target.value)} placeholder="Ex: AILTON SOUZA"/>
                </div>
                <div className="flex gap-2 pt-4">
                   {editingId && renderDeleteButton('asset')}
                   <button type="submit" className="flex-1 bg-slate-900 text-white font-bold py-3 rounded-xl flex justify-center gap-2 shadow-md active:scale-95 transition-all"><Save size={18}/> Salvar Ativo</button>
                </div>
              </form>
            )}

            {activeTab === 'users' && (
                <form onSubmit={handleSaveUser} className="space-y-4">
                    {!editingId ? <div className="text-center p-6 border-2 border-dashed rounded-xl text-slate-300 text-sm">Selecione um usuário na lista para gerenciar acessos.</div> : (
                        <>
                          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 mb-4">
                              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Usuário</p>
                              {/* Fix: Using ID_USUARIO instead of id and NOME_COMPLETO instead of name */}
                              <p className="font-bold text-slate-800">{users.find(u => u.ID_USUARIO === editingId)?.NOME_COMPLETO}</p>
                          </div>
                          <div>
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Perfil de Acesso</label>
                              <select className="w-full border p-3 rounded-xl bg-white" value={formUserRole} onChange={e => setFormUserRole(e.target.value as any)}>
                                  <option value={UserRole.PCM}>PCM (Administrador)</option>
                                  <option value={UserRole.LIDER}>Líder (Gestor)</option>
                                  <option value={UserRole.RONDA}>Ronda (Operacional)</option>
                              </select>
                          </div>
                          <div>
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Status</label>
                              <select className="w-full border p-3 rounded-xl bg-white" value={formUserStatus} onChange={e => setFormUserStatus(e.target.value as any)}>
                                  <option value={UserStatus.PENDING}>Pendente</option>
                                  <option value={UserStatus.ACTIVE}>Ativo</option>
                                  <option value={UserStatus.BLOCKED}>Bloqueado</option>
                              </select>
                          </div>
                          <button type="submit" className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-blue-200 active:scale-95 transition-all">Atualizar Permissões</button>
                        </>
                    )}
                </form>
            )}

            {activeTab === 'defects' && (
                <form onSubmit={handleSaveDefect} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Código *</label>
                    <input type="text" placeholder="Ex: TR-01" className="w-full border-slate-200 border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white" value={formDefectCode} onChange={e => setFormDefectCode(e.target.value)} disabled={!!editingId} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Descrição *</label>
                    <input type="text" placeholder="Descrição do Defeito" className="w-full border-slate-200 border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white" value={formDefectName} onChange={e => setFormDefectName(e.target.value)} />
                  </div>
                  <div className="flex gap-2 pt-4">
                     {editingId && renderDeleteButton('defect')}
                     <button type="submit" className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl flex justify-center gap-2 shadow-md active:scale-95 transition-all"><Save size={18}/> Salvar Defeito</button>
                  </div>
                </form>
            )}

            {/* Added missing Responsibles form to Sidebar */}
            {activeTab === 'responsibles' && (
                <form onSubmit={handleSaveResp} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Nome *</label>
                    <input type="text" placeholder="Nome do Colaborador" className="w-full border-slate-200 border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white" value={formRespName} onChange={e => setFormRespName(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Função *</label>
                    <select className="w-full border-slate-200 border p-3 rounded-xl bg-white" value={formRespRole} onChange={e => setFormRespRole(e.target.value as any)}>
                      <option value="Inspetor">Inspetor</option>
                      <option value="Líder">Líder</option>
                      <option value="Manutenção">Manutenção</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2 px-1">
                    <input type="checkbox" id="respActive" checked={formRespActive} onChange={e => setFormRespActive(e.target.checked)} className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500" />
                    <label htmlFor="respActive" className="text-sm font-bold text-slate-600">Ativo para inspeções</label>
                  </div>
                  <div className="flex gap-2 pt-4">
                     {editingId && renderDeleteButton('resp')}
                     <button type="submit" className="flex-1 bg-slate-900 text-white font-bold py-3 rounded-xl flex justify-center gap-2 shadow-md active:scale-95 transition-all"><Save size={18}/> Salvar Equipe</button>
                  </div>
                </form>
            )}
          </div>
        </div>

        {/* LIST TABLE */}
        <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
          <div className="bg-slate-50 px-8 py-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <h3 className="font-bold text-slate-800 tracking-tight">Banco de Dados Operacional</h3>
              <div className="bg-white border border-slate-200 px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                <span className="text-xs font-black text-slate-600 tracking-tighter">{filteredItems.length} registros</span>
              </div>
            </div>
            
            {/* BUSCA INSTANTÂNEA */}
            <div className="relative w-full sm:w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                    type="text" 
                    placeholder={`Filtrar ${getTabLabel()}...`} 
                    className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
          </div>
          
          <div className="flex-grow overflow-auto max-h-[700px]">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50/50 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10 backdrop-blur-sm">
                <tr>
                   {activeTab === 'assets' ? (
                     <>
                      <th className="px-8 py-4 border-b">Sub</th>
                      <th className="px-8 py-4 border-b">Equipamento</th>
                      <th className="px-8 py-4 border-b">Pátio</th>
                      <th className="px-8 py-4 border-b">Líder</th>
                      <th className="px-8 py-4 border-b text-center">Registros</th>
                     </>
                   ) : activeTab === 'defects' ? (
                     <>
                      <th className="px-8 py-4 border-b">Código</th>
                      <th className="px-8 py-4 border-b">Anomalia</th>
                      <th className="px-8 py-4 border-b text-center">Ocorrências</th>
                     </>
                   ) : activeTab === 'users' ? (
                    <>
                     <th className="px-8 py-4 border-b">Nome / E-mail</th>
                     <th className="px-8 py-4 border-b">Perfil / Status</th>
                    </>
                   ) : (
                     <>
                      <th className="px-8 py-4 border-b">Nome do Colaborador</th>
                      <th className="px-8 py-4 border-b">Função</th>
                     </>
                   )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {activeTab === 'assets' && filteredItems.map((item: any) => (
                  <tr key={item.id} onClick={() => selectAsset(item)} className={`cursor-pointer transition-all ${editingId === item.id ? 'bg-blue-50/50 border-l-4 border-blue-500' : 'hover:bg-slate-50/80'}`}>
                    <td className="px-8 py-4 font-mono font-bold text-slate-500">{item.sub}</td>
                    <td className="px-8 py-4 font-bold text-slate-900">{item.equipment}</td>
                    <td className="px-8 py-4 text-slate-600 font-medium">{item.yard}</td>
                    <td className="px-8 py-4 text-slate-500 text-xs">{item.leader}</td>
                    <td className="px-8 py-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${assetCounts[item.id] > 0 ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-400'}`}>
                        {assetCounts[item.id] || 0}
                      </span>
                    </td>
                  </tr>
                ))}
                
                {activeTab === 'users' && filteredItems.map((u: any) => (
                    // Fix: Using ID_USUARIO instead of id
                    <tr key={u.ID_USUARIO} onClick={() => selectUser(u)} className={`cursor-pointer transition-all hover:bg-slate-50 ${editingId === u.ID_USUARIO ? 'bg-blue-50/50 border-l-4 border-blue-500' : ''}`}>
                        {/* Fix: Using NOME_COMPLETO and EMAIL */}
                        <td className="px-8 py-4"><p className="font-bold text-slate-900">{u.NOME_COMPLETO}</p><p className="text-xs text-slate-400">{u.EMAIL}</p></td>
                        <td className="px-8 py-4">
                            <div className="flex items-center gap-3">
                                {/* Fix: Using PERFIL_ACESSO and STATUS_CONTA */}
                                <span className={`px-2 py-1 rounded text-[10px] font-black uppercase ${u.PERFIL_ACESSO === 'PCM' ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'}`}>{u.PERFIL_ACESSO}</span>
                                {u.STATUS_CONTA === UserStatus.ACTIVE ? <CheckCircle size={14} className="text-emerald-500"/> : u.STATUS_CONTA === UserStatus.PENDING ? <AlertCircle size={14} className="text-amber-500"/> : <XCircle size={14} className="text-red-500"/>}
                            </div>
                        </td>
                    </tr>
                ))}
                
                {activeTab === 'defects' && filteredItems.map((item: any) => (
                  <tr key={item.code} onClick={() => selectDefect(item)} className={`cursor-pointer transition-all ${editingId === item.code ? 'bg-blue-50/50 border-l-4 border-blue-500' : 'hover:bg-slate-50/80'}`}>
                    <td className="px-8 py-4 font-mono font-bold text-blue-600">{item.code}</td>
                    <td className="px-8 py-4 font-bold text-slate-900">{item.name}</td>
                    <td className="px-8 py-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${defectCounts[item.code] > 0 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-400'}`}>
                        {defectCounts[item.code] || 0}
                      </span>
                    </td>
                  </tr>
                ))}

                {activeTab === 'responsibles' && filteredItems.map((item: any) => (
                  <tr key={item.id} onClick={() => selectResponsible(item)} className={`cursor-pointer transition-all ${editingId === item.id ? 'bg-blue-50/50 border-l-4 border-blue-500' : 'hover:bg-slate-50/80'}`}>
                    <td className="px-8 py-4 font-bold text-slate-900">{item.name}</td>
                    <td className="px-8 py-4 text-slate-500">{item.role}</td>
                  </tr>
                ))}

                {filteredItems.length === 0 && (
                    <tr>
                        <td colSpan={5} className="px-8 py-12 text-center text-slate-400 italic">Nenhum registro encontrado para "{searchTerm}".</td>
                    </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
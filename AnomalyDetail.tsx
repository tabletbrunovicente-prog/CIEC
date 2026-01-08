import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DataService } from '../services/dataService';
import { Anomaly, AnomalyStatus, HistoryEntry, UserRole } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { 
  MapPin, Activity, FileText, ArrowLeft, CheckCircle2, PlayCircle, Lock, ShieldCheck, 
  Hammer, X, AlertTriangle, History, RotateCcw, Ban, Ruler, Navigation, ExternalLink
} from 'lucide-react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import { v4 as uuidv4 } from 'uuid';
import { salvarInspecaoSheets } from '../services/googleSheets';

// Fix for default Leaflet icon
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const AnomalyDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [anomaly, setAnomaly] = useState<Anomaly | null>(null);
  const [assetName, setAssetName] = useState('');
  const [defectName, setDefectName] = useState('');
  const [leaders, setLeaders] = useState<{id: string, name: string}[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showExecModal, setShowExecModal] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  
  const [tempLeaderId, setTempLeaderId] = useState('');
  const [tempDeadline, setTempDeadline] = useState('');
  const [tempOSNumber, setTempOSNumber] = useState('');
  const [tempTreatment, setTempTreatment] = useState('');
  const [validationAction, setValidationAction] = useState<'APPROVE' | 'REJECT'>('APPROVE');
  const [rejectionReason, setRejectionReason] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  // Fix: Using PERFIL_ACESSO instead of role
  const canPerformActions = user?.PERFIL_ACESSO === UserRole.PCM || user?.PERFIL_ACESSO === UserRole.LIDER;

  useEffect(() => {
    if (id) loadAnomaly(id);
  }, [id]);

  const loadAnomaly = (anomalyId: string) => {
      const found = DataService.getAnomalyById(anomalyId);
      if (found) {
        // Fix: Using HISTORICO_ACOES instead of history
        if (!found.HISTORICO_ACOES || found.HISTORICO_ACOES.length === 0) {
            found.HISTORICO_ACOES = [{
                id: uuidv4(),
                // Fix: Using DATA_CRIACAO instead of createdAt
                date: found.DATA_CRIACAO,
                action: 'Registro Criado',
                description: `Anomalia registrada no sistema.`,
                type: 'REGISTER'
            }];
            DataService.saveAnomaly(found);
        }
        // Fix: Using STATUS_ATUAL instead of status
        if (found.STATUS_ATUAL === AnomalyStatus.REGISTERED && canPerformActions) {
           found.STATUS_ATUAL = AnomalyStatus.VIEWED;
           DataService.saveAnomaly(found);
        }
        setAnomaly(found);
        const assets = DataService.getAssets();
        const defects = DataService.getDefects();
        const responsibles = DataService.getResponsibles();
        
        // Fix: Using ID_ATIVO instead of assetId
        const foundAsset = assets.find(a => a.id === found.ID_ATIVO);
        setAssetName(foundAsset?.equipment || found.ID_ATIVO);
        
        // Fix: Using CODIGO_DEFEITO instead of defectCode
        const foundDefect = defects.find(d => d.code === found.CODIGO_DEFEITO);
        setDefectName(foundDefect?.name || found.CODIGO_DEFEITO);
        
        setLeaders(responsibles.filter(r => r.role === 'Líder' && r.active).map(r => ({ id: r.id, name: r.name })));
        
        // Fix: Mapping uppercase properties to local states
        if (found.LIDER_EXECUCAO) setTempLeaderId(found.LIDER_EXECUCAO);
        if (found.PRAZO_LIMITE) setTempDeadline(found.PRAZO_LIMITE);
        if (found.DESCRICAO_TRATAMENTO) setTempTreatment(found.DESCRICAO_TRATAMENTO);
        if (found.NUMERO_OS) setTempOSNumber(found.NUMERO_OS);
      } else {
        navigate('/list');
      }
  };

  const openInGPS = () => {
    if (!anomaly) return;
    // Fix: Using LATITUDE and LONGITUDE instead of location.lat/lng
    const { LATITUDE, LONGITUDE } = anomaly;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${LATITUDE},${LONGITUDE}`;
    window.open(url, '_blank');
  };

  const syncWithSheets = async (updatedAnomaly: Anomaly) => {
    setIsSyncing(true);
    try {
      await salvarInspecaoSheets(updatedAnomaly);
    } catch (e) {
      console.warn('Sync Sheets falhou:', e);
    } finally {
      setIsSyncing(false);
    }
  };

  const addToHistory = (currentAnomaly: Anomaly, action: string, description: string, type: HistoryEntry['type']): HistoryEntry[] => {
      // Fix: Using NOME_COMPLETO instead of name
      const newEntry: HistoryEntry = { id: uuidv4(), date: new Date().toISOString(), action, description, type, user: user?.NOME_COMPLETO };
      // Fix: Using HISTORICO_ACOES instead of history
      return [...(currentAnomaly.HISTORICO_ACOES || []), newEntry];
  };

  const saveAuthorization = async () => {
    if (!tempLeaderId || !tempDeadline) return alert("Preencha todos os campos.");
    const updated = { ...anomaly! };
    // Fix: Updating uppercase properties
    updated.LIDER_EXECUCAO = tempLeaderId; 
    updated.PRAZO_LIMITE = tempDeadline; 
    updated.STATUS_ATUAL = AnomalyStatus.IN_PROGRESS;
    updated.HISTORICO_ACOES = addToHistory(updated, 'Ordem Autorizada', `Responsável: ${tempLeaderId}.`, 'AUTHORIZE');
    DataService.saveAnomaly(updated); setAnomaly(updated); setShowAuthModal(false);
    await syncWithSheets(updated);
  };

  const confirmCancellation = async () => {
    if (!cancelReason) return alert("Motivo obrigatório.");
    const updated = { ...anomaly! };
    // Fix: Updating uppercase properties
    updated.STATUS_ATUAL = AnomalyStatus.NOT_PERTINENT;
    updated.HISTORICO_ACOES = addToHistory(updated, 'Não Pertinente', `Cancelado: ${cancelReason}`, 'CANCEL');
    DataService.saveAnomaly(updated); setAnomaly(updated); setShowCancelModal(false);
    await syncWithSheets(updated);
  };

  const saveExecution = async () => {
    if (!tempOSNumber) return alert("O número da Ordem de Serviço (OS) é obrigatório.");
    if (!tempTreatment) return alert("Descreva o serviço.");
    
    const updated = { ...anomaly! };
    // Fix: Updating uppercase properties
    updated.NUMERO_OS = tempOSNumber;
    updated.DESCRICAO_TRATAMENTO = tempTreatment; 
    updated.STATUS_ATUAL = AnomalyStatus.TREATED;
    updated.HISTORICO_ACOES = addToHistory(updated, 'Execução Registrada', `OS: ${tempOSNumber} | Serviço: ${tempTreatment}`, 'EXECUTE');
    
    DataService.saveAnomaly(updated); 
    setAnomaly(updated); 
    setShowExecModal(false);
    await syncWithSheets(updated);
  };

  const confirmValidation = async () => {
    const updated = { ...anomaly! };
    if (validationAction === 'APPROVE') {
        // Fix: Updating uppercase properties
        updated.STATUS_ATUAL = AnomalyStatus.CLOSED; 
        updated.DATA_ENCERRAMENTO = new Date().toISOString();
        updated.HISTORICO_ACOES = addToHistory(updated, 'Validação Técnica', 'Aprovado.', 'APPROVE');
    } else {
        if (!rejectionReason) return alert("Informe o motivo.");
        updated.STATUS_ATUAL = AnomalyStatus.IN_PROGRESS;
        updated.HISTORICO_ACOES = addToHistory(updated, 'Serviço Reprovado', rejectionReason, 'REJECT');
    }
    DataService.saveAnomaly(updated); setAnomaly(updated); setShowValidationModal(false);
    await syncWithSheets(updated);
  };

  const handleValidationClick = (action: 'APPROVE' | 'REJECT') => {
      setValidationAction(action); setRejectionReason(''); setShowValidationModal(true);
  };

  if (!anomaly) return <div className="p-10 text-center text-slate-500 font-bold">Carregando dados...</div>;

  const StatusBadge = () => {
    const map = {
        [AnomalyStatus.REGISTERED]: { color: 'bg-slate-100 text-slate-700', icon: <Activity size={16}/> },
        [AnomalyStatus.VIEWED]: { color: 'bg-blue-100 text-blue-700', icon: <Activity size={16}/> },
        [AnomalyStatus.IN_PROGRESS]: { color: 'bg-orange-100 text-orange-700', icon: <Hammer size={16}/> },
        [AnomalyStatus.TREATED]: { color: 'bg-purple-100 text-purple-700', icon: <ShieldCheck size={16}/> },
        [AnomalyStatus.CLOSED]: { color: 'bg-green-100 text-green-700', icon: <Lock size={16}/> },
        [AnomalyStatus.NOT_PERTINENT]: { color: 'bg-slate-200 text-slate-500', icon: <Ban size={16}/> },
    };
    // Fix: Using STATUS_ATUAL instead of status
    const style = map[anomaly.STATUS_ATUAL] || map[AnomalyStatus.REGISTERED];
    return (<span className={`px-4 py-1.5 rounded-full text-sm font-black flex items-center gap-2 border border-transparent uppercase tracking-wider ${style.color}`}>{style.icon} {anomaly.STATUS_ATUAL}</span>);
  };

  const getHistoryIcon = (type: HistoryEntry['type']) => {
      switch(type) {
          case 'REGISTER': return <FileText size={18} className="text-white"/>;
          case 'AUTHORIZE': return <PlayCircle size={18} className="text-white"/>;
          case 'EXECUTE': return <Hammer size={18} className="text-white"/>;
          case 'REJECT': return <RotateCcw size={18} className="text-white"/>;
          case 'APPROVE': return <CheckCircle2 size={18} className="text-white"/>;
          case 'CANCEL': return <Ban size={18} className="text-white"/>;
          default: return <Activity size={18} className="text-white"/>;
      }
  };

  const getHistoryColor = (type: HistoryEntry['type']) => {
      switch(type) {
          case 'REGISTER': return 'bg-slate-400';
          case 'AUTHORIZE': return 'bg-blue-500';
          case 'EXECUTE': return 'bg-orange-500';
          case 'REJECT': return 'bg-red-500';
          case 'APPROVE': return 'bg-green-600';
          case 'CANCEL': return 'bg-slate-500';
          default: return 'bg-slate-300';
      }
  };

  // Fix: Using STATUS_ATUAL instead of status
  const isClosedOrCanceled = anomaly.STATUS_ATUAL === AnomalyStatus.CLOSED || anomaly.STATUS_ATUAL === AnomalyStatus.NOT_PERTINENT;

  return (
    <div className="max-w-5xl mx-auto pb-32 relative font-inter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/list')} className="p-3 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 shadow-sm transition-all"><ArrowLeft size={20} className="text-slate-600" /></button>
            <div>
                {/* Fix: Using ID_ANOMALIA instead of id */}
                <h1 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">Anomalia #{anomaly.ID_ANOMALIA.slice(0, 8)}</h1>
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-amber-500' : 'bg-emerald-500'}`}></div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isSyncing ? 'Sincronizando Sheets...' : 'Sincronização OK'}</p>
                </div>
            </div>
          </div>
          <StatusBadge />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 p-8">
                <h3 className="font-black text-slate-900 mb-6 flex items-center gap-3 border-b border-slate-50 pb-4 uppercase tracking-tighter"><FileText size={20} className="text-blue-600"/> Dados Técnicos</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-12">
                    <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Ativo Ferroviário</label><p className="font-bold text-slate-900 text-lg">{assetName}</p></div>
                    {/* Fix: Using CODIGO_DEFEITO instead of defectCode */}
                    <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Defeito Identificado</label><p className="font-bold text-slate-900 text-lg">{defectName}</p><span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-full font-mono text-slate-500 font-bold">{anomaly.CODIGO_DEFEITO}</span></div>
                    {/* Fix: Using QUILOMETRAGEM and LADO_VIA instead of km and side */}
                    <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Localização Operacional</label><div className="flex items-center gap-1.5"><MapPin size={16} className="text-slate-400"/><p className="font-bold text-slate-900 text-lg">KM {anomaly.QUILOMETRAGEM}</p></div><p className="text-xs text-slate-500 font-bold uppercase">Lado {anomaly.LADO_VIA}</p></div>
                    {/* Fix: Using CRITICIDADE instead of criticality */}
                    <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Escala de Criticidade</label><p className={`font-black text-lg ${anomaly.CRITICIDADE === 'Alta' ? 'text-red-600' : anomaly.CRITICIDADE === 'Média' ? 'text-amber-600' : 'text-emerald-600'}`}>{anomaly.CRITICIDADE}</p></div>
                    {/* Fix: Using VALOR_EXTENSAO and UNIDADE_EXTENSAO */}
                    {anomaly.VALOR_EXTENSAO && (<div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Magnitude / Extensão</label><p className="font-black text-blue-700 text-xl flex items-center gap-2"><Ruler size={18}/> {anomaly.VALOR_EXTENSAO} {anomaly.UNIDADE_EXTENSAO}</p></div>)}
                    {/* Fix: Using NUMERO_OS instead of osNumber */}
                    {anomaly.NUMERO_OS && (<div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Ordem de Serviço (OS)</label><p className="font-black text-orange-600 text-lg">{anomaly.NUMERO_OS}</p></div>)}
                </div>
                {/* Fix: Using OBSERVACOES_INSPETOR instead of observations */}
                <div className="mt-8 pt-8 border-t border-slate-50"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Relato do Inspetor</label><div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 italic text-slate-700 text-sm leading-relaxed">"{anomaly.OBSERVACOES_INSPETOR}"</div></div>
            </div>
            
            <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 p-8">
                <h3 className="font-black text-slate-900 mb-8 flex items-center gap-3 border-b border-slate-50 pb-4 uppercase tracking-tighter"><History size={20} className="text-blue-600"/> Ciclo de Vida do Ativo</h3>
                <div className="relative pl-6">
                    <div className="absolute top-0 bottom-0 left-[35px] w-1 bg-slate-100 -z-10"></div>
                    {/* Fix: Using HISTORICO_ACOES instead of history */}
                    {anomaly.HISTORICO_ACOES?.map((entry, index) => (
                        <div key={entry.id || index} className="mb-10 last:mb-0 relative pl-10">
                            <div className={`absolute left-0 top-0 w-12 h-12 rounded-2xl flex items-center justify-center border-4 border-white shadow-md ${getHistoryColor(entry.type)}`}>{getHistoryIcon(entry.type)}</div>
                            <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 ml-2 hover:bg-white transition-all duration-300">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3">
                                    <h4 className="font-black text-xs uppercase tracking-[0.15em] text-slate-800">{entry.action}</h4>
                                    <span className="text-[10px] font-mono font-bold text-slate-400 bg-white px-2 py-1 rounded-lg border border-slate-100">{new Date(entry.date).toLocaleString()}</span>
                                </div>
                                <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed font-medium">{entry.description}</p>
                                {entry.user && <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-400 font-black uppercase tracking-widest border-t border-slate-100 pt-3">Responsável: <span className="text-slate-600">{entry.user}</span></div>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
        <div className="space-y-8">
             {/* Fix: Using EVIDENCIA_FOTO instead of photo1 */}
             <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden"><div className="h-64 bg-slate-100 relative group">{anomaly.EVIDENCIA_FOTO ? (<img src={anomaly.EVIDENCIA_FOTO} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="Anomalia"/>) : (<div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2"><Activity size={40} strokeWidth={1}/><span className="text-xs font-bold uppercase">Sem evidência fotográfica</span></div>)}</div></div>
             {/* Fix: Using LATITUDE and LONGITUDE instead of location.lat/lng */}
             <div className="space-y-4">
                <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden h-72 relative z-0"><MapContainer center={[anomaly.LATITUDE, anomaly.LONGITUDE]} zoom={14} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false} dragging={false}><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><Marker position={[anomaly.LATITUDE, anomaly.LONGITUDE]}></Marker></MapContainer></div>
                <button 
                  onClick={openInGPS}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white p-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-blue-600/20 hover:shadow-blue-600/40 hover:-translate-y-1 active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                  <Navigation size={20} className="animate-pulse" />
                  Abrir no GPS / Navegar
                </button>
                <p className="text-[9px] text-slate-400 text-center font-bold uppercase tracking-widest">Abre Google Maps ou Waze automaticamente</p>
             </div>
        </div>
      </div>

      {!isClosedOrCanceled && canPerformActions && (
        <div className="fixed bottom-0 left-0 w-full bg-white/80 backdrop-blur-md border-t border-slate-200 p-6 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] z-[100]">
            <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="text-center sm:text-left">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Protocolo CIEC</p>
                    <p className="font-black text-slate-900 text-lg uppercase">Ações de Gestão Disponíveis</p>
                </div>
                <div className="flex flex-wrap justify-center gap-4">
                    {/* Fix: Using STATUS_ATUAL instead of status */}
                    {(anomaly.STATUS_ATUAL === AnomalyStatus.REGISTERED || anomaly.STATUS_ATUAL === AnomalyStatus.VIEWED) && (
                        <>
                             <button type="button" onClick={() => setShowCancelModal(true)} className="bg-white border-2 border-slate-200 text-slate-500 px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all">Não Pertinente</button>
                             <button type="button" onClick={() => setShowAuthModal(true)} className="bg-blue-600 text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-600/20 hover:shadow-blue-600/40 hover:-translate-y-1 transition-all flex items-center gap-2"><PlayCircle size={18}/> Autorizar</button>
                        </>
                    )}
                    {anomaly.STATUS_ATUAL === AnomalyStatus.IN_PROGRESS && (
                        <button type="button" onClick={() => setShowExecModal(true)} className="bg-orange-600 text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-orange-600/20 hover:shadow-orange-600/40 hover:-translate-y-1 transition-all flex items-center gap-2"><Hammer size={18}/> Registrar Execução</button>
                    )}
                    {anomaly.STATUS_ATUAL === AnomalyStatus.TREATED && (
                        <>
                            <button type="button" onClick={() => handleValidationClick('REJECT')} className="bg-white border-2 border-red-100 text-red-600 px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-50 transition-all">Reprovar</button>
                            <button type="button" onClick={() => handleValidationClick('APPROVE')} className="bg-emerald-600 text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-600/20 hover:shadow-emerald-600/40 hover:-translate-y-1 transition-all flex items-center gap-2"><CheckCircle2 size={18}/> Validar & Encerrar</button>
                        </>
                    )}
                </div>
            </div>
        </div>
      )}

      {/* MODAL: AUTORIZAÇÃO */}
      {showAuthModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-md p-10 relative overflow-hidden">
                <button onClick={() => setShowAuthModal(false)} className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-900 transition-colors"><X size={24}/></button>
                <h3 className="font-black text-xl mb-8 tracking-tighter uppercase text-slate-900">Autorizar Ordem de Serviço</h3>
                <div className="space-y-6">
                    <div><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Líder Responsável</label><select className="w-full border-2 border-slate-100 p-4 rounded-2xl bg-slate-50 font-bold outline-none" value={tempLeaderId} onChange={e => setTempLeaderId(e.target.value)}><option value="">Selecione o Líder...</option>{leaders.map(l => <option key={l.id} value={l.name}>{l.name}</option>)}</select></div>
                    <div><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Prazo Limite (Deadline)</label><input type="date" className="w-full border-2 border-slate-100 p-4 rounded-2xl bg-slate-50 font-bold outline-none" value={tempDeadline} onChange={e => setTempDeadline(e.target.value)}/></div>
                    <div className="flex gap-4 mt-4">
                        <button onClick={() => setShowAuthModal(false)} className="flex-1 px-4 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-400 hover:text-slate-600 border border-slate-100">Fechar</button>
                        <button onClick={saveAuthorization} className="flex-[2] bg-blue-600 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest shadow-lg shadow-blue-600/20 active:scale-95 transition-all">Salvar & Sincronizar</button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* MODAL: EXECUÇÃO */}
      {showExecModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg p-10 relative overflow-hidden">
                <button onClick={() => setShowExecModal(false)} className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-900 transition-colors"><X size={24}/></button>
                <h3 className="font-black text-xl mb-8 tracking-tighter uppercase text-slate-900">Registrar Tratamento</h3>
                <div className="space-y-6">
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Número da Ordem de Serviço (OS) *</label>
                        <input 
                            type="text" 
                            className="w-full border-2 border-slate-100 p-4 rounded-2xl bg-slate-50 font-bold outline-none focus:bg-white focus:border-orange-500 transition-all" 
                            placeholder="Ex: OS-2025-001" 
                            value={tempOSNumber} 
                            onChange={e => setTempOSNumber(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Descrição Técnica do Serviço *</label>
                        <textarea rows={6} className="w-full border-2 border-slate-100 p-5 rounded-[2rem] bg-slate-50 font-medium outline-none resize-none focus:bg-white focus:border-orange-500 transition-all" placeholder="Descreva tecnicamente o serviço realizado para o histórico..." value={tempTreatment} onChange={e => setTempTreatment(e.target.value)}/>
                    </div>
                    <div className="flex gap-4 mt-2">
                        <button onClick={() => setShowExecModal(false)} className="flex-1 px-4 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-400 hover:text-slate-600 border border-slate-100">Fechar</button>
                        <button onClick={saveExecution} className="flex-[2] bg-orange-600 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest shadow-lg shadow-orange-600/20 active:scale-95 transition-all">Confirmar Resultado</button>
                    </div>
                </div>
            </div>
        </div>
      )}

       {/* MODAL: VALIDAÇÃO TÉCNICA */}
       {showValidationModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-4">
            <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-sm p-10 text-center relative overflow-hidden">
                <div className={`w-20 h-20 mx-auto rounded-3xl flex items-center justify-center mb-6 shadow-xl ${validationAction === 'APPROVE' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                    {validationAction === 'APPROVE' ? <ShieldCheck size={40} /> : <RotateCcw size={40} />}
                </div>
                <h3 className="font-black text-2xl mb-2 tracking-tighter text-slate-900">{validationAction === 'APPROVE' ? 'Validar Ciclo' : 'Reprovar Serviço'}</h3>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-8 px-4">{validationAction === 'APPROVE' ? 'Confirma que a anomalia foi devidamente tratada conforme normas?' : 'Descreva a inconsistência encontrada no reparo.'}</p>
                
                {validationAction === 'REJECT' && (<textarea rows={3} className="w-full border-2 border-slate-100 p-4 rounded-2xl mb-6 bg-slate-50 font-medium outline-none" placeholder="Motivo da reprovação..." value={rejectionReason} onChange={e => setRejectionReason(e.target.value)}/>)}
                
                <div className="space-y-3">
                    <button onClick={confirmValidation} className={`w-full font-black py-4 rounded-2xl text-xs uppercase tracking-widest text-white shadow-xl transition-all active:scale-95 ${validationAction === 'APPROVE' ? 'bg-emerald-600 shadow-emerald-600/20' : 'bg-red-600 shadow-red-600/20'}`}>Confirmar Resultado</button>
                    <button onClick={() => setShowValidationModal(false)} className="w-full font-black py-4 rounded-2xl text-xs uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-colors">Fechar Aba</button>
                </div>
            </div>
        </div>
      )}

      {/* MODAL: NÃO PERTINENTE */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm p-10 relative">
                <button onClick={() => setShowCancelModal(false)} className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-900 transition-colors"><X size={24}/></button>
                <div className="flex items-center gap-3 mb-6 text-slate-900">
                    <div className="p-3 bg-slate-100 rounded-2xl"><Ban size={24}/></div>
                    <h3 className="font-black text-xl tracking-tighter uppercase">Justificativa</h3>
                </div>
                <textarea rows={4} className="w-full border-2 border-slate-100 p-4 rounded-2xl bg-slate-50 font-medium outline-none mb-6" placeholder="Por que esta anomalia não é pertinente para manutenção?" value={cancelReason} onChange={e => setCancelReason(e.target.value)}/>
                <div className="flex gap-4">
                    <button onClick={() => setShowCancelModal(false)} className="flex-1 px-4 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-400 hover:text-slate-600 border border-slate-100">Fechar</button>
                    <button onClick={confirmCancellation} className="flex-[2] bg-slate-900 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest active:scale-95 transition-all shadow-xl shadow-slate-900/20">Confirmar</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default AnomalyDetail;
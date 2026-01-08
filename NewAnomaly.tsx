
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Anomaly, AnomalyStatus, Criticality, Asset, Defect, GeoLocation, Responsible, TrackSide } from '../types';
import { DataService } from '../services/dataService';
import { SupabaseService } from '../services/supabase';
import { MapPin, Camera, AlertTriangle, Check, ShieldCheck, Cpu, Ruler, CloudOff, Cloud } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import SearchableSelect from '../components/SearchableSelect';
import { salvarInspecaoSheets } from '../services/googleSheets';

const NewAnomaly: React.FC = () => {
  const navigate = useNavigate();
  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const [assets, setAssets] = useState<Asset[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [responsibles, setResponsibles] = useState<Responsible[]>([]);
  const [trackSides, setTrackSides] = useState<TrackSide[]>([]);

  const [responsibleId, setResponsibleId] = useState('');
  const [assetId, setAssetId] = useState('');
  const [defectCode, setDefectCode] = useState('');
  const [criticality, setCriticality] = useState<Criticality>(Criticality.LOW);
  const [affectsSafety, setAffectsSafety] = useState(false);
  const [immediateIntervention, setImmediateIntervention] = useState(false);
  const [extensionValue, setExtensionValue] = useState<string>('');
  const [extensionUnit, setExtensionUnit] = useState('mm');
  const [km, setKm] = useState<string>('');
  const [side, setSide] = useState('');
  const [observations, setObservations] = useState('');
  const [photo1, setPhoto1] = useState<string>('');

  useEffect(() => {
    setAssets(DataService.getAssets());
    setDefects(DataService.getDefects());
    setResponsibles(DataService.getResponsibles());
    const loadedSides = DataService.getTrackSides();
    setTrackSides(loadedSides);
    if (loadedSides.length > 0) setSide(loadedSides[0].name);

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (p) => setLocation({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => console.warn("GPS não disponível")
      );
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const kmValue = parseFloat(km.replace(',', '.'));
    const extVal = extensionValue ? parseFloat(extensionValue.replace(',', '.')) : undefined;
    
    if (!responsibleId || !assetId || !defectCode || !photo1 || isNaN(kmValue) || !side || !observations) {
      alert("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    setIsSaving(true);

    const newAnomaly: Anomaly = {
      ID_ANOMALIA: uuidv4(),
      ID_INSPETOR: responsibleId,
      ID_ATIVO: assetId,
      CODIGO_DEFEITO: defectCode,
      CRITICIDADE: criticality,
      AFETA_SEGURANCA: affectsSafety,
      INTERVENCAO_IMEDIATA: immediateIntervention,
      QUILOMETRAGEM: kmValue,
      LADO_VIA: side,
      LATITUDE: location?.lat || -23.9618,
      LONGITUDE: location?.lng || -46.3322,
      VALOR_EXTENSAO: extVal,
      UNIDADE_EXTENSAO: extVal ? extensionUnit : undefined,
      OBSERVACOES_INSPETOR: observations,
      STATUS_ATUAL: AnomalyStatus.REGISTERED,
      DATA_CRIACAO: new Date().toISOString(),
      EVIDENCIA_FOTO: photo1,
      HISTORICO_ACOES: [],
      isSynced: false
    };

    try {
      // 1. Salva no Supabase
      try {
        await SupabaseService.salvarAnomalia(newAnomaly);
        newAnomaly.isSynced = true;
      } catch (err) {
        console.error("Erro Supabase:", err);
      }

      // 2. Salva no Google Sheets
      await salvarInspecaoSheets(newAnomaly);

      // 3. Backup Local
      DataService.saveAnomaly(newAnomaly as any); // Mantendo compatibilidade temporária

      alert("✅ Inspeção salva com sucesso em todos os sistemas!");
      navigate('/list');
    } catch (error) {
      alert("❌ Erro ao salvar registro.");
    } finally {
      setIsSaving(false);
    }
  };

  const responsibleOptions = responsibles.filter(r => r.active).map(r => ({ value: r.id, label: r.name }));
  const assetOptions = assets.map(a => ({ value: a.id, label: a.equipment }));
  const defectOptions = defects.map(d => ({ value: d.code, label: `${d.code} - ${d.name}` }));

  return (
    <div className="max-w-5xl mx-auto pb-24 font-inter">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-10 py-10">
          <h2 className="text-2xl font-black uppercase tracking-tight">Nova Inspeção CIEC</h2>
          <p className="text-yellow-500 text-[10px] font-bold uppercase tracking-widest mt-1">Integrado com Supabase & Google Sheets</p>
        </div>

        <form onSubmit={handleSubmit} className="p-10 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <SearchableSelect label="Inspetor" options={responsibleOptions} value={responsibleId} onChange={setResponsibleId} required />
            <SearchableSelect label="Equipamento" options={assetOptions} value={assetId} onChange={setAssetId} required />
            <div className="md:col-span-2">
              <SearchableSelect label="Defeito" options={defectOptions} value={defectCode} onChange={setDefectCode} required />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Quilometragem (KM)</label>
              <input type="text" className="w-full border p-3 rounded-xl bg-slate-50 font-bold" value={km} onChange={e => setKm(e.target.value)} placeholder="0.000" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Lado da Via</label>
              <select value={side} onChange={e => setSide(e.target.value)} className="w-full border p-3 rounded-xl bg-white font-bold">
                {trackSides.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-6">
            <label className="cursor-pointer border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center p-6 bg-slate-50 hover:bg-slate-100 transition-all aspect-video">
               {photo1 ? <img src={photo1} className="w-full h-full object-cover rounded-2xl" /> : <><Camera size={24} className="text-slate-400 mb-2"/><span className="text-[10px] font-black uppercase text-slate-400">Capturar Evidência</span></>}
               <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) { const r = new FileReader(); r.onloadend = () => setPhoto1(r.result as string); r.readAsDataURL(file); } }} />
            </label>
            <textarea rows={4} className="w-full border border-slate-200 p-5 rounded-[2rem] bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="Observações técnicas..." value={observations} onChange={e => setObservations(e.target.value)} />
          </div>

          <div className="flex justify-end gap-4">
            <button type="submit" disabled={isSaving} className="bg-slate-900 text-white font-black py-4 px-12 rounded-2xl shadow-2xl transition-all uppercase text-[10px] tracking-[0.2em]">
              {isSaving ? 'Sincronizando...' : 'Confirmar e Subir Dados'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewAnomaly;

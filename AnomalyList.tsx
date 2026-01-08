
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DataService } from '../services/dataService';
import { SupabaseService } from '../services/supabase';
import { Anomaly, AnomalyStatus, Asset } from '../types';
import { Search, Eye, TrainFront, MapPin, Cloud, CloudOff } from 'lucide-react';

const AnomalyList: React.FC = () => {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Tenta buscar do Supabase primeiro
      const sbData = await SupabaseService.buscarAnomalias();
      setAnomalies(sbData as any);
    } catch (err) {
      // Fallback para local se offline
      setAnomalies(DataService.getAnomalies() as any);
    }
    setAssets(DataService.getAssets());
  };

  const assetsMap = React.useMemo(() => {
    const map: Record<string, Asset> = {};
    assets.forEach(a => map[a.id] = a);
    return map;
  }, [assets]);

  const filtered = anomalies.filter(a => 
    a.ID_ANOMALIA?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.CODIGO_DEFEITO?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-slate-900 uppercase">Monitoramento de Malha</h1>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Filtrar por ID ou Defeito..." 
            className="w-full pl-10 pr-4 py-2 border rounded-xl text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-widest">
            <tr>
              <th className="px-6 py-4">ID / Data</th>
              <th className="px-6 py-4">Equipamento</th>
              <th className="px-6 py-4">Pátio</th>
              <th className="px-6 py-4">KM</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-center">Sync</th>
              <th className="px-6 py-4 text-center">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {filtered.map((a) => (
              <tr key={a.ID_ANOMALIA} className="hover:bg-slate-50">
                <td className="px-6 py-4">
                  <p className="font-bold">#{a.ID_ANOMALIA.slice(0, 8)}</p>
                  <p className="text-[10px] text-slate-400">{new Date(a.DATA_CRIACAO).toLocaleDateString()}</p>
                </td>
                <td className="px-6 py-4 font-bold text-slate-700">
                  <div className="flex items-center gap-2"><TrainFront size={14}/> {assetsMap[a.ID_ATIVO]?.equipment || 'N/A'}</div>
                </td>
                <td className="px-6 py-4 font-black text-blue-600 uppercase">
                   {assetsMap[a.ID_ATIVO]?.yard || '-'}
                </td>
                <td className="px-6 py-4 font-mono font-bold">{a.QUILOMETRAGEM}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 rounded-full text-[10px] font-black bg-slate-100 uppercase">{a.STATUS_ATUAL}</span>
                </td>
                <td className="px-6 py-4 text-center">
                  {a.isSynced ? <Cloud size={16} className="text-emerald-500 mx-auto"/> : <CloudOff size={16} className="text-slate-300 mx-auto"/>}
                </td>
                <td className="px-6 py-4 text-center">
                  <Link to={`/detail/${a.ID_ANOMALIA}`} className="text-blue-600 font-bold text-xs uppercase hover:underline">Detalhes</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AnomalyList;

import React, { useState } from 'react';
import { DataService } from '../services/dataService';
import { Anomaly, Criticality } from '../types';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
// Fix: Added MapPin to the list of icons imported from lucide-react
import { Navigation, Eye, MapPin } from 'lucide-react';

const MapAnomalies: React.FC = () => {
  // Load data synchronously
  const [anomalies] = useState<Anomaly[]>(() => DataService.getAnomalies());

  const getColor = (crit: Criticality) => {
    switch (crit) {
      case Criticality.HIGH: return '#ef4444';
      case Criticality.MEDIUM: return '#eab308';
      case Criticality.LOW: return '#22c55e';
      default: return '#3b82f6';
    }
  };

  const openInGPS = (lat: number, lng: number) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    window.open(url, '_blank');
  };

  // Coordenadas centrais da região de Santos / Guarujá (Porto e Ferrovia)
  const santosGuarujaCenter: [number, number] = [-23.9618, -46.3322];

  return (
    <div className="h-[calc(100vh-150px)] rounded-[2.5rem] overflow-hidden border border-slate-200 shadow-2xl relative">
        <MapContainer 
            center={santosGuarujaCenter} 
            zoom={13} 
            style={{ height: '100%', width: '100%' }}
        >
        <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {anomalies.map(a => (
            <CircleMarker 
                // Fix: Using ID_ANOMALIA instead of id
                key={a.ID_ANOMALIA} 
                // Fix: Using LATITUDE and LONGITUDE instead of location.lat/lng
                center={[a.LATITUDE, a.LONGITUDE]}
                radius={12}
                // Fix: Using CRITICIDADE instead of criticality
                fillColor={getColor(a.CRITICIDADE)}
                color="#fff"
                weight={3}
                fillOpacity={0.9}
            >
                <Popup className="custom-popup">
                    <div className="p-2 min-w-[180px] font-inter">
                        <div className="flex items-center gap-2 mb-2 border-b border-slate-100 pb-2">
                           {/* Fix: Using CRITICIDADE and CODIGO_DEFEITO instead of criticality and defectCode */}
                           <div className={`w-2 h-2 rounded-full`} style={{backgroundColor: getColor(a.CRITICIDADE)}}></div>
                           <strong className="text-slate-900 uppercase text-xs">Anomalia {a.CODIGO_DEFEITO}</strong>
                        </div>
                        
                        <div className="space-y-1 mb-4 text-[10px] font-bold text-slate-500 uppercase">
                           {/* Fix: Using QUILOMETRAGEM, LADO_VIA and OBSERVACOES_INSPETOR */}
                           <p className="flex items-center gap-1.5"><MapPin size={10}/> KM {a.QUILOMETRAGEM} - Lado {a.LADO_VIA}</p>
                           <p className="text-slate-400 italic font-medium">"{a.OBSERVACOES_INSPETOR.slice(0, 40)}{a.OBSERVACOES_INSPETOR.length > 40 ? '...' : ''}"</p>
                        </div>

                        <div className="flex flex-col gap-2">
                             <button 
                                // Fix: Using LATITUDE and LONGITUDE
                                onClick={() => openInGPS(a.LATITUDE, a.LONGITUDE)}
                                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-lg shadow-blue-600/20 active:scale-95 transition-all"
                             >
                                <Navigation size={12}/> Ir para o Local
                             </button>
                             <Link 
                                // Fix: Using ID_ANOMALIA instead of id
                                to={`/detail/${a.ID_ANOMALIA}`} 
                                className="w-full flex items-center justify-center gap-2 bg-slate-100 text-slate-700 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-slate-200 transition-all"
                             >
                                <Eye size={12}/> Ver Detalhes
                             </Link>
                        </div>
                    </div>
                </Popup>
            </CircleMarker>
        ))}
        </MapContainer>
        
        {/* Legend Overlay */}
        <div className="absolute bottom-6 left-6 bg-white/90 backdrop-blur-md p-5 rounded-[2rem] shadow-2xl z-[1000] border border-white/20">
            <h4 className="font-black text-[10px] uppercase tracking-[0.2em] text-slate-400 mb-4">Severidade Malha</h4>
            <div className="space-y-3">
                <div className="flex items-center gap-3">
                    <span className="w-3 h-3 rounded-full bg-red-500 shadow-lg shadow-red-500/40"></span> 
                    <span className="text-xs font-bold text-slate-700">Alta Críticidade</span>
                </div>
                <div className="flex items-center gap-3">
                    <span className="w-3 h-3 rounded-full bg-yellow-500 shadow-lg shadow-yellow-500/40"></span> 
                    <span className="text-xs font-bold text-slate-700">Média Intensidade</span>
                </div>
                <div className="flex items-center gap-3">
                    <span className="w-3 h-3 rounded-full bg-green-500 shadow-lg shadow-green-500/40"></span> 
                    <span className="text-xs font-bold text-slate-700">Manutenção Preventiva</span>
                </div>
            </div>
        </div>
    </div>
  );
};

export default MapAnomalies;
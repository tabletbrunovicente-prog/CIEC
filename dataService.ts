import { Anomaly, Asset, Defect, Responsible, TrackSide, User, UserRole, UserStatus, AnomalyStatus, Criticality } from "../types";
import { MOCK_ASSETS, DEFECT_DB, MOCK_RESPONSIBLES, DEFAULT_TRACK_SIDES } from "../constants";
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'ferrovia_anomalies';
const ASSETS_KEY = 'ferrovia_assets';
const DEFECTS_KEY = 'ferrovia_defects';
const RESPONSIBLES_KEY = 'ferrovia_responsibles';
const SIDES_KEY = 'ferrovia_sides';
const USERS_KEY = 'ferrovia_users';

export const DataService = {
  // --- USERS (AUTH) ---
  getUsers: (): User[] => {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveUser: (user: User) => {
    const current = DataService.getUsers();
    // Fix: Using ID_USUARIO instead of id
    const index = current.findIndex(u => u.ID_USUARIO === user.ID_USUARIO);
    if (index >= 0) {
      current[index] = user;
    } else {
      current.push(user);
    }
    localStorage.setItem(USERS_KEY, JSON.stringify(current));
  },

  seedRootUser: () => {
    const users = DataService.getUsers();
    // Fix: Using EMAIL instead of email
    const hasAdmin = users.some(u => u.EMAIL === 'admin@ferrovia.com');
    
    if (!hasAdmin) {
      // Fix: Object literal must match User interface in types.ts
      const rootUser: User = {
        ID_USUARIO: 'ROOT-USER',
        NOME_COMPLETO: 'Administrador PCM',
        EMAIL: 'admin@ferrovia.com',
        SENHA_HASH: '123456', 
        PERFIL_ACESSO: UserRole.PCM,
        STATUS_CONTA: UserStatus.ACTIVE,
        DATA_CADASTRO: new Date().toISOString()
      };
      DataService.saveUser(rootUser);
    }
  },

  getUserByEmail: (email: string): User | undefined => {
    const users = DataService.getUsers();
    // Fix: Using EMAIL instead of email
    return users.find(u => u.EMAIL === email);
  },

  // --- ANOMALIES ---
  getAnomalies: (): Anomaly[] => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveAnomaly: (anomaly: Anomaly) => {
    const current = DataService.getAnomalies();
    // Fix: Using ID_ANOMALIA instead of id
    const index = current.findIndex(a => a.ID_ANOMALIA === anomaly.ID_ANOMALIA);
    if (index >= 0) {
      current[index] = anomaly;
    } else {
      current.push(anomaly);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  },

  getAnomalyById: (id: string): Anomaly | undefined => {
    const all = DataService.getAnomalies();
    // Fix: Using ID_ANOMALIA instead of id
    return all.find(a => a.ID_ANOMALIA === id);
  },

  getPendingAnomalies: (): Anomaly[] => {
    return DataService.getAnomalies().filter(a => !a.isSynced);
  },

  clearAllAnomalies: () => {
    localStorage.removeItem(STORAGE_KEY);
  },

  // --- ASSETS ---
  getAssets: (): Asset[] => {
    const data = localStorage.getItem(ASSETS_KEY);
    return data ? JSON.parse(data) : MOCK_ASSETS;
  },

  saveAsset: (asset: Asset) => {
    const current = DataService.getAssets();
    const index = current.findIndex(a => a.id === asset.id);
    if (index >= 0) {
      current[index] = asset;
    } else {
      current.push(asset);
    }
    localStorage.setItem(ASSETS_KEY, JSON.stringify(current));
  },

  deleteAsset: (id: string) => {
    const current = DataService.getAssets();
    const updated = current.filter(a => a.id !== id);
    localStorage.setItem(ASSETS_KEY, JSON.stringify(updated));
  },

  resetAssets: () => {
    localStorage.setItem(ASSETS_KEY, JSON.stringify(MOCK_ASSETS));
  },

  // --- DEFECTS ---
  getDefects: (): Defect[] => {
    const data = localStorage.getItem(DEFECTS_KEY);
    return data ? JSON.parse(data) : DEFECT_DB;
  },

  saveDefect: (defect: Defect) => {
    const current = DataService.getDefects();
    const index = current.findIndex(d => d.code === defect.code);
    if (index >= 0) {
      current[index] = defect;
    } else {
      current.push(defect);
    }
    localStorage.setItem(DEFECTS_KEY, JSON.stringify(current));
  },

  // Fix: Added deleteDefect method to resolve missing property error in Settings.tsx
  deleteDefect: (code: string) => {
    const current = DataService.getDefects();
    const updated = current.filter(d => d.code !== code);
    localStorage.setItem(DEFECTS_KEY, JSON.stringify(updated));
  },

  resetDefects: () => {
    localStorage.setItem(DEFECTS_KEY, JSON.stringify(DEFECT_DB));
  },

  // --- RESPONSIBLES ---
  getResponsibles: (): Responsible[] => {
    const data = localStorage.getItem(RESPONSIBLES_KEY);
    return data ? JSON.parse(data) : MOCK_RESPONSIBLES;
  },

  saveResponsible: (responsible: Responsible) => {
    const current = DataService.getResponsibles();
    const index = current.findIndex(r => r.id === responsible.id);
    if (index >= 0) {
      current[index] = responsible;
    } else {
      current.push(responsible);
    }
    localStorage.setItem(RESPONSIBLES_KEY, JSON.stringify(current));
  },

  // Fix: Added deleteResponsible method to resolve missing property error in Settings.tsx
  deleteResponsible: (id: string) => {
    const current = DataService.getResponsibles();
    const updated = current.filter(r => r.id !== id);
    localStorage.setItem(RESPONSIBLES_KEY, JSON.stringify(updated));
  },

  // --- TRACK SIDES ---
  getTrackSides: (): TrackSide[] => {
    const data = localStorage.getItem(SIDES_KEY);
    return data ? JSON.parse(data) : DEFAULT_TRACK_SIDES;
  },

  // --- EXPORTS / IMPORTS ---
  exportToJSON: () => {
    const data = DataService.getAnomalies();
    if (data.length === 0) return;
    const jsonContent = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ciec_export_${new Date().getTime()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  exportToCSV: () => {
    const data = DataService.getAnomalies();
    if (data.length === 0) return;

    const headers = ["id","data_criacao","inspetor","ativo","defeito","criticidade","km","lado_via","latitude","longitude","status_atual","sincronizado"].join(',');
    // Fix: Map properties using correct uppercase names from Anomaly interface
    const rows = data.map(a => [
      a.ID_ANOMALIA,
      a.DATA_CRIACAO,
      a.ID_INSPETOR,
      a.ID_ATIVO,
      a.CODIGO_DEFEITO,
      a.CRITICIDADE,
      a.QUILOMETRAGEM,
      a.LADO_VIA,
      a.LATITUDE,
      a.LONGITUDE,
      a.STATUS_ATUAL,
      a.isSynced ? "SIM" : "NÃO"
    ].join(','));
    
    const csvContent = [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ciec_export_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
  },

  importFromCSV: (csvString: string) => {
    const lines = csvString.split('\n');
    if (lines.length < 2) return [];
    
    const newAnomalies: Anomaly[] = [];
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const cols = line.split(',');
        if (cols.length < 8) continue;

        // Fix: Use correct uppercase properties for Anomaly object creation
        const anomaly: Anomaly = {
            ID_ANOMALIA: cols[0] || uuidv4(),
            DATA_CRIACAO: cols[1] || new Date().toISOString(),
            ID_INSPETOR: cols[2] || 'Importado',
            ID_ATIVO: cols[3] || '',
            CODIGO_DEFEITO: cols[4] || '',
            CRITICIDADE: (cols[5] as Criticality) || Criticality.LOW,
            QUILOMETRAGEM: parseFloat(cols[6]) || 0,
            LADO_VIA: cols[7] || 'Único',
            LATITUDE: parseFloat(cols[8]) || -23.96,
            LONGITUDE: parseFloat(cols[9]) || -46.33,
            STATUS_ATUAL: (cols[10] as AnomalyStatus) || AnomalyStatus.REGISTERED,
            AFETA_SEGURANCA: false,
            INTERVENCAO_IMEDIATA: false,
            OBSERVACOES_INSPETOR: 'Registro importado via CSV',
            HISTORICO_ACOES: [],
            EVIDENCIA_FOTO: '',
            isSynced: cols[11] === "SIM"
        };
        newAnomalies.push(anomaly);
    }
    
    newAnomalies.forEach(a => DataService.saveAnomaly(a));
    return newAnomalies;
  }
};
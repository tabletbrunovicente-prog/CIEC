
export enum Criticality {
  LOW = 'Baixa',
  MEDIUM = 'Média',
  HIGH = 'Alta',
}

export enum AnomalyStatus {
  REGISTERED = 'Registrada',
  VIEWED = 'Visualizada',
  IN_PROGRESS = 'Em Tratamento',
  TREATED = 'Tratada',
  CLOSED = 'Encerrada',
  NOT_PERTINENT = 'Não Pertinente',
}

export enum UserRole {
  PCM = 'PCM',
  LIDER = 'LIDER',
  RONDA = 'RONDA',
}

export enum UserStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  BLOCKED = 'BLOCKED',
}

export interface User {
  ID_USUARIO: string;
  NOME_COMPLETO: string;
  EMAIL: string;
  SENHA_HASH?: string;
  PERFIL_ACESSO: UserRole;
  STATUS_CONTA: UserStatus;
  DATA_CADASTRO: string;
}

export interface Responsible {
  id: string;
  name: string;
  role: 'Inspetor' | 'Líder' | 'Manutenção';
  active: boolean;
}

export interface TrackSide {
  id: string;
  name: string;
}

export interface Asset {
  id: string;
  sub: string;
  equipment: string;
  yard: string;
  leader: string;
  coordinator: string;
}

export interface Defect {
  code: string;
  name: string;
  assetType: string; 
}

export interface GeoLocation {
  lat: number;
  lng: number;
}

export interface HistoryEntry {
  id: string;
  date: string;
  action: string; 
  description: string; 
  type: 'REGISTER' | 'AUTHORIZE' | 'EXECUTE' | 'REJECT' | 'APPROVE' | 'CANCEL';
  user?: string; 
}

export interface Anomaly {
  ID_ANOMALIA: string;
  DATA_CRIACAO: string;
  ID_INSPETOR: string;
  ID_ATIVO: string;
  CODIGO_DEFEITO: string;
  CRITICIDADE: Criticality;
  AFETA_SEGURANCA: boolean;
  INTERVENCAO_IMEDIATA: boolean;
  QUILOMETRAGEM: number;
  LADO_VIA: string;
  LATITUDE: number;
  LONGITUDE: number;
  VALOR_EXTENSAO?: number;
  UNIDADE_EXTENSAO?: string;
  OBSERVACOES_INSPETOR: string;
  STATUS_ATUAL: AnomalyStatus;
  LIDER_EXECUCAO?: string;
  PRAZO_LIMITE?: string;
  NUMERO_OS?: string;
  DESCRICAO_TRATAMENTO?: string;
  DATA_ENCERRAMENTO?: string;
  EVIDENCIA_FOTO: string;
  HISTORICO_ACOES: HistoryEntry[];
  isSynced: boolean;
}

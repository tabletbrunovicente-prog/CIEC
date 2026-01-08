
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.1';
import { Anomaly } from '../types';

// Substitua pelas suas credenciais reais do projeto Supabase
const SUPABASE_URL = 'https://seu-projeto.supabase.co';
const SUPABASE_KEY = 'sua-anon-key';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export const SupabaseService = {
  async salvarAnomalia(anomalia: Anomaly) {
    const { data, error } = await supabase
      .from('ANOMALIAS')
      .upsert({
        ID_ANOMALIA: anomalia.ID_ANOMALIA,
        DATA_CRIACAO: anomalia.DATA_CRIACAO,
        ID_INSPETOR: anomalia.ID_INSPETOR,
        ID_ATIVO: anomalia.ID_ATIVO,
        CODIGO_DEFEITO: anomalia.CODIGO_DEFEITO,
        CRITICIDADE: anomalia.CRITICIDADE,
        AFETA_SEGURANCA: anomalia.AFETA_SEGURANCA,
        INTERVENCAO_IMEDIATA: anomalia.INTERVENCAO_IMEDIATA,
        QUILOMETRAGEM: anomalia.QUILOMETRAGEM,
        LADO_VIA: anomalia.LADO_VIA,
        LATITUDE: anomalia.LATITUDE,
        LONGITUDE: anomalia.LONGITUDE,
        VALOR_EXTENSAO: anomalia.VALOR_EXTENSAO,
        UNIDADE_EXTENSAO: anomalia.UNIDADE_EXTENSAO,
        OBSERVACOES_INSPETOR: anomalia.OBSERVACOES_INSPETOR,
        STATUS_ATUAL: anomalia.STATUS_ATUAL,
        LIDER_EXECUCAO: anomalia.LIDER_EXECUCAO,
        PRAZO_LIMITE: anomalia.PRAZO_LIMITE,
        NUMERO_OS: anomalia.NUMERO_OS,
        DESCRICAO_TRATAMENTO: anomalia.DESCRICAO_TRATAMENTO,
        DATA_ENCERRAMENTO: anomalia.DATA_ENCERRAMENTO,
        EVIDENCIA_FOTO: anomalia.EVIDENCIA_FOTO,
        HISTORICO_ACOES: anomalia.HISTORICO_ACOES
      });

    if (error) throw error;
    return data;
  },

  async buscarAnomalias() {
    const { data, error } = await supabase
      .from('ANOMALIAS')
      .select('*')
      .order('DATA_CRIACAO', { ascending: false });

    if (error) throw error;
    return data;
  }
};

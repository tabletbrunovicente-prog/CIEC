
/**
 * SERVIÇO DE INTEGRAÇÃO GOOGLE SHEETS (CIEC)
 * Envia o conjunto de dados padronizado para o Google Apps Script.
 */
export async function salvarInspecaoSheets(dados: any) {
  try {
    const payload = {
      ID_ANOMALIA: dados.ID_ANOMALIA,
      DATA_CRIACAO: dados.DATA_CRIACAO,
      ID_INSPETOR: dados.ID_INSPETOR,
      ID_ATIVO: dados.ID_ATIVO,
      CODIGO_DEFEITO: dados.CODIGO_DEFEITO,
      CRITICIDADE: dados.CRITICIDADE,
      AFETA_SEGURANCA: dados.AFETA_SEGURANCA ? 'SIM' : 'NÃO',
      INTERVENCAO_IMEDIATA: dados.INTERVENCAO_IMEDIATA ? 'SIM' : 'NÃO',
      QUILOMETRAGEM: dados.QUILOMETRAGEM,
      LADO_VIA: dados.LADO_VIA,
      LATITUDE: dados.LATITUDE,
      LONGITUDE: dados.LONGITUDE,
      VALOR_EXTENSAO: dados.VALOR_EXTENSAO || '',
      UNIDADE_EXTENSAO: dados.UNIDADE_EXTENSAO || '',
      OBSERVACOES_INSPETOR: dados.OBSERVACOES_INSPETOR,
      STATUS_ATUAL: dados.STATUS_ATUAL,
      LIDER_EXECUCAO: dados.LIDER_EXECUCAO || 'N/A',
      PRAZO_LIMITE: dados.PRAZO_LIMITE || 'N/A',
      NUMERO_OS: dados.NUMERO_OS || 'N/A',
      DESCRICAO_TRATAMENTO: dados.DESCRICAO_TRATAMENTO || 'N/A',
      DATA_ENCERRAMENTO: dados.DATA_ENCERRAMENTO || 'N/A',
      EVIDENCIA_FOTO: dados.EVIDENCIA_FOTO,
      HISTORICO_ACOES: JSON.stringify(dados.HISTORICO_ACOES)
    };

    const response = await fetch(
      'https://script.google.com/macros/s/AKfycbyDguwbvrthU08aaCFg23a_Y2NMmrYj0SKzbrIGi5CLp-zr7SfH5__aaz7hZNhLRzPn/exec',
      {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      }
    );

    return response.ok;
  } catch (error) {
    console.error('Erro na sincronização Google Sheets:', error);
    throw error;
  }
}

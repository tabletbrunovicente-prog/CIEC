import { DataService } from "./dataService";
import { salvarInspecaoSheets } from "./googleSheets";

let isSyncing = false;

export const SyncService = {
  /**
   * Tenta sincronizar todas as anomalias pendentes.
   */
  async syncPending() {
    if (isSyncing || !navigator.onLine) return;
    
    const pending = DataService.getPendingAnomalies();
    if (pending.length === 0) return;

    isSyncing = true;
    console.log(`[SyncService] Iniciando sincronização de ${pending.length} registros...`);

    for (const anomaly of pending) {
      try {
        const success = await salvarInspecaoSheets(anomaly);
        if (success) {
          const updated = { ...anomaly, isSynced: true, lastSyncAttempt: new Date().toISOString() };
          DataService.saveAnomaly(updated);
          // Fix: Using ID_ANOMALIA instead of id
          console.log(`[SyncService] Sincronizado: ${anomaly.ID_ANOMALIA}`);
        }
      } catch (error) {
        // Fix: Using ID_ANOMALIA instead of id
        console.error(`[SyncService] Erro ao sincronizar ${anomaly.ID_ANOMALIA}:`, error);
        // Em caso de erro, atualiza a tentativa mas mantém isSynced como false
        const failed = { ...anomaly, lastSyncAttempt: new Date().toISOString() };
        DataService.saveAnomaly(failed);
      }
    }

    isSyncing = false;
    console.log(`[SyncService] Processo de sincronização finalizado.`);
  },

  /**
   * Inicializa ouvintes de eventos de rede
   */
  init() {
    window.addEventListener('online', () => {
      console.log('[SyncService] Rede restaurada. Disparando sincronização...');
      this.syncPending();
    });

    // Tenta sincronizar a cada 5 minutos por precaução
    setInterval(() => this.syncPending(), 5 * 60 * 1000);

    // Primeira tentativa ao carregar o app
    this.syncPending();
  }
};
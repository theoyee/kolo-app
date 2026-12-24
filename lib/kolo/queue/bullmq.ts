export interface JobPayloadMap {
  'send_receipt_notification': {
    businessId: string;
    saleId: string;
    saleNumber: string;
    customerPhone?: string;
    customerEmail?: string;
    amountKobo: number;
  };
  'check_low_stock_alert': {
    businessId: string;
    productId: string;
    productName: string;
    currentStock: number;
    threshold: number;
  };
  'log_audit_event': {
    businessId?: string;
    userId?: string;
    action: string;
    entity: string;
    entityId?: string;
    details?: unknown;
    ipAddress?: string;
  };
}

// In-memory job dispatcher (Redis/BullMQ disabled in environments without Redis)
export class NotificationQueue {
  async add<K extends keyof JobPayloadMap>(name: K, data: JobPayloadMap[K]): Promise<void> {
    setImmediate(async () => {
      try {
        await this.processJob(name, data);
      } catch (err) {
        console.error(`[Queue-Fallback] Failed to process in-memory job ${name}:`, err);
      }
    });
  }

  private async processJob(name: string, data: any): Promise<void> {
    switch (name) {
      case 'send_receipt_notification':
        console.log(`[Queue Worker] Dispatched SMS/Receipt for Sale ${data.saleNumber} to ${data.customerPhone || 'Customer'}`);
        break;
      case 'check_low_stock_alert':
        console.warn(`[Queue Worker] Low stock alert: "${data.productName}" is down to ${data.currentStock}`);
        break;
      case 'log_audit_event':
        break;
      default:
        console.log(`[Queue Worker] Processed job ${name}`);
    }
  }

  async close(): Promise<void> {
    // No external connections to close
  }
}

export const notificationQueue = new NotificationQueue();

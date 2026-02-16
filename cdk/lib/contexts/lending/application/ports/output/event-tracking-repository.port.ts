// Output Port: Interface para trackear eventos procesados (Idempotencia)
// Permite evitar procesamiento duplicado de eventos

export interface ProcessedEvent {
    eventId: string;       // ID único del evento (de EventBridge)
    consumerName: string;  // Nombre del consumer (ej: "lending.on-book-added")
    processedAt: string;   // Timestamp ISO cuando se procesó
}

export interface EventTrackingRepositoryPort {
    markAsProcessed(eventId: string, consumerName: string): Promise<void>;
    isAlreadyProcessed(eventId: string, consumerName: string): Promise<boolean>;
}

// Input Port: Procesar evento BookAdded de Catalog context
// Este es un Consumer (event handler)

export interface ProcessBookAddedEventCommand {
    eventId: string;
    eventType: string;
    timestamp: string;
    isbn: string;
    title: string;
    author: string;
    availableCopies: number;
}

export interface ProcessBookAddedEventPort {
    execute(command: ProcessBookAddedEventCommand): Promise<void>;
}
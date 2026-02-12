// Base type para todos los eventos de dominio
export interface DomainEvent {
    readonly eventType: string;
    readonly timestamp: string;
    readonly data: any;
}

export interface BookAddedEvent extends DomainEvent {
    readonly eventType: 'BookAdded';
    readonly timestamp: string; // ISO date string
    data: {
        readonly isbn: string;
        readonly title: string;
        readonly author: string;
        readonly availableCopies: number;
    };
}


export interface BookUpdatedEvent extends DomainEvent {
    readonly eventType: 'BookUpdated';
    readonly timestamp: string; // ISO date string
    data: {
        readonly isbn: string;
        readonly availableCopies?: number;
    };
}

export type CatalogDomainEvent = BookAddedEvent | BookUpdatedEvent;
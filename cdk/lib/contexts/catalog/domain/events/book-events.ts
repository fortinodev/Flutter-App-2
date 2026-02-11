export interface BookAddedEvent {
    readonly eventType: 'BookAdded';
    readonly timestamp: string; // ISO date string
    data: {
        readonly isbn: string;
        readonly title: string;
        readonly author: string;
        readonly availableCopies: number;
    };
}


export interface BookUpdatedEvent {
    readonly eventType: 'BookUpdated';
    readonly timestamp: string; // ISO date string
    data: {
        readonly isbn: string;
        readonly changes: Record<string, any>;
    };
}

export type CatalogDomainEvent = BookAddedEvent | BookUpdatedEvent;
export interface DomainEvent {
    readonly eventType: string;
    readonly timestamp: string;
    readonly data: any;
}

export interface BookBorrowedEvent extends DomainEvent {
    readonly eventType: 'BookBorrowed';
    data: {
        readonly loanId: string;
        readonly isbn: string;
        readonly borrowerId: string;
    };
}

export interface BookReturnedEvent extends DomainEvent {
    readonly eventType: 'BookReturned';
    data: {
        readonly loanId: string;
        readonly isbn: string;
        readonly borrowerId: string;
    };
}

export type LendingDomainEvent = BookBorrowedEvent | BookReturnedEvent;
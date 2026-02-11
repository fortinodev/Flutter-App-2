export interface BookBorrowedEvent {
    readonly eventType: 'BookBorrowed';
    readonly timestamp: string; // ISO date string
    data: {
        readonly loanId: string;
        readonly isbn: string;
        readonly borrowerId: string;
    };
}

export interface BookReturnedEvent {
    readonly eventType: 'BookReturned';
    readonly timestamp: string; // ISO date string
    data: {
        readonly loanId: string;
        readonly isbn: string;
        readonly borrowerId: string;
    };
}

export type LendingDomainEvent = BookBorrowedEvent | BookReturnedEvent;
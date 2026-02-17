// Saga State for Borrow Book Process
// This tracks the state of the distributed transaction

export type BorrowBookSagaStatus = 
  | 'INITIATED'           // Saga started
  | 'BOOK_RESERVED'       // Catalog reserved the book
  | 'LOAN_CREATED'        // Lending created the loan
  | 'COMPLETED'           // Success ✅
  | 'COMPENSATING'        // Rolling back
  | 'COMPENSATED'         // Rollback completed
  | 'FAILED';             // Final failure state

export interface BorrowBookSagaState {
  sagaId: string;
  userId: string;
  isbn: string;
  dueDate: string;
  status: BorrowBookSagaStatus;
  
  // Tracking for compensation
  reservationId?: string;  // To cancel reservation if loan fails
  loanId?: string;          // To cancel loan if notification fails
  
  // Failure tracking
  currentStep: number;
  failureReason?: string;
  compensationAttempts: number;
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

// Domain Events for Saga Choreography
export interface BookReservationRequested {
  eventType: 'BookReservationRequested';
  timestamp: string;
  data: {
    sagaId: string;
    isbn: string;
    userId: string;
    reservedFor: 'LOAN' | 'HOLD';
  };
}

export interface BookReserved {
  eventType: 'BookReserved';
  timestamp: string;
  data: {
    sagaId: string;
    isbn: string;
    reservationId: string;
    userId: string;  // User for whom book is reserved
  };
}

export interface BookReservationFailed {
  eventType: 'BookReservationFailed';
  timestamp: string;
  data: {
    sagaId: string;
    isbn: string;
    reason: string;  // Human-readable failure reason
  };
}

export interface LoanCreationRequested {
  eventType: 'LoanCreationRequested';
  timestamp: string;
  data: {
    sagaId: string;
    userId: string;
    isbn: string;
    reservationId: string;
    dueDate: string;
  };
}

export interface LoanCreated {
  eventType: 'LoanCreated';
  timestamp: string;
  data: {
    sagaId: string;
    loanId: string;
    userId: string;
    isbn: string;
  };
}

export interface LoanCreationFailed {
  eventType: 'LoanCreationFailed';
  timestamp: string;
  data: {
    sagaId: string;
    userId: string;
    isbn: string;
    reservationId: string;  // Needed for compensation
    reason: 'MAX_LOANS_EXCEEDED' | 'USER_SUSPENDED' | 'INTERNAL_ERROR';
    message: string;
  };
}

// Compensation Events (Rollback)
export interface ReservationCancellationRequested {
  eventType: 'ReservationCancellationRequested';
  timestamp: string;
  data: {
    sagaId: string;
    isbn: string; // Added ISBN for compensation
    reservationId: string;
    reason: 'LOAN_FAILED' | 'SAGA_CANCELLED';
  };
}

export interface ReservationCancelled {
  eventType: 'ReservationCancelled';
  timestamp: string;
  data: {
    sagaId: string;
    reservationId: string;
    isbn: string;
    compensatedAt: string;
  };
}

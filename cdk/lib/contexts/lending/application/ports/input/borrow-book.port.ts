// Input Port: Prestar un libro (Command)
// El proceso ahora es ASÍNCRONO usando Saga Pattern

// Command solo contiene lo que el CLIENTE provee
export interface BorrowBookCommand {
    isbn: string;
    borrowerId: string;
    dueDate: string; // ISO date string
}

// Result contiene el sagaId para rastrear el progreso
export interface BorrowBookResult {
    sagaId: string;
    status: 'INITIATED';
    message: string;
    estimatedCompletionTime: string; // Cuando esperar completitud
}

export interface BorrowBookPort {
    execute(command: BorrowBookCommand): Promise<BorrowBookResult>
}
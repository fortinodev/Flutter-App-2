// Port de entrada: Procesar evento BookReturned (restaurar copia disponible)
// Este Port define el contrato para incrementar availableCopies cuando un libro es devuelto

export interface ProcessBookReturnedCommand {
    readonly isbn: string;
    readonly loanId: string;
    readonly borrowerId: string;
}

export interface ProcessBookReturnedResult {
    success: boolean;
    message: string;
    availableCopies?: number;
}

export interface ProcessBookReturnedPort {
    execute(command: ProcessBookReturnedCommand): Promise<ProcessBookReturnedResult>;
}

// Es una entidad raíz que encapsula estado + comportamiento + reglas, y protege sus invariantes


// Modelo de datos Loan
export interface Loan {
    loanId: string;

    isbn: string;
    borrowerId: string;
    borrowedAt?: string; // ISO date string
    dueDate: string; // ISO date string
    returnedAt?: string; // ISO date string | undefined
    status: 'BORROWED' | 'RETURNED' | 'OVERDUE';
}

export class LoanRules {
    
    static readonly MAX_ACTIVE_LOANS = 5;

    /**
     * Valida si un borrower puede tomar un nuevo préstamo
     * @param activeLoans - Array de préstamos activos del borrower
     */
    static canBorrow(activeLoans: Loan[]): string[] {
        const errors: string[] = [];

        // Regla 1: Máximo 5 libros activos
        const borrowedLoans = activeLoans.filter(l => l.status === 'BORROWED' || l.status === 'OVERDUE');
        if (borrowedLoans.length >= this.MAX_ACTIVE_LOANS) {
            errors.push(`Cannot borrow more than ${this.MAX_ACTIVE_LOANS} books at once.`);
        }

        // Regla 2: No puede prestar si tiene préstamos vencidos
        const hasOverdue = activeLoans.some(l => l.status === 'OVERDUE');
        if (hasOverdue) {
            errors.push('Cannot borrow books while having overdue loans.');
        }

        return errors;
    }

    /**
     * Valida si un préstamo puede ser retornado
     */
    static canReturn(loan: string): string[] {
        const errors: string[] = [];

        if (loan === 'RETURNED') {
            errors.push('Book is already returned.');
        }

        return errors;
    }

    /**
     * Calcula si un préstamo está vencido
     */
    static isOverdue(loan: Loan): boolean {
        if (loan.status === 'RETURNED') return false;
        const now = new Date();
        const dueDate = new Date(loan.dueDate);
        return now > dueDate;
    }

    /**
     * Valida los datos de un nuevo préstamo
     */
    static validateLoan(loan: Partial<Loan>): string[] {
        const errors: string[] = [];

        if (!loan.loanId || loan.loanId.trim().length === 0) {
            errors.push('LoanId is required.');
        }

        if (!loan.isbn || loan.isbn.trim().length === 0) {
            errors.push('ISBN is required.');
        }

        if (!loan.borrowerId || loan.borrowerId.trim().length === 0) {
            errors.push('BorrowerId is required.');
        }

        if (!loan.borrowedAt) {
            errors.push('BorrowedAt date is required.');
        }

        if (!loan.dueDate) {
            errors.push('DueDate is required.');
        }

        return errors;
    }
}

    
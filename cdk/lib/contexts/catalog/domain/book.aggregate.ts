export interface Book {
    isbn: string;

    title: string;
    author: string;
    publishedYear: number;
    availableCopies: number;
    totalCopies: number;

    createdAt?: string; // ISO date string
    updatedAt: string; // ISO date string
}

export class BookRules {
    static canBorrow(book: Book): boolean {
        return book.availableCopies > 0;
    }

    static validateBook(book: Partial<Book>): string[] {
        const errors: string[] = [];

        if (!book.isbn || book.isbn.length < 10) {
            errors.push('Invalid ISBN. Must be at least 10 characters long.');
        }
        if (!book.title || book.title.trim() === '') {
            errors.push('Title is required.');
        }
        if (!book.author || book.author.trim() === '') {
            errors.push('Author is required.');
        }
        if (book.totalCopies === undefined || book.totalCopies < 0) {
            errors.push('Total copies must be a non-negative number.');
        }

        return errors;
    
    }

    static validateCopies(availableCopies: number, totalCopies: number): string[] {
        const errors: string[] = [];

        if (availableCopies < 0) {
            errors.push('Available copies cannot be negative.');
        }
        if (totalCopies < 0) {
            errors.push('Total copies cannot be negative.');
        }
        if (availableCopies > totalCopies) {
            errors.push('Available copies cannot exceed total copies.');
        }

        return errors;
    }

}
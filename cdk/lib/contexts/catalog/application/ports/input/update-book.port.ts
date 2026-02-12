// Input Port: Actualizar libro
import { Book } from '../../../domain/book.aggregate';

export interface UpdateBookCommand {
  isbn: string;
  availableCopies?: number;
  totalCopies?: number;
}

export interface UpdateBookPort {
  execute(command: UpdateBookCommand): Promise<Book>;
}

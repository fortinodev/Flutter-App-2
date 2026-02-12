// Output Port: Interfaz para persistencia
import { Book } from '../../../domain/book.aggregate';

export interface BookRepositoryPort {
  save(book: Book): Promise<void>;
  findByIsbn(isbn: string): Promise<Book | null>;
  update(isbn: string, updates: Partial<Book>): Promise<Book>;
  delete(isbn: string): Promise<void>;
}

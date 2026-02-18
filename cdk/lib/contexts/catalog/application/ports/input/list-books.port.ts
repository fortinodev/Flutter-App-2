// Input Port: Listar todos los libros
import { Book } from '../../../domain/book.aggregate';

export interface ListBooksPort {
  execute(): Promise<Book[]>;
}

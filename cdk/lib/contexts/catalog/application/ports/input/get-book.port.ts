// Input Port: Query para obtener libro
import { Book } from '../../../domain/book.aggregate';

export interface GetBookQuery {
  isbn: string;
}

export interface GetBookPort {
  execute(query: GetBookQuery): Promise<Book | null>;
}

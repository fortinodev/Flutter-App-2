// Input Port: Define lo que el dominio puede hacer
import { Book } from '../../../domain/book.aggregate';

export interface AddBookCommand {
  isbn: string;
  title: string;
  author: string;
  publishedYear: number;
  totalCopies: number;
}

export interface AddBookPort {
  execute(command: AddBookCommand): Promise<Book>;
}

// Use Case: Listar todos los libros del catálogo
import { ListBooksPort } from '../ports/input/list-books.port';
import { BookRepositoryPort } from '../ports/output/book-repository.port';
import { Book } from '../../domain/book.aggregate';

export class ListBooksUseCase implements ListBooksPort {
  constructor(private readonly bookRepository: BookRepositoryPort) {}

  async execute(): Promise<Book[]> {
    return this.bookRepository.findAll();
  }
}

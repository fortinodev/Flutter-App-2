// Use Case: Obtener libro por ISBN
import { GetBookPort, GetBookQuery } from '../ports/input/get-book.port';
import { BookRepositoryPort } from '../ports/output/book-repository.port';
import { Book } from '../../domain/book.aggregate';

export class GetBookUseCase implements GetBookPort {
  constructor(private readonly bookRepository: BookRepositoryPort) {}

  async execute(query: GetBookQuery): Promise<Book | null> {
    // Simple: delegar al repositorio
    // Aquí podríamos agregar lógica adicional (cache, transformaciones, etc.)
    return this.bookRepository.findByIsbn(query.isbn);
  }
}

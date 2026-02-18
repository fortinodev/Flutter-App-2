import '../entities/book.dart';
import '../repositories/catalog_repository.dart';
import '../../../auth/domain/usecases/use_case.dart';

/// Use case for listing all books in the catalog
class ListBooksUseCase implements UseCaseNoParams<List<Book>> {
  final CatalogRepository repository;

  ListBooksUseCase(this.repository);

  @override
  Future<List<Book>> call() async {
    return await repository.listBooks();
  }
}

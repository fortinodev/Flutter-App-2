import '../entities/auth_user.dart';
import '../repositories/auth_repository.dart';
import 'use_case.dart';

/// Use case to get current authenticated user
class GetCurrentUserUseCase implements UseCaseNoParams<AuthUser?> {
  final AuthRepository repository;

  GetCurrentUserUseCase(this.repository);

  @override
  Future<AuthUser?> call() async {
    return await repository.getCurrentUser();
  }
}

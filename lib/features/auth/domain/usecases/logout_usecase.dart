import '../repositories/auth_repository.dart';
import 'use_case.dart';

/// Use case for user logout
class LogoutUseCase implements UseCaseNoParams<void> {
  final AuthRepository repository;

  LogoutUseCase(this.repository);

  @override
  Future<void> call() async {
    await repository.signOut();
  }
}

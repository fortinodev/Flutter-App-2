import '../entities/auth_user.dart';
import '../repositories/auth_repository.dart';
import 'use_case.dart';

/// Parameters for LoginUseCase
class LoginParams {
  final String email;
  final String password;

  LoginParams({
    required this.email,
    required this.password,
  });
}

/// Use case for user login
class LoginUseCase implements UseCase<AuthUser, LoginParams> {
  final AuthRepository repository;

  LoginUseCase(this.repository);

  @override
  Future<AuthUser> call(LoginParams params) async {
    return await repository.signIn(params.email, params.password);
  }
}

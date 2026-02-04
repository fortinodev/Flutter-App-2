import '../entities/auth_user.dart';
import '../repositories/auth_repository.dart';
import 'use_case.dart';

/// Parameters for SignupUseCase
class SignupParams {
  final String name;
  final String email;
  final String password;

  SignupParams({
    required this.name,
    required this.email,
    required this.password,
  });
}

/// Use case for user signup
class SignupUseCase implements UseCase<AuthUser, SignupParams> {
  final AuthRepository repository;

  SignupUseCase(this.repository);

  @override
  Future<AuthUser> call(SignupParams params) async {
    return await repository.signUp(params.name, params.email, params.password);
  }
}

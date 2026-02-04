import '../repositories/auth_repository.dart';
import 'use_case.dart';

/// Parameters for ConfirmSignupUseCase
class ConfirmSignupParams {
  final String email;
  final String code;

  ConfirmSignupParams({
    required this.email,
    required this.code,
  });
}

/// Use case for confirming email with verification code
class ConfirmSignupUseCase implements UseCase<void, ConfirmSignupParams> {
  final AuthRepository repository;

  ConfirmSignupUseCase(this.repository);

  @override
  Future<void> call(ConfirmSignupParams params) async {
    await repository.confirmEmail(params.email, params.code);
  }
}

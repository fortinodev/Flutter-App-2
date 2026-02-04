import '../repositories/auth_repository.dart';
import 'use_case.dart';

/// Parameters for ResendConfirmationCodeUseCase
class ResendConfirmationCodeParams {
  final String email;

  ResendConfirmationCodeParams({required this.email});
}

/// Use case for resending email confirmation code
class ResendConfirmationCodeUseCase implements UseCase<void, ResendConfirmationCodeParams> {
  final AuthRepository repository;

  ResendConfirmationCodeUseCase(this.repository);

  @override
  Future<void> call(ResendConfirmationCodeParams params) async {
    await repository.resendEmailVerificationCode(params.email);
  }
}

import 'package:flutter/material.dart';
import '../../domain/entities/auth_user.dart';
import '../../domain/usecases/signup_usecase.dart';
import '../../domain/usecases/confirm_signup_usecase.dart';
import '../../domain/usecases/resend_confirmation_code_usecase.dart';

/// Provider for signup and email confirmation operations
class SignupProvider with ChangeNotifier {
  final SignupUseCase _signupUseCase;
  final ConfirmSignupUseCase _confirmSignupUseCase;
  final ResendConfirmationCodeUseCase _resendConfirmationCodeUseCase;

  bool _isLoading = false;
  String? _error;

  SignupProvider(
    this._signupUseCase,
    this._confirmSignupUseCase,
    this._resendConfirmationCodeUseCase,
  );

  // Getters
  bool get isLoading => _isLoading;
  String? get error => _error;

  /// Sign up new user
  Future<AuthUser?> signUp(String name, String email, String password) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final user = await _signupUseCase.call(
        SignupParams(name: name, email: email, password: password),
      );
      _isLoading = false;
      notifyListeners();
      return user;
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
      return null;
    }
  }

  /// Confirm email with verification code
  Future<bool> confirmSignUp(String email, String code) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _confirmSignupUseCase.call(
        ConfirmSignupParams(email: email, code: code),
      );
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  /// Resend email confirmation code
  Future<bool> resendConfirmationCode(String email) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _resendConfirmationCodeUseCase.call(
        ResendConfirmationCodeParams(email: email),
      );
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  /// Clear error message
  void clearError() {
    _error = null;
    notifyListeners();
  }
}

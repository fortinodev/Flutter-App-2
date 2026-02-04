import 'package:flutter/material.dart';
import '../../domain/entities/auth_user.dart';
import '../../domain/usecases/login_usecase.dart';
import '../../domain/usecases/logout_usecase.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../../../core/utils/rate_limiter.dart';

/// Provider for login and logout operations
class LoginProvider with ChangeNotifier {
  final LoginUseCase _loginUseCase;
  final LogoutUseCase _logoutUseCase;
  final AuthRepository _repository; // Para métodos que aún no tienen use case (2FA)
  final RateLimiter _loginRateLimiter = RateLimiter();

  bool _isLoading = false;
  String? _error;

  LoginProvider(this._loginUseCase, this._logoutUseCase, this._repository);

  // Getters
  bool get isLoading => _isLoading;
  String? get error => _error;
  int get loginFailedAttempts => _loginRateLimiter.failedAttempts;
  bool get isLockedOut => _loginRateLimiter.isLockedOut;

  /// Login user with email and password
  Future<AuthUser?> login(String email, String password) async {
    final rateLimitError = _loginRateLimiter.canAttempt();
    if (rateLimitError != null) {
      _isLoading = false;
      _error = rateLimitError;
      notifyListeners();
      return null;
    }

    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final user = await _loginUseCase.call(LoginParams(email: email, password: password));
      _loginRateLimiter.recordAttempt(success: true);
      _isLoading = false;
      notifyListeners();
      return user;
    } catch (e) {
      _error = e.toString();
      _loginRateLimiter.recordAttempt(success: false);
      _isLoading = false;
      notifyListeners();
      return null;
    }
  }

  /// Logout current user
  Future<bool> logout() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _logoutUseCase.call();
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

  /// Confirm login with 2FA code
  Future<AuthUser?> confirmLoginWith2FA(String email, String code) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final user = await _repository.confirmLoginWith2FA(email, code);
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

  /// Clear error message
  void clearError() {
    _error = null;
    notifyListeners();
  }
}

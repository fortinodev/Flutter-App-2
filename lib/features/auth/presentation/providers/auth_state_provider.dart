import 'package:flutter/material.dart';
import '../../domain/entities/auth_user.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../../../core/utils/rate_limiter.dart';
import '../../../../core/utils/auth_session_manager.dart';

// Provider for authentication state management
class AuthStateProvider with ChangeNotifier {
  final AuthRepository _repository;
  final RateLimiter _loginRateLimiter = RateLimiter();
  final AuthSessionManager _sessionManager = AuthSessionManager();

  AuthUser? _currentUser;
  bool _isLoading = false;
  String? _error;

  String? _totpSetupUri;
  String? get totpSetupUri => _totpSetupUri;

  int get loginFailedAttempts => _loginRateLimiter.failedAttempts;
  bool get isLockedOut => _loginRateLimiter.isLockedOut;

  AuthStateProvider(this._repository) {
    _initializeSessionManager();
    loadCurrentUser();
  }

  /// Initialize session manager and listen to session changes
  Future<void> _initializeSessionManager() async {
    await _sessionManager.initialize();
    
    // Listen to session status changes
    _sessionManager.sessionStatus.addListener(_handleSessionChange);
  }

  /// Handle session status changes
  void _handleSessionChange() {
    final status = _sessionManager.sessionStatus.value;
    
    switch (status) {
      case AuthSessionStatus.expired:
      case AuthSessionStatus.unauthenticated:
        // Session expired or user signed out, clear current user
        _currentUser = null;
        _error = 'Your session has expired. Please sign in again.';
        notifyListeners();
        break;
      case AuthSessionStatus.authenticated:
        // Session is valid, ensure we have user data
        if (_currentUser == null) {
          loadCurrentUser();
        }
        break;
      default:
        break;
    }
  }

  @override
  void dispose() {
    _sessionManager.sessionStatus.removeListener(_handleSessionChange);
    super.dispose();
  }

  AuthUser? get currentUser => _currentUser;
  bool get isLoading => _isLoading;
  String? get error => _error;

  bool get isLoggedIn => _currentUser != null;
  String get username => _currentUser?.name ?? 'Guest';
  String get email => _currentUser?.email ?? '';
  String get userId => _currentUser?.id ?? '';


  Future<void> loadCurrentUser() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _currentUser = await _repository.getCurrentUser();
    } catch (e) {
      _error = e.toString();
      _currentUser = null;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> login(String email, String password) async {
    final rateLimitError = _loginRateLimiter.canAttempt();
    if (rateLimitError != null) {
      _isLoading = false;
      _error = rateLimitError;
      notifyListeners();
      return;
    }

    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _currentUser = await _repository.signIn(email, password);
      _loginRateLimiter.recordAttempt(success: true);
    } catch (e) {
      _error = e.toString();
      _currentUser = null;
      _loginRateLimiter.recordAttempt(success: false);
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _repository.signOut();
      _currentUser = null;
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> signUp(String name, String email, String password) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _currentUser = await _repository.signUp(name, email, password);
    } catch (e) {
      _error = e.toString();
      _currentUser = null;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> confirmSignUp(String email, String code) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _repository.confirmEmail(email, code);
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> resendConfirmationCode(String email) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _repository.resendEmailVerificationCode(email);
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> confirmLoginWith2FA(String email, String code) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _currentUser = await _repository.confirmLoginWith2FA(email, code);
    } catch (e) {
      _error = e.toString();
      _currentUser = null;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> configureTOTP() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _totpSetupUri = await _repository.configureTOTP();
    } catch (e) {
      _error = e.toString();
      _totpSetupUri = null;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> verifyAndEnableTOTP(String code) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _repository.verifyAndEnableTOTP(code);
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> resetPassword(String email) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _repository.resetPassword(email);
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> confirmPasswordReset(
      String email, String code, String newPassword) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _repository.confirmPasswordReset(email, code, newPassword);
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }
}
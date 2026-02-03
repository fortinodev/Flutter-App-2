

class RateLimiter {
  DateTime? _lastAttempt;
  int _failedAttempts = 0;
  DateTime? _lockoutUntil;

  final Duration cooldownDuration;
  final int maxFailedAttempts;
  final Duration lockoutDuration;


  RateLimiter({
    this.cooldownDuration = const Duration(seconds: 2),
    this.maxFailedAttempts = 5,
    this.lockoutDuration = const Duration(minutes: 5),
  });

  String? canAttempt() {
    final now = DateTime.now();

    if (_lockoutUntil != null && now.isBefore(_lockoutUntil!)) {
      final remaining = _lockoutUntil!.difference(now);
      return 'Too many failed attempts. Try again in ${remaining.inMinutes} minutes and ${remaining.inSeconds % 60} seconds.';
    }

    if (_lockoutUntil != null && now.isAfter(_lockoutUntil!)) {
      reset();
    }

    if (_lastAttempt != null &&
        now.difference(_lastAttempt!) < cooldownDuration) {
      final waitTime =
          cooldownDuration - now.difference(_lastAttempt!);
      return 'Please wait ${waitTime.inSeconds} seconds before trying again.';
    }

    return null;
  }

  void recordAttempt({required bool success}) {
    _lastAttempt = DateTime.now();

    if (success) {
      reset();
    } else {
      _failedAttempts += 1;
      if (_failedAttempts >= maxFailedAttempts) {
        _lockoutUntil = DateTime.now().add(lockoutDuration);
      }
    }
  }

  void reset() {
      _failedAttempts = 0;
      _lockoutUntil = null;
    }
  
  int get failedAttempts => _failedAttempts;
  bool get isLockedOut =>
    _lockoutUntil != null && DateTime.now().isBefore(_lockoutUntil!);
}
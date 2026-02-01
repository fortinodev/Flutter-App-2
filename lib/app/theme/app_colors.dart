import 'package:flutter/material.dart';

/// Sistema de colores
class AppColors {
  AppColors._(); // Constructor privado para prevenir instanciación

  // === COLORES PRIMARIOS ===
  /// Acento principal - Azul suave
  static const Color primary = Color(0xFF007AFF);
  static const Color primaryLight = Color(0xFF5AC8FA);
  static const Color primaryDark = Color(0xFF0051D5);

  // === BACKGROUNDS ===
  /// Backgrounds con diferentes niveles de elevación
  static const Color backgroundPrimary = Color(0xFFFFFFFF);
  static const Color backgroundSecondary = Color(0xFFF2F2F7);
  static const Color backgroundTertiary = Color(0xFFFFFFFF);

  // Modo oscuro
  static const Color backgroundPrimaryDark = Color(0xFF000000);
  static const Color backgroundSecondaryDark = Color(0xFF1C1C1E);
  static const Color backgroundTertiaryDark = Color(0xFF2C2C2E);

  // === COLORES DE TEXTO ===
  static const Color textPrimary = Color(0xFF000000);
  static const Color textSecondary = Color(0xFF8E8E93);
  static const Color textTertiary = Color(0xFFC7C7CC);

  // Modo oscuro
  static const Color textPrimaryDark = Color(0xFFFFFFFF);
  static const Color textSecondaryDark = Color(0xFF98989D);
  static const Color textTertiaryDark = Color(0xFF636366);

  // === COLORES SEMÁNTICOS ===
  /// Para mensajes de éxito
  static const Color success = Color(0xFF34C759);
  
  /// Para advertencias
  static const Color warning = Color(0xFFFF9500);
  
  /// Para errores
  static const Color error = Color(0xFFFF3B30);
  
  /// Para información
  static const Color info = Color(0xFF007AFF);

  // === BORDERS & DIVIDERS ===
  static const Color border = Color(0xFFE5E5EA);
  static const Color borderDark = Color(0xFF38383A);
  
  static const Color divider = Color(0xFFE5E5EA);
  static const Color dividerDark = Color(0xFF38383A);

  // === SOMBRAS ===
  static const Color shadow = Color(0x1A000000);
  static const Color shadowDark = Color(0x3D000000);
}

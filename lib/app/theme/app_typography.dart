import 'package:flutter/material.dart';
import 'app_colors.dart';

/// Sistema de tipografía
class AppTypography {
  AppTypography._();

  // === FONT FAMILY ===
  /// Usa la fuente del sistema por defecto (SF Pro en iOS, Roboto en Android)
  static const String fontFamily = '.SF Pro Text';
  static const String fontFamilyDisplay = '.SF Pro Display';

  // === TAMAÑOS BASE ===
  static const double fontSizeXS = 12.0;
  static const double fontSizeS = 14.0;
  static const double fontSizeM = 16.0;
  static const double fontSizeL = 18.0;
  static const double fontSizeXL = 20.0;
  static const double fontSize2XL = 24.0;
  static const double fontSize3XL = 32.0;
  static const double fontSize4XL = 40.0;

  // === PESOS ===
  static const FontWeight regular = FontWeight.w400;
  static const FontWeight medium = FontWeight.w500;
  static const FontWeight semiBold = FontWeight.w600;
  static const FontWeight bold = FontWeight.w700;

  // === TEXT STYLES PREDEFINIDOS ===
  
  /// Títulos grandes (screens)
  static const TextStyle largeTitle = TextStyle(
    fontSize: fontSize3XL,
    fontWeight: bold,
    height: 1.2,
    letterSpacing: -0.5,
  );

  /// Títulos medianos
  static const TextStyle title1 = TextStyle(
    fontSize: fontSize2XL,
    fontWeight: bold,
    height: 1.3,
    letterSpacing: -0.3,
  );

  static const TextStyle title2 = TextStyle(
    fontSize: fontSizeXL,
    fontWeight: semiBold,
    height: 1.3,
  );

  static const TextStyle title3 = TextStyle(
    fontSize: fontSizeL,
    fontWeight: semiBold,
    height: 1.4,
  );

  /// Headlines
  static const TextStyle headline = TextStyle(
    fontSize: fontSizeM,
    fontWeight: semiBold,
    height: 1.4,
  );

  /// Body text
  static const TextStyle body = TextStyle(
    fontSize: fontSizeM,
    fontWeight: regular,
    height: 1.5,
  );

  static const TextStyle bodyEmphasized = TextStyle(
    fontSize: fontSizeM,
    fontWeight: medium,
    height: 1.5,
  );

  /// Subtítulos y texto secundario
  static const TextStyle subheadline = TextStyle(
    fontSize: fontSizeS,
    fontWeight: regular,
    height: 1.4,
  );

  static const TextStyle footnote = TextStyle(
    fontSize: fontSizeXS,
    fontWeight: regular,
    height: 1.3,
  );

  /// Caption (texto muy pequeño)
  static const TextStyle caption1 = TextStyle(
    fontSize: fontSizeXS,
    fontWeight: regular,
    height: 1.3,
  );

  static const TextStyle caption2 = TextStyle(
    fontSize: 11.0,
    fontWeight: regular,
    height: 1.3,
  );

  // === HELPERS PARA COLORES ===
  
  /// Aplicar color primario al texto
  static TextStyle withPrimaryColor(TextStyle style, {bool isDark = false}) {
    return style.copyWith(
      color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimary,
    );
  }

  /// Aplicar color secundario al texto
  static TextStyle withSecondaryColor(TextStyle style, {bool isDark = false}) {
    return style.copyWith(
      color: isDark ? AppColors.textSecondaryDark : AppColors.textSecondary,
    );
  }
}

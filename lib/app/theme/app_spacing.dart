/// Sistema de espaciado consistente
/// Basado en múltiplos de 4 para mantener diseño alineado
class AppSpacing {
  AppSpacing._();

  /// Espaciado extra pequeño - 4px
  static const double xs = 4.0;

  /// Espaciado pequeño - 8px
  static const double s = 8.0;

  /// Espaciado mediano - 12px
  static const double m = 12.0;

  /// Espaciado mediano-grande - 16px (más común)
  static const double md = 16.0;

  /// Espaciado grande - 24px
  static const double lg = 24.0;

  /// Espaciado extra grande - 32px
  static const double xl = 32.0;

  /// Espaciado extra extra grande - 48px
  static const double xxl = 48.0;

  /// Espaciado para secciones grandes - 64px
  static const double xxxl = 64.0;

  // === BORDER RADIUS ===
  
  /// Radio pequeño para elementos sutiles
  static const double radiusS = 8.0;

  /// Radio mediano para cards y botones
  static const double radiusM = 12.0;

  /// Radio grande para modales y sheets
  static const double radiusL = 16.0;

  /// Radio extra grande para elementos destacados
  static const double radiusXL = 24.0;

  /// Radio completo (circular)
  static const double radiusFull = 9999.0;

  // === ELEVACIONES (SOMBRAS) ===
  
  /// Sin sombra
  static const double elevationNone = 0.0;

  /// Sombra sutil
  static const double elevationS = 2.0;

  /// Sombra mediana
  static const double elevationM = 4.0;

  /// Sombra grande
  static const double elevationL = 8.0;

  /// Sombra extra grande
  static const double elevationXL = 16.0;
}

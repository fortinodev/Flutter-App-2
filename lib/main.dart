import 'package:flutter/material.dart';
import 'package:flutter_application_2_for/app/theme/app_colors.dart';
import 'package:provider/provider.dart';
import 'app/providers/theme_provider.dart';
import 'app/theme/app_theme.dart';
import 'app/theme/app_spacing.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MainApp());
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});
  
  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(
          create: (_) => ThemeProvider(),
        )
      ],
      child: Consumer<ThemeProvider>(
        builder: (context, themeProvider, child) {
          return MaterialApp(
            title: 'Flutter Theme Showcase',
            debugShowCheckedModeBanner: false,
            theme: AppTheme.lightTheme,
            darkTheme: AppTheme.darkTheme,
            themeMode: themeProvider.themeMode,
            home: const ThemeShowcaseScreen(),
          );
        },
      ),
    );
  }
}

class ThemeShowcaseScreen extends StatelessWidget {
  const ThemeShowcaseScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final themeProvider = Provider.of<ThemeProvider>(context);
    
    return Scaffold(
      appBar: AppBar(
        title: const Text('Theme Showcase'),
        actions: [
          // Botón para cambiar tema - FORMA CORRECTA
          IconButton(
            icon: Icon(
              themeProvider.isDarkMode ? Icons.light_mode : Icons.dark_mode,
            ),
            onPressed: () => themeProvider.toggleTheme(),
            tooltip: 'Cambiar tema',
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // === SECCIÓN: TIPOGRAFÍAS ===
            Text(
              'Tipografías',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: AppSpacing.s),
            
            // Ejemplos de diferentes estilos de texto
            Text(
              'Display Large - Títulos principales',
              style: Theme.of(context).textTheme.displayLarge,
            ),
            const SizedBox(height: AppSpacing.xs),
            
            Text(
              'Display Medium - Subtítulos importantes',
              style: Theme.of(context).textTheme.displayMedium,
            ),
            const SizedBox(height: AppSpacing.xs),
            
            Text(
              'Headline Medium - Encabezados de sección',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: AppSpacing.xs),
            
            Text(
              'Body Large - Texto principal del contenido',
              style: Theme.of(context).textTheme.bodyLarge,
            ),
            const SizedBox(height: AppSpacing.xs),
            
            Text(
              'Body Medium - Texto secundario',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: AppSpacing.xs),
            
            Text(
              'Body Small - Notas y pie de página',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            
            const Divider(height: AppSpacing.lg),
            
            // === SECCIÓN: BOTONES ===
            Text(
              'Botones',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: AppSpacing.s),
            
            ElevatedButton(
              onPressed: () {},
              child: const Text('Elevated Button - Usa tu tema'),
            ),
            const SizedBox(height: AppSpacing.xs),
            
            OutlinedButton(
              onPressed: () {},
              child: const Text('Outlined Button'),
            ),
            const SizedBox(height: AppSpacing.xs),
            
            TextButton(
              onPressed: () {},
              child: const Text('Text Button'),
            ),
            
            const Divider(height: AppSpacing.lg),
            
            // === SECCIÓN: CARDS ===
            Text(
              'Cards',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: AppSpacing.s),
            
            Card(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.md),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Card Title',
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      'Este card usa automáticamente los colores de tu tema. Cambia el tema y verás cómo se adapta.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
            ),
            
            Card(
              color: Theme.of(context).colorScheme.surface,
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.md),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon( 
                      Icons.check_circle_outline_sharp,
                      color: AppColors.success,
                      size: 24,
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      '¡Operación completada con éxito!',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
            ),
            const Divider(height: AppSpacing.lg),
            
            // === SECCIÓN: INPUTS ===
            Text(
              'Text Fields',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: AppSpacing.s),
            
            const TextField(
              decoration: InputDecoration(
                labelText: 'Nombre',
                hintText: 'Ingresa tu nombre',
              ),
            ),
            const SizedBox(height: AppSpacing.s),
            
            const TextField(
              decoration: InputDecoration(
                labelText: 'Email',
                hintText: 'correo@ejemplo.com',
                prefixIcon: Icon(Icons.email),
              ),
            ),
            
            const Divider(height: AppSpacing.lg),
            
            // === SECCIÓN: COLORES ===
            Text(
              'Colores del Tema',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: AppSpacing.s),
            
            Row(
              children: [
                Expanded(
                  child: Container(
                    height: 80,
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.primary,
                      borderRadius: BorderRadius.circular(AppSpacing.radiusM),
                    ),
                    child: const Center(
                      child: Text(
                        'Primary',
                        style: TextStyle(color: Colors.white),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: AppSpacing.s),
                Expanded(
                  child: Container(
                    height: 80,
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.surface,
                      borderRadius: BorderRadius.circular(AppSpacing.radiusM),
                      border: Border.all(
                        color: Theme.of(context).dividerColor,
                      ),
                    ),
                    child: Center(
                      child: Text(
                        'Surface',
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ),
                  ),
                ),
              ],
            ),
            
            const SizedBox(height: AppSpacing.xl),

            //Personales 

            //Warning badge 

            Card(
              color: AppColors.warning.withValues(alpha: 0.1),
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.md),
                child: Row(
                  children: [
                    const Icon(Icons.warning, color: AppColors.warning),
                    const SizedBox(width: AppSpacing.s),
                    Expanded(
                      child: Text(
                        'Este es un mensaje de advertencia importante.',
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            
            Card(
              color:  Theme.of(context).colorScheme.surface,
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.md),
                child: Row(
                  children: [
                    const Icon(Icons.check_circle_outline_sharp, color: AppColors.success),
                    const SizedBox(width: AppSpacing.s),
                    Expanded(
                      child: Text(
                        '¡Operación completada con éxito!',
                        style: Theme.of(context).textTheme.labelMedium?.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Nota educativa
            Container(
              padding: const EdgeInsets.all(AppSpacing.md),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primary.withOpacity(0.1),
                borderRadius: BorderRadius.circular(AppSpacing.radiusM),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '💡 Observa:',
                    style: Theme.of(context).textTheme.labelLarge,
                  ),
                  const SizedBox(height: AppSpacing.xs),
                  Text(
                    '• Todos los elementos usan Theme.of(context)\n'
                    '• Al cambiar el tema, TODO se actualiza automáticamente\n'
                    '• Los componentes NO saben qué colores específicos usar\n'
                    '• Solo consultan el tema activo del contexto',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

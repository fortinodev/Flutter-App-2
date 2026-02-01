import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'app/theme/app_theme.dart';
import 'app/providers/theme_provider.dart';
import 'app/theme/app_typography.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MainApp());
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MultiProvider(providers: [
      ChangeNotifierProvider( 
        create: (_) => ThemeProvider(),
      )

    ], 
    child: Consumer<ThemeProvider>(
      builder: (context, themeProvider, child) {
        return MaterialApp(
          title: 'Flutter Application',
          debugShowCheckedModeBanner: false,
          //theme: AppTheme.lightTheme,
          //darkTheme: AppTheme.darkTheme,
          //themeMode: themeProvider.themeMode,
          home: const Scaffold(
            body: Center(
              child: Text(
                'Hello, Flutter!',
                style: AppTypography.title1,
                ),
            ),
          ),
        );
      },
    ));
}
}
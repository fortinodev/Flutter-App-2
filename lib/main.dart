import 'package:flutter/material.dart';
import 'package:amplify_flutter/amplify_flutter.dart';
import 'package:amplify_auth_cognito/amplify_auth_cognito.dart';
import 'package:flutter_application_2_for/features/auth/data/repositories/amplify_auth_repository.dart';
import 'package:provider/provider.dart';
import 'app/providers/theme_provider.dart';
import 'app/theme/app_theme.dart';
import 'features/auth/presentation/providers/auth_state_provider.dart';
import 'features/auth/presentation/screens/login_screen.dart';
import 'features/home/presentation/screens/home_screen.dart';
import 'amplify_outputs.dart'; 

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Configure Amplify
  await _configureAmplify();
  
  runApp(const MainApp());
}

/// Configure Amplify with Auth plugin
Future<void> _configureAmplify() async {
  try {
    // Add Auth plugin
    final auth = AmplifyAuthCognito();
    await Amplify.addPlugin(auth);

    // Configure Amplify with generated outputs
    await Amplify.configure(amplifyConfig);

    safePrint('Successfully configured Amplify');
  } catch (e) {
    safePrint('Error configuring Amplify: $e');
  }
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});
  
  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(
          create: (_) => ThemeProvider(),
        ),
        ChangeNotifierProvider(
          create: (_) => AuthStateProvider(AmplifyAuthRepository()),
        ),
      ],
      child: Consumer<ThemeProvider>(
        builder: (context, themeProvider, child) {
          return Consumer<AuthStateProvider>(
            builder: (context, authProvider, child) {
              // Show loading while checking auth status
              if (authProvider.isLoading && authProvider.currentUser == null) {
                return MaterialApp(
                  theme: AppTheme.lightTheme,
                  darkTheme: AppTheme.darkTheme,
                  themeMode: themeProvider.isDarkMode ? ThemeMode.dark : ThemeMode.light,
                  debugShowCheckedModeBanner: false,
                  home: const Scaffold(
                    body: Center(
                      child: CircularProgressIndicator(),
                    ),
                  ),
                );
              }

              // Reactive navigation based on auth state
              return MaterialApp(
                title: 'Flutter Auth App',
                theme: AppTheme.lightTheme,
                darkTheme: AppTheme.darkTheme,
                themeMode: themeProvider.isDarkMode ? ThemeMode.dark : ThemeMode.light,
                debugShowCheckedModeBanner: false,
                home: authProvider.isLoggedIn 
                    ? const HomeScreen() 
                    : const LoginScreen(),
              );
            },
          );  
          
        },
      ),
    );
  }
}

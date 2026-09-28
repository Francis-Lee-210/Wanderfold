import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'prototypes/glowworm/prototype_page.dart';

/// Separate debug/profile target; never registers a campaign level or art pack.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  runApp(
    MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark(useMaterial3: true),
      home: kReleaseMode
          ? const Scaffold(
              body: Center(
                child: Text('P2 prototypes require debug or profile mode.'),
              ),
            )
          : const GlowwormPrototypePage(),
    ),
  );
}

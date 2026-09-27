import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'gameplay/level_screen.dart';
import 'campaign/campaign_controller.dart';
import 'campaign/campaign_page.dart';
import 'gameplay/movement_test_room_screen.dart';
import 'presentation/paper_palette.dart';
import 'preferences/preferences_controller.dart';
import 'preferences/preferences_page.dart';
import 'preferences/preferences_scope.dart';
import 'playtests/link_inbox.dart';
import 'playtests/playtest_page.dart';
import 'playtests/services.dart';
import 'sensors/sensor_lab_page.dart';
import 'public_play/link_inbox.dart';
import 'public_play/protocol.dart';
import 'public_play/public_play_page.dart';
import 'public_play/services.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  runApp(const SwayboundApp());
}

class SwayboundApp extends StatefulWidget {
  const SwayboundApp({
    super.key,
    this.playtests,
    this.publicPlay,
    this.preferences,
    this.campaign,
  });

  /// An injected service remains owned by the caller for the app's lifetime.
  final PlaytestServices? playtests;
  final PublicPlayServices? publicPlay;
  final PreferencesController? preferences;
  final CampaignController? campaign;
  @override
  State<SwayboundApp> createState() => _SwayboundAppState();
}

class _SwayboundAppState extends State<SwayboundApp>
    with WidgetsBindingObserver {
  late final _playtests = widget.playtests ?? PlaytestServices();
  late final _publicPlay = widget.publicPlay ?? PublicPlayServices();
  late final _preferences = widget.preferences ?? PreferencesController();
  late final _campaign = widget.campaign ?? CampaignController();
  final _links = PlaytestLinkInbox();
  final _publicLinks = PublicLinkInbox();
  final _navigator = GlobalKey<NavigatorState>();
  late final _routes = _HomeRouteObserver(_scheduleLink);
  bool _scheduled = false;

  bool get _foreground =>
      WidgetsBinding.instance.lifecycleState == null ||
      WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (_preferences.loading) unawaited(_preferences.load());
    _playtests.setForeground(_foreground);
    _publicPlay.setForeground(_foreground);
    _publicPlay.restore();
    _playtests.restore();
    final initial = WidgetsBinding.instance.platformDispatcher.defaultRouteName;
    if (initial != Navigator.defaultRouteName) _receiveLink(initial);
    _scheduleLink();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _playtests.setForeground(state == AppLifecycleState.resumed);
    _publicPlay.setForeground(state == AppLifecycleState.resumed);
    if (state == AppLifecycleState.resumed) _scheduleLink();
  }

  @override
  Future<bool> didPushRouteInformation(RouteInformation information) async {
    // Registered before WidgetsApp: consume even invalid routes so default
    // named-route errors cannot expose credentials or replace the current run.
    _receiveLink(information.uri.toString());
    _scheduleLink();
    return true;
  }

  void _receiveLink(String text) {
    if (_publicLinks.receive(text)) return;
    if (text.contains('/publications/') ||
        text.contains('/community/stages/')) {
      _publicLinks.reject();
    } else {
      _links.receive(text);
    }
  }

  void _scheduleLink() {
    if (!mounted || _scheduled) return;
    _scheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _scheduled = false;
      if (!mounted || !_foreground || !_routes.atHome) return;
      final navigator = _navigator.currentState;
      if (navigator == null) return;
      final address = _publicLinks.openNext();
      if (address != null) {
        unawaited(_openPublicLink(navigator, address));
        return;
      }
      final credential = _links.openNext();
      if (credential == null) return;
      unawaited(_openLink(navigator, credential));
    });
    WidgetsBinding.instance.ensureVisualUpdate();
  }

  Future<void> _openLink(NavigatorState navigator, String credential) async {
    try {
      await navigator.push<void>(
        MaterialPageRoute(
          settings: const RouteSettings(name: '/playtest'),
          builder: (_) =>
              PlaytestPage(services: _playtests, initialCredential: credential),
        ),
      );
    } finally {
      if (mounted) {
        _links.closeActive();
        _scheduleLink();
      }
    }
  }

  Future<void> _openPublicLink(
    NavigatorState navigator,
    PublicAddress address,
  ) async {
    try {
      await navigator.push<void>(
        MaterialPageRoute(
          settings: const RouteSettings(name: '/public-stage'),
          builder: (_) =>
              PublicDetailPage(services: _publicPlay, address: address),
        ),
      );
    } finally {
      if (mounted) {
        _publicLinks.closeActive();
        _scheduleLink();
      }
    }
  }

  Widget _home(BuildContext context) => SwayboundHome(
    playtests: _playtests,
    links: _links,
    campaign: _campaign,
    publicPlay: _publicPlay,
    publicLinks: _publicLinks,
  );

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _links.dispose();
    _publicLinks.dispose();
    if (widget.publicPlay == null) _publicPlay.dispose();
    if (widget.preferences == null) _preferences.dispose();
    if (widget.campaign == null) _campaign.dispose();
    if (widget.playtests == null) _playtests.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => PreferencesScope(
    controller: _preferences,
    child: MaterialApp(
      title: 'Swaybound',
      debugShowCheckedModeBanner: false,
      navigatorKey: _navigator,
      navigatorObservers: [_routes],
      // Android can supply an arbitrary initialRoute. Always build a safe root;
      // initState validates the complete URI separately, including its host.
      onGenerateInitialRoutes: (_) => [
        MaterialPageRoute<void>(
          settings: const RouteSettings(name: Navigator.defaultRouteName),
          builder: _home,
        ),
      ],
      routes: {Navigator.defaultRouteName: _home},
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: PaperPalette.moss,
          primary: PaperPalette.ink,
          surface: PaperPalette.paper,
          secondary: PaperPalette.light,
        ),
        scaffoldBackgroundColor: PaperPalette.mist,
        useMaterial3: true,
      ),
    ),
  );
}

class _HomeRouteObserver extends NavigatorObserver {
  _HomeRouteObserver(this.changed);
  final VoidCallback changed;
  Route<dynamic>? _top;
  bool get atHome => _top?.isFirst == true && _top?.isCurrent == true;
  @override
  void didChangeTop(Route<dynamic> topRoute, Route<dynamic>? previousTopRoute) {
    _top = topRoute;
    changed();
  }
}

class SwayboundHome extends StatelessWidget {
  const SwayboundHome({
    super.key,
    required this.playtests,
    required this.links,
    required this.campaign,
    required this.publicPlay,
    required this.publicLinks,
  });
  final PlaytestServices playtests;
  final PlaytestLinkInbox links;
  final CampaignController campaign;
  final PublicPlayServices publicPlay;
  final PublicLinkInbox publicLinks;

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: LayoutBuilder(
        builder: (context, constraints) {
          final compact = constraints.maxHeight < 400;
          return Center(
            child: SingleChildScrollView(
              padding: EdgeInsets.all(compact ? 20 : 40),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 920),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    if (constraints.maxWidth > 650) ...[
                      const Expanded(flex: 4, child: _StageEmblem()),
                      const SizedBox(width: 44),
                    ],
                    Expanded(
                      flex: 5,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          ListenableBuilder(
                            listenable: links,
                            builder: (context, child) => links.hasInvalidLink
                                ? Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      const Text(
                                        'This playtest link is not supported. Ask the author for a new link or use the workshop PIN.',
                                      ),
                                      TextButton(
                                        onPressed: links.dismissInvalidLink,
                                        child: const Text(
                                          'Dismiss link notice',
                                        ),
                                      ),
                                    ],
                                  )
                                : const SizedBox.shrink(),
                          ),
                          ListenableBuilder(
                            listenable: publicLinks,
                            builder: (context, child) => publicLinks.invalid
                                ? Column(
                                    children: [
                                      const Text(
                                        'This public stage link is not supported. Open a fixed version from Published stages.',
                                      ),
                                      TextButton(
                                        onPressed: publicLinks.dismiss,
                                        child: const Text(
                                          'Dismiss public link notice',
                                        ),
                                      ),
                                    ],
                                  )
                                : const SizedBox.shrink(),
                          ),
                          const Text(
                            'A WORLD IN YOUR HANDS',
                            style: TextStyle(
                              fontSize: 11,
                              letterSpacing: 2,
                              fontWeight: FontWeight.w700,
                              color: PaperPalette.ink,
                            ),
                          ),
                          const SizedBox(height: 10),
                          Text(
                            'Swaybound',
                            style: TextStyle(
                              fontFamily: 'Georgia',
                              fontSize: compact ? 43 : 58,
                              height: 1.1,
                              fontWeight: FontWeight.w700,
                              color: PaperPalette.ink,
                            ),
                          ),
                          const SizedBox(height: 14),
                          const Text(
                            'A little traveller. A borrowed light.\nFind your footing in a world of folded paper.',
                            style: TextStyle(
                              fontSize: 16,
                              height: 1.5,
                              color: PaperPalette.ink,
                            ),
                          ),
                          const SizedBox(height: 24),
                          FilledButton.icon(
                            onPressed: () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) =>
                                    CampaignPage(controller: campaign),
                              ),
                            ),
                            icon: const Icon(Icons.auto_stories_outlined),
                            label: const Padding(
                              padding: EdgeInsets.symmetric(vertical: 10),
                              child: Text('Play official levels'),
                            ),
                          ),
                          const SizedBox(height: 10),
                          OutlinedButton.icon(
                            onPressed: () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) =>
                                    PublicPlayPage(services: publicPlay),
                              ),
                            ),
                            icon: const Icon(Icons.public),
                            label: const Text('Published stages'),
                          ),
                          if (kDebugMode)
                            FilledButton.icon(
                              onPressed: () => Navigator.of(context).push(
                                MaterialPageRoute<void>(
                                  builder: (_) => const BundledLevelPage(),
                                ),
                              ),
                              icon: const Icon(Icons.play_arrow),
                              label: const Padding(
                                padding: EdgeInsets.symmetric(vertical: 10),
                                child: Text('Begin · The first fold'),
                              ),
                            ),
                          const SizedBox(height: 10),
                          const Text(
                            'Move with the arrows. Tap or hold to jump.',
                            style: TextStyle(
                              fontSize: 12,
                              color: PaperPalette.ink,
                            ),
                          ),
                          TextButton.icon(
                            onPressed: () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => PreferencesPage(
                                  controller: PreferencesScope.maybeOf(
                                    context,
                                  )!,
                                ),
                              ),
                            ),
                            icon: const Icon(Icons.tune),
                            label: const Text('Settings'),
                          ),
                          TextButton.icon(
                            onPressed: () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) =>
                                    const BundledLevelPage(workshop: true),
                              ),
                            ),
                            icon: const Icon(Icons.grid_view),
                            label: const Text('Built-in workshop sample'),
                          ),
                          const Text(
                            'Included offline demo.',
                            style: TextStyle(
                              fontSize: 12,
                              color: PaperPalette.ink,
                            ),
                          ),
                          const SizedBox(height: 8),
                          TextButton.icon(
                            onPressed: () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) =>
                                    PlaytestPage(services: playtests),
                              ),
                            ),
                            icon: const Icon(
                              Icons.confirmation_number_outlined,
                            ),
                            label: const Text('Enter workshop playtest'),
                          ),
                          const Text(
                            'Scan a QR code or enter a test code from the Web editor.',
                            style: TextStyle(
                              fontSize: 12,
                              color: PaperPalette.ink,
                            ),
                          ),
                          if (kDebugMode)
                            TextButton.icon(
                              onPressed: () => Navigator.of(context).push(
                                MaterialPageRoute<void>(
                                  builder: (_) => SensorLabPage(
                                    motionSensitivity:
                                        PreferencesScope.maybeOf(context)
                                            ?.value
                                            .motionSensitivity ??
                                        100,
                                  ),
                                ),
                              ),
                              icon: const Icon(Icons.sensors),
                              label: const Text('Open Sensor Studio'),
                            ),
                          if (kDebugMode)
                            TextButton(
                              onPressed: () => Navigator.of(context).push(
                                MaterialPageRoute<void>(
                                  builder: (_) =>
                                      const MovementTestRoomScreen(),
                                ),
                              ),
                              child: const Text('Open Movement Test Room'),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    ),
  );
}

class _StageEmblem extends StatelessWidget {
  const _StageEmblem();
  @override
  Widget build(BuildContext context) => AspectRatio(
    aspectRatio: 1.25,
    child: Container(
      decoration: BoxDecoration(
        color: PaperPalette.ink,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(150),
          bottom: Radius.circular(8),
        ),
        boxShadow: const [
          BoxShadow(color: Color(0x33223C42), offset: Offset(8, 8)),
        ],
      ),
      child: Stack(
        alignment: Alignment.center,
        children: [
          const Positioned(
            top: 32,
            child: Icon(
              Icons.auto_awesome,
              color: PaperPalette.light,
              size: 48,
            ),
          ),
          Transform.rotate(
            angle: -0.12,
            child: Container(width: 150, height: 22, color: PaperPalette.paper),
          ),
          const Positioned(
            bottom: 38,
            child: Text(
              'THE FIRST FOLD',
              style: TextStyle(
                color: PaperPalette.paper,
                fontSize: 11,
                letterSpacing: 2,
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

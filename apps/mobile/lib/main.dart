import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'gameplay/level_screen.dart';
import 'campaign/campaign_controller.dart';
import 'campaign/campaign_page.dart';
import 'gameplay/movement_test_room_screen.dart';
import 'presentation/home_motion.dart';
import 'presentation/wanderfold_home_scene.dart';
import 'gameplay/level_menu.dart';
import 'presentation/paper_theme.dart';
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
  late final _routes = _HomeRouteObserver(_routeChanged);
  final _homeMotion = HomeMotionController();
  bool _scheduled = false;

  bool get _foreground =>
      WidgetsBinding.instance.lifecycleState == null ||
      WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _preferences.addListener(_syncHomeMotion);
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
    _syncHomeMotion();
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

  void _routeChanged() {
    _syncHomeMotion();
    _scheduleLink();
  }

  void _syncHomeMotion() => unawaited(
    _homeMotion.setActive(
      _routes.atHome &&
          _foreground &&
          !_preferences.value.reducedMotion &&
          !WidgetsBinding
              .instance
              .platformDispatcher
              .accessibilityFeatures
              .disableAnimations,
    ),
  );

  @override
  void didChangeAccessibilityFeatures() => _syncHomeMotion();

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
      await _homeMotion.prepareNavigation();
      if (!mounted) return;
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
      await _homeMotion.prepareNavigation();
      if (!mounted) return;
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
    motion: _homeMotion,
  );

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _preferences.removeListener(_syncHomeMotion);
    _homeMotion.dispose();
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
      title: 'Wanderfold',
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
      theme: paperTheme(),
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
    this.motion,
  });
  final PlaytestServices playtests;
  final PlaytestLinkInbox links;
  final CampaignController campaign;
  final PublicPlayServices publicPlay;
  final PublicLinkInbox publicLinks;
  final HomeMotionController? motion;

  Future<void> _open(BuildContext context, Widget page) async {
    await motion?.prepareNavigation();
    if (context.mounted) {
      await Navigator.of(context)
          .push(MaterialPageRoute<void>(builder: (_) => page));
    }
  }

  Future<void> _journey(BuildContext context) async {
    await motion?.prepareNavigation();
    if (context.mounted) await openOfficialJourney(context, campaign);
  }

  Widget _workshop(BuildContext context) => _HomeMenuPage(
    title: 'Workshop',
    children: [
      const Text('Explore community stages or enter an author’s playtest.'),
      ListTile(
        leading: const Icon(Icons.public),
        title: const Text('Published stages'),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => _open(context, PublicPlayPage(services: publicPlay)),
      ),
      ListTile(
        leading: const Icon(Icons.qr_code),
        title: const Text('Enter workshop playtest'),
        subtitle: const Text(
          'Scan a QR code, enter a PIN or paste a verified link.',
        ),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => _open(context, PlaytestPage(services: playtests)),
      ),
      ListTile(
        leading: const Icon(Icons.grid_view),
        title: const Text('Built-in workshop sample'),
        subtitle: const Text('Included offline demo.'),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => _open(context, const BundledLevelPage(workshop: true)),
      ),
    ],
  );
  Widget _more(BuildContext context) => _HomeMenuPage(
    title: 'More',
    children: [
      Text('Wanderfold', style: Theme.of(context).textTheme.headlineMedium),
      const Text(
        'A little traveller. A borrowed light. Find your footing in a painted world.',
      ),
      const SizedBox(height: 16),
      const Text(
        'Touch controls',
        style: TextStyle(fontWeight: FontWeight.bold),
      ),
      const Text(
        'Touch and slide in the movement half to steer. Hold the circular button to jump; release for a shorter jump. In Alpine Ascent, slide up or down to climb. The Colours Along the Way uses the sparkle button to interact. Settings → Controls adjusts size, opacity, placement and control sides.',
      ),
      if (kDebugMode) ...[
        const Divider(height: 32),
        const Text('Development tools'),
        ListTile(
          title: const Text('Begin · The first fold'),
          onTap: () => _open(context, const BundledLevelPage()),
        ),
        ListTile(
          title: const Text('Open Sensor Studio'),
          onTap: () => _open(
            context,
            SensorLabPage(
              motionSensitivity:
                  PreferencesScope.maybeOf(context)?.value.motionSensitivity ??
                  100,
            ),
          ),
        ),
        ListTile(
          title: const Text('Open Movement Test Room'),
          onTap: () => _open(context, const MovementTestRoomScreen()),
        ),
      ],
    ],
  );
  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: Listenable.merge([links, publicLinks]),
    builder: (context, _) => WanderfoldHomeScene(
      motion: motion,
      entries: [
        HomeEntry(
          'Play official levels',
          Icons.auto_stories_outlined,
          () => _journey(context),
        ),
        HomeEntry(
          'Workshop',
          Icons.explore_outlined,
          () => _open(context, _workshop(context)),
        ),
        HomeEntry(
          'Settings',
          Icons.tune,
          () => _open(
            context,
            PreferencesPage(controller: PreferencesScope.maybeOf(context)!),
          ),
        ),
        HomeEntry(
          'More',
          Icons.more_horiz,
          () => _open(context, _more(context)),
        ),
      ],
      notice: links.hasInvalidLink || publicLinks.invalid
          ? TextButton.icon(
              icon: const Icon(Icons.info_outline),
              label: const Text(
                'Link notice',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              onPressed: () => showDialog<void>(
                context: context,
                builder: (context) => LevelMenuDialog(
                  title: 'Link notice',
                  footer: FilledButton(
                    onPressed: () {
                      links.dismissInvalidLink();
                      publicLinks.dismiss();
                      Navigator.pop(context);
                    },
                    child: const Text('Dismiss link notice'),
                  ),
                  children: [
                    if (links.hasInvalidLink)
                      const Text(
                        'This playtest link is not supported. Ask the author for a new link or use the workshop PIN.',
                      ),
                    if (publicLinks.invalid)
                      const Text(
                        'This public stage link is not supported. Open a fixed version from Published stages.',
                      ),
                  ],
                ),
              ),
            )
          : null,
    ),
  );
}

class _HomeMenuPage extends StatelessWidget {
  const _HomeMenuPage({required this.title, required this.children});
  final String title;
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(title)),
    body: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 720),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: children,
            ),
          ),
        ),
      ),
    ),
  );
}

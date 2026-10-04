import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';

import '../gameplay/control_layout.dart';
import '../gameplay/input/touch_input_adapter.dart';
import '../gameplay/level_menu.dart';
import '../gameplay/thumb_controls.dart';
import '../presentation/paper_palette.dart';
import '../presentation/platform_layout.dart';
import '../presentation/pasture_preview.dart';
import 'player_preferences.dart';
import 'preferences_controller.dart';

class ControlsPage extends StatefulWidget {
  const ControlsPage({super.key, required this.controller});
  final PreferencesController controller;
  @override
  State<ControlsPage> createState() => _ControlsPageState();
}

class _ControlsPageState extends State<ControlsPage> {
  late PlayerPreferences _draft, _baseline;
  final _previewInput = TouchInputAdapter();
  bool _saving = false;
  String? _status;
  final _stickScroll = ScrollController();
  final _actionScroll = ScrollController();

  @override
  void dispose() {
    _stickScroll.dispose();
    _actionScroll.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    _draft = _baseline = widget.controller.value;
  }

  String _controls(PlayerPreferences p) => [
    p.joystickDiameter,
    p.actionDiameter,
    p.joystickOpacity,
    p.actionOpacity,
    p.actionX,
    p.actionY,
    p.mirrorControls,
    p.tapToHold,
  ].join('|');
  bool get _dirty => _controls(_draft) != _controls(_baseline);
  void _edit(PlayerPreferences p) {
    if (_saving) return;
    setState(() {
      _draft = p;
      _status = null;
    });
  }

  Future<bool> _save() async {
    if (_saving) return false;
    setState(() {
      _saving = true;
      _status = 'Saving controls…';
    });
    final success = await widget.controller.saveControls(_draft);
    if (!mounted) return success;
    setState(() {
      _saving = false;
      if (success) _baseline = _draft;
      _status = success
          ? 'Saved on this device.'
          : widget.controller.controlsError ?? widget.controller.error ?? 'Controls could not be saved. Retry loading Settings, then retry Save.';
    });
    return success;
  }

  Future<void> _back() async {
    if (_saving) return;
    if (!_dirty) {
      Navigator.pop(context);
      return;
    }
    final choice = await showDialog<String>(
      context: context,
      builder: (context) => LevelMenuDialog(
        title: 'Keep your adjustments?',
        footer: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            FilledButton(
              onPressed: () => Navigator.pop(context, 'save'),
              child: const Text('Save and leave'),
            ),
            OutlinedButton(
              onPressed: () => Navigator.pop(context, 'discard'),
              child: const Text('Discard and leave'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Keep editing'),
            ),
          ],
        ),
        children: const [Text('Your preview has unsaved changes.')],
      ),
    );
    if (!mounted) return;
    if (choice == 'discard' || (choice == 'save' && await _save())) {
      if (mounted) Navigator.pop(context);
    }
  }

  List<Widget> _adjustments(
    bool stick,
    ValueChanged<PlayerPreferences> change,
  ) {
    final p = _draft;
    final diameter = stick ? p.joystickDiameter : p.actionDiameter;
    final opacity = stick ? p.joystickOpacity : p.actionOpacity;
    return [
      Row(
        children: [
          SizedBox(
            width: 62,
            child: Text(
              'Size\n${diameter.round()}',
              style: const TextStyle(fontSize: 12),
            ),
          ),
          Expanded(
            child: Slider(
              key: ValueKey(stick ? 'joystick-size' : 'action-size'),
              semanticFormatterCallback: (v) => '${v.round()} logical pixels',
              min: 56,
              max: stick ? 144 : 128,
              value: diameter,
              onChanged: _saving
                  ? null
                  : (v) => change(
                      stick
                          ? p.copyWith(joystickDiameter: v)
                          : p.copyWith(actionDiameter: v),
                    ),
            ),
          ),
        ],
      ),
      Row(
        children: [
          SizedBox(
            width: 62,
            child: Text(
              'Opacity\n${(opacity * 100).round()}%',
              style: const TextStyle(fontSize: 12),
            ),
          ),
          Expanded(
            child: Slider(
              key: ValueKey(stick ? 'joystick-opacity' : 'action-opacity'),
              semanticFormatterCallback: (v) => '${(v * 100).round()} percent',
              min: .25,
              max: 1,
              value: opacity,
              onChanged: _saving
                  ? null
                  : (v) => change(
                      stick
                          ? p.copyWith(joystickOpacity: v)
                          : p.copyWith(actionOpacity: v),
                    ),
            ),
          ),
        ],
      ),
      if (!stick)
        const Text('Drag to position.', style: TextStyle(fontSize: 12)),
    ];
  }

  Future<void> _openAdjustments(bool stick) => showDialog<void>(
    context: context,
    builder: (context) => StatefulBuilder(
      builder: (context, refresh) => LevelMenuDialog(
        title: stick ? 'Joystick' : 'Action button',
        footer: TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Back to preview'),
        ),
        children: _adjustments(stick, (next) {
          _edit(next);
          refresh(() {});
        }),
      ),
    ),
  );

  Widget _inspector(bool stick, double width, double height, bool compact) {
    final name = stick ? 'Joystick' : 'Action button';
    if (compact) {
      return Tooltip(
        message: '$name size and opacity',
        child: OutlinedButton(
          key: ValueKey(stick ? 'joystick-adjustments' : 'action-adjustments'),
          style: OutlinedButton.styleFrom(
            backgroundColor: PaperPalette.paper.withValues(alpha: .94),
          ),
          onPressed: _saving ? null : () => _openAdjustments(stick),
          child: Text(stick ? 'Joystick' : 'Action'),
        ),
      );
    }
    final scroll = stick ? _stickScroll : _actionScroll;
    return SizedBox(
      width: width,
      height: height,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: PaperPalette.paper.withValues(alpha: .94),
          border: Border.all(color: PaperPalette.ink),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Scrollbar(
          controller: scroll,
          thumbVisibility: true,
          child: SingleChildScrollView(
            controller: scroll,
            padding: const EdgeInsets.all(10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(name, style: const TextStyle(fontWeight: FontWeight.bold)),
                ..._adjustments(stick, _edit),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _options() => SizedBox(
    height: 50,
    child: SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          FilterChip(
            label: const Text(
              'Swap control sides',
              style: TextStyle(fontSize: 14),
            ),
            selected: _draft.mirrorControls,
            onSelected: _saving
                ? null
                : (v) => _edit(_draft.copyWith(mirrorControls: v)),
          ),
          const SizedBox(width: 8),
          Tooltip(
            message: 'Drag and release to keep moving. Repeat that direction or tap neutral to stop. Tap Jump again to release.',
            child: FilterChip(
              label: const Text('Tap to hold', style: TextStyle(fontSize: 14)),
              selected: _draft.tapToHold,
              onSelected: _saving
                  ? null
                  : (v) => _edit(_draft.copyWith(tapToHold: v)),
            ),
          ),
        ],
      ),
    ),
  );

  Widget _actions() => Row(
    children: [
      Expanded(
        child: FilledButton(
          style: adaptiveAndroidMenus
              ? FilledButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                )
              : null,
          onPressed: _saving || widget.controller.loading ? null : _save,
          child: Text(
            _saving ? 'Saving…' : 'Save',
            maxLines: adaptiveAndroidMenus ? 1 : null,
          ),
        ),
      ),
      const SizedBox(width: 8),
      Expanded(
        child: OutlinedButton(
          style: adaptiveAndroidMenus
              ? OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                )
              : null,
          onPressed: _saving || !_dirty
              ? null
              : () => setState(() {
                  _draft = _baseline;
                  _status = 'Restored saved controls.';
                }),
          child: Text('Undo', maxLines: adaptiveAndroidMenus ? 1 : null),
        ),
      ),
      const SizedBox(width: 8),
      Expanded(
        child: OutlinedButton(
          style: adaptiveAndroidMenus
              ? OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                )
              : null,
          onPressed: _saving ? null : _back,
          child: Text('Back', maxLines: adaptiveAndroidMenus ? 1 : null),
        ),
      ),
    ],
  );

  Widget _footer() => Container(
    width: double.infinity,
    decoration: const BoxDecoration(
      color: PaperPalette.paper,
      border: Border(top: BorderSide(color: PaperPalette.ink, width: 2)),
    ),
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
    child: LayoutBuilder(
      builder: (context, c) {
        final scale = MediaQuery.textScalerOf(context).scale(14) / 14;
        // Reserve space for labels and padding instead of allocating a fixed
        // percentage, which wrapped Undo on dense Android displays.
        final actionWidth = 3 * (64 * scale + 24) + 16;
        final wide = adaptiveAndroidMenus
            ? c.maxWidth >= actionWidth + 340 * scale + 8
            : c.maxWidth >= 650 && scale * 14 <= 20;
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (_status != null)
              Tooltip(
                message: _status!,
                child: Text(
                  _status!,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  key: const ValueKey('controls-status'),
                ),
              ),
            if (wide)
              Row(
                children: [
                  Expanded(
                    flex: adaptiveAndroidMenus ? 1 : 3,
                    child: _options(),
                  ),
                  const SizedBox(width: 8),
                  if (adaptiveAndroidMenus)
                    SizedBox(width: actionWidth, child: _actions())
                  else
                    Expanded(flex: 2, child: _actions()),
                ],
              )
            else ...[
              _options(),
              _actions(),
            ],
          ],
        );
      },
    ),
  );

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_dirty && !_saving,
    onPopInvokedWithResult: (didPop, _) {
      if (!didPop) _back();
    },
    child: Scaffold(
      body: Stack(
        fit: StackFit.expand,
        children: [
          const Positioned.fill(child: PasturePreview()),
          SafeArea(
            child: DecoratedBox(
              decoration: BoxDecoration(
                border: Border.all(color: PaperPalette.ink, width: 2),
              ),
              child: Column(
                children: [
                  Container(
                    width: double.infinity,
                    color: PaperPalette.paper,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 4,
                    ),
                    child: const Text(
                      'Controls',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 18,
                      ),
                    ),
                  ),
                  Expanded(
                    child: LayoutBuilder(
                      builder: (context, c) {
                        final size = Size(c.maxWidth, c.maxHeight);
                        final layout = ControlLayout(size, _draft);
                        final inspectorHeight = c.maxHeight * .55;
                        final compact =
                            c.maxHeight < (adaptiveAndroidMenus ? 250 : 190) ||
                            MediaQuery.textScalerOf(context).scale(14) > 20;
                        final inspectorWidth = (c.maxWidth * .36).clamp(
                          150.0,
                          310.0,
                        );
                        return Stack(
                          children: [
                            Positioned.fill(
                              child: ExcludeSemantics(
                                child: IgnorePointer(
                                  child: ThumbControls(
                                    input: _previewInput,
                                    preferences: _draft,
                                    preview: true,
                                    tapToHold: false,
                                    mirrored: _draft.mirrorControls,
                                    onChanged: () {},
                                    onToggle: (_) {},
                                  ),
                                ),
                              ),
                            ),
                            Positioned.fromRect(
                              rect: layout.actionRect,
                              child: Semantics(
                                label: 'Action position',
                                hint: 'Drag within the action half',
                                customSemanticsActions: {
                                  const CustomSemanticsAction(
                                    label: 'Move left',
                                  ): () => _edit(
                                    layout.placedAt(
                                      layout.actionCenter - const Offset(16, 0),
                                    ),
                                  ),
                                  const CustomSemanticsAction(
                                    label: 'Move right',
                                  ): () => _edit(
                                    layout.placedAt(
                                      layout.actionCenter + const Offset(16, 0),
                                    ),
                                  ),
                                  const CustomSemanticsAction(
                                    label: 'Move up',
                                  ): () => _edit(
                                    layout.placedAt(
                                      layout.actionCenter - const Offset(0, 16),
                                    ),
                                  ),
                                  const CustomSemanticsAction(
                                    label: 'Move down',
                                  ): () => _edit(
                                    layout.placedAt(
                                      layout.actionCenter + const Offset(0, 16),
                                    ),
                                  ),
                                },
                                child: GestureDetector(
                                  key: const ValueKey('action-position'),
                                  behavior: HitTestBehavior.opaque,
                                  onPanUpdate: _saving
                                      ? null
                                      : (e) => _edit(
                                          layout.placedAt(
                                            layout.actionCenter + e.delta,
                                          ),
                                        ),
                                  child: const SizedBox.expand(),
                                ),
                              ),
                            ),
                            Positioned(
                              left: 0,
                              top: 0,
                              child: _inspector(
                                !_draft.mirrorControls,
                                inspectorWidth,
                                inspectorHeight,
                                compact,
                              ),
                            ),
                            Positioned(
                              right: 0,
                              top: 0,
                              child: _inspector(
                                _draft.mirrorControls,
                                inspectorWidth,
                                inspectorHeight,
                                compact,
                              ),
                            ),
                            if (compact)
                              const Positioned(
                                top: 48,
                                left: 0,
                                right: 0,
                                child: IgnorePointer(
                                  child: Center(
                                    child: Text(
                                      'Tap to adjust · drag Action',
                                      style: TextStyle(
                                        fontSize: 12,
                                        backgroundColor: PaperPalette.paper,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        );
                      },
                    ),
                  ),
                  _footer(),
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

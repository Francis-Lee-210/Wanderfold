import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';

import '../gameplay/control_layout.dart';
import '../gameplay/input/touch_input_adapter.dart';
import '../gameplay/level_menu.dart';
import '../gameplay/thumb_controls.dart';
import '../presentation/paper_palette.dart';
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
      Text('Size · ${diameter.round()}'),
      Slider(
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
      Text('Opacity · ${(opacity * 100).round()}%'),
      Slider(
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
      if (!stick) const Text('Drag the circle within its half of the scene.'),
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

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_dirty && !_saving,
    onPopInvokedWithResult: (didPop, _) {
      if (!didPop) _back();
    },
    child: Scaffold(
      appBar: AppBar(
        title: const Text('Controls'),
        leading: IconButton(
          onPressed: _saving ? null : _back,
          tooltip: 'Back to Settings',
          icon: const Icon(Icons.arrow_back),
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: LayoutBuilder(
                builder: (context, c) {
                  final size = Size(c.maxWidth, c.maxHeight);
                  final layout = ControlLayout(size, _draft);
                  final inspectorHeight = c.maxHeight * .48;
                  final compact =
                      c.maxHeight < 240 ||
                      MediaQuery.textScalerOf(context).scale(14) > 20;
                  final inspectorWidth = (c.maxWidth * .28).clamp(130.0, 240.0);
                  return Stack(
                    children: [
                      const Positioned.fill(child: PasturePreview()),
                      Positioned.fill(
                        child: ExcludeSemantics(
                          child: IgnorePointer(
                            child: ThumbControls(
                              input: _previewInput,
                              preferences: _draft,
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
                            const CustomSemanticsAction(label: 'Move up'): () =>
                                _edit(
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
                        left: 8,
                        top: 8,
                        child: _inspector(
                          !_draft.mirrorControls,
                          inspectorWidth,
                          inspectorHeight,
                          compact,
                        ),
                      ),
                      Positioned(
                        right: 8,
                        top: 8,
                        child: _inspector(
                          _draft.mirrorControls,
                          inspectorWidth,
                          inspectorHeight,
                          compact,
                        ),
                      ),
                    ],
                  );
                },
              ),
            ),
            DecoratedBox(
              decoration: const BoxDecoration(
                color: PaperPalette.paper,
                border: Border(
                  top: BorderSide(color: PaperPalette.ink, width: 2),
                ),
              ),
              child: SizedBox(
                width: double.infinity,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 4,
                  ),
                  child: Column(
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
                      SizedBox(
                        height: 50,
                        child: SingleChildScrollView(
                          scrollDirection: Axis.horizontal,
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              FilterChip(
                                label: const Text(
                                  'Swap control sides',
                                  style: TextStyle(fontSize: 14),
                                ),
                                selected: _draft.mirrorControls,
                                onSelected: _saving
                                    ? null
                                    : (v) => _edit(
                                        _draft.copyWith(mirrorControls: v),
                                      ),
                              ),
                              const SizedBox(width: 12),
                              Tooltip(
                                message: 'Drag and release to keep moving. Repeat that direction or tap a neutral joystick to stop. Tap Jump again to release it.',
                                child: FilterChip(
                                  label: const Text(
                                    'Tap to hold',
                                    style: TextStyle(fontSize: 14),
                                  ),
                                  selected: _draft.tapToHold,
                                  onSelected: _saving
                                      ? null
                                      : (v) => _edit(
                                          _draft.copyWith(tapToHold: v),
                                        ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      Row(
                        children: [
                          Expanded(
                            child: FilledButton(
                              onPressed: _saving || widget.controller.loading
                                  ? null
                                  : _save,
                              child: Text(_saving ? 'Saving…' : 'Save'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: OutlinedButton(
                              onPressed: _saving || !_dirty
                                  ? null
                                  : () => setState(() {
                                      _draft = _baseline;
                                      _status =
                                          'Restored the last saved controls.';
                                    }),
                              child: const Text('Undo'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: TextButton(
                              onPressed: _saving ? null : _back,
                              child: const Text('Back'),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

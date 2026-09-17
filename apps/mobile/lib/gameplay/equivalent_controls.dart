import 'package:flutter/material.dart';

import '../levels/component_catalogue.dart';
import '../presentation/paper_palette.dart';
import 'compass_dial.dart';
import 'compass_direction.dart';
import 'input/equivalent_world_input.dart';

/// A separate input surface: touching these controls never moves the player.
class EquivalentControls extends StatefulWidget {
  const EquivalentControls({super.key, required this.input});
  final EquivalentWorldInput input;
  @override
  State<EquivalentControls> createState() => _EquivalentControlsState();
}

class _EquivalentControlsState extends State<EquivalentControls> {
  late ChannelSource _selected = widget.input.sources.first;
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final input = widget.input;
    final metadata = ComponentCatalogue.standard.channels[_selected]!;
    final label = metadata['label']! as String;
    final enabled = input.enabled(_selected);
    return Material(
      color: PaperPalette.paper.withValues(alpha: .95),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: PaperPalette.ink.withValues(alpha: .3)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          InkWell(
            onTap: () => setState(() {
              _expanded = !_expanded;
            }),
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Row(
                children: [
                  const Icon(Icons.tune, size: 18),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      'Equivalent controls · ${input.enabledCount} on',
                      style: const TextStyle(fontSize: 12),
                    ),
                  ),
                  if (input.enabledCount > 0)
                    IconButton(
                      tooltip: 'Stop equivalent input',
                      onPressed: () => setState(input.clear),
                      icon: const Icon(Icons.stop_circle_outlined, size: 20),
                      visualDensity: VisualDensity.compact,
                    ),
                  Icon(
                    _expanded ? Icons.expand_less : Icons.expand_more,
                    size: 18,
                  ),
                ],
              ),
            ),
          ),
          if (_expanded) ...[
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              child: Row(
                children: [
                  Expanded(
                    child: DropdownButton<ChannelSource>(
                      value: _selected,
                      isExpanded: true,
                      isDense: true,
                      items: [
                        for (final source in input.sources)
                          DropdownMenuItem(
                            value: source,
                            child: Text(
                              ComponentCatalogue
                                      .standard
                                      .channels[source]!['label']!
                                  as String,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 12),
                            ),
                          ),
                      ],
                      onChanged: (source) {
                        if (source != null) setState(() => _selected = source);
                      },
                    ),
                  ),
                  Semantics(
                    label: 'Enable $label equivalent input',
                    child: Switch(
                      value: enabled,
                      onChanged: (value) =>
                          setState(() => input.setEnabled(_selected, value)),
                    ),
                  ),
                ],
              ),
            ),
            if (input.isPulse(_selected))
              FilledButton.tonal(
                onPressed: enabled ? () => input.pulse(_selected) : null,
                child: Text('Send $label'),
              )
            else if (_selected == ChannelSource.heading)
              Row(
                children: [
                  SizedBox.square(
                    dimension: 120,
                    child: CompassDial(
                      value: input.value(_selected),
                      onChanged: enabled
                          ? (value) =>
                                setState(() => input.setValue(_selected, value))
                          : null,
                    ),
                  ),
                  const Expanded(
                    child: Padding(
                      padding: EdgeInsets.only(right: 10),
                      child: Text(
                        'Drag to turn. Match the gold arc on the beacon.',
                        style: TextStyle(fontSize: 12),
                      ),
                    ),
                  ),
                ],
              )
            else
              Slider(
                value: input.value(_selected).toDouble(),
                min: (metadata['min']! as int).toDouble(),
                max: (metadata['max']! as int).toDouble(),
                label: '${input.value(_selected)}',
                semanticFormatterCallback: (value) => '$label ${value.round()}',
                onChanged: enabled
                    ? (value) => setState(
                        () => input.setValue(_selected, value.round()),
                      )
                    : null,
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 0, 10, 8),
              child: Text(
                input.isPulse(_selected)
                    ? 'One tap sends one event. Enter the marked area.'
                    : _selected == ChannelSource.heading
                    ? '${compassDirection(input.value(_selected))} · Direction held. Enter the marked area.'
                    : '${input.value(_selected)} · Value held until disabled. Enter the marked area.',
                style: const TextStyle(fontSize: 10),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

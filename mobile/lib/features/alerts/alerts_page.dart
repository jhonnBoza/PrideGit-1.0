import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import 'package:contexto_mobile/core/api.dart';
import 'package:contexto_mobile/core/async_list.dart';
import 'package:contexto_mobile/core/teams.dart';
import 'package:contexto_mobile/core/ui.dart';

const _levels = {'duplicate': 'Trabajo repetido', 'partial': 'Se cruzan en parte'};
const _statuses = {
  'new': 'Nueva',
  'seen': 'Conversada',
  'dismissed': 'Descartada',
  'confirmed': 'Confirmada',
};
const _actions = {
  'confirmed': (label: 'Sí, es repetido', icon: CupertinoIcons.checkmark_alt, color: AppColors.red),
  'seen': (label: 'Ya lo hablamos', icon: CupertinoIcons.chat_bubble_fill, color: AppColors.solid),
  'dismissed': (label: 'No es repetido', icon: CupertinoIcons.xmark, color: AppColors.raised),
};

class AlertsPage extends StatefulWidget {
  const AlertsPage({super.key, required this.onChanged});

  /// Avisa que cambió una alerta, para actualizar el punto de la barra.
  final VoidCallback onChanged;

  @override
  State<AlertsPage> createState() => _AlertsPageState();
}

class _AlertsPageState extends State<AlertsPage> {
  bool _onlyNew = true;

  Future<void> _open(JsonMap alert, VoidCallback reload) async {
    final status = await showSheet<String>(context, (context) => _detail(context, alert));
    if (status == null) return;
    try {
      await Api.request('/api/alerts/${alert['id']}', method: 'PATCH', body: {'status': status});
      reload();
      widget.onChanged();
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message);
    }
  }

  List<Widget> _detail(BuildContext context, JsonMap alert) {
    final items = [alert['item'], alert['related']].cast<JsonMap>();
    return [
      Group(
        title: _levels[alert['overlap_level']] ?? 'Relacionado',
        children: [
          for (final item in items)
            RowTile(
              leading: kindIcon(item['kind'] as String?),
              above: '${kindLabels[item['kind']] ?? 'Tarea'} de ${authorOf(item)}',
              title: item['title'] as String,
            ),
        ],
      ),
      Group(
        title: 'Por qué te aviso',
        children: [
          RowTile(
            leading: const Icon(CupertinoIcons.sparkles, color: AppColors.accent),
            title: alert['reason'] as String,
          ),
          if (alert['suggestion'] != null)
            RowTile(
              leading: const Icon(CupertinoIcons.lightbulb, color: AppColors.amber),
              title: alert['suggestion'] as String,
            ),
        ],
      ),
      Group(
        children: [
          for (final action in _actions.entries)
            if (action.key != alert['status'])
              RowTile(
                leading: IconTile(action.value.icon, action.value.color),
                title: action.value.label,
                onTap: () => Navigator.pop(context, action.key),
              ),
        ],
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    return AsyncList(
      header: [
        const LargeTitle('Alertas'),
        Pills(
          options: const {true: 'Nuevas', false: 'Todas'},
          selected: _onlyNew,
          onChanged: (value) => setState(() => _onlyNew = value),
        ),
      ],
      load: () async => ((await Api.request('/api/alerts'))['alerts'] as List).cast<JsonMap>(),
      builder: (all, reload) {
        final alerts = all.where((a) => !_onlyNew || a['status'] == 'new').toList();
        if (alerts.isEmpty) {
          return const EmptyState(
            icon: CupertinoIcons.bell,
            color: AppColors.green,
            title: 'Todo en orden',
            text: 'Si alguien empieza algo que ya se está haciendo, te aviso aquí.',
          );
        }
        return Group(
          children: [
            for (final alert in alerts)
              RowTile(
                leading: CircleAvatar(
                  radius: 15,
                  backgroundColor:
                      alert['overlap_level'] == 'duplicate' ? AppColors.red : AppColors.amber,
                  child: const Icon(CupertinoIcons.exclamationmark, size: 16, color: Colors.black),
                ),
                above: '${_levels[alert['overlap_level']] ?? 'Relacionado'} · ${_statuses[alert['status']]}',
                title: (alert['item'] as JsonMap)['title'] as String,
                subtitle: 'Se parece a «${(alert['related'] as JsonMap)['title']}»',
                trailing: Text(shortAgo(alert['created_at'] as String), style: mutedStyle),
                onTap: () => _open(alert, reload),
              ),
          ],
        );
      },
    );
  }
}

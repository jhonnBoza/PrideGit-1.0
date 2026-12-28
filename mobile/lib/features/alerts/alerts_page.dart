import 'package:flutter/material.dart';

import '../../core/api.dart';
import '../../core/async_list.dart';

const _levels = {'duplicate': 'Duplicado', 'partial': 'Solapamiento parcial'};
const _statuses = {
  'new': 'Nueva',
  'seen': 'Conversada',
  'dismissed': 'Descartada',
  'confirmed': 'Confirmada',
};
const _actions = {'confirmed': 'Confirmar', 'seen': 'Ya lo hablé', 'dismissed': 'Descartar'};

class AlertsPage extends StatelessWidget {
  const AlertsPage({super.key});

  Future<void> _setStatus(BuildContext context, Object? id, String status, VoidCallback reload) async {
    try {
      await Api.request('/api/alerts/$id', method: 'PATCH', body: {'status': status});
      reload();
    } on ApiException catch (e) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  @override
  Widget build(BuildContext context) {
    return AsyncList(
      emptyText: 'Sin alertas: nadie está repitiendo trabajo.',
      load: () async =>
          ((await Api.request('/api/alerts'))['alerts'] as List).cast<Map<String, dynamic>>(),
      itemBuilder: (alert, reload) {
        final items = [alert['item'], alert['related']].cast<Map<String, dynamic>>();
        return Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${_levels[alert['overlap_level']] ?? 'Relacionado'} · ${_statuses[alert['status']]}',
                  style: Theme.of(context).textTheme.titleSmall,
                ),
                for (final item in items)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(item['title'] as String),
                    subtitle: Text(authorOf(item)),
                  ),
                Text(alert['reason'] as String),
                if (alert['suggestion'] != null)
                  Text(
                    alert['suggestion'] as String,
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                Wrap(
                  children: [
                    for (final action in _actions.entries)
                      if (action.key != alert['status'])
                        TextButton(
                          onPressed: () => _setStatus(context, alert['id'], action.key, reload),
                          child: Text(action.value),
                        ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

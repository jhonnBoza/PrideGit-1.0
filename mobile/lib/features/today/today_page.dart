import 'package:flutter/material.dart';

import '../../core/api.dart';
import '../../core/async_list.dart';

const _statuses = {'todo': 'Por hacer', 'active': 'En curso', 'done': 'Hecho'};

class TodayPage extends StatefulWidget {
  const TodayPage({super.key});

  @override
  State<TodayPage> createState() => _TodayPageState();
}

class _TodayPageState extends State<TodayPage> {
  final _title = TextEditingController();
  final _list = GlobalKey<AsyncListState>();
  bool _saving = false;

  @override
  void dispose() {
    _title.dispose();
    super.dispose();
  }

  Future<void> _add() async {
    if (_title.text.trim().length < 3 || _saving) return;
    setState(() => _saving = true);
    String message;
    try {
      final result = await Api.request(
        '/api/work-items',
        method: 'POST',
        body: {'title': _title.text.trim()},
      );
      final alerts = (result['alerts'] as List).length;
      message = result['checked'] != true
          ? 'Guardado, pero no se pudo revisar.'
          : alerts == 0
              ? 'Guardado. Sin duplicados.'
              : 'Ojo: hay trabajo parecido. Mira Alertas.';
      _title.clear();
      await _list.currentState?.reload();
    } on ApiException catch (e) {
      message = e.message;
    }
    if (!mounted) return;
    setState(() => _saving = false);
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(12),
          child: TextField(
            controller: _title,
            maxLength: 140,
            onSubmitted: (_) => _add(),
            decoration: InputDecoration(
              labelText: '¿En qué trabajas hoy?',
              border: const OutlineInputBorder(),
              suffixIcon: _saving
                  ? const Padding(
                      padding: EdgeInsets.all(12),
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : IconButton(onPressed: _add, icon: const Icon(Icons.send)),
            ),
          ),
        ),
        Expanded(
          child: AsyncList(
            key: _list,
            emptyText: 'Todavía no hay nada. Registra lo primero.',
            load: () async => ((await Api.request('/api/work-items'))['items'] as List)
                .cast<Map<String, dynamic>>(),
            itemBuilder: (item, _) => Card(
              child: ListTile(
                leading: CircleAvatar(child: Text(authorOf(item)[0].toUpperCase())),
                title: Text(item['title'] as String),
                subtitle: Text('${authorOf(item)} · ${_statuses[item['status']] ?? 'Descartado'}'),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

import 'package:flutter/material.dart';

import 'package:contexto_mobile/core/api.dart';
import 'package:contexto_mobile/core/async_list.dart';
import 'package:contexto_mobile/core/teams.dart';
import 'package:contexto_mobile/core/ui.dart';
import 'package:contexto_mobile/features/today/my_day_page.dart';
import 'package:flutter/cupertino.dart';

const _statuses = {'todo': 'Por hacer', 'active': 'En curso', 'done': 'Hecho', 'dropped': 'Descartado'};

class TodayPage extends StatefulWidget {
  const TodayPage({super.key, required this.onOpenTeam});

  final ValueChanged<String> onOpenTeam;

  @override
  State<TodayPage> createState() => _TodayPageState();
}

class _TodayPageState extends State<TodayPage> {
  final _title = TextEditingController();
  final _list = GlobalKey<AsyncListState>();
  String _filter = 'open';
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
              ? 'Guardado. No encontré trabajo parecido.'
              : 'Ojo: hay trabajo parecido. Mira Alertas.';
      _title.clear();
      await _list.currentState?.reload();
    } on ApiException catch (e) {
      message = e.message;
    }
    if (!mounted) return;
    setState(() => _saving = false);
    showMessage(context, message);
  }

  Future<void> _openMyDay() async {
    final teamId = await Navigator.of(context).push(
      MaterialPageRoute<String>(builder: (_) => const MyDayPage()),
    );
    if (teamId != null) widget.onOpenTeam(teamId);
    await _list.currentState?.reload(); // pudo cerrar tareas de este equipo
  }

  Future<void> _changeStatus(JsonMap item) async {
    final status = await showSheet<String>(
      context,
      (context) => [
        Group(
          title: item['title'] as String,
          children: [
            for (final option in _statuses.entries)
              RowTile(
                leading: taskIcon(option.key),
                title: option.value,
                trailing: option.key == item['status']
                    ? const Icon(CupertinoIcons.checkmark_alt, color: AppColors.accent)
                    : null,
                onTap: () => Navigator.pop(context, option.key),
              ),
          ],
        ),
      ],
    );
    if (status == null || status == item['status']) return;
    try {
      await Api.request('/api/work-items/${item['id']}', method: 'PATCH', body: {'status': status});
      await _list.currentState?.reload();
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message);
    }
  }

  bool _matches(JsonMap item) => switch (_filter) {
        'mine' => (item['assignee_id'] ?? item['author_id']) == myId && item['status'] != 'dropped',
        'done' => item['status'] == 'done',
        _ => item['status'] == 'todo' || item['status'] == 'active',
      };

  @override
  Widget build(BuildContext context) {
    return AsyncList(
      key: _list,
      header: [
        const LargeTitle('Inicio'),
        SendField(
          controller: _title,
          hint: '¿En qué trabajas hoy?',
          tooltip: 'Agregar tarea',
          maxLength: 140,
          busy: _saving,
          onSend: _add,
        ),
        const SizedBox(height: 16),
        Group(
          children: [
            RowTile(
              leading: const IconTile(CupertinoIcons.calendar, AppColors.solid),
              title: 'Mi día',
              subtitle: 'Lo que te toca en todos tus grupos',
              trailing: chevron,
              onTap: _openMyDay,
            ),
          ],
        ),
        Pills(
          options: const {'open': 'Pendientes', 'mine': 'Mías', 'done': 'Hechas'},
          selected: _filter,
          onChanged: (filter) => setState(() => _filter = filter),
        ),
      ],
      load: () async =>
          ((await Api.request('/api/work-items'))['items'] as List).cast<JsonMap>(),
      builder: (all, _) {
        final items = all.where(_matches).toList();
        if (items.isEmpty) {
          return const EmptyState(
            icon: CupertinoIcons.checkmark_circle,
            title: 'Nada por aquí',
            text: 'Escribe arriba en qué trabajas y la IA revisa si alguien ya lo hace.',
          );
        }
        return Group(
          children: [
            for (final item in items)
              RowTile(
                leading: taskIcon(item['status'] as String?),
                title: item['title'] as String,
                subtitle:
                    '${(item['assignee'] as JsonMap?)?['display_name'] ?? authorOf(item)} · ${_statuses[item['status']]}',
                trailing: Text(shortAgo(item['created_at'] as String), style: mutedStyle),
                onTap: () => _changeStatus(item),
              ),
          ],
        );
      },
    );
  }
}

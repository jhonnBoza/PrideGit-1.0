import 'package:contexto_mobile/core/async_list.dart';
import 'package:contexto_mobile/core/teams.dart';
import 'package:contexto_mobile/core/ui.dart';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

const _buckets = {
  'late': 'Vencidas',
  'today': 'Para hoy',
  'week': 'Próximos 7 días',
  'later': 'Más adelante',
  'none': 'Sin fecha',
};

/// Mis tareas de todos los grupos. Al cerrarse devuelve el equipo que la
/// persona quiso abrir, si eligió uno.
class MyDayPage extends StatefulWidget {
  const MyDayPage({super.key});

  @override
  State<MyDayPage> createState() => _MyDayPageState();
}

class _MyDayPageState extends State<MyDayPage> {
  final _list = GlobalKey<AsyncListState>();

  Future<void> _setStatus(JsonMap task, String status) async {
    try {
      await MyTeams.setMyTaskStatus(task['id'] as String, status);
      await _list.currentState?.reload();
      if (!mounted || status != 'done') return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Hecho: ${task['title']}'),
          action: SnackBarAction(
            label: 'Deshacer',
            onPressed: () => _setStatus(task, task['status'] as String),
          ),
        ),
      );
    } catch (_) {
      if (mounted) showMessage(context, 'No se pudo cambiar. Intenta de nuevo.');
    }
  }

  Future<void> _open(JsonMap task) async {
    final choice = await showSheet<String>(
      context,
      (context) => [
        Group(
          title: task['title'] as String,
          children: [
            RowTile(
              leading: taskIcon('done'),
              title: 'Marcar como hecha',
              onTap: () => Navigator.pop(context, 'done'),
            ),
            RowTile(
              leading: taskIcon(task['status'] == 'active' ? 'todo' : 'active'),
              title: task['status'] == 'active' ? 'Dejar por hacer' : 'Empezar ahora',
              onTap: () => Navigator.pop(context, task['status'] == 'active' ? 'todo' : 'active'),
            ),
            RowTile(
              leading: const Icon(CupertinoIcons.arrow_right_circle, color: AppColors.accent, size: 22),
              title: 'Ir a ${task['team_name']}',
              onTap: () => Navigator.pop(context, 'open'),
            ),
          ],
        ),
      ],
    );
    if (choice == null || !mounted) return;
    if (choice == 'open') {
      Navigator.pop(context, task['team_id'] as String);
    } else {
      await _setStatus(task, choice);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: AsyncList(
          key: _list,
          header: [
            Align(
              alignment: Alignment.centerLeft,
              child: Glass(
                child: IconButton(
                  tooltip: 'Volver',
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(CupertinoIcons.chevron_back),
                ),
              ),
            ),
            const LargeTitle('Mi día'),
          ],
          load: MyTeams.myDay,
          builder: (tasks, _) {
            if (tasks.isEmpty) {
              return const EmptyState(
                icon: CupertinoIcons.checkmark_circle,
                color: AppColors.green,
                title: 'Estás al día',
                text: 'No tienes tareas pendientes en ninguno de tus grupos.',
              );
            }
            return Column(
              children: [
                for (final bucket in _buckets.entries)
                  if (tasks.any((task) => task['bucket'] == bucket.key))
                    Group(
                      title: bucket.value,
                      children: [
                        for (final task in tasks.where((task) => task['bucket'] == bucket.key)) _row(task),
                      ],
                    ),
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _row(JsonMap task) {
    final due = task['due_date'] as String?;
    return RowTile(
      leading: taskIcon(task['status'] as String?),
      above: task['team_name'] as String,
      title: task['title'] as String,
      subtitle: task['project_name'] as String?,
      trailing: due == null
          ? null
          : Text(
              '${due.substring(8)}/${due.substring(5, 7)}',
              style: mutedStyle.copyWith(color: task['bucket'] == 'late' ? AppColors.red : null),
            ),
      onTap: () => _open(task),
    );
  }
}

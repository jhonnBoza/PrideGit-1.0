import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import 'package:contexto_mobile/core/teams.dart';
import 'package:contexto_mobile/core/ui.dart';

/// Perfil de solo lectura: portada, foto, información y en qué está.
class ProfilePage extends StatefulWidget {
  const ProfilePage({super.key, required this.person});

  final JsonMap person;

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  late final Future<List<JsonMap>> _tasks = MyTeams.tasksOf(widget.person['id'] as String);

  Future<void> _signOut() async {
    Navigator.of(context).popUntil((route) => route.isFirst);
    await signOut();
  }

  @override
  Widget build(BuildContext context) {
    final person = widget.person;
    final skills = (person['skills'] as List).cast<String>();
    final github = person['github_username'] as String?;

    return Scaffold(
      body: ListView(
        padding: EdgeInsets.zero,
        children: [
          _cover(context),
          const SizedBox(height: 10),
          Text(
            person['display_name'] as String,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800),
          ),
          Text(
            '${person['title'] ?? 'Sin rol indicado'} · ${person['role'] == 'lead' ? 'Líder' : 'Integrante'}',
            textAlign: TextAlign.center,
            style: mutedStyle.copyWith(fontSize: 16),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 24, 16, 32),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Group(
                  title: 'Información',
                  children: [
                    RowTile(
                      leading: const IconTile(CupertinoIcons.person_fill, AppColors.solid),
                      title: person['bio'] as String? ?? 'Todavía no escribió nada sobre sí.',
                    ),
                    if (github != null)
                      RowTile(
                        leading: const IconTile(CupertinoIcons.chevron_left_slash_chevron_right, AppColors.raised),
                        title: github,
                        subtitle: 'GitHub',
                      ),
                  ],
                ),
                if (skills.isNotEmpty)
                  Group(
                    title: 'Pregúntale sobre',
                    children: [
                      Padding(
                        padding: const EdgeInsets.all(16),
                        child: SizedBox(
                          width: double.infinity,
                          child: Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [for (final skill in skills) _Tag(skill)],
                          ),
                        ),
                      ),
                    ],
                  ),
                FutureBuilder(
                  future: _tasks,
                  builder: (context, snapshot) {
                    final tasks = snapshot.data;
                    if (tasks == null) {
                      return snapshot.hasError
                          ? const Text('No se pudieron cargar sus tareas.', style: mutedStyle)
                          : const Center(child: CupertinoActivityIndicator());
                    }
                    return Column(
                      children: [
                        _tasksGroup('Ahora está en', tasks, 'active'),
                        _tasksGroup('Ya terminó', tasks, 'done'),
                      ],
                    );
                  },
                ),
                if (person['id'] == myId)
                  Group(
                    children: [
                      CupertinoButton(
                        onPressed: _signOut,
                        child: const Center(
                          child: Text('Cerrar sesión', style: TextStyle(color: AppColors.red)),
                        ),
                      ),
                    ],
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _cover(BuildContext context) {
    // El mismo color de portada que en la web.
    final id = widget.person['id'] as String;
    final hue = (int.parse(id.substring(0, 6), radix: 16) % 360).toDouble();
    final top = MediaQuery.paddingOf(context).top;
    return SizedBox(
      height: 220 + top,
      child: Stack(
        alignment: Alignment.bottomCenter,
        children: [
          Positioned.fill(
            bottom: 62,
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    HSLColor.fromAHSL(1, hue, 0.65, 0.45).toColor(),
                    HSLColor.fromAHSL(1, (hue + 60) % 360, 0.65, 0.35).toColor(),
                  ],
                ),
              ),
            ),
          ),
          CircleAvatar(
            radius: 62,
            backgroundColor: AppColors.canvas,
            child: PersonAvatar(widget.person, radius: 57),
          ),
          Positioned(
            top: top + 8,
            left: 16,
            child: Glass(
              child: IconButton(
                tooltip: 'Volver',
                onPressed: () => Navigator.of(context).pop(),
                icon: const Icon(CupertinoIcons.chevron_back),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _tasksGroup(String title, List<JsonMap> tasks, String status) {
    final shown = tasks.where((task) => task['status'] == status).take(8).toList();
    return Group(
      title: title,
      children: [
        if (shown.isEmpty) RowTile(leading: taskIcon(null), title: 'Nada registrado'),
        for (final task in shown) RowTile(leading: taskIcon(status), title: task['title'] as String),
      ],
    );
  }
}

class _Tag extends StatelessWidget {
  const _Tag(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: AppColors.accent.withValues(alpha: 0.14),
          borderRadius: BorderRadius.circular(16),
        ),
        child: Text(text, style: const TextStyle(color: AppColors.accent, fontWeight: FontWeight.w600)),
      );
}

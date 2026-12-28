import 'package:contexto_mobile/core/api.dart';
import 'package:contexto_mobile/core/teams.dart';
import 'package:contexto_mobile/core/ui.dart';
import 'package:flutter/material.dart';

const _dueDays = {null: 'Sin fecha', 0: 'Hoy', 1: 'Mañana', 7: 'En 7 días'};

/// Convierte un mensaje del chat en tarea o decisión. Al guardar cierra la hoja
/// y devuelve el texto que se le muestra a la persona.
class FromMessage extends StatefulWidget {
  const FromMessage({super.key, required this.body, required this.author, required this.members, required this.teamId});

  final String body;
  final String author;
  final List<JsonMap> members;
  final String teamId;

  @override
  State<FromMessage> createState() => _FromMessageState();
}

class _FromMessageState extends State<FromMessage> {
  late final _title = TextEditingController(text: widget.body.characters.take(140).toString());
  List<JsonMap> _projects = [];
  bool _isTask = true;
  String? _project;
  String? _assignee = myId;
  int? _due;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadProjects();
  }

  @override
  void dispose() {
    _title.dispose();
    super.dispose();
  }

  Future<void> _loadProjects() async {
    try {
      final projects = await MyTeams.projects();
      if (!mounted) return;
      setState(() {
        _projects = projects;
        _project = projects.firstOrNull?['id'] as String?;
      });
    } catch (_) {
      if (mounted) setState(() => _error = 'No se pudieron cargar los proyectos.');
    }
  }

  Future<void> _save() async {
    final title = _title.text.trim();
    if (title.length < 3) return setState(() => _error = 'Escribe al menos 3 letras.');
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final message = _isTask ? await _saveTask(title) : await _saveDecision(title);
      if (mounted) Navigator.pop(context, message);
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _error = error is ApiException ? error.message : 'No se pudo guardar. Intenta de nuevo.';
      });
    }
  }

  Future<String> _saveTask(String title) async {
    final due = _due;
    final result = await Api.request('/api/work-items', method: 'POST', body: {
      'title': title,
      // Repetir el mismo texto empeora la comparación con otras tareas.
      if (widget.body != title) 'description': widget.body.characters.take(1000).toString(),
      'project_id': ?_project,
      'assignee_id': ?_assignee,
      if (due != null) 'due_date': isoDate(DateTime.now().add(Duration(days: due))),
      'status': 'todo',
    });
    if (result['checked'] != true) return 'Tarea creada, pero no se pudo revisar si está repetida.';
    return (result['alerts'] as List).isEmpty
        ? 'Tarea creada. No encontré trabajo parecido.'
        : 'Tarea creada. Ojo: hay trabajo parecido. Mira Alertas.';
  }

  Future<String> _saveDecision(String title) async {
    await MyTeams.addDecision(
      teamId: widget.teamId,
      projectId: _project,
      title: title,
      decidedBy: widget.author,
    );
    return 'Decisión guardada en la memoria del equipo.';
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Pills(
          options: const {true: 'Tarea', false: 'Decisión'},
          selected: _isTask,
          onChanged: (value) => setState(() => _isTask = value),
        ),
        Group(
          title: _isTask ? '¿Qué hay que hacer?' : '¿Qué se decidió?',
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              child: TextField(
                controller: _title,
                minLines: 1,
                maxLines: 4,
                maxLength: 140,
                decoration: const InputDecoration(border: InputBorder.none, counterText: ''),
              ),
            ),
          ],
        ),
        const _Label('Proyecto'),
        Pills<String?>(
          options: {
            for (final project in _projects) project['id'] as String: project['name'] as String,
            null: 'Sin proyecto',
          },
          selected: _project,
          onChanged: (value) => setState(() => _project = value),
        ),
        if (_isTask) ...[
          const _Label('Responsable'),
          Pills<String?>(
            options: {
              for (final person in widget.members)
                person['id'] as String: person['id'] == myId ? 'Yo' : person['display_name'] as String,
            },
            selected: _assignee,
            onChanged: (value) => setState(() => _assignee = value),
          ),
          const _Label('Fecha límite'),
          Pills<int?>(
            options: _dueDays,
            selected: _due,
            onChanged: (value) => setState(() => _due = value),
          ),
        ],
        if (_error != null)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Text(_error!, style: const TextStyle(color: AppColors.red)),
          ),
        FilledButton(
          onPressed: _saving ? null : _save,
          style: FilledButton.styleFrom(
            backgroundColor: AppColors.solid,
            foregroundColor: Colors.white,
            minimumSize: const Size.fromHeight(52),
          ),
          child: Text(_saving ? 'Guardando…' : 'Guardar'),
        ),
        const Padding(
          padding: EdgeInsets.symmetric(vertical: 14),
          child: Text('La IA no lee el chat, pero sí lo que guardes aquí.', style: mutedStyle),
        ),
      ],
    );
  }
}

class _Label extends StatelessWidget {
  const _Label(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
        child: Text(text, style: mutedStyle),
      );
}

import 'package:contexto_mobile/core/api.dart';
import 'package:contexto_mobile/core/teams.dart';
import 'package:contexto_mobile/core/ui.dart';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

const _examples = [
  '¿En qué está trabajando cada persona?',
  '¿Qué decisiones tomamos y por qué?',
  '¿Qué problemas siguen abiertos?',
];

/// Pregunta al equipo. La respuesta y sus citas vienen de la API.
class ChatPage extends StatefulWidget {
  const ChatPage({super.key});

  @override
  State<ChatPage> createState() => _ChatPageState();
}

class _ChatPageState extends State<ChatPage> {
  final _question = TextEditingController();
  final List<({String question, String answer, List<JsonMap> sources})> _turns = [];
  String? _pending;

  @override
  void dispose() {
    _question.dispose();
    super.dispose();
  }

  Future<void> _ask([String? example]) async {
    final question = example ?? _question.text.trim();
    if (question.length < 3 || _pending != null) return;
    _question.clear();
    setState(() => _pending = question);
    try {
      final last = _turns.length > 4 ? _turns.sublist(_turns.length - 4) : _turns;
      final reply = await Api.request(
        '/api/chat',
        method: 'POST',
        body: {
          'question': question,
          'history': [
            for (final turn in last) {'question': turn.question, 'answer': turn.answer},
          ],
        },
      );
      final sources = (reply['sources'] as List).cast<JsonMap>();
      if (!mounted) return;
      setState(() => _turns.add((
            question: question,
            answer: reply['answer'] as String,
            sources: sources,
          )));
    } on ApiException catch (e) {
      if (!mounted) return;
      _question.text = question;
      showMessage(context, e.message);
    } finally {
      if (mounted) setState(() => _pending = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final pending = _pending;
    return Column(
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
            children: [
              const LargeTitle('Preguntar'),
              if (_turns.isEmpty && pending == null) ...[
                const EmptyState(
                  icon: CupertinoIcons.sparkles,
                  title: 'Pregúntale a la memoria del equipo',
                  text: 'Respondo con tareas, commits, decisiones y notas, y te muestro de dónde lo saqué.',
                ),
                Group(
                  children: [
                    for (final example in _examples)
                      RowTile(
                        leading: const Icon(CupertinoIcons.chat_bubble_text, color: AppColors.accent),
                        title: example,
                        onTap: () => _ask(example),
                      ),
                  ],
                ),
              ],
              for (final turn in _turns) ...[
                _mine(turn.question),
                Align(alignment: Alignment.centerLeft, child: Bubble(child: SelectableText(turn.answer))),
                const SizedBox(height: 12),
                if (turn.sources.isNotEmpty)
                  Group(
                    children: [
                      for (final source in turn.sources)
                        RowTile(
                          leading: kindIcon(source['kind'] as String?),
                          title: source['title'] as String,
                          subtitle: [
                            kindLabels[source['kind']] ?? 'Tarea',
                            ?source['author'],
                            shortAgo(source['happened_at'] as String),
                          ].join(' · '),
                        ),
                    ],
                  ),
              ],
              if (pending != null) ...[
                _mine(pending),
                const Align(
                  alignment: Alignment.centerLeft,
                  child: Bubble(child: CupertinoActivityIndicator()),
                ),
              ],
            ],
          ),
        ),
        Padding(
          padding: EdgeInsets.fromLTRB(16, 4, 16, MediaQuery.paddingOf(context).bottom + 4),
          child: SendField(
            controller: _question,
            hint: 'Pregúntale al equipo',
            tooltip: 'Preguntar',
            maxLength: 500,
            busy: pending != null,
            onSend: _ask,
          ),
        ),
      ],
    );
  }

  Widget _mine(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Align(alignment: Alignment.centerRight, child: Bubble(mine: true, child: Text(text))),
      );
}

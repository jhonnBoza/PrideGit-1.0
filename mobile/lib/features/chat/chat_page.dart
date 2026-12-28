import 'package:flutter/material.dart';

import '../../core/api.dart';

/// Pregunta al equipo. La respuesta y sus citas vienen de la API.
class ChatPage extends StatefulWidget {
  const ChatPage({super.key});

  @override
  State<ChatPage> createState() => _ChatPageState();
}

class _ChatPageState extends State<ChatPage> {
  final _question = TextEditingController();
  final List<({String question, String answer, List<String> sources})> _turns = [];
  String? _pending;

  @override
  void dispose() {
    _question.dispose();
    super.dispose();
  }

  Future<void> _ask() async {
    final question = _question.text.trim();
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
      final sources = (reply['sources'] as List).cast<Map<String, dynamic>>();
      if (!mounted) return;
      setState(() => _turns.add((
            question: question,
            answer: reply['answer'] as String,
            sources: [for (final source in sources) source['title'] as String],
          )));
    } on ApiException catch (e) {
      if (!mounted) return;
      _question.text = question;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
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
            padding: const EdgeInsets.all(12),
            children: [
              if (_turns.isEmpty && pending == null)
                const Padding(
                  padding: EdgeInsets.all(24),
                  child: Text(
                    'Pregunta por tareas, decisiones o avances. Ej.: ¿qué problemas siguen abiertos?',
                    textAlign: TextAlign.center,
                  ),
                ),
              for (final turn in _turns) ...[
                _Bubble(turn.question, mine: true),
                _Bubble(
                  turn.sources.isEmpty
                      ? turn.answer
                      : '${turn.answer}\n\nBasado en:\n${turn.sources.map((s) => '• $s').join('\n')}',
                ),
              ],
              if (pending != null) ...[
                _Bubble(pending, mine: true),
                const LinearProgressIndicator(),
              ],
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(12),
          child: TextField(
            controller: _question,
            onSubmitted: (_) => _ask(),
            decoration: InputDecoration(
              labelText: 'Pregúntale al equipo',
              border: const OutlineInputBorder(),
              suffixIcon: IconButton(
                tooltip: 'Preguntar',
                onPressed: _ask,
                icon: const Icon(Icons.send),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble(this.text, {this.mine = false});

  final String text;
  final bool mine;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: Card(
        color: mine ? colors.primaryContainer : null,
        child: Padding(padding: const EdgeInsets.all(12), child: Text(text)),
      ),
    );
  }
}

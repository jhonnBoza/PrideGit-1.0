import 'package:contexto_mobile/core/teams.dart';
import 'package:contexto_mobile/core/ui.dart';
import 'package:contexto_mobile/features/team_chat/from_message.dart';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// Chat del equipo en tiempo real. Va directo a Supabase porque necesita
/// Realtime; RLS limita los mensajes al equipo de la persona.
class TeamChatPage extends StatefulWidget {
  const TeamChatPage({super.key, required this.members, required this.teamId});

  final List<JsonMap> members;
  final String teamId;

  @override
  State<TeamChatPage> createState() => _TeamChatPageState();
}

class _TeamChatPageState extends State<TeamChatPage> {
  final _supabase = Supabase.instance.client;
  final _text = TextEditingController();
  late final Stream<List<JsonMap>> _messages = _supabase
      .from('messages')
      .stream(primaryKey: ['id'])
      .order('created_at', ascending: false)
      .limit(100);
  bool _sending = false;

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final body = _text.text.trim();
    if (body.isEmpty || _sending) return;
    setState(() => _sending = true);
    try {
      await _supabase.from('messages').insert({'body': body});
      _text.clear();
    } catch (_) {
      if (!mounted) return;
      showMessage(context, 'No se pudo enviar. Intenta de nuevo.');
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _convert(String body, String author) async {
    final result = await showSheet<String>(
      context,
      (_) => [FromMessage(body: body, author: author, members: widget.members, teamId: widget.teamId)],
    );
    if (result != null && mounted) showMessage(context, result);
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Padding(padding: EdgeInsets.fromLTRB(16, 8, 16, 0), child: LargeTitle('Chat')),
        Expanded(
          child: StreamBuilder(
            stream: _messages,
            builder: (context, snapshot) {
              final messages = snapshot.data;
              if (messages == null) {
                return Center(
                  child: snapshot.hasError
                      ? const Text('No se pudo cargar el chat.', style: mutedStyle)
                      : const CupertinoActivityIndicator(),
                );
              }
              if (messages.isEmpty) {
                return const SingleChildScrollView(
                  child: EmptyState(
                    icon: CupertinoIcons.chat_bubble_2,
                    title: 'Todavía no hay mensajes',
                    text: 'Saluda a tu equipo. Mantén presionado un mensaje para volverlo tarea.',
                  ),
                );
              }
              return ListView.builder(
                reverse: true, // el más nuevo queda abajo
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                itemCount: messages.length,
                itemBuilder: (context, index) => _message(context, messages[index]),
              );
            },
          ),
        ),
        Padding(
          padding: EdgeInsets.fromLTRB(16, 4, 16, MediaQuery.paddingOf(context).bottom + 4),
          child: SendField(
            controller: _text,
            hint: 'Mensaje para tu equipo',
            tooltip: 'Enviar',
            maxLength: 2000,
            busy: _sending,
            onSend: _send,
          ),
        ),
      ],
    );
  }

  Widget _message(BuildContext context, JsonMap message) {
    final mine = message['author_id'] == myId;
    final author = widget.members.where((p) => p['id'] == message['author_id']).firstOrNull ??
        const {'display_name': 'Ya no está'};
    final sentAt = DateTime.parse(message['created_at'] as String).toLocal();
    final time = TimeOfDay.fromDateTime(sentAt).format(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        mainAxisAlignment: mine ? MainAxisAlignment.end : MainAxisAlignment.start,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          if (!mine) ...[PersonAvatar(author, radius: 15), const SizedBox(width: 8)],
          Flexible(
            child: Semantics(
              onLongPressHint: 'Guardar como tarea o decisión',
              child: GestureDetector(
                onLongPress: () => _convert(message['body'] as String, author['display_name'] as String),
                child: Bubble(
                  mine: mine,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        mine ? time : '${author['display_name']} · $time',
                        style: TextStyle(fontSize: 12, color: mine ? Colors.white70 : AppColors.muted),
                      ),
                      Text(message['body'] as String, style: const TextStyle(fontSize: 16)),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

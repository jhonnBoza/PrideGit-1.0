import 'package:supabase_flutter/supabase_flutter.dart';

typedef JsonMap = Map<String, dynamic>;

String? get myId => Supabase.instance.client.auth.currentUser?.id;

Future<void> signOut() => Supabase.instance.client.auth.signOut();

/// "2026-12-28", en la hora del teléfono.
String isoDate(DateTime date) => date.toIso8601String().substring(0, 10);

/// Mis equipos, cuál está activo y quiénes lo integran. RLS solo deja ver los propios.
class MyTeams {
  const MyTeams(this.teams, this.activeId, this.members);

  final List<JsonMap> teams;
  final String? activeId;
  final List<JsonMap> members;

  JsonMap? get me => members.where((person) => person['id'] == myId).firstOrNull;

  static SupabaseClient get _db => Supabase.instance.client;

  static Future<MyTeams> load() async {
    // Todos mis equipos con sus conteos (personas, pendientes, alertas).
    final teams = (await _db.rpc('my_teams') as List).cast<JsonMap>();
    final me = await _db.from('profiles').select('team_id').eq('id', myId!).single();
    final activeId = me['team_id'] as String?;
    return MyTeams(teams, activeId, activeId == null ? [] : await membersOf(activeId));
  }

  static Future<void> switchTo(String id) => _db.rpc('switch_team', params: {'p_team': id});

  /// Integrantes del equipo activo, con su rol en él.
  static Future<List<JsonMap>> membersOf(String teamId) async {
    final rows = await _db
        .from('team_members')
        .select(
          'role, profile:profiles(id, display_name, title, bio, skills, github_username, avatar_url)',
        )
        .eq('team_id', teamId);
    final members = [
      for (final row in rows) {...row['profile'] as JsonMap, 'role': row['role']},
    ];
    members.sort((a, b) => (a['display_name'] as String).compareTo(b['display_name'] as String));
    return members;
  }

  static Future<bool> hasNewAlerts() async =>
      (await _db.from('alerts').select('id').eq('status', 'new').limit(1)).isNotEmpty;

  /// Mis tareas pendientes de todos mis equipos, ya agrupadas por fecha.
  static Future<List<JsonMap>> myDay() async =>
      (await _db.rpc('my_day', params: {'p_today': isoDate(DateTime.now())}) as List).cast<JsonMap>();

  static Future<void> setMyTaskStatus(String id, String status) =>
      _db.rpc('set_my_task_status', params: {'p_item': id, 'p_status': status});

  static Future<List<JsonMap>> projects() =>
      _db.from('projects').select('id, name').order('created_at', ascending: false);

  static Future<void> addDecision({
    required String teamId,
    required String? projectId,
    required String title,
    required String decidedBy,
  }) =>
      _db.from('decisions').insert({
        'team_id': teamId,
        'author_id': myId,
        'project_id': projectId,
        'title': title,
        'decided_by': decidedBy,
      });

  /// Tareas de una persona: asignadas a ella, o creadas por ella sin responsable.
  static Future<List<JsonMap>> tasksOf(String id) => _db
      .from('work_items')
      .select('id, title, status')
      .neq('source', 'github')
      .or('assignee_id.eq.$id,and(assignee_id.is.null,author_id.eq.$id)')
      .order('updated_at', ascending: false);
}

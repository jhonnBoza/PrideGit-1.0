import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'core/teams.dart';
import 'core/ui.dart';
import 'features/alerts/alerts_page.dart';
import 'features/chat/chat_page.dart';
import 'features/login/login_page.dart';
import 'features/people/people_page.dart';
import 'features/people/profile_page.dart';
import 'features/team_chat/team_chat_page.dart';
import 'features/today/today_page.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // Valores públicos, desde env.json (--dart-define-from-file).
  await Supabase.initialize(
    url: const String.fromEnvironment('SUPABASE_URL'),
    publishableKey: const String.fromEnvironment('SUPABASE_KEY'),
  );
  runApp(const ContextoApp());
}

class ContextoApp extends StatelessWidget {
  const ContextoApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'PrideGit',
      debugShowCheckedModeBanner: false,
      theme: appTheme(),
      home: AnnotatedRegion(
        value: SystemUiOverlayStyle.light,
        child: StreamBuilder<AuthState>(
          stream: Supabase.instance.client.auth.onAuthStateChange,
          builder: (context, _) => Supabase.instance.client.auth.currentSession == null
              ? const LoginPage()
              : const HomePage(),
        ),
      ),
    );
  }
}

const _tabs = [
  (icon: CupertinoIcons.house_fill, label: 'Inicio'),
  (icon: CupertinoIcons.bell_fill, label: 'Alertas'),
  (icon: CupertinoIcons.chat_bubble_2_fill, label: 'Chat'),
  (icon: CupertinoIcons.sparkles, label: 'Preguntar'),
  (icon: CupertinoIcons.person_2_fill, label: 'Equipo'),
];

IconData _teamIcon(String kind) => switch (kind.toLowerCase()) {
      'estudios' => CupertinoIcons.book_fill,
      'trabajo' => CupertinoIcons.briefcase_fill,
      'amigos' => CupertinoIcons.heart_fill,
      _ => CupertinoIcons.person_3_fill,
    };

String _teamDetail(JsonMap team) {
  final alerts = team['new_alerts'] as int;
  return [
    team['kind'],
    team['open_tasks'] == 1 ? '1 pendiente' : '${team['open_tasks']} pendientes',
    if (alerts > 0) alerts == 1 ? '1 alerta' : '$alerts alertas',
  ].join(' · ');
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  int _index = 0;
  MyTeams? _mine;
  bool _failed = false;
  bool _hasAlerts = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final mine = await MyTeams.load();
      if (!mounted) return;
      setState(() {
        _mine = mine;
        _failed = false;
      });
      await _checkAlerts();
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    }
  }

  Future<void> _checkAlerts() async {
    try {
      final hasAlerts = await MyTeams.hasNewAlerts();
      if (mounted) setState(() => _hasAlerts = hasAlerts);
    } catch (_) {
      // El punto es solo un aviso: sin él, la app sigue sirviendo.
    }
  }

  void _openTab(int index) {
    setState(() => _index = index);
    _checkAlerts();
  }

  Future<void> _switchTo(String id) async {
    try {
      await MyTeams.switchTo(id);
      await _load();
    } catch (_) {
      if (mounted) showMessage(context, 'No se pudo cambiar de equipo.');
    }
  }

  Future<void> _chooseTeam() async {
    await _load(); // para mostrar los conteos al día
    final mine = _mine;
    if (mine == null || !mounted) return;
    final id = await showSheet<String>(
      context,
      (context) => [
        Group(
          title: 'Mis equipos',
          children: [
            for (final team in mine.teams)
              RowTile(
                leading: IconTile(_teamIcon(team['kind'] as String), AppColors.solid),
                title: team['name'] as String,
                subtitle: _teamDetail(team),
                trailing: team['id'] == mine.activeId
                    ? const Icon(CupertinoIcons.checkmark_alt, color: AppColors.accent)
                    : null,
                onTap: () => Navigator.pop(context, team['id'] as String),
              ),
          ],
        ),
        const Padding(
          padding: EdgeInsets.only(bottom: 20),
          child: Text(
            'Cada equipo tiene sus propias tareas, chat y alertas. Crea o únete a otro desde la web.',
            textAlign: TextAlign.center,
            style: mutedStyle,
          ),
        ),
      ],
    );
    if (id != null && id != mine.activeId) await _switchTo(id);
  }

  @override
  Widget build(BuildContext context) {
    final mine = _mine;
    final ready = mine?.activeId != null;
    return Scaffold(
      extendBody: true, // el contenido pasa por detrás de la barra de vidrio
      body: SafeArea(
        bottom: false,
        child: ready
            ? Column(
                children: [
                  _topBar(mine!),
                  Expanded(child: _page(mine)),
                ],
              )
            : _withoutTeam(),
      ),
      bottomNavigationBar: ready ? _FloatingBar(index: _index, dot: _hasAlerts, onTap: _openTab) : null,
    );
  }

  Widget _topBar(MyTeams mine) {
    final team = mine.teams.firstWhere((t) => t['id'] == mine.activeId);
    final me = mine.me;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
      child: Row(
        children: [
          Expanded(
            child: Align(
              alignment: Alignment.centerLeft,
              child: Semantics(
                button: true,
                label: 'Cambiar de equipo',
                child: GestureDetector(
                  onTap: _chooseTeam,
                  child: Glass(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(_teamIcon(team['kind'] as String), size: 18, color: AppColors.accent),
                          const SizedBox(width: 8),
                          Flexible(
                            child: Text(
                              team['name'] as String,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                            ),
                          ),
                          const SizedBox(width: 6),
                          const Icon(CupertinoIcons.chevron_down, size: 14, color: AppColors.muted),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 12),
          if (me != null)
            Semantics(
              button: true,
              label: 'Mi perfil',
              child: GestureDetector(
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => ProfilePage(person: me)),
                ),
                child: PersonAvatar(me, radius: 22),
              ),
            ),
        ],
      ),
    );
  }

  /// La key con el equipo hace que cada pantalla se recargue al cambiarlo.
  Widget _page(MyTeams mine) {
    final key = ValueKey('${mine.activeId}-$_index');
    return switch (_index) {
      0 => TodayPage(key: key, onOpenTeam: _switchTo),
      1 => AlertsPage(key: key, onChanged: _checkAlerts),
      2 => TeamChatPage(key: key, members: mine.members, teamId: mine.activeId!),
      3 => ChatPage(key: key),
      _ => PeoplePage(key: key, teamId: mine.activeId!),
    };
  }

  Widget _withoutTeam() {
    if (_mine == null && !_failed) return const Center(child: CupertinoActivityIndicator());
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          EmptyState(
            icon: CupertinoIcons.person_3_fill,
            title: _failed ? 'No se pudieron cargar tus equipos' : 'Todavía no tienes equipo',
            text: _failed ? 'Revisa tu conexión.' : 'Crea uno o únete con un código desde la web.',
          ),
          CupertinoButton(onPressed: _load, child: const Text('Reintentar')),
          CupertinoButton(onPressed: signOut, child: const Text('Cerrar sesión')),
        ],
      ),
    );
  }
}

/// Barra inferior flotante de vidrio.
class _FloatingBar extends StatelessWidget {
  const _FloatingBar({required this.index, required this.dot, required this.onTap});

  final int index;
  final bool dot;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      minimum: const EdgeInsets.fromLTRB(16, 8, 16, 12),
      child: Glass(
        radius: 36,
        child: Padding(
          padding: const EdgeInsets.all(5),
          child: Row(
            children: [
              for (final (i, tab) in _tabs.indexed)
                Expanded(
                  child: Semantics(
                    button: true,
                    selected: i == index,
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () => onTap(i),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 220),
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        decoration: BoxDecoration(
                          color: i == index ? Colors.black.withValues(alpha: 0.45) : Colors.transparent,
                          borderRadius: BorderRadius.circular(30),
                        ),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Badge(
                              isLabelVisible: i == 1 && dot,
                              smallSize: 9,
                              backgroundColor: AppColors.accent,
                              child: Icon(
                                tab.icon,
                                size: 24,
                                color: i == index ? AppColors.accent : AppColors.text,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              tab.label,
                              maxLines: 1,
                              textScaler: TextScaler.noScaling,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: i == index ? AppColors.accent : AppColors.text,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

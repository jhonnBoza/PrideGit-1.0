import 'package:flutter/material.dart';

import 'package:contexto_mobile/core/async_list.dart';
import 'package:contexto_mobile/core/teams.dart';
import 'package:contexto_mobile/core/ui.dart';
import 'profile_page.dart';

class PeoplePage extends StatelessWidget {
  const PeoplePage({super.key, required this.teamId});

  final String teamId;

  @override
  Widget build(BuildContext context) {
    return AsyncList(
      header: const [LargeTitle('Equipo')],
      load: () => MyTeams.membersOf(teamId),
      builder: (people, _) => Group(
        title: people.length == 1 ? '1 persona' : '${people.length} personas',
        dividerIndent: 60,
        children: [
          for (final person in people)
            RowTile(
              leading: PersonAvatar(person, radius: 16),
              title: '${person['display_name']}${person['id'] == myId ? ' (tú)' : ''}',
              subtitle: '${person['title'] ?? 'Sin rol indicado'}${person['role'] == 'lead' ? ' · Líder' : ''}',
              trailing: chevron,
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => ProfilePage(person: person)),
              ),
            ),
        ],
      ),
    );
  }
}

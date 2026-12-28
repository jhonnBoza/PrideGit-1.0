import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import 'teams.dart';
import 'ui.dart';

/// Pantalla con cabecera y una lista que se carga, con sus estados de carga y
/// error. Deslizar hacia abajo recarga.
class AsyncList extends StatefulWidget {
  const AsyncList({super.key, required this.load, required this.builder, this.header = const []});

  final Future<List<JsonMap>> Function() load;
  final List<Widget> header;

  /// Recibe todo lo cargado; así cada pantalla filtra y muestra su vacío.
  final Widget Function(List<JsonMap> items, VoidCallback reload) builder;

  @override
  State<AsyncList> createState() => AsyncListState();
}

class AsyncListState extends State<AsyncList> {
  List<JsonMap>? _items;
  Object? _error;

  @override
  void initState() {
    super.initState();
    reload();
  }

  Future<void> reload() async {
    try {
      final items = await widget.load();
      if (!mounted) return;
      setState(() {
        _items = items;
        _error = null;
      });
    } catch (error) {
      if (mounted) setState(() => _error = error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final items = _items;
    return RefreshIndicator.adaptive(
      onRefresh: reload,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(16, 8, 16, MediaQuery.paddingOf(context).bottom + 16),
        children: [
          ...widget.header,
          if (_error != null)
            const EmptyState(
              icon: CupertinoIcons.wifi_slash,
              color: AppColors.red,
              title: 'No se pudo cargar',
              text: 'Desliza hacia abajo para intentar de nuevo.',
            )
          else if (items == null)
            const Padding(padding: EdgeInsets.all(48), child: CupertinoActivityIndicator())
          else
            widget.builder(items, reload),
        ],
      ),
    );
  }
}

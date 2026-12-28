import 'package:flutter/material.dart';

/// Lista que carga de la API, con estados de carga, error y vacío.
class AsyncList extends StatefulWidget {
  const AsyncList({
    super.key,
    required this.load,
    required this.itemBuilder,
    required this.emptyText,
  });

  final Future<List<Map<String, dynamic>>> Function() load;
  final Widget Function(Map<String, dynamic> item, VoidCallback reload) itemBuilder;
  final String emptyText;

  @override
  State<AsyncList> createState() => AsyncListState();
}

class AsyncListState extends State<AsyncList> {
  late Future<List<Map<String, dynamic>>> _items = widget.load();

  Future<void> reload() async {
    final next = widget.load();
    setState(() => _items = next);
    // El error lo pinta el FutureBuilder.
    await next.then((_) {}, onError: (_) {});
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: reload,
      child: FutureBuilder(
        future: _items,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          final items = snapshot.data;
          if (snapshot.hasError || items == null || items.isEmpty) {
            return ListView(
              padding: const EdgeInsets.all(32),
              children: [
                Text(
                  snapshot.hasError ? '${snapshot.error}' : widget.emptyText,
                  textAlign: TextAlign.center,
                ),
              ],
            );
          }
          return ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: items.length,
            itemBuilder: (context, index) => widget.itemBuilder(items[index], reload),
          );
        },
      ),
    );
  }
}

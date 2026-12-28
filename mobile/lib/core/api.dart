import 'dart:convert';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;
import 'package:supabase_flutter/supabase_flutter.dart';

/// Cliente de la API de la web. Toda la lógica vive en el backend.
class Api {
  // En el navegador se sirve desde la misma web, así que usa su dirección.
  static final baseUrl = kIsWeb ? Uri.base.origin : const String.fromEnvironment('API_URL');

  static Future<Map<String, dynamic>> request(
    String path, {
    String method = 'GET',
    Map<String, Object>? body,
  }) async {
    final token = Supabase.instance.client.auth.currentSession?.accessToken;
    final request = http.Request(method, Uri.parse('$baseUrl$path'))
      ..headers['Authorization'] = 'Bearer $token'
      ..headers['Content-Type'] = 'application/json';
    if (body != null) request.body = jsonEncode(body);

    final http.Response response;
    try {
      final stream = await request.send().timeout(const Duration(seconds: 60));
      response = await http.Response.fromStream(stream);
    } catch (_) {
      throw const ApiException('No se pudo conectar con el servidor.');
    }

    final json = jsonDecode(utf8.decode(response.bodyBytes)) as Map<String, dynamic>;
    if (response.statusCode >= 400) {
      throw ApiException(json['error'] as String? ?? 'Algo salió mal.');
    }
    return json;
  }
}

class ApiException implements Exception {
  const ApiException(this.message);
  final String message;

  @override
  String toString() => message;
}

/// Nombre a mostrar: autor del commit o persona de la app.
String authorOf(Map<String, dynamic> item) =>
    item['external_author'] as String? ??
    (item['author'] as Map<String, dynamic>?)?['display_name'] as String? ??
    'Alguien';

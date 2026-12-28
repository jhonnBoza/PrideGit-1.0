import 'dart:ui';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import 'teams.dart';

/// Los mismos colores que la web en modo oscuro.
abstract final class AppColors {
  static const canvas = Color(0xFF010409);
  static const surface = Color(0xFF12171E);
  static const raised = Color(0xFF212830);
  static const line = Color(0xFF30363D);
  static const text = Color(0xFFF0F6FC);
  static const muted = Color(0xFF9198A1);
  static const accent = Color(0xFF39C5CF);
  static const solid = Color(0xFF0A7D87);
  static const green = Color(0xFF3FB950);
  static const purple = Color(0xFFAB7DF8);
  static const red = Color(0xFFF85149);
  static const amber = Color(0xFFD29922);
}

ThemeData appTheme() {
  return ThemeData(
    brightness: Brightness.dark,
    // Transiciones, rebote al deslizar y tipografía de iPhone.
    platform: TargetPlatform.iOS,
    scaffoldBackgroundColor: AppColors.canvas,
    colorScheme: const ColorScheme.dark(
      primary: AppColors.accent,
      onPrimary: Colors.white,
      surface: AppColors.surface,
      onSurface: AppColors.text,
      error: AppColors.red,
    ),
    snackBarTheme: const SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: AppColors.raised,
      contentTextStyle: TextStyle(color: AppColors.text),
    ),
  );
}

const mutedStyle = TextStyle(color: AppColors.muted, fontSize: 14);

void showMessage(BuildContext context, String text) =>
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));

/// "5min", "3h", "19d".
String shortAgo(String date) {
  final age = DateTime.now().difference(DateTime.parse(date));
  if (age.inMinutes < 1) return 'ahora';
  if (age.inHours < 1) return '${age.inMinutes}min';
  if (age.inDays < 1) return '${age.inHours}h';
  return '${age.inDays}d';
}

/// Superficie de vidrio: desenfoca lo que pasa por detrás.
class Glass extends StatelessWidget {
  const Glass({super.key, required this.child, this.radius = 32});

  final Widget child;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final shape = BorderRadius.circular(radius);
    return ClipRRect(
      borderRadius: shape,
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: AppColors.raised.withValues(alpha: 0.72),
            borderRadius: shape,
            border: Border.all(color: Colors.white.withValues(alpha: 0.12)),
          ),
          child: child,
        ),
      ),
    );
  }
}

/// Título grande, como en las apps de iPhone.
class LargeTitle extends StatelessWidget {
  const LargeTitle(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(4, 12, 4, 14),
        child: Semantics(
          header: true,
          child: Text(text, style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w800, height: 1.1)),
        ),
      );
}

/// Filtros en píldora con desplazamiento horizontal.
class Pills<T> extends StatelessWidget {
  const Pills({super.key, required this.options, required this.selected, required this.onChanged});

  final Map<T, String> options;
  final T selected;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        children: [
          for (final option in options.entries)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: Semantics(
                button: true,
                selected: option.key == selected,
                child: GestureDetector(
                  onTap: () => onChanged(option.key),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 180),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
                    decoration: BoxDecoration(
                      color: option.key == selected ? AppColors.solid : AppColors.raised,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      option.value,
                      style: TextStyle(
                        fontWeight: FontWeight.w600,
                        color: option.key == selected ? Colors.white : AppColors.muted,
                      ),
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

/// Lista agrupada con esquinas redondeadas y separadores.
class Group extends StatelessWidget {
  const Group({super.key, this.title, required this.children, this.dividerIndent = 60});

  final String? title;
  final List<Widget> children;
  final double dividerIndent;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (title != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 0, 4, 10),
              child: Text(title!, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
            ),
          Material(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(22),
            clipBehavior: Clip.antiAlias,
            child: Column(
              children: [
                for (final (index, child) in children.indexed) ...[
                  if (index > 0) Divider(height: 1, thickness: 0.6, indent: dividerIndent, color: AppColors.line),
                  child,
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Fila de una lista: icono o foto, título, detalle y algo al final.
class RowTile extends StatelessWidget {
  const RowTile({
    super.key,
    required this.leading,
    required this.title,
    this.above,
    this.subtitle,
    this.trailing,
    this.onTap,
  });

  final Widget leading;
  final String title;
  final String? above;
  final String? subtitle;
  final Widget? trailing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
        child: Row(
          children: [
            SizedBox(width: 32, child: Center(child: leading)),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (above != null) Text(above!, style: mutedStyle),
                  Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w500)),
                  if (subtitle != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(subtitle!, style: mutedStyle, maxLines: 2, overflow: TextOverflow.ellipsis),
                    ),
                ],
              ),
            ),
            if (trailing != null) Padding(padding: const EdgeInsets.only(left: 10), child: trailing),
          ],
        ),
      ),
    );
  }
}

const chevron = Icon(CupertinoIcons.chevron_forward, size: 16, color: AppColors.muted);

/// Icono blanco sobre un cuadrado de color.
class IconTile extends StatelessWidget {
  const IconTile(this.icon, this.color, {super.key});

  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
        width: 32,
        height: 32,
        decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(8)),
        child: Icon(icon, size: 18, color: Colors.white),
      );
}

/// Estado vacío o de error.
class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.icon, required this.title, this.text, this.color = AppColors.accent});

  final IconData icon;
  final String title;
  final String? text;
  final Color color;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 56),
        child: Column(
          children: [
            CircleAvatar(
              radius: 32,
              backgroundColor: color.withValues(alpha: 0.16),
              child: Icon(icon, size: 28, color: color),
            ),
            const SizedBox(height: 18),
            Text(title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600)),
            if (text != null)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Text(text!, textAlign: TextAlign.center, style: mutedStyle),
              ),
          ],
        ),
      );
}

/// Campo redondeado con botón circular de enviar.
class SendField extends StatelessWidget {
  const SendField({
    super.key,
    required this.controller,
    required this.hint,
    required this.onSend,
    required this.tooltip,
    this.busy = false,
    this.maxLength,
  });

  final TextEditingController controller;
  final String hint;
  final VoidCallback onSend;
  final String tooltip;
  final bool busy;
  final int? maxLength;

  @override
  Widget build(BuildContext context) {
    return Glass(
      radius: 26,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(18, 4, 6, 4),
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: controller,
                maxLength: maxLength,
                minLines: 1,
                maxLines: 4,
                textInputAction: TextInputAction.send,
                onSubmitted: (_) => onSend(),
                decoration: InputDecoration(
                  hintText: hint,
                  hintStyle: const TextStyle(color: AppColors.muted),
                  counterText: '',
                  border: InputBorder.none,
                ),
              ),
            ),
            if (busy)
              const SizedBox(width: 48, height: 48, child: CupertinoActivityIndicator())
            else
              IconButton(
                tooltip: tooltip,
                onPressed: onSend,
                style: IconButton.styleFrom(backgroundColor: AppColors.solid, foregroundColor: Colors.white),
                icon: const Icon(CupertinoIcons.arrow_up, size: 20),
              ),
          ],
        ),
      ),
    );
  }
}

/// Burbuja de conversación.
class Bubble extends StatelessWidget {
  const Bubble({super.key, required this.child, this.mine = false});

  final Widget child;
  final bool mine;

  @override
  Widget build(BuildContext context) => Container(
        constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.76),
        padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 10),
        decoration: BoxDecoration(
          color: mine ? AppColors.solid : AppColors.raised,
          borderRadius: BorderRadius.circular(20).copyWith(
            bottomRight: mine ? const Radius.circular(6) : null,
            bottomLeft: mine ? null : const Radius.circular(6),
          ),
        ),
        child: child,
      );
}

/// Hoja que sube desde abajo.
Future<T?> showSheet<T>(BuildContext context, List<Widget> Function(BuildContext context) children) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: AppColors.canvas,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
    builder: (context) => SafeArea(
      child: SingleChildScrollView(
        // viewInsets: que el teclado no tape la hoja.
        padding: EdgeInsets.fromLTRB(16, 0, 16, MediaQuery.viewInsetsOf(context).bottom),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: children(context),
        ),
      ),
    ),
  );
}

class PersonAvatar extends StatelessWidget {
  const PersonAvatar(this.person, {super.key, required this.radius});

  final JsonMap person;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final url = person['avatar_url'] as String?;
    final name = person['display_name'] as String;
    return CircleAvatar(
      radius: radius,
      backgroundColor: const Color(0xFF0F3B41),
      foregroundImage: url == null ? null : NetworkImage(url),
      child: Text(
        name[0].toUpperCase(),
        style: TextStyle(fontSize: radius * 0.85, fontWeight: FontWeight.w600, color: AppColors.accent),
      ),
    );
  }
}

/// Icono de cada estado de una tarea, igual que en la web.
Icon taskIcon(String? status) => switch (status) {
      'active' => const Icon(CupertinoIcons.smallcircle_fill_circle, color: AppColors.green, size: 22),
      'done' => const Icon(CupertinoIcons.checkmark_circle, color: AppColors.purple, size: 22),
      'todo' => const Icon(CupertinoIcons.circle, color: AppColors.muted, size: 22),
      _ => const Icon(CupertinoIcons.minus_circle, color: AppColors.muted, size: 22),
    };

/// Icono de cada tipo de fuente: tarea, commit, PR, issue, decisión o nota.
Icon kindIcon(String? kind) => switch (kind) {
      'pull' => const Icon(CupertinoIcons.arrow_branch, color: AppColors.green, size: 20),
      'commit' => const Icon(CupertinoIcons.arrow_up_circle, color: AppColors.muted, size: 20),
      'issue' => const Icon(CupertinoIcons.exclamationmark_circle, color: AppColors.green, size: 20),
      'decision' => const Icon(CupertinoIcons.lightbulb, color: AppColors.amber, size: 20),
      'note' => const Icon(CupertinoIcons.doc_text, color: AppColors.muted, size: 20),
      _ => const Icon(CupertinoIcons.smallcircle_fill_circle, color: AppColors.green, size: 20),
    };

const kindLabels = {
  'commit': 'Commit',
  'pull': 'Pull request',
  'issue': 'Issue',
  'decision': 'Decisión',
  'note': 'Nota',
};

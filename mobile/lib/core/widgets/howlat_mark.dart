import 'package:flutter/material.dart';

/// Howlat brand mark.
///
/// An "H" monogram: two pillars — the two sides of every loan — with a beam
/// running through them that comes to a point at both ends. Money goes out,
/// money comes back, and the glyph stays mirror-symmetric because a ledger
/// that does not balance is not a ledger.
///
/// The geometry is authored on the same 48x48 grid as the web mark
/// (`frontend/src/components/Logo.tsx` and `frontend/public/logo-mark.svg`);
/// keep the numbers below in sync with those files.
class HowlatMark extends StatelessWidget {
  /// Rendered edge length in logical pixels.
  final double size;

  const HowlatMark({super.key, this.size = 40});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(size * 0.28),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF1D4ED8).withValues(alpha: 0.4),
            blurRadius: size * 0.4,
          ),
        ],
      ),
      child: CustomPaint(
        size: Size(size, size),
        painter: const _HowlatMarkPainter(),
      ),
    );
  }
}

class _HowlatMarkPainter extends CustomPainter {
  const _HowlatMarkPainter();

  /// The two pillars, as [left, top, width, height] on the 48x48 grid.
  static const List<List<double>> _pillars = [
    [12.2, 11.0, 4.4, 26.0],
    [31.4, 11.0, 4.4, 26.0],
  ];

  /// The beam's outline on the same grid: body corners then arrow points.
  static const List<Offset> _beam = [
    Offset(11.6, 22.7),
    Offset(36.4, 22.7),
    Offset(40.3, 24.0),
    Offset(36.4, 25.3),
    Offset(11.6, 25.3),
    Offset(7.7, 24.0),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 48;
    final tile = Rect.fromLTWH(0, 0, size.width, size.height);
    final tileShape = RRect.fromRectAndRadius(tile, Radius.circular(13.4 * s));

    canvas.drawRRect(
      tileShape,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF60A5FA), Color(0xFF3B82F6), Color(0xFF1D4ED8)],
          stops: [0.0, 0.45, 1.0],
        ).createShader(tile),
    );

    // Light catching the top-left corner, matching the SVG sheen.
    canvas.drawRRect(
      tileShape,
      Paint()
        ..shader = RadialGradient(
          center: const Alignment(-0.7, -0.9),
          radius: 1.1,
          colors: [
            Colors.white.withValues(alpha: 0.3),
            Colors.white.withValues(alpha: 0.0),
          ],
        ).createShader(tile),
    );

    final ink = Paint()..color = Colors.white;
    for (final p in _pillars) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(p[0] * s, p[1] * s, p[2] * s, p[3] * s),
          Radius.circular(p[2] / 2 * s),
        ),
        ink,
      );
    }

    final beam = Path()..addPolygon([for (final o in _beam) Offset(o.dx * s, o.dy * s)], true);
    canvas.drawPath(beam, ink);
    // Stroking the beam in its own colour rounds the arrow points, so they
    // match the pillars' rounded caps — the same trick the SVG uses.
    canvas.drawPath(
      beam,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.4 * s
        ..strokeJoin = StrokeJoin.round,
    );

    canvas.drawRRect(
      RRect.fromRectAndRadius(tile.deflate(0.8 * s), Radius.circular(12.6 * s)),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.6 * s
        ..color = Colors.white.withValues(alpha: 0.2),
    );
  }

  @override
  bool shouldRepaint(_HowlatMarkPainter oldDelegate) => false;
}

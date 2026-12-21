import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Howlat brand mark.
///
/// A split coin: one coin cut down the middle, its halves slid past each
/// other. One half is what you lent, the other what you borrowed; they are
/// identical under a 180-degree turn, because both sides of a loan are the
/// same money.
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

  /// Radius of the coin on the 48x48 grid, before the corner-rounding stroke.
  static const double _radius = 11.3;

  /// Centre of each half's cut edge on the same grid: left half, right half.
  static const Offset _left = Offset(22.1, 20.5);
  static const Offset _right = Offset(25.9, 27.5);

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

    // Angles run clockwise from 3 o'clock: the left half sweeps bottom to top,
    // the right half top to bottom.
    Rect coin(Offset c) => Rect.fromCircle(center: c * s, radius: _radius * s);
    final halves = Path()
      ..addArc(coin(_left), math.pi / 2, math.pi)
      ..close()
      ..addArc(coin(_right), -math.pi / 2, math.pi)
      ..close();
    canvas.drawPath(halves, Paint()..color = Colors.white);
    // Stroking the halves in their own colour rounds the corners where the cut
    // meets the rim, the same trick the SVG uses.
    canvas.drawPath(
      halves,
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

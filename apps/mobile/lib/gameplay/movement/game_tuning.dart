/// Central tuning values for the responsive player movement preset.
class GameTuning {
  const GameTuning({
    this.fixedStep = 1 / 120,
    this.moveSpeed = 192,
    this.groundAcceleration = 1600,
    this.groundDeceleration = 2200,
    this.airAcceleration = 900,
    this.gravity = 1536,
    this.maxFallSpeed = 640,
    this.jumpVelocity = -544,
    this.jumpCutMultiplier = 0.45,
    this.coyoteTime = 0.1,
    this.jumpBufferTime = 0.12,
    this.playerHalfWidth = 10,
    this.playerHalfHeight = 14,
    this.collisionEpsilon = 0.01,
    this.supportProbeDistance = 0.5,
    this.tileSize = 32,
    this.playerSpriteSize = 32,
    this.worldWidthTiles = 32,
    this.worldHeightTiles = 18,
  });

  final double fixedStep;
  final double moveSpeed;
  final double groundAcceleration;
  final double groundDeceleration;
  final double airAcceleration;
  final double gravity;
  final double maxFallSpeed;
  final double jumpVelocity;
  final double jumpCutMultiplier;
  final double coyoteTime;
  final double jumpBufferTime;
  final double playerHalfWidth;
  final double playerHalfHeight;
  final double collisionEpsilon;
  final double supportProbeDistance;
  final double tileSize;
  final double playerSpriteSize;
  final int worldWidthTiles;
  final int worldHeightTiles;
}

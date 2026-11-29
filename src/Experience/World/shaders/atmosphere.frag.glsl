// Halo de l'atmosphère autour du disque (faces arrière d'une sphère un peu plus grande).
uniform vec3 uCenter;
uniform float uPlanetRadius;
uniform float uAtmosphereRadius;
uniform vec3 uSunDirection;
uniform vec3 uAtmosphereColor;
uniform float uTwilightSin;

varying vec3 vPosition;

void main() {
  // Point du rayon visuel le plus proche du centre de la Terre : il donne l'altitude
  // minimale traversée (0 au ras du sol, 1 au bord de l'atmosphère).
  vec3 ray = normalize(vPosition - cameraPosition);
  vec3 fromCenter = vPosition - uCenter;
  vec3 closest = fromCenter - dot(fromCenter, ray) * ray;
  float distanceToCenter = length(closest);
  float altitude = (distanceToCenter - uPlanetRadius) / (uAtmosphereRadius - uPlanetRadius);
  float density = pow(1.0 - clamp(altitude, 0.0, 1.0), 2.0);

  // Éclairement de l'air en ce point : même crépuscule qu'à la surface
  float sunSin = dot(closest / distanceToCenter, uSunDirection);
  float lit = smoothstep(-uTwilightSin, 0.5, sunSin);

  gl_FragColor = vec4(uAtmosphereColor, density * lit);
  #include <colorspace_fragment>
}

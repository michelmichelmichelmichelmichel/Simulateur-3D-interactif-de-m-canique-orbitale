// Surface de la Terre : texture de jour côté Soleil, lumières des villes côté nuit,
// voile atmosphérique vers le bord du disque.
uniform sampler2D uDayTexture;
uniform sampler2D uNightTexture;
uniform vec3 uSunDirection;
uniform vec3 uAtmosphereColor;
uniform float uTwilightSin;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 toCamera = normalize(cameraPosition - vPosition);

  // Sinus de l'élévation du Soleil au-dessus de l'horizon du point :
  // 1 au zénith, 0 sur le terminateur (limite jour/nuit), négatif la nuit.
  float sunSin = dot(normal, uSunDirection);

  // Jour : loi de Lambert (éclairement proportionnel au sinus de l'élévation)
  vec3 color = texture2D(uDayTexture, vUv).rgb * max(sunSin, 0.0);

  // Nuit : les villes apparaissent progressivement pendant le crépuscule
  float night = 1.0 - smoothstep(-uTwilightSin, 0.0, sunSin);
  color += texture2D(uNightTexture, vUv).rgb * night;

  // Atmosphère (effet de Fresnel) : plus le regard est rasant, plus il traverse d'air.
  // Seul l'air éclairé par le Soleil diffuse de la lumière.
  float fresnel = pow(1.0 - max(dot(toCamera, normal), 0.0), 3.0);
  float lit = smoothstep(-uTwilightSin, 0.5, sunSin);
  color = mix(color, uAtmosphereColor, fresnel * lit * 0.7);

  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}

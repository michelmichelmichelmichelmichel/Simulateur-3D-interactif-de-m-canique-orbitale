// Surface de la Lune : loi de Lambert avec la vraie direction du Soleil (et non celle du
// Soleil affiché), pour que la phase soit exacte malgré la distance Terre–Lune exagérée.
uniform sampler2D uTexture;
uniform vec3 uSunDirection;
uniform float uAmbient;

varying vec2 vUv;
varying vec3 vNormal;

void main() {
  float light = max(dot(normalize(vNormal), uSunDirection), 0.0) + uAmbient;
  gl_FragColor = vec4(texture2D(uTexture, vUv).rgb * light, 1.0);
  #include <colorspace_fragment>
}

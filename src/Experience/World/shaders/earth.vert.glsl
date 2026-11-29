// Sommets de la Terre et de son atmosphère : on transmet au fragment shader la
// position et la normale dans le repère de la scène (celui de la direction du Soleil).
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vUv = uv;
  // Pas de déformation d'échelle : modelMatrix suffit pour orienter la normale
  vNormal = mat3(modelMatrix) * normal;
  vPosition = worldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}

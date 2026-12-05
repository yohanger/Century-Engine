/**
 * Backport the per-tap cube depth comparison from Three.js #35267 for r186 WebGL.
 * The shadow maps still store perspective depth along each face's axis.
 */
export function fixPointShadowFilter(source: string): string {
  const pointPCF = /float getPointShadow\( samplerCubeShadow[\s\S]*?(?=\s*#elif defined\( SHADOWMAP_TYPE_BASIC \))/;
  return source.replace(pointPCF, shader => {
    const depth = /#ifdef USE_REVERSED_DEPTH_BUFFER\s+float dp\b[\s\S]*?#endif/;
    const taps = /vec2 sample0 = vogelDiskSample[\s\S]*?\) \* 0\.2;/;
    if (!depth.test(shader) || !taps.test(shader)) return shader;
    return shader.replace(depth, `float depthRange = shadowCameraFar - shadowCameraNear;
      float depthScale = shadowCameraNear * shadowCameraFar / ( depthRange * length( lightToPosition ) );
      #ifdef USE_REVERSED_DEPTH_BUFFER
        float depthOffset = -shadowCameraNear / depthRange - shadowBias;
      #else
        float depthOffset = shadowCameraFar / depthRange + shadowBias;
        depthScale = -depthScale;
      #endif`).replace(taps, `shadow = 0.0;
      for ( int tap = 0; tap < 5; ++tap ) {
        vec2 offset = vogelDiskSample( tap, 5, phi );
        vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
        vec3 axis = abs( direction );
        float referenceDepth = depthOffset + depthScale / max( max( axis.x, axis.y ), axis.z );
        shadow += texture( shadowMap, vec4( direction, referenceDepth ) );
      }
      shadow *= 0.2;`);
  });
}

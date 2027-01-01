// Only for paint that follows its supporting surface. A single depth
// unit breaks ties with the substrate without pulling a sloped decal
// through nearby fittings. The substrate already casts its shadow.
export function paintedDecal(material) {
  material.depthTest = true;
  material.polygonOffset = true;
  material.polygonOffsetFactor = 0;
  material.polygonOffsetUnits = -1;
  material.userData.paintedDecal = true;
  return material;
}

// Griffin and Starlink share some Falcon materials across scene builds.
const treated = new WeakSet();

// Reuse the mission's mipmapped noise volume. Sample in local metres so
// the finish follows the hardware across UV seams, stage cuts and rotations.
export function hardwareDetail(noise) {
  return ({ material, isInstancedMesh }) => {
    if (!material?.isMeshStandardMaterial || isInstancedMesh || treated.has(material)
        || material.userData.paintedDecal || material.alphaTest || material.emissiveMap) return;
    treated.add(material);

    // Preserve the Saturn stage clipping and ice shaders. The depth and
    // shadow passes keep their original clipping-only materials.
    const compile = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + "/hardware-finish";
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer);
      // Three filters the geometric normal. Include the variance introduced
      // by foil, bump maps and paint grain in the squared GGX roughness too.
      shader.fragmentShader = shader.fragmentShader.replace("#include <lights_physical_fragment>", `
        vec3 perturbation = normal - nonPerturbedNormal;
        vec3 sx = dFdx(perturbation), sy = dFdy(perturbation);
        float variance = min(.12, (dot(sx,sx) + dot(sy,sy)) / 12.);
        #ifdef FILTERED_HARDWARE_NORMAL
          variance = max(variance, min(.09, .24 * unresolved));
        #endif
        float alpha = roughnessFactor * roughnessFactor;
        roughnessFactor = sqrt(sqrt(alpha * alpha + variance));
        #include <lights_physical_fragment>`);
      if (material.normalMap) {
        // A normal mip is an average of unit vectors. Its lost length
        // captures creases smaller than a pixel, which screen derivatives
        // miss once Three has normalized the vector. Broaden highlights
        // there instead of letting isolated bright flecks flash in motion.
        shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", `
          #if defined(USE_NORMALMAP_TANGENTSPACE) && !defined(USE_PACKED_NORMALMAP)
            #define FILTERED_HARDWARE_NORMAL
            vec3 folds = texture2D(normalMap, vNormalMapUv, .65).xyz * 2. - 1.;
            float unresolved = max(0., 1. - length(folds));
            folds.xy *= normalScale;
            normal = normalize(tbn * folds);
          #else
            #include <normal_fragment_maps>
          #endif`);
        return;
      }
      shader.uniforms.finishNoise = noise;
      shader.vertexShader = "varying vec3 finishPos;\n" + shader.vertexShader.replace(
        "#include <begin_vertex>", `
        #include <begin_vertex>
        finishPos = position * vec3(length(modelMatrix[0].xyz),
          length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));`);
      shader.fragmentShader = `
        varying vec3 finishPos;
        uniform highp sampler3D finishNoise;
        uniform mat4 modelViewMatrix;
      ` + shader.fragmentShader.replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        // Fade by metres per pixel, so zoom lenses and close passes agree.
        vec3 dx = dFdx(finishPos), dy = dFdy(finishPos);
        float detail = 1. - smoothstep(.012, .065, max(length(dx), length(dy)));
        if (detail > 0.) {
          // Broad paint variation, stipple and fine grain. Explicit gradients
          // keep the small scales filtered even along the edge of the fade.
          vec4 coat = textureGrad(finishNoise, finishPos*.19, dx*.19, dy*.19) - .5;
          vec3 p = finishPos + .026*coat.xyz;
          vec4 stipple = textureGrad(finishNoise, p*1.27, dx*1.27, dy*1.27) - .5;
          // Painted panels have stipple. Exposed metal has a finer,
          // directional finish and smoother highlights.
          vec3 frequency = mix(vec3(4.7), vec3(1.3, 6.5, 1.3), metalnessFactor);
          vec4 grain = textureGrad(finishNoise, p*frequency, dx*frequency, dy*frequency) - .5;
          detail *= 1. - .48 * metalnessFactor;
          float variation = dot(vec3(coat.w, stipple.w, grain.w), vec3(.095,.19,.32));
          diffuseColor.rgb *= 1. + detail * variation;
          roughnessFactor = clamp(roughnessFactor + detail *
            (.18*coat.y + .24*stipple.x + .32*grain.z), .04, 1.);
          mat3 axes = mat3(normalize(modelViewMatrix[0].xyz),
            normalize(modelViewMatrix[1].xyz), normalize(modelViewMatrix[2].xyz));
          vec3 slope = axes * (.04*coat.xyz + .115*stipple.xyz + .26*grain.xyz);
          normal = normalize(normal + faceDirection * detail * slope);
        }`);
    };
  };
}

#version 300 es
precision highp float;

in vec2 vUv;

uniform sampler2D uBaseImage;
uniform sampler2D uRevealImage;
uniform sampler2D uDensity;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;

uniform vec2 uResolution;
uniform vec2 uBaseImageRes;
uniform vec2 uRevealImageRes;
uniform vec2 uSimTexelSize;

uniform float uDistortion;
uniform float uMaskThresholdLow;
uniform float uMaskThresholdHigh;
uniform float uEdgeGlow;
uniform int uDebugMode;

out vec4 fragColor;

vec2 getCoverUv(vec2 uv, vec2 resolution, vec2 imageRes) {
    vec2 ratio = vec2(
        min((resolution.x / max(resolution.y, 1.0)) / (imageRes.x / max(imageRes.y, 1.0)), 1.0),
        min((resolution.y / max(resolution.x, 1.0)) / (imageRes.y / max(imageRes.x, 1.0)), 1.0)
    );
    return vec2(
        uv.x * ratio.x + (1.0 - ratio.x) * 0.5,
        uv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );
}

void main() {
    float d = texture(uDensity, vUv).r;
    vec2 vel = clamp(texture(uVelocity, vUv).xy * uSimTexelSize, vec2(-1.2), vec2(1.2));
    float mask = smoothstep(uMaskThresholdLow, max(uMaskThresholdHigh, uMaskThresholdLow + 0.001), d);

    if (uDebugMode == 1) {
        vec3 maskVis = mix(vec3(0.04, 0.05, 0.06), vec3(0.22, 0.74, 0.97), mask);
        float rim = smoothstep(0.04, 0.22, d) * (1.0 - smoothstep(0.22, 0.52, d));
        maskVis += vec3(0.91, 0.36, 0.02) * rim * 0.6;
        fragColor = vec4(maskVis, 1.0);
        return;
    }

    if (uDebugMode == 2) {
        vec2 vNorm = clamp(vel * 3.5, vec2(-1.0), vec2(1.0));
        float mag = clamp(length(vel) * 4.5, 0.0, 1.0);
        vec3 velCol = vec3(0.5 + 0.5 * vNorm.x, 0.5 + 0.5 * vNorm.y, 0.25 + 0.75 * mag);
        fragColor = vec4(velCol, 1.0);
        return;
    }

    if (uDebugMode == 3) {
        float w = texture(uCurl, vUv).r * 0.15;
        vec3 pos = vec3(0.91, 0.36, 0.02) * max(w, 0.0);
        vec3 neg = vec3(0.22, 0.74, 0.97) * max(-w, 0.0);
        fragColor = vec4(vec3(0.04, 0.05, 0.07) + pos + neg, 1.0);
        return;
    }

    vec2 baseUv = getCoverUv(vUv, uResolution, uBaseImageRes);
    vec2 revealUv = getCoverUv(vUv, uResolution, uRevealImageRes);

    // Subtle micro-refraction + chromatic shear along the liquid edge
    vec2 disp = vel * uDistortion * mask;
    vec3 baseCol = texture(uBaseImage, clamp(baseUv - disp * 0.18, vec2(0.0), vec2(1.0))).rgb;
    float r = texture(uRevealImage, clamp(revealUv - disp * 1.15, vec2(0.0), vec2(1.0))).r;
    float g = texture(uRevealImage, clamp(revealUv - disp * 1.00, vec2(0.0), vec2(1.0))).g;
    float b = texture(uRevealImage, clamp(revealUv - disp * 0.85, vec2(0.0), vec2(1.0))).b;
    vec3 revCol = vec3(r, g, b);

    float edge = smoothstep(0.05, 0.25, d) * (1.0 - smoothstep(0.25, 0.55, d));
    vec3 sheen = vec3(0.45, 0.82, 1.0) * (edge * uEdgeGlow) + vec3(0.91, 0.36, 0.02) * (edge * uEdgeGlow * 0.35);

    vec3 finalCol = mix(baseCol, revCol, mask) + sheen;
    fragColor = vec4(finalCol, 1.0);
}

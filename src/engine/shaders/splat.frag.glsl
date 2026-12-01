#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uTarget;
uniform float uAspectRatio;
uniform vec3 uColor;
uniform vec2 uPoint;
uniform float uRadius;
uniform float uMaxValue;

out vec4 fragColor;

void main() {
    vec2 p = vUv - uPoint;
    p.x *= uAspectRatio;
    vec3 splat = exp(-dot(p, p) / max(uRadius, 1e-6)) * uColor;
    vec3 base = texture(uTarget, vUv).xyz;
    vec3 res = base + splat;
    if (uMaxValue > 0.0) {
        res = clamp(res, vec3(-uMaxValue), vec3(uMaxValue));
    }
    fragColor = vec4(res, 1.0);
}

#version 300 es
precision highp float;

in vec2 vUv;

uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexelSize;
uniform float uDt;
uniform float uDissipation;

out vec4 fragColor;

void main() {
    vec2 coord = clamp(vUv - uDt * texture(uVelocity, vUv).xy * uTexelSize, vec2(0.0), vec2(1.0));
    float decay = pow(uDissipation, uDt * 60.0);
    fragColor = decay * texture(uSource, coord);
}

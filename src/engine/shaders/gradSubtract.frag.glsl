#version 300 es
precision highp float;

in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;

uniform sampler2D uPressure;
uniform sampler2D uVelocity;

out vec4 fragColor;

void main() {
    float L = texture(uPressure, clamp(vL, 0.0, 1.0)).x;
    float R = texture(uPressure, clamp(vR, 0.0, 1.0)).x;
    float T = texture(uPressure, clamp(vT, 0.0, 1.0)).x;
    float B = texture(uPressure, clamp(vB, 0.0, 1.0)).x;
    vec2 velocity = texture(uVelocity, vUv).xy;
    velocity.xy -= vec2(R - L, T - B) * 0.5;
    fragColor = vec4(velocity, 0.0, 1.0);
}

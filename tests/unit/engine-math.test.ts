import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyCoverUv,
  capDpr,
  computeCoverUvRatio,
  computeGridResolution,
  computeSplatSubsteps,
} from '../../src/engine/math';

describe('TC-UNIT-01: Cover UV aspect-ratio preservation', () => {
  it('maps center (0.5, 0.5) identically across 16:9, 21:9, and 9:16 viewports', () => {
    const viewports: Array<[number, number]> = [
      [1920, 1080],
      [2520, 1080],
      [390, 844],
    ];
    for (const [vw, vh] of viewports) {
      const ratio = computeCoverUvRatio(vw, vh, 1920, 1080);
      expect(ratio.x).toBeGreaterThan(0);
      expect(ratio.x).toBeLessThanOrEqual(1);
      expect(ratio.y).toBeGreaterThan(0);
      expect(ratio.y).toBeLessThanOrEqual(1);
      const center = applyCoverUv(0.5, 0.5, ratio);
      expect(center.x).toBeCloseTo(0.5, 6);
      expect(center.y).toBeCloseTo(0.5, 6);
    }
  });

  it('crops vertically on 21:9 ultrawide and horizontally on 9:16 portrait', () => {
    const ultrawide = computeCoverUvRatio(2520, 1080, 1920, 1080);
    expect(ultrawide.x).toBeCloseTo(1, 5);
    expect(ultrawide.y).toBeLessThan(1);

    const portrait = computeCoverUvRatio(390, 844, 1920, 1080);
    expect(portrait.x).toBeLessThan(1);
    expect(portrait.y).toBeCloseTo(1, 5);
  });
});

describe('TC-UNIT-02: Splat sub-stepping, DPR capping & grid scaling', () => {
  it('interpolates multiple continuous substeps on rapid cursor flicks', () => {
    const substeps = computeSplatSubsteps(0.1, 0.2, 0.8, 0.8, 16 / 9);
    expect(substeps.length).toBeGreaterThanOrEqual(4);
    expect(substeps[substeps.length - 1].x).toBeCloseTo(0.8, 5);
    expect(substeps[substeps.length - 1].y).toBeCloseTo(0.8, 5);
    for (const step of substeps) {
      expect(step.dx).toBeGreaterThan(0);
      expect(step.dy).toBeGreaterThan(0);
    }
  });

  it('returns empty array when pointer has not moved', () => {
    expect(computeSplatSubsteps(0.4, 0.4, 0.4, 0.4, 1.5)).toEqual([]);
  });

  it('caps DPR at 2 and scales simulation grid proportionally', () => {
    expect(capDpr(3.5, 2)).toBe(2);
    expect(capDpr(1.5, 2)).toBe(1.5);
    expect(capDpr(0, 2)).toBe(1);

    const wide = computeGridResolution(128, 1920, 1080);
    expect(wide.height).toBe(128);
    expect(wide.width).toBeGreaterThan(128);

    const tall = computeGridResolution(128, 390, 844);
    expect(tall.width).toBe(128);
    expect(tall.height).toBeGreaterThan(128);
  });
});

describe('TC-UNIT-03: GLSL #version 300 es shader integrity', () => {
  const shaderDir = path.resolve(process.cwd(), 'src/engine/shaders');
  const expectedFiles = [
    'base.vert.glsl',
    'splat.frag.glsl',
    'curl.frag.glsl',
    'vorticity.frag.glsl',
    'divergence.frag.glsl',
    'clear.frag.glsl',
    'pressure.frag.glsl',
    'gradSubtract.frag.glsl',
    'advection.frag.glsl',
    'composite.frag.glsl',
  ];

  it('validates all 10 GLSL shaders start with #version 300 es and have balanced braces', () => {
    for (const file of expectedFiles) {
      const src = fs.readFileSync(path.join(shaderDir, file), 'utf-8');
      expect(src.trimStart().startsWith('#version 300 es')).toBe(true);
      const opens = (src.match(/\{/g) || []).length;
      const closes = (src.match(/\}/g) || []).length;
      expect(opens).toBe(closes);
      expect(src).toContain('void main()');
    }
  });

  it('verifies composite shader exposes expected uniforms and cover UV helper', () => {
    const composite = fs.readFileSync(path.join(shaderDir, 'composite.frag.glsl'), 'utf-8');
    for (const token of [
      'uBaseImage',
      'uRevealImage',
      'uDensity',
      'uVelocity',
      'uDistortion',
      'uMaskThresholdLow',
      'uMaskThresholdHigh',
      'uEdgeGlow',
      'uDebugMode',
      'getCoverUv',
    ]) {
      expect(composite).toContain(token);
    }
  });
});

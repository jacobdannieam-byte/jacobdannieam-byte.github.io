export interface CoverUvRatio {
  x: number;
  y: number;
}

export interface SplatSubstep {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export function capDpr(devicePixelRatio: number, maxDpr = 2): number {
  if (!Number.isFinite(devicePixelRatio) || devicePixelRatio <= 0) {
    return 1;
  }
  return Math.min(devicePixelRatio, maxDpr);
}

export function computeGridResolution(
  baseResolution: number,
  width: number,
  height: number
): { width: number; height: number } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  let aspectRatio = safeW / safeH;
  if (aspectRatio < 1) {
    aspectRatio = 1 / aspectRatio;
  }
  const min = Math.max(16, Math.round(baseResolution));
  const max = Math.round(min * aspectRatio);
  if (safeW > safeH) {
    return { width: max, height: min };
  }
  return { width: min, height: max };
}

export function computeCoverUvRatio(
  viewportWidth: number,
  viewportHeight: number,
  imageWidth: number,
  imageHeight: number
): CoverUvRatio {
  const vAspect = Math.max(1e-4, viewportWidth) / Math.max(1e-4, viewportHeight);
  const iAspect = Math.max(1e-4, imageWidth) / Math.max(1e-4, imageHeight);
  return {
    x: Math.min(vAspect / iAspect, 1.0),
    y: Math.min(iAspect / vAspect, 1.0),
  };
}

export function applyCoverUv(
  uvX: number,
  uvY: number,
  ratio: CoverUvRatio
): { x: number; y: number } {
  return {
    x: uvX * ratio.x + (1.0 - ratio.x) * 0.5,
    y: uvY * ratio.y + (1.0 - ratio.y) * 0.5,
  };
}

export function computeSplatSubsteps(
  prevX: number,
  prevY: number,
  currX: number,
  currY: number,
  aspectRatio: number,
  maxStepDist = 0.012,
  maxSteps = 8
): SplatSubstep[] {
  const dxTotal = currX - prevX;
  const dyTotal = currY - prevY;
  const dist = Math.hypot(dxTotal * Math.max(0.25, aspectRatio), dyTotal);
  if (dist < 1e-6) {
    return [];
  }
  const steps = Math.min(
    maxSteps,
    Math.max(1, Math.ceil(dist / Math.max(1e-4, maxStepDist)))
  );
  const stepDx = dxTotal / steps;
  const stepDy = dyTotal / steps;
  const result: SplatSubstep[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    result.push({
      x: prevX + dxTotal * t,
      y: prevY + dyTotal * t,
      dx: stepDx,
      dy: stepDy,
    });
  }
  return result;
}

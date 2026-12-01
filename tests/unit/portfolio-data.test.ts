import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ACADEMIC_AND_HONORS,
  CONTACT_PROFILE,
  HARDWARE_AND_FIELDCRAFT,
  PROJECTS,
  TECH_STACK_MATRIX,
} from '../../src/data/portfolio';

describe('TC-UNIT-04: Portfolio schema & public asset integrity', () => {
  const publicDir = path.resolve(process.cwd(), 'public');

  it('contains all 6 core projects (01..06) and 4 tech stack categories', () => {
    expect(PROJECTS).toHaveLength(6);
    expect(PROJECTS.map((p) => p.code)).toEqual(['01', '02', '03', '04', '05', '06']);
    expect(TECH_STACK_MATRIX).toHaveLength(4);
    expect(HARDWARE_AND_FIELDCRAFT.length).toBeGreaterThanOrEqual(4);
    expect(ACADEMIC_AND_HONORS.length).toBeGreaterThanOrEqual(3);
  });

  it('verifies hero layers, all project WebPs, and Dannie_Jacob_Resume.pdf exist and are non-empty', () => {
    const requiredAssets = [
      '/assets/hero-base.webp',
      '/assets/hero-reveal.webp',
      CONTACT_PROFILE.resumePdfUrl,
      ...PROJECTS.map((p) => p.image),
    ];

    for (const rel of requiredAssets) {
      const diskPath = path.join(publicDir, rel.replace(/^\//, ''));
      expect(fs.existsSync(diskPath), `Missing asset: ${diskPath}`).toBe(true);
      const stat = fs.statSync(diskPath);
      expect(stat.size).toBeGreaterThan(1000);
    }

    const pdfPath = path.join(publicDir, CONTACT_PROFILE.resumePdfUrl.replace(/^\//, ''));
    const header = fs.readFileSync(pdfPath).subarray(0, 5).toString('ascii');
    expect(header).toBe('%PDF-');
  });
});

"""Generate pixel-aligned hero WebP layers and custom project schematic diagrams."""

from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "public" / "assets"
PROJECTS_DIR = ASSETS_DIR / "projects"

BG_PRIMARY = (10, 11, 13)
BG_SURFACE = (18, 20, 24)
ACCENT_ORANGE = (232, 93, 4)
ACCENT_CYAN = (56, 189, 248)
TEXT_PRIMARY = (243, 244, 246)
TEXT_SECONDARY = (156, 163, 175)


def _load_font(size: int, mono: bool = False) -> ImageFont.ImageFont:
    candidates = (
        [
            r"C:\Windows\Fonts\consola.ttf",
            r"C:\Windows\Fonts\lucon.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        ]
        if mono
        else [
            r"C:\Windows\Fonts\segoeui.ttf",
            r"C:\Windows\Fonts\arial.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]
    )
    for path in candidates:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                pass
    return ImageFont.load_default()


def _hero_geometry(w: int, h: int) -> dict[str, object]:
    """Shared normalized coordinates so hero-base and hero-reveal lock pixel-for-pixel."""
    nose = (int(w * 0.41), int(h * 0.48))
    upper_chines = [
        nose,
        (int(w * 0.49), int(h * 0.405)),
        (int(w * 0.62), int(h * 0.335)),
        (int(w * 0.78), int(h * 0.285)),
        (int(w * 0.90), int(h * 0.265)),
    ]
    lower_chines = [
        (int(w * 0.90), int(h * 0.695)),
        (int(w * 0.78), int(h * 0.675)),
        (int(w * 0.62), int(h * 0.625)),
        (int(w * 0.49), int(h * 0.555)),
        nose,
    ]
    hull_poly = upper_chines + lower_chines
    centerline_x0 = nose[0]
    centerline_x1 = int(w * 0.90)
    centerline_y = nose[1]
    return {
        "nose": nose,
        "upper": upper_chines,
        "lower": lower_chines,
        "hull": hull_poly,
        "cx0": centerline_x0,
        "cx1": centerline_x1,
        "cy": centerline_y,
    }


def _generate_hero_pair() -> None:
    w, h = 1920, 1080
    geom = _hero_geometry(w, h)
    nose = geom["nose"]  # type: ignore[assignment]
    hull = geom["hull"]  # type: ignore[assignment]
    upper = geom["upper"]  # type: ignore[assignment]
    lower = geom["lower"]  # type: ignore[assignment]
    cx0: int = geom["cx0"]  # type: ignore[assignment]
    cx1: int = geom["cx1"]  # type: ignore[assignment]
    cy: int = geom["cy"]  # type: ignore[assignment]

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = xx / w
    ny = yy / h

    # ------------------------------------------------------------------
    # 1. hero-base.webp: Matte Carbon Stealth Waverider Surface
    # ------------------------------------------------------------------
    base = np.zeros((h, w, 3), dtype=np.float32)
    # Subtle matte ambient vignette centered near vehicle nose
    dist_nose = np.hypot((nx - 0.52) * 1.4, ny - 0.48)
    ambient = np.exp(-dist_nose * dist_nose * 3.2)
    base[..., 0] = 10 + 14 * ambient
    base[..., 1] = 11 + 16 * ambient
    base[..., 2] = 14 + 22 * ambient

    # Faint topographic pressure iso-contours
    iso_field = np.sin(dist_nose * 34.0 + (nx - 0.41) * 4.0)
    iso_mask = np.exp(-((iso_field) ** 2) * 120.0) * np.clip(1.2 - dist_nose, 0.0, 1.0)
    base[..., 0] += 8.0 * iso_mask
    base[..., 1] += 10.0 * iso_mask
    base[..., 2] += 14.0 * iso_mask

    # Subtle carbon weave noise
    rng = np.random.default_rng(42)
    grain = rng.normal(0.0, 1.8, size=(h, w, 1)).astype(np.float32)
    weave = (((xx.astype(np.int32) // 3 + yy.astype(np.int32) // 3) % 2) * 1.6 - 0.8)[..., None]
    base = np.clip(base + grain + weave, 0, 255).astype(np.uint8)

    base_img = Image.fromarray(base, mode="RGB")
    draw_b = ImageDraw.Draw(base_img, "RGBA")

    # Subtle 64px engineering coordinate grid
    for gx in range(0, w, 64):
        draw_b.line([(gx, 0), (gx, h)], fill=(255, 255, 255, 7), width=1)
    for gy in range(0, h, 64):
        draw_b.line([(0, gy), (w, gy)], fill=(255, 255, 255, 7), width=1)

    # Dark matte carbon waverider hull (pixel-locked)
    draw_b.polygon(hull, fill=(17, 20, 26, 245), outline=(255, 255, 255, 32))
    # Subtle chine edge highlight & panel seam
    draw_b.line(upper, fill=(148, 163, 184, 52), width=2)
    draw_b.line(lower, fill=(148, 163, 184, 34), width=2)
    draw_b.line([(cx0, cy), (cx1, cy)], fill=(255, 255, 255, 24), width=1)

    # Subtle matte carbon ribs (low contrast)
    for frac in (0.18, 0.34, 0.50, 0.66, 0.82):
        rx = int(cx0 + (cx1 - cx0) * frac)
        half_span = int(40 + 185 * (frac ** 0.82))
        draw_b.line([(rx, cy - half_span), (rx, cy + half_span)], fill=(255, 255, 255, 16), width=1)

    # Minimal corner reticle ticks near vehicle nose
    draw_b.ellipse([nose[0] - 8, nose[1] - 8, nose[0] + 8, nose[1] + 8], outline=(232, 93, 4, 90), width=1)

    base_img.save(ASSETS_DIR / "hero-base.webp", "WEBP", quality=92)

    # ------------------------------------------------------------------
    # 2. hero-reveal.webp: Schlieren Mach 7 Shockwave + Internal CAD X-Ray
    # ------------------------------------------------------------------
    rev = np.zeros((h, w, 3), dtype=np.float32)
    rev[..., 0] = 8
    rev[..., 1] = 14
    rev[..., 2] = 24

    # Parabolic detached bow shock + oblique Mach cone emanating from exact nose pixel
    dx_n = np.maximum(xx - (nose[0] - 28.0), 0.0)
    shock_y_upper = nose[1] - 0.36 * dx_n - 18.0 * np.sqrt(dx_n / 100.0 + 0.04)
    shock_y_lower = nose[1] + 0.36 * dx_n + 18.0 * np.sqrt(dx_n / 100.0 + 0.04)
    d_shock = np.minimum(np.abs(yy - shock_y_upper), np.abs(yy - shock_y_lower))
    inside_cone = (xx >= nose[0] - 28.0) & (yy >= shock_y_upper) & (yy <= shock_y_lower)

    shock_glow = np.exp(-((d_shock / 14.0) ** 2)) * np.where(xx >= nose[0] - 32.0, 1.0, 0.0)
    shock_core = np.exp(-((d_shock / 3.2) ** 2)) * np.where(xx >= nose[0] - 32.0, 1.0, 0.0)

    # Schlieren density waves inside cone
    schlieren = (
        0.5
        + 0.5 * np.sin((xx - nose[0]) * 0.045 - np.abs(yy - nose[1]) * 0.085)
    ) * np.where(inside_cone, 1.0, 0.0)
    cone_atten = np.exp(-np.abs(yy - nose[1]) / 360.0) * np.where(inside_cone, 1.0, 0.0)

    # Apply Schlieren Cyan field + Mach Orange shockwave front
    rev[..., 0] += 18.0 * cone_atten + 24.0 * schlieren * cone_atten + 225.0 * shock_glow + 255.0 * shock_core * 0.4
    rev[..., 1] += 88.0 * cone_atten + 75.0 * schlieren * cone_atten + 102.0 * shock_glow + 185.0 * shock_core * 0.4
    rev[..., 2] += 155.0 * cone_atten + 90.0 * schlieren * cone_atten + 28.0 * shock_glow + 90.0 * shock_core * 0.3

    # Subtle upstream freestream flow lines (M_inf = 7.2)
    stream_lines = np.exp(-((np.sin(yy * 0.08) * 18.0) ** 2)) * np.where(xx < nose[0] + 60, 0.35, 0.15)
    rev[..., 1] += 42.0 * stream_lines
    rev[..., 2] += 65.0 * stream_lines

    rev_img = Image.fromarray(np.clip(rev, 0, 255).astype(np.uint8), mode="RGB")
    rev_img = rev_img.filter(ImageFilter.GaussianBlur(radius=0.6))
    draw_r = ImageDraw.Draw(rev_img, "RGBA")

    # Crisp blueprint grid
    for gx in range(0, w, 64):
        draw_r.line([(gx, 0), (gx, h)], fill=(56, 189, 248, 22), width=1)
    for gy in range(0, h, 64):
        draw_r.line([(0, gy), (w, gy)], fill=(56, 189, 248, 22), width=1)

    # Secondary Mach reflection lines
    for angle_offset in (0.24, 0.46):
        pts_u = [(nose[0] + k * 20, int(nose[1] - (k * 20) * angle_offset)) for k in range(0, 50)]
        pts_l = [(nose[0] + k * 20, int(nose[1] + (k * 20) * angle_offset)) for k in range(0, 50)]
        draw_r.line(pts_u, fill=(56, 189, 248, 65), width=1)
        draw_r.line(pts_l, fill=(56, 189, 248, 65), width=1)

    # Exact pixel-locked CAD Internal Wireframe X-Ray inside the same hull polygon
    draw_r.polygon(hull, fill=(12, 24, 40, 175), outline=(56, 189, 248, 235))
    draw_r.line(upper, fill=(243, 244, 246, 230), width=2)
    draw_r.line(lower, fill=(243, 244, 246, 230), width=2)
    draw_r.line([(cx0, cy), (cx1, cy)], fill=(232, 93, 4, 210), width=2)

    # Internal structural ribs + avionics payload bay + TPS thermal shield wireframe
    for idx, frac in enumerate((0.14, 0.24, 0.34, 0.45, 0.56, 0.67, 0.78, 0.88)):
        rx = int(cx0 + (cx1 - cx0) * frac)
        half_span = int(34 + 190 * (frac ** 0.82))
        col = (56, 189, 248, 175) if idx % 2 == 0 else (232, 93, 4, 155)
        draw_r.line([(rx, cy - half_span), (rx, cy + half_span)], fill=col, width=2)
        if idx > 0:
            prev_frac = (0.14, 0.24, 0.34, 0.45, 0.56, 0.67, 0.78, 0.88)[idx - 1]
            prx = int(cx0 + (cx1 - cx0) * prev_frac)
            ph = int(34 + 190 * (prev_frac ** 0.82))
            draw_r.line([(prx, cy - int(ph * 0.55)), (rx, cy + int(half_span * 0.55))], fill=(56, 189, 248, 70), width=1)
            draw_r.line([(prx, cy + int(ph * 0.55)), (rx, cy - int(half_span * 0.55))], fill=(56, 189, 248, 70), width=1)

    # Internal avionics bay + cryogenic/propellant tank cylinders
    draw_r.rounded_rectangle(
        [int(w * 0.57), cy - 52, int(w * 0.71), cy + 52],
        radius=12,
        fill=(232, 93, 4, 48),
        outline=(232, 93, 4, 235),
        width=2,
    )
    draw_r.rounded_rectangle(
        [int(w * 0.73), cy - 78, int(w * 0.87), cy + 78],
        radius=20,
        fill=(56, 189, 248, 42),
        outline=(56, 189, 248, 220),
        width=2,
    )

    # Telemetry callout annotations on reveal layer
    mono_sm = _load_font(16, mono=True)
    mono_md = _load_font(20, mono=True)
    draw_r.ellipse([nose[0] - 18, nose[1] - 18, nose[0] + 18, nose[1] + 18], outline=(232, 93, 4, 240), width=2)
    draw_r.line([(nose[0], nose[1] - 18), (nose[0] - 40, nose[1] - 120), (nose[0] - 190, nose[1] - 120)], fill=(232, 93, 4, 210), width=2)
    draw_r.text((nose[0] - 340, nose[1] - 146), "MACH 7.2 BOW SHOCK // T_0 = 2480 K", font=mono_sm, fill=(243, 244, 246, 235))

    draw_r.line([(int(w * 0.64), cy - 52), (int(w * 0.64), cy - 230), (int(w * 0.74), cy - 230)], fill=(56, 189, 248, 210), width=2)
    draw_r.text((int(w * 0.64) + 12, cy - 258), "AVIONICS + GNC BAY [INTERNAL CAD]", font=mono_sm, fill=(56, 189, 248, 240))
    draw_r.text((int(w * 0.44), int(h * 0.83)), "SCHLIEREN DENSITY GRADIENT // ∂ρ/∂x", font=mono_md, fill=(56, 189, 248, 200))

    rev_img.save(ASSETS_DIR / "hero-reveal.webp", "WEBP", quality=92)


def _new_project_canvas(code: str, label: str) -> tuple[Image.Image, ImageDraw.ImageDraw, ImageFont.ImageFont, ImageFont.ImageFont]:
    w, h = 1200, 750
    img = Image.new("RGB", (w, h), BG_PRIMARY)
    draw = ImageDraw.Draw(img, "RGBA")
    for gx in range(0, w, 40):
        draw.line([(gx, 0), (gx, h)], fill=(255, 255, 255, 11), width=1)
    for gy in range(0, h, 40):
        draw.line([(0, gy), (w, gy)], fill=(255, 255, 255, 11), width=1)
    draw.rectangle([28, 28, w - 28, h - 28], outline=(255, 255, 255, 28), width=1)
    mono_sm = _load_font(18, mono=True)
    mono_lg = _load_font(24, mono=True)
    draw.text((52, 48), f"SYS // {code} — {label}", font=mono_sm, fill=(56, 189, 248, 235))
    draw.ellipse([w - 64, 52, w - 52, 64], fill=(232, 93, 4, 240))
    draw.line([(52, 86), (w - 52, 86)], fill=(255, 255, 255, 22), width=1)
    return img, draw, mono_sm, mono_lg


def _generate_project_diagrams() -> None:
    PROJECTS_DIR.mkdir(parents=True, exist_ok=True)
    w, h = 1200, 750

    # 01: Hypersonic Post-Shock Relaxation Solver
    img, draw, mono_sm, _ = _new_project_canvas("01", "1D POST-SHOCK NONEQUILIBRIUM RELAXATION (M_∞ = 14)")
    ax0, ay0, ax1, ay1 = 110, 140, 1080, 620
    draw.line([(ax0, ay1), (ax1, ay1)], fill=(255, 255, 255, 90), width=2)
    draw.line([(ax0, ay0), (ax0, ay1)], fill=(255, 255, 255, 90), width=2)
    # Shock jump line
    shock_x = 180
    draw.line([(shock_x, ay0), (shock_x, ay1)], fill=(232, 93, 4, 150), width=2)
    t_tr_pts, t_vib_pts, o2_pts = [], [], []
    for px in range(ax0, ax1, 6):
        if px < shock_x:
            t_tr, t_vib, o2 = 0.04, 0.04, 0.92
        else:
            x = (px - shock_x) / (ax1 - shock_x)
            t_tr = 0.36 + 0.56 * math.exp(-x * 4.8)
            t_vib = 0.36 * (1.0 - math.exp(-x * 6.5)) + 0.04 * math.exp(-x * 6.5)
            o2 = 0.92 * math.exp(-x * 3.1) + 0.08
        t_tr_pts.append((px, int(ay1 - t_tr * (ay1 - ay0))))
        t_vib_pts.append((px, int(ay1 - t_vib * (ay1 - ay0))))
        o2_pts.append((px, int(ay1 - o2 * (ay1 - ay0))))
    draw.line(t_tr_pts, fill=(232, 93, 4, 245), width=4)
    draw.line(t_vib_pts, fill=(56, 189, 248, 245), width=4)
    draw.line(o2_pts, fill=(243, 244, 246, 175), width=2)
    draw.text((220, 165), "T_tr (Translational-Rotational)", font=mono_sm, fill=(232, 93, 4, 245))
    draw.text((220, 198), "T_vib (Landau-Teller Vibrational)", font=mono_sm, fill=(56, 189, 248, 245))
    draw.text((220, 231), "Y_O2 (Dissociation Mass Fraction)", font=mono_sm, fill=(243, 244, 246, 200))
    draw.text((ax0, 650), "NORMALIZED DISTANCE BEHIND SHOCK x / λ_rx", font=mono_sm, fill=(156, 163, 175, 220))
    img.save(PROJECTS_DIR / "01-hypersonic.webp", "WEBP", quality=90)

    # 02: TAMU Sounding Rocketry 30k ft Recovery
    img, draw, mono_sm, _ = _new_project_canvas("02", "IREC 30,000 FT DUAL-DEPLOY RECOVERY ARCHITECTURE")
    # Trajectory arc
    pts = []
    for i in range(120):
        t = i / 119.0
        px = int(110 + t * 960)
        alt = 4.0 * t * (1.0 - t)
        if t > 0.5:
            # Drogue + main step
            alt = max(0.0, (1.0 - t) * 2.0 * 0.92) if t < 0.82 else max(0.0, (1.0 - t) * 1.15)
        py = int(600 - alt * 420)
        pts.append((px, py))
    draw.line(pts, fill=(56, 189, 248, 240), width=4)
    apogee_pt = pts[59]
    main_pt = pts[98]
    draw.ellipse([apogee_pt[0] - 8, apogee_pt[1] - 8, apogee_pt[0] + 8, apogee_pt[1] + 8], fill=(232, 93, 4, 255))
    draw.ellipse([main_pt[0] - 8, main_pt[1] - 8, main_pt[0] + 8, main_pt[1] + 8], fill=(56, 189, 248, 255))
    draw.text((apogee_pt[0] - 285, apogee_pt[1] - 36), "APOGEE 30,000 FT // DROGUE", font=mono_sm, fill=(232, 93, 4, 245))
    draw.text((main_pt[0] - 290, main_pt[1] - 12), "1,500 FT // LINE-CUTTER MAIN", font=mono_sm, fill=(56, 189, 248, 245))
    # Avionics bay inset box
    draw.rounded_rectangle([720, 140, 1110, 320], radius=10, fill=(18, 20, 24, 220), outline=(232, 93, 4, 180), width=2)
    draw.text((744, 162), "REDUNDANT AVIONICS BAY", font=mono_sm, fill=(243, 244, 246, 240))
    draw.text((744, 198), "• PRIMARY: EGGTIMER QUANTUM", font=mono_sm, fill=(156, 163, 175, 230))
    draw.text((744, 230), "• BACKUP:  FEATHERWEIGHT", font=mono_sm, fill=(156, 163, 175, 230))
    draw.text((744, 262), "• GPS + STATIC PORT VENTING", font=mono_sm, fill=(56, 189, 248, 230))
    img.save(PROJECTS_DIR / "02-rocketry.webp", "WEBP", quality=90)

    # 03: RescueHawk Autonomous S&R Quadcopter & Digital Twin
    img, draw, mono_sm, _ = _new_project_canvas("03", "RESCUEHAWK // ISAAC SIM & ROS 2 SLAM OCCUPANCY")
    # Corridor occupancy walls
    walls = [
        [140, 160, 1060, 195],
        [140, 560, 1060, 595],
        [360, 195, 405, 420],
        [680, 340, 725, 560],
        [890, 195, 935, 390],
    ]
    for box in walls:
        draw.rectangle(box, fill=(30, 41, 59, 210), outline=(56, 189, 248, 190), width=2)
    drone = (540, 390)
    # Raycast LiDAR fan
    for deg in range(0, 360, 8):
        rad = math.radians(deg)
        r_len = 135 + 45 * math.sin(deg * 0.25)
        tx = int(drone[0] + math.cos(rad) * r_len)
        ty = int(drone[1] + math.sin(rad) * r_len)
        draw.line([drone, (tx, ty)], fill=(56, 189, 248, 90), width=1)
        draw.ellipse([tx - 3, ty - 3, tx + 3, ty + 3], fill=(232, 93, 4, 230))
    # Planned path
    path = [(210, 480), (310, 480), (490, 440), drone, (780, 265), (1010, 470)]
    draw.line(path, fill=(232, 93, 4, 235), width=3)
    draw.ellipse([drone[0] - 14, drone[1] - 14, drone[0] + 14, drone[1] + 14], fill=(10, 11, 13, 255), outline=(232, 93, 4, 255), width=3)
    draw.text((150, 640), "DUAL-PLANAR LIDAR · PIXHAWK · JETSON ORIN NANO · SICK $10K TOP 10", font=mono_sm, fill=(156, 163, 175, 230))
    img.save(PROJECTS_DIR / "03-rescuehawk.webp", "WEBP", quality=90)

    # 04: DroneHacks Stanford UAV Course Twin
    img, draw, mono_sm, _ = _new_project_canvas("04", "DRONEHACKS // 596,349-PT SCANIVERSE COURSE TWIN")
    rng = np.random.default_rng(7)
    # Generate 3D gate course projected to 2D
    gates = [(260, 420, 1.0), (490, 290, 0.85), (730, 430, 0.72), (960, 270, 0.6)]
    for _ in range(3600):
        px = int(rng.uniform(110, 1090))
        py = int(rng.uniform(160, 600))
        col = (56, 189, 248, int(rng.uniform(45, 165))) if rng.random() > 0.25 else (232, 93, 4, int(rng.uniform(45, 145)))
        draw.point((px, py), fill=col)
    for idx, (gx, gy, scale) in enumerate(gates):
        rad = int(85 * scale)
        draw.rectangle([gx - rad, gy - rad, gx + rad, gy + rad], outline=(232, 93, 4, 235), width=3)
        draw.text((gx - 28, gy - rad - 28), f"GATE_0{idx+1}", font=mono_sm, fill=(243, 244, 246, 235))
    spline = [(120, 490), (260, 420), (490, 290), (730, 430), (960, 270), (1090, 250)]
    draw.line(spline, fill=(56, 189, 248, 245), width=4)
    draw.text((110, 640), "ISAAC SIM + PEGASUS + SINGULARITY ON HPRC // CLASSICAL PERCEPTION PIPELINE", font=mono_sm, fill=(156, 163, 175, 230))
    img.save(PROJECTS_DIR / "04-dronehacks.webp", "WEBP", quality=90)

    # 05: SCUDEM XI Pediatric Prosthetic Socket Model
    img, draw, mono_sm, _ = _new_project_canvas("05", "SCUDEM XI // COUPLED GROWTH-STRESS ODE SYSTEM")
    ax0, ay0, ax1, ay1 = 120, 150, 1060, 610
    draw.line([(ax0, ay1), (ax1, ay1)], fill=(255, 255, 255, 90), width=2)
    draw.line([(ax0, ay0), (ax0, ay1)], fill=(255, 255, 255, 90), width=2)
    limb_pts, stress_pts, thresh_y = [], [], int(ay0 + 0.28 * (ay1 - ay0))
    draw.line([(ax0, thresh_y), (ax1, thresh_y)], fill=(232, 93, 4, 175), width=2)
    for i in range(160):
        t = i / 159.0
        px = int(ax0 + t * (ax1 - ax0))
        growth = 0.20 + 0.55 * (1.0 - math.exp(-t * 2.2))
        stress = 0.15 + 0.62 * (t ** 1.15) - 0.12 * math.sin(t * 14.0)
        limb_pts.append((px, int(ay1 - growth * (ay1 - ay0))))
        stress_pts.append((px, int(ay1 - min(0.95, stress) * (ay1 - ay0))))
    draw.line(limb_pts, fill=(56, 189, 248, 245), width=4)
    draw.line(stress_pts, fill=(232, 93, 4, 245), width=4)
    draw.text((150, thresh_y - 30), "σ_max RE-FIT THRESHOLD", font=mono_sm, fill=(232, 93, 4, 240))
    draw.text((150, 520), "R_limb(t) GROWTH ENVELOPE", font=mono_sm, fill=(56, 189, 248, 240))
    draw.text((ax0, 645), "COUPLED MECHANICAL-GROWTH DIFFERENTIAL EQUATIONS // SYMPY + MATPLOTLIB", font=mono_sm, fill=(156, 163, 175, 230))
    img.save(PROJECTS_DIR / "05-scudem.webp", "WEBP", quality=90)

    # 06: Bare-Metal AArch64 Assembly Bootloader
    img, draw, mono_sm, _ = _new_project_canvas("06", "AARCH64 BOOTLOADER // EL2 -> EL1 & VIRTIO FAT32")
    stages = [
        ("0x080000", "BOOT.S (ARMv8 ASM)", "MMU / Stack / BSS Zero", (232, 93, 4, 230)),
        ("VIRTIO-BLK", "C BLOCK DRIVER", "Virtqueue Descriptor Ring", (56, 189, 248, 230)),
        ("FAT32 FS", "CLUSTER PARSER", "BPB + Root Dir + LFN", (56, 189, 248, 230)),
        ("0x200000", "KERNEL PAYLOAD", "EL1 Branch & UART Output", (243, 244, 246, 220)),
    ]
    bx = 90
    bw = 230
    gap = 40
    for idx, (addr, title, sub, col) in enumerate(stages):
        x0 = bx + idx * (bw + gap)
        draw.rounded_rectangle([x0, 220, x0 + bw, 460], radius=12, fill=(18, 20, 24, 240), outline=col, width=2)
        draw.text((x0 + 18, 245), addr, font=mono_sm, fill=col)
        draw.text((x0 + 18, 295), title, font=mono_sm, fill=(243, 244, 246, 245))
        draw.text((x0 + 18, 340), sub, font=_load_font(14, mono=True), fill=(156, 163, 175, 230))
        if idx < len(stages) - 1:
            ax_s = x0 + bw
            ax_e = ax_s + gap
            draw.line([(ax_s, 340), (ax_e, 340)], fill=(232, 93, 4, 230), width=3)
    draw.text((90, 560), "TARGET: ARM CORTEX-A53 · QEMU VIRT MACHINE · ZERO OS DEPENDENCIES", font=mono_sm, fill=(156, 163, 175, 230))
    img.save(PROJECTS_DIR / "06-bootloader.webp", "WEBP", quality=90)


def main() -> None:
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    _generate_hero_pair()
    _generate_project_diagrams()
    print("Generated hero-base.webp, hero-reveal.webp, and 6 project WebP schematics.")


if __name__ == "__main__":
    main()

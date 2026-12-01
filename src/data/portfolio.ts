export type ProjectCategory =
  | 'Aerospace & Fluid Physics'
  | 'Autonomy & Simulation'
  | 'Systems & Hardware';

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectLink {
  label: string;
  url: string;
  kind: 'github' | 'paper' | 'demo';
}

export interface ProjectItem {
  id: string;
  code: string;
  slug: string;
  title: string;
  category: ProjectCategory;
  featured: boolean;
  timeframe: string;
  summary: string;
  problemStatement: string;
  engineeringApproach: string[];
  keyMetrics: ProjectMetric[];
  equationsOrArchitecture: string;
  stack: string[];
  image: string; // TODO_ASSET: Swap schematic WebPs in public/assets/projects/ with final renders/photos
  links: ProjectLink[];
}

export interface ExperienceEntry {
  id: string;
  code: string;
  title: string;
  organization: string;
  timeframe: string;
  details: string;
  tags: string[];
}

export interface StackCategory {
  id: string;
  code: string;
  title: string;
  items: string[];
}

export interface ContactProfile {
  name: string;
  tagline: string;
  ctaHeadline: string;
  githubUrl: string;
  githubHandle: string;
  // TODO_ASSET: Add final LinkedIn profile URL when ready
  linkedinUrl: string | null;
  // TODO_ASSET: Confirm preferred public contact email (currently sourced from data.yaml)
  email: string;
  resumePdfUrl: string;
}

export const PROJECT_CATEGORIES: Array<'All' | ProjectCategory> = [
  'All',
  'Aerospace & Fluid Physics',
  'Autonomy & Simulation',
  'Systems & Hardware',
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'project-01',
    code: '01',
    slug: 'hypersonic-post-shock-relaxation',
    title: '1D Hypersonic Post-Shock Relaxation Solver',
    category: 'Aerospace & Fluid Physics',
    featured: true,
    timeframe: '2026 // COMPUTATIONAL AEROTHERMODYNAMICS',
    summary:
      'Numerical solver modeling real-gas air dissociation and vibrational nonequilibrium behind hypersonic normal shocks.',
    problemStatement:
      'Calorically perfect gas assumptions break down above Mach 5 as translational-rotational energy rapidly excites vibrational modes and triggers O2 and N2 dissociation across the shock layer.',
    engineeringApproach: [
      'Formulated coupled 1D steady Euler conservation equations paired with Park two-temperature (T_tr, T_v) relaxation and Landau-Teller vibrational energy exchange.',
      'Integrated multi-species finite-rate chemical kinetics for 5-species air (N2, O2, NO, N, O) using stiff ODE integration in SciPy and compiled C++ kernels.',
      'Validated equilibrium asymptotes against Rankine-Hugoniot jump relations and tracked shock-standoff relaxation length scales across Mach 8-18 regimes.',
    ],
    keyMetrics: [
      { label: 'Flow Regime', value: 'Mach 8 - 18' },
      { label: 'Gas Model', value: '5-Species 2-T Air' },
      { label: 'Kinetics', value: 'Landau-Teller + Park' },
      { label: 'Kernel', value: 'Python / C++' },
    ],
    equationsOrArchitecture:
      'd(rho * u * e_v)/dx = rho * (e_v^*(T_tr) - e_v(T_v)) / tau_v(P, T_tr) + sum(w_dot_s * e_v,s)',
    stack: ['Python', 'C++', 'NumPy', 'SciPy'],
    image: '/assets/projects/01-hypersonic.webp',
    // TODO_ASSET: Add public GitHub repository or PDF technical report URL for Project 01
    links: [],
  },
  {
    id: 'project-02',
    code: '02',
    slug: 'tamu-sounding-rocketry-30k-recovery',
    title: 'TAMU Sounding Rocketry Team — 30k ft Recovery',
    category: 'Aerospace & Fluid Physics',
    featured: true,
    timeframe: 'AUG 2026 - PRESENT // IREC',
    summary:
      'Recovery Subteam engineer for IREC / Spaceport America Cup (30,000 ft target). Parachute reefing systems, line-cutter integration, redundant dual-deploy avionics, static vent port sizing.',
    problemStatement:
      'High-altitude rockets reaching 30,000 ft AGL experience extreme dynamic pressure during drogue deployment and wide drift footprints if main parachute inflation is un-reefed or barometric vents lag.',
    engineeringApproach: [
      'Engineered modular recovery bay architecture housing redundant flight computers (Eggtimer & Featherweight avionics), GPS tracking hardware, and black-powder separation charges.',
      'Sized static barometric vent ports to eliminate pressure lag across transonic ascent while preventing hot-gas ingress during ejection events.',
      'Designed parachute reefing geometry and pyro line-cutter staging sequences to bound opening shock loads and target landing drift corridors.',
    ],
    keyMetrics: [
      { label: 'Target Apogee', value: '30,000 ft AGL' },
      { label: 'Avionics', value: 'Dual-Redundant' },
      { label: 'Staging', value: 'Drogue + Reefed Main' },
      { label: 'Airframe', value: 'CFRP / Fiberglass' },
    ],
    equationsOrArchitecture:
      'Apogee (Drogue BP) -> Reefed Main Descent -> 1,500 ft Line-Cutter Disreef -> Nominal Touchdown',
    stack: [
      'OpenRocket',
      'SolidWorks',
      'Featherweight / Eggtimer Avionics',
      'Composite Layups',
    ],
    image: '/assets/projects/02-rocketry.webp',
    // TODO_ASSET: Add IREC recovery CDR / flight photo gallery URL when published
    links: [],
  },
  {
    id: 'project-03',
    code: '03',
    slug: 'rescuehawk-autonomous-sar-quadcopter',
    title: 'RescueHawk Autonomous S&R Quadcopter & Digital Twin',
    category: 'Autonomy & Simulation',
    featured: true,
    timeframe: 'DEC 2025 - MAR 2026 // SICK $10K TOP 10',
    summary:
      'Top 10 finisher in SICK $10K Challenge. Built GPS-denied indoor search-and-rescue simulation digital twin on TAMU HPRC GPU clusters; integrated onboard autonomy stack.',
    problemStatement:
      'Indoor search-and-rescue drones operate without GNSS in smoke- or obstacle-dense structures, making physical crash testing costly without a physics-accurate sensor digital twin.',
    engineeringApproach: [
      'Built physics-accurate digital twin environments in NVIDIA Isaac Sim and Pegasus Simulator on TAMU HPRC GPU clusters to model RTX LiDAR rays (SICK picoScan150, RPLIDAR A1).',
      'Validated real-time 2D/2.5D ROS 2 Humble SLAM mapping via slam_toolbox, TF transform trees, and IMU/LiDAR sensor fusion prior to hardware-in-the-loop deployment.',
      'Co-developed vehicle hardware integration combining dual-planar LiDARs, PixHawk flight controller, NVIDIA Jetson Orin Nano companion compute, and an ESP32 LoRa telemetry bridge.',
    ],
    keyMetrics: [
      { label: 'Placement', value: 'Top 10 Nationally' },
      { label: 'Compute', value: 'Jetson Orin Nano + HPRC' },
      { label: 'Middleware', value: 'ROS 2 Humble / PX4' },
      { label: 'Sensors', value: 'Dual-Planar LiDAR' },
    ],
    equationsOrArchitecture:
      'Isaac Sim RTX LiDAR -> ROS 2 /scan + TF -> slam_toolbox 2.5D Map -> PixHawk Offboard -> ESP32 LoRa',
    stack: [
      'ROS 2 Humble',
      'NVIDIA Isaac Sim',
      'Pegasus Simulator',
      'Jetson Orin Nano',
      'LiDAR',
    ],
    image: '/assets/projects/03-rescuehawk.webp',
    links: [
      {
        label: 'Technical Design Dossier',
        url: 'https://docs.google.com/document/d/1UOp0H5T7svw8YWIZaN7CfnbJ704TO2eP/view?rtpof=true&',
        kind: 'paper',
      },
    ],
  },
  {
    id: 'project-04',
    code: '04',
    slug: 'dronehacks-stanford-uav-twin',
    title: 'DroneHacks Autonomous UAV Course Twin (Stanford)',
    category: 'Autonomy & Simulation',
    featured: false,
    timeframe: '2026 // STANFORD DRONEHACKS',
    summary:
      'Classical navigation, perception pipeline, and photorealistic Isaac Sim / Pegasus digital twin generated from a 596,349-point colored Scaniverse course scan on HPRC.',
    problemStatement:
      'Bridging sim-to-real perception for high-speed autonomous gate traversal requires geometrically faithful environment reconstructions rather than sterile primitive meshes.',
    engineeringApproach: [
      'Ingested and meshed a 596,349-point colored Scaniverse 3D scan of the physical flight course into an Isaac Sim / Pegasus Simulator environment containerized via Singularity on HPRC.',
      'Implemented a deterministic classical computer-vision gate detection and waypoint navigation pipeline avoiding brittle black-box failure modes under lighting shifts.',
      'Benchmarked closed-loop trajectory tracking and control authority across varied gate geometries before physical flight runs.',
    ],
    keyMetrics: [
      { label: 'Scan Density', value: '596,349 Points' },
      { label: 'HPC Runtime', value: 'Singularity / Slurm' },
      { label: 'Autonomy', value: 'Classical CV + GNC' },
      { label: 'Simulator', value: 'Isaac Sim + Pegasus' },
    ],
    equationsOrArchitecture:
      'Scaniverse Point Cloud (596k pts) -> USD Scene -> Pegasus PX4 SITL -> Classical Gate CV -> Trajectory Controller',
    stack: ['Python', 'ROS 2', 'Isaac Sim', 'Singularity', 'Linux / HPRC'],
    image: '/assets/projects/04-dronehacks.webp',
    // TODO_ASSET: Add DroneHacks repository or flight demo video URL
    links: [],
  },
  {
    id: 'project-05',
    code: '05',
    slug: 'scudem-pediatric-prosthetic-socket',
    title: 'SCUDEM XI Pediatric Prosthetic Socket Model',
    category: 'Aerospace & Fluid Physics',
    featured: false,
    timeframe: '2026 // SIMIODE SCUDEM XI',
    summary:
      'Coupled mechanical-growth differential equations model for adaptive pediatric transradial prosthetic sockets.',
    problemStatement:
      'Pediatric amputees rapidly outgrow rigid prosthetic sockets, causing localized tissue pressure spikes and frequent costly replacements unless socket compliance adapts with limb growth.',
    engineeringApproach: [
      'Formulated a coupled nonlinear differential equation system linking pediatric forearm radial growth kinetics with viscoelastic socket-liner contact stress.',
      'Solved symbolic equilibrium bounds in SymPy and generated numerical sensitivity envelopes in Python/Matplotlib to identify safe re-fit intervals.',
      'Evaluated adaptive lattice-liner stiffness schedules to extend usable socket lifespan without exceeding dermal pressure thresholds.',
    ],
    keyMetrics: [
      { label: 'Formulation', value: 'Coupled Nonlinear ODEs' },
      { label: 'Domain', value: 'Pediatric Transradial' },
      { label: 'Tooling', value: 'SymPy + Matplotlib' },
      { label: 'Competition', value: 'SCUDEM XI' },
    ],
    equationsOrArchitecture:
      'dR_limb/dt = k_g * R_limb * (1 - R_limb / R_max) - alpha * max(0, sigma(R_limb, R_socket) - sigma_crit)',
    stack: ['Differential Equations', 'Python', 'SymPy', 'Matplotlib'],
    image: '/assets/projects/05-scudem.webp',
    // TODO_ASSET: Add SCUDEM XI presentation slides / paper link
    links: [],
  },
  {
    id: 'project-06',
    code: '06',
    slug: 'bare-metal-aarch64-bootloader',
    title: 'Bare-Metal AArch64 Assembly Bootloader',
    category: 'Systems & Hardware',
    featured: false,
    timeframe: 'SEP 2025 - DEC 2025 // CSCE 120 HONORS',
    summary:
      'Low-level ARM64 bootloader developed and debugged in QEMU without OS dependencies.',
    problemStatement:
      'Understanding flight-computer startup and deterministic embedded execution requires stripping away operating-system abstractions down to CPU reset vectors, exception levels, and raw block I/O.',
    engineeringApproach: [
      'Wrote AArch64 startup assembly for ARM Cortex-A53 configuring vector tables, stack pointers, BSS zero-initialization, and exception-level transitions without libc or an OS.',
      'Implemented a bare-metal VirtIO block device driver in C to communicate directly with QEMU virtual disk descriptor rings.',
      'Built a custom FAT32 BPB and cluster-chain filesystem parser to locate, load, and branch to an executable payload image in memory.',
    ],
    keyMetrics: [
      { label: 'Architecture', value: 'ARM Cortex-A53 (AArch64)' },
      { label: 'Storage Stack', value: 'VirtIO-Blk + FAT32' },
      { label: 'Environment', value: 'Bare-Metal QEMU' },
      { label: 'Dependencies', value: 'Zero OS / Zero libc' },
    ],
    equationsOrArchitecture:
      'Reset Vector (boot.S) -> Stack & BSS -> VirtIO Descriptor Ring -> FAT32 Cluster Walk -> Jump to 0x200000',
    stack: ['AArch64 Assembly', 'QEMU', 'Linux/Unix', 'C++'],
    image: '/assets/projects/06-bootloader.webp',
    links: [
      {
        label: 'GitHub Repository',
        url: 'https://github.com/CSCE-120-Honors-Project/Hello-World-from-Scratch',
        kind: 'github',
      },
    ],
  },
];

export const HARDWARE_AND_FIELDCRAFT: ExperienceEntry[] = [
  {
    id: 'fab-nar-l1',
    code: 'FAB // 01',
    title: 'NAR Level 1 High-Power Rocketry Certification',
    organization: 'National Association of Rocketry',
    timeframe: 'CERTIFIED',
    details:
      'Composite fiberglass/carbon-fiber layups, dual-deploy recovery bay integration, black-powder separation sizing, and flight avionics validation.',
    tags: ['HPR L1', 'Composite Layups', 'Dual-Deploy'],
  },
  {
    id: 'fab-machining',
    code: 'FAB // 02',
    title: 'Manual Machining & Composite Additive Fabrication',
    organization: 'TAMU FEDC Red Badge · Lone Star College MCHN 1338',
    timeframe: '2026',
    details:
      'TAMU FEDC Red Badge (manual lathe & vertical mill), Lone Star College MCHN 1338 Basic Machine Shop I, single-point thread cutting, limit-and-fit tolerancing, SolidWorks CAD, and carbon-fiber reinforced FDM 3D printing.',
    tags: ['Lathe & Mill', 'MCHN 1338', 'PA-CF / PPA-CF'],
  },
  {
    id: 'fab-restoration',
    code: 'FAB // 03',
    title: 'Mechanical Restoration — 1990s Schwinn CrissCross',
    organization: 'Independent Hardware Overhaul',
    timeframe: 'FIELD BUILD',
    details:
      'Full mechanical teardown, drivetrain and bearing overhaul, and custom 3D-printed structural component prototyping for a vintage early-1990s hybrid bicycle.',
    tags: ['Overhaul', 'Custom CAD', '3D Prototyping'],
  },
  {
    id: 'fab-oa',
    code: 'EXP // 04',
    title: 'Trip Staff — Texas A&M Outdoor Adventures',
    organization: 'TAMU Rec Center',
    timeframe: 'AUG 2026 - PRESENT',
    details:
      'Backcountry backpacking and multi-day river expedition leadership across Texas and New Mexico, including a 40-mile Boquillas Canyon / Rio Grande expedition and Gila Wilderness trips.',
    tags: ['Expedition Lead', 'Risk Management', '40-Mi River'],
  },
  {
    id: 'fab-cloud9',
    code: 'EXP // 05',
    title: 'Robotics Teacher (Promoted from TA)',
    organization: 'Cloud9 Robotics / Monart · Pearland, TX',
    timeframe: 'JUN 2021 - AUG 2024',
    details:
      'Mentored 300+ middle and high school students in Lego WeDo and VEX Robotics mechanical design, autonomous control fundamentals, and team engineering discipline.',
    tags: ['VEX Robotics', '300+ Students', 'STEM Instruction'],
  },
];

export const ACADEMIC_AND_HONORS: ExperienceEntry[] = [
  {
    id: 'edu-tamu',
    code: 'EDU // 01',
    title: 'Texas A&M University — Class of 2029 (Dec 2028)',
    organization: 'College Station, TX · GPA 3.75',
    timeframe: 'AUG 2025 - DEC 2028',
    details:
      'B.S. Aerospace Engineering (Direct-to-Major Admit); Minors in Computer Science, Mathematics, and Honors. Coursework includes AERO 212 Aerothermodynamics, AERO 304/306 Structural Analysis 1 & 2 (FEA), AERO 222 Numerical Methods, and CSCE 221 Data Structures & Algorithms.',
    tags: ['Aerospace', 'CS + Math Minors', 'Direct-to-Major'],
  },
  {
    id: 'hon-scholarships',
    code: 'HON // 02',
    title: 'Scholarships & Academic Distinctions',
    organization: 'National & University Honors',
    timeframe: '2025 - PRESENT',
    details:
      "National Merit Scholar, President's Endowed Scholarship, University & Engineering Honors, Dean's Honor Roll, NASA High School Aerospace Scholar, AP Scholar with Distinction, Keep Pearland Beautiful Scholarship Award, and 2nd Place Math Olympiad Local AIME.",
    tags: ['National Merit', "President's Endowed", 'NASA HAS'],
  },
  {
    id: 'hon-italy',
    code: 'HON // 03',
    title: 'MSC Conway-Fitzhugh International Honors Seminar',
    organization: 'Rome · Florence · Tuscania · Venice',
    timeframe: 'DEC 2025',
    details:
      'Selected as 1 of 24 first-year honors students for a two-week intensive international leadership seminar across Italy, applying cross-cultural frameworks to ethical engineering decision-making and organizational leadership.',
    tags: ['1 of 24 Selected', 'Italy Seminar', 'Honors Leadership'],
  },
  {
    id: 'hon-campus',
    code: 'LDR // 04',
    title: 'Thrive SAIV & IndiaWaale Leadership',
    organization: 'Campus Fellowship & Performing Arts',
    timeframe: '2022 - PRESENT',
    details:
      'Co-led Thrive SAIV (200+ member campus fellowship) and served two years as Boys Captain for IndiaWaale Bollywood Dance Team (1st place Houston ICC, Rockets vs. Mavs halftime show).',
    tags: ['200+ Members', '2-Yr Captain', 'Event Ops'],
  },
];

export const TECH_STACK_MATRIX: StackCategory[] = [
  {
    id: 'stack-sim',
    code: 'CAT // 01',
    title: 'Simulation & Physics',
    items: [
      'NVIDIA Isaac Sim',
      'Pegasus Simulator',
      'OpenRocket',
      'Abaqus',
      'NI Multisim',
      'SolidWorks',
    ],
  },
  {
    id: 'stack-compute',
    code: 'CAT // 02',
    title: 'Languages & Compute',
    items: [
      'C++',
      'Python (NumPy, SciPy, SymPy, Matplotlib)',
      'MATLAB',
      'AArch64 Assembly',
      'GLSL',
      'Linux/WSL2',
      'TAMU HPRC (Slurm/Singularity)',
    ],
  },
  {
    id: 'stack-robotics',
    code: 'CAT // 03',
    title: 'Robotics & Embedded',
    items: [
      'ROS 2 Humble',
      'Jetson Orin Nano',
      'LiDAR/Ultrasonic Integration',
      'Dual-Deploy Flight Avionics',
      'Git/GitHub',
    ],
  },
  {
    id: 'stack-fab',
    code: 'CAT // 04',
    title: 'Fabrication',
    items: [
      'Manual Lathe & Vertical Mill',
      'Composite Layups (Fiberglass/CFRP)',
      'FDM 3D Printing (PETG/PA-CF/PPA-CF)',
    ],
  },
];

export const CONTACT_PROFILE: ContactProfile = {
  name: 'Dannie Jacob',
  tagline: 'Aerospace Engineering · Computer Science · Mathematics — Texas A&M University',
  ctaHeadline:
    'Seeking Summer 2027 Aerospace Engineering Internships & Undergraduate Research in Hypersonics, Aerothermodynamics, and Autonomous Flight.',
  githubUrl: 'https://github.com/jacobdannieam-byte',
  githubHandle: 'github.com/jacobdannieam-byte',
  linkedinUrl: null,
  email: 'jacob.dannie@gmail.com',
  resumePdfUrl: '/assets/Dannie_Jacob_Resume.pdf',
};

export function stackItemMatchesProject(stackItem: string, project: ProjectItem): boolean {
  const hay = `${project.title} ${project.summary} ${project.stack.join(' ')} ${project.engineeringApproach.join(' ')}`.toLowerCase();
  const normalized = stackItem.toLowerCase();

  if (normalized.includes('isaac sim')) return hay.includes('isaac sim');
  if (normalized.includes('pegasus')) return hay.includes('pegasus');
  if (normalized.includes('openrocket')) return hay.includes('openrocket');
  if (normalized.includes('solidworks')) return hay.includes('solidworks');
  if (normalized.includes('python')) return hay.includes('python');
  if (normalized.includes('c++')) return hay.includes('c++');
  if (normalized.includes('aarch64')) return hay.includes('aarch64');
  if (normalized.includes('hprc') || normalized.includes('singularity')) {
    return hay.includes('hprc') || hay.includes('singularity');
  }
  if (normalized.includes('ros 2')) return hay.includes('ros 2');
  if (normalized.includes('jetson')) return hay.includes('jetson');
  if (normalized.includes('lidar')) return hay.includes('lidar');
  if (normalized.includes('avionics')) return hay.includes('avionics');
  if (normalized.includes('composite')) return hay.includes('composite');
  return hay.includes(normalized);
}

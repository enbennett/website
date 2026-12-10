// Central configuration for external profile links, repo URLs, publications, and portfolio projects.
// Edit URLs here anytime after creating public GitHub repos or connecting a custom Cloudflare domain.

export const SITE_META = {
  name: 'Emma N. Bennett',
  roleTagline: 'Computer Vision, 3D Point Clouds & Graph Deep Learning',
  affiliation: 'CS Ph.D. Candidate · University of Missouri (MAVI Lab)',
  location: 'Columbia, Missouri',
  email: 'enbennett9@outlook.com',
  github: 'https://github.com/enbennett',
  linkedin: 'https://www.linkedin.com/in/emma-bennett-91076b106/',
  scholar: 'https://scholar.google.com/citations?user=BQ_TuuYAAAAJ&hl=en',
  orcid: 'https://orcid.org/0009-0009-8196-2837',
  spotifyProfile: 'https://open.spotify.com/user/emmanbennett',
  // Playlist id = the part after open.spotify.com/playlist/ (drop the ?si=... bit).
  // Used by the amplifier on Home and the playlist plant on Friends.
  spotifyPlaylist: '57J7FO6JNb0AXMAa9dX1cm',
  // Public GitHub repository URLs:
  repos: {
    website: 'https://github.com/enbennett/website',
    paletteQuantizer: 'https://github.com/enbennett/photo-palettizer',
    wildfireBurn: 'https://github.com/enbennett/sentinel2-burn-delineation',
    marineMicroplastics: 'https://github.com/enbennett/marine-microplastics-sampling-methods',
    nrtLiveSite: 'https://engineering.missouri.edu/nrt/',
    visionFromScratch: 'https://github.com/enbennett/vision-from-scratch',
    algorithmsFromScratch: 'https://github.com/enbennett/algorithms-from-scratch',
  },
};

export interface NavItem {
  id: string;
  label: string;
  path: string;
  numeral: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'home', label: 'Home', path: '', numeral: '0' },
  { id: 'portfolio', label: 'Portfolio', path: 'portfolio', numeral: 'I' },
  { id: 'darkroom', label: 'Darkroom', path: 'darkroom', numeral: 'II' },
  { id: 'publications', label: 'Publications', path: 'publications', numeral: 'III' },
  { id: 'friends', label: 'Friends', path: 'friends', numeral: 'IV' },
  { id: 'art', label: 'Art', path: 'art', numeral: 'V' },
];

export interface PublicationItem {
  id: string;
  title: string;
  authors: string;
  highlightAuthor: string;
  venue: string;
  year: number;
  type: 'Journal Article' | 'Conference Paper' | 'Preprint' | 'Article';
  firstAuthor: boolean;
  /** official abstract; filled from OpenAlex at build time, set here only when OpenAlex has none */
  abstract?: string;
  metricsTag: string;
  url?: string;
  doi?: string;
}

// Curated notes for each paper (highlight tag, nicer title/venue). The list itself
// is refreshed at build time from ORCID + OpenAlex (scripts/fetch-publications.mjs); see
// src/data/publications.ts for how the two are merged. Match is by DOI.
export const PUBLICATIONS: PublicationItem[] = [
  {
    id: 'jars-2026',
    title: 'Graph Attribute Encoding and Sparse Graph Integral Histograms for Efficient Aerial Localization',
    authors: 'Bennett, E., Shojaei, S., Arredondo, J. R., Sava, E., Massaro, R. D., Palaniappan, K., & Bunyak, F.',
    highlightAuthor: 'Bennett, E.',
    venue: 'Journal of Applied Remote Sensing, 20(4), 041604',
    year: 2026,
    type: 'Journal Article',
    firstAuthor: true,
    metricsTag: '>2,000× Query Speedup · >150k-Node Graphs',
    doi: '10.1117/1.jrs.20.041604',
    url: 'https://doi.org/10.1117/1.jrs.20.041604',
  },
  {
    id: 'ijcnn-2026',
    title: 'Integrating Quantum Feature Maps into Graph Neural Networks for Robust Visual Localization',
    authors: 'Bennett, E., Massaro, R. D., & Bunyak, F.',
    highlightAuthor: 'Bennett, E.',
    venue: 'International Joint Conference on Neural Networks (IJCNN)',
    year: 2026,
    type: 'Conference Paper',
    firstAuthor: true,
    metricsTag: '+10–20 pt Recall@1/5 Under Graph Noise',
    doi: '10.1109/ijcnn69854.2026.11729238',
    url: 'https://doi.org/10.1109/ijcnn69854.2026.11729238',
  },
  {
    id: 'spie-2025-enb',
    title: 'Bag-of-Graph-Attributes and Sparse Graph Structures for Efficient UAV Localization in Complex Environments',
    authors: 'Bennett, E., Arredondo, J. R., Sava, E., Massaro, R. D., Palaniappan, K., & Bunyak, F.',
    highlightAuthor: 'Bennett, E.',
    venue: 'SPIE Defense + Commercial Sensing: Geospatial Informatics XV',
    year: 2025,
    type: 'Conference Paper',
    firstAuthor: true,
    metricsTag: 'Oral Presentation · SPIE DCS 2025',
    doi: '10.1117/12.3056192',
    abstract:
      "Aerial visual localization is the process of determining the position of aerial platforms, such as Unmanned Aerial Vehicles (UAVs), by analyzing visual data captured by onboard cameras. The captured images are compared with known geospatial references, such as satellite imagery or regional maps, to identify landmarks and other distinguishable features on the ground. This comparison helps to determine the precise location of the UAV. Visual localization is especially crucial in GPS-denied environments, where traditional positioning systems are not available. In this paper, we propose a novel graph-based building neighborhood pattern search pipeline for robust aerial visual localization in environments lacking unique landmarks. We use building detection results in a preloaded reference image and a set of query images acquired during flight. Using Delaunay triangulation, we generate building neighborhood graphs, where graph nodes denote the buildings, and graph edges link neighboring buildings. The spatial relationships between buildings are then encoded as graph node or edge attributes using relative position and orientation information between neighboring buildings. Compared to direct image matching, the proposed graph-based representation and search enhances robustness against variations in imaging conditions, degraded environmental conditions, weather, and season-based dynamic changes in the scene; decouples image analysis from pattern matching processes, allowing the proposed system to exploit advances in deep learning-based building detection and segmentation; and enables exploitation of multimodal data such as UAV images, satellite images, map, etc. We introduce two novel methods, Bag-of-Graph-Attributes (BoGA) and Sparse Graph Integral Histograms (S-GIH), to enable computationally efficient approximate subgraph search while maintaining robustness against errors in building detection or segmentation. The preliminary results demonstrate a significant speedup in graph search; over 2,000× speedup for graphs with approximately 150K nodes and significant robustness against up to 20% segmentation error in query subgraphs.",
    url: 'https://doi.org/10.1117/12.3056192',
  },
  {
    id: 'spie-2025-winterton',
    title: 'Aerial Visual Localization Through Novel Applications of Weisfeiler–Lehman Graph Embeddings',
    authors: 'Winterton, T., Bennett, E., Atmaca, B. C., Shojaei, S., Palaniappan, K., & Bunyak, F.',
    highlightAuthor: 'Bennett, E.',
    venue: 'SPIE Defense + Commercial Sensing: Geospatial Informatics XV',
    year: 2025,
    type: 'Conference Paper',
    firstAuthor: false,
    metricsTag: 'Mentored Undergrad First-Author · Oral Talk',
    doi: '10.1117/12.3056196',
    abstract:
      "Accurate localization is essential for the safe and autonomous operation of Unmanned Aerial Vehicles (UAVs). Visual localization provides a robust alternative to GPS signals by matching images captured by onboard cameras with a pre-existing database of geo-referenced imagery. This technique relies on identifying and aligning visual features across varying viewpoints and scales, which makes it particularly effective in GPS-denied environments. In this paper, we introduce a novel graph-based framework for UAV visual localization that uses Weisfeiler-Lehman (WL) graph embeddings. Our approach transforms image data into graph-level representations, improving robustness to image variations and ensuring compatibility across different data sources such as UAV imagery, satellite images, or maps. Using a preloaded reference image, we apply building segmentation and represent the detected buildings as graph nodes connected by edges via Delaunay triangulation. Spatial relationships between neighboring buildings are encoded and used as graph node attributes. WL graph embeddings convert complex graph structures into compact, fixed-size vectors, enabling fast and scalable comparisons without the high computational cost of graph isomorphism checks. This allows for efficient approximate matching, which is more practical than exact graph searches in real-world conditions where segmentation errors and environmental changes are common. Preliminary experiments show promising localization accuracy across diverse datasets and scenarios. To further enhance performance, we also introduce a novel subgraph extraction technique inspired by bucket sort that accelerates embedding generation within a sliding-window search space. By assigning graph nodes to search windows in a single pass, this method minimizes redundant computations and significantly improves efficiency, leading to highly scalable and well-suited pipeline for real-time UAV applications.",
    url: 'https://doi.org/10.1117/12.3056196',
  },
  {
    id: 'arxiv-2026-polarimetric',
    title: 'Quantum-Enhanced Similarity Measures for Polarimetric Materials Classification',
    authors: 'Shojaei, S., Tousi, S. M. A., Bennett, E., Sangani, P., Shiri Sichani, A., Ersoy, I., Ali-Akbarpour, H., Bunyak, F., & DeSouza, G. N.',
    highlightAuthor: 'Bennett, E.',
    venue: 'arXiv:2606.07766',
    year: 2026,
    type: 'Preprint',
    firstAuthor: false,
    metricsTag: 'Quantum Kernel Similarity · Polarimetric Vision',
    doi: '10.48550/arxiv.2606.07766',
    url: 'https://arxiv.org/abs/2606.07766',
  },
];

export interface ProjectCard {
  id: string;
  arcanaNumeral: string;
  arcanaTitle: string;
  title: string;
  subtitle: string;
  contributionBadge: string;
  contributionDetail: string;
  tech: string[];
  heroImage: string;
  /** Short name printed on the tarot card's name plate. */
  cardTitle: string;
  /** Portrait 3:4 art shown in the tarot card window. */
  cardImage: string;
  secondaryImage?: string;
  secondaryCaption?: string;
  extraImages?: { src: string; caption: string }[];
  demoTab?: 'soybean' | 'cnt' | 'palette' | 'sgih';
  highlights: string[];
  metrics: { label: string; value: string }[];
  links: { label: string; url: string }[];
}

export const PROJECTS: ProjectCard[] = [
  {
    id: 'visual-graph-localization',
    cardTitle: 'Graph Aerial Localization',
    cardImage: 'projects/cards/localization.jpg',
    arcanaNumeral: 'I',
    arcanaTitle: 'The Compass',
    title: 'Graph-Based Aerial Localization: BoGA, Sparse Graph Integral Histograms & Quantum GNNs',
    subtitle: 'Locating a UAV without GPS by matching the shape of building neighborhoods, from a >2,000× faster subgraph search to quantum-enhanced graph embeddings',
    contributionBadge: 'First Author · JARS 2026, SPIE 2025, IJCNN 2026',
    contributionDetail:
      'First author and lead developer across three papers. I designed the building-neighborhood graph pipeline, the Bag-of-Graph-Attributes descriptors and the Sparse Graph Integral Histogram search; ran the four-dataset evaluation, GNN baseline and segmentation-error study for the journal extension; and built the hybrid quantum-classical GNN for IJCNN. Sponsor code (U.S. Army ERDC) is not public, so the published methods and figures are shown here.',
    tech: ['Python', 'NumPy / SciPy', 'NetworkX', 'PyTorch Geometric', 'SegFormer', 'Qiskit Runtime', 'PennyLane'],
    heroImage: 'projects/localization/boga.png',
    secondaryImage: 'projects/localization/sgih_jars.jpg',
    secondaryCaption: 'Sparse Graph Integral Histogram: a lookup matrix and pseudo-nodes turn any rectangular region of a 150k-node reference graph into an O(1) histogram query.',
    extraImages: [
      { src: 'projects/localization/quantum_circuits.jpg', caption: 'IJCNN 2026: global (one 8-qubit circuit per graph) vs. local (one 4-qubit circuit per node) quantum feature maps.' },
    ],
    demoTab: 'sgih',
    highlights: [
      'Turned building footprints into spatial graphs with Delaunay triangulation and encoded each neighborhood as compact 8-bit directional node codes and 4-bit edge codes, so a scene is matched by its structure rather than its pixels and survives season, lighting and sensor changes.',
      'Introduced Bag-of-Graph-Attributes descriptors and Sparse Graph Integral Histograms, extending integral images to sparse graphs, for a >2,000× faster sliding-window subgraph search on reference graphs of ~150,000 buildings while staying accurate with up to 20% segmentation error in the query (SPIE 2025, extended in JARS 2026).',
      'The journal extension evaluates four datasets, compares against a custom GNN baseline, and traces real-world failures to under-segmentation: merged buildings delete graph nodes, so I added a topology-aware segmentation model to keep instances separate.',
      'Built a hybrid quantum-classical GNN (IJCNN 2026) trained with triplet loss on Massachusetts Buildings graphs; running the quantum feature map locally on each node improved Recall@1 by up to 20 points under heavy node deletion and insertion, and the global 8-qubit variant ran on IBM’s ibm_brisbane hardware.',
    ],
    metrics: [
      { label: 'Subgraph Search Speedup', value: '>2,000×' },
      { label: 'Reference Graph', value: '~150k Nodes' },
      { label: 'Recall@1 Gain (Quantum, Noisy)', value: 'up to +20 pts' },
    ],
    links: [
      { label: 'JARS 2026 (journal) ↗', url: 'https://doi.org/10.1117/1.JRS.20.041604' },
      { label: 'SPIE DCS 2025 ↗', url: 'https://doi.org/10.1117/12.3056192' },
      { label: 'IJCNN 2026 ↗', url: 'https://doi.org/10.1109/ijcnn69854.2026.11729238' },
    ],
  },
  {
    id: 'cnt-graph-tracing',
    cardTitle: 'Synthetic Strand Tracing',
    cardImage: 'projects/cards/cnt.jpg',
    arcanaNumeral: 'II',
    arcanaTitle: 'The Loom',
    title: 'Graph Tracing & Multi-Layer Segmentation on Synthetic Renders',
    subtitle: 'PyTorch Geometric TransformerConv + exact bipartite path-cover decoding across 129,600 multi-layer physics-simulated composites (~100 GB)',
    contributionBadge: 'Sole Author of Tracing & Segmentation Codebase',
    contributionDetail:
      'Sole developer of the end-to-end Python/PyTorch Geometric codebase: reverse-engineered simulator-to-crop coordinate projection, source-disjoint split verification, directed anisotropic graph construction, learned top-k edge pruning, TransformerConv tracer, exact minimum path-cover decoder, standalone U-Net + self-attention layer-segmentation diagnostic, and Nautilus GPU orchestration.',
    tech: ['Python', 'PyTorch Geometric', 'TransformerConv', 'Synthetic Rendering', 'U-Net + Attention', 'Weights & Biases'],
    heroImage: 'projects/cnt/decoded_paths.png',
    secondaryImage: 'projects/cnt/candidates.png',
    secondaryCaption: 'Directed anisotropic forward candidate window (left) and dense multi-strand candidate graph (right).',
    demoTab: 'cnt',
    highlights: [
      'Reconstructed exact simulator-to-pixel camera/crop projection from legacy finite-element CNT simulations and single-layer renders, achieving 99.84% exact-pixel agreement across 871 sources.',
      'Designed a directed anisotropic forward candidate graph with a learned top-k edge scorer and bidirectional TransformerConv node/edge encoder coupled with an exact bipartite-matching minimum path-cover decoder (92.3% top-3 successor accuracy; 0.98 START/END F1 across crowded 3- to 6-layer stacks).',
      'Eliminated subtle synthetic-data leakage by deduplicating reused simulation layers across 27 parameter regimes (129,600 rendered & style-transferred composites) and holding out three entire regimes.',
    ],
    metrics: [
      { label: 'Synthetic Composites', value: '129.6k' },
      { label: 'Projection Match', value: '99.84%' },
      { label: 'Top-3 Link Acc.', value: '92.3%' },
    ],
    links: [
      { label: 'Inspect 5-Layer Render Stack ↑', url: '#demo-bench' },
    ],
  },
  {
    id: 'uav-sfm-pointclouds',
    cardTitle: '3D Point-Cloud Learning',
    cardImage: 'projects/cards/soybean.jpg',
    arcanaNumeral: 'III',
    arcanaTitle: 'The Canopy',
    title: '3D Photogrammetric Point-Cloud Learning & Multi-Model Benchmarking',
    subtitle: 'Structure-from-Motion (SfM) 3D reconstruction preprocessing & leakage-safe PyTorch evaluation across 2.5D CNN and Vision Transformer architectures',
    contributionBadge: 'Lead ML Researcher & Pipeline Author',
    contributionDetail:
      'Sole author of the Python/laspy 3D SfM preprocessing pipeline, vertical-drift ground normalization, minimum-rotated-rectangle plot alignment, leakage-safe split engine, Kubernetes/Docker batch workflows, and 2.5D CNN/ViT models, with deterministic split manifests prepared for 3D point-cloud baselines.',
    tech: ['Python', 'PyTorch', '3D SfM Point Clouds', 'laspy (LAS/LAZ)', 'ViT & CNN', 'Shapefile Geometry', 'Kubernetes & Docker'],
    heroImage: 'projects/soybean/pipeline.png',
    secondaryImage: 'projects/soybean/channels.png',
    secondaryCaption: '3D plot point cloud projected into aligned 2.5D height, point-density, and VDVI spectral rasters.',
    demoTab: 'soybean',
    highlights: [
      'Built a config-driven PyTorch harness evaluating parameter-efficient 2.5D CNN and Vision Transformer models on deterministic plot-, field-, and date-disjoint partitions that prevent same-plot seasonal leakage.',
      'Corrected 0.3–0.6 m inter-flight Structure-from-Motion elevation drift across 1,199 plot tiles (13 UAV flights) using early-season bare-soil baselines and per-flight vertical offsets, and rotated each plot into its shapefile minimum-rotated-rectangle frame to raise grid occupancy from 96.8% to 99.5%.',
      'Streamed raw .laz point clouds one flight at a time inside Kubernetes batch jobs on NSF NRP Nautilus (CephFS/S3 + rclone) to stay within pod memory limits, while casting output rasters to float32 to cut saved artifact size in half.',
    ],
    metrics: [
      { label: 'Held-Out Plot R²', value: '0.89' },
      { label: 'Photogrammetric Tiles', value: '1,199' },
      { label: 'UAV Flights', value: '13' },
    ],
    links: [
      { label: 'Try Interactive 3D Viewer ↑', url: '#demo-bench' },
    ],
  },
  {
    id: 'sentinel2-wildfire-cv',
    cardTitle: 'Wildfire Burn Mapping',
    cardImage: 'projects/cards/wildfire.jpg',
    arcanaNumeral: 'IV',
    arcanaTitle: 'The Beacon',
    title: 'Automated Burned-Area Delineation from Sentinel-2 Imagery',
    subtitle: 'Unsupervised spectral masking, Yen-thresholded burn ratio and flood-fill region growing across 32 European wildfires, presented at GeoResolution 2024',
    contributionBadge: 'Sole Developer · GeoResolution 2024 Poster',
    contributionDetail:
      'I built the whole pipeline in Python and OpenCV, ran it on 32 fires from the Satellite Burned Area dataset, and presented it as a poster at the GeoResolution 2024 conference.',
    tech: ['Python', 'OpenCV', 'NumPy', 'scikit-image', 'Sentinel-2 Multispectral', 'Distance Transforms'],
    heroImage: 'projects/wildfire/madeira_panels.jpg',
    highlights: [
      'Masked out non-burnable surfaces before looking for burns — barren or non-vegetated land (low NDVI), water bodies (NDWI), and snow or cloud cover (NDSI) — across the 13 Sentinel-2 bands.',
      'Computed the Normalized Burn Ratio (NBR) on pre- and post-fire scenes and applied unsupervised Yen thresholding to the masked post-fire NBR to pick out high-confidence burned pixels without training labels.',
      'Grew those confident regions outward with distance-transform local-maxima seeds and tolerance-bounded flood fill to recover lower-severity burn edges, reaching 91% accuracy, 77% recall and 73% precision against Copernicus Emergency Management ground truth across 32 fires.',
    ],
    metrics: [
      { label: 'Wildfires Evaluated', value: '32' },
      { label: 'Mean Accuracy', value: '91%' },
      { label: 'Mean Recall', value: '77%' },
    ],
    links: [
      { label: 'View the GeoResolution poster →', url: 'portfolio/burned-area-poster' },
      { label: 'View code on GitHub ↗', url: SITE_META.repos.wildfireBurn },
    ],
  },
  {
    id: 'perceptual-palette-lab',
    cardTitle: 'Perceptual Palette Lab',
    cardImage: 'projects/cards/palette.jpg',
    arcanaNumeral: 'V',
    arcanaTitle: 'The Prism',
    title: 'Perceptual CIE LAB Palette Quantizer & Stylization Engine',
    subtitle: 'Distinctness-weighted real-pixel color extraction, bit-packed vectorized segmentation, and K-Means / MeanShift comparison suite',
    contributionBadge: 'Sole Creator (Personal Project)',
    contributionDetail:
      'Independently designed and implemented every quantization algorithm (hybrid CIE LAB distinctness + log-frequency greedy selection, bin-seeded LAB MeanShift at ΔE = 14, and K-Means), bit-packed uint64 pixel-pair counting, real-pixel snapping, mask/swatch exporters, and the live browser port.',
    tech: ['Python', 'NumPy Vectorization', 'CIE LAB Color Space', 'scikit-image', 'scikit-learn', 'HTML5 Canvas / JS'],
    heroImage: 'projects/palette/mizzou_panel_distinct.png',
    secondaryImage: 'projects/palette/mizzou_panel_kmeans.png',
    secondaryCaption: 'Distinctness-weighted real-pixel quantization preserves vivid architectural & foliage accents that K-Means averages away.',
    demoTab: 'palette',
    highlights: [
      'Solved "muddy centroid" averaging in standard K-Means/MeanShift by packing (quantized_bin, exact_RGB) pairs into uint64 keys to snap every cluster to its true modal source pixel.',
      'Formulated a tunable greedy objective in perceptual CIE LAB space balancing minimum ΔE color separation (70%) against log-pixel frequency (30%), recovering crisp small-area highlights (e.g., red brick & autumn leaves) alongside dominant sky/foliage tones.',
      'Vectorized full-resolution image segmentation via unique-RGB lookup tables and chunked LAB distance matrices, exporting rainbow-sorted HSV swatch strips and per-color binary layer masks.',
    ],
    metrics: [
      { label: 'Color Space', value: 'CIE LAB' },
      { label: 'Centroid Blur', value: '0% (Exact Pixel)' },
      { label: 'Algorithms Compared', value: '3' },
    ],
    links: [
      { label: 'Try Live Image Quantizer ↑', url: '#demo-bench' },
      { label: 'View Stylized Gallery →', url: 'art' },
      { label: 'View code on GitHub ↗', url: SITE_META.repos.paletteQuantizer },
    ],
  },
  {
    id: 'marine-microplastics-sampling',
    cardTitle: 'Microplastics Sampling',
    cardImage: 'projects/cards/marine.jpg',
    arcanaNumeral: 'VI',
    arcanaTitle: 'The Tide',
    title: 'Are Sampling Methods Causing Us to Underestimate Microplastics?',
    subtitle: 'A data storytelling poster on how collection equipment shapes the concentrations in NOAA’s Global Marine Microplastics database, explored in R',
    contributionBadge: 'Sole Author · DS 7040 Final Project (2024)',
    contributionDetail:
      'I developed this independently for my DS 7040 data storytelling final: I chose the NOAA dataset, framed the question, did the exploratory analysis in R, and designed the poster around what I found.',
    tech: ['R', 'dplyr & tidyr', 'ggplot2', 'treemap', 'maps & ggmap', 'Canva'],
    heroImage: 'projects/marine/poster.jpg',
    highlights: [
      'Cleaned an 18,487-record export of the NOAA NCEI Global Marine Microplastics collection down to 12,412 measurements in pieces per cubic meter, keeping the 275 dry-sediment records separate since they can’t be compared on the same scale.',
      'Grouped each sampling method by mesh size (large 333–500 µm, medium 100–300 µm, small 20–100 µm, or unfiltered), by water body, and by sampling depth, going back to the source studies to see where each method actually sampled, and grouped the contributing organizations into academia, government and non-profits.',
      'Found that large-mesh nets account for most of the records, while the unfiltered methods used mostly in academic studies measure orders of magnitude higher. Collection method varies along with study, location, depth and processing, so I treat this as an exploratory signal rather than a causal result.',
      'Zoomed in on a Tampa Bay study where a 330 µm plankton tow and lab-filtered Van Dorn samples were taken at the same sites, to compare two collection protocols in one place.',
    ],
    metrics: [
      { label: 'NOAA Records', value: '18,487' },
      { label: 'Analyzed (pieces/m³)', value: '12,412' },
      { label: 'Mesh-Size Groups', value: '4' },
    ],
    links: [
      { label: 'View the poster →', url: 'portfolio/marine-microplastics-poster' },
      { label: 'View code on GitHub ↗', url: SITE_META.repos.marineMicroplastics },
      { label: 'NOAA NCEI dataset ↗', url: 'https://www.ncei.noaa.gov/products/microplastics' },
    ],
  },
  {
    id: 'nrt-cloudflare-platform',
    cardTitle: 'NRT Web Platform',
    cardImage: 'projects/cards/nrt.jpg',
    arcanaNumeral: 'VII',
    arcanaTitle: 'The Lattice',
    title: 'Mizzou NSF NRT Recruitment, ORCID Sync & Impact Platform',
    subtitle: 'Statically exported Next.js 15 + Cloudflare Pages Functions/KV architecture with build-time Zod validation and automated ORCID/Crossref ingestion',
    contributionBadge: 'Sole Architect & Full-Stack Developer',
    contributionDetail:
      'Designed the "Tiger Lattice" accessible design system, Next.js 15 App Router static export, Cloudflare Pages Functions + KV passphrase-gated reporting endpoints, Zod MDX schema compiler, and automated ORCID/Crossref publication sync scripts.',
    tech: ['TypeScript', 'Next.js 15', 'React 19', 'Cloudflare Pages & KV', 'Zod Schemas', 'ORCID & Crossref APIs', 'Tailwind CSS'],
    heroImage: 'projects/nrt/home.jpg',
    highlights: [
      'Architected a zero-database, student-maintainable platform pairing static Next.js 15 exports with edge Cloudflare Pages Functions and HMAC-signed cookies + Cloudflare KV for privacy-separated member metrics.',
      'Wrote build-time Node.js pipelines that harvest trainee and faculty publications directly from public ORCID and Crossref APIs with cached fallback, eliminating stale hand-curated publication lists.',
      'Enforced strict Zod frontmatter schema validation across every trainee, faculty, research, and outreach MDX collection so malformed entries fail CI builds cleanly before reaching production.',
    ],
    metrics: [
      { label: 'Runtime DB Cost', value: '$0 (Static + KV)' },
      { label: 'Content Validation', value: '100% Zod-Typed' },
      { label: 'Accessibility', value: 'WCAG AA' },
    ],
    links: [
      { label: 'Official Program Info ↗', url: SITE_META.repos.nrtLiveSite },
    ],
  },
];

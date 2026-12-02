/**
 * The Darkroom's ten chapters, one course method each. The page pairs each `id` with its live
 * demo component; `thumb` is the print hung on the drying line (public/darkroom/<thumb>.jpg) and
 * `folder` is the matching path in the from-scratch coursework repo.
 */
export interface DarkroomChapter {
  no: string;
  id: 'contrast' | 'otsu' | 'noise' | 'log' | 'watershed' | 'transform' | 'hybrid' | 'tensor' | 'match' | 'cnn';
  title: string;
  /** dip = CS 7650 Digital Image Processing, cv = CS/ECE 8690 Computer Vision */
  course: 'dip' | 'cv';
  thumb: string;
  folder: string;
  did: string;
  found: string;
  /** KaTeX sources, rendered at build time */
  math: string[];
}

// Each chapter is one course method; the notes keep the wording of the original reports.
export const CHAPTERS: readonly DarkroomChapter[] = [
  {
    no: 'I',
    id: 'contrast',
    title: 'Histograms & contrast stretching',
    course: 'dip',
    thumb: 'night',
    folder: 'image-processing/02-histograms-contrast-stretching',
    did: 'Histograms can be built from scratch for any bin count, with optional masks; indexing each pixel by intensity ÷ bin width is dramatically faster than a brute-force double loop. Contrast stretching then remaps the intensity range to fill 0–255, here on a very dark night photo.',
    found: 'Plain min–max stretching does almost nothing on this photo: a handful of bright lights already sit near 255, so the extremes are pinned at both ends. Ignoring the darkest and brightest 1–5% of pixels before stretching is what finally pulls detail out of the shadows.',
    math: [
      String.raw`s = 255\cdot\frac{r - r_{\min}}{r_{\max} - r_{\min}}`,
      String.raw`r_{\min} = P_{p\%}(I),\quad r_{\max} = P_{(100-p)\%}(I)`,
    ],
  },
  {
    no: 'II',
    id: 'otsu',
    title: "Otsu's threshold",
    course: 'dip',
    thumb: 'lungs',
    folder: 'image-processing/03-otsu-thresholding',
    did: 'Otsu’s method can be computed directly from the histogram, so the cost depends on the 256 intensity bins rather than the number of pixels. Here it thresholds a lung cross-section and a shadowed central square in grayscale, and evaluates a river scene per RGB channel.',
    found: 'Otsu works when the histogram is bimodal: the lung scan splits cleanly, while the central square’s cast shadow creates a third intensity mode that pulls a global threshold off target. On the river photo, grayscale, green, and blue histograms are unimodal and fail—only the bimodal red channel (t* ≈ 108) isolates the water.',
    math: [
      String.raw`\sigma_B^2(t) = \omega_0(t)\,\omega_1(t)\,\big[\mu_0(t) - \mu_1(t)\big]^2`,
      String.raw`t^\ast = \arg\max_{1 \le t \le 254}\; \sigma_B^2(t)`,
    ],
  },
  {
    no: 'III',
    id: 'noise',
    title: 'Noise & the adaptive median filter',
    course: 'dip',
    thumb: 'aerial',
    folder: 'image-processing/04-noise-filtering-adaptive-median',
    did: 'Gaussian and median filters are scored against Gaussian and salt-and-pepper noise with mean squared error, alongside an adaptive median filter that also counts how many impulse pixels each window size recovers.',
    found: 'On heavy Gaussian noise a small Gaussian (σ = 2) narrowly beats a 7×7 median (MSE 66 vs. 68 on the course peppers test), while σ = 7 blurs away detail (MSE 281). On dense salt-and-pepper the adaptive median wins because it only grows its window where the median itself is an impulse, so edges survive: on the course’s 70% corrupted aerial print it cut MSE from 14,175 to 1,127 with Smax = 7 and to 869 with Smax = 19.',
    math: [
      String.raw`\textbf{A: } z_{\min} < z_{\text{med}} < z_{\max} \;\Rightarrow\; \text{go to } \textbf{B}`,
      String.raw`\text{otherwise } S_{xy} \leftarrow S_{xy} + 2 \;\; (S_{xy} \le S_{\max})`,
      String.raw`\textbf{B: } \hat f(x,y) = \begin{cases} z_{xy} & z_{\min} < z_{xy} < z_{\max} \\ z_{\text{med}} & \text{otherwise}\end{cases}`,
      String.raw`\mathrm{MSE} = \tfrac{1}{MN}\textstyle\sum_{x,y}\big(f(x,y) - \hat f(x,y)\big)^2`,
    ],
  },
  {
    no: 'IV',
    id: 'log',
    title: 'Blobs & scale space',
    course: 'dip',
    thumb: 'glomus',
    folder: 'image-processing/05-log-blobs-kmeans-segmentation',
    did: 'A scale-normalized Laplacian of Gaussian looks for cell nuclei in two histology slides, run on the red channel because it gives the strongest contrast between nuclei and background, with k-means color segmentation as a comparison.',
    found: 'For the glomus tumor, σ = 3–4 isolates the nuclei best. Below that the filter only lights up nucleus edges instead of one consolidated peak; above it, small nuclei fragment or vanish. Multiplying by σ² is what makes responses comparable across scales.',
    math: [
      String.raw`\nabla^2_{\text{norm}} L = \sigma^2 \left(\frac{\partial^2}{\partial x^2} + \frac{\partial^2}{\partial y^2}\right)\big(G_\sigma \ast I\big)`,
      String.raw`\text{blob of radius } r \text{ peaks at } \sigma = r/\sqrt{2}`,
    ],
  },
  {
    no: 'V',
    id: 'watershed',
    title: 'Counting cells with watershed',
    course: 'dip',
    thumb: 'glomus_crop',
    folder: 'image-processing/06-watershed-cell-counting',
    did: 'Counting touching cells takes a chain of steps: k-means color clustering, morphological closing and opening with a 3×3 cross, a Chebyshev (chessboard) distance transform, dilated local-maxima markers, 4-connected components, and marker-controlled watershed over color gradients, followed by the cell-area distribution.',
    found: 'The full-resolution OpenCV pipeline isolated 250 cell regions (reported as 252 raw connected-component rows before excluding background and watershed boundary labels). Applying closing before opening, tuning the minimum spacing between distance-transform peaks, and labeling markers before flooding move the count most; here a gradient-priority flood approximates Meyer’s watershed in the browser.',
    math: [
      String.raw`D_\infty(p) = \min_{q \notin F}\, \lVert p - q \rVert_\infty`,
      String.raw`\text{markers} = \big\{\,p : D_\infty(p) = \max_{\lVert u-p\rVert_\infty \le d} D_\infty(u)\,\big\}`,
      String.raw`A \bullet B = (A \oplus B) \ominus B,\quad A \circ B = (A \ominus B) \oplus B`,
    ],
  },
  {
    no: 'VI',
    id: 'transform',
    title: 'Geometric transforms & gradients',
    course: 'dip',
    thumb: 'naka',
    folder: 'image-processing/07-geometric-transforms-gradients',
    did: 'Affine transforms (flips, rotation, scaling, translation, cropping) are applied with inverse mapping, then x and y derivatives, gradient magnitude and orientation are computed at two scales on a photo of a brick building.',
    found: 'Larger derivative scales give stronger responses on prominent edges but lose fine ones: the individual bricks are outlined at scale 3 and gone at 11. Because the scene is mostly bricks, windows and corners, the orientation histogram peaks at 0°, 90°, 180° and 270°, and smooths out between those peaks at the larger scale.',
    math: [
      String.raw`\begin{bmatrix} x' \\ y' \end{bmatrix} = \begin{bmatrix} t_{11} & t_{12} \\ t_{21} & t_{22}\end{bmatrix}\begin{bmatrix} x \\ y \end{bmatrix} + \begin{bmatrix} t_x \\ t_y \end{bmatrix}`,
      String.raw`I_{\text{out}}(\mathbf{x}') = I\big(T^{-1}\mathbf{x}'\big)`,
      String.raw`\lVert\nabla I\rVert = \sqrt{I_x^2 + I_y^2},\quad \theta = \operatorname{atan2}(I_y,\, I_x)`,
    ],
  },
  {
    no: 'VII',
    id: 'hybrid',
    title: 'Sharpening & hybrid images',
    course: 'cv',
    thumb: 'cat',
    folder: 'computer-vision/01-hybrid-images',
    did: 'Each photo splits into a Gaussian low-pass and its high-pass residual. Adding the low frequencies of one photo to the high frequencies of another makes a hybrid image, and the same residual drives unsharp-mask sharpening.',
    found: 'At small σ the high-pass image is just a faint outline over the low-pass one; as σ grows the balance tips and the close-up image takes over. Sharpening re-adds the high frequencies, making darks darker and lights lighter, which shows up as new histogram peaks at 0 and 255.',
    math: [String.raw`H = G_\sigma \ast I_1 \;+\; \big(I_2 - G_\sigma \ast I_2\big)`],
  },
  {
    no: 'VIII',
    id: 'tensor',
    title: 'Color edges & the structure tensor',
    course: 'cv',
    thumb: 'cells',
    folder: 'computer-vision/02-color-edges-structure-tensor',
    did: 'Derivatives are taken for each color channel of a fluorescence image, squared into outer-product matrices, summed across channels, and Gaussian-smoothed at integration scale σ—then compared against gradients taken after converting to grayscale.',
    found: 'Converting to grayscale first erases these edges: the dark blue nuclei, dark red filaments and black background all land on similar grays. Summing squared channel derivatives inside the structure tensor keeps both structures, and a larger integration scale σ trades fine detail for a cleaner, non-canceling response.',
    math: [
      String.raw`J_\sigma = G_\sigma \ast \sum_{c\in\{R,G,B\}} \begin{bmatrix} I_{x,c}^2 & I_{x,c}\,I_{y,c} \\ I_{x,c}\,I_{y,c} & I_{y,c}^2 \end{bmatrix}`,
      String.raw`\operatorname{tr} J_\sigma = G_\sigma \ast \sum_{c\in\{R,G,B\}} \big(I_{x,c}^2 + I_{y,c}^2\big)`,
    ],
  },
  {
    no: 'IX',
    id: 'match',
    title: 'Feature detection & matching',
    course: 'cv',
    thumb: 'match/bikes1',
    folder: 'computer-vision/03-feature-detection-matching',
    did: 'The pipeline: Harris–Stephens corners from a color structure tensor (α = 0.06), non-maximal suppression keeping the 200 strongest points, flattened 9×9 color-patch descriptors plus a mean/std-normalized variant for illumination, an L2 distance matrix, and three matching rules: distance threshold, nearest neighbor, and nearest-neighbor distance ratio, scored against ground-truth homographies on the Oxford bikes and Leuven sets. The matches shown are the original course code’s output.',
    found: 'The ratio test wins, especially as the second image moves further from the first: comparing bikes 1 and 6, its match precision (0.44, labeled TPR in the course code) is more than double the next rule (0.17) with far fewer false matches (course FPR 0.03). The raw patch descriptor collapses under the lighting changes in Leuven, whereas mean/std normalization raises precision from about 0.2 to 0.8. Raw distance thresholds had to be tuned by hand per dataset, while τ = 0.7 works across scenes.',
    math: [
      String.raw`\text{accept } (i, j_1) \text{ if } \frac{d(f_i, f_{j_1})}{d(f_i, f_{j_2})} < \tau \; (\tau = 0.7)`,
      String.raw`\text{true positive if } \big\lVert H\,\tilde{\mathbf{x}}_i - \mathbf{x}'_{j_1} \big\rVert_\infty < 25\text{ px}`,
    ],
  },
  {
    no: 'X',
    id: 'cnn',
    title: 'Convolution kernels & feature maps',
    course: 'cv',
    thumb: 'canoes',
    folder: 'computer-vision/04-cnn-image-classification',
    did: 'A CNN layer slides a small kernel over the image via 2D cross-correlation (commonly called convolution in deep learning) and sums each weighted neighborhood; the blurs, derivatives and sharpening filters elsewhere in this room are all 3×3 kernels like these. A ReLU keeps only positive responses, and 2×2 max-pooling halves the map while keeping the strongest response in each block.',
    found: 'Edit the kernel to see what a single filter responds to. A convolutional network stacks exactly these operations but learns the kernel weights; in a CIFAR-10 comparison in PyTorch, a redesigned network reached 68% mean per-class accuracy against 59% for the PyTorch tutorial baseline, with cat the hardest class.',
    math: [
      String.raw`y_{ij} = \sum_{u,v} W_{uv}\, x_{i+u,\, j+v}`,
      String.raw`\operatorname{ReLU}(y) = \max(0,\, y)`,
      String.raw`p_{ij} = \max_{(u,v)\in 2\times2} y_{2i+u,\,2j+v}`,
    ],
  },
];

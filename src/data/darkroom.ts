export interface DarkroomChapter {
  no: string;
  id: 'contrast' | 'otsu' | 'noise' | 'log' | 'watershed' | 'transform' | 'hybrid' | 'tensor' | 'match' | 'cnn';
  title: string;
  group: 'intensity' | 'features';
  thumb: string;
  prompt: string;
}

export const CHAPTERS: readonly DarkroomChapter[] = [
  {
    no: 'I',
    id: 'contrast',
    title: 'Histograms & contrast stretching',
    group: 'intensity',
    thumb: 'night_lamp',
    prompt: 'Adjust tail clipping and watch the input and output histograms shift.',
  },
  {
    no: 'II',
    id: 'otsu',
    title: "Otsu's threshold",
    group: 'intensity',
    thumb: 'lighthouse',
    prompt: 'Drag the threshold or snap to the automatic split across scenes and channels.',
  },
  {
    no: 'III',
    id: 'noise',
    title: 'Noise & adaptive median filter',
    group: 'intensity',
    thumb: 'ragtag',
    prompt: 'Switch noise models, compare filters, and inspect live MSE and runtime.',
  },
  {
    no: 'IV',
    id: 'log',
    title: 'Blobs & scale space',
    group: 'intensity',
    thumb: 'stars',
    prompt: 'Sweep detection scale and threshold across two open scientific scenes.',
  },
  {
    no: 'V',
    id: 'watershed',
    title: 'Watershed segmentation',
    group: 'intensity',
    thumb: 'blobs',
    prompt: 'Tune morphological passes and minimum peak spacing to separate touching regions.',
  },
  {
    no: 'VI',
    id: 'transform',
    title: 'Geometric transforms & gradients',
    group: 'intensity',
    thumb: 'mizzou',
    prompt: 'Apply affine warps or compare multi-scale gradient magnitudes and orientations.',
  },
  {
    no: 'VII',
    id: 'hybrid',
    title: 'Sharpening & hybrid images',
    group: 'features',
    thumb: 'hybrid_cat',
    prompt: 'Blend low and high spatial frequencies or tune unsharp-mask detail.',
  },
  {
    no: 'VIII',
    id: 'tensor',
    title: 'Color edges & structure tensor',
    group: 'features',
    thumb: 'fluorescence',
    prompt: 'Compare grayscale gradients against the multi-channel color response.',
  },
  {
    no: 'IX',
    id: 'match',
    title: 'Feature detection & matching',
    group: 'features',
    thumb: 'match/bikes1',
    prompt: 'Explore patch descriptors, matching rules, and thresholds across blur and lighting changes.',
  },
  {
    no: 'X',
    id: 'cnn',
    title: 'Convolution kernels & feature maps',
    group: 'features',
    thumb: 'canoes',
    prompt: 'Pick a preset or edit the 3×3 kernel live with ReLU and max-pooling.',
  },
];

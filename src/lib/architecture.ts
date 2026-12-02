export interface ModelConfig { size: number; channels: number; stages: number[]; heads: number; blocks: number }

export interface ModelLayer {
  id: string;
  name: string;
  kind: 'input' | 'process' | 'convolution' | 'attention' | 'fusion' | 'head';
  shape: string;
  /** Relative count of stars used to draw this layer. */
  nodes: number;
  description: string;
}

/** Illustrative design for the teaching demonstration. Shapes are derived so they cannot drift apart. */
export function modelShapes(c: ModelConfig): ModelLayer[] {
  const factor = 2 ** c.stages.length;
  if (c.size % factor !== 0) throw new Error(`Input size ${c.size} must be divisible by ${factor}.`);
  const width = c.stages[c.stages.length - 1]!;
  if (width % c.heads !== 0) throw new Error(`Token width ${width} must be divisible by the number of heads.`);
  const grid = c.size / factor, tokens = grid * grid;
  const x = (...v: (number | string)[]) => v.join(' × ');
  return [
    { id: 'input', name: 'Image stack', kind: 'input', shape: x(c.channels, c.size, c.size), nodes: 9, description: 'Science, reference and difference images of one field, stacked as channels.' },
    { id: 'prep', name: 'Preprocessing', kind: 'process', shape: x(c.channels, c.size, c.size), nodes: 9, description: 'Background subtraction, noise normalisation and artefact masks. Shape is unchanged.' },
    ...c.stages.map((ch, i): ModelLayer => ({
      id: `cnn-${i + 1}`, name: `Convolution stage ${i + 1}`, kind: 'convolution',
      shape: x(ch, c.size / 2 ** (i + 1), c.size / 2 ** (i + 1)), nodes: 12 + i * 4,
      description: `Local filters at 1/${2 ** (i + 1)} resolution with ${ch} channels.`,
    })),
    { id: 'tokens', name: 'Patch tokens', kind: 'process', shape: x(tokens, width), nodes: 24, description: 'The last feature map flattened into one token per spatial cell, with positional encoding.' },
    { id: 'transformer', name: `Transformer, ${c.blocks} blocks`, kind: 'attention', shape: x(tokens, width), nodes: 28, description: `Self-attention with ${c.heads} heads of width ${width / c.heads} relates distant parts of the field.` },
    { id: 'fusion', name: 'Feature fusion', kind: 'fusion', shape: x(tokens, width * 2), nodes: 20, description: 'Local convolutional features concatenated with attended context through a learned gate.' },
    { id: 'anomaly', name: 'Anomaly map', kind: 'head', shape: x(1, grid, grid), nodes: 10, description: 'Distance of each token from the typical population, arranged back on the image grid.' },
    { id: 'report', name: 'Evidence report', kind: 'head', shape: 'k candidates', nodes: 5, description: 'Measurements, cut-outs and caveats for the highest ranked positions. Not a classifier verdict.' },
  ];
}

export const SENTINEL_CONFIG: ModelConfig = { size: 128, channels: 3, stages: [32, 64, 128], heads: 8, blocks: 4 };

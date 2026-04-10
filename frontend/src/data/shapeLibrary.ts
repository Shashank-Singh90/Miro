import type { ShapeLibraryCategory } from '../types/board';

export const shapeLibraryCategories: ShapeLibraryCategory[] = [
  {
    id: 'essentials',
    title: 'Essentials',
    items: [
      {
        id: 'essentials-note',
        label: 'Sticky note',
        shapeType: 'rectangle',
        description: 'Quick thought capture for planning and personal workflows.',
      },
      {
        id: 'essentials-card',
        label: 'Card',
        shapeType: 'rounded-rectangle',
        description: 'Structured content block for tasks, notes, and priorities.',
      },
    ],
  },
  {
    id: 'basic-shapes',
    title: 'Basic Shapes',
    items: [
      {
        id: 'basic-rectangle',
        label: 'Rectangle',
        shapeType: 'rectangle',
        description: 'Classic box for labels, states, and modules.',
      },
      {
        id: 'basic-rounded-rectangle',
        label: 'Rounded rectangle',
        shapeType: 'rounded-rectangle',
        description: 'Soft-edged container for workflows and cards.',
      },
      {
        id: 'basic-circle',
        label: 'Circle',
        shapeType: 'circle',
        description: 'Useful for starts, ends, and highlights.',
      },
      {
        id: 'basic-diamond',
        label: 'Diamond',
        shapeType: 'diamond',
        description: 'Decision points and branching paths.',
      },
      {
        id: 'basic-triangle',
        label: 'Triangle',
        shapeType: 'triangle',
        description: 'Directional markers and priority cues.',
      },
      {
        id: 'basic-hexagon',
        label: 'Hexagon',
        shapeType: 'hexagon',
        description: 'Systems and clustered nodes.',
      },
      {
        id: 'basic-parallelogram',
        label: 'Parallelogram',
        shapeType: 'parallelogram',
        description: 'Input and output style flowchart shape.',
      },
    ],
  },
  {
    id: 'flowchart',
    title: 'Flowchart',
    items: [
      {
        id: 'flowchart-cloud',
        label: 'Cloud',
        shapeType: 'cloud',
        description: 'External systems, ideas, or remote sources.',
      },
      {
        id: 'flowchart-database',
        label: 'Database',
        shapeType: 'database',
        description: 'Persistent data or saved records.',
      },
      {
        id: 'flowchart-message',
        label: 'Callout bubble',
        shapeType: 'message',
        description: 'Annotations and extra context.',
      },
    ],
  },
  {
    id: 'callouts',
    title: 'Callouts',
    items: [
      {
        id: 'callout-spotlight',
        label: 'Spotlight',
        shapeType: 'message',
        description: 'Direct attention to a decision or milestone.',
      },
    ],
  },
];
export type ToolMode = 'select' | 'hand' | 'sticky' | 'text' | 'shape' | 'table' | 'connector';

export type ShapeType =
  | 'rectangle'
  | 'rounded-rectangle'
  | 'circle'
  | 'diamond'
  | 'triangle'
  | 'hexagon'
  | 'parallelogram'
  | 'message'
  | 'cloud'
  | 'database';

export interface ElementBase {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  stroke: string;
}

export interface StickyElement extends ElementBase {
  type: 'sticky';
  content: string;
  accent: string;
}

export interface TextElement extends ElementBase {
  type: 'text';
  content: string;
  fontSize: number;
  fontWeight: number;
}

export interface ShapeElement extends ElementBase {
  type: 'shape';
  shapeType: ShapeType;
  label: string;
}

export interface TableElement extends ElementBase {
  type: 'table';
  rows: number;
  cols: number;
  cells: string[][];
}

export interface ConnectorElement extends ElementBase {
  type: 'connector';
  label: string;
  lineStyle: 'solid' | 'dashed';
}

export type BoardElement =
  | StickyElement
  | TextElement
  | ShapeElement
  | TableElement
  | ConnectorElement;

export interface BoardRecord {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  thumbnail: string;
  elements: BoardElement[];
  background: 'dots';
}

export interface ShapeLibraryItem {
  id: string;
  label: string;
  shapeType: ShapeType;
  description: string;
}

export interface ShapeLibraryCategory {
  id: string;
  title: string;
  items: ShapeLibraryItem[];
}
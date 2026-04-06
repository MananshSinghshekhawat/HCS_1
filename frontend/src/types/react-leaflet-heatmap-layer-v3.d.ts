declare module 'react-leaflet-heatmap-layer-v3' {
  import { Component } from 'react';

  export interface HeatmapLayerProps {
    points: any[];
    longitudeExtractor: (m: any) => number;
    latitudeExtractor: (m: any) => number;
    intensityExtractor: (m: any) => number;
    radius?: number;
    blur?: number;
    max?: number;
    minOpacity?: number;
    gradient?: { [key: string]: string };
  }

  export class HeatmapLayer extends Component<HeatmapLayerProps> {}
}

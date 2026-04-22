import { ReactFlowProvider } from '@xyflow/react';

import GraphCanvas from './GraphCanvas';
import type { GraphProps } from './GraphCanvas';

export default function Graph(props: GraphProps) {
  return (
    <ReactFlowProvider>
      <GraphCanvas {...props} />
    </ReactFlowProvider>
  );
}

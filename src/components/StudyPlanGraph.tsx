import { ReactFlowProvider } from '@xyflow/react';

import StudyPlanGraphCanvas from './graph/StudyPlanGraphCanvas';
import type { GraphProps } from './graph/StudyPlanGraphCanvas';

export default function StudyPlanGraph(props: GraphProps) {
  return (
    <ReactFlowProvider>
      <StudyPlanGraphCanvas {...props} />
    </ReactFlowProvider>
  );
}

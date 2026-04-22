import { ReactFlowProvider } from '@xyflow/react';

import StudyPlanGraphCanvas from './StudyPlanGraphCanvas';
import type { GraphProps } from './StudyPlanGraphCanvas';

export default function StudyPlanGraph(props: GraphProps) {
  return (
    <ReactFlowProvider>
      <StudyPlanGraphCanvas {...props} />
    </ReactFlowProvider>
  );
}

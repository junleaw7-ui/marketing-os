import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Guide, FPS, totalFrames } from './Guide';

const Root = () => (
  <Composition id="Guide" component={Guide} durationInFrames={totalFrames()} fps={FPS} width={1920} height={1080} />
);
registerRoot(Root);

import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { makeFilm, FPS } from './Film';
import { SCENES as GUIDE } from './films/guide/scenes';
import GUIDE_T from './films/guide/timing.json';

const guide = makeFilm({ SCENES: GUIDE, TIMING: GUIDE_T, VOICE: 'guide' });

const Root = () => (
  <Composition id="Guide" component={guide.Film} durationInFrames={guide.totalFrames()} fps={FPS} width={1920} height={1080} />
);
registerRoot(Root);

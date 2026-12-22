import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { makeFilm, FPS } from './Film';
import { SCENES as GUIDE } from './films/guide/scenes';
import GUIDE_T from './films/guide/timing.json';
import { SCENES as LOOP } from './films/loop/scenes';
import LOOP_T from './films/loop/timing.json';

const guide = makeFilm({ SCENES: GUIDE, TIMING: GUIDE_T, VOICE: 'guide' });
// The loop film beside the poster (22 Dec 2026): short pauses, quick fades.
const loop = makeFilm({ SCENES: LOOP, TIMING: LOOP_T, VOICE: 'loop', LEAD: 0.3, TAIL: 0.55, FADE: 10, CLOSE: 2.5 });

const Root = () => (
  <>
    <Composition id="Guide" component={guide.Film} durationInFrames={guide.totalFrames()} fps={FPS} width={1920} height={1080} />
    <Composition id="Loop" component={loop.Film} durationInFrames={loop.totalFrames()} fps={FPS} width={1920} height={1080} />
  </>
);
registerRoot(Root);

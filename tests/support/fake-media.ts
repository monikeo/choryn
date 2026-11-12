import type * as Mediabunny from '../../src/mediabunny.js';

/**
 * The bundled media library (`src/mediabunny.js`) that MP4 export receives as
 * `media`. Tests pass doubles of the few classes and probes export uses, through
 * `fake<MediaLibrary>(...)`, and may swap a probe mid-test, so members are writable.
 */
export type MediaLibrary={-readonly [K in keyof typeof Mediabunny]:(typeof Mediabunny)[K]};

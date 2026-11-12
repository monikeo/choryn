/**
 * A WebGL context double: only the members a test defines, so the stage's feature
 * detection (instancing, index buffers, timer queries) sees exactly that context.
 * Members are calls the stage makes or numeric constants it reads.
 */
export type GLDouble=Record<string,unknown>;

/** A recorded `uniformMatrix4fv` or similar call argument: the matrix values. */
export type Matrix=ArrayLike<number>&Iterable<number>;

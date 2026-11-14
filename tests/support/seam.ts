/**
 * Typed seams between deliberately incomplete test inputs and the code under test.
 * Both functions return their argument unchanged; they exist so a test states,
 * once and by name, which real type a double or a minimal record stands in for.
 */

/**
 * Hands a test double to code typed against a browser or application API.
 *
 * A double implements only the members the code under test touches, so it is
 * never structurally a real `HTMLElement`, `WebGLRenderingContext` or
 * `MediaRecorder`. Call sites name the type the code expects
 * (`fake<HTMLElement>(host)`); the double itself stays typed on the test's side.
 * `null` stands for an API the environment does not provide.
 */
export function fake<T>(double:object|null):T{
  return double as T;
}

/**
 * A record that deliberately omits fields the code under test must tolerate,
 * such as a route saved before `locked` existed or a snapshot without a viewport.
 * Every field that is given is still checked against `T`.
 */
export function partial<T>(value:Partial<T>):T{
  return value as T;
}

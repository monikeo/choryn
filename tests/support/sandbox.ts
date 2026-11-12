import vm from 'node:vm';

/**
 * Runs source text extracted from a stripped module (usually app.ts) with
 * `context` as its global object, which is how the VM regression tests execute
 * the real workstation functions. Afterwards `context` is also typed with
 * `Added`: the functions and state that source declares on that global object.
 */
export function runIn<Added extends object>(code:string,context:object):asserts context is Added{
  vm.runInNewContext(code,context);
}

/**
 * Installs test doubles as globals and returns a function that restores the
 * previous property descriptors (names that did not exist are deleted again).
 * The values are doubles of browser APIs, so they are deliberately typed as
 * `unknown`: the code under test reads them through its own browser types.
 */
export function globals(values:Record<string,unknown>):()=>void{
  const previous=new Map(Object.keys(values).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  for(const [key,value] of Object.entries(values))Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
  return ()=>{for(const [key,descriptor] of previous)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);};
}

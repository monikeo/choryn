/**
 * Shared DOM doubles. Each is a real `EventTarget`, so listeners registered by the
 * code under test fire when a test dispatches events. Members that tests assign
 * per fixture are `declare`d: they are typed here but do not exist until assigned,
 * so code that feature-detects them sees exactly what the fixture provides.
 */

/** A generic element double (a gesture surface, a control strip); fixtures assign the members they use. */
export class FakeNode extends EventTarget{
  declare innerHTML:string;
  declare textContent:string;
  declare dataset:Record<string,string|undefined>;
  declare querySelector:(selector:string)=>unknown;
  declare querySelectorAll:(selector:string)=>unknown;
  declare setPointerCapture:(pointerId:number)=>void;
  declare releasePointerCapture:(pointerId:number)=>void;
}

/** A `document` double; fixtures assign the query and creation members they need. */
export class FakeDocument extends FakeNode{
  declare createElement:(tag:string)=>unknown;
  declare body:unknown;
  declare activeElement:unknown;
  declare documentElement:unknown;
  declare visibilityState:string;
  declare hidden:boolean;
}

/** A `<dialog>` double: the open state the code reads and writes, and the modal calls it makes. */
export class FakeDialog extends FakeNode{
  declare open:boolean;
  declare showModal:()=>void;
  declare close:()=>void;
}

/** Field values a fake form carries; strings, or string lists for multi-select fields. */
export type FormValues=Record<string,unknown>;

/**
 * `FormData` double: reads the `values` record a test attaches to its fake form.
 * `get` returns the first entry of a list, as FormData does for repeated fields.
 */
export class FakeFormData{
  values:FormValues;
  constructor(form:{values?:FormValues}){this.values=form.values||{};}
  get(key:string){const value=this.values[key];return Array.isArray(value)?value[0]:value??null;}
  getAll(key:string){const value=this.values[key];return value==null?[]:Array.isArray(value)?value:[value];}
  has(key:string){return Object.hasOwn(this.values,key);}
}

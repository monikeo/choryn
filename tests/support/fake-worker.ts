/** What the service worker reports back through a message port. */
export type WorkerReply={ok?:boolean;complete?:boolean;cached?:number;total?:number;version?:string;error?:string};

/** The install, activate, message and fetch events the tests dispatch to the real sw.js. */
export type WorkerEvent={
  waitUntil?:(promise:Promise<unknown>)=>void;
  request?:Request;
  respondWith?:(response:Promise<Response>)=>void;
  data?:{type:string};
  ports?:{postMessage:(value:WorkerReply)=>void}[];
};

/** The handlers sw.js registers on `self`, by event type. */
export type WorkerHandlers=Record<string,(event:WorkerEvent)=>void>;

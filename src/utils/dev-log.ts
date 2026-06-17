// Dev-only logging to trace the MVVM flow (init → view → viewmodel → state → store →
// persist); one method per channel, prefixing the message with [<channel>].
//
// Zero cost in release: the factory returns `undefined`, so `__DEV__` folding strips it
// from the bundle. Call sites use `devLog?.channel(...)`, where optional chaining
// short-circuits — neither the call nor its arguments are evaluated.
type Channel = 'init' | 'view' | 'viewmodel' | 'state' | 'store' | 'persist' | 'net';

function createDevLog() {
  const channel =
    (name: Channel) =>
    (msg: string, ...args: unknown[]): void => {
      console.log(`[${name}] ` + msg, ...args);
    };
  return {
    init: channel('init'),
    view: channel('view'),
    viewmodel: channel('viewmodel'),
    state: channel('state'),
    store: channel('store'),
    persist: channel('persist'),
    net: channel('net'),
  };
}

export const devLog = __DEV__ ? createDevLog() : undefined;

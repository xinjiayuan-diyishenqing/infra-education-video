// Probe only the two relative, separately buildable course packages on demand.
self.onmessage = async ({data}) => {
  try {
    const url = new URL(data, self.location);
    if (url.origin !== location.origin) throw new Error('Not a sibling');
    const options = {cache:'no-store', signal:AbortSignal.timeout(4200)};
    let response = await fetch(url, {...options,method:'HEAD'});
    if ([405,501].includes(response.status)) response = await fetch(url,options);
    self.postMessage(response.ok);
  } catch {
    self.postMessage(false);
  }
};

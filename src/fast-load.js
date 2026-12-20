// This file runs inside the player page, not in Electron.
// The page requests playlists 100 songs at a time, one after another; here we fetch the remaining parts ahead of time.

// Self-running function, so no variables are left loose in the page
(() => {
  // If it is already installed in this page, does not repeat it
  if (window.__encoreFastLoad) return;
  // Marks it as installed
  window.__encoreFastLoad = true;

  // Songs per part (what the page uses)
  const PAGE_SIZE = 100;
  // How many parts are requested at the same time
  const CONCURRENCY = 6;
  // How long a prefetched part is kept if nobody uses it: 1 minute
  const EXPIRY = 60_000;
  // Matches the addresses of the songs of a playlist in your library
  const IS_PLAYLIST = /^\/v1\/me\/library\/playlists\/[^/]+\/tracks$/;

  // Keeps the original function used to request things over the internet
  const originalFetch = window.fetch;
  // Parts already requested: address → response on its way
  const prefetched = new Map();

  // Requests ahead of time the parts that come after "first"
  function prefetch(request, first, total) {
    // List of addresses to request
    const pending = [];
    // Moves 100 at a time up to the total
    for (let offset = PAGE_SIZE * 2; offset < total; offset += PAGE_SIZE) {
      // Copies the address of the first part
      const address = new URL(first);
      // Changes the song it starts from
      address.searchParams.set('offset', offset);
      // Adds it to the list if it was not requested yet
      if (!prefetched.has(address.href)) pending.push(address.href);
    }
    // For each address, creates a promise that is fulfilled when its response arrives
    const jobs = pending.map((address) => {
      // Holds the function that fulfills the promise
      let deliver;
      // Stores it right away, so the page finds it even if it has not arrived yet
      prefetched.set(address, new Promise((resolve) => { deliver = resolve; }));
      // Deletes it after one minute, to avoid using old data
      setTimeout(() => prefetched.delete(address), EXPIRY);
      // Returns the address and its delivery function
      return { address, deliver };
    // End of the job list
    });
    // A "worker" takes addresses from the list until they run out
    const worker = async () => {
      // While there are jobs left
      while (jobs.length) {
        // Takes the first one
        const { address, deliver } = jobs.shift();
        // Requests that part with the same permissions the page used; on failure delivers "null"
        deliver(await originalFetch(address, {
          // Same headers as the page's request
          headers: request.headers,
          // Same cookie handling
          credentials: request.credentials,
        // With no internet, "null"
        }).catch(() => null));
      }
    };
    // Starts 6 workers at the same time
    for (let i = 0; i < CONCURRENCY; i++) worker();
  }

  // Replaces the page's function with ours
  window.fetch = async function (resource, options) {
    // We only care about full requests (Request objects), read-only and with no extra options
    if (!(resource instanceof Request) || resource.method !== 'GET' || options) return originalFetch.apply(this, arguments);
    // Splits the address into parts
    const address = new URL(resource.url);
    // If it is not a library playlist or does not go 100 at a time, we leave it alone
    if (!IS_PLAYLIST.test(address.pathname) || address.searchParams.get('limit') !== String(PAGE_SIZE)) return originalFetch.apply(this, arguments);

    // Looks for this part among the prefetched ones
    const pendingResponse = prefetched.get(address.href);
    // If it exists
    if (pendingResponse) {
      // Takes it out, because each response can only be read once
      prefetched.delete(address.href);
      // Waits for it to arrive
      const response = await pendingResponse;
      // If it arrived fine, uses it; otherwise, goes on and requests it normally
      if (response?.ok) return response;
    }

    // Requests the part normally
    const response = await originalFetch.apply(this, arguments);
    // If it is the second part (the first one comes with the playlist), prefetches the rest
    if (response.ok && address.searchParams.get('offset') === String(PAGE_SIZE)) {
      // Reads a copy to learn how many songs there are in total
      response.clone().json()
        // Prefetches only if the page reported the total
        .then((data) => { if (data.meta?.total) prefetch(resource, address, data.meta.total); })
        // If something fails, nothing happens: the page keeps loading at its own pace
        .catch(() => {});
    }
    // Hands the response to the page
    return response;
  // End of our version of "fetch"
  };
// Runs the function
})();

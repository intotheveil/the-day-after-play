// GitHub refuses files over 100 MB, so the published .pck is cut into parts (tools/publish_web.sh). The engine still
// asks for one file: this answers that request with the parts read one after another, so its progress bar keeps working.
(function () {
	const parts = window.PCK_PARTS;          // {"index.<sha>.pck": {size: bytes, parts: ["...pck.00", ...]}}
	const realFetch = window.fetch.bind(window);
	window.fetch = function (input, init) {
		const url = typeof input === 'string' ? input : input.url;
		const entry = parts[url.split('?')[0].split('/').pop()];
		if (!entry) {
			return realFetch(input, init);
		}
		const base = url.slice(0, url.lastIndexOf('/') + 1);
		const open = (i) => realFetch(base + entry.parts[i]).then((r) => {
			if (!r.ok) {
				throw new Error('Failed loading file \'' + entry.parts[i] + '\'');
			}
			return r.body.getReader();
		});
		return open(0).then((first) => {
			let reader = first;
			let i = 0;
			const body = new ReadableStream({
				async pull(controller) {
					for (;;) {
						const { done, value } = await reader.read();
						if (!done) {
							controller.enqueue(value);
							return;
						}
						i += 1;
						if (i >= entry.parts.length) {
							controller.close();
							return;
						}
						reader = await open(i);
					}
				},
				cancel(why) {
					return reader.cancel(why);
				},
			});
			return new Response(body, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(entry.size) } });
		});
	};
}());

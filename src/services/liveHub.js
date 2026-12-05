// Live updates for meetup rooms using Server-Sent Events (built into browsers,
// no extra npm package needed). Every open room keeps one connection.
function createLiveHub() {
  const rooms = new Map();

  function subscribe(meetupId, res) {
    if (!rooms.has(meetupId)) rooms.set(meetupId, new Set());
    rooms.get(meetupId).add(res);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(`event: hello\ndata: ${JSON.stringify({ meetupId, viewers: rooms.get(meetupId).size })}\n\n`);
    const ping = setInterval(() => res.write(': ping\n\n'), 25000);
    res.on('close', () => {
      clearInterval(ping);
      const set = rooms.get(meetupId);
      if (set) {
        set.delete(res);
        if (set.size === 0) rooms.delete(meetupId);
      }
    });
  }

  function publish(meetupId, event, data) {
    const set = rooms.get(meetupId);
    if (!set) return 0;
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of set) res.write(payload);
    return set.size;
  }

  function viewerCount(meetupId) {
    return rooms.has(meetupId) ? rooms.get(meetupId).size : 0;
  }

  return { subscribe, publish, viewerCount };
}

module.exports = { createLiveHub };

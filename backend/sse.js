// Simple Server-Sent Events broadcaster for service-requests
const clients = new Set();

function addClient(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  });
  // send a comment to establish the stream
  res.write(': connected\n\n');

  const client = res;
  clients.add(client);

  req.on('close', () => {
    clients.delete(client);
  });
}

function broadcast(event, data) {
  const payload = `event: ${event}\n` + `data: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch (e) {
      // ignore write errors
    }
  }
}

module.exports = { addClient, broadcast };

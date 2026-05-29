// Server-Sent Events broadcaster
const clients = new Set();

function addClient(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  });
  res.write(': connected\n\n');

  // Extract userId and role from query if provided
  const userId = req.query.userId || null;
  const role = req.query.role || null;

  const client = { res, userId, role };
  clients.add(client);

  req.on('close', () => {
    clients.delete(client);
  });
}

function broadcast(event, data, targetUserId = null, targetRole = null) {
  const payload = `event: ${event}\n` + `data: ${JSON.stringify(data)}\n\n`;
  for (const client of clients) {
    let shouldSend = false;

    if (!targetUserId && !targetRole) {
      // Broadcast to everyone
      shouldSend = true;
    } else if (targetUserId && String(client.userId) === String(targetUserId)) {
      // Broadcast to specific user
      shouldSend = true;
    } else if (targetRole && client.role === targetRole) {
      // Broadcast to specific role
      shouldSend = true;
    }

    if (shouldSend) {
      try {
        client.res.write(payload);
      } catch (e) {
        // ignore write errors
      }
    }
  }
}

module.exports = { addClient, broadcast };
